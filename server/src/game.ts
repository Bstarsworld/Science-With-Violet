// The game: who is online, which world crowd they are in, friends, labs and rocket races.
// Kids only ever send each other preset phrases and emotes (see shared.ts). Nothing typed.
import type { WebSocket } from 'ws';
import { Store, type Row } from './db.ts';
import { cleanLab, cleanLook, cleanNums, cleanRocket, isInt } from './validate.ts';
import {
  CONSENT_VERSION, EMOTES, EXPEDITIONS, MISSION, NICK_A, NICK_N, PHRASES, PROTOCOL, RACE, REPORT_REASONS, ROCKET_SPOT, TEAMS, WORLDS,
  MAX_LABS, isMissionId, isPlanetId, missionSpots, nickOf, teamScore, type MissionId,
  type ClientMsg, type FriendInfo, type PlayerInfo, type ServerMsg, type Settings, type WorldId,
} from './shared.ts';

export type Config = { maxPlayers: number; tickMs: number; muteReports: number };

type Bucket = { tokens: number; at: number };
export type Conn = {
  ws: WebSocket; ip: string; alive: boolean;
  row: Row | null; look: Record<string, unknown> | null; settings: Settings;
  friends: Set<number>; blocks: Set<number>;
  shard: Shard | null; d: number[] | null; dirty: boolean;
  lobby: Lobby | null; rocket: Record<string, unknown> | null;
  bucket: Bucket; lastTalk: number; talkStrikes: number; lastLab: number; friendAdds: number[]; invites: number[];
  recent: string[]; // the last few things this kid did, shown to a moderator only if someone reports them
};
type Shard = { key: string; w: WorldId; at?: string; cap: number; owner?: number; priv: boolean; members: Set<Conn>; mission?: MissionRun };
type LabMap = Record<string, Record<string, unknown>>;
/** every lab a player shared, by home id (older saves kept just one: { plot, lab }) */
export function labsOf(raw: string | null | undefined): LabMap {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw);
    if (v && typeof v === 'object' && v.labs && typeof v.labs === 'object') return v.labs as LabMap;
    if (v && typeof v.plot === 'string' && v.lab) return { [v.plot]: v.lab };
  } catch { /* a broken save counts as no labs */ }
  return {};
}
type MissionRun = { p: MissionId; got: Set<number>; done: boolean; t0: number };
const SPOTS = Object.fromEntries(Object.keys(EXPEDITIONS).map((k) => [k, missionSpots(k as MissionId)])) as Record<MissionId, [number, number, number][]>;
const near = (d: number[] | null, p: readonly number[], r: number) => !!d && Math.hypot(d[0] - p[0], d[1] - p[1], d[2] - p[2]) <= r;
type Lobby = {
  id: number; priv: boolean; owner?: number; members: Conn[]; racers: { id: number; nick: string; rocket: Record<string, unknown> | null; tm?: number }[];
  team: boolean; tm: Map<number, number>; // team race: which team each pilot is on
  timer: NodeJS.Timeout | null; startsAt: number | null; started: number; states: Map<number, number[]>; done: Map<number, number>;
  maxS: Map<number, number>; endTimer: NodeJS.Timeout | null; over: boolean;
};

const now = () => Date.now();
const send = (c: Conn, m: ServerMsg) => { if (c.ws.readyState === 1) { const s = JSON.stringify(m); c.ws.send(s); stats.out += s.length; } };
export const stats = { out: 0, in: 0, msgs: 0 };

export class Game {
  store: Store; cfg: Config;
  conns = new Set<Conn>();
  online = new Map<number, Conn>(); // player id -> connection
  shards = new Map<string, Shard>();
  lobbies = new Set<Lobby>();
  open = true;
  closedMsg = 'Planet Violet is taking a nap. Online play will be back soon!';
  private lobbyNo = 1;
  private shardNo = 1;

  constructor(store: Store, cfg: Config) {
    this.store = store; this.cfg = cfg;
    setInterval(() => this.tick(), cfg.tickMs).unref();
  }

  // ------------------------------------------------------------ connections
  attach(ws: WebSocket, ip: string): Conn {
    const c: Conn = {
      ws, ip, alive: true, row: null, look: null, settings: { fo: true, races: false }, friends: new Set(), blocks: new Set(),
      shard: null, d: null, dirty: false, lobby: null, rocket: null, bucket: { tokens: 60, at: now() },
      lastTalk: 0, talkStrikes: 0, lastLab: 0, friendAdds: [], invites: [], recent: [],
    };
    this.conns.add(c);
    // a browser that never says hello is dropped
    setTimeout(() => { if (!c.row && c.ws.readyState === 1) c.ws.close(4000, 'no hello'); }, 10000).unref();
    return c;
  }

  detach(c: Conn) {
    this.conns.delete(c);
    this.leaveShard(c);
    this.leaveLobby(c);
    if (c.row && this.online.get(c.row.id) === c) {
      this.online.delete(c.row.id);
      this.store.touch(c.row.id);
      this.pushFriendsOf(c.row.id);
    }
  }

  kick(c: Conn, why: string, msg: string) { send(c, { t: 'bye', why, msg }); setTimeout(() => c.ws.close(4001, why), 50); }

