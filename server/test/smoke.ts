// End-to-end check: starts a real server on a spare port with an empty database, then plays through
// every feature with pretend kids. Run: npm test
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { CONSENT_VERSION, PROTOCOL, RACE, ROCKET_SPOT, missionSpots, teamScore, type ServerMsg } from '../src/shared.ts';

const PORT = 18000 + Math.floor(Math.random() * 1000), APORT = PORT + 1;
const dir = mkdtempSync(path.join(tmpdir(), 'violet-'));
const TOKEN = 'test-admin-token-1234567890';
const srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(import.meta.dirname, '../src/main.ts')], {
  env: { ...process.env, PORT: String(PORT), ADMIN_PORT: String(APORT), ADMIN_HOST: '127.0.0.1', ADMIN_TOKEN: TOKEN, DB_FILE: path.join(dir, 'test.db'), ALLOWED_ORIGINS: 'https://sciencewithviolet.com', TRUST_CLOUDFLARE: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let log = ''; srv.stdout!.on('data', (d) => { log += d; });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const ok = (cond: unknown, what: string) => { if (cond) console.log('  ✓', what); else { failed++; console.log('  ✗', what); } };

type Kid = { ws: WebSocket; msgs: ServerMsg[]; send: (m: object) => void; wait: <T extends ServerMsg['t']>(t: T, f?: (m: Extract<ServerMsg, { t: T }>) => boolean, ms?: number) => Promise<Extract<ServerMsg, { t: T }>>; me?: Extract<ServerMsg, { t: 'welcome' }> };
function kid(origin = 'https://sciencewithviolet.com'): Promise<Kid> {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { origin });
    const k: Kid = {
      ws, msgs: [], send: (m) => ws.send(JSON.stringify(m)),
      wait: (t, f, ms = 3000) => new Promise((ok2, no) => {
        const seen = k.msgs.findIndex((m) => m.t === t && (!f || f(m as never)));
        if (seen >= 0) { const [m] = k.msgs.splice(seen, 1); ok2(m as never); return; }
        const timer = setTimeout(() => no(new Error(`timed out waiting for ${t}`)), ms);
        const on = () => { const i = k.msgs.findIndex((m) => m.t === t && (!f || f(m as never))); if (i >= 0) { clearTimeout(timer); ws.off('message', on); const [m] = k.msgs.splice(i, 1); ok2(m as never); } };
        ws.on('message', on);
      }),
    };
    ws.on('message', (d) => { k.msgs.push(JSON.parse(String(d))); });
    ws.on('open', () => res(k)); ws.on('error', rej); ws.on('unexpected-response', (_q, r) => rej(new Error('refused ' + r.statusCode)));
  });
}
const hello = async (k: Kid, extra: object = {}) => { k.send({ t: 'hi', v: PROTOCOL, cv: CONSENT_VERSION, settings: { fo: false, races: true }, look: { skin: '#a86c48', hairStyle: 'afro', name: 'Real Name' }, ...extra }); k.me = await k.wait('welcome'); return k.me; };
const adm = async (u: string, b?: object) => (await fetch(`http://127.0.0.1:${APORT}${u}`, { method: b ? 'POST' : 'GET', headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined })).json();

