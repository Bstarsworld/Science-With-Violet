// Several players on one device. The one who's playing uses the normal save names; everyone else's saves wait in their own
// "slot". Swapping happens only while the page is starting up, before the game has read anything, so nobody's progress mixes.
import { allKeys, isPlayers, type Store } from './keys.ts';

export const GUEST = 'guest'; // progress on this device that isn't in a family account
const META = 'swv-cloud-v1', NEXT = 'swv-cloud-next';
export type PlayerInfo = { id: string; a: number; n: number; icon: number };
export type Meta = { uid: string | null; player: string | null; players: PlayerInfo[] };
export function readMeta(s: Store): Meta { try { return { uid: null, player: null, players: [], ...JSON.parse(s.getItem(META) || '{}') }; } catch { return { uid: null, player: null, players: [] }; } }
export function writeMeta(s: Store, m: Partial<Meta>) { try { s.setItem(META, JSON.stringify({ ...readMeta(s), ...m })); } catch { /* private mode */ } }

const pre = (id: string) => `swv-p/${id}/`;
export const slotKeys = (s: Store, id: string) => allKeys(s).filter((k) => k.startsWith(pre(id)));
export const hasSlot = (s: Store, id: string) => slotKeys(s, id).length > 0;
export const writeSlot = (s: Store, id: string, key: string, raw: string) => s.setItem(pre(id) + key, raw);
export const dropSlot = (s: Store, id: string) => slotKeys(s, id).forEach((k) => s.removeItem(k));

function move(s: Store, from: string, to: string) {
  const v = s.getItem(from); if (v === null) return;
  try { s.setItem(to, v); s.removeItem(from); return; } catch { /* no room for two copies: move it instead */ }
  s.removeItem(from);
  try { s.setItem(to, v); } catch (e) { s.setItem(from, v); throw e; }
}

type Next = { to: string; drop?: boolean; put?: boolean }; // put: the old player is safely away, now bring the new one in
/** ask for a swap; it happens on the next page load. `drop` erases the player who's leaving from this device. */
export function requestSwap(s: Store, to: string | null, drop = false) { s.setItem(NEXT, JSON.stringify({ to: to || GUEST, drop } satisfies Next)); }

/** Runs first thing on every page. If a swap was cut off half way (the tab closed), it carries on from where it stopped. */
export function applySwap(s: Store): boolean {
  let next: Next | null = null;
  try { next = JSON.parse(s.getItem(NEXT) || 'null'); } catch { /* not ours */ }
  if (!next?.to) return false;
  const from = readMeta(s).player || GUEST;
  if (from === next.to && !next.put) { s.removeItem(NEXT); return false; }
  let putting = !!next.put;
  try {
    if (!putting) {
      for (const k of allKeys(s).filter(isPlayers)) next.drop ? s.removeItem(k) : move(s, k, pre(from) + k);
      s.setItem(NEXT, JSON.stringify({ ...next, put: true }));
      putting = true;
    }
    for (const k of slotKeys(s, next.to)) move(s, k, k.slice(pre(next.to).length));
    s.setItem(META, JSON.stringify({ ...readMeta(s), player: next.to === GUEST ? null : next.to } satisfies Meta)); // (must not fail quietly)
    s.removeItem(NEXT);
    return true;
  } catch { // the device is full: put everything back the way it was
    try {
      for (const k of allKeys(s).filter(isPlayers)) if (putting) move(s, k, pre(next.to) + k);
      for (const k of slotKeys(s, from)) move(s, k, k.slice(pre(from).length));
    } catch { /* what's left stays safe in its slot */ }
    s.removeItem(NEXT);
    return false;
  }
}
