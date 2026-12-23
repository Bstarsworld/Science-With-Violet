// A scientist's travels across the galaxy: where they are, what they've survived, their gear, vehicles,
// pets, backpack, rocket fuel and the daily gift. Saved only on this device (localStorage), like the rest.
// Science Coins live in the progress store (stars = coins earned, spent = coins spent).
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';
import { addStars, spend } from './progress';
import { DAILY, BACKPACK, JUNK_COINS, ROCK_COINS, junkById, type PetKind } from '../data/shop';
import { HOME } from '../data/universe';

export type Space = {
  at: string; // the planet, moon or station you're at
  visited: string[];
  survived: string[]; // first-landing missions done (you can explore that world)
  quests: string[]; // finished planet missions
  gear: string[];
  vehicles: string[];
  pets: PetKind[]; pet: PetKind | null;
  outfits: string[]; wear: Partial<Record<PetKind, string>>; // which outfit each pet has on
  bag: Record<string, number>; bagLvl: number; // backpack: junk, space rocks
  blaster: number;
  fuel: number; hull: number; // 0..100
  daily: { last: string | null; n: number }; // the last day a gift was opened, and how many gifts so far
  recycled: number;
  facts: string[]; // facts collected while flying (for the Field Journal)
  gm: { id: string; i: number; n: number } | null; // the Space Explorer mission you're on: which step, and the count for that step
  gdone: string[]; // finished Space Explorer missions
  sky: string[]; // constellations you've scanned
  rankSeen: number; // the highest rank we already celebrated (and gave the reward for)
  seenRockets: string[]; // real rockets you read about in the dealership showrooms
  parked: Record<string, [number, number, number]>; // where your vehicle is parked on each world
  ride: Record<string, string>; // which of your rides you use on each world
  junkLog: string[]; // kinds of space junk you have found (the Junk Logbook)
  probes: string[]; // real probes and landers you have found (the Probe Logbook)
  ups: Record<string, number>; // ship system upgrades (Rocket Mechanic)
};
const KEY = 'swv-space-v1';
const BASE: Space = {
  at: HOME, visited: [HOME], survived: [HOME], quests: [], gear: [], vehicles: ['e-bike'], pets: ['robo'], pet: 'robo',
  outfits: [], wear: {}, bag: {}, bagLvl: 0, blaster: 0, fuel: 100, hull: 100, daily: { last: null, n: 0 }, recycled: 0, facts: [],
  gm: null, gdone: [], sky: [], rankSeen: 0, seenRockets: [], parked: {}, ride: {}, junkLog: [], probes: [], ups: {},
};
let state: Space = BASE, loaded = false;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try { const raw = localStorage.getItem(KEY); if (raw) state = { ...BASE, ...JSON.parse(raw) }; } catch { /* play without saving */ }
}
export function getSpace() { load(); return state; }
export function setSpace(fn: (s: Space) => Partial<Space>) {
  load(); state = { ...state, ...fn(state) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* full or private mode */ }
  subs.forEach((l) => l());
}
onCloudSave(KEY, () => { loaded = false; load(); subs.forEach((l) => l()); });
export const useSpace = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, getSpace, () => BASE);

const once = <K extends 'visited' | 'survived' | 'quests' | 'gear' | 'vehicles' | 'outfits' | 'facts' | 'gdone' | 'sky' | 'seenRockets' | 'junkLog' | 'probes'>(k: K, id: string) => {
  if (getSpace()[k].includes(id)) return false;
  setSpace((s) => ({ [k]: [...s[k], id] } as Partial<Space>)); return true;
};
export const markVisited = (id: string) => once('visited', id);
export const markSurvived = (id: string, gear?: string) => { once('survived', id); if (gear) once('gear', gear); };
export const markQuest = (id: string) => once('quests', id);
export const logProbe = (name: string) => once('probes', name);
export const learnFact = (f: string) => once('facts', f);
export const markSky = (id: string) => once('sky', id);
export const markMission = (id: string) => once('gdone', id);
/** read about a real rocket in a showroom: the first time gives 2 coins */
export const seeRocket = (id: string) => { const first = once('seenRockets', id); if (first) addStars(2); return first; };
/** pick which of your rides you use on a world */
export const chooseRide = (body: string, id: string) => setSpace((s) => ({ ride: { ...s.ride, [body]: id } }));
export const parkVehicle = (body: string, p: [number, number, number] | null) => setSpace((s) => { const parked = { ...s.parked }; if (p) parked[body] = p; else delete parked[body]; return { parked }; });

