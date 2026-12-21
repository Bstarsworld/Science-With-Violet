// Online play: the connection to the Planet Violet game server. Nothing here runs until a grown-up
// turns online play on (see components/online). No 3D code in here, so it stays out of the main bundle.
import { useSyncExternalStore } from 'react';
import { PROTOCOL, CONSENT_VERSION, NICK_A, NICK_N, type ServerMsg, type FriendInfo, type PlayerInfo, type Settings, type WorldId, type RacerInfo, type MissionId } from '../../server/src/shared';
import { getProgress } from '../store/progress';
import { getSpace } from '../store/space';
import { rankFor, xpOf } from '../data/ranks';
import { toast } from '../ui';
export { PHRASES, EMOTES, REPORT_REASONS, NICK_A, NICK_N, CONSENT_VERSION, RACE, WORLDS, TEAMS, TEAM_POINTS, teamScore, EXPEDITIONS, MISSION, MISSION_R, ROCKET_SPOT, missionSpots, isMissionId } from '../../server/src/shared';
export type { FriendInfo, PlayerInfo, Settings, WorldId, RacerInfo, MissionId };

export const MMO_URL: string = import.meta.env.VITE_MMO_URL
  || (import.meta.env.DEV && typeof window !== 'undefined' ? `ws://${window.location.hostname}:8787/ws` : 'wss://play.sciencewithviolet.com/ws');

// ---------------------------------------------------------------- what the grown-up chose (this device only)
export type Family = {
  cv: number; at: string; // which version of the notice they agreed to, and when
  settings: Settings;
  approveFriends: boolean; // a grown-up has to say yes to each new friend
  minutes: number; // daily online time, 0 = no limit
  tok?: string; // this device's secret key for its online scientist
  pick?: [number, number]; // the nickname words
  used?: { day: string; secs: number };
  paused?: boolean; // a grown-up paused online play
  sharedPlot?: string; // which of my labs friends can visit
};
const FKEY = 'swv-online-v1';
let family: Family | null = null, familyLoaded = false;
export function getFamily(): Family | null {
  if (!familyLoaded && typeof window !== 'undefined') {
    familyLoaded = true;
    try { const raw = localStorage.getItem(FKEY); if (raw) family = JSON.parse(raw); } catch { /* private mode */ }
  }
  return family && family.cv === CONSENT_VERSION ? family : null;
}
export function setFamily(f: Family | null) {
  family = f; familyLoaded = true;
  try { if (f) localStorage.setItem(FKEY, JSON.stringify(f)); else localStorage.removeItem(FKEY); } catch { /* ignore */ }
  emit();
}
const today = () => new Date().toISOString().slice(0, 10);
export const minutesLeft = (f: Family) => (f.minutes ? Math.max(0, f.minutes - Math.floor((f.used?.day === today() ? f.used.secs : 0) / 60)) : Infinity);

// ---------------------------------------------------------------- live state
export type Remote = { id: number; nick: string; look: Record<string, unknown> | null; d: number[] | null; prev: number[] | null; at: number; talk?: { kind: 'say' | 'emo'; i: number; at: number } };
export type Status = 'off' | 'connecting' | 'online' | 'stopped';
export type Lobby = { n: number; max: number; startsIn: number | null; at: number; owner?: number; team?: boolean; members: { id: number; nick: string; tm?: number }[] };
export type RaceGo = { racers: RacerInfo[]; startAt: number; laps: number; key: number };
export type MissionRun = { p: MissionId; got: number[]; done: boolean; by?: number; i?: number; at: number };
export type RaceEnd = { order: { id: number; nick: string; time: number | null; tm?: number }[]; teams?: { pts: number[]; win: number } };
export type MmoState = {
  status: Status; msg: string;
  me: { id: number; nick: string; code: string } | null;
  friends: FriendInfo[]; reqs: { id: number; nick: string }[];
  world: { w: WorldId; key: string; owner?: number } | null;
  roster: { id: number; nick: string }[]; // who is in my world crowd (not me)
  invites: { id: number; nick: string; w: WorldId | 'race'; at: number }[];
  visit: { owner: number; nick: string; plot: string; lab: Record<string, unknown>; plots?: string[] } | null; // the friend's lab I'm standing in (and their other shared labs)
  sharedLab: boolean; sharedLabs: string[]; // which of my homes friends can visit
  lobby: Lobby | null; go: RaceGo | null; end: RaceEnd | null;
  data: Record<string, unknown> | null; // the grown-up's download
  raceWith: number | null; // a friend's race to join
  mission: MissionRun | null; // the team mission my crew is on
  missionWith: number | null; // a friend's crew to join
  v: number;
};
const BASE: MmoState = { status: 'off', msg: '', me: null, friends: [], reqs: [], world: null, roster: [], invites: [], visit: null, sharedLab: false, sharedLabs: [], lobby: null, go: null, end: null, data: null, raceWith: null, mission: null, missionWith: null, v: 0 };
let S: MmoState = BASE;
const listeners = new Set<() => void>();
function emit() { listeners.forEach((l) => l()); }
function set(p: Partial<MmoState>) { S = { ...S, ...p, v: S.v + 1 }; emit(); }
// dev only: lets a test fill in pretend friend requests
if (import.meta.env.DEV && typeof window !== 'undefined') setTimeout(() => Object.assign(window, { __mmoSet: set, __mmoMsg: onMsg }));
export const getMmo = () => S;
export const subscribeMmo = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useMmo = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => S, () => BASE);
export const useFamily = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, getFamily, () => null);

