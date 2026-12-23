// Family accounts: does progress survive two devices, bad connections, player swaps, a full device and a closed tab?
import { syncOnce, unsaved, readBase } from '../src/cloud/sync.ts';
import { mergeSave, same, toCloud } from '../src/cloud/merge.ts';
import { applySwap, requestSwap, writeSlot, readMeta, writeMeta, slotKeys, GUEST } from '../src/cloud/slots.ts';
import { isPlayers } from '../src/cloud/keys.ts';

let runs = 0; const bad = [];
const check = (ok, msg) => { runs++; if (!ok) bad.push(msg); };
class Mem { // a device's storage; `cap` = how much fits, `die` = the tab closes after this many writes
  constructor() { this.m = new Map(); this.cap = Infinity; this.die = Infinity; }
  tick() { if (this.die-- <= 0) throw new Error('TAB CLOSED'); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.tick(); let n = k.length + v.length; for (const [a, b] of this.m) if (a !== k) n += a.length + b.length; if (n > this.cap) throw new Error('QuotaExceededError'); this.m.set(k, String(v)); }
  removeItem(k) { this.tick(); this.m.delete(k); }
  key(i) { return [...this.m.keys()][i] ?? null; }
  get length() { return this.m.size; }
}
const seedRand = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// the cloud, behaving like the real database: scrambles the order of the parts, keeps versions, never accepts a stale save
const shuffled = (v, r) => Array.isArray(v) ? v.map((x) => shuffled(x, r)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(() => r() - 0.5).map(([k, x]) => [k, shuffled(x, r)])) : v;
function cloud(r, flaky = 0) {
  const db = new Map(), sent = [], at = (p, k) => `${p}|${k}`, net = (after) => { if (r() < flaky) throw new Error(after ? 'lost reply' : 'offline'); };
  return { db, sent, off: () => { flaky = 0; },
    async heads(p) { net(); return [...db].filter(([k]) => k.startsWith(p + '|')).map(([k, v]) => ({ key: k.slice(p.length + 1), rev: v.rev })); },
    async get(p, keys) { net(); return keys.map((k) => ({ key: k, rev: db.get(at(p, k)).rev, value: shuffled(JSON.parse(db.get(at(p, k)).v), r), ops: db.get(at(p, k)).ops })); },
    async push(p, k, value, base, op) { net(); const cur = db.get(at(p, k)); if ((cur?.rev || 0) !== base) return -1; sent.push([k, value]); db.set(at(p, k), { rev: base + 1, v: JSON.stringify(value), ops: [op, ...(cur?.ops || [])].slice(0, 50) }); net(true); return base + 1; } };
}
const get = (s, k, d) => JSON.parse(s.getItem(k) ?? 'null') ?? d;
const upd = (s, k, d, fn) => s.setItem(k, JSON.stringify(fn(get(s, k, d))));
const P = 'swv-progress-v1', S = 'swv-space-v1', L = 'swv-labs-v1';

