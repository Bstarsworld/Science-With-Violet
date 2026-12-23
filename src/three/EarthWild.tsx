// Everything between the cities: forests that fit where they grow, clouds all around the planet, and the scenery along
// the highway from New York to Los Angeles (phone poles, corn fields, wind turbines, cactus, state signs).
import React, { useContext, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { AtSpot, Bake, Ball, Box, Cone, Cyl, Live, MeCtx, Near, joinMeshes, type V3 } from './earthKit';
import { Label } from './Label';
import { candy } from './Toys';
import { terrainHeight, terrainSolids, seasonHere } from './Terrain';
import { BELT_POLAR, PLACES, ROUTE66, SITE_AT, TR_EARTH as TR, beside66, biomeAt, dirAt, earthBusy } from '../data/earth';
import type { Season } from '../data/holidays';

// ---------------------------------------------------------------- forests
type Part = [geo: THREE.BufferGeometry, color: string | null /* null = the leaf color */, y: number, s: V3, x?: number, z?: number, tilt?: number];
const trunk = new THREE.CylinderGeometry(0.7, 1, 1, 5, 1, true), puff = new THREE.SphereGeometry(1, 7, 5), spike = new THREE.ConeGeometry(1, 1, 7, 1);
const KINDS: Record<string, Part[]> = {
  round: [[trunk, '#a8704a', 0.6, [0.16, 1.2, 0.16]], [puff, null, 1.75, [0.9, 0.95, 0.9]]],
  pine: [[trunk, '#7a5232', 0.4, [0.15, 0.8, 0.15]], [spike, null, 1.3, [0.95, 1.5, 0.95]], [spike, null, 2.2, [0.65, 1.3, 0.65]]],
  jungle: [[trunk, '#6a4a2a', 1.2, [0.18, 2.4, 0.18]], [puff, null, 2.6, [1.3, 0.75, 1.3]], [puff, null, 3.15, [0.8, 0.55, 0.8], 0.3, 0.2]],
  cactus: [[trunk, '#4f9a4a', 0.95, [0.22, 1.9, 0.22]], [puff, '#4f9a4a', 1.9, [0.17, 0.2, 0.17]], [trunk, '#4f9a4a', 1.25, [0.12, 0.8, 0.12], 0.45], [trunk, '#4f9a4a', 0.98, [0.1, 0.5, 0.1], 0.28, 0, 1.4], [trunk, '#4f9a4a', 1.5, [0.12, 0.7, 0.12], -0.42], [trunk, '#4f9a4a', 1.2, [0.1, 0.5, 0.1], -0.26, 0, -1.4]],
  acacia: [[trunk, '#7a5232', 0.95, [0.13, 1.9, 0.13]], [puff, null, 2.05, [1.5, 0.36, 1.5]]],
  gum: [[trunk, '#e8e0d0', 0.9, [0.13, 1.8, 0.13]], [puff, null, 2.1, [0.8, 0.9, 0.8]]],
  bush: [[puff, null, 0.3, [0.55, 0.42, 0.55]]],
  rock: [[puff, null, 0.12, [0.6, 0.42, 0.5]]],
};
const LEAVES: Record<string, string[]> = {
  any: ['#4fc46a', '#3fae5a', '#7bdc5a'], spring: ['#ffb3d1', '#8be36a', '#ffd1e6'], summer: ['#3fae5a', '#4fc46a', '#2f9e57'], fall: ['#ff9a3d', '#e8562a', '#ffd23f'], winter: ['#e8f4ff', '#d3e6f8', '#ffffff'],
  pine: ['#2f7d4f', '#27704a', '#3a8a55'], jungle: ['#1f7a3a', '#2f9e57', '#268a48'], acacia: ['#7aa84a', '#8fb04a', '#6a9a42'], gum: ['#7aa88a', '#6a9a7a', '#8ab89a'], bush: ['#c9a24f', '#b08a42', '#a89a4a'], rock: ['#a8703f', '#b8794a', '#8f8a86'],
};
/** what grows at a spot (or null) */
function grows(n: THREE.Vector3, r: number): string | null {
  const bio = biomeAt(n), lat = 90 - (Math.acos(Math.max(-1, Math.min(1, n.y))) * 180) / Math.PI, lon = (360 - (Math.atan2(n.z, n.x) * 180) / Math.PI) % 360;
  if (bio === 'ice') return null;
  if (bio === 'jungle') return 'jungle';
  if (bio === 'canyon') return r < 0.4 ? 'cactus' : r < 0.7 ? 'bush' : r < 0.85 ? 'rock' : null;
  if (bio === 'desert') return r < 0.25 ? 'rock' : r < 0.4 ? 'bush' : null;
  if (bio === 'outback') return r < 0.4 ? 'gum' : r < 0.7 ? 'bush' : null;
  if (bio === 'plains') return r < 0.35 ? 'round' : r < 0.5 ? 'bush' : null;
  if (bio === 'beach') return null;
  if (lat < 12 && lon > 80 && lon < 160) return r < 0.6 ? 'acacia' : r < 0.8 ? 'bush' : null; // Africa's savanna
  if (lat < 0 && lon > 180 && lon < 250) return 'gum'; // Australia
  return lat > 41 && lat < 80 ? 'pine' : 'round';
}
type Wood = { mid: THREE.Vector3; geo: THREE.BufferGeometry };
const wood = candy('#ffffff'); wood.vertexColors = true;
export const Forests: React.FC<{ season?: Season }> = ({ season }) => {
  const me = useContext(MeCtx), refs = useRef<(THREE.Mesh | null)[]>([]), tick = useRef(0), you = useMemo(() => new THREE.Vector3(), []);
  const cells = useMemo<Wood[]>(() => {
    const p = new THREE.IcosahedronGeometry(1, 2).attributes.position, mids: THREE.Vector3[] = [];
    for (let i = 0; i < p.count; i += 3) mids.push([0, 1, 2].reduce((s, k) => s.add(new THREE.Vector3().fromBufferAttribute(p, i + k)), new THREE.Vector3()).normalize());
    const lists: { geo: THREE.BufferGeometry; m: THREE.Matrix4; c: string }[][] = mids.map(() => []);
    let seed = 4711; const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), base = new THREE.Matrix4(), part = new THREE.Matrix4(), e = new THREE.Euler(), pos = new THREE.Vector3(), pq = new THREE.Quaternion(), ps = new THREE.Vector3(), solids = terrainSolids(), places = PLACES.map((x) => new THREE.Vector3(...dirAt(x.polar, x.az)));
    const townEdge = Math.cos(((BELT_POLAR + 1.2) * Math.PI) / 180);
    let made = 0;
    for (let i = 0; i < 9000 && made < 2100; i++) {
      const y = r() * 2 - 1, a = r() * Math.PI * 2, w = Math.sqrt(1 - y * y), kr = r(), size = 0.85 + r() * 0.55, col = r(); n.set(Math.cos(a) * w, y, Math.sin(a) * w);
      if (n.y > townEdge) continue; // (Violet Town plants its own garden)
      if (earthBusy(n, 2.4)) continue;
      const kind = grows(n, kr); if (!kind) continue;
      if (solids.some((s) => s.n.distanceTo(n) * TR < s.r + 1.5) || places.some((s) => s.distanceTo(n) * TR < 8)) continue;
      const here = seasonHere(season, n), leaves = LEAVES[kind === 'round' ? here || 'any' : kind] || LEAVES.any, leaf = here === 'winter' && kind === 'pine' && col > 0.5 ? '#eaf6ff' : leaves[Math.floor(col * leaves.length)];
      q.setFromUnitVectors(up, n).multiply(turn.setFromAxisAngle(up, a * 3)); base.compose(pos.copy(n).multiplyScalar(TR + terrainHeight(n) - 0.05), q, ps.setScalar(size));
      let ci = 0, best = -2; mids.forEach((m, k) => { const d = m.dot(n); if (d > best) { best = d; ci = k; } });
      for (const [geo, c, py, s, px = 0, pz = 0, tilt = 0] of KINDS[kind]) { part.compose(pos.set(px, py, pz), pq.setFromEuler(e.set(0, 0, tilt)), ps.set(...s)); lists[ci].push({ geo, m: base.clone().multiply(part), c: c || leaf }); }
      made++;
    }
    return lists.map((l, i) => ({ mid: mids[i], l })).filter((x) => x.l.length).map((x) => ({ mid: x.mid, geo: joinMeshes(x.l) }));
  }, [season]);
  useEffect(() => () => cells.forEach((c) => c.geo.dispose()), [cells]);
  useFrame(() => { if (!me || tick.current++ % 8) return; you.set(...me.current).normalize(); const c = Math.cos(98 / TR); refs.current.forEach((m, i) => { if (m && cells[i]) m.visible = cells[i].mid.dot(you) > c; }); });
  return <>{cells.map((c, i) => <mesh key={i} ref={(m) => { refs.current[i] = m; }} geometry={c.geo} material={wood} />)}</>;
};

