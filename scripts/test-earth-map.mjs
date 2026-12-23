// Checks Earth's map after any change to it: npm run test:map
// Cities on the right coasts, roads on dry land, a harbor and an airport for every city, no buildings on top of
// each other, a 20-30 second drive across America, and open water all the way around the world and Liberty Island.
import * as E from '../src/data/earth.ts';

const R = E.TR_EARTH, D = Math.PI / 180;
const v = (a) => ({ x: a[0], y: a[1], z: a[2] });
const dist = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * R;
const ll = (la, lo) => { const g = E.geo(la, lo); return E.dirAt(g.polar, g.az); };
const len = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(p, pts[i]), 0);
let bad = 0, n = 0;
const ok = (yes, what) => { n++; if (!yes) { bad++; console.log('  ✗', what); } };
const city = (id) => E.cityById(id), mid = (c) => E.dirAt(c.polar, c.az);

// west is west: New York is to the right (east) of Los Angeles when you face north, on the same continent
{ const la = city('la'), ny = city('nyc'), q = E.cityLocal(la, v(ll(26, -30))); ok(q && q.x > 0, 'east of Los Angeles is on the right'); ok(E.continentAt(v(mid(la))).id === 'na' && E.continentAt(v(mid(ny))).id === 'na', 'LA and New York are both in North America');
  // …each on its own coast: open sea close by to LA's west and New York's south
  ok(E.harborOf(la).coast < la.r + 30, 'LA is on the coast'); ok(E.harborOf(ny).coast < ny.r + 30, 'New York is on the coast'); }

// the drive across America
{ const L = len(E.ROUTE66); console.log(`Highway: ${L.toFixed(0)} steps long: electric car ${(L / 11).toFixed(0)}s, free e-bike ${(L / 9).toFixed(0)}s, go-kart ${(L / 12).toFixed(0)}s`); ok(L / 11 >= 20 && L / 9 <= 34, 'the drive takes about 20-30 seconds'); }

// roads: on dry land, and never through a building
for (const r of E.roads()) {
  let wet = 0; for (const p of r.pts) if (E.landSdf(v(p)) < 0.6) wet++; ok(!wet, `road ${r.id} is dry (${wet}/${r.pts.length} wet)`);
}
const blocks = E.cityBlocks();
for (const b of blocks) ok(E.roadDist(v(b.n)) > E.ROAD_HALF + 0.5, `a building stands in the road (${E.roadDist(v(b.n)).toFixed(1)}) near ${E.cityAt(v(b.n), 9)?.id}`);
for (const b of blocks) ok(E.landSdf(v(b.n)) > 2, `a building near ${E.cityAt(v(b.n), 9)?.id} is on dry land`);
// buildings: room to walk between them (two kids side by side)
const all = [...E.CITIES, ...E.PLACES];
for (const c of all) c.lots.forEach((a, i) => c.lots.slice(i + 1).forEach((b) => { const gx = Math.abs(a.x - b.x) - (a.w + b.w) / 2, gz = Math.abs(a.z - b.z) - (a.d + b.d) / 2; ok(Math.max(gx, gz) >= 1.4, `${c.id}: ${a.name || a.k} and ${b.name || b.k} are too close (${Math.max(gx, gz).toFixed(1)})`); }));