try {
  for (let i = 0; i < 50 && !log.includes('game server'); i++) await sleep(100);
  console.log('server up');

  console.log('safety at the door');
  await kid('https://evil.example').then(() => ok(false, 'other websites are refused'), () => ok(true, 'other websites are refused'));
  const nc = await kid(); nc.send({ t: 'hi', v: PROTOCOL, cv: 0, settings: {} });
  ok((await nc.wait('bye')).why === 'consent', 'no grown-up consent = no online play');

  console.log('new scientists');
  const a = await kid(), b = await kid(), c = await kid();
  const ma = await hello(a, { pick: [0, 0] }), mb = await hello(b), mc = await hello(c, { settings: { fo: true, races: true } });
  ok(ma.tok && ma.code && /^Cosmic Otter \d\d$/.test(ma.nick), `nickname from the word lists (${ma.nick}) and friend code ${ma.code}`);
  const exp = (await (a.send({ t: 'export' }), a.wait('data'))).data as { player: { look: Record<string, unknown> } };
  ok(exp.player.look && !('name' in exp.player.look), 'the typed scientist name is never stored');

  console.log('Science Island');
  a.send({ t: 'go', w: 'island' }); const wa = await a.wait('world');
  b.send({ t: 'go', w: 'island' }); const wb = await b.wait('world');
  ok(wa.key === wb.key && wb.others.some((o) => o.id === ma.id), 'two kids land in the same crowd and see each other');
  ok((await a.wait('join')).p.id === mb.id, 'the first kid sees the second arrive');
  a.send({ t: 'm', d: [1, 15.9, 2, 0, 0, 1, 0, 1] });
  const snap = await b.wait('snap'); ok(snap.d.some((r) => r[0] === ma.id && r[2] === 15.9), 'movement reaches the other kid');
  a.send({ t: 'say', i: 0 }); ok((await b.wait('say')).i === 0, 'preset phrase delivered');
  a.send({ t: 'say', i: 999 }); a.send({ t: 'say', text: 'hello' });
  c.send({ t: 'go', w: 'island' }); const wc = await c.wait('world');
  ok(wc.key !== wa.key && wc.others.length === 0, 'friends-only kid gets a private island, away from strangers');

  console.log('friends');
  a.send({ t: 'fadd', code: mb.code.toLowerCase().replace('-', '') });
  await a.wait('ok', (m) => m.what === 'request');
  const req = await b.wait('freq'); ok(req.id === ma.id, 'friend request arrives');
  b.send({ t: 'fok', id: ma.id });
  const fl = await a.wait('friends', (m) => m.friends.some((f) => f.id === mb.id)); ok(fl.friends[0].on, 'now friends, shown online');
  a.send({ t: 'fadd', code: 'ZZZZ-ZZZZ' }); ok((await a.wait('err')).code === 'code', 'wrong code is handled kindly');
  // friends-only kid c and kid a become friends, then a can visit c's private island
  c.send({ t: 'fadd', code: ma.code }); await a.wait('freq'); a.send({ t: 'fok', id: mc.id }); await c.wait('friends', (m) => m.friends.some((f) => f.id === ma.id));
  b.send({ t: 'go', w: 'island', to: mc.id }); ok((await b.wait('err')).code !== undefined, 'a stranger can’t join the friends-only island');
  a.send({ t: 'go', w: 'island', to: mc.id }); const wa2 = await a.wait('world'); ok(wa2.key === wc.key, 'a friend can visit the friends-only island');

  console.log('labs');
  a.send({ t: 'lab', plot: 'violet-1', lab: { wall: 'lilac', floor: 'wood', items: [{ u: 1, id: 'microscope', x: 2, z: 1, y: 0.78, r: 0 }, { u: 2, id: 'table', x: 2, z: 1, y: 0, r: 0, evil: '<script>' }] } });
  await a.wait('ok', (m) => m.what === 'lab');
  b.send({ t: 'vlab', id: ma.id }); const lab = await b.wait('lab');
  ok(lab.owner === ma.id && (lab.lab.items as unknown[]).length === 2 && !JSON.stringify(lab).includes('evil'), 'a friend visits the shared lab (extra fields stripped)');
  ok((await b.wait('world')).w === 'lab', 'they stand in the lab together');
  await sleep(3100); a.send({ t: 'lab', plot: 'mars-dome', lab: { wall: 'lilac', floor: 'wood', items: [] } });
  const two = await a.wait('ok', (m) => m.what === 'lab' && ((m.info?.labs as string[]) || []).length === 2); ok(two, 'a kid shares a second home on another planet');
  b.send({ t: 'vlab', id: ma.id, plot: 'mars-dome' }); const lab2 = await b.wait('lab', (m) => m.plot === 'mars-dome');
  ok(lab2.plots?.length === 2, 'the friend can pick which home to visit');
  a.send({ t: 'unlab', plot: 'mars-dome' }); const one = await a.wait('ok', (m) => m.what === 'unlab'); ok((one.info?.labs as string[]).length === 1 && (one.info?.labs as string[])[0] === 'violet-1', 'making one home private keeps the other shared');

  console.log('planet towns');
  a.send({ t: 'go', w: 'planet', at: 'mars' }); const pa = await a.wait('world', (m) => m.w === 'planet');
  b.send({ t: 'go', w: 'planet', at: 'mars' }); const pb = await b.wait('world', (m) => m.w === 'planet');
  ok(pa.key === pb.key && pb.others.some((o) => o.id === ma.id), 'two kids on Mars meet in the same town');
  b.send({ t: 'go', w: 'planet', at: 'moon' }); const pm = await b.wait('world', (m) => m.w === 'planet' && m.key !== pa.key); ok(pm.key !== pa.key, 'the Moon is a different town');
  b.send({ t: 'go', w: 'planet', at: 'not-a-planet' }); ok((await b.wait('err')).code !== undefined, 'made-up planets are refused');
  a.send({ t: 'look', look: { skin: '#a86c48', rank: 'f' } }); await sleep(200); b.send({ t: 'go', w: 'planet', at: 'mars' }); const pr = await b.wait('world', (m) => m.key === pa.key);
  ok(pr.others.find((o) => o.id === ma.id)?.look?.rank === 'f', 'your rank badge shows on your name tag for other kids');
  a.send({ t: 'off' }); b.send({ t: 'off' }); await sleep(200); for (const k of [a, b]) k.msgs.length = 0; // a clean slate for the next tests

  console.log('rocket race');
  a.send({ t: 'off' }); b.send({ t: 'off' });
  a.send({ t: 'rq', rocket: { r: 'classic', fit: { engine: 'e-twin' }, no: 7 } });
  b.send({ t: 'rq', rocket: { r: 'comet' } });
  const lob = await b.wait('rlobby', (m) => m.n === 2); ok(lob.startsIn !== null, `two racers: the race starts in ${Math.round((lob.startsIn || 0) / 1000)} s`);
  const go = await b.wait('rgo', undefined, RACE.waitMs + 3000); ok(go.racers.length === 2, 'race starts with both rockets');
  await sleep(go.in + 1200);
  a.send({ t: 'rs', d: [500, 1, 0, 1] }); b.send({ t: 'rs', d: [60, 0, 0, 0] });
  const rs = await b.wait('rs', (m) => m.d.some((r) => r[0] === 0));
  ok(rs.d.find((r) => r[0] === 0)![1] < 200, 'impossible speed is clamped (anti-cheat)');
  a.send({ t: 'rf', time: 1 }); b.send({ t: 'rf', time: 1 });
  await sleep(300);
  const minT = (RACE.laps * RACE.trackLen) / RACE.maxSpeed;
  ok(!a.msgs.some((m) => m.t === 'rend'), `a 1-second finish is ignored (fastest possible is ${minT.toFixed(1)} s)`);

  console.log('team races');
  a.send({ t: 'rl' }); b.send({ t: 'rl' }); await sleep(200);
  c.send({ t: 'rq', rocket: { r: 'classic' }, team: true });
  const tl1 = await c.wait('rlobby'); ok(tl1.team && tl1.owner === mc.id && tl1.members[0].tm === 0, 'a friends-only kid opens a private team race (on Team Violet)');
  a.send({ t: 'rq', rocket: { r: 'comet' }, with: mc.id });
  const tl2 = await c.wait('rlobby', (m) => m.n === 2); ok(tl2.members.find((m) => m.id === ma.id)?.tm === 1, 'the friend joins and the teams stay even (1 vs 1)');
  a.send({ t: 'rteam' }); ok((await a.wait('err')).code === 'team', 'can’t switch if it makes the teams uneven');
  c.send({ t: 'rmode', team: false }); ok((await a.wait('rlobby', (m) => m.n === 2 && !m.team)).members.every((m) => m.tm === undefined), 'the owner can switch to everyone-for-themselves');
  c.send({ t: 'rmode', team: true }); ok(new Set((await a.wait('rlobby', (m) => m.n === 2 && !!m.team)).members.map((m) => m.tm)).size === 2, '…and back to a team race');
  c.send({ t: 'rstart' }); const tgo = await a.wait('rgo', (m) => m.racers.some((r) => r.id === mc.id)); ok(tgo.racers.every((r) => r.tm === 0 || r.tm === 1), 'the race starts with every pilot on a team');
  const sc = teamScore([{ tm: 1, time: 50 }, { tm: 0, time: 51 }, { tm: 0, time: 52 }, { tm: 1, time: null }]);
  ok(sc.pts[0] === 14 && sc.pts[1] === 10 && sc.win === 0, `team points: 2nd + 3rd (14) beat 1st + didn’t finish (10)`);
  ok(teamScore([{ tm: 1, time: 50 }, { tm: 0, time: 51 }, { tm: 0, time: 52 }, { tm: 1, time: 53 }]).win === 1, 'a points tie goes to the team with the fastest pilot');
  a.send({ t: 'rl' }); c.send({ t: 'rl' }); await sleep(200);

  console.log('team missions');
  const at = (k: Kid, p: readonly number[]) => k.send({ t: 'm', d: [p[0], p[1], p[2], 0, 0, 1, 0, 0] });
  const spots = missionSpots('comet');
  a.send({ t: 'mgo', p: 'comet' }); const mw = await a.wait('world'); const ms0 = await a.wait('mst');
  ok(mw.w === 'mission' && ms0.p === 'comet' && ms0.got.length === 0 && !ms0.done, 'a kid lands on Comet Cove for the Ice Core Drill');
  b.send({ t: 'mgo', to: ma.id }); const mwb = await b.wait('world'); ok(mwb.key === mw.key && (await b.wait('mst')).p === 'comet', 'a friend joins the crew');
  at(a, spots[0]); await sleep(50); a.send({ t: 'mget', i: 0 });
  const g0 = await b.wait('mst', (m) => m.got.includes(0)); ok(g0.by === ma.id && g0.i === 0, 'a drilled ice core shows up for the whole crew');
  a.send({ t: 'mget', i: 1 }); await sleep(250); ok(!b.msgs.some((m) => m.t === 'mst' && m.got.includes(1)), 'can’t grab a job from across the planet (server checks where you are)');
  for (let i = 1; i < spots.length; i++) { at(b, spots[i]); await sleep(30); b.send({ t: 'mget', i }); await sleep(30); }
  await a.wait('mst', (m) => m.got.length === spots.length); ok(true, 'the crew drills all 10 ice cores');
  at(a, ROCKET_SPOT); await sleep(50); a.send({ t: 'mhome' }); await sleep(250);
  ok(!a.msgs.some((m) => m.t === 'mst' && m.done), 'no blast-off until the whole crew is back at the rocket');
  at(b, [0.5, 11.9, 0.5]); await sleep(50); b.send({ t: 'mhome' });
  ok((await a.wait('mst', (m) => m.done)).done, 'everyone at the rocket: mission complete!');
  const pads = missionSpots('cloud');
  c.send({ t: 'mgo', p: 'cloud' }); const mwc = await c.wait('world'); await c.wait('mst');
  b.send({ t: 'mgo', to: mc.id }); ok((await b.wait('err')).code === 'friend', 'a stranger can’t join a friends-only crew');
  a.send({ t: 'mgo', to: mc.id }); ok((await a.wait('world')).key === mwc.key, 'a friend joins the friends-only crew');
  at(a, pads[0]); at(c, [0, -12, 0]); await sleep(50); a.send({ t: 'mget', i: 0 }); await sleep(250);
  ok(!c.msgs.some((m) => m.t === 'mst' && m.p === 'cloud' && m.got.includes(0)), 'a weather station needs two scientists on the pad');
  at(c, pads[0]); await sleep(50); c.send({ t: 'mget', i: 0 });
  ok((await a.wait('mst', (m) => m.p === 'cloud' && m.got.includes(0))).by === mc.id, 'two scientists together fix it');
  a.send({ t: 'off' }); c.send({ t: 'off' }); b.send({ t: 'off' }); await sleep(100);

  console.log('reports, blocks, grown-up tools');
  b.send({ t: 'report', id: ma.id, why: 2 }); await b.wait('ok', (m) => m.what === 'report');
  const reps = await adm('/api/reports', {}); ok(reps.length === 1 && reps[0].dst === ma.id && Array.isArray(reps[0].recent) && reps[0].recent.length > 0, 'report reaches the dashboard with recent actions');
  const st = await adm('/api/stats'); ok(st.online === 3 && typeof st.load.cpuPct === 'number', `dashboard shows ${st.online} online`);
  ok((await fetch(`http://127.0.0.1:${APORT}/api/stats`)).status === 401, 'dashboard needs the admin token');
  b.send({ t: 'block', id: ma.id }); await b.wait('ok', (m) => m.what === 'block');
  b.send({ t: 'fadd', code: ma.code }); ok((await b.wait('err')).code === 'code', 'blocked kids can’t find each other');

  console.log('parents delete everything');
  c.send({ t: 'del' }); await c.wait('ok', (m) => m.what === 'del');
  const re = await kid(); re.send({ t: 'hi', v: PROTOCOL, cv: CONSENT_VERSION, settings: { fo: true, races: false }, tok: mc.tok });
  const fresh = await re.wait('welcome'); ok(fresh.id !== mc.id && fresh.tok, 'deleted scientist is really gone (old token makes a brand-new player)');
  await adm('/api/open', { open: false, msg: 'Nap time!' });
  const late = await kid(); late.send({ t: 'hi', v: PROTOCOL, cv: CONSENT_VERSION, settings: { fo: true, races: false } });
  ok((await late.wait('bye')).msg === 'Nap time!', 'the off switch closes online play');
  const fd = await adm('/api/find', { code: ' ' + ma.code.toLowerCase().replace('-', ' ') }); ok(fd.id === ma.id && fd.nick === ma.nick, 'dashboard finds a player by friend code (for parent requests)');
  ok((await adm('/api/find', { code: 'ZZZZ-ZZZZ' })).none === true, 'unknown friend code finds nobody');
  const bk = await adm('/api/backup', {}); ok(typeof bk.file === 'string', 'backup works');
} catch (e) {
  failed++; console.error(e);
} finally {
  srv.kill('SIGTERM'); await sleep(500);
  rmSync(dir, { recursive: true, force: true });
  console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
}
