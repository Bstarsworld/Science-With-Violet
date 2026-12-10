// Pretend kids: connects BOTS players (default 100) who walk around Science Island, visit labs and race,
// then prints how hard the server worked. Run on the ZimaBlade itself to see real numbers:
//   npm run loadtest                         (starts its own server with a throwaway database)
//   URL=ws://localhost:8787/ws ADMIN=http://localhost:8788 ADMIN_TOKEN=... npm run loadtest   (test a running server)
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
import { CONSENT_VERSION, PROTOCOL, PHRASES } from '../src/shared.ts';

const BOTS = Number(process.env.BOTS || 100), SECS = Number(process.env.SECS || 60);
let URL = process.env.URL || '', ADMIN = process.env.ADMIN || '', TOKEN = process.env.ADMIN_TOKEN || '';
let srv: ChildProcess | null = null, dir = '';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

if (!URL) {
  const port = 19000 + Math.floor(Math.random() * 500);
  dir = mkdtempSync(path.join(tmpdir(), 'violet-load-'));
  TOKEN = 'load-admin-token-1234567890';
  srv = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(import.meta.dirname, '../src/main.ts')], {
    env: { ...process.env, PORT: String(port), ADMIN_PORT: String(port + 1), ADMIN_HOST: '127.0.0.1', ADMIN_TOKEN: TOKEN, DB_FILE: path.join(dir, 'load.db'), MAX_PER_IP: '1000', MAX_PLAYERS: String(BOTS + 50), TRUST_CLOUDFLARE: '0' },
    stdio: 'ignore',
  });
  URL = `ws://127.0.0.1:${port}/ws`; ADMIN = `http://127.0.0.1:${port + 1}`;
  await sleep(1500);
}
const stats = async () => (await fetch(`${ADMIN}/api/stats`, { headers: { authorization: `Bearer ${TOKEN}` } })).json();

let bytesIn = 0, rtts: number[] = [], connected = 0;
type Bot = { ws: WebSocket; id: number; lat: number; lon: number; head: number; role: string };
const bots: Bot[] = [];
const R = 16;
async function bot(i: number) {
  const role = i % 100 < 70 ? 'island' : i % 100 < 82 ? 'lab' : 'race';
  const ws = new WebSocket(URL, { origin: 'https://sciencewithviolet.com' });
  const b: Bot = { ws, id: 0, lat: 60 - Math.random() * 120, lon: Math.random() * 360, head: Math.random() * 6.28, role };
  ws.on('message', (d) => {
    const s = String(d); bytesIn += s.length;
    const m = JSON.parse(s);
    if (m.t === 'welcome') {
      b.id = m.id; connected++;
      if (role === 'island') ws.send(JSON.stringify({ t: 'go', w: 'island' }));
      if (role === 'lab') {
        // labs are visited by friends: every 4th lab bot shares, the next three are its friends
        ws.send(JSON.stringify({ t: 'lab', plot: 'violet-1', lab: { wall: 'lilac', floor: 'wood', items: Array.from({ length: 40 }, (_, k) => ({ u: k + 1, id: 'block', x: k % 8, z: Math.floor(k / 8), y: 0, r: 0, c: '#ff5fa2' })) } }));
        ws.send(JSON.stringify({ t: 'go', w: 'lab' }));
      }
      if (role === 'race') ws.send(JSON.stringify({ t: 'rq', rocket: { r: 'classic', fit: {} } }));
    }
    if (m.t === 'pong') rtts.push(Date.now() - m.c);
  });
  await new Promise((r) => ws.on('open', r));
  ws.send(JSON.stringify({ t: 'hi', v: PROTOCOL, cv: CONSENT_VERSION, settings: { fo: false, races: true }, look: { skin: '#c98d5e', hairStyle: 'afro' } }));
  bots.push(b);
}

console.log(`connecting ${BOTS} pretend kids to ${URL} ...`);
for (let i = 0; i < BOTS; i++) { await bot(i); await sleep(20); }
await sleep(1500);
console.log(`${connected} connected. Playing for ${SECS} seconds...`);
await stats(); // reset the server's load window

let raceS = 0;
const mover = setInterval(() => {
  raceS += 4;
  for (const b of bots) {
    if (b.ws.readyState !== 1) continue;
    if (b.role === 'race') { b.ws.send(JSON.stringify({ t: 'rs', d: [raceS, Math.sin(raceS) * 2, 0, 0] })); continue; }
    if (Math.random() < 0.25) continue; // some kids stand still for a moment
    b.head += (Math.random() - 0.5) * 0.3; b.lat = Math.max(-80, Math.min(80, b.lat + Math.cos(b.head) * 0.3)); b.lon += Math.sin(b.head) * 0.3;
    const la = (b.lat * Math.PI) / 180, lo = (b.lon * Math.PI) / 180;
    const d = b.role === 'lab' ? [Math.random() * 8, 0, Math.random() * 8] : [Math.cos(la) * Math.sin(lo) * R, Math.sin(la) * R, Math.cos(la) * Math.cos(lo) * R, Math.cos(b.head), 0, Math.sin(b.head), 0, 1];
    b.ws.send(JSON.stringify({ t: 'm', d }));
  }
}, 100);
const talker = setInterval(() => { for (const b of bots) if (Math.random() < 0.05) b.ws.send(JSON.stringify({ t: Math.random() < 0.5 ? 'say' : 'emo', i: Math.floor(Math.random() * 8) })); }, 1000);
const pinger = setInterval(() => { for (const b of bots.slice(0, 20)) b.ws.send(JSON.stringify({ t: 'ping', c: Date.now() })); }, 2000);

const t0 = Date.now(); let inAt0 = bytesIn;
const samples: { cpuPct: number; memMB: number; outKBs: number; inKBs: number }[] = [];
while (Date.now() - t0 < SECS * 1000) { await sleep(10000); const s = await stats(); samples.push(s.load); console.log(`  online ${s.online} · server cpu ${s.load.cpuPct}% · ${s.load.memMB} MB · upload ${s.load.outKBs} KB/s · download ${s.load.inKBs} KB/s`); }
clearInterval(mover); clearInterval(talker); clearInterval(pinger);
const avg = (k: keyof (typeof samples)[number]) => Math.round((samples.reduce((a, s) => a + s[k], 0) / samples.length) * 10) / 10;
rtts.sort((a, b) => a - b);
const s = await stats();
console.log(`\nRESULT for ${connected} kids (${Object.keys(s.worlds).length} world crowds, ${s.races.length} races):`);
console.log(`  server CPU (one core): ${avg('cpuPct')}% average`);
console.log(`  server memory:         ${avg('memMB')} MB`);
console.log(`  upload needed:         ${avg('outKBs')} KB/s  (= ${(avg('outKBs') * 8 / 1000).toFixed(1)} Mbps)`);
console.log(`  download needed:       ${avg('inKBs')} KB/s  (= ${(avg('inKBs') * 8 / 1000).toFixed(1)} Mbps)`);
console.log(`  reply time (ping):     median ${rtts[Math.floor(rtts.length / 2)] ?? '?'} ms, slowest 1% ${rtts[Math.floor(rtts.length * 0.99)] ?? '?'} ms`);
console.log(`  each kid downloads:    ${Math.round((bytesIn - inAt0) / connected / ((Date.now() - t0) / 1000) / 1024 * 10) / 10} KB/s`);
for (const b of bots) b.ws.close();
if (srv) { srv.kill('SIGTERM'); await sleep(500); rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
