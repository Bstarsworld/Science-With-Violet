// The real-looking ground and sky of each world you land on (data in data/surfaces.ts), in the game's cartoon style:
// craters on the Moon and Mercury, rust and Olympus Mons on Mars, sulfur and lava lakes on Io, red cracks on Europa,
// methane lakes under orange haze on Titan, Pluto's icy heart, cloud cities over Jupiter and Saturn, and so on.
// The ground's height is shared with the town (terrainHeight) so you walk on it, not through it.
import { ArenaBuilding, ParkLand, Lander } from './Attractions';
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Season } from '../data/holidays';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Stars } from '@react-three/drei';
import { Label } from './Label';
import { planetTexture, ringTexture, glowTexture } from './planetLook';
import { bodyById, type Body } from '../data/universe';
import { SURF, type SurfaceSpec, type Mark, type SkyThing } from '../data/surfaces';
import { earthWild, landSdf, biomeAt, WATER_H } from '../data/earth';
import { TR, setPlanet } from './planet';

const D2R = Math.PI / 180;
const UP = new THREE.Vector3(0, 1, 0);
const pt = (polar: number, az: number) => new THREE.Vector3(Math.sin(polar * D2R) * Math.cos(az * D2R), Math.cos(polar * D2R), Math.sin(polar * D2R) * Math.sin(az * D2R));
export const markDir = (m: Mark) => pt(m.polar, m.az);
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed: number) { let s = (seed % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const randDir = (r: () => number) => { const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z); return new THREE.Vector3(s * Math.cos(a), z, s * Math.sin(a)); };
const angle = (a: THREE.Vector3, b: THREE.Vector3) => Math.acos(Math.max(-1, Math.min(1, a.dot(b))));

/** smooth 3D "noise" from a few sine waves: about −1..1 */
function makeNoise(seed: number) {
  const r = rng(seed);
  const w = Array.from({ length: 7 }, (_, i) => { const d = randDir(r); return { x: d.x, y: d.y, z: d.z, f: 1.6 * Math.pow(1.85, i) * (0.8 + r() * 0.4), p: r() * 6.28, a: Math.pow(0.6, i) }; });
  const tot = w.reduce((s, q) => s + q.a, 0) * 0.55;
  return (n: THREE.Vector3, k = 1, off = 0) => { let s = 0; for (const q of w) s += q.a * Math.sin((q.x * n.x + q.y * n.y + q.z * n.z) * q.f * k + q.p + off); return s / tot; };
}

// ---------------------------------------------------------------- the shape of the ground (shared with the town)
type Crater = { c: THREE.Vector3; r: number; d: number; t1: THREE.Vector3; t2: THREE.Vector3; rays: boolean; rim?: number };
type World = { id: string; s: SurfaceSpec; N: ReturnType<typeof makeNoise>; craters: Crater[]; deco: Crater[]; flats: { c: THREE.Vector3; r: number }[]; solids: { n: THREE.Vector3; r: number }[]; cells: THREE.Vector3[]; streaks: { c: THREE.Vector3; t: THREE.Vector3; b: THREE.Vector3; len: number; w: number }[]; duneDir: THREE.Vector3; bandDir: THREE.Vector3 };
const worlds = new Map<string, World>();
let cur: World | null = null;
const KEEP = [ // the town: shops (polar 19) and homes (polar 40) stay on flat ground
  ...[0, 60, 120, 180, 240, 300].map((az) => pt(19, az)),
  ...[0, 1, 2, 3, 4].flatMap((k) => [0, 11.5, -15, -29, -43].map((o) => pt(40, 30 + k * 72 + o))),
];
function buildWorld(id: string): World {
  const s = SURF[id] || SURF.moon; const r = rng(hash(id) + 99); const N = makeNoise(hash(id));
  const solids = s.marks.filter((m) => m.solid).map((m) => ({ n: markDir(m), r: m.solid! }));
  const flats = s.marks.filter((m) => ['lake', 'saltspot', 'lavalake', 'pebbles', 'apollo', 'philae', 'huygens', 'rover', 'arena', 'park', 'lander'].includes(m.kind)).map((m) => ({ c: markDir(m), r: (m.kind === 'lake' ? 7 : m.kind === 'arena' || m.kind === 'park' ? 10 : 4.5) * m.size }));
  const busy = [...s.marks.map((m) => ({ n: markDir(m), r: (m.kind === 'rim' ? 9 * m.size : m.solid || 3) + 3 }))];
  const tangent = (c: THREE.Vector3) => { const t1 = new THREE.Vector3().crossVectors(c, Math.abs(c.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).normalize(); return [t1, new THREE.Vector3().crossVectors(c, t1).normalize()]; };
  const craters: Crater[] = s.marks.filter((m) => m.kind === 'rim').map((m) => { const c = markDir(m); const [t1, t2] = tangent(c); return { c, r: (7 * m.size) / TR, d: 2 * m.size, t1, t2, rays: false, rim: 1.1 }; }); // big named craters you can walk into
  const nRim = craters.length;
  for (let tries = 0; craters.length < (s.craters || 0) + nRim && tries < 2000; tries++) {
    const big = craters.length - nRim < 3, rad = big ? 4.5 + r() * 3 : 1.4 + r() * 3.2, c = randDir(r);
    const polar = Math.acos(c.y) / D2R;
    if (polar < 52 + (rad / TR) / D2R) continue;
    if (busy.some((b) => angle(b.n, c) * TR < rad + b.r)) continue;
    const [t1, t2] = tangent(c); craters.push({ c, r: rad / TR, d: rad * (big ? 0.16 : 0.2), t1, t2, rays: big && s.pattern === 'regolith' && craters.length - nRim < 2 });
  }
  const deco: Crater[] = [];
  for (let tries = 0; s.craters && deco.length < 110 && tries < 3000; tries++) {
    const rad = 0.5 + r() * r() * 2.4, c = randDir(r);
    if (Math.acos(c.y) / D2R < 6 || KEEP.some((k) => angle(k, c) * TR < rad + 3)) continue;
    const [t1, t2] = tangent(c); deco.push({ c, r: rad / TR, d: 0, t1, t2, rays: false });
  }
  const cells = s.pattern === 'cantaloupe' || s.pattern === 'polygons' ? Array.from({ length: s.pattern === 'cantaloupe' ? 260 : 150 }, () => randDir(r)) : [];
  const streaks = s.pattern === 'cantaloupe' ? Array.from({ length: 22 }, () => { const c = randDir(r); const [t1, t2] = tangent(c); return { c, t: t1, b: t2, len: 2 + r() * 5, w: 0.5 + r() * 0.6 }; }) : [];
  return { id, s, N, craters, deco, flats, solids, cells, streaks, duneDir: new THREE.Vector3(0.3, 0.1, 1).normalize(), bandDir: new THREE.Vector3(1, 0.25, 0.35).normalize() };
}
/** pick the world the town is on (call before drawing anything on it) */
export function setTerrainWorld(id: string) { setPlanet(id); let w = worlds.get(id); if (!w) { w = buildWorld(id); worlds.set(id, w); } cur = w; return w; }
/** solid landmarks you bump into (unit direction + radius in world units) */
export const terrainSolids = () => cur?.solids || [];
/** named landmarks with a fact */
export const terrainMarks = () => (cur ? cur.s.marks.filter((m) => m.name && m.fact) : []);
const flatCloud = (p: string) => p === 'clouds' || p === 'deck';
/** how much the ground can be bumpy here (0 in the town, 1 out in the wild) */
function wildness(w: World, n: THREE.Vector3) {
  const polar = (Math.acos(Math.max(-1, Math.min(1, n.y))) / D2R) * (TR / 26); // (town degrees)
  let m = smooth(27, 35, polar) * (1 - 0.75 * smooth(33, 37, polar) * (1 - smooth(46, 50, polar)));
  for (const f of w.flats) m *= smooth(f.r, f.r + 2.5, angle(f.c, n) * TR);
  if (w.id === 'earth' && m > 0) m *= earthWild(n); // Earth's roads and cities sit on flat, dry ground
  return m;
}
const tv = new THREE.Vector3();
export function terrainHeight(nIn: { x: number; y: number; z: number }): number {
  const w = cur; if (!w || flatCloud(w.s.pattern)) return 0;
  const n = tv.set(nIn.x, nIn.y, nIn.z).normalize();
  if (w.id === 'earth') { // Earth: continents stand out of the oceans, with sandy beaches between
    const s = landSdf(n);
    if (s < -0.3) return -0.42 - 0.8 * smooth(0, 4, -s - 0.3); // the sea floor gets deeper away from the coast
    const base = -0.42 * (1 - smooth(-0.3, 1.4, s));
    return s > 1.4 ? Math.max(WATER_H + 0.08, base + wildness(w, n) * w.s.rough * 1.6 * w.N(n, 5) * smooth(1.4, 5, s)) : base;
  }
  const m = wildness(w, n);
  let h = m * w.s.rough * w.N(n, 2.2);
  if (w.s.pattern === 'dunes') h += m * 0.4 * Math.max(0, Math.sin(n.dot(w.duneDir) * 70 + w.N(n, 3) * 2));
  if (w.s.pattern === 'grass' && m > 0.01 && w.N(n, 1, 7) < -0.38) h -= 0.3 * m; // the sea sits lower
  for (const c of w.craters) {
    const x = angle(c.c, n) / c.r; if (x > 1.5) continue;
    h += x < 1 ? -c.d * (1 - x * x) : 0; h += c.d * (c.rim ?? 0.5) * Math.exp(-(((x - 1) / 0.2) ** 2));
  }
  return h;
}

// ---------------------------------------------------------------- the colors of the ground
const C = (h: string) => new THREE.Color(h);
function paint(w: World, n: THREE.Vector3, out: THREE.Color) {
  const s = w.s, N = w.N, [c0, c1, c2] = s.ground.map(C), acc = C(s.accent || s.ground[1]), acc2 = C(s.accent2 || s.ground[2]);
  const m = w.id === 'earth' ? 0 : wildness(w, n), polar = Math.acos(Math.max(-1, Math.min(1, n.y))) / D2R; // (Earth's colors come from its map below)
  const z = w.id === 'earth' ? 3.4 : 1, a = N(n, 2.5 * z), b = N(n, 6 * z, 3), big = N(n, 0.9, 11);
  out.copy(c0).lerp(c1, smooth(0.05, 0.8, a) * 0.7).lerp(c2, smooth(0.1, 0.8, -a) * 0.5);
  switch (s.pattern) {
    case 'regolith':
      if (w.id === 'moon' && big > 0.45) out.lerp(acc, 0.7 * smooth(0.45, 0.8, big)); // the dark "seas" (maria)
      if (w.id === 'ceres' && b > 0.7) out.lerp(C('#8a8680'), 0.4);
      break;
    case 'rust':
      if (big > 0.55) out.lerp(acc, 0.45 * smooth(0.55, 0.9, big)); // dark basalt sand
      if (b > 0.55) out.lerp(c2, 0.4);
      break;
    case 'sulfur': {
      out.copy(c0).lerp(c2, smooth(0.2, 1, -a) * 0.4); // mostly sulfur yellow
      if (big > 0.5) out.lerp(c1, smooth(0.5, 1, big) * 0.85); // orange sulfur
      if (big < -0.85) out.lerp(C('#fffbe8'), 0.7); // white sulfur-dioxide frost
      if (N(n, 1.6, 5) > 0.85) out.lerp(acc2, 0.55); // red sulfur around volcanoes
      if (N(n, 4, 9) > 1.05) out.copy(acc).lerp(C('#5a2a12'), 0.3); // dark lava patches (paterae)
      break;
    }
    case 'cracks': {
      if (big > 0.35) out.lerp(C('#c89a74'), 0.35 * smooth(0.35, 0.7, big)); // reddish mottled ice
      for (let i = 0; i < 14; i++) {
        const g = pt(30 + i * 41 % 140, i * 67); const v = Math.abs(n.dot(g) + 0.04 * N(n, 4, i));
        const wdt = i < 4 ? 0.016 : 0.009;
        if (v < wdt) { out.copy(acc).lerp(c2, v / wdt * 0.4); break; }
        if (v < wdt * 2.2) out.lerp(c2, 0.5); // the bright ridges beside each crack
      }
      break;
    }
    case 'grooves': {
      const light = w.id === 'ganymede' ? big > -0.05 : b > 0.2;
      if (w.id === 'ganymede' && !light) out.copy(c1).lerp(c0, smooth(-0.5, 0.2, a) * 0.5);
      if (light) {
        const dir = w.id === 'ganymede' ? (N(n, 1.2, 3) > 0 ? w.bandDir : w.duneDir) : w.duneDir;
        const g = Math.abs(Math.sin(n.dot(dir) * (w.id === 'phobos' ? 55 : 80)));
        if (w.id === 'ganymede') out.copy(c2).lerp(c0, 0.25); if (g < 0.16) out.lerp(acc, w.id === 'phobos' ? 0.6 : 0.45);
      }
      break;
    }
    case 'comet':
      if (big > 0.3) out.lerp(c2, 0.45); // smooth dusty plains
      if (b > 0.65) out.lerp(c1, 0.6);
      break;
    case 'dunes': {
      if (big > 0.2) out.copy(c2).lerp(c0, 0.3); // lighter highlands
      else if (Math.sin(n.dot(w.duneDir) * 70 + N(n, 3) * 2) > 0.3) out.copy(acc).lerp(c1, 0.4); // long dark dunes
      break;
    }
    case 'tiger': {
      const sp = pt(64, 185); const near = n.dot(sp);
      if (near > 0.55) { // the south-pole "tiger stripes"
        const t = new THREE.Vector3().crossVectors(sp, UP).normalize();
        for (let k = -2; k <= 1; k++) { const v = Math.abs(n.dot(t) - k * 0.09 - 0.04 + 0.015 * N(n, 5)); if (v < 0.012) { out.copy(acc); break; } if (v < 0.03) out.lerp(C('#a8d4ff'), 0.5); }
      } else out.lerp(c2, 0.4);
      break;
    }
    case 'cantaloupe': {
      let f1 = 9, f2 = 9; for (const c of w.cells) { const d = 1 - n.dot(c); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
      const edge = Math.sqrt(f2) - Math.sqrt(f1);
      out.lerp(c1, smooth(0.0, 0.06, Math.sqrt(f1)) * 0.25); // dimples
      if (edge < 0.012) out.lerp(c2, 0.55); // ridges between dimples
      if (polar > 115) out.lerp(C('#f2c4c8'), 0.5); // the pinkish south cap
      for (const st of w.streaks) { // dark streaks blown downwind from geysers
        if (n.dot(st.c) < 0.9) continue;
        const along = n.dot(st.t) * TR, side = Math.abs(n.dot(st.b)) * TR;
        if (along > 0 && along < st.len && side < st.w * (1 - along / st.len)) { out.lerp(acc, 0.55); break; }
      }
      break;
    }
    case 'polygons': {
      const tholin = polar > 82 && N(n, 1.1, 4) > -0.2;
      if (tholin) { out.copy(acc2).lerp(C('#a85a34'), smooth(-0.3, 0.6, a) * 0.6); break; } // reddish-brown tholins
      let f1 = 9, f2 = 9; for (const c of w.cells) { const d = 1 - n.dot(c); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
      const edge = Math.sqrt(f2) - Math.sqrt(f1);
      out.copy(c0).lerp(c2, 0.4 + 0.3 * a);
      if (edge < 0.016) out.lerp(acc, 0.75 * (1 - edge / 0.016)); // the troughs around the churning nitrogen cells
      break;
    }
    case 'grass': {
      if (w.id === 'earth') { // Earth's real places: beaches, the sea floor, deserts, rainforest, red outback, ice
        const sd = landSdf(n);
        if (sd < 0.75) { out.copy(C('#ecd9a0')).lerp(C('#3f8fb0'), smooth(-0.3, -3.5, sd)).lerp(C('#1d4f8a'), smooth(-3, -8, sd)); break; }
        const bio = biomeAt(n);
        if (bio === 'beach') { out.copy(C('#f0dc9a')).lerp(c0, smooth(0.9, 1.2, sd) * 0.6); break; }
        if (bio === 'ice') { out.copy(C('#f4faff')).lerp(C('#cfe6ff'), smooth(0.2, 0.9, a) * 0.6); break; }
        if (bio === 'desert') { out.copy(C('#ecd08a')).lerp(C('#d9b066'), smooth(0, 0.9, b) * 0.6); break; }
        if (bio === 'outback') { out.copy(C('#c8643a')).lerp(C('#e08a4a'), smooth(0, 0.9, b) * 0.5); break; }
        if (bio === 'plains') { out.copy(C('#d9cf6a')).lerp(C('#a8cf5a'), smooth(-0.2, 0.7, a) * 0.8); break; }
        if (bio === 'canyon') { out.copy(C('#d98a52')).lerp(C('#c25a38'), smooth(0, 0.8, b) * 0.6).lerp(C('#e8b880'), smooth(0.2, 0.9, a) * 0.4); break; }
        if (bio === 'jungle') { out.copy(C('#2a8a4a')).lerp(C('#1f6e3a'), smooth(0, 0.9, a) * 0.6); break; }
        if (b > 0.6) out.lerp(C('#ffe680'), 0.25);
        break;
      }
      if (m > 0.01 && N(n, 1, 7) < -0.38) { out.copy(C(s.accent || '#2f8de0')).lerp(C('#1f5fd6'), smooth(-0.4, -0.8, N(n, 1, 7))); break; }
      if (m > 0.01 && N(n, 1, 7) < -0.3) { out.copy(C('#e8d08a')); break; } // beach sand
      if (b > 0.6) out.lerp(C('#ffe680'), 0.25);
      break;
    }
    case 'clouds': {
      const band = Math.sin(n.dot(w.bandDir) * (w.id === 'uranus' ? 5 : 16) + N(n, 2.2) * (w.id === 'venus' ? 3.5 : 1.6));
      out.copy(c0).lerp(c1, smooth(0.1, 0.9, band) * (w.id === 'uranus' ? 0.35 : 0.75));
      if (band < -0.55) out.lerp(c2, 0.6); // bright zones
      if (w.id === 'jupiter' && Math.abs(band - 0.2) < 0.05) out.lerp(C('#8a4a2a'), 0.5);
      if (b > 0.6) out.lerp(c2, 0.3);
      break;
    }
    case 'deck':
      out.copy(c0).lerp(c1, (Math.abs(Math.sin(n.x * 30)) < 0.08 || Math.abs(Math.sin(n.z * 30)) < 0.08) ? 0.7 : 0);
      break;
  }
  // craters: darker floors, bright rims, and bright rays around the freshest big ones
  for (const list of [w.craters, w.deco]) for (const c of list) {
    const x = angle(c.c, n) / c.r;
    if (c.rays && x > 1.1 && x < 6) { const f = Math.atan2(n.dot(c.t1), n.dot(c.t2)); const ray = Math.pow(Math.max(0, Math.sin(f * 7 + Math.sin(f * 3) * 1.5)), 10) * (1 - (x - 1.1) / 4.9); out.lerp(c2, ray * 0.55); }
    if (x < 0.85) out.lerp(c1, 0.55 * (1 - x * 0.5)); else if (x < 1.2) out.lerp(c2, 0.65);
  }
}

// ---------------------------------------------------------------- the ground mesh, rocks and landmarks
const At: React.FC<{ n: THREE.Vector3; lift?: number; spin?: number; children: React.ReactNode }> = ({ n, lift = 0, spin = 0, children }) => {
  const t = useMemo(() => {
    const u = n.clone().normalize(); const q = new THREE.Quaternion().setFromUnitVectors(UP, u).multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
    return { p: u.multiplyScalar(TR + terrainHeight(u) + lift), q };
  }, [n, lift, spin]);
  return <group position={t.p} quaternion={t.q}>{children}</group>;
};
function lumpy(detail = 1, seed = 3, squash = 0.8) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3(), r = rng(seed), seen = new Map<string, number>();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; if (!seen.has(k)) seen.set(k, 0.72 + r() * 0.5); v.multiplyScalar(seen.get(k)!); p.setXYZ(i, v.x, v.y * squash, v.z); }
  g.computeVertexNormals(); return g;
}

const ROCKY = ['regolith', 'rust', 'comet', 'sulfur'];
/** the season paints the dry land (the sea stays blue): white snow in winter, fresh green in spring, deep green in summer, gold and orange in fall */
const SNOW = new THREE.Color('#f4f8ff'), SPRING = new THREE.Color('#a6ec72'), SUMMER = new THREE.Color('#36b848'), GOLD = new THREE.Color('#e8b03c'), RUST = new THREE.Color('#d0662a'), tint = new THREE.Color();
const FLIP: Record<Season, Season> = { winter: 'summer', summer: 'winter', spring: 'fall', fall: 'spring' };
/** the season at a spot on Earth: south of the equator it's the opposite one, and near the equator (and in the deserts) it stays warm all year */
export function seasonHere(season: Season | undefined, n: { x: number; y: number; z: number }): Season | undefined {
  if (!season) return undefined;
  const lat = 90 - Math.acos(Math.max(-1, Math.min(1, n.y))) / D2R; if (Math.abs(lat) < 24.5) return undefined;
  const bio = biomeAt(n); if (bio === 'desert' || bio === 'outback' || bio === 'canyon' || bio === 'jungle' || bio === 'ice' || (bio === 'beach' && lat < 60)) return undefined;
  return lat < 0 ? FLIP[season] : season;
}
function seasonOn(season0: Season, n: THREE.Vector3, c: THREE.Color) {
  const season = seasonHere(season0, n); if (!season) return;
  const patch = 0.5 + 0.5 * Math.sin(n.x * 9.1 + Math.cos(n.z * 7.3) * 2) * Math.cos(n.y * 8.7 - n.z * 5.2);
  if (season === 'winter') c.lerp(SNOW, 0.72 + 0.25 * patch);
  else if (season === 'spring') c.lerp(SPRING, 0.25);
  else if (season === 'summer') c.lerp(SUMMER, 0.22);
  else c.lerp(tint.copy(GOLD).lerp(RUST, patch), 0.4 + 0.2 * patch);
}
// Earth is big, so its ground is made in 320 pieces: the ones around you first, then the rest a few at a time while you play.
// Pieces over the horizon aren't drawn.
type Piece = { mid: THREE.Vector3; geo: THREE.BufferGeometry | null; corners: [THREE.Vector3, THREE.Vector3, THREE.Vector3] };
const SPLIT = 22; // each piece's edge is split into this many steps (about 2 world units each)
function earthPieces(): Piece[] {
  const p = new THREE.IcosahedronGeometry(1, 3).attributes.position, out: Piece[] = []; // (detail 3: 20 × 16 triangles)
  for (let i = 0; i < p.count; i += 3) { const c = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k).normalize()) as Piece['corners']; out.push({ mid: c[0].clone().add(c[1]).add(c[2]).normalize(), geo: null, corners: c }); }
  return out;
}
const upAt = (n: THREE.Vector3, out: THREE.Vector3) => { // which way the ground faces at a spot
  const e = 1.2 / TR, t1 = new THREE.Vector3().crossVectors(n, Math.abs(n.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(n, t1), q = new THREE.Vector3();
  const h = terrainHeight(n), hx = terrainHeight(q.copy(n).addScaledVector(t1, e)), hz = terrainHeight(q.copy(n).addScaledVector(t2, e));
  return out.copy(n).addScaledVector(t1, -(hx - h) / 1.2).addScaledVector(t2, -(hz - h) / 1.2).normalize();
};
function buildPiece(w: World, q: Piece, season?: Season) {
  const N = SPLIT, count = ((N + 1) * (N + 2)) / 2, pos = new Float32Array(count * 3), col = new Float32Array(count * 3), nor = new Float32Array(count * 3), idx: number[] = [], v = new THREE.Vector3(), c = new THREE.Color(), u = new THREE.Vector3();
  const at = (i: number, j: number) => (i * (i + 1)) / 2 + j; // row i has i+1 points
  for (let i = 0; i <= N; i++) for (let j = 0; j <= i; j++) {
    v.copy(q.corners[0]).multiplyScalar(N - i).addScaledVector(q.corners[1], i - j).addScaledVector(q.corners[2], j).normalize(); const k = at(i, j) * 3;
    const sea = landSdf(v) < -9;
    if (sea) c.set('#1d4f8a'); else { paint(w, v, c); if (season) seasonOn(season, v, c); }
    col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    if (sea) u.copy(v); else upAt(v, u);
    nor[k] = u.x; nor[k + 1] = u.y; nor[k + 2] = u.z;
    v.multiplyScalar(TR + terrainHeight(v)); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
    if (i < N) { idx.push(at(i, j), at(i + 1, j), at(i + 1, j + 1)); if (j < i) idx.push(at(i, j), at(i + 1, j + 1), at(i, j + 1)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
  q.geo = g;
}
const EarthGround: React.FC<{ w: World; season?: Season; me: React.MutableRefObject<[number, number, number]> }> = ({ w, season, me }) => {
  const g = useRef<THREE.Group>(null), you = useMemo(() => new THREE.Vector3(), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }), []);
  const pieces = useMemo(() => { const l = earthPieces(); you.set(...me.current).normalize(); for (const q of l) if (q.mid.dot(you) > Math.cos(50 / TR)) buildPiece(w, q, season); return l; }, [w, season]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => pieces.forEach((q) => q.geo?.dispose()), [pieces]);
  useFrame(() => {
    if (!g.current) return; you.set(...me.current).normalize();
    const end = performance.now() + 6; let near: Piece | null = null, best = -2;
    const far = Math.cos(118 / TR);
    g.current.children.forEach((m, i) => { const q = pieces[i], d = q.mid.dot(you); m.visible = !!q.geo && d > far; if (!q.geo && d > best) { best = d; near = q; } });
    while (near) { // make a few more pieces, nearest first
      const q: Piece = near; buildPiece(w, q, season); const m = g.current.children[pieces.indexOf(q)] as THREE.Mesh; m.geometry = q.geo!;
      if (performance.now() > end) break; near = null; best = -2; for (const x of pieces) if (!x.geo) { const d = x.mid.dot(you); if (d > best) { best = d; near = x; } }
    }
  });
  return <group ref={g}>{pieces.map((q, i) => <mesh key={i} material={mat} geometry={q.geo || EMPTY} />)}</group>;
};
const EMPTY = new THREE.BufferGeometry();

export const Terrain: React.FC<{ b: Body; season?: Season; me: React.MutableRefObject<[number, number, number]> }> = ({ b, season, me }) => {
  const w = setTerrainWorld(b.id);
  if (b.id === 'earth') return <><EarthGround w={w} season={season} me={me} />{w.s.marks.map((m, i) => <Landmark key={i} m={m} i={i} />)}</>;
  return <SmallTerrain b={b} />;
};
const SmallTerrain: React.FC<{ b: Body }> = ({ b }) => {
  const w = setTerrainWorld(b.id), s = w.s;
  const geo = useMemo(() => {
    const cloud = flatCloud(s.pattern);
    const g = new THREE.IcosahedronGeometry(TR, 34); const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3), v = new THREE.Vector3(), c = new THREE.Color(), cen = new THREE.Vector3();
    const seen = new Map<string, [number, number, number, number]>(); // each corner is shared by ~6 triangles: work it out once
    const perFace = ROCKY.includes(s.pattern); // rocky worlds get crisp facets; ice, clouds and grass get smooth color
    for (let i = 0; i < pos.count; i += 3) {
      if (perFace) {
        cen.set(0, 0, 0); for (let k = 0; k < 3; k++) cen.add(v.fromBufferAttribute(pos, i + k)); cen.normalize(); paint(w, cen, c);
        for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
      } else for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, i + k); const key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`, got = seen.get(key);
        if (got) { col.set([got[0], got[1], got[2]], (i + k) * 3); continue; }
        v.normalize(); paint(w, v, c); col.set([c.r, c.g, c.b], (i + k) * 3); seen.set(key, [c.r, c.g, c.b, NaN]);
      }
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, i + k); const key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`, got = seen.get(key);
        let h = got && !Number.isNaN(got[3]) ? got[3] : NaN;
        v.normalize(); if (Number.isNaN(h)) { h = cloud ? -0.3 : terrainHeight(v); if (got) got[3] = h; else seen.set(key, [0, 0, 0, h]); }
        v.multiplyScalar(TR + h); pos.setXYZ(i + k, v.x, v.y, v.z);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  }, [w, s]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 - (s.shine || 0) * 0.65, metalness: s.pattern === 'deck' ? 0.4 : 0, flatShading: ROCKY.includes(s.pattern) || s.pattern === 'grooves' }), [s]);
  return (
    <>
      <mesh geometry={geo} material={mat} />
      {s.pattern === 'clouds' && <Deck accent={b.land!.palette.accent} />}
      {s.rocks && <Rocks w={w} />}
      {s.marks.map((m, i) => <Landmark key={i} m={m} i={i} />)}
    </>
  );
};