// ---------------------------------------------------------------- clouds, all around the planet
export const Clouds: React.FC = () => {
  const g = useRef<THREE.Group>(null), me = useContext(MeCtx);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.92, emissive: '#ffffff', emissiveIntensity: 0.25 }), []);
  const list = useMemo(() => {
    const puffs: V3[] = [[0, 0, 0], [1.1, -0.2, 0.3], [-1.1, -0.25, -0.2], [0.3, 0.35, -0.4]], size = [1, 0.75, 0.7, 0.65], ball = new THREE.SphereGeometry(1, 10, 7), up = new THREE.Vector3(0, 1, 0), N = 90;
    return Array.from({ length: N }, (_, k) => { // (spread evenly around the globe)
      const y = 1 - ((k + 0.5) * 2) / N, a = k * 2.39996, w = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w), s = 2.6 + (k % 4) * 0.8;
      const base = new THREE.Matrix4().compose(n.clone().multiplyScalar(TR + 36 + (k % 5) * 2.4), new THREE.Quaternion().setFromUnitVectors(up, n), new THREE.Vector3(s, s, s));
      return { n, geo: joinMeshes(puffs.map((p, j) => ({ geo: ball, m: base.clone().multiply(new THREE.Matrix4().makeTranslation(...p).multiply(new THREE.Matrix4().makeScale(size[j] * 1.3, size[j] * 0.75, size[j]))) }))) };
    });
  }, []);
  const t = useMemo(() => ({ you: new THREE.Vector3(), q: new THREE.Quaternion(), k: 0 }), []);
  useFrame(({ clock }) => {
    if (!g.current || !me) return; g.current.rotation.y = clock.elapsedTime * 0.003; if (t.k++ % 10) return;
    t.you.set(...me.current).normalize().applyQuaternion(t.q.copy(g.current.quaternion).invert()); g.current.children.forEach((m, i) => { m.visible = list[i].n.dot(t.you) > 0.42; });
  });
  return <group ref={g}>{list.map((c, i) => <mesh key={i} geometry={c.geo} material={mat} />)}</group>;
};