// other kids, read every frame by the 3D scenes (kept out of React state on purpose)
export const remotes = new Map<number, Remote>();
// rocket race positions by racer number: [distance, x, y, boosting]
export const raceStates = new Map<number, { d: number[]; prev: number[] | null; at: number; pat: number }>();

// ---------------------------------------------------------------- a tiny side channel between kids' devices
// The live server relays a scientist's look to everyone in the crowd. Its "rank" word can carry a few extra
// lowercase letters, so two devices can pass along a friend invite or a gift without a server update.
// Only codes and catalog numbers travel this way, never anything a kid typed.
const AZ = 'abcdefghijklmnopqrstuvwxyz';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // same as the server's friend codes
export function enc26(n: number, w: number): string | null {
  let out = '';
  for (let i = 0; i < w; i++) { out += AZ[n % 26]; n = Math.floor(n / 26); }
  return n === 0 ? out : null;
}
export function dec26(s: string): number { let n = 0; for (let i = s.length - 1; i >= 0; i--) { const k = AZ.indexOf(s[i]); if (k < 0) return -1; n = n * 26 + k; } return n; }
export function codeToNum(code: string): number | null {
  const c = code.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 8) return null;
  let n = 0; for (const ch of c) { const k = CODE_CHARS.indexOf(ch); if (k < 0) return null; n = n * 32 + k; } return n;
}
export function numToCode(n: number): string { let c = ''; for (let i = 0; i < 8; i++) { c = CODE_CHARS[n % 32] + c; n = Math.floor(n / 32); } return `${c.slice(0, 4)}-${c.slice(4)}`; }
export type Side = { from: number; kind: 'f'; to: number; code: string } | { from: number; kind: 'g'; to: number; gift: number; nonce: number };
const sideListeners = new Set<(m: Side) => void>();
export const onSide = (l: (m: Side) => void) => { sideListeners.add(l); return () => { sideListeners.delete(l); }; };
function readSide(from: number, look: Record<string, unknown> | null | undefined): Record<string, unknown> | null {
  if (!look || typeof look.rank !== 'string' || look.rank.length < 2) return look || null;
  const r = look.rank, kind = r[1], to = dec26(r.slice(2, 6));
  const clean = { ...look, rank: r[0] };
  if (!S.me || to !== S.me.id || from === S.me.id) return clean;
  if (kind === 'f' && r.length === 15) { const n = dec26(r.slice(6)); if (n >= 0) sideListeners.forEach((l) => l({ from, kind: 'f', to, code: numToCode(n) })); }
  if (kind === 'g' && r.length === 10) { const gift = dec26(r.slice(6, 8)), nonce = dec26(r.slice(8, 10)); if (gift >= 0 && nonce >= 0) sideListeners.forEach((l) => l({ from, kind: 'g', to, gift, nonce })); }
  return clean;
}
/** send a few letters to one kid in my crowd, then put my look straight back */
export function sendSide(kind: 'f' | 'g', to: number, body: string): boolean {
  const id = enc26(to, 4); if (!id || !S.world || !ws || ws.readyState !== 1) return false;
  const { name: _n, ...look } = (getProgress().look || {}) as Record<string, unknown>;
  const rank = 'abcdefghijk'[rankFor(xpOf(getSpace())).n] + kind + id + body;
  if (!/^[a-z]{1,16}$/.test(rank)) return false;
  send({ t: 'look', look: { ...look, rank } });
  setLook();
  return true;
}