/** the floating city's deck (on worlds with no ground) */
const Deck: React.FC<{ accent: string }> = ({ accent }) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!;
    x.fillStyle = '#e4e8f0'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#a8b0c4'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, 61, 61);
    x.fillStyle = '#b8c0d4'; [[8, 8], [56, 8], [8, 56], [56, 56]].forEach(([a, c]) => { x.beginPath(); x.arc(a, c, 2.5, 0, 7); x.fill(); });
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 7); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const rim = TR * Math.sin(46 * D2R), y = TR * Math.cos(46 * D2R);
  const lights = useMemo(() => Array.from({ length: 36 }, (_, i) => [Math.cos(i * 10 * D2R) * (rim + 0.05), y + 0.45, Math.sin(i * 10 * D2R) * (rim + 0.05)] as [number, number, number]), [rim, y]);
  return (
    <>
      <mesh><sphereGeometry args={[TR + 0.01, 96, 24, 0, Math.PI * 2, 0, 46 * D2R]} /><meshStandardMaterial map={tex} roughness={0.5} metalness={0.3} /></mesh>
      <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[rim, 0.22, 8, 128]} /><meshStandardMaterial color="#9aa4bc" metalness={0.5} roughness={0.3} /></mesh>
      <mesh position={[0, y + 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[rim - 0.05, 0.06, 6, 128]} /><meshStandardMaterial color="#ffffff" metalness={0.4} roughness={0.3} /></mesh>
      {lights.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.12, 8, 6]} /><meshBasicMaterial color={accent} toneMapped={false} /></mesh>)}
    </>
  );
};

