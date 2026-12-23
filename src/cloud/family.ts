// The family account on this device: who's signed in, who's playing, and saving in the background.
// Nothing here runs (or loads) until a grown-up signs in on this device.
import { useSyncExternalStore } from 'react';
import { syncOnce, unsaved } from './sync';
import { GUEST, dropSlot, hasSlot, readMeta, requestSwap, writeMeta, writeSlot, type PlayerInfo } from './slots';
import { BASE_KEY } from './keys';
import { toDevice } from './merge';
import { reloadStore } from './live';
import { FAMILY_CONSENT } from '../data/legal';
import type { FamilyApi } from './api';

export type FamilyState = {
  status: 'off' | 'loading' | 'consent' | 'ready' | 'offline' | 'again'; // again: the sign-in ran out, ask a grown-up
  email: string; players: PlayerInfo[]; player: string | null;
  saving: 'saved' | 'saving' | 'waiting' | 'full';
  problem: string;
};
let S: FamilyState = { status: 'off', email: '', players: [], player: null, saving: 'waiting', problem: '' };
const OFF = S;
const subs = new Set<() => void>();
const set = (p: Partial<FamilyState>) => { S = { ...S, ...p }; subs.forEach((l) => l()); };
export const getFamilyAccount = () => S;
export const useFamilyAccount = () => useSyncExternalStore((l) => { subs.add(l); return () => { subs.delete(l); }; }, () => S, () => OFF);

let apiP: Promise<FamilyApi> | null = null;
const FAKE = import.meta.env.DEV && typeof window !== 'undefined' && (() => { try { if (new URLSearchParams(location.search).has('fakecloud')) sessionStorage.setItem('fakecloud', '1'); return !!sessionStorage.getItem('fakecloud'); } catch { return false; } })();
const api = () => (apiP ||= (FAKE ? import('./fakeApi').then((m) => m.makeFake()) : import('./api').then((m) => m.makeApi())).catch((e) => { apiP = null; throw e; }));

/** has this device got progress that isn't in any player's account? */
export function guestProgress(): boolean {
  if (readMeta(localStorage).player) return false;
  try { const p = JSON.parse(localStorage.getItem('swv-progress-v1') || 'null'); return !!p && (p.stars > 0 || !!p.look) || !!localStorage.getItem('swv-labs-v1'); } catch { return false; }
}
export const guestWaiting = () => hasSlot(localStorage, GUEST);

let started = false;
/** called once when the site opens: does nothing at all unless this device has a family account */
export async function startFamily(): Promise<boolean> {
  if (started) return false; started = true;
  const q = new URLSearchParams(location.search), back = q.has('family');
  let m; try { m = readMeta(localStorage); } catch { return false; }
  if (!m.uid && !back) return false;
  set({ status: 'loading', players: m.players, player: m.player });
  if (back && q.get('error')) set({ problem: q.get('error') === 'access_denied' ? 'The sign-in was cancelled.' : 'Google sign-in didn’t work. Please try again.' });
  await check();
  if (back) history.replaceState(history.state, '', location.pathname); // tidy the address bar
  addEventListener('online', () => check());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' ? unsaved(localStorage).length : true) save(); });
  setInterval(() => { if (S.status === 'offline') check(); else if (Date.now() - last > 120000 || (S.player && unsaved(localStorage).length)) save(); }, 15000);
  return back;
}

/** find out who's signed in and which players they have */
export async function check() {
  const m = readMeta(localStorage);
  try {
    const a = await api(), me = await a.who();
    if (!me) { set({ status: m.uid ? 'again' : 'off', players: m.players }); return; }
    if (m.uid && m.uid !== me.uid && m.player) { // a different grown-up signed in: the last family's player waits safely in their slot
      writeMeta(localStorage, { uid: me.uid, players: [] }); requestSwap(localStorage, null); location.reload(); return;
    }
    writeMeta(localStorage, { uid: me.uid }); set({ email: me.email });
    if ((await a.agreed()) < FAMILY_CONSENT) { set({ status: 'consent', players: [] }); return; }
    const players = await a.players(); writeMeta(localStorage, { players });
    if (m.player && !players.some((p) => p.id === m.player)) { leave(m.player); return; }
    set({ status: 'ready', players, player: m.player });
    a.seen().catch(() => {}); save();
  } catch { set({ status: m.uid ? 'offline' : 'off', players: m.players, problem: m.uid ? '' : 'We couldn’t reach the sign-in. Check the internet and try again.' }); }
}

