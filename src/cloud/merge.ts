// Putting two devices' progress together without losing anything. `base` is what both started from.
// Coins and counts add up, records keep the best one, collections combine, and for a plain choice (like a coat color)
// this device wins. Pure functions: see scripts/test-cloud.mjs.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Json = any;
const isObj = (v: Json) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** the same text for the same content, whatever order the parts are in (the database reorders them) */
export function stable(v: Json): string {
  if (Array.isArray(v)) return `[${v.map((x) => stable(x === undefined ? null : x)).join(',')}]`;
  if (isObj(v)) return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(',')}}`;
  return JSON.stringify(v) ?? 'null';
}
export const same = (a: Json, b: Json) => (a === undefined || b === undefined ? a === b : stable(a) === stable(b));

const COUNT = [
  /^progress\.(stars|spent)$/, /^progress\.best\.(exp|online)-/, /^space\.(bag\.[^.]+|recycled)$/, /^labs\.inv\.[^.]+$/,
  /^bots\.(wins|played|kos|caps)$/, /^fishing\.(caught|sold|babies|hold\.[^.]+)$/, /^ocean\.total$/,
];
const FASTEST = [/^progress\.best\.race-/];
const MOST = [/^progress\.(chapter|best\.[^.]+)$/, /^space\.(bagLvl|blaster|rankSeen|ups\.[^.]+|daily\.n)$/, /^labs\.(next|stories\.[^.]+)$/, /^biz\.owned\.[^.]+\.paid$/];
const WHOLE = [/^space\.(parked\.[^.]+|gm)$/, /^progress\.look$/]; // makes sense only as one piece
const LATEST = [/^fishing\.stock\.[^.]+$/]; // one piece, and the one with the newer time is right
const hit = (list: RegExp[], p: string) => list.some((r) => r.test(p));

/** three-way merge of one value at `path`; undefined means "not there" */
export function merge3(base: Json, mine: Json, theirs: Json, path: string): Json {
  if (base === undefined ? same(mine, theirs) : same(mine, base)) return theirs;
  if (base !== undefined && same(theirs, base)) return mine;
  // (matching changes still count twice: two devices that each earned 5 coins earned 10)
  // both changed (or there's no shared starting point). Something always beats nothing.
  if (mine === undefined || mine === null) return theirs;
  if (theirs === undefined || theirs === null) return mine;
  if (typeof mine === 'number' && typeof theirs === 'number') {
    if (hit(COUNT, path)) return typeof base === 'number' ? Math.max(0, theirs + mine - base) : Math.max(mine, theirs);
    if (hit(FASTEST, path)) return Math.min(mine, theirs);
    if (hit(MOST, path)) return Math.max(mine, theirs);
    return mine;
  }
  if (hit(WHOLE, path)) return mine;
  if (hit(LATEST, path)) return (theirs.at || 0) > (mine.at || 0) ? theirs : mine;
  if (Array.isArray(mine) && Array.isArray(theirs)) return mergeList(Array.isArray(base) ? base : [], mine, theirs, path);
  if (isObj(mine) && isObj(theirs)) {
    const b = isObj(base) ? base : {}, out: Record<string, Json> = {};
    for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const v = merge3(b[k], mine[k], theirs[k], `${path}.${k}`);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return mine;
}

function mergeList(base: Json[], mine: Json[], theirs: Json[], path: string): Json[] {
  const plain = (l: Json[]) => l.every((x) => typeof x === 'string' || typeof x === 'number');
  if (plain(mine) && plain(theirs)) { // a collection: keep what either side found, drop what either side took away
    return [...theirs.filter((x) => mine.includes(x) || !base.includes(x)), ...mine.filter((x) => !theirs.includes(x) && !base.includes(x))];
  }
  if (/^labs\.labs\.[^.]+\.items$/.test(path)) { // furniture: each piece has a number
    const by = (l: Json[]) => new Map<number, Json>(l.map((x) => [x.u, x])), B = by(base), M = by(mine), T = by(theirs), out: Json[] = [];
    for (const [u, t] of T) {
      const m = M.get(u), b = B.get(u);
      if (!b) { out.push(t); continue; } // new over there
      if (!m) { if (!same(t, b)) out.push(t); continue; } // I put it away (unless they just moved it)
      out.push(same(m, b) ? t : m);
    }
    for (const [u, m] of M) {
      const t = T.get(u), b = B.get(u);
      if (!b) { if (!t || !same(t, m)) out.push(m); } // new here (both can use the same number: fixed in tidy)
      else if (!t && !same(m, b)) out.push(m);
    }
    return out;
  }
  // numbered places (park rides, robot bays): go place by place
  return Array.from({ length: Math.max(mine.length, theirs.length) }, (_, i) => merge3(base[i], mine[i], theirs[i], `${path}.${i}`) ?? null);
}

const nameOf = (key: string) => key.replace(/^swv-/, '').replace(/-v1$/, '');
export function mergeSave(key: string, base: Json, mine: Json, theirs: Json): Json {
  if (key.startsWith('swv-act-')) { // a mission step: the same mission keeps the one that's further along
    if (mine && theirs && mine.id === theirs.id) return (theirs.i || 0) > (mine.i || 0) ? theirs : mine;
    return base !== undefined && same(mine, base) ? theirs : mine ?? theirs;
  }
  const out = merge3(base, mine, theirs, nameOf(key));
  if (!isObj(out) || !isObj(mine) || !isObj(theirs)) return out;
  if (key === 'swv-ocean-v1' && mine.day !== theirs.day) { const n = mine.day > theirs.day ? mine : theirs; return { ...out, day: n.day, got: n.got }; }
  if (key === 'swv-park-v1') { const n = (theirs.at || 0) > (mine.at || 0) ? theirs : mine; return { ...out, bank: n.bank, at: n.at }; } // the cash box and its clock go together
  if (key === 'swv-labs-v1') return tidyLabs(out);
  return out;
}

/** every piece of furniture gets its own number again */
function tidyLabs(l: Json): Json {
  if (!isObj(l.labs)) return l;
  const used = new Set<number>(); let next = l.next || 1;
  for (const lab of Object.values<Json>(l.labs)) for (const it of lab.items || []) next = Math.max(next, (it.u || 0) + 1);
  const labs: Record<string, Json> = {};
  for (const [k, lab] of Object.entries<Json>(l.labs)) labs[k] = { ...lab, items: (lab.items || []).map((it: Json) => { if (!used.has(it.u)) { used.add(it.u); return it; } const u = next++; used.add(u); return { ...it, u }; }) };
  return { ...l, labs, next };
}

// ---------------------------------------------------------------- what may leave the device
/** the copy that gets uploaded: never the name a child typed for their scientist */
export function toCloud(key: string, v: Json): Json {
  if (key !== 'swv-progress-v1' || !v?.look) return v;
  const look = { ...v.look }; delete look.name; return { ...v, look };
}
/** a downloaded copy, with this device's own scientist name put back */
export function toDevice(key: string, v: Json, here: Json): Json {
  if (key !== 'swv-progress-v1' || !v?.look) return v;
  return { ...v, look: { ...v.look, name: here?.look?.name || 'Explorer' } };
}
