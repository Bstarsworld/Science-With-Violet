// The ocean cleanup (saved on this device): which floating trash you scooped up today (it drifts back in tomorrow),
// every kind you've found (the Ocean Log), and how many pieces you've ever cleaned up.
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';
import { today } from './business';

type State = { day: number; got: number[]; log: string[]; total: number };
const KEY = 'swv-ocean-v1';
let state: State = { day: 0, got: [], log: [], total: 0 }, loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return; loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...state, ...JSON.parse(raw) }; } catch { /* play without saving */ }
}
function save(s: State) { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } subs.forEach((f) => f()); }
export const getOcean = () => { load(); if (state.day !== today()) state = { ...state, day: today(), got: [] }; return state; };
onCloudSave(KEY, () => { loaded = false; load(); subs.forEach((l) => l()); });
export const useOcean = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, getOcean, () => state);
/** scooped up a piece: returns true the first time you find that kind */
export function scoop(i: number, id: string): boolean {
  const s = getOcean(); if (s.got.includes(i)) return false;
  const isNew = !s.log.includes(id);
  save({ ...s, got: [...s.got, i], log: isNew ? [...s.log, id] : s.log, total: s.total + 1 });
  return isNew;
}