// every city: an airport, a harbor, dry ground
for (const c of E.CITIES) {
  const a = E.airports().find((x) => x.port === c.id); ok(a, `${c.name} has an airport`);
  if (a) for (const x of [-a.half - 1, 0, a.half + 1]) for (const z of [-2, 0, a.small ? 3 : 8]) ok(E.landSdf(v(a.at(x, z))) > 1, `${c.name}'s airport is on dry land (${x},${z}: ${E.landSdf(v(a.at(x, z))).toFixed(1)})`);
  if (a) ok(dist(a.n, mid(c)) - c.r > a.half - 2, `${c.name}'s airport is outside the city`);
  const h = E.harborOf(c); ok(h.coast < c.r + 34, `${c.name}'s harbor is a short walk (${(h.coast - c.r).toFixed(0)})`); ok(E.landSdf(v(h.dock)) < -1.5, `${c.name}'s dock is in the water (${E.landSdf(v(h.dock)).toFixed(1)})`); ok(E.landSdf(v(h.sea)) < -4, `${c.name}'s harbor opens to the sea`);
  for (let k = 0; k < 360; k += 10) for (const f of [0.5, 1]) { const p = E.cityDir(c, Math.cos(k * D) * c.r * f, Math.sin(k * D) * c.r * f); ok(E.landSdf(v(p)) > 1, `${c.name} is all on land (${k}°, ${E.landSdf(v(p)).toFixed(1)})`); }
}
// airports, homes and outdoor sights keep their distance from each other and from cities
const spots = [...E.airports().map((a) => [a.id, a.n, a.half + 2]), ...Object.entries(E.HOME_AT).map(([k, [p, a]]) => [k, E.dirAt(p, a), 4]), ...Object.entries(E.SITE_AT).map(([k, [p, a]]) => [k, E.dirAt(p, a), 4]), ...E.PLACES.map((p) => [`place ${p.id}`, mid(p), 4]), ...E.CITIES.map((c) => [`city ${c.id}`, mid(c), c.r])];
const SAME = new Set(['hawaii', 'galapagos', 'iceland', 'madagascar']);
spots.forEach(([a, p, r], i) => spots.slice(i + 1).forEach(([b, q, s]) => { if (SAME.has(a) && a === b) return; ok(dist(p, q) > r + s + 2, `${a} and ${b} are too close (${dist(p, q).toFixed(0)} < ${r + s + 2})`); }));
for (const [k, [p, a]] of Object.entries(E.HOME_AT)) { const d = v(E.dirAt(p, a)); ok(E.landSdf(d) > 6, `home ${k} is on dry land (${E.landSdf(d).toFixed(1)})`); ok(E.roadDist(d) > 6, `home ${k} is off the road`); }
for (const [k, [p, a]] of Object.entries(E.SITE_AT)) { const d = v(E.dirAt(p, a)), s = E.landSdf(d); if (['reef', 'patch', 'arctic', 'trench'].includes(k)) ok(s < -5, `${k} is out at sea (${s.toFixed(1)})`); else { ok(s > 3, `${k} is on dry land (${s.toFixed(1)})`); ok(E.roadDist(d) > 3.4, `${k} is off the road (${E.roadDist(d).toFixed(1)})`); } }
for (const [k, [p, a]] of Object.entries(E.GROUND_AT)) { const c = E.dirAt(p, a); let dry = 0; for (let q = 0; q < 24; q++) { const g = { polar: p, az: a }, x = Math.cos(q) * E.GROUND_R, z = Math.sin(q) * E.GROUND_R; if (E.landSdf(v(E.cityDir(g, x, z))) > -1) dry++; } ok(!dry && E.landSdf(v(c)) < -5, `fishing ground ${k} is all water (${dry} dry)`); }

// boats: every harbor reaches every other harbor, and you can sail around the Statue of Liberty and around the world
for (const a of E.PORTS) for (const b of E.PORTS) if (a.id < b.id) { const p = E.seaPath(v(E.harborOf(a).sea), v(E.harborOf(b).sea)); ok(p, `you can sail from ${a.name} to ${b.name}`); }
for (const id of ['liberty', 'ellis']) { const p = E.PLACES.find((x) => x.id === id); let worst = -99; for (let k = 0; k < 360; k += 5) { const q = E.cityDir(p, Math.cos(k * D) * 11.5, Math.sin(k * D) * 11.5); worst = Math.max(worst, E.landSdf(v(q))); } ok(worst < -3, `open water all around ${p.name} (${worst.toFixed(1)})`); }
{ // no land bridges: continents that are apart stay apart (you can't walk from one to another)
  const N = 180, land = (i, j) => E.landSdf(v(E.dirAt(i, j * 2))) > -0.6, seen = new Map();
  const flood = (i, j, tag) => { const st = [[i, j]]; while (st.length) { const [a, b] = st.pop(), k = a * 1000 + b; if (a < 1 || a > 179 || seen.has(k) || !land(a, b)) continue; seen.set(k, tag); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) st.push([a + x, (b + y + N) % N]); } };
  const at = (c) => [Math.round(c.polar), Math.round(c.az / 2) % N], group = {};
  for (const c of E.CITIES) { const [i, j] = at(c); if (!seen.has(i * 1000 + j)) flood(i, j, c.id); group[c.id] = seen.get(i * 1000 + j); }
  console.log('Joined by land:', JSON.stringify(group)); ok(group.la === group.nyc && group.london === group.tokyo, 'LA-New York and London-Tokyo are joined by land');
  ok(new Set(['la', 'london', 'rio', 'cairo', 'sydney', 'antarctica'].map((k) => group[k])).size === 6, 'the other continents need a boat or a plane'); ok(!seen.has(1000 * 5), 'Violet Island is an island');
}
{ // around the world by sea, heading east: harbor to harbor back to the start
  const legs = ['la', 'sydney', 'cairo', 'rio', 'la'].map((c) => E.harborOf(city(c)).sea); let L = 0; for (let i = 0; i < 4; i++) { const p = E.seaPath(v(legs[i]), v(legs[i + 1])); if (p) L += len(p); } console.log(`Around the world by sea: ${L.toFixed(0)} steps, about ${(L / 12.5).toFixed(0)}s in the speedboat`); }
console.log(`${n} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