  // ------------------------------------------------------------ messages
  handle(c: Conn, raw: string) {
    stats.in += raw.length; stats.msgs++;
    // flood control: about 30 messages a second, with a little burst room
    const t = now(), b = c.bucket;
    b.tokens = Math.min(60, b.tokens + ((t - b.at) / 1000) * 30); b.at = t;
    if (--b.tokens < 0) { if (b.tokens < -40) this.kick(c, 'flood', 'Whoa, too fast! Reload the page to keep playing.'); return; }
    let m: ClientMsg;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object' || typeof (m as { t?: unknown }).t !== 'string') return;
    if (m.t === 'ping') { send(c, { t: 'pong', c: Number(m.c) || 0 }); return; }
    if (!c.row) { if (m.t === 'hi') this.hello(c, m); return; }
    try { this.route(c, m); } catch (e) { console.error('message error', m.t, e); send(c, { t: 'err', code: 'oops', msg: 'Something went wrong. Try again!' }); }
  }

  private route(c: Conn, m: ClientMsg) {
    const me = c.row!;
    switch (m.t) {
      case 'look': { const look = cleanLook(m.look); if (!look) return; c.look = look; this.store.set(me.id, 'look', JSON.stringify(look)); this.toShard(c, { t: 'look', id: me.id, look }); return; }
      case 'name': {
        const pick = m.pick; if (!Array.isArray(pick) || !isInt(pick[0], 0, NICK_A.length - 1) || !isInt(pick[1], 0, NICK_N.length - 1)) return;
        const nick = nickOf(pick[0], pick[1], 10 + Math.floor(Math.random() * 90));
        this.store.set(me.id, 'nick', nick); me.nick = nick; this.welcome(c); this.pushFriendsOf(me.id);
        if (c.shard) { const s = c.shard; this.leaveShard(c); this.shards.set(s.key, s); this.enter(c, s); }
        return;
      }
      case 'set': { const s = this.cleanSettings(m.settings); if (!s) return; c.settings = s; this.store.set(me.id, 'settings', JSON.stringify(s)); if (c.shard && s.fo && !c.shard.priv) { const { w, at } = c.shard; this.leaveShard(c); if (w === 'island' || w === 'planet') this.go(c, w, undefined, at); } if (!s.races) this.leaveLobby(c); send(c, { t: 'ok', what: 'set' }); return; }
      case 'go': return this.go(c, m.w, m.to, m.at);
      case 'off': this.leaveShard(c); return;
      case 'm': { if (!c.shard) return; const d = cleanNums(m.d, 8); if (!d) return; c.d = d; c.dirty = true; return; }
      case 'say': case 'emo': return this.talk(c, m.t, m.i);
      case 'fadd': return this.friendAdd(c, m.code);
      case 'fok': { if (!isInt(m.id, 1, 1e12) || !this.store.hasRequest(m.id, me.id)) return; this.store.addFriend(me.id, m.id); this.note(c, `friend ok ${m.id}`); this.refreshFriends(me.id); this.refreshFriends(m.id); return; }
      case 'fno': { if (!isInt(m.id, 1, 1e12)) return; this.store.dropRequest(m.id, me.id); this.pushFriends(c); return; }
      case 'fdel': { if (!isInt(m.id, 1, 1e12)) return; this.store.unfriend(me.id, m.id); this.refreshFriends(me.id); this.refreshFriends(m.id); return; }
      case 'inv': return this.invite(c, m.id);
      case 'block': {
        if (!isInt(m.id, 1, 1e12) || m.id === me.id) return;
        this.store.block(me.id, m.id); this.refreshFriends(me.id); this.refreshFriends(m.id);
        // never stay in the same crowd as someone you blocked
        const other = this.online.get(m.id);
        if (other && c.shard && other.shard === c.shard) { const { w, at } = c.shard; this.leaveShard(c); if (w === 'island' || w === 'planet') this.go(c, w, undefined, at); }
        send(c, { t: 'ok', what: 'block' });
        return;
      }
      case 'report': return this.report(c, m.id, m.why);
      case 'lab': {
        if (now() - c.lastLab < 3000) return; c.lastLab = now();
        const lab = cleanLab(m.plot, m.lab); if (!lab) { send(c, { t: 'err', code: 'lab', msg: 'That lab is too big to share.' }); return; }
        if (JSON.stringify(lab).length > 64000) { send(c, { t: 'err', code: 'lab', msg: 'That lab is too big to share.' }); return; }
        const all = labsOf(me.lab); all[lab.plot] = lab.lab;
        if (Object.keys(all).length > MAX_LABS) { send(c, { t: 'err', code: 'lab', msg: 'You’re sharing lots of labs already! Make one private first.' }); return; }
        const s = JSON.stringify({ labs: all }); if (s.length > 400000) { send(c, { t: 'err', code: 'lab', msg: 'Your labs are too big to share all at once. Make one private first.' }); return; }
        this.store.set(me.id, 'lab', s); me.lab = s; send(c, { t: 'ok', what: 'lab', info: { plot: lab.plot, labs: Object.keys(all) } }); this.pushFriendsOf(me.id);
        // friends standing in the lab see the change right away
        const sh = this.shards.get(`lab:${me.id}:${lab.plot}`); if (sh) for (const o of sh.members) send(o, { t: 'lab', owner: me.id, nick: me.nick, plots: Object.keys(all), ...lab });
        return;
      }
      case 'unlab': {
        const all = labsOf(me.lab), gone = typeof m.plot === 'string' ? [m.plot] : Object.keys(all);
        for (const g of gone) { delete all[g]; const sh = this.shards.get(`lab:${me.id}:${g}`); if (sh) for (const o of [...sh.members]) if (o !== c) this.leaveShard(o, true); }
        const left = Object.keys(all), s = left.length ? JSON.stringify({ labs: all }) : null;
        this.store.set(me.id, 'lab', s); me.lab = s; send(c, { t: 'ok', what: 'unlab', info: { labs: left } }); this.pushFriendsOf(me.id); return;
      }
      case 'vlab': return this.go(c, 'lab', m.id, m.plot);
      case 'mgo': return this.missionGo(c, m.p, m.to);
      case 'mget': return this.missionGet(c, m.i);
      case 'mhome': return this.missionHome(c);
      case 'rq': return this.raceJoin(c, m.rocket, m.with, m.team === true);
      case 'rteam': return this.raceSwitchTeam(c);
      case 'rmode': { const l = c.lobby; if (l && l.priv && l.owner === me.id && !l.started) { l.team = m.team === true; this.balanceTeams(l); this.lobbyUpdate(l); } return; }
      case 'rstart': { const l = c.lobby; if (l && l.priv && l.owner === me.id && !l.started && l.members.length >= RACE.min) this.raceStart(l); return; }
      case 'rl': this.leaveLobby(c); return;
      case 'rs': return this.raceState(c, m.d);
      case 'rf': return this.raceFinish(c, m.time);
      case 'export': send(c, { t: 'data', data: this.store.export(me.id) || {} }); return;
      case 'del': {
        const id = me.id;
        this.leaveShard(c); this.leaveLobby(c);
        const friends = this.store.friendIds(id);
        this.store.erase(id); this.online.delete(id); c.row = null;
        for (const f of friends) this.refreshFriends(f);
        console.log(`player ${id} deleted their data`);
        send(c, { t: 'ok', what: 'del' }); setTimeout(() => c.ws.close(4002, 'deleted'), 100);
        return;
      }
    }
  }

