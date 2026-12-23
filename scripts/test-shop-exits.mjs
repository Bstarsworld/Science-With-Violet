// Walks out of every shop in the game with the stick pushed every way, and makes sure nobody gets pulled back in.
// Run it after changing city maps, doors or walking: npm run test:shops   (it uses the game's real map and door rules;
// the walking and bumping below follow three/Town.tsx)
import { CITIES, TR_EARTH, cityDoors, cityBlocks } from '../src/data/earth.ts';
import { facingShop, stillHeldDown, CLEAR_OF_SHOP } from '../src/utils/shopDoor.ts';

let TR = TR_EARTH; const DT = 1 / 60, D = Math.PI / 180;
const v = (a) => ({ x: a[0], y: a[1], z: a[2] });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const nrm = (a) => { const l = Math.hypot(a.x, a.y, a.z); return { x: a.x / l, y: a.y / l, z: a.z / l }; };
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const flat = (f, n) => nrm(add(f, n, -dot(f, n)));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) * TR;
const spin = (f, n, t) => add(add({ x: 0, y: 0, z: 0 }, f, Math.cos(t)), cross(n, f), Math.sin(t));

// Earth's cities
const city = {
  blocks: cityBlocks().map((b) => ({ n: v(b.n), r: b.r + 0.4 })),
  doors: cityDoors().filter((d) => ['gas', 'diner', 'cinema'].includes(d.lot.k)).map((d) => ({ name: `${d.city.name}: ${d.lot.name}`, door: v(d.door), c: v(d.center), out: v(d.out), ahead: v(d.ahead), reach: 0.9 })),
};
// the five shops around the landing pad in every town (the same number of steps away on big Earth as on a small world of radius 26)
const town19 = (19 * 26) / TR, town15 = (15 * 26) / TR;
const pt = (p, a) => v([Math.sin(p * D) * Math.cos(a * D), Math.cos(p * D), Math.sin(p * D) * Math.sin(a * D)]);
const top = { x: 0, y: 1, z: 0 };
const shops = [['Recycling Center', 60], ['Rocket Mechanic', 120], ['Trading Post', 180], ['Real Estate', 240], ['Vehicle Dealership', 300]].map(([name, az]) => {
  const c = pt(town19, az), at = (o) => nrm(add({ x: c.x * TR, y: c.y * TR, z: c.z * TR }, flat(top, c), 2.45 + o));
  return { name: `Town: ${name}`, door: at(0), c, out: at(2.6), ahead: top, reach: 1 };
});
const town = { blocks: [...shops.map((s) => ({ n: s.c, r: 2.3 })), { n: pt(town15, 90), r: 2.3 }], doors: shops };

const step = (W, m, y, x, speed = 5) => {
  if (m.held) { if (stillHeldDown(y)) { y = 0; x = 0; } else m.held = false; }
  if (x) m.f = spin(m.f, m.n, -x * 2.5 * DT);
  if (y) { m.n = nrm(add(m.n, m.f, (y * speed * DT) / TR)); m.f = flat(m.f, m.n); }
  if (m.came && dist(m.came, m.n) > CLEAR_OF_SHOP) m.came = null;
  if (y > 0.1 && !m.came) { const h = W.doors.find((d) => dist(d.door, m.n) < d.reach && facingShop(m.n, m.f, d.c)); if (h) return h; }
  for (const b of W.blocks) { const d = dist(b.n, m.n); if (d < b.r) m.n = nrm(add(m.n, nrm(add(m.n, b.n, -1)), (b.r - d) / TR)); }
  return null;
};
const walk = (W, m, y, x, secs, speed) => { for (let t = 0; t < secs; t += DT) { const h = step(W, m, y, x, speed); if (h) return h; } return null; };
const leave = (d) => ({ n: d.out, f: flat(add(d.ahead, d.out, -1), d.out), held: true, came: d.out });

let runs = 0; const bad = [];
const check = (ok, msg) => { runs++; if (!ok) bad.push(msg); };

for (const c of CITIES) for (const k of ['gas', 'diner', 'cinema']) check(c.lots.filter((l) => l.k === k).length <= 1, `${c.name} has two of ${k}: the way out is found by city and kind`);
for (const W of [city, town]) for (const d of W.doors) {
  check(!W.blocks.some((b) => dist(b.n, d.out) < b.r), `${d.name}: comes out inside a building`);
  check(!W.doors.some((q) => dist(q.door, d.out) < q.reach && facingShop(d.out, leave(d).f, q.c)), `${d.name}: comes out facing into a door`);
  // the stick held down on the way out (not at all, a moment, or for ages), at walking and vehicle speeds, then pushed every way
  for (const hold of [0, 0.6, 5]) for (const speed of [5, 9, 14]) for (let a = 0; a < 360; a += 15) {
    const m = leave(d), y = Math.cos(a * D), x = Math.sin(a * D);
    walk(W, m, -1, 0, hold, speed); check(dist(m.n, d.out) < 0.01, `${d.name}: a stick held down backs into the shop`);
    const h = walk(W, m, y, x, 0.8, speed); check(h !== d, `${d.name}: stick at ${a}°, speed ${speed}, held ${hold}s: pulled back in`);
  }
  // straight up for 2 seconds: gets clear away (walking on across the square into the shop on the far side is fine)
  { const m = leave(d), h = walk(W, m, 1, 0, 2); check(h !== d && dist(m.n, d.door) > 5, `${d.name}: pushing up ${h ? `went into ${h.name}` : `only got ${dist(m.n, d.door).toFixed(1)} away`}`); }
  // the old trap: backed right up against the door, facing away
  { const m = leave(d); m.held = false; m.f = flat(add(d.out, d.c, -1), d.out); walk(W, m, -1, 0, 2); for (const x of [0, 0.7, -0.7]) { const q = { ...m }, h = walk(W, q, x ? 0.7 : 1, x, 0.6); check(!h, `${d.name}: backed against the door, pushing forward went into ${h?.name}`); } }
  // and the door still works: walk at it from the street
  for (const side of [-0.5, 0, 0.5]) { const s = nrm(add(d.out, cross(d.out, flat(add(d.c, d.out, -1), d.out)), side / TR)), m = { n: s, f: flat(add(d.door, s, -1), s) }; check(walk(W, m, 1, 0, 3) === d, `${d.name}: walking up to the door doesn't go in`); }
}
// wedged: against every side of every building, some direction always walks you out into the open
for (const W of [city, town]) for (const b of W.blocks) for (let a = 0; a < 360; a += 15) {
  const s = flat({ x: 0.3, y: 0.5, z: 0.8 }, b.n), n = nrm(add(b.n, spin(s, b.n, a * D), b.r / TR));
  let free = 0; for (let h = 0; h < 360; h += 30) { const m = { n, f: spin(flat(s, n), n, h * D) }; if (!walk(W, m, 1, 0, 1.2) && dist(m.n, n) > 3) free++; }
  check(free >= 2, `stuck beside a building at ${JSON.stringify(b.n)} (${a}°): only ${free} ways out`);
}
for (const x of bad.slice(0, 40)) console.log('✗', x);
console.log(`${city.doors.length + town.doors.length} shops, ${runs} checks, ${bad.length} failed`);
process.exit(bad.length ? 1 : 0);
