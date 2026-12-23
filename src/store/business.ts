// Which businesses this kid owns (saved on this device), and the coins they've earned since the last visit.
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';
import { setProgress, spend } from './progress';
import { bizById, HOLD_DAYS, type Biz } from '../data/business';

type Owned = Record<string, { since: number; paid: number }>; // day numbers (the kid's own calendar days)
type State = { owned: Owned };
const KEY = 'swv-biz-v1';
let state: State = { owned: {} }, loaded = false;
const subs = new Set<() => void>();
function load() { if (loaded || typeof window === 'undefined') return; loaded = true; try { const raw = localStorage.getItem(KEY); if (raw) state = { owned: {}, ...JSON.parse(raw) }; } catch { /* play without saving */ } }
function save(s: State) { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } subs.forEach((f) => f()); }
/** today's day number on this kid's calendar */
export const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
export const getBiz = () => { load(); return state; };
onCloudSave(KEY, () => { loaded = false; load(); subs.forEach((l) => l()); });
export const useBiz = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, getBiz, () => state);
export const owns = (id: string) => !!getBiz().owned[id];
/** coins waiting at a business (up to a week's worth) */
export function earned(id: string): number {
  const o = getBiz().owned[id], b = bizById(id); if (!o || !b) return 0;
  return Math.max(0, Math.min(HOLD_DAYS, today() - o.paid)) * b.perDay;
}
export const totalEarned = () => Object.keys(getBiz().owned).reduce((n, id) => n + earned(id), 0);
/** buy a business (it starts paying tomorrow) */
export function buyBiz(b: Biz): boolean {
  if (owns(b.id) || !spend(b.price)) return false;
  const d = today(); save({ owned: { ...getBiz().owned, [b.id]: { since: d, paid: d } } }); return true;
}
/** pick up the coins a business made: they go straight into your wallet */
export function collect(id: string): number {
  const n = earned(id); if (!n) return 0;
  const o = getBiz().owned[id]; save({ owned: { ...getBiz().owned, [id]: { ...o, paid: today() } } });
  setProgress((p) => ({ spent: (p.spent || 0) - n })); return n;
}
export const collectAll = () => Object.keys(getBiz().owned).reduce((n, id) => n + collect(id), 0);
