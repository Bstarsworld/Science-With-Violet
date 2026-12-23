// Fishing on Earth (saved on this device): how many fish are left in each fishing ground, what's in your boat, and
// what you've caught and sold. Take too many from one ground and it closes until the fish come back.
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';
import { GROUNDS, FULL, CLOSED, HOLD, regrow, groundById } from '../data/fishing';
import { addStars } from './progress';

type State = { stock: Record<string, { s: number; at: number; shut?: boolean }>; hold: Record<string, number>; caught: number; sold: number; babies: number };
const KEY = 'swv-fishing-v1';
let state: State = { stock: {}, hold: {}, caught: 0, sold: 0, babies: 0 }, loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return; loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...state, ...JSON.parse(raw) }; } catch { /* play without saving */ }
}
function save(s: State) { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } subs.forEach((f) => f()); }
export const getFishing = () => { load(); return state; };
onCloudSave(KEY, () => { loaded = false; load(); subs.forEach((l) => l()); });
export const useFishing = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, getFishing, () => state);

/** a ground opens again once it's half full (so it really gets a rest) */
const OPEN_AGAIN = 5;
export function groundNow(id: string, now = Date.now()): { fish: number; closed: boolean } {
  const g = getFishing().stock[id]; if (!g) return { fish: FULL, closed: false };
  const fish = regrow(g.s, Math.max(0, now - g.at) / 1000); // (a clock set back never takes fish away)
  return { fish, closed: g.shut ? fish < OPEN_AGAIN : fish <= CLOSED };
}
export const crates = (s = getFishing()) => Object.values(s.hold).reduce((a, b) => a + b, 0);
export const worth = (s = getFishing()) => Object.entries(s.hold).reduce((a, [id, n]) => a + n * (groundById(id)?.coins || 1), 0);

export type Catch = { k: 'full' | 'closed' | 'baby' } | { k: 'fish'; shut: boolean; left: number };
/** pull up the net */
export function haul(id: string, luck = Math.random()): Catch {
  const s = getFishing(), g = groundNow(id);
  if (crates(s) >= HOLD) return { k: 'full' };
  if (g.closed) return { k: 'closed' };
  if (luck < 0.22) { save({ ...s, babies: s.babies + 1 }); return { k: 'baby' }; }
  const left = g.fish - 1, shut = left <= CLOSED;
  save({ ...s, stock: { ...s.stock, [id]: { s: left, at: Date.now(), shut } }, hold: { ...s.hold, [id]: (s.hold[id] || 0) + 1 }, caught: s.caught + 1 });
  return { k: 'fish', shut, left };
}
/** sell everything in the boat at a harbor */
export function sellFish(): { crates: number; coins: number } {
  const s = getFishing(), n = crates(s), coins = worth(s); if (!n) return { crates: 0, coins: 0 };
  save({ ...s, hold: {}, sold: s.sold + n }); addStars(coins); return { crates: n, coins };
}
export { GROUNDS };
