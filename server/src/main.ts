// Planet Violet online server. Runs on a tiny home server (a ZimaBlade) behind Cloudflare Tunnel.
//   game port  (PORT, default 8787):       /ws for the game, /health, /status
//   admin port (ADMIN_PORT, default 8788): the grown-up dashboard. Keep it off the internet.
import http from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Store } from './db.ts';
import { Game, stats } from './game.ts';
import { adminPage } from './admin.ts';

const env = (k: string, d: string) => process.env[k] ?? d;
const num = (k: string, d: number) => Number(process.env[k] ?? d);
const CFG = {
  port: num('PORT', 8787),
  adminPort: num('ADMIN_PORT', 8788),
  adminHost: env('ADMIN_HOST', '0.0.0.0'),
  adminToken: env('ADMIN_TOKEN', ''),
  db: env('DB_FILE', './data/violet.db'),
  origins: env('ALLOWED_ORIGINS', 'https://sciencewithviolet.com,https://www.sciencewithviolet.com').split(',').map((s) => s.trim()).filter(Boolean),
  devOrigins: env('DEV_ORIGINS', '') === '1',
  trustCf: env('TRUST_CLOUDFLARE', '1') === '1',
  maxPlayers: num('MAX_PLAYERS', 150),
  maxPerIp: num('MAX_PER_IP', 40),
  retainDays: num('RETAIN_DAYS', 365),
  reportDays: num('REPORT_DAYS', 90),
  backups: num('BACKUP_DAYS', 14),
  tickMs: num('TICK_MS', 100),
  muteReports: num('MUTE_AFTER_REPORTS', 3),
};
if (!CFG.adminToken || CFG.adminToken.length < 16) console.warn('ADMIN_TOKEN is missing or short: the admin dashboard is locked until you set one (16+ characters).');

const store = new Store(CFG.db);
const game = new Game(store, { maxPlayers: CFG.maxPlayers, tickMs: CFG.tickMs, muteReports: CFG.muteReports });

// ---------------------------------------------------------------- game server
const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  const origin = req.headers.origin;
  if (origin && originOk(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (url === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok'); return; }
  if (url === '/status') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify({ open: game.open, online: game.online.size, max: CFG.maxPlayers })); return; }
  res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Planet Violet game server');
});

function originOk(o: string) {
  if (CFG.origins.includes(o)) return true;
  return CFG.devOrigins && /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+)(:\d+)?$/.test(o);
}
// the visitor's address is used only in memory to stop one place from opening hundreds of connections. Never saved or logged.
const perIp = new Map<string, number>();
const ipOf = (req: http.IncomingMessage) => (CFG.trustCf && typeof req.headers['cf-connecting-ip'] === 'string' ? req.headers['cf-connecting-ip'] : req.socket.remoteAddress) || '?';

const wss = new WebSocketServer({ noServer: true, maxPayload: 80 * 1024, perMessageDeflate: false });
server.on('upgrade', (req, socket, head) => {
  const url = (req.url || '').split('?')[0];
  const origin = req.headers.origin || '';
  const ip = ipOf(req);
  if (url !== '/ws' || !originOk(origin) || (perIp.get(ip) || 0) >= CFG.maxPerIp || game.conns.size >= CFG.maxPlayers + 30) {
    socket.write('HTTP/1.1 403 Forbidden\r\n\r\n'); socket.destroy(); return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    perIp.set(ip, (perIp.get(ip) || 0) + 1);
    const c = game.attach(ws, ip);
    ws.on('message', (data, isBinary) => { if (!isBinary) game.handle(c, data.toString()); });
    ws.on('pong', () => { c.alive = true; });
    ws.on('close', () => { game.detach(c); const n = (perIp.get(ip) || 1) - 1; if (n > 0) perIp.set(ip, n); else perIp.delete(ip); });
    ws.on('error', () => { /* closed below */ });
  });
});
// drop connections that went quiet (phone locked, wifi gone)
setInterval(() => { for (const c of game.conns) { if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; try { c.ws.ping(); } catch { /* gone */ } } }, 30000).unref();

server.listen(CFG.port, () => console.log(`Planet Violet game server on :${CFG.port} (max ${CFG.maxPlayers} players)`));