// ---------------------------------------------------------------- the connection
let ws: WebSocket | null = null;
let want = false; // should we be connected?
let retry = 0, retryTimer: ReturnType<typeof setTimeout> | null = null, clock: ReturnType<typeof setInterval> | null = null;
let wantWorld: { w: WorldId; to?: number; at?: string; auto?: boolean } | null = null;
let wantMission: { p?: MissionId; to?: number } | null = null;

function send(m: Record<string, unknown>) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }

export function connect() {
  const f = getFamily(); if (!f || f.paused || typeof window === 'undefined') return;
  if (minutesLeft(f) <= 0) { set({ status: 'stopped', msg: 'Online time is done for today. See you tomorrow!' }); return; }
  want = true;
  if (ws && ws.readyState <= 1) return;
  set({ status: 'connecting', msg: '' });
  let sock: WebSocket;
  try { sock = new WebSocket(MMO_URL); } catch { fail(); return; }
  ws = sock;
  sock.onopen = () => {
    retry = 0;
    const fam = getFamily()!;
    const { name: _n, ...look } = (getProgress().look || {}) as Record<string, unknown>; // the typed name never leaves this device
    sock.send(JSON.stringify({ t: 'hi', v: PROTOCOL, cv: fam.cv, tok: fam.tok, pick: fam.pick, settings: fam.settings, look: { ...look, rank: 'abcdefghijk'[rankFor(xpOf(getSpace())).n] } }));
  };
  sock.onmessage = (e) => { try { onMsg(JSON.parse(String(e.data))); } catch (err) { console.error(err); } };
  sock.onclose = () => { if (ws === sock) { ws = null; clearRoom(); if (want && S.status !== 'stopped') fail(); } };
  sock.onerror = () => { /* onclose follows */ };
  if (!clock) clock = setInterval(countTime, 15000);
}
function fail() {
  set({ status: 'connecting', msg: retry > 2 ? 'Can’t reach Planet Violet right now. Still trying…' : '' });
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = setTimeout(connect, Math.min(15000, 1000 * 2 ** retry++));
}
export function disconnect(status: Status = 'off', msg = '') {
  want = false; if (retryTimer) clearTimeout(retryTimer);
  if (clock) { clearInterval(clock); clock = null; }
  const s = ws; ws = null; s?.close();
  clearRoom(); set({ status, msg, lobby: null, go: null });
}
function clearRoom() { remotes.clear(); raceStates.clear(); if (S.world || S.roster.length || S.mission) set({ world: null, roster: [], visit: null, mission: null }); }

function countTime() {
  const f = getFamily(); if (!f || S.status !== 'online' || document.hidden) return;
  const d = today(), used = f.used?.day === d ? f.used.secs : 0;
  setFamily({ ...f, used: { day: d, secs: used + 15 } });
  if (minutesLeft(getFamily()!) <= 0) { disconnect('stopped', 'Online time is done for today. See you tomorrow!'); toast('Online time is done for today. See you tomorrow!', '⏰'); }
}

let freqHook: ((id: number, nick: string) => boolean) | null = null;
// ---------------------------------------------------------------- private homes: friends come in only when you invite them
// A home is opened on the server only while its owner is inside it and has invited someone; leaving closes it again.
// A visitor's device only opens a friend's home after that friend sent an invite (kept for 3 hours).
let hosting: string | null = null;
/** the home I'm inside with my door open to invited friends (null when I leave) */
export const setHosting = (plot: string | null) => { hosting = plot; };
const LAB_INVITE_MS = 3 * 3600 * 1000;
const labOk = new Map<number, number>();
/** did this friend invite me to their home? */
export const labAllowed = (id: number) => { const t = labOk.get(id); return !!t && Date.now() - t < LAB_INVITE_MS && S.friends.some((f) => f.id === id); };
/** invites to show in the phone: lab invites last 3 hours, the rest 15 minutes */
export const phoneInvites = () => S.invites.filter((i) => Date.now() - i.at < (i.w === 'lab' ? LAB_INVITE_MS : 15 * 60000));

/** social.ts answers friend requests from kids I just invited by tapping them */
export const setFreqHook = (f: (id: number, nick: string) => boolean) => { freqHook = f; };