// ---------------------------------------------------------------- along the highway
const Shield: React.FC = () => <group><Cyl c="#8a8a98" p={[0, 0.8, 0]} s={[0.04, 0.05, 1.6]} n={6} />{[1, -1].map((s) => <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><Box c="#1d1d24" p={[0, 1.75, 0.02]} s={[0.86, 0.96, 0.05]} /><Box c="#ffffff" p={[0, 1.75, 0.05]} s={[0.76, 0.86, 0.04]} /><Label position={[0, 1.98, 0.08]} fontSize={0.16} color="#1d1d24">ROUTE</Label><Label position={[0, 1.66, 0.08]} fontSize={0.4} color="#1d1d24">66</Label></group>)}</group>;
const StateSign: React.FC<{ text: string }> = ({ text }) => { const w = 1 + text.length * 0.19; return <group>{[-1, 1].map((s) => <Cyl key={s} c="#8a8a98" p={[s * (w / 2 - 0.3), 0.75, 0]} s={[0.05, 0.06, 1.5]} n={6} />)}<Box c="#ffffff" p={[0, 1.75, 0]} s={[w + 0.12, 0.92, 0.06]} /><Box c="#1f7a4a" p={[0, 1.75, 0]} s={[w, 0.8, 0.1]} />{[1, -1].map((s) => <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><Label position={[0, 1.75, 0.07]} fontSize={0.32} color="#ffffff">{text}</Label></group>)}</group>; };
const Pole: React.FC = () => <group><Cyl c="#7a5a40" p={[0, 1.7, 0]} s={[0.07, 0.1, 3.4]} n={6} /><Box c="#6a4a32" p={[0, 3.1, 0]} s={[0.08, 0.1, 1.3]} />{[-0.5, 0.5].map((z) => <Ball key={z} c="#7fe8d0" p={[0, 3.22, z]} s={0.07} />)}</group>;
const Field: React.FC<{ c: string; tall: number }> = ({ c, tall }) => <group>{[0, 1, 2, 3].map((i) => <Box key={i} c={c} p={[0, tall / 2, -1.5 + i]} s={[4.6, tall, 0.42]} />)}</group>;
const Cow: React.FC<{ r: number }> = ({ r }) => <group rotation={[0, r, 0]}><Ball c="#ffffff" p={[0, 0.75, 0]} s={[0.34, 0.34, 0.62]} /><Ball c="#3a2a24" p={[0.14, 0.86, 0.1]} s={[0.24, 0.2, 0.26]} />{[[-0.2, -0.36], [0.2, -0.36], [-0.2, 0.36], [0.2, 0.36]].map(([x, z], i) => <Cyl key={i} c="#ffffff" p={[x, 0.25, z]} s={[0.07, 0.07, 0.5]} n={6} />)}<Ball c="#ffffff" p={[0, 0.98, 0.72]} s={[0.17, 0.18, 0.24]} /><Ball c="#ffb3c8" p={[0, 0.92, 0.92]} s={[0.12, 0.1, 0.08]} /></group>;
const Turbine: React.FC<{ k: number }> = ({ k }) => {
  const g = useRef<THREE.Group>(null); useFrame((_, dt) => { if (g.current) g.current.rotation.z += dt * (1 + k * 0.2); });
  return <group><Cyl c="#ffffff" p={[0, 3.6, 0]} s={[0.1, 0.22, 7.2]} n={10} /><Ball c="#ffffff" p={[0, 7.2, 0.1]} s={[0.22, 0.22, 0.4]} /><Live><group ref={g} position={[0, 7.2, 0.5]}>{[0, 1, 2].map((i) => <group key={i} rotation={[0, 0, i * 2.094]}><Box c="#f4f8ff" p={[0, 1.6, 0]} s={[0.24, 3.1, 0.05]} /></group>)}</group></Live></group>;
};
const PumpJack: React.FC = () => { const g = useRef<THREE.Group>(null); useFrame(({ clock }) => { if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 1.4) * 0.28; }); return <group><Box c="#5a5a68" p={[0, 0.1, 0]} s={[2.6, 0.2, 0.8]} /><Cone c="#c8322a" p={[0, 0.9, 0]} s={[0.5, 1.7]} n={4} /><Live><group ref={g} position={[0, 1.75, 0]}><Box c="#ffd23f" s={[2.6, 0.18, 0.2]} /><Box c="#ffd23f" p={[1.35, -0.12, 0]} s={[0.3, 0.7, 0.24]} /></group></Live></group>; };