// ---------------------------------------------------------------- the grown-up dashboard
const authed = (req: http.IncomingMessage) => {
  const h = req.headers.authorization || '';
  if (!CFG.adminToken || CFG.adminToken.length < 16 || !h.startsWith('Bearer ')) return false;
  const a = Buffer.from(h.slice(7)), b = Buffer.from(CFG.adminToken);
  return a.length === b.length && timingSafeEqual(a, b);
};
const body = (req: http.IncomingMessage): Promise<Record<string, unknown>> => new Promise((ok) => {
  let s = ''; req.on('data', (d) => { s += d; if (s.length > 10000) req.destroy(); });
  req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { ok({}); } });
});
const admin = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];
  const json = (code: number, v: unknown) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); };
  if (url === '/' && req.method === 'GET') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'" }); res.end(adminPage); return; }
  if (!url.startsWith('/api/')) { json(404, { error: 'not found' }); return; }
  if (!authed(req)) { json(401, { error: 'wrong admin token' }); return; }
  const b = req.method === 'POST' ? await body(req) : {};
  const id = Number(b.id);
  switch (url) {
    case '/api/stats': return json(200, { ...game.snapshot(), ...store.totals(), load: load() });
    case '/api/reports': return json(200, store.reports(b.all !== true).map((r) => ({ ...(r as object), recent: JSON.parse(((r as { recent?: string }).recent) || '[]') })));
    case '/api/find': {
      // a parent's request: look a player up by the friend code shown on their Grown-ups tab
      const raw = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const p = raw.length === 8 ? store.byCode(raw.slice(0, 4) + '-' + raw.slice(4)) : undefined;
      return json(200, p ? { id: p.id, nick: p.nick, code: p.code, seen: p.seen, muted_until: p.muted_until, banned_until: p.banned_until, online: game.online.has(p.id) } : { none: true });
    }
    case '/api/resolve': store.resolve(id, String(b.action || 'ok')); return json(200, { ok: true });
    case '/api/mute': { const until = Date.now() + Number(b.hours || 24) * 3600e3; store.mute(id, until); const c = game.online.get(id); if (c?.row) c.row.muted_until = until; return json(200, { ok: true }); }
    case '/api/unmute': { store.mute(id, 0); const c = game.online.get(id); if (c?.row) c.row.muted_until = 0; return json(200, { ok: true }); }
    case '/api/ban': { const days = Number(b.days || 7); store.ban(id, days >= 9999 ? 8.64e15 : Date.now() + days * 864e5); game.kickId(id); console.log(`admin paused player ${id} for ${days} days`); return json(200, { ok: true }); }
    case '/api/unban': store.ban(id, 0); return json(200, { ok: true });
    case '/api/kick': game.kickId(id); return json(200, { ok: true });
    case '/api/announce': if (typeof b.msg === 'string' && b.msg.trim()) game.announce(b.msg.trim()); return json(200, { ok: true });
    case '/api/motd': game.motd = typeof b.msg === 'string' ? b.msg.slice(0, 200) : ''; return json(200, { ok: true });
    case '/api/open': game.setOpen(b.open === true, typeof b.msg === 'string' && b.msg ? b.msg : undefined); return json(200, { ok: true, open: game.open });
    case '/api/erase': if (id) { game.kickId(id, 'This scientist’s online data was deleted.'); store.erase(id); console.log(`admin erased player ${id}`); } return json(200, { ok: true });
    case '/api/backup': return json(200, { file: store.backup(CFG.backups) });
  }
  json(404, { error: 'unknown' });
});
admin.listen(CFG.adminPort, CFG.adminHost, () => console.log(`grown-up dashboard on ${CFG.adminHost}:${CFG.adminPort}`));

// ---------------------------------------------------------------- housekeeping
let lastCpu = process.cpuUsage(), lastAt = Date.now(), lastOut = 0, lastIn = 0;
const load = () => {
  const cpu = process.cpuUsage(lastCpu), at = Date.now(), secs = Math.max(0.001, (at - lastAt) / 1000);
  const r = { cpuPct: Math.round(((cpu.user + cpu.system) / 1e6 / secs) * 1000) / 10, memMB: Math.round(process.memoryUsage().rss / 1e6), outKBs: Math.round((stats.out - lastOut) / 1024 / secs), inKBs: Math.round((stats.in - lastIn) / 1024 / secs) };
  lastCpu = process.cpuUsage(); lastAt = at; lastOut = stats.out; lastIn = stats.in;
  return r;
};
setInterval(() => {
  const l = load();
  console.log(`online ${game.online.size} · cpu ${l.cpuPct}% · ${l.memMB} MB · out ${l.outKBs} KB/s · in ${l.inKBs} KB/s`);
  try { store.day(game.online.size); } catch (e) { console.error(e); }
}, 60000).unref();
const daily = () => {
  try { const s = store.sweep(CFG.retainDays, CFG.reportDays); if (s.players || s.reports) console.log(`retention: removed ${s.players} inactive players, ${s.reports} old reports`); } catch (e) { console.error('sweep failed', e); }
  try { console.log('backup:', store.backup(CFG.backups)); } catch (e) { console.error('backup failed', e); }
};
setTimeout(daily, 60000).unref();
setInterval(daily, 864e5).unref();

const stop = () => {
  console.log('shutting down');
  for (const c of game.conns) game.kick(c, 'restart', 'Planet Violet is restarting. Back in a moment!');
  setTimeout(() => { store.close(); process.exit(0); }, 300);
};
process.on('SIGTERM', stop); process.on('SIGINT', stop);
