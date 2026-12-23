// The player's progress: their scientist, Science Coins, badges, story and lab discoveries.
// Saved only on this device (localStorage). Nothing is sent anywhere.
import { useSyncExternalStore } from 'react';
import { onCloudSave } from '../cloud/live';
import type { Slot } from '../data/rocketParts';

export type HairStyle =
  | 'curlyback' | 'puffs' | 'curls' | 'bob' | 'spiky' | 'bun' | 'buzz' | 'bald'
  | 'fade' | 'waves' | 'minifro' | 'afro' | 'twists' | 'cornrows' | 'braids' | 'locs' | 'frohawk' | 'curlytop'
  | 'crop' | 'swoop' | 'fringe' | 'long' | 'ponytail' | 'pigtails'
  | 'mohawk' | 'spacebuns' | 'sidepony' | 'pixie' | 'highpuff' | 'bantu' | 'topknot' | 'wavylong';
export type Look = {
  name: string;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  coat: string;
  shirt: string;
  goggles: 'none' | 'round' | 'lab' | 'star';
  hat: 'none' | 'beanie' | 'helmet' | 'crown' | 'cap' | 'durag' | 'hijab' | 'headband' | 'bucket' | 'beret' | 'flowers' | 'bow' | 'tiara';
  pet: 'none' | 'robot' | 'dino' | 'cat' | 'alien';
  tips?: string; // lighter color at the ends of the hair
  earrings?: boolean;
  logo?: boolean; // science print on the lab coat
  face?: 'smile' | 'smirk' | 'grin';
  build?: 'boy' | 'girl';
  eyes?: string; // eye color
  glasses?: 'none' | 'round' | 'square';
  freckles?: boolean;
  top?: 'labcoat' | 'hoodie' | 'tee' | 'spacesuit' | 'flightsuit' | 'jacket' | 'dress';
  pants?: string;
  shoes?: string;
  hatColor?: string;
};

export type Progress = {
  look: Look | null;
  stars: number;
  badges: string[];
  found: string[]; // collectibles picked up in the world
  quests: string[]; // finished quests
  chapter: number;
  reactions: string[]; // lab reactions discovered
  unlocked: string[]; // costume items unlocked with stars
  sound: boolean;
  photos: string[]; // Science Safari creatures photographed
  rocket: string; // the rocket picked in the hangar
  best: Record<string, number>; // best score in each challenge
  spent: number; // Science Coins spent on lots and lab stuff (rank still counts every star earned)
  plots: string[]; // lots owned in Science Real Estate
  missions: string[]; // missions finished and claimed
  taken: string[]; // missions a scientist has given you
  parts: string[]; // Rocket Garage parts bought
  fit: Partial<Record<Slot, string>>; // the part bolted into each slot
  paint?: { body?: string; nose?: string; fins?: string; stripe?: string };
  raceNo?: number; // the number painted on your rocket
  cups: string[]; // Rocket Race cups won
};

export const DEFAULT_LOOK: Look = {
  name: 'Explorer', skin: '#c98d5e', hair: '#2b1a12', hairStyle: 'puffs', coat: '#ffffff', shirt: '#ff5fa2',
  goggles: 'round', hat: 'none', pet: 'robot',
};

const KEY = 'swv-progress-v1';
const BASE: Progress = { look: null, stars: 0, badges: [], found: [], quests: [], chapter: 0, reactions: [], unlocked: [], sound: true, photos: [], rocket: 'classic', best: {}, spent: 0, plots: ['earth-home'], missions: [], taken: [], parts: [], fit: {}, cups: [] };

let state: Progress = BASE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...BASE, ...JSON.parse(raw) };
  } catch { /* private mode: play without saving */ }
  // every scientist owns a free home lab on Earth
  if (!state.plots.includes('earth-home')) state = { ...state, plots: ['earth-home', ...state.plots] };
}

function save() {
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

export function getProgress(): Progress { load(); return state; }

export function setProgress(fn: (p: Progress) => Partial<Progress>) {
  load();
  state = { ...state, ...fn(state) };
  save();
  listeners.forEach((l) => l());
}

export function addStars(n: number) {
  const before = getProgress().stars;
  setProgress((p) => ({ stars: p.stars + n }));
  const r = rankOf(before + n);
  if (r !== rankOf(before)) rankListeners.forEach((l) => l(r));
}
const rankListeners = new Set<(r: (typeof RANKS)[number]) => void>();
export const onRankUp = (l: (r: (typeof RANKS)[number]) => void) => { rankListeners.add(l); return () => { rankListeners.delete(l); }; };
export const goldenStars = (p: Progress) => p.found.filter((f) => f.startsWith('daily-')).length;
export const wallet = (p: Progress) => Math.max(0, p.stars - (p.spent || 0));
export function spend(n: number): boolean {
  if (wallet(getProgress()) < n) return false;
  setProgress((p) => ({ spent: (p.spent || 0) + n }));
  return true;
}
export function addOnce<K extends 'badges' | 'found' | 'quests' | 'reactions' | 'unlocked' | 'photos' | 'plots' | 'missions' | 'taken' | 'parts' | 'cups'>(key: K, id: string): boolean {
  if (getProgress()[key].includes(id)) return false;
  setProgress((p) => ({ [key]: [...p[key], id] } as Partial<Progress>));
  return true;
}

onCloudSave(KEY, () => { loaded = false; load(); listeners.forEach((l) => l()); });
function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, getProgress, () => BASE);
}

// ranks a scientist climbs as they earn Science Coins
export const RANKS = [
  { at: 0, name: 'Curious Kid', emoji: '🐣' },
  { at: 10, name: 'Junior Scientist', emoji: '🔬' },
  { at: 40, name: 'Lab Assistant', emoji: '🧪' },
  { at: 90, name: 'Field Explorer', emoji: '🧭' },
  { at: 160, name: 'Inventor', emoji: '💡' },
  { at: 260, name: 'Chief Scientist', emoji: '🏅' },
  { at: 400, name: 'Cosmic Genius', emoji: '🌌' },
];
export const rankOf = (stars: number) => [...RANKS].reverse().find((r) => stars >= r.at)!;
export const nextRank = (stars: number) => RANKS.find((r) => r.at > stars);