  // ------------------------------------------------------------ hello
  private cleanSettings(v: unknown): Settings | null {
    if (!v || typeof v !== 'object') return null;
    const s = v as Record<string, unknown>;
    return { fo: s.fo !== false, races: s.races === true };
  }

  private hello(c: Conn, m: Extract<ClientMsg, { t: 'hi' }>) {
    if (!this.open) return this.kick(c, 'closed', this.closedMsg);
    if (m.v !== PROTOCOL) return this.kick(c, 'old', 'Planet Violet got an update! Reload the page to keep playing.');
    // online play only works after a grown-up turned it on and agreed to the current notice
    if (m.cv !== CONSENT_VERSION) return this.kick(c, 'consent', 'A grown-up needs to turn on online play first.');
    const settings = this.cleanSettings(m.settings); if (!settings) return;
    if (this.online.size >= this.cfg.maxPlayers) return this.kick(c, 'full', 'Planet Violet is full right now! Try again in a few minutes.');
    let row: Row | undefined, tok: string | undefined;
    if (typeof m.tok === 'string' && m.tok.length > 20 && m.tok.length < 100) row = this.store.byTok(m.tok);
    if (!row) {
      const p = Array.isArray(m.pick) && isInt(m.pick[0], 0, NICK_A.length - 1) && isInt(m.pick[1], 0, NICK_N.length - 1) ? m.pick : [Math.floor(Math.random() * NICK_A.length), Math.floor(Math.random() * NICK_N.length)];
      const made = this.store.create(nickOf(p[0], p[1], 10 + Math.floor(Math.random() * 90)), settings, m.cv);
      row = made.row; tok = made.tok;
    }
    if (row.banned_until > now()) return this.kick(c, 'banned', 'Online play is paused for this scientist. A grown-up can find out more on the Online Play page.');
    // one tab at a time
    const old = this.online.get(row.id); if (old) this.kick(old, 'elsewhere', 'You started playing in another window.');
    c.row = row; c.settings = settings;
    this.store.set(row.id, 'settings', JSON.stringify(settings)); this.store.touch(row.id, m.cv);
    const look = cleanLook(m.look); if (look) { c.look = look; this.store.set(row.id, 'look', JSON.stringify(look)); } else c.look = row.look ? JSON.parse(row.look) : null;
    c.friends = new Set(this.store.friendIds(row.id)); c.blocks = this.store.blockSet(row.id);
    this.online.set(row.id, c);
    this.welcome(c, tok);
    this.pushFriendsOf(row.id);
  }

  private welcome(c: Conn, tok?: string) {
    const r = c.row!;
    const { friends, reqs } = this.friendList(r.id);
    const labs = Object.keys(labsOf(r.lab));
    send(c, { t: 'welcome', id: r.id, tok, nick: r.nick, code: r.code, settings: c.settings, friends, reqs, lab: labs.length > 0, labs, note: this.motd || undefined });
  }
  motd = '';