function roster() { return [...remotes.values()].map((r) => ({ id: r.id, nick: r.nick })); }

function onMsg(m: ServerMsg) {
  switch (m.t) {
    case 'welcome': {
      const f = getFamily(); if (f && m.tok) setFamily({ ...f, tok: m.tok });
      set({ status: 'online', msg: '', me: { id: m.id, nick: m.nick, code: m.code }, friends: m.friends, reqs: m.reqs, sharedLab: m.lab, sharedLabs: m.labs || [] });
      if (m.note) toast(m.note, '📣');
      // homes stay private: close any left open from before (except the one I'm in with friends right now)
      for (const p of m.labs || []) if (p !== hosting) send({ t: 'unlab', plot: p });
      if (wantMission) send({ t: 'mgo', p: wantMission.p, to: wantMission.to });
      else if (wantWorld) { if (wantWorld.w === 'planet' && wantWorld.at && wantWorld.to === undefined) { const f = m.friends.find((x) => x.on && x.w === 'planet' && x.at === wantWorld!.at); if (f) { wantWorld.to = f.id; wantWorld.auto = true; } } send({ t: 'go', w: wantWorld.w, to: wantWorld.to, at: wantWorld.at }); }
      return;
    }
    case 'world': {
      remotes.clear();
      for (const o of m.others) remotes.set(o.id, { id: o.id, nick: o.nick, look: readSide(-1, o.look), d: o.d || null, prev: null, at: performance.now() });
      set({ world: { w: m.w, key: m.key, owner: m.owner }, roster: roster(), visit: m.w === 'lab' ? S.visit : null, mission: m.w === 'mission' ? S.mission : null });
      return;
    }
    case 'join': remotes.set(m.p.id, { id: m.p.id, nick: m.p.nick, look: readSide(-1, m.p.look), d: m.p.d || null, prev: null, at: performance.now() }); set({ roster: roster() }); return;
    case 'leave': remotes.delete(m.id); set({ roster: roster() }); return;
    case 'snap': { const t = performance.now(); for (const row of m.d) { const r = remotes.get(row[0]); if (r) { r.prev = r.d; r.d = row.slice(1); r.at = t; } } return; }
    case 'look': { const look = readSide(m.id, m.look); const r = remotes.get(m.id); if (r && look && JSON.stringify(look) !== JSON.stringify(r.look)) { r.look = look; set({}); } return; }
    case 'say': case 'emo': { const r = remotes.get(m.id); if (r) r.talk = { kind: m.t, i: m.i, at: performance.now() }; else if (S.me && m.id === S.me.id) myTalk.current = { kind: m.t, i: m.i, at: performance.now() }; talkListeners.forEach((l) => l(m.id, m.t, m.i)); return; }
    case 'friends': set({ friends: m.friends, reqs: m.reqs }); return;
    case 'freq': if (!freqHook?.(m.id, m.nick)) toast(`${m.nick} wants to be friends! Open 🌍 Online to say yes.`, '💌'); return;
    case 'inv': if (m.w === 'lab') labOk.set(m.id, Date.now()); set({ invites: [...S.invites.filter((i) => !(i.id === m.id && i.w === m.w)), { id: m.id, nick: m.nick, w: m.w, at: Date.now() }].slice(-6) }); toast(`${m.nick} invited you to ${m.w === 'race' ? 'a rocket race' : m.w === 'lab' ? 'their home! Open your 📱 to visit' : m.w === 'mission' ? 'their team mission' : 'Space Explorers'}!`, '💌'); return;
    case 'mst': set({ mission: { p: m.p, got: m.got, done: m.done, by: m.by, i: m.i, at: Date.now() } }); return;
    case 'lab': set({ visit: { owner: m.owner, nick: m.nick, plot: m.plot, lab: m.lab, plots: m.plots } }); return;
    case 'rlobby': set({ lobby: { n: m.n, max: m.max, startsIn: m.startsIn, at: Date.now(), owner: m.owner, team: m.team, members: m.members }, end: null }); return;
    case 'rgo': raceStates.clear(); set({ go: { racers: m.racers, startAt: performance.now() + m.in, laps: m.laps, key: Date.now() }, lobby: null, end: null }); return;
    case 'rs': { const t = performance.now(); for (const row of m.d) { const o = raceStates.get(row[0]); raceStates.set(row[0], { d: row.slice(1), prev: o ? o.d : null, at: t, pat: o ? o.at : t }); } return; }
    case 'rleft': set({ go: S.go ? { ...S.go, racers: S.go.racers.map((r) => (r.id === m.id ? { ...r, left: true } as RacerInfo : r)) } : null }); return;
    case 'rend': set({ end: { order: m.order, teams: m.teams }, lobby: null }); return;
    case 'ok':
      if (m.what === 'request') toast(`Friend request sent to ${m.info?.nick}!`, '💌');
      if (m.what === 'friend') toast(`You and ${m.info?.nick} are friends now!`, '🤝');
      if (m.what === 'lab' || m.what === 'unlab') { const labs = (m.info?.labs as string[] | undefined) || []; set({ sharedLabs: labs, sharedLab: labs.length > 0 }); }
      if (m.what === 'report') toast('Thanks for telling us. A grown-up will check.', '🛡️');
      if (m.what === 'block') toast('Blocked. You won’t see each other online.', '🛡️');
      if (m.what === 'invite') toast('Invite sent!', '💌');
      if (m.what === 'del') { const f = getFamily(); if (f) setFamily({ ...f, tok: undefined }); }
      return;
    case 'err': {
      // couldn't land in a friend's crowd (they moved, or it's full)? land in any crowd on that planet instead
      if ((m.code === 'friend' || m.code === 'full') && wantWorld?.w === 'planet' && wantWorld.to !== undefined) {
        const auto = wantWorld.auto; wantWorld = { w: 'planet', at: wantWorld.at }; send({ t: 'go', w: 'planet', at: wantWorld.at });
        if (auto) return;
      }
      // the friend I'm visiting went home and closed the door: their invite is used up
      if (m.code === 'closed') { if (S.visit) labOk.delete(S.visit.owner); wantWorld = null; remotes.clear(); set({ world: null, roster: [], visit: null }); toast('Your friend closed their door. Thanks for visiting!', '🏡'); return; }
      // a friend's home that isn't open: their door is closed (homes open only while the owner is inside)
      if (m.code === 'lab' && /hasn.t shared/.test(m.msg)) { toast('Your friend’s door is closed right now. Wait for a new invite in your 📱!', '🔒'); return; }
      toast(m.msg, '🪐'); return;
    }
    case 'note': toast(m.msg, '📣'); return;
    case 'data': set({ data: m.data }); return;
    case 'pong': return;
    case 'bye': {
      if (m.why === 'restart') { ws?.close(); return; } // reconnects by itself
      disconnect('stopped', m.msg);
      if (m.why === 'consent') setFamily(null);
      return;
    }
  }
}

