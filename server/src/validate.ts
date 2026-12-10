// Everything a browser sends is checked here before it is stored or passed to other kids.
// Unknown fields are dropped, so nothing personal can sneak in (the scientist's typed name is never accepted).

const COLOR = /^#[0-9a-fA-F]{6}$/;
const WORD = /^[a-z]{1,16}$/;
const ID = /^[a-z0-9-]{1,32}$/;

const LOOK_COLORS = ['skin', 'hair', 'coat', 'shirt', 'tips', 'eyes', 'pants', 'shoes', 'hatColor'];
const LOOK_WORDS = ['hairStyle', 'goggles', 'hat', 'pet', 'face', 'build', 'glasses', 'top', 'rank'];
const LOOK_BOOLS = ['earrings', 'logo', 'freckles'];

const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export function cleanLook(v: unknown): Record<string, unknown> | null {
  if (!obj(v)) return null;
  const out: Record<string, unknown> = {};
  for (const k of LOOK_COLORS) if (typeof v[k] === 'string' && COLOR.test(v[k] as string)) out[k] = v[k];
  for (const k of LOOK_WORDS) if (typeof v[k] === 'string' && WORD.test(v[k] as string)) out[k] = v[k];
  for (const k of LOOK_BOOLS) if (typeof v[k] === 'boolean') out[k] = v[k];
  return Object.keys(out).length ? out : null;
}

const SLOTS = ['engine', 'booster', 'fins', 'nose', 'wings', 'frame', 'trail', 'finish', 'decal'];
export function cleanRocket(v: unknown): Record<string, unknown> | null {
  if (!obj(v) || typeof v.r !== 'string' || !ID.test(v.r)) return null;
  const fit: Record<string, string> = {};
  if (obj(v.fit)) for (const s of SLOTS) { const p = v.fit[s]; if (typeof p === 'string' && ID.test(p)) fit[s] = p; }
  const paint: Record<string, string> = {};
  if (obj(v.paint)) for (const k of ['body', 'nose', 'fins', 'stripe']) { const c = v.paint[k]; if (typeof c === 'string' && COLOR.test(c)) paint[k] = c; }
  const no = Number.isInteger(v.no) && (v.no as number) >= 0 && (v.no as number) <= 99 ? v.no : 0;
  return { r: v.r, fit, paint, no };
}

// a lab layout: the same plain JSON the site keeps in the browser
const MAX_ITEMS = 400;
export function cleanLab(plot: unknown, v: unknown): { plot: string; lab: Record<string, unknown> } | null {
  if (typeof plot !== 'string' || !ID.test(plot) || !obj(v) || !Array.isArray(v.items) || v.items.length > MAX_ITEMS) return null;
  const items: Record<string, unknown>[] = [];
  for (const it of v.items) {
    if (!obj(it) || typeof it.id !== 'string' || !ID.test(it.id)) return null;
    const n = (k: string, lo: number, hi: number) => { const x = it[k]; return typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? Math.round(x * 1000) / 1000 : null; };
    const u = n('u', 0, 1e9), x = n('x', 0, 64), z = n('z', 0, 64), y = n('y', 0, 64), r = n('r', 0, 3);
    if (u === null || x === null || z === null || y === null || r === null) return null;
    const item: Record<string, unknown> = { u, id: it.id, x, z, y, r };
    if (typeof it.c === 'string' && COLOR.test(it.c)) item.c = it.c;
    if (it.wall === 'back' || it.wall === 'left') item.wall = it.wall;
    items.push(item);
  }
  const word = (x: unknown) => (typeof x === 'string' && ID.test(x) ? x : 'lilac');
  return { plot, lab: { wall: word(v.wall), floor: word(v.floor === undefined ? 'wood' : v.floor), items } };
}

// position updates: a handful of plain numbers, rounded so they stay small on the wire
export function cleanNums(v: unknown, max: number, lim = 1000): number[] | null {
  if (!Array.isArray(v) || v.length === 0 || v.length > max) return null;
  const out: number[] = [];
  for (const x of v) { if (typeof x !== 'number' || !Number.isFinite(x) || Math.abs(x) > lim) return null; out.push(Math.round(x * 100) / 100); }
  return out;
}

export const isInt = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