// ---- lots of random play on three devices, with and without a bad connection
for (let seed = 1; seed <= 400; seed++) {
  const r = seedRand(seed), flaky = seed % 2 ? 0 : 0.25, api = cloud(r, flaky), dev = [new Mem(), new Mem(), new Mem()], n = (k) => Math.floor(r() * k);
  let coins = 0, spent = 0, junk = 0; const badges = new Set(), pieces = []; let race = Infinity, uid = 0;
  for (let t = 0; t < 40; t++) {
    const d = dev[n(3)], a = r();
    if (a < 0.2) { const c = 1 + n(20); coins += c; upd(d, P, { stars: 0, spent: 0, badges: [], best: {}, look: { name: 'Maya', hair: 'puffs' } }, (p) => ({ ...p, stars: p.stars + c })); }
    else if (a < 0.28) { spent += 1; upd(d, P, { stars: 0, spent: 0, badges: [], best: {}, look: { name: 'Maya', hair: 'puffs' } }, (p) => ({ ...p, spent: p.spent + 1 })); }
    else if (a < 0.4) { const b = 'b' + n(30); badges.add(b); upd(d, P, { stars: 0, spent: 0, badges: [], best: {}, look: { name: 'Maya', hair: 'puffs' } }, (p) => ({ ...p, badges: [...new Set([...p.badges, b])] })); }
    else if (a < 0.47) { const s = 20 + n(50); race = Math.min(race, s); upd(d, P, { stars: 0, spent: 0, badges: [], best: {}, look: { name: 'Maya', hair: 'puffs' } }, (p) => ({ ...p, best: { ...p.best, 'race-x': Math.min(p.best['race-x'] ?? Infinity, s) } })); }
    else if (a < 0.55) { junk++; upd(d, S, { bag: {}, parked: {} }, (p) => ({ ...p, bag: { ...p.bag, bolt: (p.bag.bolt || 0) + 1 } })); }
    else if (a < 0.7) { const c = 'c' + uid++; pieces.push(c); upd(d, L, { labs: {}, inv: {}, styles: [], next: 1 }, (l) => ({ ...l, next: l.next + 1, labs: { ...l.labs, home: { wall: 'w', floor: 'f', items: [...(l.labs.home?.items || []), { u: l.next, id: 'sofa', c, x: 0, z: 0, y: 0, r: 0 }] } } })); }
    else { try { await syncOnce(api, 'kid', d, () => {}); } catch { /* bad connection: try again later */ } }
  }
  api.off(); for (let i = 0; i < 2; i++) for (const d of dev) await syncOnce(api, 'kid', d, () => {});
  const [p0, p1, p2] = dev.map((d) => get(d, P, null)), w = `seed ${seed}${flaky ? ' (bad connection)' : ''}`;
  check(same(toCloud(P, p0), toCloud(P, p1)) && same(toCloud(P, p1), toCloud(P, p2)), `${w}: devices disagree on progress`);
  check(same(get(dev[0], L, null), get(dev[1], L, null)) && same(get(dev[1], L, null), get(dev[2], L, null)), `${w}: devices disagree on labs`);
  if (p0) {
    // two devices starting from nothing can't know whose coins are whose, so only the shared-start total is exact (checked below)
    check(p0.stars <= coins && (p0.spent || 0) <= spent, `${w}: coins from nowhere ${p0.stars}/${coins}`);
    check(badges.size === new Set(p0.badges).size && p0.badges.length === badges.size, `${w}: badges ${p0.badges.length}/${badges.size}`);
    if (race < Infinity) check(p0.best['race-x'] === race, `${w}: best race time`);
  }
  const items = get(dev[0], L, null)?.labs?.home?.items || [];
  check(pieces.every((c) => items.some((x) => x.c === c)), `${w}: furniture lost ${items.length}/${pieces.length}`);
  check(items.length === pieces.length && new Set(items.map((x) => x.u)).size === items.length, `${w}: furniture doubled ${items.length}/${pieces.length}`);
  check(!JSON.stringify([...api.sent]).includes('Maya'), `${w}: the child's typed name was uploaded`);
  check(dev.every((d) => unsaved(d).length === 0), `${w}: something still unsaved`);
}

// ---- once devices share a start, coins must be exact, even when replies get lost
for (let seed = 1; seed <= 300; seed++) {
  const r = seedRand(9000 + seed), api = cloud(r, 0), dev = [new Mem(), new Mem()]; let coins = 100, spent = 10;
  dev[0].setItem(P, JSON.stringify({ stars: 100, spent: 10, badges: [], best: {}, look: null })); for (const d of dev) await syncOnce(api, 'kid', d, () => {});
  const lossy = cloud(r, 0.3); lossy.db.clear(); for (const [k, v] of api.db) lossy.db.set(k, v);
  for (let t = 0; t < 30; t++) { const d = dev[Math.floor(r() * 2)]; if (r() < 0.5) { const c = 1 + Math.floor(r() * 9); coins += c; upd(d, P, {}, (p) => ({ ...p, stars: p.stars + c })); } else if (r() < 0.3) { spent++; upd(d, P, {}, (p) => ({ ...p, spent: p.spent + 1 })); } else try { await syncOnce(lossy, 'kid', d, () => {}); } catch { /* later */ } }
  lossy.off(); for (let i = 0; i < 2; i++) for (const d of dev) await syncOnce(lossy, 'kid', d, () => {});
  for (const d of dev) { const p = get(d, P); check(p.stars === coins && p.spent === spent, `coins ${seed}: ${p.stars}/${coins} spent ${p.spent}/${spent}`); }
}

// ---- a save that shows up late, after the device already gave up on it and tried again
{ const r = seedRand(7), api = cloud(r), a = new Mem(); a.setItem(P, '{"stars":10,"spent":0,"look":null}'); await syncOnce(api, 'k', a, () => {});
  upd(a, P, {}, (p) => ({ ...p, stars: 15 })); let late; const slow = { ...api, push: async (...x) => { late = x; throw new Error('timeout'); } }; try { await syncOnce(slow, 'k', a, () => {}); } catch { /* gave up */ }
  upd(a, P, {}, (p) => ({ ...p, stars: 17 })); const race = { ...api, push: async (...x) => { if (late) { const l = late; late = null; await api.push(...l); } return api.push(...x); } };
  await syncOnce(race, 'k', a, () => {}); check(get(a, P).stars === 17 && JSON.parse(api.db.get('k|' + P).v).stars === 17, `late save: ${get(a, P).stars}/17`); }