// ---------------------------------------------------------------- actions
export const goWorld = (w: WorldId, to?: number) => { wantWorld = { w, to }; send({ t: 'go', w, to }); };
// a page with a world in it (Science Island) calls this when it opens; keeps a pending "join my friend"
export const enterWorld = (w: WorldId) => { if (wantWorld?.w !== w) wantWorld = { w }; send({ t: 'go', w, to: wantWorld.to }); };
// a planet town: everyone on the same planet (or just friends, with friends-only on)
/** stand in one of my own shared homes, so visiting friends see me */
export const goMyLab = (plot: string) => { wantWorld = { w: 'lab', at: plot }; send({ t: 'go', w: 'lab', at: plot }); };
/** land in a planet town; with a friend there, land in their crowd so you see each other */
export const enterPlanet = (at: string, to?: number) => {
  const f = to ?? S.friends.find((x) => x.on && x.w === 'planet' && x.at === at)?.id;
  wantWorld = { w: 'planet', at, to: f, auto: to === undefined }; send({ t: 'go', w: 'planet', at, to: f });
};
export const leaveWorld = () => { wantWorld = null; send({ t: 'off' }); remotes.clear(); set({ world: null, roster: [], visit: null }); };
let lastMove = 0, lastSent = '';
export function move(d: number[]) {
  const t = performance.now(); if (t - lastMove < 100 || !S.world) return;
  const r = d.map((x) => Math.round(x * 100) / 100), key = r.join(',');
  if (key === lastSent && t - lastMove < 3000) return; // standing still: say so only now and then
  lastMove = t; lastSent = key; send({ t: 'm', d: r });
}
export const myTalk: { current: { kind: 'say' | 'emo'; i: number; at: number } | null } = { current: null };
const talkListeners = new Set<(id: number, kind: 'say' | 'emo', i: number) => void>();
export const onTalk = (l: (id: number, kind: 'say' | 'emo', i: number) => void) => { talkListeners.add(l); return () => { talkListeners.delete(l); }; };
export const talk = (kind: 'say' | 'emo', i: number) => send({ t: kind, i });
export const addFriend = (code: string) => send({ t: 'fadd', code });
export const answerFriend = (id: number, yes: boolean) => send({ t: yes ? 'fok' : 'fno', id });
export const removeFriend = (id: number) => send({ t: 'fdel', id });
export const invite = (id: number) => send({ t: 'inv', id });
export const block = (id: number) => { send({ t: 'block', id }); remotes.delete(id); set({ roster: roster() }); };
export const report = (id: number, why: number) => send({ t: 'report', id, why });
export const shareLab = (plot: string, lab: unknown) => send({ t: 'lab', plot, lab });
export const unshareLab = (plot?: string) => send({ t: 'unlab', plot });
export const visitLab = (id: number, plot?: string) => { wantWorld = { w: 'lab', to: id, at: plot }; send({ t: 'vlab', id, plot }); };
/** my look for other kids, plus my Space Explorer rank badge (as a letter: a = Space Cadet … k = Space Legend) */
export const setLook = () => { const { name: _n, ...look } = (getProgress().look || {}) as Record<string, unknown>; send({ t: 'look', look: { ...look, rank: 'abcdefghijk'[rankFor(xpOf(getSpace())).n] } }); };
export const rankOfLook = (look: Record<string, unknown> | null | undefined) => { const r = typeof look?.rank === 'string' && look.rank ? 'abcdefghijk'.indexOf(look.rank[0]) : -1; return r < 0 ? 0 : r; };
export const rename = (pick: [number, number]) => { const f = getFamily(); if (f) setFamily({ ...f, pick }); send({ t: 'name', pick }); };
export const updateSettings = (s: Settings) => { const f = getFamily(); if (f) setFamily({ ...f, settings: s }); send({ t: 'set', settings: s }); };
export const joinRace = (rocket: unknown, withId?: number, team = false) => { set({ end: null, go: null }); send({ t: 'rq', rocket, with: withId, team }); };
export const switchTeam = () => send({ t: 'rteam' });
export const setRaceMode = (team: boolean) => send({ t: 'rmode', team });
export const startRaceNow = () => send({ t: 'rstart' });
export const leaveRace = () => { send({ t: 'rl' }); set({ lobby: null, go: null }); };
export const raceState = (d: number[]) => send({ t: 'rs', d: d.map((x) => Math.round(x * 100) / 100) });
export const raceFinish = (time: number) => send({ t: 'rf', time });
export const clearRaceEnd = () => set({ end: null, go: null });
export const setRaceWith = (id: number | null) => set({ raceWith: id });
// team missions
export const goMission = (p?: MissionId, to?: number) => { wantMission = { p, to }; wantWorld = null; set({ mission: null }); send({ t: 'mgo', p, to }); };
export const missionGet = (i: number) => send({ t: 'mget', i });
export const missionHome = () => send({ t: 'mhome' });
export const leaveMission = () => { wantMission = null; send({ t: 'off' }); remotes.clear(); set({ world: null, roster: [], mission: null }); };
export const setMissionWith = (id: number | null) => set({ missionWith: id });
export const requestData = () => { set({ data: null }); send({ t: 'export' }); };
export const dismissInvite = (id: number, w?: string) => set({ invites: S.invites.filter((i) => !(i.id === id && (!w || i.w === w))) });
export function deleteEverything(): Promise<void> {
  return new Promise((done) => {
    if (S.status === 'online' && ws) { send({ t: 'del' }); setTimeout(() => { disconnect(); setFamily(null); done(); }, 600); }
    else { disconnect(); setFamily(null); done(); }
  });
}
export const randomPick = (): [number, number] => [Math.floor(Math.random() * NICK_A.length), Math.floor(Math.random() * NICK_N.length)];

// smooth movement: where a remote kid is right now, between their last two updates
export function lerpRemote(r: Remote, out: number[]): number[] | null {
  if (!r.d) return null;
  if (!r.prev || r.prev.length !== r.d.length) { for (let i = 0; i < r.d.length; i++) out[i] = r.d[i]; return out; }
  const k = Math.min(1, (performance.now() - r.at) / 110);
  for (let i = 0; i < r.d.length; i++) out[i] = r.prev[i] + (r.d[i] - r.prev[i]) * k;
  return out;
}