// ---------- buying things (returns false if there aren't enough coins)
export function buyVehicle(id: string, price: number) { if (getSpace().vehicles.includes(id)) return true; if (!spend(price)) return false; once('vehicles', id); return true; }
export function buyPet(id: PetKind, price: number) { if (getSpace().pets.includes(id)) return true; if (!spend(price)) return false; setSpace((s) => ({ pets: [...s.pets, id], pet: id })); return true; }
export function buyOutfit(id: string, price: number) { if (getSpace().outfits.includes(id)) return true; if (!spend(price)) return false; once('outfits', id); return true; }
export const pickPet = (id: PetKind | null) => setSpace(() => ({ pet: id }));
export const wearOutfit = (pet: PetKind, outfit: string | null) => setSpace((s) => ({ wear: { ...s.wear, [pet]: outfit || undefined } }));

// ---------- backpack
export const bagCount = (s: Space) => Object.values(s.bag).reduce((a, b) => a + b, 0);
export const bagSize = (s: Space) => BACKPACK[Math.min(s.bagLvl, BACKPACK.length - 1)];
/** put something in the backpack; false when it's full */
export function stash(id: string, n = 1): boolean {
  const s = getSpace(); if (bagCount(s) + n > bagSize(s)) return false;
  if (id !== 'rock' && !id.startsWith('o-')) once('junkLog', id); // (ocean trash has its own Ocean Log)
  setSpace((q) => ({ bag: { ...q.bag, [id]: (q.bag[id] || 0) + n } })); return true;
}
/** the Recycling Center: everything in the backpack turns into coins */
export function recycleAll(): { pieces: number; coins: number } {
  const s = getSpace(); let pieces = 0, coins = 0;
  for (const [id, n] of Object.entries(s.bag)) { pieces += n; coins += n * (id === 'rock' ? ROCK_COINS : junkById(id)?.coins ?? JUNK_COINS); }
  if (!pieces) return { pieces: 0, coins: 0 };
  setSpace((q) => ({ bag: {}, recycled: q.recycled + pieces }));
  addStars(coins);
  return { pieces, coins };
}

// ---------- rocket
export const useFuel = (n: number) => setSpace((s) => ({ fuel: Math.max(0, Math.min(100, s.fuel - n * (1 - 0.2 * Math.min(3, s.ups?.tank || 0)))) }));
export const bump = (n: number) => setSpace((s) => ({ hull: Math.max(0, Math.min(100, s.hull - n * (1 - 0.22 * Math.min(3, s.ups?.shield || 0)))) }));
export const useFuelRaw = (n: number) => setSpace((s) => ({ fuel: Math.max(0, Math.min(100, s.fuel - n)) }));
export const refuel = () => setSpace(() => ({ fuel: 100 }));
export const repair = () => setSpace(() => ({ hull: 100 }));
export const travelTo = (id: string) => { setSpace(() => ({ at: id })); markVisited(id); };

// ---------- the daily gift: one a day, a week-long ladder that loops. Missing days never takes anything away.
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const dailyReady = (s: Space) => s.daily.last !== today();
export const dailyNext = (s: Space) => ({ day: (s.daily.n % DAILY.length) + 1, coins: DAILY[s.daily.n % DAILY.length] });
export function claimDaily(): number {
  const s = getSpace(); if (!dailyReady(s)) return 0;
  const { coins } = dailyNext(s);
  setSpace((q) => ({ daily: { last: today(), n: q.daily.n + 1 } }));
  addStars(coins);
  return coins;
}