  // ------------------------------------------------------------ friends
  private friendList(id: number): { friends: FriendInfo[]; reqs: { id: number; nick: string }[] } {
    const ids = this.store.friendIds(id), inc = this.store.incoming(id);
    const nicks = this.store.nicks([...ids, ...inc]);
    const labs = new Map(ids.length ? (this.store.db.prepare(`SELECT id, lab FROM players WHERE lab IS NOT NULL AND id IN (${ids.map(() => '?').join(',')})`).all(...ids) as { id: number; lab: string }[]).map((r) => [r.id, Object.keys(labsOf(r.lab))] as const) : []);
    const friends = ids.map((f): FriendInfo => {
      const o = this.online.get(f);
      const fl = labs.get(f) || [];
      return { id: f, nick: nicks.get(f) || '?', on: !!o, w: o?.shard?.w, at: o?.shard?.at, lab: fl.length > 0, labs: fl.length ? fl : undefined, race: !!(o?.lobby && !o.lobby.started) };
    }).sort((a, b) => Number(b.on) - Number(a.on) || a.nick.localeCompare(b.nick));
    return { friends, reqs: inc.map((i) => ({ id: i, nick: nicks.get(i) || '?' })) };
  }
  private pushFriends(c: Conn) { if (c.row) send(c, { t: 'friends', ...this.friendList(c.row.id) }); }
  private refreshFriends(id: number) {
    const c = this.online.get(id); if (!c) return;
    c.friends = new Set(this.store.friendIds(id)); c.blocks = this.store.blockSet(id);
    this.pushFriends(c);
  }
  // tell my online friends where I am now
  private pushFriendsOf(id: number) { for (const f of this.store.friendIds(id)) { const o = this.online.get(f); if (o) this.pushFriends(o); } }

  private friendAdd(c: Conn, code: unknown) {
    const me = c.row!;
    c.friendAdds = c.friendAdds.filter((x) => now() - x < 60000);
    if (c.friendAdds.length >= 10) { send(c, { t: 'err', code: 'slow', msg: 'Slow down! Try again in a minute.' }); return; }
    c.friendAdds.push(now());
    const clean = typeof code === 'string' ? code.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
    if (clean.length !== 8) { send(c, { t: 'err', code: 'code', msg: 'Friend codes have 8 letters and numbers, like ABCD-2345.' }); return; }
    const other = this.store.byCode(`${clean.slice(0, 4)}-${clean.slice(4)}`);
    if (!other || this.store.blockedEither(me.id, other.id)) { send(c, { t: 'err', code: 'code', msg: 'We couldn’t find that friend code. Check it with your friend!' }); return; }
    if (other.id === me.id) { send(c, { t: 'err', code: 'self', msg: 'That’s your own friend code!' }); return; }
    if (this.store.areFriends(me.id, other.id)) { send(c, { t: 'err', code: 'already', msg: `You and ${other.nick} are already friends!` }); return; }
    if (this.store.hasRequest(other.id, me.id)) { this.store.addFriend(me.id, other.id); this.refreshFriends(me.id); this.refreshFriends(other.id); send(c, { t: 'ok', what: 'friend', info: { nick: other.nick } }); return; }
    if (this.store.pendingOut(me.id) >= 30) { send(c, { t: 'err', code: 'many', msg: 'You have lots of friend requests waiting. Wait for some to say yes!' }); return; }
    this.store.request(me.id, other.id); this.note(c, `friend request to ${other.id}`);
    send(c, { t: 'ok', what: 'request', info: { nick: other.nick } });
    const o = this.online.get(other.id); if (o) { send(o, { t: 'freq', id: me.id, nick: me.nick }); this.pushFriends(o); }
  }

  private invite(c: Conn, id: unknown) {
    const me = c.row!;
    if (!isInt(id, 1, 1e12) || !c.friends.has(id)) return;
    c.invites = c.invites.filter((x) => now() - x < 60000);
    if (c.invites.length >= 6) return;
    c.invites.push(now());
    const o = this.online.get(id); if (!o) { send(c, { t: 'err', code: 'offline', msg: 'Your friend isn’t online right now.' }); return; }
    const w = c.lobby && !c.lobby.started ? 'race' : c.shard?.w; if (!w) return;
    send(o, { t: 'inv', id: me.id, nick: me.nick, w }); send(c, { t: 'ok', what: 'invite' });
  }

  // ------------------------------------------------------------ worlds
  private canShare(c: Conn, s: Shard): boolean {
    const me = c.row!.id;
    if (s.members.size >= s.cap) return false;
    for (const o of s.members) {
      const oid = o.row!.id;
      if (c.blocks.has(oid) || o.blocks.has(me)) return false;
      // friends-only kids (set by their grown-up) only ever meet friends
      if ((o.settings.fo || c.settings.fo) && !c.friends.has(oid)) return false;
    }
    return true;
  }

