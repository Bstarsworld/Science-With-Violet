// Dev only (?fakecloud=1): a pretend cloud in this browser, to try the family screens without a real Google account.
import type { FamilyApi } from './api';
import type { PlayerInfo } from './slots';
type Db = { in: boolean; cv: number; players: PlayerInfo[]; saves: Record<string, Record<string, { rev: number; value: unknown; ops: number[] }>> };
const K = 'fakecloud-db';
export function makeFake(): FamilyApi {
  const rd = (): Db => JSON.parse(localStorage.getItem(K) || 'null') || { in: false, cv: 0, players: [], saves: {} };
  const wr = (f: (d: Db) => void) => { const d = rd(); f(d); localStorage.setItem(K, JSON.stringify(d)); };
  const net = async () => { await new Promise((r) => setTimeout(r, 120)); if ((window as unknown as { __offline?: boolean }).__offline) throw new Error('offline'); };
  return {
    async who() { await net(); return rd().in ? { uid: 'fake-parent', email: 'parent@example.test' } : null; },
    async signIn(back) { await net(); wr((d) => { d.in = true; }); location.href = back; },
    async signOut() { wr((d) => { d.in = false; }); },
    async agreed() { await net(); return rd().cv; },
    async agree(v) { await net(); wr((d) => { d.cv = v; }); },
    async players() { await net(); return rd().players; },
    async addPlayer(a, n, icon) { await net(); const p = { id: crypto.randomUUID(), a, n, icon }; wr((d) => { d.players.push(p); }); return p; },
    async dropPlayer(id) { await net(); wr((d) => { d.players = d.players.filter((p) => p.id !== id); delete d.saves[id]; }); },
    async dropFamily() { await net(); localStorage.removeItem(K); },
    async seen() { await net(); },
    async heads(p) { await net(); return Object.entries(rd().saves[p] || {}).map(([key, v]) => ({ key, rev: v.rev })); },
    async get(p, keys) { await net(); const s = rd().saves[p] || {}; return keys.map((key) => ({ key, ...s[key] })); },
    async push(p, key, value, base, op) { await net(); let out = -1; wr((d) => { const s = (d.saves[p] ||= {}), cur = s[key]; if ((cur?.rev || 0) !== base) return; s[key] = { rev: base + 1, value, ops: [op, ...(cur?.ops || [])].slice(0, 50) }; out = base + 1; }); return out; },
  };
}