/** how far along the drive each state starts (0 = New York, 1 = Los Angeles) */
export const STATES: [number, string][] = [[0.05, 'Pennsylvania'], [0.165, 'Illinois'], [0.295, 'Missouri'], [0.405, 'Oklahoma'], [0.51, 'Texas'], [0.6, 'New Mexico'], [0.635, 'Arizona'], [0.91, 'California']];
export const HighwayScenery: React.FC = () => {
  const items = useMemo(() => {
    const out: { k: number; side: number; turn?: number; el: React.ReactNode }[] = [], L = ROUTE66.length * 0.6;
    for (let d = 8; d < L - 8; d += 9) out.push({ k: d / L, side: 3.6, el: <Pole /> }); // phone poles all the way
    STATES.forEach(([k, s]) => out.push({ k, side: -4.2, turn: 1, el: <StateSign text={s} /> }));
    [0.25, 0.36, 0.48, 0.58, 0.69, 0.81, 0.94].forEach((k) => out.push({ k, side: -3, turn: 1, el: <Shield /> }));
    [[0.14, -8], [0.18, -8], [0.25, 8], [0.27, 13], [0.29, -11], [0.245, -9]].forEach(([k, side], i) => out.push({ k, side, el: <Field c={i % 2 ? '#e0b84a' : '#6fae3a'} tall={i % 2 ? 0.55 : 0.9} /> }));
    [[0.155, 7], [0.16, 9.5], [0.4, -7], [0.41, -9], [0.52, 7], [0.53, 9]].forEach(([k, side], i) => out.push({ k, side, el: <Cow r={i * 1.3} /> }));
    [[0.485, 11], [0.5, 15], [0.515, 12], [0.59, 13], [0.605, 10]].forEach(([k, side], i) => out.push({ k, side, el: <Turbine k={i} /> }));
    [[0.425, -8.5], [0.475, -9]].forEach(([k, side]) => out.push({ k, side, el: <PumpJack /> }));
    const sites = [...Object.values(SITE_AT), ...PLACES.map((p) => [p.polar, p.az] as [number, number])].map(([p, a]) => new THREE.Vector3(...dirAt(p, a)));
    return out.map((x) => ({ ...x, at: beside66(x.k, x.side) })).filter((x) => { const n = new THREE.Vector3(...dirAt(x.at.polar, x.at.az)), room = Math.abs(x.side) > 5 ? 8 : 0; return !sites.some((s) => s.distanceTo(n) * TR < (room || 4.6)); });
  }, []);
  // in groups along the way, so only the stretch you're on gets drawn
  const parts = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ mid: dirAt(beside66((i + 0.5) / 6, 0).polar, beside66((i + 0.5) / 6, 0).az), list: items.filter((x) => Math.min(5, Math.floor(x.k * 6)) === i) })), [items]);
  return <>{parts.map((p, i) => <Near key={i} n={p.mid} d={86}><Bake>{p.list.map((x, j) => <AtSpot key={j} p={x.at.polar} a={x.at.az} rot={x.turn ? Math.PI / 2 : 0}>{x.el}</AtSpot>)}</Bake></Near>)}</>;
};