  private go(c: Conn, w: unknown, to?: unknown, at?: unknown) {
    const me = c.row!;
    if (typeof w !== 'string' || !(w in WORLDS) || w === 'mission') return;
    const world = w as WorldId;
    if (world === 'lab') {
      const owner = isInt(to, 1, 1e12) ? to : me.id;
      if (owner !== me.id && !c.friends.has(owner)) { send(c, { t: 'err', code: 'lab', msg: 'You can visit a lab after you become friends.' }); return; }
      const row = owner === me.id ? this.store.byId(me.id) : this.store.byId(owner);
      const all = labsOf(row?.lab), plots = Object.keys(all);
      if (!plots.length) { send(c, { t: 'err', code: 'lab', msg: owner === me.id ? 'Share your lab first!' : 'Your friend hasn’t shared a lab yet.' }); return; }
      const plot = typeof at === 'string' && all[at] ? at : plots[0];
      const key = `lab:${owner}:${plot}`;
      const s = this.shards.get(key) || { key, w: world, cap: WORLDS.lab.cap, owner, priv: true, members: new Set<Conn>() };
      if (c.shard === s) return;
      if (!this.canShare(c, s)) { send(c, { t: 'err', code: 'full', msg: 'That lab is busy right now. Try again soon!' }); return; }
      this.leaveShard(c);
      this.shards.set(key, s);
      send(c, { t: 'lab', owner, nick: row!.nick, plot, lab: all[plot], plots });
      this.enter(c, s);
      return;
    }
    // Science Island, or a town on a planet (each planet has its own crowds)
    const where = world === 'planet' ? (isPlanetId(at) ? at : null) : undefined;
    if (where === null) return;
    const base = where ? `planet:${where}` : 'island';
    const place = where ? 'that planet' : 'Science Island';
    const same = (s: Shard | null | undefined) => !!s && s.w === world && s.at === where;
    let target: Shard | undefined;
    if (!isInt(to, 1, 1e12) && same(c.shard)) return; // already here
    if (isInt(to, 1, 1e12)) {
      const f = this.online.get(to);
      if (!f || !c.friends.has(to) || !f.shard || !same(f.shard)) { send(c, { t: 'err', code: 'friend', msg: `Your friend isn’t on ${place} right now.` }); return; }
      if (f.shard === c.shard) return;
      if (!this.canShare(c, f.shard)) { send(c, { t: 'err', code: 'full', msg: f.shard.members.size >= f.shard.cap ? 'Your friend’s crowd is full right now!' : `You can’t join that crowd right now.` }); return; }
      target = f.shard;
    } else if (c.settings.fo) {
      // friends-only: your own private crowd, where friends can come to you
      const key = `${base}~${me.id}`;
      target = this.shards.get(key) || { key, w: world, at: where, cap: WORLDS[world].cap, owner: me.id, priv: true, members: new Set() };
    } else {
      // public: fill the liveliest crowd that still has room for a couple of friends
      let best: Shard | undefined;
      for (const s of this.shards.values()) if (same(s) && !s.priv && s.members.size < s.cap - 3 && this.canShare(c, s) && (!best || s.members.size > best.members.size)) best = s;
      target = best || { key: `${base}#${this.shardNo++}`, w: world, at: where, cap: WORLDS[world].cap, priv: false, members: new Set() };
    }
    if (c.shard === target) return;
    this.leaveShard(c);
    this.shards.set(target.key, target);
    this.enter(c, target);
  }

  private info(c: Conn): PlayerInfo { return { id: c.row!.id, nick: c.row!.nick, look: c.look, d: c.d || undefined }; }

  private enter(c: Conn, s: Shard) {
    s.members.add(c); c.shard = s; c.d = null; c.dirty = false;
    send(c, { t: 'world', w: s.w, at: s.at, key: s.key, owner: s.owner, crowd: s.members.size, others: [...s.members].filter((o) => o !== c).map((o) => this.info(o)) });
    if (s.mission) send(c, { t: 'mst', p: s.mission.p, got: [...s.mission.got], done: s.mission.done });
    const msg: ServerMsg = { t: 'join', p: this.info(c) };
    for (const o of s.members) if (o !== c) send(o, msg);
    this.note(c, `entered ${s.key}`);
    this.pushFriendsOf(c.row!.id);
  }

  leaveShard(c: Conn, tell = false) {
    const s = c.shard; if (!s) return;
    s.members.delete(c); c.shard = null; c.d = null;
    if (c.row) for (const o of s.members) send(o, { t: 'leave', id: c.row.id });
    if (!s.members.size) this.shards.delete(s.key);
    if (tell) send(c, { t: 'err', code: 'closed', msg: 'Your friend closed their lab.' });
    if (c.row) this.pushFriendsOf(c.row.id);
  }

  private toShard(c: Conn, m: ServerMsg) {
    const s = c.shard; if (!s) return;
    const str = JSON.stringify(m);
    for (const o of s.members) if (o.ws.readyState === 1) { o.ws.send(str); stats.out += str.length; }
  }

