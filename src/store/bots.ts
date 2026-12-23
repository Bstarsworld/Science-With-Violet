// Your robots for the Moon BattleBot Arena, saved on this device.
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';
import { STARTER, FREE_PARTS, BAY_PRICE, type BotBuild } from '../data/bots';
import { spend, addStars } from './progress';

export type Bots = { parts: string[]; robots: BotBuild[]; pick: number; wins: number; played: number; kos: number; caps: number };
const KEY = 'swv-bots-v1';
const BASE: Bots = { parts: [...FREE_PARTS], robots: [{ ...STARTER }], pick: 0, wins: 0, played: 0, kos: 0, caps: 0 };
let state: Bots = BASE, loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) { const s = JSON.parse(raw); state = { ...BASE, ...s, parts: [...new Set([...FREE_PARTS, ...(s.parts || [])])] }; } } catch { /* play without saving */ }
}
export function getBots() { load(); return state; }
export function setBots(fn: (s: Bots) => Partial<Bots>) {
  load(); state = { ...state, ...fn(state) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* full or private mode */ }
  subs.forEach((l) => l());
}
onCloudSave(KEY, () => { loaded = false; load(); subs.forEach((l) => l()); });
export const useBots = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, getBots, () => BASE);
export const myBot = (s: Bots = getBots()) => s.robots[Math.min(s.pick, s.robots.length - 1)] || STARTER;

export function buyPart(id: string, price: number): boolean {
  if (getBots().parts.includes(id)) return true;
  if (!spend(price)) return false;
  setBots((s) => ({ parts: [...s.parts, id] })); return true;
}
export const editBot = (i: number, patch: Partial<BotBuild>) => setBots((s) => ({ robots: s.robots.map((r, k) => (k === i ? { ...r, ...patch } : r)) }));
export function newBay(): boolean {
  const n = getBots().robots.length, price = BAY_PRICE[n];
  if (price === undefined || !spend(price)) return false;
  setBots((s) => ({ robots: [...s.robots, { ...STARTER, name: (s.robots.length * 5) % 16, color: s.robots.length * 3 % 10 }], pick: s.robots.length })); return true;
}
/** a match ended: count it and pay out */
export function matchDone(r: { won: boolean; kos: number; caps: number; online: boolean }) {
  const prize = r.online ? { win: 30, play: 10 } : { win: 20, play: 5 };
  const coins = (r.won ? prize.win : prize.play) + r.kos * 5 + r.caps * 10;
  setBots((s) => ({ played: s.played + 1, wins: s.wins + (r.won ? 1 : 0), kos: s.kos + r.kos, caps: s.caps + r.caps }));
  addStars(coins);
  return coins;
}
