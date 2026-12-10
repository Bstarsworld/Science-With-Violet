// Storage: one SQLite file (built into Node, nothing to install). Holds only game data:
// a random player number, a nickname built from word lists, a friend code, the scientist's look,
// the rocket, a shared lab layout, the grown-up's settings and the friends list. No names, emails,
// photos, birthdays, locations or IP addresses are ever stored.
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import type { Settings } from './shared.ts';

export type Row = {
  id: number; nick: string; code: string; look: string | null; rocket: string | null; lab: string | null;
  settings: string; consent: number; created: number; seen: number; muted_until: number; banned_until: number;
};

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I so kids can read them out loud
export const hashTok = (t: string) => createHash('sha256').update(t).digest('base64url');

export class Store {
  db: DatabaseSync;
  dir: string;
  constructor(file: string) {
    this.dir = path.dirname(file);
    mkdirSync(this.dir, { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS players (
        id INTEGER PRIMARY KEY AUTOINCREMENT, tok TEXT UNIQUE NOT NULL, nick TEXT NOT NULL, code TEXT UNIQUE NOT NULL,
        look TEXT, rocket TEXT, lab TEXT, settings TEXT NOT NULL, consent INTEGER NOT NULL,
        created INTEGER NOT NULL, seen INTEGER NOT NULL, muted_until INTEGER NOT NULL DEFAULT 0, banned_until INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS friends (a INTEGER NOT NULL, b INTEGER NOT NULL, since INTEGER NOT NULL, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS requests (src INTEGER NOT NULL, dst INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (src, dst));
      CREATE TABLE IF NOT EXISTS blocks (src INTEGER NOT NULL, dst INTEGER NOT NULL, PRIMARY KEY (src, dst));
      CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY, src INTEGER NOT NULL, dst INTEGER NOT NULL, reason INTEGER NOT NULL,
        place TEXT, recent TEXT, at INTEGER NOT NULL, resolved INTEGER NOT NULL DEFAULT 0, action TEXT);
      CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, peak INTEGER NOT NULL DEFAULT 0, players INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS friends_b ON friends (b);
      CREATE INDEX IF NOT EXISTS requests_dst ON requests (dst);
      CREATE INDEX IF NOT EXISTS reports_dst ON reports (dst);
      CREATE INDEX IF NOT EXISTS players_seen ON players (seen);
    `);
  }

  // ---- players ----
  create(nick: string, settings: Settings, cv: number): { row: Row; tok: string } {
    const tok = randomBytes(32).toString('base64url');
    const now = Date.now();
    for (let tries = 0; ; tries++) {
      const code = Array.from({ length: 8 }, (_, i) => (i === 4 ? '-' : '') + CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
      try {
        const r = this.db.prepare('INSERT INTO players (tok, nick, code, settings, consent, created, seen) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(hashTok(tok), nick, code, JSON.stringify(settings), cv, now, now);
        return { row: this.byId(Number(r.lastInsertRowid))!, tok };
      } catch (e) { if (tries > 5) throw e; }
    }
  }
  byTok(tok: string) { return this.db.prepare('SELECT * FROM players WHERE tok = ?').get(hashTok(tok)) as Row | undefined; }
  byId(id: number) { return this.db.prepare('SELECT * FROM players WHERE id = ?').get(id) as Row | undefined; }
  byCode(code: string) { return this.db.prepare('SELECT * FROM players WHERE code = ?').get(code) as Row | undefined; }
  nicks(ids: number[]): Map<number, string> {
    const m = new Map<number, string>();
    if (!ids.length) return m;
    const rows = this.db.prepare(`SELECT id, nick FROM players WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids) as { id: number; nick: string }[];
    for (const r of rows) m.set(r.id, r.nick);
    return m;
  }
  set(id: number, field: 'nick' | 'look' | 'rocket' | 'lab' | 'settings', value: string | null) {
    this.db.prepare(`UPDATE players SET ${field} = ? WHERE id = ?`).run(value, id);
  }
  touch(id: number, cv?: number) {
    if (cv !== undefined) this.db.prepare('UPDATE players SET seen = ?, consent = ? WHERE id = ?').run(Date.now(), cv, id);
    else this.db.prepare('UPDATE players SET seen = ? WHERE id = ?').run(Date.now(), id);
  }
  mute(id: number, until: number) { this.db.prepare('UPDATE players SET muted_until = ? WHERE id = ?').run(until, id); }
  ban(id: number, until: number) { this.db.prepare('UPDATE players SET banned_until = ? WHERE id = ?').run(until, id); }

  // a family's "delete everything" button: gone from every table
  erase(id: number) {
    this.db.exec('BEGIN');
    try {
      for (const sql of [
        'DELETE FROM friends WHERE a = ? OR b = ?', 'DELETE FROM requests WHERE src = ? OR dst = ?',
        'DELETE FROM blocks WHERE src = ? OR dst = ?', 'DELETE FROM reports WHERE src = ? OR dst = ?',
      ]) this.db.prepare(sql).run(id, id);
      this.db.prepare('DELETE FROM players WHERE id = ?').run(id);
      this.db.exec('COMMIT');
    } catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  // everything we hold about one player, for the grown-up's "download" button
  export(id: number) {
    const p = this.byId(id); if (!p) return null;
    const friends = this.friendIds(id), nick = this.nicks(friends);
    return {
      player: { number: p.id, nickname: p.nick, friendCode: p.code, look: p.look ? JSON.parse(p.look) : null, rocket: p.rocket ? JSON.parse(p.rocket) : null, sharedLabs: p.lab ? JSON.parse(p.lab) : null, settings: JSON.parse(p.settings), consentVersion: p.consent, firstPlayed: new Date(p.created).toISOString(), lastPlayed: new Date(p.seen).toISOString() },
      friends: friends.map((f) => nick.get(f) || '?'),
      friendRequestsSent: (this.db.prepare('SELECT dst FROM requests WHERE src = ?').all(id) as { dst: number }[]).length,
      blocked: (this.db.prepare('SELECT dst FROM blocks WHERE src = ?').all(id) as { dst: number }[]).length,
      reportsFiled: (this.db.prepare('SELECT COUNT(*) AS n FROM reports WHERE src = ?').get(id) as { n: number }).n,
    };
  }

  // ---- friends ----
  friendIds(id: number): number[] {
    return (this.db.prepare('SELECT b AS f FROM friends WHERE a = ? UNION SELECT a AS f FROM friends WHERE b = ?').all(id, id) as { f: number }[]).map((r) => r.f);
  }
  areFriends(x: number, y: number) { const [a, b] = x < y ? [x, y] : [y, x]; return !!this.db.prepare('SELECT 1 FROM friends WHERE a = ? AND b = ?').get(a, b); }
  addFriend(x: number, y: number) {
    const [a, b] = x < y ? [x, y] : [y, x];
    this.db.prepare('INSERT OR IGNORE INTO friends (a, b, since) VALUES (?, ?, ?)').run(a, b, Date.now());
    this.db.prepare('DELETE FROM requests WHERE (src = ? AND dst = ?) OR (src = ? AND dst = ?)').run(x, y, y, x);
  }
  unfriend(x: number, y: number) { const [a, b] = x < y ? [x, y] : [y, x]; this.db.prepare('DELETE FROM friends WHERE a = ? AND b = ?').run(a, b); }
  request(src: number, dst: number) { this.db.prepare('INSERT OR IGNORE INTO requests (src, dst, at) VALUES (?, ?, ?)').run(src, dst, Date.now()); }
  dropRequest(src: number, dst: number) { this.db.prepare('DELETE FROM requests WHERE src = ? AND dst = ?').run(src, dst); }
  hasRequest(src: number, dst: number) { return !!this.db.prepare('SELECT 1 FROM requests WHERE src = ? AND dst = ?').get(src, dst); }
  incoming(id: number) { return (this.db.prepare('SELECT src FROM requests WHERE dst = ? ORDER BY at DESC LIMIT 50').all(id) as { src: number }[]).map((r) => r.src); }
  pendingOut(id: number) { return (this.db.prepare('SELECT COUNT(*) AS n FROM requests WHERE src = ?').get(id) as { n: number }).n; }
  block(src: number, dst: number) {
    this.unfriend(src, dst);
    this.db.prepare('DELETE FROM requests WHERE (src = ? AND dst = ?) OR (src = ? AND dst = ?)').run(src, dst, dst, src);
    this.db.prepare('INSERT OR IGNORE INTO blocks (src, dst) VALUES (?, ?)').run(src, dst);
  }
  blockedEither(x: number, y: number) { return !!this.db.prepare('SELECT 1 FROM blocks WHERE (src = ? AND dst = ?) OR (src = ? AND dst = ?)').get(x, y, y, x); }
  blockSet(id: number): Set<number> {
    return new Set((this.db.prepare('SELECT dst AS o FROM blocks WHERE src = ? UNION SELECT src AS o FROM blocks WHERE dst = ?').all(id, id) as { o: number }[]).map((r) => r.o));
  }

  // ---- reports ----
  report(src: number, dst: number, reason: number, place: string, recent: string[]) {
    this.db.prepare('INSERT INTO reports (src, dst, reason, place, recent, at) VALUES (?, ?, ?, ?, ?, ?)').run(src, dst, reason, place, JSON.stringify(recent), Date.now());
    return (this.db.prepare('SELECT COUNT(DISTINCT src) AS n FROM reports WHERE dst = ? AND at > ?').get(dst, Date.now() - 864e5) as { n: number }).n;
  }
  reports(open = true) {
    return this.db.prepare(`SELECT r.*, s.nick AS src_nick, d.nick AS dst_nick, d.muted_until, d.banned_until FROM reports r
      LEFT JOIN players s ON s.id = r.src LEFT JOIN players d ON d.id = r.dst ${open ? 'WHERE r.resolved = 0' : ''} ORDER BY r.at DESC LIMIT 200`).all();
  }
  resolve(id: number, action: string) { this.db.prepare('UPDATE reports SET resolved = 1, action = ? WHERE id = ?').run(action, id); }
  reportsFiledSince(src: number, since: number) { return (this.db.prepare('SELECT COUNT(*) AS n FROM reports WHERE src = ? AND at > ?').get(src, since) as { n: number }).n; }

  // ---- numbers for the dashboard (counts only) ----
  day(online: number) {
    const day = new Date().toISOString().slice(0, 10);
    const players = (this.db.prepare('SELECT COUNT(*) AS n FROM players WHERE seen > ?').get(Date.parse(day)) as { n: number }).n;
    this.db.prepare('INSERT INTO daily (day, peak, players) VALUES (?, ?, ?) ON CONFLICT(day) DO UPDATE SET peak = MAX(peak, excluded.peak), players = excluded.players').run(day, online, players);
  }
  totals() {
    return {
      scientists: (this.db.prepare('SELECT COUNT(*) AS n FROM players').get() as { n: number }).n,
      friendships: (this.db.prepare('SELECT COUNT(*) AS n FROM friends').get() as { n: number }).n,
      openReports: (this.db.prepare('SELECT COUNT(*) AS n FROM reports WHERE resolved = 0').get() as { n: number }).n,
      days: this.db.prepare('SELECT * FROM daily ORDER BY day DESC LIMIT 14').all(),
    };
  }

  // ---- the data retention policy (see docs/DATA-RETENTION.md) ----
  sweep(retainDays: number, reportDays: number) {
    const old = Date.now() - retainDays * 864e5;
    const gone = (this.db.prepare('SELECT id FROM players WHERE seen < ?').all(old) as { id: number }[]).map((r) => r.id);
    for (const id of gone) this.erase(id);
    const r = this.db.prepare('DELETE FROM reports WHERE at < ?').run(Date.now() - reportDays * 864e5);
    this.db.prepare('DELETE FROM requests WHERE at < ?').run(Date.now() - 30 * 864e5);
    this.db.prepare('DELETE FROM daily WHERE day < ?').run(new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10));
    return { players: gone.length, reports: Number(r.changes) };
  }

  // nightly copy of the database, keeping the last `keep` days
  backup(keep: number) {
    const dir = path.join(this.dir, 'backups');
    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `violet-${new Date().toISOString().slice(0, 10)}.db`);
    rmSync(file, { force: true });
    this.db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    const all = readdirSync(dir).filter((f) => /^violet-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
    for (const f of all.slice(0, Math.max(0, all.length - keep))) rmSync(path.join(dir, f), { force: true });
    return file;
  }
  close() { try { this.db.close(); } catch { /* already closed */ } }
}