  // ------------------------------------------------------------ team missions
  private missionGo(c: Conn, p: unknown, to: unknown) {
    const me = c.row!;
    let target: Shard | undefined;
    if (isInt(to, 1, 1e12)) {
      // join a friend's crew, on whatever planet they're on
      const f = this.online.get(to);
      if (!f || !c.friends.has(to) || !f.shard?.mission) { send(c, { t: 'err', code: 'friend', msg: 'Your friend isn’t on a team mission right now.' }); return; }
      if (f.shard === c.shard) return;
      if (!this.canShare(c, f.shard)) { send(c, { t: 'err', code: 'full', msg: f.shard.members.size >= f.shard.cap ? 'That crew is full! (4 scientists max)' : 'You can’t join that crew right now.' }); return; }
      target = f.shard;
    } else {
      if (!isMissionId(p)) return;
      if (!c.settings.fo) {
        // public: join a crew on the same planet that's still working and has room
        for (const s of this.shards.values()) if (s.mission && !s.priv && s.mission.p === p && !s.mission.done && this.canShare(c, s) && (!target || s.members.size > target.members.size)) target = s;
      }
      target ||= { key: `mission#${this.shardNo++}`, w: 'mission', cap: WORLDS.mission.cap, owner: me.id, priv: c.settings.fo, members: new Set(), mission: { p, got: new Set(), done: false, t0: now() } };
    }
    this.leaveShard(c);
    this.shards.set(target.key, target);
    this.enter(c, target);
  }
  private missionState(s: Shard, by?: number, i?: number) {
    const r = s.mission!; const m: ServerMsg = { t: 'mst', p: r.p, got: [...r.got], done: r.done, by, i };
    for (const o of s.members) send(o, m);
  }
  private missionGet(c: Conn, i: unknown) {
    const s = c.shard, r = s?.mission; if (!s || !r || r.done) return;
    const spots = SPOTS[r.p];
    if (!isInt(i, 0, spots.length - 1) || r.got.has(i)) return;
    const def = EXPEDITIONS[r.p], spot = spots[i];
    if (def.kind === 'grab') {
      if (!near(c.d, spot, MISSION.grabR + MISSION.slack)) return;
    } else {
      // a two-scientist job: me plus at least one crewmate on the pad (a crew of one can do it alone)
      if (!near(c.d, spot, MISSION.pairR + MISSION.slack)) return;
      let n = 0; for (const o of s.members) if (near(o.d, spot, MISSION.pairR + MISSION.slack)) n++;
      if (n < Math.min(2, s.members.size)) return;
    }
    r.got.add(i); this.note(c, `mission ${r.p} job ${i}`);
    this.missionState(s, c.row!.id, i);
  }
  private missionHome(c: Conn) {
    const s = c.shard, r = s?.mission; if (!s || !r || r.done) return;
    if (r.got.size < SPOTS[r.p].length) return;
    // everyone has to be back at the rocket to blast off together
    for (const o of s.members) if (!near(o.d, ROCKET_SPOT, MISSION.homeR + MISSION.slack)) return;
    r.done = true; this.note(c, `mission ${r.p} complete in ${Math.round((now() - r.t0) / 1000)} s`);
    this.missionState(s);
  }

  // ------------------------------------------------------------ phrases + emotes
  private talk(c: Conn, kind: 'say' | 'emo', i: unknown) {
    const list = kind === 'say' ? PHRASES : EMOTES;
    if (!isInt(i, 0, list.length - 1)) return;
    const t = now();
    if (t - c.lastTalk < 1200) { if (++c.talkStrikes > 8) { this.store.mute(c.row!.id, t + 10 * 60000); c.row!.muted_until = t + 10 * 60000; send(c, { t: 'note', msg: 'Too many messages! Phrases are paused for 10 minutes.' }); } return; }
    c.lastTalk = t; c.talkStrikes = Math.max(0, c.talkStrikes - 1);
    this.note(c, kind === 'say' ? `said "${PHRASES[i].t}"` : `emote ${EMOTES[i].t}`);
    if (c.row!.muted_until > t) { send(c, { t: kind, id: c.row!.id, i }); return; } // muted kids only see their own
    const m: ServerMsg = { t: kind, id: c.row!.id, i };
    if (c.shard) this.toShard(c, m);
    else if (c.lobby) for (const o of c.lobby.members) send(o, m);
  }

  // ------------------------------------------------------------ reports
  private report(c: Conn, id: unknown, why: unknown) {
    const me = c.row!;
    if (!isInt(id, 1, 1e12) || id === me.id || !isInt(why, 0, REPORT_REASONS.length - 1)) return;
    if (this.store.reportsFiledSince(me.id, now() - 3600e3) >= 5) { send(c, { t: 'ok', what: 'report' }); return; }
    const o = this.online.get(id);
    const n = this.store.report(me.id, id, why, c.shard?.key || (c.lobby ? 'race' : 'friends'), o ? o.recent.slice(-20) : []);
    console.log(`report #${n} about player ${id} (${REPORT_REASONS[why]})`);
    // several different kids reporting the same player in a day pauses their phrases until a grown-up checks
    if (n >= this.cfg.muteReports && o?.row) { const until = now() + 864e5; this.store.mute(id, until); o.row.muted_until = until; }
    send(c, { t: 'ok', what: 'report' });
  }
  private note(c: Conn, what: string) { c.recent.push(`${new Date().toISOString().slice(11, 19)} ${what}`); if (c.recent.length > 30) c.recent.shift(); }

