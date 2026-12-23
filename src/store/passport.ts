// The Landmark Passport (saved on this device): a stamp for every landmark you explored inside, which exhibits you've
// looked at, and the islands you've sailed around.
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';

type State = { stamps: string[]; seen: Record<string, number[]>; laps: string[] };
const KEY = 'swv-passport-v1';
let state: State = { stamps: [], seen: {}, laps: [] }, loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return; loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...state, ...JSON.parse(raw) }; } catch { /* play without saving */ }
}
function save(s: State) { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } subs.forEach((f) => f()); }
export const getPassport = () => { load(); return state; };
onCloudSave(KEY, () => { loaded = false; load(); subs.forEach((l) => l()); });
export const usePassport = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, getPassport, () => state);
export function seeExhibit(room: string, i: number) { const s = getPassport(), had = s.seen[room] || []; if (!had.includes(i)) save({ ...s, seen: { ...s.seen, [room]: [...had, i] } }); }
/** returns true the first time */
export function stampRoom(room: string): boolean { const s = getPassport(); if (s.stamps.includes(room)) return false; save({ ...s, stamps: [...s.stamps, room] }); return true; }
export function markLap(id: string): boolean { const s = getPassport(); if (s.laps.includes(id)) return false; save({ ...s, laps: [...s.laps, id] }); return true; }
