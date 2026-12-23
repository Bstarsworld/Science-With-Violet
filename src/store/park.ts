// Your Starland Park on Ceres, saved on this device: which ride is on each spot and the park's cash box.
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';
import { RIDES, SLOTS, BANK_CAP, rideById, type RideId } from '../data/park';
import { spend, addStars } from './progress';

export type Park = { slots: (RideId | null)[]; bank: number; at: number; rode: string[] };
const KEY = 'swv-park-v1';
const BASE: Park = { slots: ['carousel', ...Array(SLOTS - 1).fill(null)], bank: 0, at: 0, rode: [] };
let state: Park = BASE, loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...BASE, ...JSON.parse(raw) }; } catch { /* play without saving */ }
  if (!state.at) state = { ...state, at: Date.now() };
}
export function getPark() { load(); return state; }
function save(next: Partial<Park>) {
  load(); state = { ...state, ...next };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* full or private mode */ }
  subs.forEach((l) => l());
}
onCloudSave(KEY, () => { loaded = false; load(); subs.forEach((l) => l()); });
export const usePark = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, getPark, () => BASE);
export const parkIncome = (p: Park) => p.slots.reduce((a, id) => a + (id ? rideById(id)!.income : 0), 0); // coins a minute
export const parkGuests = (p: Park) => p.slots.reduce((a, id) => a + (id ? rideById(id)!.guests : 0), 0);
/** add up what the rides earned since last time (call now and then) */
export function tickPark() { const p = getPark(), now = Date.now(); const earned = ((now - p.at) / 60000) * parkIncome(p); save({ bank: Math.min(BANK_CAP, p.bank + earned), at: now }); }
export function collectPark(): number { tickPark(); const n = Math.floor(getPark().bank); if (n > 0) { addStars(n); save({ bank: getPark().bank - n }); } return n; }
export function buildRide(slot: number, id: RideId): boolean {
  const r = RIDES.find((x) => x.id === id)!; tickPark();
  if (getPark().slots.includes(id)) return false; // one of each ride
  if (!spend(r.price)) return false;
  save({ slots: getPark().slots.map((s, i) => (i === slot ? id : s)) }); return true;
}
export function removeRide(slot: number) { tickPark(); save({ slots: getPark().slots.map((s, i) => (i === slot ? null : s)) }); }
export const markRode = (id: string) => { const p = getPark(); if (!p.rode.includes(id)) save({ rode: [...p.rode, id] }); };