/** this player was deleted: their progress stays on this device as guest progress (or goes, if a guest is already waiting) */
function leave(id: string) {
  if (guestWaiting()) { requestSwap(localStorage, null, true); location.reload(); return; }
  localStorage.removeItem(BASE_KEY); writeMeta(localStorage, { player: null }); dropSlot(localStorage, id); location.reload();
}

let last = 0, busy: Promise<boolean> | null = null;
/** save now. true: everything is safely in the cloud */
export function save(): Promise<boolean> {
  return (busy ||= (async () => {
    const id = readMeta(localStorage).player; if (!id || (S.status !== 'ready' && S.status !== 'offline')) return false;
    set({ saving: 'saving' });
    try {
      const a = await api(), go = () => syncOnce(a, id, localStorage, reloadStore, () => readMeta(localStorage).player === id);
      const ok = navigator.locks ? await navigator.locks.request('swv-save', go) : await go(); // one tab at a time
      last = Date.now(); set({ saving: ok ? 'saved' : 'waiting' }); return ok && !unsaved(localStorage).length;
    } catch (e) { set({ saving: (e as Error)?.name === 'QuotaExceededError' ? 'full' : 'waiting' }); return false; }
  })().finally(() => { busy = null; }));
}
const soon = <T,>(p: Promise<T>, ms: number, or: T) => Promise.race([p, new Promise<T>((r) => setTimeout(() => r(or), ms))]);

export async function signIn() { set({ problem: '' }); try { await (await api()).signIn(`${location.origin}/grown-ups/?family=1`); } catch { set({ problem: 'We couldn’t reach the sign-in. Check the internet and try again.' }); } }
export async function agree() { await (await api()).agree(FAMILY_CONSENT); await check(); }

/** make a player. keep: the progress already on this device becomes theirs */
export async function addPlayer(a: number, n: number, icon: number, keep: boolean) {
  const p = await (await api()).addPlayer(a, n, icon), players = [...S.players, p];
  writeMeta(localStorage, { players }); set({ players });
  if (keep) { localStorage.removeItem(BASE_KEY); writeMeta(localStorage, { player: p.id }); set({ player: p.id }); await save(); return; }
  await switchTo(p.id);
}

/** someone else is playing now. null: guest. Saves first, gets their progress ready, then restarts the page as them. */
export async function switchTo(id: string | null): Promise<void> {
  if (id === S.player) return;
  if (S.player) await soon(save(), 6000, false); // (if it can't be saved right now it waits in their slot)
  if (id && !hasSlot(localStorage, id)) { // first time on this device: fetch everything
    const a = await api(), heads = await a.heads(id), got = heads.length ? await a.get(id, heads.map((h) => h.key)) : [];
    try {
      for (const g of got) if (g.value !== null) writeSlot(localStorage, id, g.key, JSON.stringify(toDevice(g.key, g.value, undefined)));
      if (got.length) writeSlot(localStorage, id, BASE_KEY, JSON.stringify(Object.fromEntries(got.map((g) => [g.key, { rev: g.rev, v: g.value }]))));
    } catch (e) { dropSlot(localStorage, id); throw e; }
  }
  requestSwap(localStorage, id); try { sessionStorage.setItem('swv-hello', '1'); } catch { /* fine */ }
  location.reload();
}

/** everything saved for a player, for a parent to keep */
export async function download(p: PlayerInfo) {
  const a = await api(), heads = await a.heads(p.id), got = heads.length ? await a.get(p.id, heads.map((h) => h.key)) : [];
  return Object.fromEntries(got.map((g) => [g.key, g.value]));
}
export async function dropPlayer(id: string) {
  await (await api()).dropPlayer(id); dropSlot(localStorage, id);
  const players = S.players.filter((p) => p.id !== id); writeMeta(localStorage, { players });
  if (S.player === id) { requestSwap(localStorage, null, true); location.reload(); } else set({ players });
}
/** signs out on this device. Everyone's progress stays here in its slot and in the cloud. */
export async function signOut() {
  if (S.player) await soon(save(), 6000, false);
  await (await api()).signOut();
  const had = S.player; writeMeta(localStorage, { uid: null, players: [] });
  if (had) { requestSwap(localStorage, null); location.reload(); } else set({ ...OFF });
}
/** erases the whole account from the cloud. The progress of whoever is playing stays on this device. */
export async function dropFamily() {
  const { players, player } = S; await (await api()).dropFamily();
  for (const p of players) dropSlot(localStorage, p.id);
  writeMeta(localStorage, { uid: null, players: [] });
  if (player) leave(player); else set({ ...OFF });
}