const Rocks: React.FC<{ w: World }> = ({ w }) => {
  const R = w.s.rocks!;
  const mesh = useMemo(() => {
    const r = rng(hash(w.id) + 5), g = lumpy(1, hash(w.id) % 1000, w.id === 'titan' ? 0.55 : 0.75);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: w.id === 'titan' ? 0.5 : 0.95, flatShading: w.id !== 'titan' }), R.n);
    const o = new THREE.Object3D(), cols = R.colors.map(C); let k = 0;
    for (let tries = 0; k < R.n && tries < R.n * 30; tries++) {
      const n = randDir(r); if (Math.acos(n.y) / D2R < 24 || wildness(w, n) < 0.5) continue;
      if (w.solids.some((s) => angle(s.n, n) * TR < s.r + 1)) continue;
      const size = R.size[0] + r() * r() * (R.size[1] - R.size[0]);
      o.position.copy(n).multiplyScalar(TR + terrainHeight(n) + size * 0.3); o.quaternion.setFromUnitVectors(UP, n); o.rotateY(r() * 6.28); o.scale.set(size * (0.8 + r() * 0.5), size, size * (0.8 + r() * 0.5)); o.updateMatrix();
      m.setMatrixAt(k, o.matrix); m.setColorAt(k, cols[k % cols.length]); k++;
    }
    m.count = k; m.frustumCulled = false; return m;
  }, [w, R]);
  return <primitive object={mesh} />;
};

