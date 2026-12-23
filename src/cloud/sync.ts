// Keeps one player's saves on this device and in the cloud the same. The device always plays from its own copy, so a
// slow or missing connection never stops the game.
import { BASE_KEY, SYNCED, allKeys, isAct, isSynced, type Store } from './keys.ts';
import { mergeSave, same, toCloud, toDevice, type Json } from './merge.ts';

export type Saved = { key: string; rev: number; value: Json; ops: number[] };
export type SaveApi = {
  heads(player: string): Promise<{ key: string; rev: number }[]>;
  get(player: string, keys: string[]): Promise<Saved[]>;
  push(player: string, key: string, value: Json, base: number, op: number): Promise<number>; // the new version, or -1 if someone was faster
};
// sent: saves on their way out, with their receipt numbers. If a reply gets lost we can still find out whether it arrived.
type Base = Record<string, { rev: number; v: Json; sent?: { op: number; v: Json }[] }>;

const parse = (raw: string | null): Json => { if (raw === null) return undefined; try { return JSON.parse(raw); } catch { return undefined; } };
export const readBase = (s: Store): Base => parse(s.getItem(BASE_KEY)) || {};
const writeBase = (s: Store, b: Base) => s.setItem(BASE_KEY, JSON.stringify(b));

/** what this device has that the cloud doesn't yet */
export function unsaved(s: Store): { key: string; value: Json }[] {
  const base = readBase(s), out: { key: string; value: Json }[] = [];
  for (const key of allKeys(s).filter(isSynced)) {
    const v = toCloud(key, parse(s.getItem(key)));
    if (v !== undefined && !(base[key]?.rev && same(v, base[key].v))) out.push({ key, value: v });
  }
  for (const key of Object.keys(base)) if (isAct(key) && base[key].rev && s.getItem(key) === null && base[key].v !== null) out.push({ key, value: null }); // that mission is over
  return out;
}

/** bring downloaded saves into this device's copy. No waiting inside: the game can't change anything half way through. */
export function takeIn(s: Store, got: Saved[], changed: (key: string) => void) {
  const base = readBase(s), touched: string[] = [], before = new Map<string, string | null>();
  const put = (k: string, v: string | null) => { if (!before.has(k)) before.set(k, s.getItem(k)); if (v === null) s.removeItem(k); else s.setItem(k, v); touched.push(k); };
  try {
  for (const g of got) {
    if (!isSynced(g.key)) continue;
    const was = base[g.key], here = parse(s.getItem(g.key)), mine = toCloud(g.key, here);
    const mark = was?.sent?.find((x) => g.ops.includes(x.op)), b = mark ? mark.v : was?.rev ? was.v : undefined; // our last save did arrive: count from there
    // a missing act was finished or dropped here; any other missing save is a gap to fill
    const gone = mine === undefined && isAct(g.key) && b !== undefined;
    const out = mine === undefined ? (gone && same(g.value, b) ? null : g.value) : mergeSave(g.key, b, mine, g.value);
    if (out === null) { if (here !== undefined) put(g.key, null); }
    else if (!same(out, mine)) put(g.key, JSON.stringify(toDevice(g.key, out, here)));
    base[g.key] = { rev: g.rev, v: g.value };
  }
  for (const key of SYNCED) if (base[key]?.rev && base[key].v !== null && s.getItem(key) === null) put(key, JSON.stringify(toDevice(key, base[key].v, undefined)));
  writeBase(s, base);
  } catch (e) { // the device is full: undo all of it, so nothing is counted twice next time
    for (const k of before.keys()) s.removeItem(k);
    for (const [k, v] of before) if (v !== null) s.setItem(k, v);
    throw e;
  }
  touched.forEach(changed);
}

/** One full round: newest from the cloud in, then ours out. `still` turns false if the player changed meanwhile. */
export async function syncOnce(api: SaveApi, player: string, s: Store, changed: (key: string) => void, still: () => boolean = () => true): Promise<boolean> {
  for (let round = 0; round < 5; round++) {
    const heads = await api.heads(player); if (!still()) return false;
    const seen = readBase(s), fresh = heads.filter((h) => seen[h.key]?.rev !== h.rev).map((h) => h.key);
    const got = fresh.length ? await api.get(player, fresh) : []; if (!still()) return false;
    takeIn(s, got, changed);
    let beaten = false;
    for (const { key, value } of unsaved(s)) {
      const b = readBase(s), was = b[key] || { rev: 0, v: undefined }, op = Math.floor(Math.random() * 2 ** 52);
      b[key] = { ...was, sent: [{ op, v: value }, ...(was.sent || [])].slice(0, 5) }; writeBase(s, b);
      const rev = await api.push(player, key, value, was.rev, op); if (!still()) return false;
      if (rev < 0) { beaten = true; continue; }
      const now = readBase(s); now[key] = { rev, v: value }; writeBase(s, now);
    }
    if (!beaten) return true;
  }
  return false;
}