  // ------------------------------------------------------------ rocket races
  private raceJoin(c: Conn, rocket: unknown, withId?: unknown, team = false) {
    const me = c.row!;
    if (!c.settings.races) { send(c, { t: 'err', code: 'races', msg: 'Online races are turned off. A grown-up can turn them on.' }); return; }
    if (c.lobby && !c.lobby.over) return;
    c.rocket = cleanRocket(rocket);
    let lobby: Lobby | undefined;
    if (isInt(withId, 1, 1e12)) {
      const f = this.online.get(withId);
      lobby = f?.lobby && !f.lobby.started && c.friends.has(withId) ? f.lobby : undefined;
      if (!lobby || !this.canRace(c, lobby)) { send(c, { t: 'err', code: 'race', msg: 'That race already started or is full. Start your own and invite them!' }); return; }
    } else if (!c.settings.fo) {
      for (const l of this.lobbies) if (!l.priv && !l.started && l.team === team && this.canRace(c, l)) { lobby = l; break; }
    }
    if (!lobby) {
      // friends-only kids (and anyone who can't find a public race) get their own race room to invite friends into
      lobby = { id: this.lobbyNo++, priv: c.settings.fo, owner: c.settings.fo ? me.id : undefined, members: [], racers: [], team, tm: new Map(), timer: null, startsAt: null, started: 0, states: new Map(), done: new Map(), maxS: new Map(), endTimer: null, over: false };
      this.lobbies.add(lobby);
    }
    lobby.members.push(c); c.lobby = lobby;
    if (lobby.team) lobby.tm.set(me.id, this.pickTeam(lobby, isInt(withId, 1, 1e12) ? withId : undefined));
    this.note(c, `joined ${lobby.team ? 'team ' : ''}race ${lobby.id}`);
    if (!lobby.priv) {
      if (lobby.members.length >= RACE.max) this.raceStart(lobby, 3000);
      else if (lobby.members.length >= RACE.min && !lobby.timer) { lobby.startsAt = now() + RACE.waitMs; lobby.timer = setTimeout(() => this.raceStart(lobby!), RACE.waitMs); }
    }
    this.lobbyUpdate(lobby);
    this.pushFriendsOf(me.id);
  }
  private canRace(c: Conn, l: Lobby) {
    if (l.members.length >= RACE.max) return false;
    const me = c.row!.id;
    for (const o of l.members) {
      const oid = o.row!.id;
      if (c.blocks.has(oid) || o.blocks.has(me)) return false;
      if ((o.settings.fo || c.settings.fo) && !c.friends.has(oid)) return false;
    }
    return true;
  }
  // ---- team races: the smaller team gets the new pilot; a tie puts friends together
  private teamSizes(l: Lobby) { const n = TEAMS.map(() => 0); for (const o of l.members) { const k = l.tm.get(o.row!.id); if (k !== undefined) n[k]++; } return n; }
  private pickTeam(l: Lobby, friend?: number): number {
    const n = this.teamSizes(l), small = n.indexOf(Math.min(...n));
    const ft = friend !== undefined ? l.tm.get(friend) : undefined;
    return ft !== undefined && n[ft] <= n[small] ? ft : small;
  }
  private balanceTeams(l: Lobby) {
    if (!l.team) { l.tm.clear(); return; }
    for (const o of l.members) if (!l.tm.has(o.row!.id)) l.tm.set(o.row!.id, this.pickTeam(l));
    // someone left and one team is 2+ bigger: move the newest pilot over
    for (;;) {
      const n = this.teamSizes(l), big = n.indexOf(Math.max(...n)), small = n.indexOf(Math.min(...n));
      if (n[big] - n[small] < 2) return;
      const mover = [...l.members].reverse().find((o) => l.tm.get(o.row!.id) === big)!;
      l.tm.set(mover.row!.id, small);
    }
  }
  private raceSwitchTeam(c: Conn) {
    const l = c.lobby; if (!l || !l.team || l.started) return;
    const id = c.row!.id, mine = l.tm.get(id); if (mine === undefined) return;
    const other = (mine + 1) % TEAMS.length, n = this.teamSizes(l);
    if (Math.abs((n[other] + 1) - (n[mine] - 1)) > 1) { send(c, { t: 'err', code: 'team', msg: 'That would make the teams uneven. Wait for another pilot!' }); return; }
    l.tm.set(id, other); this.note(c, `switched to ${TEAMS[other].name}`); this.lobbyUpdate(l);
  }
  private lobbyUpdate(l: Lobby) {
    const m: ServerMsg = { t: 'rlobby', n: l.members.length, max: RACE.max, startsIn: l.startsAt ? Math.max(0, l.startsAt - now()) : null, owner: l.owner, team: l.team || undefined, members: l.members.map((o) => ({ id: o.row!.id, nick: o.row!.nick, tm: l.team ? l.tm.get(o.row!.id) : undefined })) };
    for (const o of l.members) send(o, m);
  }
  private raceStart(l: Lobby, delay = 0) {
    if (l.started) return;
    if (l.timer) clearTimeout(l.timer);
    if (delay) { l.startsAt = now() + delay; l.timer = setTimeout(() => this.raceStart(l), delay); this.lobbyUpdate(l); return; }
    if (l.members.length < RACE.min) { l.timer = null; l.startsAt = null; this.lobbyUpdate(l); return; }
    l.started = now() + RACE.countdownMs;
    this.balanceTeams(l);
    l.racers = l.members.map((o) => ({ id: o.row!.id, nick: o.row!.nick, rocket: o.rocket, tm: l.team ? l.tm.get(o.row!.id) : undefined }));
    const m: ServerMsg = { t: 'rgo', racers: l.racers, in: RACE.countdownMs, laps: RACE.laps };
    for (const o of l.members) send(o, m);
    for (const o of l.members) this.pushFriendsOf(o.row!.id);
    // nobody waits forever for a racer who wandered off
    l.endTimer = setTimeout(() => this.raceEnd(l), RACE.countdownMs + 6 * 60000);
  }
  private raceState(c: Conn, d: unknown) {
    const l = c.lobby; if (!l || !l.started || l.over) return;
    const v = cleanNums(d, 4, 10000); if (!v) return;
    const t = (now() - l.started) / 1000;
    // a rocket can't go faster than the fastest possible rocket with turbo
    const maxS = Math.max(0, t) * RACE.maxSpeed + 30;
    if (v[0] > maxS) v[0] = maxS;
    v[1] = Math.max(-4, Math.min(4, v[1])); v[2] = Math.max(-4, Math.min(4, v[2]));
    l.states.set(c.row!.id, v);
  }
  private raceFinish(c: Conn, time: unknown) {
    const l = c.lobby; if (!l || !l.started || l.over || l.done.has(c.row!.id)) return;
    const real = (now() - l.started) / 1000;
    const minimum = (RACE.laps * RACE.trackLen) / RACE.maxSpeed;
    if (typeof time !== 'number' || !Number.isFinite(time) || time < minimum || time > real + 2) { this.note(c, `impossible finish ${time}`); return; }
    l.done.set(c.row!.id, Math.round(time * 100) / 100);
    if (l.done.size >= l.members.length) this.raceEnd(l);
    else if (l.done.size === 1) { if (l.endTimer) clearTimeout(l.endTimer); l.endTimer = setTimeout(() => this.raceEnd(l), RACE.finishGraceMs); }
  }
  private raceEnd(l: Lobby) {
    if (l.over) return;
    l.over = true;
    if (l.endTimer) clearTimeout(l.endTimer);
    const order = l.racers.map((r) => ({ id: r.id, nick: r.nick, time: l.done.get(r.id) ?? null, tm: r.tm }))
      .sort((a, b) => (a.time ?? 1e9) - (b.time ?? 1e9) || (l.states.get(b.id)?.[0] || 0) - (l.states.get(a.id)?.[0] || 0));
    const m: ServerMsg = { t: 'rend', order, teams: l.team ? teamScore(order) : undefined };
    for (const o of l.members) { send(o, m); o.lobby = null; }
    this.lobbies.delete(l);
    for (const o of l.members) if (o.row) this.pushFriendsOf(o.row.id);
  }
  leaveLobby(c: Conn) {
    const l = c.lobby; if (!l) return;
    c.lobby = null;
    l.members = l.members.filter((o) => o !== c);
    if (l.started && !l.over) {
      for (const o of l.members) send(o, { t: 'rleft', id: c.row?.id || 0 });
      if (!l.members.length || l.done.size >= l.members.length) this.raceEnd(l);
    } else if (!l.started) {
      if (!l.members.length) { if (l.timer) clearTimeout(l.timer); this.lobbies.delete(l); }
      else {
        if (l.priv && c.row && l.owner === c.row.id) l.owner = l.members[0].row!.id;
        if (l.members.length < RACE.min && l.timer) { clearTimeout(l.timer); l.timer = null; l.startsAt = null; }
        if (c.row) l.tm.delete(c.row.id);
        this.balanceTeams(l);
        this.lobbyUpdate(l);
      }
    }
    if (c.row) this.pushFriendsOf(c.row.id);
  }