// ---------------------------------------------------------------- landmarks
const MarkLabel: React.FC<{ y: number; text: string }> = ({ y, text }) => (
  <Billboard position={[0, y, 0]}><Label fontSize={0.5} color="#ffffff" outlineWidth={0.07} outlineColor="#1d0b4f">{`🔬 ${text}`}</Label></Billboard>
);
const stormTex = (a: string, b: string) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 4, 128, 128, 126); g.addColorStop(0, b); g.addColorStop(0.55, a); g.addColorStop(0.85, a + 'aa'); g.addColorStop(1, a + '00');
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
  x.strokeStyle = b + '99'; x.lineWidth = 5;
  for (let k = 0; k < 3; k++) { x.beginPath(); for (let t = 0; t < 9; t += 0.05) { const r = 8 + t * 12, f = t + k * 2.09; x.lineTo(128 + Math.cos(f) * r, 128 + Math.sin(f) * r); } x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** bend a flat shape (drawn in the XY plane) onto the round planet at n, so big lakes and storms hug the ground */
function hug(g: THREE.BufferGeometry, n: THREE.Vector3, lift: number) {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, n), t1 = new THREE.Vector3(1, 0, 0).applyQuaternion(q), t2 = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); v.copy(n).addScaledVector(t1, x / TR).addScaledVector(t2, -y / TR).normalize(); v.multiplyScalar(TR + terrainHeight(v) + lift); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
const Landmark: React.FC<{ m: Mark; i: number }> = ({ m, i }) => {
  const n = useMemo(() => markDir(m), [m]);
  const anim = useRef<THREE.Group>(null);
  const s = m.size, col = m.color || '#888888';
  useFrame(({ clock }) => {
    const g = anim.current; if (!g) return; const t = clock.elapsedTime + i * 1.7;
    if (m.kind === 'geyser') g.children.forEach((c, k) => { const f = (t * 0.6 + k * 0.33) % 1; c.scale.set(1 + f * 0.6, 0.4 + f * 1.2, 1 + f * 0.6); ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - f); });
    else if (m.kind === 'plume') { g.scale.setScalar(1 + Math.sin(t * 0.8) * 0.05); g.rotation.y = t * 0.05; }
    else if (m.kind === 'devil') { g.rotation.y = t * 4; g.position.set(Math.sin(t * 0.3) * 3, 0, Math.cos(t * 0.23) * 3); }
    else if (m.kind === 'balloon') g.position.y = Math.sin(t * 0.6) * 0.3;
    else if (m.kind === 'lavalake') g.children.forEach((c, k) => { const mm = (c as THREE.Mesh).material as THREE.MeshStandardMaterial; if (mm) mm.emissiveIntensity = 1.6 + Math.sin(t * 2 + k) * 0.6; });
  });
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, flatShading: true }), [col]);
  const stormT = useMemo(() => { if (m.kind !== 'storm') return null; const t = stormTex(m.color || '#c9462c', m.color2 || '#f0956a'); t.center.set(0.5, 0.5); return t; }, [m]);
  useFrame(({ clock }) => { if (stormT) stormT.rotation = clock.elapsedTime * 0.05; }); // the storm slowly spins
  const geo = useMemo(() => { // flat things, bent to follow the ground
    const sz = m.size, k = m.kind;
    if (k === 'lake') return { a: hug(new THREE.RingGeometry(0.01, 6 * sz, 48, 8), n, 0.05), b: hug(new THREE.RingGeometry(6 * sz, 6.8 * sz, 48, 2), n, 0.03) };
    if (k === 'lavalake') return { a: hug(new THREE.RingGeometry(0.01, 3 * sz, 32, 5), n, 0.04), b: hug(new THREE.RingGeometry(2.7 * sz, 3.15 * sz, 32, 2), n, 0.06), c: [[0.8, 0.5, 0.5], [-1, -0.6, 0.4], [0.2, -1.4, 0.35]].map(([x, y, r]) => hug(new THREE.CircleGeometry(r * sz, 12).translate(x * sz, y * sz, 0), n, 0.07)) };
    if (k === 'plume') return { a: hug(new THREE.RingGeometry(5 * sz, 7 * sz, 48, 3), n, 0.05) };
    if (k === 'storm') return { a: hug(new THREE.PlaneGeometry(22 * sz, 14 * sz, 30, 20), n, -0.2) };
    return null;
  }, [m, n]);
  const label = m.name ? <MarkLabel y={markTop(m) + 1.2} text={m.name} /> : null;
  switch (m.kind) {
    case 'mountain': return (
      <At n={n} lift={-0.6}>
        <mesh material={mat} position={[0, 4.5 * s, 0]}><coneGeometry args={[5 * s, 9 * s, 7]} /></mesh>
        <mesh material={mat} position={[3.4 * s, 3 * s, 1.5 * s]}><coneGeometry args={[3.4 * s, 6 * s, 6]} /></mesh>
        <mesh material={mat} position={[-3 * s, 2.6 * s, -1.8 * s]}><coneGeometry args={[3 * s, 5.2 * s, 6]} /></mesh>
        {m.color2 && <mesh position={[0, 7.6 * s, 0]}><coneGeometry args={[1.75 * s, 3.2 * s, 7]} /><meshStandardMaterial color={m.color2} roughness={0.6} flatShading /></mesh>}
        {label}
      </At>);
    case 'rim': return <At n={n} lift={0}><MarkLabel y={4} text={m.name || ''} /></At>; // the crater itself is dug into the ground
    case 'shield': return ( // a wide, gentle shield volcano with a cliff around its base and a crater (caldera) on top
      <At n={n} lift={-0.5}>
        <mesh material={mat}><latheGeometry args={[[[0, 3.1], [1.5, 3.1], [2, 3.55], [3, 3.5], [5.5, 2.4], [8, 1.5], [8.4, 1.35], [8.9, 0.1], [9.2, -0.4]].map(([x, y]) => new THREE.Vector2(x * s, y * s)), 28]} /></mesh>
        {label}
      </At>);
    case 'mesa': return (
      <At n={n} lift={-0.3}>
        <mesh material={mat} position={[0, 1.6 * s, 0]}><cylinderGeometry args={[2.8 * s, 3.5 * s, 3.2 * s, 7]} /></mesh>
        <mesh position={[0, 2.2 * s, 0]}><cylinderGeometry args={[3.02 * s, 3.1 * s, 0.25 * s, 7]} /><meshStandardMaterial color="#d8885a" flatShading /></mesh>
        <mesh position={[0, 1.1 * s, 0]}><cylinderGeometry args={[3.25 * s, 3.32 * s, 0.25 * s, 7]} /><meshStandardMaterial color="#8a3e22" flatShading /></mesh>
        {label}
      </At>);
    case 'scarp': return (
      <>
        {Array.from({ length: 8 }, (_, k) => (
          <At key={k} n={pt(m.polar + Math.sin(k * 0.9) * 1.5, m.az - 30 + k * 8.5)} lift={-0.2} spin={-(m.az - 30 + k * 8.5) * D2R}>
            <mesh material={mat} position={[0, 0.9, 0]} rotation={[0, 0, 0]}><boxGeometry args={[2.6, 1.8, 4.2]} /></mesh>
            <mesh material={mat} position={[1.2, 0.5, 0]} rotation={[0, 0, -0.6]}><boxGeometry args={[1.8, 1.2, 4.2]} /></mesh>
          </At>
        ))}
        <At n={n} lift={2}>{label}</At>
      </>);
    case 'cliff': return (
      <At n={n} lift={-0.3}>
        {[[0, 0, 2.6, 5], [2.4, 0.6, 2.2, 4], [-2.3, -0.4, 2.4, 4.4], [4.4, 1.4, 1.6, 2.8]].map(([x, z, r, h], k) => <mesh key={k} material={mat} position={[x * s, (h * s) / 2, z * s]}><cylinderGeometry args={[r * 0.7 * s, r * s, h * s, 5]} /></mesh>)}
        {label}
      </At>);
    case 'icecone': return (
      <At n={n} lift={-0.3}>
        <mesh material={mat} position={[0, 3 * s, 0]}><cylinderGeometry args={[2.2 * s, 5 * s, 6 * s, 9]} /></mesh>
        {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[Math.cos(k * 1.3) * 3.4 * s, 2.6 * s, Math.sin(k * 1.3) * 3.4 * s]} rotation={[Math.sin(k * 1.3) * 0.42, 0, -Math.cos(k * 1.3) * 0.42]}><boxGeometry args={[0.5 * s, 5.4 * s, 0.4 * s]} /><meshStandardMaterial color="#f4f4f0" roughness={0.5} /></mesh>)}
        <mesh position={[0, 6.05 * s, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.1 * s, 9]} /><meshStandardMaterial color="#e8e6e0" /></mesh>
        {label}
      </At>);
    case 'lake': return (
      <>
        <mesh geometry={geo!.a}><meshStandardMaterial color={col} roughness={0.12} metalness={0.25} emissive={col} emissiveIntensity={0.15} /></mesh>
        <mesh geometry={geo!.b}><meshStandardMaterial color={m.color === '#33291a' ? '#5a4628' : '#e8d08a'} roughness={1} /></mesh>
        <At n={n}>{label}</At>
      </>);
    case 'saltspot': return (
      <At n={n} lift={0.03}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.25, 0]}><torusGeometry args={[4 * s, 0.5 * s, 6, 40]} /><meshStandardMaterial color="#77736e" flatShading /></mesh>
        {[[0, 0, 1.5], [1.6, 0.8, 0.9], [-1.4, 1.2, 0.7], [0.6, -1.7, 0.8]].map(([x, z, r], k) => <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[x * s, 0.02, z * s]}><circleGeometry args={[r * s, 18]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.45} /></mesh>)}
        <mesh position={[0, 0, 0]}><sphereGeometry args={[0.8 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
        {label}
      </At>);
    case 'lavalake': return (
      <>
        <mesh geometry={geo!.a}><meshStandardMaterial color="#1a0f0a" roughness={1} /></mesh>
        <group ref={anim}>
          <mesh geometry={geo!.b}><meshStandardMaterial color="#ff5a1a" emissive="#ff4a0a" emissiveIntensity={2} toneMapped={false} /></mesh>
          {geo!.c!.map((g, k) => <mesh key={k} geometry={g}><meshStandardMaterial color="#ff7a2a" emissive="#ff5a0a" emissiveIntensity={2} toneMapped={false} /></mesh>)}
        </group>
        <At n={n}><pointLight position={[0, 1.2, 0]} color="#ff6a2a" intensity={3} distance={9 * s} decay={1.5} />{label}</At>
      </>);
    case 'plume': return (
      <>
      <mesh geometry={geo!.a}><meshBasicMaterial color={m.color2 || '#d8402a'} transparent opacity={0.45} depthWrite={false} /></mesh>
      <At n={n}>
        <group ref={anim}>
          <mesh position={[0, 6 * s, 0]}><cylinderGeometry args={[0.35 * s, 0.6 * s, 12 * s, 12, 1, true]} /><meshBasicMaterial color={col} transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
          <mesh position={[0, 11 * s, 0]}><sphereGeometry args={[7 * s, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial color={col} transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
        </group>
        {label}
      </At>
      </>);
    case 'geyser': return (
      <At n={n}>
        <group ref={anim}>{[0, 1, 2].map((k) => <mesh key={k} position={[0, 5 * s, 0]}><cylinderGeometry args={[0.6 * s, 0.25 * s, 10 * s, 12, 1, true]} /><meshBasicMaterial color={col} transparent opacity={0.4} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>)}</group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}><circleGeometry args={[0.9 * s, 16]} /><meshBasicMaterial color={m.color === '#3a3238' ? '#2a2228' : '#cfefff'} /></mesh>
        {label}
      </At>);
    case 'devil': return (
      <At n={n}>
        <group ref={anim}>
          <mesh position={[0, 3.2 * s, 0]}><cylinderGeometry args={[1.5 * s, 0.25 * s, 6.4 * s, 14, 1, true]} /><meshBasicMaterial color="#d8a078" transparent opacity={0.28} depthWrite={false} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 2.4 * s, 0]} rotation={[0, 1, 0]}><cylinderGeometry args={[1.1 * s, 0.4 * s, 4.8 * s, 10, 1, true]} /><meshBasicMaterial color="#e8b890" transparent opacity={0.22} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        </group>
        {label}
      </At>);
    case 'storm': return (
      <>
        <mesh geometry={geo!.a}><meshBasicMaterial map={stormT!} transparent depthWrite={false} /></mesh>
        {m.name && <At n={n}><MarkLabel y={2.4} text={m.name} /></At>}
      </>);
    case 'balloon': return (
      <At n={n}>
        <group ref={anim}>
          <mesh position={[0, 8 * s, 0]} scale={[1, 1.25, 1]}><sphereGeometry args={[2.4 * s, 24, 16]} /><meshStandardMaterial color={col} roughness={0.5} /></mesh>
          {[0, 1, 2, 3].map((k) => <mesh key={k} position={[Math.cos(k * 1.57) * 0.8, 3, Math.sin(k * 1.57) * 0.8]} rotation={[Math.sin(k * 1.57) * 0.25, 0, -Math.cos(k * 1.57) * 0.25]}><cylinderGeometry args={[0.03, 0.03, 6, 4]} /><meshStandardMaterial color="#5a5a6a" /></mesh>)}
          <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.9, 1, 0.5, 12]} /><meshStandardMaterial color="#9aa4bc" metalness={0.4} roughness={0.4} /></mesh>
        </group>
        {m.name && <MarkLabel y={12.5 * s} text={m.name} />}
      </At>);
    case 'blocks': return (
      <At n={n} lift={-0.2}>
        {Array.from({ length: 9 }, (_, k) => <mesh key={k} material={mat} position={[Math.cos(k * 2.4) * (1 + k * 0.45) * s, 0.5 * s, Math.sin(k * 2.4) * (1 + k * 0.45) * s]} rotation={[Math.sin(k) * 0.3, k, Math.cos(k * 1.7) * 0.3]}><boxGeometry args={[(1.6 + (k % 3) * 0.6) * s, (0.8 + (k % 2) * 0.7) * s, (1.3 + (k % 4) * 0.4) * s]} /></mesh>)}
        {label}
      </At>);
    case 'pebbles': return (
      <At n={n}>
        {Array.from({ length: 26 }, (_, k) => <mesh key={k} position={[Math.cos(k * 2.4) * (0.6 + k * 0.14) * s, 0.1, Math.sin(k * 2.4) * (0.6 + k * 0.14) * s]} scale={[1, 0.6, 0.85]}><sphereGeometry args={[0.12 + (k % 4) * 0.06, 10, 8]} /><meshStandardMaterial color={['#e8dcc0', '#d0c0a0', '#f4ead8'][k % 3]} roughness={0.5} /></mesh>)}
        {m.name && <MarkLabel y={1.4} text={m.name} />}
      </At>);
    case 'lobe': return <Lobe n={n} />;
    case 'apollo': return <At n={n} spin={0.6}><Apollo />{label}</At>;
    case 'philae': return <At n={n} spin={1.2}><Philae />{label}</At>;
    case 'huygens': return <At n={n} spin={2}><Huygens />{label}</At>;
    case 'rover': return <At n={n} spin={0.8}><Rover />{label}</At>;
    case 'arena': return <At n={n}><ArenaBuilding s={s} />{label}</At>;
    case 'park': return <At n={n} spin={0.3}><ParkLand s={s} />{label}</At>;
    case 'lander': return <At n={n} spin={i * 0.9}>{m.shape === 'rover' ? <Rover /> : <Lander shape={m.shape || 'legs'} color={m.color} />}{label}</At>;
    default: return null;
  }
};
/** how tall a landmark is (for its name tag) */
function markTop(m: Mark) {
  const s = m.size;
  return ({ rim: 2.4, mountain: 9, shield: 3.6, mesa: 3.4, icecone: 6.2, cliff: 5, plume: 11, geyser: 10, devil: 6.4, blocks: 1.6, apollo: 2.2, philae: 1.2, huygens: 0.8, rover: 2, arena: 8.4, park: 7, lander: 2.4, lake: 0.5, saltspot: 1, lavalake: 0.8, scarp: 2 } as Record<string, number>)[m.kind] * (['apollo', 'philae', 'huygens', 'rover', 'lander'].includes(m.kind) ? 1 : s) || 2;
}
/** the other half of Comet 67P looming over the horizon, like the duck's head */
const Lobe: React.FC<{ n: THREE.Vector3 }> = ({ n }) => {
  const g = useMemo(() => lumpy(2, 21, 0.85), []);
  const p = useMemo(() => n.clone().normalize().multiplyScalar(TR + 34), [n]);
  return <mesh geometry={g} position={p} scale={30}><meshStandardMaterial color="#3e3b38" roughness={1} flatShading /></mesh>;
};
// ---- famous visitors (cartoon models of real spacecraft)
const Apollo: React.FC = () => {
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8b04a', metalness: 0.7, roughness: 0.35, flatShading: true }), []);
  const grey = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b8b4ac', metalness: 0.3, roughness: 0.5 }), []);
  return (
    <group>
      <mesh material={gold} position={[0, 1.25, 0]}><cylinderGeometry args={[1.1, 1.1, 0.9, 8]} /></mesh>
      {[0, 1, 2, 3].map((k) => { const a = k * Math.PI / 2 + Math.PI / 4; return (
        <group key={k}>
          <mesh material={grey} position={[Math.cos(a) * 1.35, 0.6, Math.sin(a) * 1.35]} rotation={[Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45]}><cylinderGeometry args={[0.06, 0.06, 1.5, 6]} /></mesh>
          <mesh material={grey} position={[Math.cos(a) * 1.65, 0.05, Math.sin(a) * 1.65]}><cylinderGeometry args={[0.28, 0.28, 0.08, 12]} /></mesh>
        </group>); })}
      <mesh material={grey} position={[0, 1.78, 0]}><cylinderGeometry args={[0.95, 1.05, 0.16, 8]} /></mesh>
      {/* bootprints in the moon dust */}
      {Array.from({ length: 12 }, (_, k) => <mesh key={k} rotation={[-Math.PI / 2, 0, k * 0.4]} position={[2 + Math.cos(k * 0.55) * (1.5 + k * 0.25), 0.02, Math.sin(k * 0.55) * (1.5 + k * 0.25)]} scale={[0.13, 0.3, 1]}><circleGeometry args={[1, 10]} /><meshBasicMaterial color="#6e6b66" /></mesh>)}
    </group>
  );
};
const Philae: React.FC = () => (
  <group rotation={[0.25, 0, 0.15]}>
    <mesh position={[0, 0.85, 0]}><boxGeometry args={[1, 0.8, 1]} /><meshStandardMaterial color="#c8c8cc" metalness={0.4} roughness={0.4} /></mesh>
    {[[0, 0.85, 0.51], [0.51, 0.85, 0], [-0.51, 0.85, 0]].map((p, k) => <mesh key={k} position={p as [number, number, number]} rotation={[0, k === 0 ? 0 : Math.PI / 2, 0]}><planeGeometry args={[0.85, 0.65]} /><meshStandardMaterial color="#1a2a6a" emissive="#0a1440" side={THREE.DoubleSide} /></mesh>)}
    {[0, 1, 2].map((k) => { const a = (k * 2 * Math.PI) / 3; return <mesh key={k} position={[Math.cos(a) * 0.7, 0.25, Math.sin(a) * 0.7]} rotation={[Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]}><cylinderGeometry args={[0.05, 0.05, 0.9, 6]} /><meshStandardMaterial color="#888" /></mesh>; })}
  </group>
);
const Huygens: React.FC = () => (
  <group>
    <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[1.3, 1.1, 0.35, 24]} /><meshStandardMaterial color="#c8742a" roughness={0.7} /></mesh>
    <mesh position={[0, 0.5, 0]}><sphereGeometry args={[0.7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#d8d4c8" metalness={0.5} roughness={0.35} /></mesh>
    <mesh position={[3, 0.03, 1]} rotation={[-Math.PI / 2, 0, 0.5]} scale={[1.4, 1, 1]}><circleGeometry args={[1.4, 16]} /><meshStandardMaterial color="#f4f0e8" roughness={0.9} side={THREE.DoubleSide} /></mesh>
  </group>
);
const Rover: React.FC = () => {
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 0.5 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3a3a3e', roughness: 0.8 }), []);
  return (
    <group>
      <mesh material={body} position={[0, 0.95, 0]}><boxGeometry args={[1.5, 0.5, 2]} /></mesh>
      {[-1, 0, 1].flatMap((z) => [-0.9, 0.9].map((x) => <mesh key={`${x}${z}`} material={dark} position={[x, 0.32, z * 0.85]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.32, 0.32, 0.28, 14]} /></mesh>))}
      <mesh material={body} position={[0.45, 1.7, 0.75]}><cylinderGeometry args={[0.06, 0.06, 1.1, 6]} /></mesh>
      <mesh material={body} position={[0.45, 2.3, 0.78]}><boxGeometry args={[0.5, 0.28, 0.3]} /></mesh>
      <mesh material={dark} position={[0.45, 2.3, 0.94]}><boxGeometry args={[0.36, 0.14, 0.04]} /></mesh>
      <mesh material={body} position={[-0.3, 1.0, 1.2]} rotation={[0.6, 0, 0]}><boxGeometry args={[0.12, 0.12, 0.8]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- the sky
const skyDir = (az: number, el: number, d: number) => new THREE.Vector3(Math.cos(el * D2R) * Math.cos(az * D2R), Math.sin(el * D2R), Math.cos(el * D2R) * Math.sin(az * D2R)).multiplyScalar(d).add(new THREE.Vector3(0, TR, 0));
export const SUN_DIR = new THREE.Vector3(30, 60, 20).normalize();

/** a sky dome that fades from the horizon color up to the sky color, and follows you around the little planet */
const Dome: React.FC<{ s: SurfaceSpec }> = ({ s }) => {
  const g = useRef<THREE.Mesh>(null); const { camera } = useThree();
  const geo = useMemo(() => {
    const geo = new THREE.SphereGeometry(380, 32, 24), p = geo.attributes.position, col: number[] = [], top = C(s.sky.top), hor = C(s.sky.horizon), c = new THREE.Color();
    const haze = s.sky.extras?.includes('haze');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 380; const t = haze ? smooth(-0.05, 0.16, y) : smooth(-0.15, 0.75, y); c.copy(hor).lerp(top, t); if (haze && y > -0.05 && y < 0.1) c.lerp(C('#7aa8ff'), 0.35 * (1 - Math.abs(y - 0.02) / 0.08)); col.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
  }, [s]);
  const inv = useMemo(() => new THREE.Matrix4(), []), q = useMemo(() => new THREE.Quaternion(), []);
  useFrame(() => { const m = g.current; if (!m?.parent) return; m.parent.updateWorldMatrix(true, false); m.position.copy(camera.position).applyMatrix4(inv.copy(m.parent.matrixWorld).invert()); m.quaternion.setFromUnitVectors(UP, camera.up).premultiply(m.parent.getWorldQuaternion(q).invert()); }); // (the sky around it may be turning)
  return <mesh ref={g} geometry={geo} renderOrder={-10}><meshBasicMaterial vertexColors side={THREE.BackSide} depthWrite={false} fog={false} /></mesh>;
};
const charonTex = () => {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const x = cv.getContext('2d')!;
  x.fillStyle = '#a8a4a0'; x.fillRect(0, 0, 128, 64);
  for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(90,86,82,${0.15 + (k % 5) * 0.05})`; x.beginPath(); x.arc((k * 37) % 128, 14 + ((k * 23) % 46), 2 + (k % 4), 0, 7); x.fill(); }
  const g = x.createLinearGradient(0, 0, 0, 18); g.addColorStop(0, '#7a3a24'); g.addColorStop(1, 'rgba(122,58,36,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 18); // Mordor Macula, Charon's red cap
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const SkyBall: React.FC<{ t: SkyThing }> = ({ t }) => {
  const body = t.id ? bodyById(t.id) : null;
  const tex = useMemo(() => (body ? planetTexture(body) : t.name === 'Charon' ? charonTex() : null), [body, t.name]);
  const geo = useMemo(() => (body || t.name === 'Charon' ? null : lumpy(1, hash(t.name || 'x') % 100, 0.8)), [body, t.name]);
  const p = useMemo(() => skyDir(t.az, t.el, 190), [t]);
  const ringGeo = useMemo(() => {
    if (!t.rings || !body?.rings) return null;
    const inner = t.size * 1.35, outer = t.size * 2.3, g = new THREE.RingGeometry(inner, outer, 96, 1), pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5); }
    return g;
  }, [t, body]);
  return (
    <group position={p}>
      {geo
        ? <mesh geometry={geo} scale={t.size} rotation={[0.4, 0.8, 0]}><meshStandardMaterial color={t.color} emissive={t.color2} emissiveIntensity={0.25} roughness={1} flatShading fog={false} /></mesh>
        : <mesh rotation={[0, 0, body?.tilt ?? 0.1]}><sphereGeometry args={[t.size, 48, 32]} /><meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.3} fog={false} /></mesh>}
      {ringGeo && <mesh geometry={ringGeo} rotation={[-Math.PI / 2 + 0.35, 0, 0.1]}><meshBasicMaterial map={ringTexture(body!.rings!)} transparent side={THREE.DoubleSide} depthWrite={false} fog={false} /></mesh>}
    </group>
  );
};
const SkyRings: React.FC<{ r: NonNullable<SurfaceSpec['sky']['rings']> }> = ({ r }) => {
  const geo = useMemo(() => {
    const g = new THREE.RingGeometry(r.inner, r.outer, 160, 1), pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - r.inner) / (r.outer - r.inner), 0.5); }
    return g;
  }, [r]);
  return <mesh geometry={geo} rotation={[-Math.PI / 2 + r.tilt, 0.3, 0]}><meshBasicMaterial map={ringTexture(r.color)} transparent opacity={r.opacity} side={THREE.DoubleSide} depthWrite={false} fog={false} /></mesh>;
};
const Aurora: React.FC = () => {
  const g = useRef<THREE.Group>(null);
  const tex = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const x = cv.getContext('2d')!; const gr = x.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
    return new THREE.CanvasTexture(cv);
  }, []);
  useFrame(({ clock }) => { g.current?.children.forEach((c, k) => { c.rotation.y = clock.elapsedTime * 0.03 * (k % 2 ? 1 : -1) + k; ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(clock.elapsedTime * 0.7 + k * 2) * 0.2; }); });
  return <group ref={g} position={[0, TR + 30, 0]}>{['#3ee0b5', '#7c4dff', '#46c2ff'].map((c, k) => <mesh key={k}><cylinderGeometry args={[110 + k * 15, 110 + k * 15, 28, 64, 1, true, 0, 2.2]} /><meshBasicMaterial color={c} alphaMap={tex} transparent side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></mesh>)}</group>;
};
const Lightning: React.FC = () => {
  const s = useRef<THREE.Sprite>(null), l = useRef<THREE.PointLight>(null), next = useRef(2), until = useRef(0);
  const tex = useMemo(() => glowTexture('#fffbe8'), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, sp = s.current, li = l.current; if (!sp || !li) return;
    if (t > next.current) { next.current = t + 1.5 + Math.random() * 4; until.current = t + 0.12 + Math.random() * 0.15; const p = pt(50 + Math.random() * 25, Math.random() * 360).multiplyScalar(TR - 0.5); sp.position.copy(p); li.position.copy(p); }
    const on = t < until.current && Math.sin(t * 90) > -0.3; sp.visible = on; li.intensity = on ? 40 : 0;
  });
  return <><sprite ref={s} scale={[14, 14, 1]}><spriteMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite><pointLight ref={l} color="#fff6e0" distance={30} decay={1} intensity={0} /></>;
};
/** Neptune's bright white clouds racing around (the fastest winds in the solar system) */
const Streaks: React.FC = () => {
  const g = useRef<THREE.Group>(null);
  const items = useMemo(() => Array.from({ length: 10 }, (_, k) => ({ r: TR + 1.5 + (k % 3) * 1.3, tilt: (k * 37) % 70 - 35, ph: k * 0.63, len: 3 + (k % 4) * 1.5 })), []);
  useFrame(({ clock }) => { g.current?.children.forEach((c, k) => { c.rotation.y = items[k].ph + clock.elapsedTime * 0.35; }); });
  return <group ref={g}>{items.map((it, k) => <group key={k} rotation={[0, 0, it.tilt * D2R]}><mesh position={[it.r, 0, 0]} rotation={[0, 0, 0]} scale={[0.35, 0.25, it.len]}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#ffffff" emissive="#dfe8ff" emissiveIntensity={0.5} transparent opacity={0.85} /></mesh></group>)}</group>;
};
/** puffy clouds drifting overhead (Earth) or a yellow cloud layer above the city (Venus) */
const SkyClouds: React.FC<{ color: string; n: number; high: number }> = ({ color, n, high }) => {
  const g = useRef<THREE.Group>(null);
  const items = useMemo(() => Array.from({ length: n }, (_, k) => ({ p: pt(8 + (k * 47) % 70, k * 53), s: 2 + (k % 3) })), [n]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: 0.92, emissive: color, emissiveIntensity: 0.25 }), [color]);
  useFrame(({ clock }) => { if (g.current) g.current.rotation.y = clock.elapsedTime * 0.012; });
  return <group ref={g}>{items.map((it, k) => { const p = it.p.clone().multiplyScalar(TR + high + (k % 4) * 2); return (
    <group key={k} position={p} quaternion={new THREE.Quaternion().setFromUnitVectors(UP, it.p)}>
      {[[0, 0, 0, 1], [1.1, -0.2, 0.3, 0.75], [-1.1, -0.25, -0.2, 0.7], [0.3, 0.35, -0.4, 0.65]].map(([x, y, z, r], j) => <mesh key={j} material={mat} position={[x * it.s, y * it.s, z * it.s]} scale={[r * it.s * 1.3, r * it.s * 0.75, r * it.s]}><sphereGeometry args={[1, 12, 8]} /></mesh>)}
    </group>); })}</group>;
};

export const TerrainSky: React.FC<{ b: Body }> = ({ b }) => {
  const s = setTerrainWorld(b.id).s; const sky = s.sky;
  const glow = useMemo(() => glowTexture('#fff2cc'), []);
  const sunP = useMemo(() => SUN_DIR.clone().multiplyScalar(300).add(new THREE.Vector3(0, TR - 26, 0)), [b.id]);
  const fog = sky.fog;
  return (
    <>
      <color attach="background" args={[sky.top]} />
      {fog ? <fog attach="fog" args={fog} /> : <fog attach="fog" args={[sky.horizon, 300, 1000]} />}
      <Dome s={s} />
      {sky.stars && <Stars radius={150} depth={50} count={1800} factor={5} fade speed={0.4} />}
      {sky.sun > 0 && (
        <group position={sunP}>
          <sprite scale={[Math.max(14, 60 * sky.sun), Math.max(14, 60 * sky.sun), 1]}><spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite>
          <mesh><sphereGeometry args={[Math.max(0.9, 6 * sky.sun), 24, 16]} /><meshBasicMaterial color="#fffaf0" toneMapped={false} fog={false} /></mesh>
        </group>
      )}
      {sky.sun === 0 && sky.hazy && <sprite position={sunP} scale={[180, 180, 1]}><spriteMaterial map={glow} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite>}
      {sky.bodies?.map((t, i) => <SkyBall key={i} t={t} />)}
      {sky.rings && <SkyRings r={sky.rings} />}
      {sky.extras?.includes('aurora') && <Aurora />}
      {sky.extras?.includes('lightning') && <Lightning />}
      {sky.extras?.includes('streaks') && <Streaks />}
      {sky.extras?.includes('clouds') && b.id !== 'earth' && <SkyClouds color={b.id === 'venus' ? '#f6dc9a' : '#ffffff'} n={b.id === 'venus' ? 18 : 14} high={b.id === 'venus' ? 16 : 13} />}
    </>
  );
};
/** how bright the sunlight is (thick haze and far-away worlds are dimmer) */
/** worlds with no air have harsh light and dark shadows (no sky glow filling them in) */
export const airless = (id: string) => { const s = SURF[id]; return !!s && !s.sky.fog && s.pattern !== 'clouds' && id !== 'earth'; };
export const sunlight = (id: string) => { const s = SURF[id]; if (!s) return 2.1; return s.sky.sun === 0 ? 1.1 : s.sky.sun < 0.2 ? 1.7 : 2.1; };
