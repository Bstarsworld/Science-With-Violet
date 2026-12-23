// Everyone's lab layouts and the stuff they own. Saved only on this device (localStorage).
// The layout is plain JSON so it can be shared with friends' labs when multiplayer opens.
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';

export type Placed = { u: number; id: string; x: number; z: number; y: number; r: number; c?: string; wall?: 'back' | 'left' };
export type LabState = { wall: string; floor: string; items: Placed[]; collected?: string };
export type Labs = { labs: Record<string, LabState>; inv: Record<string, number>; styles: string[]; next: number; stories?: Record<string, number> }; // stories: floors bought per home

const KEY = 'swv-labs-v1';
const BASE: Labs = { labs: {}, inv: {}, styles: [], next: 1 };
let state: Labs = BASE, loaded = false;
const listeners = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...BASE, ...JSON.parse(raw) }; } catch { /* play without saving */ }
}
export function getLabs() { load(); return state; }
export function setLabs(fn: (s: Labs) => Partial<Labs>) {
  load(); state = { ...state, ...fn(state) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* full or private */ }
  listeners.forEach((l) => l());
}
onCloudSave(KEY, () => { loaded = false; load(); listeners.forEach((l) => l()); });
export const useLabs = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, getLabs, () => BASE);

export const newLab = (): LabState => ({ wall: 'lilac', floor: 'wood', items: [] });
export function updateLab(plot: string, fn: (l: LabState) => Partial<LabState>) {
  setLabs((s) => { const cur = s.labs[plot] || newLab(); return { labs: { ...s.labs, [plot]: { ...cur, ...fn(cur) } } }; });
}
export const addInv = (id: string, n = 1) => setLabs((s) => ({ inv: { ...s.inv, [id]: Math.max(0, (s.inv[id] || 0) + n) } }));
export function takeInv(id: string) { if ((getLabs().inv[id] || 0) < 1) return false; addInv(id, -1); return true; }
export const nextUid = () => { const u = getLabs().next; setLabs((s) => ({ next: s.next + 1 })); return u; };
// how many of an item a kid has, placed or in storage
export const ownedCount = (id: string) => { const s = getLabs(); return (s.inv[id] || 0) + Object.values(s.labs).reduce((n, l) => n + l.items.filter((i) => i.id === id).length, 0); };