// ---- playing while a sync is on its way
{ const r = seedRand(5), api = cloud(r), a = new Mem(), b = new Mem(); a.setItem(P, '{"stars":10,"spent":0,"look":null}'); await syncOnce(api, 'k', a, () => {}); await syncOnce(api, 'k', b, () => {});
  upd(b, P, {}, (p) => ({ ...p, stars: p.stars + 5 })); await syncOnce(api, 'k', b, () => {});
  const slow = { ...api, get: async (...x) => { const v = await api.get(...x); upd(a, P, {}, (p) => ({ ...p, stars: p.stars + 3 })); return v; }, push: async (...x) => { const v = await api.push(...x); if (get(a, P).stars < 30) upd(a, P, {}, (p) => ({ ...p, stars: p.stars + 20 })); return v; } };
  await syncOnce(slow, 'k', a, () => {}); await syncOnce(api, 'k', a, () => {}); check(get(a, P).stars === 38, `earned during a sync: ${get(a, P).stars}/38`); }
// a mission that's finished stays finished; one that's further along wins; names and gaps
{ const r = seedRand(6), api = cloud(r), a = new Mem(), b = new Mem(), A = 'swv-act-earth';
  a.setItem(A, '{"id":"road","i":2}'); await syncOnce(api, 'k', a, () => {}); await syncOnce(api, 'k', b, () => {}); check(get(b, A)?.i === 2, 'mission carries over');
  b.setItem(A, '{"id":"road","i":5}'); a.setItem(A, '{"id":"road","i":3}'); await syncOnce(api, 'k', a, () => {}); await syncOnce(api, 'k', b, () => {}); await syncOnce(api, 'k', a, () => {}); check(get(a, A)?.i === 5 && get(b, A)?.i === 5, 'furthest step wins');
  a.removeItem(A); await syncOnce(api, 'k', a, () => {}); await syncOnce(api, 'k', b, () => {}); check(b.getItem(A) === null && a.getItem(A) === null, 'finished mission stays finished');
  a.setItem(P, JSON.stringify({ stars: 1, look: { name: 'Maya', hair: 'x' } })); await syncOnce(api, 'k', a, () => {}); await syncOnce(api, 'k', b, () => {});
  check(get(b, P).look.name === 'Explorer' && get(b, P).look.hair === 'x', 'new device gets a stand-in name'); upd(b, P, {}, (p) => ({ ...p, stars: 9, look: { ...p.look, name: 'Zed', hair: 'y' } })); await syncOnce(api, 'k', b, () => {}); await syncOnce(api, 'k', a, () => {});
  check(get(a, P).look.name === 'Maya' && get(a, P).look.hair === 'y', 'each device keeps its own name');
  a.setItem('swv-photos-v1', '{"x":"data"}'); a.setItem('swv-online-v1', '{"tok":"secret"}'); await syncOnce(api, 'k', a, () => {}); check(!JSON.stringify([...api.db]).match(/secret|data"/), 'photos and online keys stay here');
  a.removeItem(P); await syncOnce(api, 'k', a, () => {}); check(get(a, P)?.stars === 9, 'a missing save is filled back in'); }
// a full device: a download that doesn't fit changes nothing, and counts once when there's room again
{ const r = seedRand(8), api = cloud(r), a = new Mem(), b = new Mem(); a.setItem(P, '{"stars":10,"spent":0,"look":null}'); await syncOnce(api, 'k', a, () => {}); await syncOnce(api, 'k', b, () => {});
  upd(a, P, {}, (p) => ({ ...p, stars: 15 })); a.setItem('swv-coloring-v1', JSON.stringify({ p: 'y'.repeat(300) })); await syncOnce(api, 'k', a, () => {}); upd(b, P, {}, (p) => ({ ...p, stars: 13 }));
  let used = 0; for (const [k, v] of b.m) used += k.length + v.length; for (let i = 0; i < 40; i++) { b.cap = used + i * 20; try { await syncOnce(api, 'k', b, () => {}); } catch { check(get(b, P).stars === 13 || get(b, P).stars === 18, 'full device: half a download'); } }
  b.cap = Infinity; await syncOnce(api, 'k', b, () => {}); check(get(b, P).stars === 18, `full device: ${get(b, P).stars}/18`); }
check(same(mergeSave('swv-park-v1', undefined, { slots: ['a', null], bank: 5, at: 1, rode: [] }, { slots: ['a', 'b'], bank: 2, at: 9, rode: ['b'] }), { slots: ['a', 'b'], bank: 2, at: 9, rode: ['b'] }), 'park');

// ---- swapping players, closing the tab at every possible moment, and a full device
const fill = (s, who) => { s.setItem(P, `{"who":"${who}"}`); s.setItem(S, `{"who":"${who}"}`); s.setItem('swv-photos-v1', JSON.stringify({ who, pic: 'x'.repeat(500) })); s.setItem('swv-act-earth', `{"id":"${who}"}`); };
const view = (s) => { const live = {}, slots = {}; for (const [k, v] of s.m) { if (isPlayers(k)) live[k] = v; const m = k.match(/^swv-p\/([^/]+)\/(.+)$/); if (m) (slots[m[1]] ||= {})[m[2]] = v; } return { live, slots, player: readMeta(s).player || GUEST }; };
const world = () => { const s = new Mem(); fill(s, 'guest'); s.setItem('swv-gfx', 'lite'); const t = new Mem(); fill(t, 'kid1'); for (const [k, v] of t.m) writeSlot(s, 'kid1', k, v); return s; };
const clean = (s, who, other, note) => { const v = view(s); check(v.player === who && Object.values(v.live).length === 4 && Object.values(v.live).every((x) => x.includes(who)) && Object.values(v.slots[other] || {}).length === 4 && Object.values(v.slots[other]).every((x) => x.includes(other)) && !v.slots[who], `${note}: ${JSON.stringify({ p: v.player, live: Object.keys(v.live), s: Object.keys(v.slots) })}`); check(s.getItem('swv-gfx') === 'lite', `${note}: device settings moved`); };
{ const s = world(); requestSwap(s, 'kid1'); check(applySwap(s), 'swap ran'); clean(s, 'kid1', 'guest', 'swap'); check(!applySwap(s), 'swap runs once'); requestSwap(s, null); applySwap(s); clean(s, 'guest', 'kid1', 'swap back'); }
for (let die = 0; die < 40; die++) { // the browser is killed after `die` writes: nothing in the game runs again until the next visit
  const s = world(); requestSwap(s, 'kid1'); s.die = die; let killed = false;
  const real = { set: s.setItem, rem: s.removeItem }; // after the kill, every further write is ignored, like a dead tab
  s.setItem = function (k, v) { if (killed) return; if (this.die-- <= 0) { killed = true; return; } this.die++; real.set.call(this, k, v); };
  s.removeItem = function (k) { if (killed) return; if (this.die-- <= 0) { killed = true; return; } this.die++; real.rem.call(this, k); };
  applySwap(s); s.setItem = real.set; s.removeItem = real.rem; s.die = Infinity; killed = false; applySwap(s);
  const v = view(s), all = JSON.stringify(v); const lost = ['guest', 'kid1'].flatMap((w) => Object.keys(view(world()).live).filter((k) => !((v.player === w ? v.live : v.slots[w]) || {})[k]?.includes(w)).map((k) => `${w}:${k}`));
  check(lost.length === 0, `killed after ${die}: lost ${lost}`); check(!Object.values(v.live).some((x) => !x.includes(v.player)), `killed after ${die}: players mixed ${all.slice(0, 200)}`);
  if (lost.length) (globalThis.torn ||= []).push(die);
}
{ const s = world(); let used = 0; for (const [k, v] of s.m) used += k.length + v.length; for (const extra of [0, 60, 120, 200, 400]) { const f = world(); requestSwap(f, 'kid1'); f.cap = used + 40 + extra; applySwap(f); const v = view(f); clean(f, v.player, v.player === 'kid1' ? 'guest' : 'kid1', `full device +${extra}`); } }
{ const s = world(); requestSwap(s, 'kid1', true); applySwap(s); const v = view(s); check(v.player === 'kid1' && !JSON.stringify(v).includes('"guest'), 'drop erases the one who left'); writeMeta(s, { uid: 'u' }); check(readMeta(s).player === 'kid1' && slotKeys(s, 'kid1').length === 0 && same(readBase(s), {}), 'meta kept'); }
console.log(`${runs} checks, ${bad.length} failed`); bad.slice(0, 12).forEach((b) => console.log(' ✗', b)); if (globalThis.torn) console.log('one save lost when killed after writes:', torn.join(','));
process.exit(bad.length ? 1 : 0);