  // ------------------------------------------------------------ 10 times a second
  private tick() {
    for (const s of this.shards.values()) {
      const d: number[][] = [];
      for (const c of s.members) if (c.dirty && c.d) { d.push([c.row!.id, ...c.d]); c.dirty = false; }
      if (!d.length) continue;
      const str = JSON.stringify({ t: 'snap', d });
      for (const c of s.members) if (c.ws.readyState === 1) { c.ws.send(str); stats.out += str.length; }
    }
    for (const l of this.lobbies) {
      if (!l.started || l.over) continue;
      const d: number[][] = [];
      l.racers.forEach((r, i) => { const v = l.states.get(r.id); if (v) d.push([i, ...v]); });
      if (!d.length) continue;
      const str = JSON.stringify({ t: 'rs', d });
      for (const c of l.members) if (c.ws.readyState === 1) { c.ws.send(str); stats.out += str.length; }
    }
  }

  // ------------------------------------------------------------ grown-up controls (admin page)
  setOpen(open: boolean, msg?: string) {
    this.open = open; if (msg) this.closedMsg = msg;
    if (!open) for (const c of [...this.conns]) this.kick(c, 'closed', this.closedMsg);
  }
  announce(msg: string) { const m: ServerMsg = { t: 'note', msg: msg.slice(0, 200) }; for (const c of this.conns) if (c.row) send(c, m); }
  kickId(id: number, msg = 'A grown-up who runs Planet Violet paused your online play.') { const c = this.online.get(id); if (c) this.kick(c, 'kicked', msg); }
  snapshot() {
    const worlds: Record<string, number> = {};
    for (const s of this.shards.values()) worlds[s.key] = s.members.size;
    return {
      online: this.online.size, connections: this.conns.size, open: this.open, worlds,
      races: [...this.lobbies].map((l) => ({ id: l.id, racers: l.members.length, started: !!l.started, priv: l.priv, team: l.team })),
      players: [...this.online.values()].map((c) => ({ id: c.row!.id, nick: c.row!.nick, where: c.shard?.key || (c.lobby ? `race ${c.lobby.id}` : 'menu'), muted: c.row!.muted_until > now(), fo: c.settings.fo })),
    };
  }
  recentOf(id: number) { return this.online.get(id)?.recent || []; }
}
