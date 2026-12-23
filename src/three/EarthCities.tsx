// Earth's cities and the roads between them: skyscrapers, landmarks (Big Ben's clock keeps real time, the London Eye
// turns), shops you can walk into, harbors with boats, an airport for every city, the highway from New York to Los
// Angeles, and little cars driving around (they stop for you). The map itself is in data/earth.ts.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { Label } from './Label';
import { VehicleModel } from './Vehicles';
import { terrainHeight, markDir } from './Terrain';
import {
  CITIES, PLACES, ROAD_HALF, TR_EARTH as TR, BILLBOARD_SPOTS, billboardFor, cityDir, cityStreets, dirAt, roads,
  WATER_H, PIER_H, PIER_L, PIER_W, PORTS, harborOf, airports, type City, type CityLot, type Harbor, type Airport,
} from '../data/earth';
import { SURF, type Mark } from '../data/surfaces';
import { oceanTrash } from '../data/ocean';
import { GROUNDS, groundDir } from '../data/fishing';
import { movieOf } from '../data/movies';
import type { Vehicle } from '../data/universe';
import type { Season } from '../data/holidays';
import { At, AtSpot, Bake, Ball, Box, Cyl, Disc, FACE, G, InCity, Live, M, MeCtx, Near, towerMat, type V3 } from './earthKit';
import { WALK_IN } from './EarthLandmarks';
import { OUTDOOR } from './EarthSites';
import { Clouds, Forests, HighwayScenery } from './EarthWild';

// ---------------------------------------------------------------- roads
function ribbon(pts: THREE.Vector3[], half: number, lift: number, closed: boolean, dash = false) {
  const pos: number[] = [], idx: number[] = [], n = pts.length, side = new THREE.Vector3(), tan = new THREE.Vector3();
  const edge = (i: number) => {
    const p = pts[i], a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    tan.subVectors(b, a); side.crossVectors(tan, p).normalize();
    const r = TR + Math.max(0, terrainHeight(p)) + lift;
    return [p.clone().multiplyScalar(r).addScaledVector(side, half), p.clone().multiplyScalar(r).addScaledVector(side, -half)];
  };
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    if (dash && i % 3 !== 0) continue;
    const [a1, a2] = edge(i), [b1, b2] = edge((i + 1) % n), k = pos.length / 3;
    pos.push(a1.x, a1.y, a1.z, a2.x, a2.y, a2.z, b1.x, b1.y, b1.z, b2.x, b2.y, b2.z);
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const Roads: React.FC = () => {
  const list = useMemo(() => roads().map((r, i) => {
    const pts = r.pts.map((p) => new THREE.Vector3(...p)), lift = 0.05 + (i % 9) * 0.003 + (r.kind === 'street' ? 0.012 : 0); // (each a hair higher, so crossings don't flicker)
    const edge = (s: number) => pts.map((p, k, a) => { const d = a[Math.min(a.length - 1, k + 1)].clone().sub(a[Math.max(0, k - 1)]); return p.clone().addScaledVector(new THREE.Vector3().crossVectors(d, p).normalize(), (s * (ROAD_HALF - 0.12)) / TR).normalize(); });
    // long roads in pieces, so the part over the horizon isn't drawn
    const size = r.closed ? pts.length : 90, parts: { mid: V3; road: THREE.BufferGeometry; line: THREE.BufferGeometry; e1: THREE.BufferGeometry; e2: THREE.BufferGeometry }[] = [], L = edge(-1), R = edge(1);
    for (let k = 0; k < pts.length - 1; k += size) { const cutAt = (q: THREE.Vector3[]) => q.slice(Math.max(0, k - 1), Math.min(q.length, k + size + 2)), p = cutAt(pts); parts.push({ mid: p[Math.floor(p.length / 2)].toArray() as V3, road: ribbon(p, ROAD_HALF, lift, r.closed), line: ribbon(p, 0.07, lift + 0.012, r.closed, true), e1: ribbon(cutAt(L), 0.05, lift + 0.01, r.closed), e2: ribbon(cutAt(R), 0.05, lift + 0.01, r.closed) }); }
    return { id: r.id, far: r.closed ? 130 : 100, parts };
  }), []);
  const asphalt = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a4a5a', roughness: 0.9 }), []);
  return <>{list.flatMap((r) => r.parts.map((p, i) => <Near key={r.id + i} n={p.mid} d={r.far}><mesh geometry={p.road} material={asphalt} /><Bake><mesh geometry={p.line} material={M('#ffd23f')} /><mesh geometry={p.e1} material={M('#ffffff')} /><mesh geometry={p.e2} material={M('#ffffff')} /></Bake></Near>))}</>;
};

/** the city's paved ground (a round plaza that follows the planet's curve) */
const Plaza: React.FC<{ c: City }> = ({ c }) => {
  const geo = useMemo(() => {
    const rings = Math.ceil(c.r), segs = 72, R = c.r + 0.6, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= rings; i++) for (let j = 0; j < segs; j++) {
      const r = (R * i) / rings, a = (j / segs) * Math.PI * 2, d = cityDir(c, Math.cos(a) * r, Math.sin(a) * r), k = TR + 0.035;
      pos.push(d[0] * k, d[1] * k, d[2] * k);
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * segs + j, b = i * segs + ((j + 1) % segs), c2 = a + segs, d = b + segs; idx.push(a, c2, b, b, c2, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, [c]);
  return <mesh geometry={geo} material={M(c.ground)} />;
};

// ---------------------------------------------------------------- buildings
const Tower: React.FC<{ l: CityLot }> = ({ l }) => {
  const body = l.look === 'spire' ? l.h * 0.72 : l.h;
  const m = towerMat({ ...l, h: body });
  return (
    <group>
      <mesh material={m} position={[0, body / 2, 0]}><boxGeometry args={[l.w, body, l.d]} /></mesh>
      <mesh material={M(l.c2 || '#ffffff')} position={[0, body + 0.08, 0]}><boxGeometry args={[l.w + 0.15, 0.16, l.d + 0.15]} /></mesh>
      {l.look === 'spire' && <>
        <mesh material={m} position={[0, body + (l.h - body) / 2, 0]}><boxGeometry args={[l.w * 0.6, l.h - body, l.d * 0.6]} /></mesh>
        <mesh material={M(l.c2 || '#dfe6f0')} position={[0, l.h + 0.7, 0]}><coneGeometry args={[0.35, 1.4, 4]} /></mesh>
        <mesh material={G('#ff4d5a', 2.5)} position={[0, l.h + 1.5, 0]}><sphereGeometry args={[0.1, 8, 6]} /></mesh>
      </>}
      {l.look === 'brick' && <group position={[l.w * 0.22, body + 0.16, -l.d * 0.2]}>
        {[-0.25, 0.25].map((x) => <mesh key={x} material={M('#6a5040')} position={[x, 0.3, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6, 5]} /></mesh>)}
        <mesh material={M('#9a6a4a')} position={[0, 0.85, 0]}><cylinderGeometry args={[0.38, 0.38, 0.6, 12]} /></mesh>
        <mesh material={M('#6a5040')} position={[0, 1.32, 0]}><coneGeometry args={[0.42, 0.35, 12]} /></mesh>
      </group>}
      {l.look === 'glass' && <mesh material={M('#c9d2e0')} position={[-l.w * 0.2, body + 0.4, 0.1]}><boxGeometry args={[0.7, 0.5, 0.7]} /></mesh>}
    </group>
  );
};

/** a little shop front: walls, a striped awning, a door and a sign */
const ShopFront: React.FC<{ l: CityLot; sign?: string }> = ({ l, sign }) => (
  <group>
    <mesh material={M(l.c)} position={[0, l.h / 2, 0]}><boxGeometry args={[l.w, l.h, l.d]} /></mesh>
    <mesh material={M(l.c2 || '#ff5fa2')} position={[0, l.h + 0.06, 0]}><boxGeometry args={[l.w + 0.12, 0.12, l.d + 0.12]} /></mesh>
    <mesh material={M(l.c2 || '#ff5fa2')} position={[0, l.h * 0.72, l.d / 2 + 0.35]} rotation={[0.45, 0, 0]}><boxGeometry args={[l.w * 0.92, 0.06, 0.8]} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} material={M('#bfe8ff')} position={[s * l.w * 0.3, l.h * 0.42, l.d / 2 + 0.01]}><boxGeometry args={[l.w * 0.22, l.h * 0.36, 0.04]} /></mesh>)}
    <mesh material={M('#5a3a2a')} position={[0, 0.55, l.d / 2 + 0.02]}><boxGeometry args={[0.7, 1.1, 0.05]} /></mesh>
    <mesh material={G('#ffd23f', 1.2)} position={[0.22, 0.55, l.d / 2 + 0.06]}><sphereGeometry args={[0.05, 6, 6]} /></mesh>
    <Label position={[0, l.h + 0.5, l.d / 2 - 0.1]} fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{sign || `${l.emoji} ${l.name}`}</Label>
  </group>
);

const GasStation: React.FC<{ l: CityLot }> = ({ l }) => {
  const screen = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => { if (screen.current) screen.current.emissiveIntensity = 1 + Math.sin(clock.elapsedTime * 3) * 0.5; });
  const zc = l.d / 2 + 1.7;
  return (
    <group>
      <ShopFront l={l} sign={`⛽ ${l.name}`} />
      {/* the canopy over the pumps */}
      {[[-1.2, zc - 0.9], [1.2, zc - 0.9], [-1.2, zc + 0.9], [1.2, zc + 0.9]].map(([x, z], i) => <mesh key={i} material={M('#ffffff')} position={[x, 1.2, z]}><cylinderGeometry args={[0.07, 0.07, 2.4, 6]} /></mesh>)}
      <mesh material={M(l.c2 || '#2f9e57')} position={[0, 2.45, zc]}><boxGeometry args={[3.2, 0.22, 2.4]} /></mesh>
      <mesh material={G('#ffffff', 1.4)} position={[0, 2.33, zc]}><boxGeometry args={[2.6, 0.03, 1.8]} /></mesh>
      {[-0.7, 0.7].map((x) => (
        <group key={x} position={[x, 0, zc]}>
          <mesh material={M('#e8e4f4')} position={[0, 0.06, 0]}><boxGeometry args={[0.7, 0.12, 0.9]} /></mesh>
          <mesh material={M(l.c2 || '#2f9e57')} position={[0, 0.6, 0]}><boxGeometry args={[0.42, 1.0, 0.32]} /></mesh>
          <mesh position={[0, 0.85, 0.17]}><boxGeometry args={[0.28, 0.18, 0.02]} /><meshStandardMaterial ref={x < 0 ? screen : undefined} color="#3ee0b5" emissive="#3ee0b5" emissiveIntensity={1.2} toneMapped={false} /></mesh>
          <mesh material={M('#222233')} position={[0.24, 0.55, 0]}><torusGeometry args={[0.14, 0.025, 6, 12, Math.PI]} /></mesh>
        </group>
      ))}
      {/* a charger for electric cars too */}
      <group position={[1.9, 0, zc + 0.6]}><mesh material={M('#46c2ff')} position={[0, 0.5, 0]}><boxGeometry args={[0.3, 1.0, 0.3]} /></mesh><mesh material={G('#7bf0c0', 1.5)} position={[0, 0.85, 0.16]}><boxGeometry args={[0.16, 0.12, 0.02]} /></mesh></group>
    </group>
  );
};

const Cinema: React.FC<{ l: CityLot }> = ({ l }) => {
  const bulbs = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => { if (bulbs.current) bulbs.current.emissiveIntensity = 1.2 + (Math.floor(clock.elapsedTime * 4) % 2) * 1.6; });
  const mv = movieOf();
  return (
    <group>
      <ShopFront l={l} sign={`${l.emoji} ${l.name}`} />
      {/* the marquee with blinking bulbs and today's movie */}
      <mesh material={M('#22183a')} position={[0, 1.55, l.d / 2 + 0.45]}><boxGeometry args={[l.w * 0.8, 0.55, 0.12]} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[(-0.5 + i / 11) * l.w * 0.78, 1.86, l.d / 2 + 0.52]}><sphereGeometry args={[0.05, 6, 6]} /><meshStandardMaterial ref={i === 0 ? bulbs : undefined} color="#ffd23f" emissive="#ffd23f" emissiveIntensity={2} toneMapped={false} /></mesh>)}
      <Label position={[0, 1.55, l.d / 2 + 0.53]} fontSize={0.16} color="#ffd23f">{`NOW SHOWING: ${mv.poster} ${mv.title}`}</Label>
      {[-1, 1].map((s) => <group key={s} position={[s * l.w * 0.36, 0.9, l.d / 2 + 0.05]}><mesh material={M('#ffffff')}><boxGeometry args={[0.6, 0.85, 0.04]} /></mesh><Label position={[0, 0, 0.03]} fontSize={0.34}>{mv.poster}</Label></group>)}
    </group>
  );
};

const Diner: React.FC<{ l: CityLot }> = ({ l }) => {
  const sign = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (sign.current) sign.current.rotation.y += dt * 0.8; });
  return (
    <group>
      <ShopFront l={l} />
      {/* a big spinning sign on the roof */}
      <group position={[0, l.h + 1.25, -l.d * 0.15]}>
        <mesh material={M('#ffffff')} position={[0, -0.45, 0]}><cylinderGeometry args={[0.06, 0.06, 0.9, 6]} /></mesh>
        <Live><group ref={sign}><mesh material={M(l.c2 || '#ff5fa2')} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.55, 0.55, 0.12, 24]} /></mesh>
          <Label position={[0, 0, 0.07]} fontSize={0.45}>{l.emoji || '🍔'}</Label>
          <group rotation={[0, Math.PI, 0]}><Label position={[0, 0, 0.07]} fontSize={0.45}>{l.emoji || '🍔'}</Label></group></group></Live>
      </group>
      {/* tables out front */}
      {[-1, 1].map((s) => <group key={s} position={[s * (l.w / 2 - 0.1), 0, l.d / 2 + 1.0]}>
        <mesh material={M('#ffffff')} position={[0, 0.45, 0]}><cylinderGeometry args={[0.3, 0.3, 0.05, 14]} /></mesh>
        <mesh material={M('#c9c9d9')} position={[0, 0.22, 0]}><cylinderGeometry args={[0.04, 0.04, 0.45, 6]} /></mesh>
        <mesh material={M(l.c2 || '#ff5fa2')} position={[0, 1.2, 0]}><coneGeometry args={[0.6, 0.35, 12]} /></mesh>
        <mesh material={M('#ffffff')} position={[0, 0.8, 0]}><cylinderGeometry args={[0.025, 0.025, 0.75, 5]} /></mesh>
      </group>)}
    </group>
  );
};

// ---------------------------------------------------------------- landmarks
const Observatory: React.FC<{ l: CityLot }> = ({ l }) => (
  <group>
    <mesh material={M(l.c)} position={[0, 0.8, 0]}><boxGeometry args={[l.w, 1.6, l.d * 0.6]} /></mesh>
    <mesh material={M(l.c)} position={[0, 1.6, 0]}><cylinderGeometry args={[1.0, 1.0, 0.5, 24]} /></mesh>
    <mesh material={M(l.c2 || '#3a4a5a')} position={[0, 1.85, 0]}><sphereGeometry args={[1.0, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <mesh material={M('#1d1145')} position={[0, 2.35, 0.55]} rotation={[0.5, 0, 0]}><boxGeometry args={[0.28, 0.9, 0.05]} /></mesh>
    {[-1, 1].map((s) => <group key={s} position={[s * (l.w / 2 - 0.4), 1.6, 0]}><mesh material={M(l.c2 || '#3a4a5a')}><sphereGeometry args={[0.42, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></group>)}
    <Billboard position={[0, l.h + 1.0, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${l.emoji} ${l.name}`}</Label></Billboard>
  </group>
);
const BigBen: React.FC<{ l: CityLot }> = ({ l }) => {
  const hr = useRef<THREE.Group[]>([]), mn = useRef<THREE.Group[]>([]);
  useFrame(() => {
    const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60; // it keeps real time!
    hr.current.forEach((g) => g && (g.rotation.z = -(h / 12) * Math.PI * 2)); mn.current.forEach((g) => g && (g.rotation.z = -(m / 60) * Math.PI * 2));
  });
  const s = M(l.c), top = 5.6;
  return (
    <group>
      <mesh material={s} position={[0, top / 2, 0]}><boxGeometry args={[1.5, top, 1.5]} /></mesh>
      {[-0.55, 0, 0.55].map((x) => <mesh key={x} material={M('#b8944a')} position={[x, top / 2, 0.76]}><boxGeometry args={[0.08, top - 0.4, 0.04]} /></mesh>)}
      <mesh material={s} position={[0, top + 0.8, 0]}><boxGeometry args={[1.8, 1.6, 1.8]} /></mesh>
      {[0, 1, 2, 3].map((k) => (
        <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}><group position={[0, top + 0.8, 0.91]}>
          <mesh material={M('#fffbe8')}><circleGeometry args={[0.62, 28]} /></mesh>
          <mesh material={M('#2a2a3a')} position={[0, 0, 0.005]}><ringGeometry args={[0.58, 0.64, 28]} /></mesh>
          <Live><group ref={(g) => { if (g) hr.current[k] = g; }} position={[0, 0, 0.02]}><mesh material={M('#1d1d2a')} position={[0, 0.17, 0]}><boxGeometry args={[0.06, 0.34, 0.01]} /></mesh></group>
          <group ref={(g) => { if (g) mn.current[k] = g; }} position={[0, 0, 0.03]}><mesh material={M('#1d1d2a')} position={[0, 0.25, 0]}><boxGeometry args={[0.04, 0.5, 0.01]} /></mesh></group></Live>
        </group></group>
      ))}
      <mesh material={M(l.c2 || '#2f5a3a')} position={[0, top + 2.3, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.25, 1.5, 4]} /></mesh>
      <mesh material={M('#d9b56a')} position={[0, top + 3.4, 0]}><coneGeometry args={[0.12, 0.8, 6]} /></mesh>
      <Billboard position={[0, top + 4.3, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${l.emoji} ${l.name}`}</Label></Billboard>
    </group>
  );
};
const LondonEye: React.FC<{ l: CityLot }> = ({ l }) => {
  const wheel = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (wheel.current) wheel.current.rotation.z += dt * 0.12; });
  const R = 2.6, hub = R + 0.6;
  return (
    <group>
      {[-1, 1].map((s) => <mesh key={s} material={M('#ffffff')} position={[s * 0.9, hub / 2, -0.5]} rotation={[0.25, 0, s * 0.25]}><cylinderGeometry args={[0.08, 0.12, hub + 0.3, 6]} /></mesh>)}
      <Live><group ref={wheel} position={[0, hub, 0]}><Bake>
        <mesh material={M(l.c)}><torusGeometry args={[R, 0.07, 6, 48]} /></mesh>
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} material={M('#dfe6f0')} rotation={[0, 0, (i / 12) * Math.PI]}><boxGeometry args={[0.03, R * 2, 0.03]} /></mesh>)}
        {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <mesh key={'c' + i} material={M(l.c2 || '#46c2ff')} position={[Math.cos(a) * R, Math.sin(a) * R, 0.18]}><sphereGeometry args={[0.17, 10, 8]} /></mesh>; })}
        <mesh material={M('#c9d2e0')} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.4, 12]} /></mesh>
      </Bake></group></Live>
      <Billboard position={[0, hub + R + 0.8, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${l.emoji} ${l.name}`}</Label></Billboard>
    </group>
  );
};
const TokyoTower: React.FC<{ l: CityLot }> = ({ l }) => {
  const parts = [[1.5, 1.05, 2.2], [1.05, 0.7, 2.0], [0.7, 0.45, 1.8], [0.45, 0.28, 1.6], [0.28, 0.14, 1.4]];
  let y = 0;
  return (
    <group>
      {parts.map(([r1, r2, h], i) => { const yy = y; y += h; return (
        <group key={i}>
          <mesh material={M(i % 2 ? l.c2 || '#ffffff' : l.c)} position={[0, yy + h / 2, 0]} rotation={[0, Math.PI / 4, 0]}><cylinderGeometry args={[r2, r1, h, 4]} /></mesh>
          {i === 1 || i === 3 ? <mesh material={M(l.c2 || '#ffffff')} position={[0, yy + h, 0]}><boxGeometry args={[r2 * 1.6, 0.35, r2 * 1.6]} /></mesh> : null}
        </group>); })}
      <mesh material={M(l.c)} position={[0, y + 0.4, 0]}><cylinderGeometry args={[0.03, 0.06, 0.8, 5]} /></mesh>
      <mesh material={G('#ff4d5a', 2.5)} position={[0, y + 0.85, 0]}><sphereGeometry args={[0.08, 8, 6]} /></mesh>
      <Billboard position={[0, y + 1.5, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${l.emoji} ${l.name}`}</Label></Billboard>
    </group>
  );
};
const TempleGate: React.FC<{ l: CityLot }> = ({ l }) => (
  <group>
    {/* a red torii gate, and a little pagoda behind it */}
    <group position={[0, 0, 0.9]}>
      {[-0.8, 0.8].map((x) => <mesh key={x} material={M(l.c)} position={[x, 1.1, 0]}><cylinderGeometry args={[0.1, 0.12, 2.2, 10]} /></mesh>)}
      <mesh material={M(l.c2 || '#2a2a3a')} position={[0, 2.25, 0]}><boxGeometry args={[2.3, 0.16, 0.26]} /></mesh>
      <mesh material={M(l.c)} position={[0, 1.85, 0]}><boxGeometry args={[1.9, 0.12, 0.16]} /></mesh>
    </group>
    {[0, 1, 2].map((k) => <group key={k} position={[0, 0.55 + k * 0.85, -0.6]}>
      <mesh material={M('#fff1dc')}><boxGeometry args={[1.1 - k * 0.22, 0.6, 1.1 - k * 0.22]} /></mesh>
      <mesh material={M(l.c2 || '#2a2a3a')} position={[0, 0.36, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.05 - k * 0.2, 0.3, 4]} /></mesh>
    </group>)}
    <mesh material={M('#d9b56a')} position={[0, 3.25, -0.6]}><coneGeometry args={[0.06, 0.6, 6]} /></mesh>
    <Billboard position={[0, l.h + 0.4, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${l.emoji} ${l.name}`}</Label></Billboard>
  </group>
);

const Title: React.FC<{ l: CityLot }> = ({ l }) => <Billboard position={[0, l.h + 0.5, 0]}><Label fontSize={0.3} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${l.emoji} ${l.name}`}</Label></Billboard>;
/** Rio: Christ the Redeemer, arms open, on top of a rocky hill */
const Redeemer: React.FC<{ l: CityLot }> = ({ l }) => (
  <group>
    <mesh material={M(l.c2 || '#7a8a6a')} position={[0, 0.6, 0]} scale={[1, 0.8, 1]}><sphereGeometry args={[1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <mesh material={M('#d8d2c0')} position={[0, 1.55, 0]}><boxGeometry args={[0.5, 0.5, 0.5]} /></mesh>
    <mesh material={M(l.c)} position={[0, 2.6, 0]}><cylinderGeometry args={[0.22, 0.34, 1.7, 10]} /></mesh>
    <mesh material={M(l.c)} position={[0, 3.3, 0]}><boxGeometry args={[2.3, 0.2, 0.2]} /></mesh>
    <mesh material={M(l.c)} position={[0, 3.62, 0]}><sphereGeometry args={[0.2, 12, 10]} /></mesh>
    <Title l={l} />
  </group>
);
/** Cairo: the three pyramids of Giza, and the Sphinx in front */
const Pyramids: React.FC<{ l: CityLot }> = ({ l }) => (
  <group>
    {([[0, -0.3, 1.5], [-1.15, 0.6, 1.05], [1.05, 0.75, 0.8]] as const).map(([x, z, s], i) => (
      <mesh key={i} material={M(i ? l.c2 || l.c : l.c)} position={[x, s * 0.75, z]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[s * 1.05, s * 1.5, 4]} /></mesh>
    ))}
    <group position={[0.2, 0, 1.4]}>
      <mesh material={M('#d9b56a')} position={[0, 0.2, 0]}><boxGeometry args={[0.3, 0.3, 0.8]} /></mesh>
      <mesh material={M('#d9b56a')} position={[0, 0.45, 0.32]}><boxGeometry args={[0.26, 0.3, 0.26]} /></mesh>
    </group>
    <Title l={l} />
  </group>
);
/** Sydney: the Opera House's white sail roofs */
const OperaHouse: React.FC<{ l: CityLot }> = ({ l }) => (
  <group>
    <mesh material={M('#e8c9a0')} position={[0, 0.2, 0]}><boxGeometry args={[3.0, 0.4, 2.2]} /></mesh>
    {[[-0.9, 1.1, 0.9], [-0.2, 1.3, 1.1], [0.55, 1.1, 0.95], [1.15, 0.85, 0.7]].map(([x, h, w], i) => (
      <mesh key={i} material={M(l.c)} position={[x, 0.4, i % 2 ? -0.15 : 0.2]} rotation={[0, 0, -0.35]} scale={[w * 0.55, h, w * 0.9]}><sphereGeometry args={[1, 14, 10, 0, Math.PI, 0, Math.PI / 2]} /></mesh>
    ))}
    <Title l={l} />
  </group>
);
/** Antarctica: an orange science base on legs (above the snow), with a weather mast, and penguins */
const ResearchBase: React.FC<{ l: CityLot }> = ({ l }) => (
  <group>
    {[-0.7, 0.7].flatMap((x) => [-0.5, 0.5].map((z) => <mesh key={`${x}${z}`} material={M('#5a5a6a')} position={[x, 0.3, z]}><cylinderGeometry args={[0.06, 0.06, 0.6, 6]} /></mesh>))}
    <mesh material={M(l.c)} position={[0, 0.95, 0]}><boxGeometry args={[1.9, 0.75, 1.4]} /></mesh>
    <mesh material={G('#bfe8ff', 0.8)} position={[0, 1.0, 0.71]}><boxGeometry args={[1.4, 0.22, 0.02]} /></mesh>
    <mesh material={M('#ffffff')} position={[0.5, 1.6, 0]}><sphereGeometry args={[0.32, 14, 10]} /></mesh>
    <mesh material={M('#5a5a6a')} position={[-0.7, 2.0, 0]}><cylinderGeometry args={[0.03, 0.03, 1.4, 5]} /></mesh>
    <Spinner position={[-0.7, 2.7, 0]} />
    <group position={[0.9, 0, 1.2]}><Penguin /></group><group position={[1.3, 0, 0.9]} rotation={[0, 0.6, 0]}><Penguin /></group>
    <Title l={l} />
  </group>
);
/** a weather station's spinning cups (an anemometer measures wind speed) */
const Spinner: React.FC<{ position: V3 }> = ({ position }) => {
  const g = useRef<THREE.Group>(null); useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 4; });
  return <Live><group ref={g} position={position}>{[0, 1, 2].map((i) => <mesh key={i} material={M('#ff3b3b')} position={[Math.cos(i * 2.1) * 0.25, 0, Math.sin(i * 2.1) * 0.25]}><sphereGeometry args={[0.07, 8, 6]} /></mesh>)}</group></Live>;
};
const Penguin: React.FC = () => (
  <group scale={0.55}>
    <mesh material={M('#1d1d2a')} position={[0, 0.45, 0]} scale={[0.8, 1.2, 0.7]}><sphereGeometry args={[0.38, 12, 10]} /></mesh>
    <mesh material={M('#ffffff')} position={[0, 0.42, 0.14]} scale={[0.6, 1, 0.5]}><sphereGeometry args={[0.36, 12, 10]} /></mesh>
    <mesh material={M('#1d1d2a')} position={[0, 0.95, 0]}><sphereGeometry args={[0.22, 12, 10]} /></mesh>
    <mesh material={M('#ffb23f')} position={[0, 0.93, 0.22]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.06, 0.16, 6]} /></mesh>
    {[-0.12, 0.12].map((x) => <mesh key={x} material={M('#ffb23f')} position={[x, 0.03, 0.08]}><boxGeometry args={[0.12, 0.04, 0.18]} /></mesh>)}
  </group>
);
const Lot: React.FC<{ l: CityLot }> = ({ l }) => {
  if (l.k === 'tower') return <Tower l={l} />;
  if (l.k === 'gas') return <GasStation l={l} />;
  if (l.k === 'cinema') return <Cinema l={l} />;
  if (l.k === 'diner') return <Diner l={l} />;
  if (l.k === 'shop') return <ShopFront l={l} />;
  if (l.look === 'dome') return <Observatory l={l} />;
  if (l.k === 'park') return <Park l={l} />;
  const Walk = l.look && WALK_IN[l.look]; if (Walk) return <Walk l={l} />;
  if (l.look === 'clock') return <BigBen l={l} />;
  if (l.look === 'wheel') return <LondonEye l={l} />;
  if (l.look === 'tokyotower') return <TokyoTower l={l} />;
  if (l.look === 'christ') return <Redeemer l={l} />;
  if (l.look === 'pyramid') return <Pyramids l={l} />;
  if (l.look === 'opera') return <OperaHouse l={l} />;
  if (l.look === 'station') return <ResearchBase l={l} />;
  return <TempleGate l={l} />;
};

// ---------------------------------------------------------------- street things
const Tree: React.FC<{ kind: City['trees']; season?: Season }> = ({ kind, season }) => {
  if (kind === 'none') return <Penguin />;
  if (kind === 'acacia') return ( // the flat-topped trees of Africa's savanna
    <group>
      <mesh material={M('#7a5232')} position={[0, 0.8, 0]} rotation={[0, 0, 0.12]}><cylinderGeometry args={[0.07, 0.11, 1.6, 7]} /></mesh>
      <mesh material={M(season === 'winter' ? '#a8b86a' : '#6aa84a')} position={[0.15, 1.7, 0]} scale={[1, 0.28, 1]}><sphereGeometry args={[0.9, 14, 8]} /></mesh>
    </group>
  );
  if (kind === 'gum') return ( // Australian eucalyptus ("gum") trees: pale trunks, blue-green leaves
    <group>
      <mesh material={M('#e8e0d0')} position={[0, 0.8, 0]}><cylinderGeometry args={[0.07, 0.1, 1.6, 7]} /></mesh>
      <mesh material={M('#7aa88a')} position={[0, 1.75, 0]} scale={[0.8, 1, 0.8]}><sphereGeometry args={[0.6, 12, 9]} /></mesh>
    </group>
  );
  const leaf = kind === 'blossom' ? '#ffb3d1' : season === 'fall' ? '#ff9a3d' : season === 'winter' && kind !== 'palm' ? '#e8f4ff' : '#4fc46a';
  if (kind === 'palm') return (
    <group>
      <mesh material={M('#b07a4a')} position={[0.1, 1.1, 0]} rotation={[0, 0, -0.08]}><cylinderGeometry args={[0.08, 0.13, 2.2, 7]} /></mesh>
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} material={M('#2fb84f')} position={[0.18, 2.2, 0]} rotation={[0, (i / 6) * Math.PI * 2, 1.1]}><coneGeometry args={[0.16, 1.2, 4]} /></mesh>)}
    </group>
  );
  return (
    <group>
      <mesh material={M('#8a5a3a')} position={[0, 0.5, 0]}><cylinderGeometry args={[0.08, 0.11, 1.0, 7]} /></mesh>
      <mesh material={M(leaf)} position={[0, 1.35, 0]}><sphereGeometry args={[0.6, 12, 9]} /></mesh>
    </group>
  );
};
const StreetLight: React.FC = () => (
  <group>
    <mesh material={M('#3a3a4a')} position={[0, 1.2, 0]}><cylinderGeometry args={[0.04, 0.06, 2.4, 6]} /></mesh>
    <mesh material={M('#3a3a4a')} position={[0, 2.38, 0.25]}><boxGeometry args={[0.06, 0.06, 0.5]} /></mesh>
    <mesh material={G('#fff3b0', 2.2)} position={[0, 2.3, 0.48]}><sphereGeometry args={[0.1, 8, 6]} /></mesh>
  </group>
);
const Sign: React.FC<{ text: string; color: string; w?: number }> = ({ text, color, w = 3.6 }) => (
  <group>
    {[-1, 1].map((s) => <mesh key={s} material={M('#5a5a6a')} position={[s * (w / 2 - 0.2), 0.8, 0]}><cylinderGeometry args={[0.05, 0.05, 1.6, 6]} /></mesh>)}
    <mesh material={M(color)} position={[0, 1.55, 0]}><boxGeometry args={[w, 0.8, 0.08]} /></mesh>
    <Label position={[0, 1.55, 0.05]} fontSize={0.24} color="#ffffff" outlineWidth={0.04} outlineColor="#1d0b4f">{text}</Label>
    <group rotation={[0, Math.PI, 0]}><Label position={[0, 1.55, 0.05]} fontSize={0.24} color="#ffffff" outlineWidth={0.04} outlineColor="#1d0b4f">{text}</Label></group>
  </group>
);
const Board: React.FC<{ emoji: string; text: string }> = ({ emoji, text }) => (
  <group>
    {[-0.9, 0.9].map((x) => <mesh key={x} material={M('#5a5a6a')} position={[x, 1.3, 0]}><cylinderGeometry args={[0.06, 0.06, 2.6, 6]} /></mesh>)}
    <mesh material={M('#ffffff')} position={[0, 2.5, 0]}><boxGeometry args={[3.0, 1.3, 0.1]} /></mesh>
    {[1, -1].map((s) => <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
      <mesh material={M('#7c4dff')} position={[0, 2.5, 0.06]}><planeGeometry args={[2.85, 1.15]} /></mesh>
      <Label position={[0, 2.78, 0.08]} fontSize={0.36}>{emoji}</Label>
      <Label position={[0, 2.3, 0.08]} fontSize={0.15} color="#ffffff">{text}</Label>
    </group>)}
  </group>
);

const CITY_COLOR: Record<City['id'], string> = { la: '#ff7a3d', nyc: '#1f5fd6', london: '#c8102e', tokyo: '#e8452c', rio: '#2f9e57', cairo: '#c9a24f', sydney: '#1f8fd6', antarctica: '#ff7a1a' };
/** a city park: grass, paths, a pond with ducks, trees and benches */
const Park: React.FC<{ l: CityLot }> = ({ l }) => {
  const w = l.w / 2, blossom = l.name === 'Ueno Park';
  return (
    <group>
      <Box c={l.c} p={[0, 0.03, 0]} s={[l.w, 0.1, l.d]} /><Box c="#e8d8b0" p={[0, 0.05, 0]} s={[1.3, 0.1, l.d]} /><Box c="#e8d8b0" p={[0, 0.052, 0]} s={[l.w, 0.1, 1.3]} /><Disc c="#e8d8b0" p={[0, 0.107, 0]} s={1.7} />
      <Disc c="#46b0e0" p={[-w * 0.5, 0.1, -w * 0.5]} s={1.7} />{[[-0.4, 0.3], [0.5, -0.2]].map(([x, z], i) => <group key={i} position={[-w * 0.5 + x, 0.2, -w * 0.5 + z]} rotation={[0, i * 2, 0]}><Ball c="#ffffff" s={[0.14, 0.12, 0.22]} /><Ball c="#2f9e57" p={[0, 0.17, 0.16]} s={0.08} /></group>)}
      {[[0.45, -0.75], [0.8, -0.35], [0.4, 0.4], [0.8, 0.75], [-0.4, 0.8], [-0.82, 0.4], [-0.85, -0.85]].map(([x, z], i) => <group key={i} position={[x * w, 0.05, z * w]} scale={1.15}><Tree kind={blossom ? 'blossom' : 'round'} /></group>)}
      {[-1, 1].map((s) => <group key={s} position={[s * 1.3, 0.05, 1.5]}><Box c="#b07a4a" p={[0, 0.32, 0]} s={[1.1, 0.08, 0.4]} /><Box c="#b07a4a" p={[0, 0.6, -0.2]} s={[1.1, 0.35, 0.06]} /><Box c="#5a5a6a" p={[0, 0.15, 0]} s={[0.9, 0.3, 0.3]} /></group>)}
      <Billboard position={[0, 3.2, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${l.emoji} ${l.name}`}</Label></Billboard>
    </group>
  );
};
/** trees and lamps along every street (never in front of a door or in a crossing), signs, crosswalks and billboards */
const CityDecor: React.FC<{ c: City; season?: Season }> = ({ c, season }) => {
  const day = Math.floor(Date.now() / 86400000), big = c.r > 20, color = CITY_COLOR[c.id], welcome = `${c.emoji} Welcome to ${c.name}!`, sw = Math.min(4.4, 1.2 + welcome.length * 0.13);
  const spots = useMemo(() => {
    const out: { x: number; z: number; rot: number }[] = [], streets = cityStreets(c), OFF = ROAD_HALF + 0.75, boards = big ? BILLBOARD_SPOTS : [];
    for (const s of streets) for (const side of [-1, 1]) for (let a = s.from + 1.6; a < s.to - 1; a += big ? 4.4 : 3.6) {
      const x = s.axis === 'x' ? a : s.at + side * OFF, z = s.axis === 'x' ? s.at + side * OFF : a;
      if (streets.some((q) => q !== s && Math.abs((q.axis === 'x' ? z : x) - q.at) < OFF - 0.1 && (q.axis === 'x' ? x : z) > q.from - 1 && (q.axis === 'x' ? x : z) < q.to + 1)) continue; // in a crossing
      if (c.lots.some((l) => { const turned = l.face === 'e' || l.face === 'w', hw = (turned ? l.d : l.w) / 2, hd = (turned ? l.w : l.d) / 2, dx = Math.abs(x - l.x) - hw, dz = Math.abs(z - l.z) - hd, front = l.face === 'n' || l.face === 's' ? Math.abs(x - l.x) : Math.abs(z - l.z); return (dx < 0.9 && dz < 0.9) || (l.k !== 'tower' && l.k !== 'park' && front < (l.k === 'gas' ? 2.8 : 1.7) && dx < 6 && dz < 6); })) continue; // a building, or somebody's front door
      if (boards.some((b) => Math.hypot(b.x - x, b.z - z) < 2.6) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 2.4)) continue;
      out.push({ x, z, rot: s.axis === 'x' ? (side > 0 ? 0 : Math.PI) : side > 0 ? -Math.PI / 2 : Math.PI / 2 });
    }
    return out;
  }, [c, big]);
  const b0 = billboardFor(CITIES.indexOf(c) * 2, day), out = c.r + 0.6, off = ROAD_HALF + 0.5 + sw / 2;
  return (
    <>
      {spots.map((s, i) => <InCity key={i} c={c} x={s.x} z={s.z} rot={i % 3 === 1 ? s.rot : 0}>{i % 3 === 1 ? <StreetLight /> : <Tree kind={c.trees} season={season} />}</InCity>)}
      {c.harbor !== 'e' && <InCity c={c} x={out} z={off} rot={Math.PI / 2}><Sign text={welcome} color={color} w={sw} /></InCity>}
      {c.harbor !== 'w' && <InCity c={c} x={-out} z={-off} rot={-Math.PI / 2}><Sign text={welcome} color={color} w={sw} /></InCity>}
      {c.harbor !== 'n' && <InCity c={c} x={-off} z={out} rot={Math.PI}><Sign text={welcome} color={color} w={sw} /></InCity>}
      {big ? BILLBOARD_SPOTS.map((b, i) => { const t = billboardFor(i + CITIES.indexOf(c) * 2, day); return <InCity key={'b' + i} c={c} x={b.x} z={b.z} rot={FACE[b.face]}><Board emoji={t.emoji} text={t.text} /></InCity>; })
        : <InCity c={c} x={c.harbor === 'n' ? 3.6 : 3.4} z={(c.harbor === 'n' ? -1 : 1) * out} rot={c.harbor === 'n' ? 0 : Math.PI}><Board emoji={b0.emoji} text={b0.text} /></InCity>}
      {/* crosswalk stripes where the streets meet */}
      {[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].flatMap((k) => [[s * 2.1, -1 + k * 0.5, 0], [-1 + k * 0.5, s * 2.1, 1]].map(([x, z, q]) => <InCity key={`cw${s}${k}${q}`} c={c} x={x} z={z} lift={0.1} rot={q ? Math.PI / 2 : 0}><mesh material={M('#ffffff')} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.7, 0.25]} /></mesh></InCity>)))}
    </>
  );
};

// ---------------------------------------------------------------- traffic (cars stop when you're in the way)
const CAR_COLORS: [string, string][] = [['#ff5f7a', '#ffffff'], ['#46c2ff', '#ffffff'], ['#ffd23f', '#222222'], ['#7bdc5a', '#ffffff'], ['#b07cff', '#ffd23f'], ['#ff9a3d', '#ffffff'], ['#ffffff', '#46c2ff'], ['#c8102e', '#ffd23f']];
type Lane = { pts: THREE.Vector3[]; step: number /* world units between points */; closed: boolean };
type Car = { lane: Lane; s: number; dir: 1 | -1; speed: number; v: Vehicle };
/** where the cars drive: the highways (right through the city at each end), the Beltway and the big cities' streets */
function lanes(): { lane: Lane; cars: number; speed: number }[] {
  const all = new Map(roads().map((r) => [r.id, r.pts.map((p) => new THREE.Vector3(...p))])), get = (id: string) => all.get(id)!, back = (id: string) => [...get(id)].reverse();
  const lane = (pts: THREE.Vector3[], closed = false): Lane => ({ pts, closed, step: pts.reduce((s, p, i) => (i ? s + p.distanceTo(pts[i - 1]) : 0), 0) * TR / (pts.length - 1) });
  return [
    { lane: lane([...back('nyc-0'), ...get('route66').slice(1), ...back('la-0').slice(1)]), cars: 12, speed: 6 },
    { lane: lane([...get('london-0'), ...get('eurasia').slice(1), ...get('tokyo-0').slice(1)]), cars: 10, speed: 6 },
    { lane: lane(get('belt'), true), cars: 4, speed: 2.8 },
    ...CITIES.filter((c) => c.ring).flatMap((c) => [1, 2, 3].map((i) => ({ lane: lane(get(`${c.id}-${i}`)), cars: i === 1 ? 2 : 1, speed: 3 }))),
  ];
}
const Traffic: React.FC<{ me: React.MutableRefObject<V3> }> = ({ me }) => {
  const cars = useMemo<Car[]>(() => { let k = 0; return lanes().flatMap(({ lane, cars: n, speed }) => Array.from({ length: n }, (_, i): Car => { const [c, c2] = CAR_COLORS[k % CAR_COLORS.length]; k++; return { lane, s: ((i + 0.5) / n) * (lane.pts.length - 1), dir: i % 2 ? -1 : 1, speed: speed * (0.85 + (k % 3) * 0.12), v: { id: `traffic-${k}`, name: 'Car', emoji: '🚗', model: k % 5 === 4 ? 'scooter' : 'car', price: 0, speed: 1, what: '', c, c2 } }; })); }, []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), q: new THREE.Vector3(), f: new THREE.Vector3(), e: new THREE.Vector3(), m: new THREE.Matrix4(), you: new THREE.Vector3(), to: new THREE.Vector3() }), []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw), t = tmp; t.you.set(...me.current).normalize();
    cars.forEach((c, i) => {
      const g = refs.current[i]; if (!g) return;
      const { pts, step, closed } = c.lane, last = pts.length - (closed ? 0 : 1), go = (c.speed * dt * c.dir) / step;
      const k = Math.min(pts.length - 1, Math.floor(c.s)), a = pts[k], b = pts[closed ? (k + 1) % pts.length : Math.min(pts.length - 1, k + 1)];
      const near = a.dot(t.you) > Math.cos(80 / TR); g.visible = near;
      let blocked = false;
      if (near) {
        t.p.copy(a).lerp(b, c.s - k).normalize(); if (k < pts.length - 1 || closed) t.f.subVectors(b, a); else t.f.subVectors(a, pts[k - 1]); t.f.multiplyScalar(c.dir).addScaledVector(t.p, -t.f.dot(t.p)).normalize();
        t.e.crossVectors(t.p, t.f).normalize(); t.q.copy(t.p).addScaledVector(t.e, -0.75 / TR).normalize(); // (cars keep to the right)
        t.to.subVectors(t.you, t.q).multiplyScalar(TR); const ahead = t.to.dot(t.f), side = Math.abs(t.to.dot(t.e)); blocked = ahead > 0 && ahead < 4 && side < 1.2; // you're in front of me
        t.m.makeBasis(t.e, t.q, t.f); g.quaternion.setFromRotationMatrix(t.m); g.position.copy(t.q).multiplyScalar(TR + 0.09);
      }
      if (blocked) return;
      c.s += go; if (closed) c.s = (c.s + pts.length) % pts.length; else if (c.s > last - 0.01 || c.s < 0) { c.s = Math.max(0, Math.min(last - 0.01, c.s)); c.dir = (c.dir * -1) as 1 | -1; } // turn around at the end
    });
  });
  return <>{cars.map((c, i) => <group key={i} ref={(g) => { refs.current[i] = g; }} visible={false}><group scale={0.85}><VehicleModel v={c.v} /></group></group>)}</>;
};

// ---------------------------------------------------------------- the oceans: a smooth sheet of water that comes along with you (past the horizon you can't see it anyway)
const Sea: React.FC<{ me: React.MutableRefObject<V3> }> = ({ me }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a86d8', transparent: true, opacity: 0.84, roughness: 0.15, metalness: 0.1 }), []);
  const g = useRef<THREE.Mesh>(null), t = useMemo(() => ({ n: new THREE.Vector3(), y: new THREE.Vector3(0, 1, 0) }), []);
  useFrame(({ clock }) => { if (!g.current) return; g.current.quaternion.setFromUnitVectors(t.y, t.n.set(...me.current).normalize()); g.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 0.8) * 0.0001); }); // (a gentle swell)
  return <mesh ref={g} material={mat} frustumCulled={false}><sphereGeometry args={[TR + WATER_H, 110, 48, 0, Math.PI * 2, 0, 124 / TR]} /></mesh>;
};
/** a red and white buoy bobbing on the water, with a sign on top */
const Buoy: React.FC<{ text?: string; color?: string }> = ({ text, color = '#ff3b3b' }) => {
  const g = useRef<THREE.Group>(null); useFrame(({ clock }) => { if (g.current) { g.current.position.y = Math.sin(clock.elapsedTime * 1.6) * 0.06; g.current.rotation.z = Math.sin(clock.elapsedTime * 1.1) * 0.08; } });
  return (
    <Live><group ref={g}>
      <mesh material={M(color)} position={[0, 0.15, 0]}><cylinderGeometry args={[0.28, 0.35, 0.45, 12]} /></mesh>
      <mesh material={M('#ffffff')} position={[0, 0.5, 0]}><cylinderGeometry args={[0.18, 0.26, 0.3, 12]} /></mesh>
      <mesh material={G('#fff3b0', 2)} position={[0, 0.75, 0]}><sphereGeometry args={[0.09, 8, 6]} /></mesh>
      {text && <Billboard position={[0, 1.4, 0]}><Label fontSize={0.26} color="#ffffff" outlineWidth={0.05} outlineColor="#0b2a4f">{text}</Label></Billboard>}
    </group></Live>
  );
};

// ---------------------------------------------------------------- harbors: a road down to the sea, a wooden pier, a lighthouse, a ferry and a recycling bin
const InHarbor: React.FC<{ h: Harbor; along: number /* out from the coast */; side?: number; turn?: number; children: React.ReactNode }> = ({ h, along, side = 0, turn = 0, children }) => {
  const [hx, hz] = h.out, a = h.coast + along; // (side + is the boats' side)
  return <InCity c={h.city} x={hx * a + hz * side} z={hz * a - hx * side} rot={Math.atan2(hx, -hz) + turn}>{children}</InCity>;
};
const HarborPier: React.FC<{ h: Harbor }> = ({ h }) => {
  const c = h.city, L = PIER_L + 1.8, deckY = PIER_H - WATER_H, W = PIER_W;
  const ferry: Vehicle = useMemo(() => ({ id: 'ferry', name: 'Ferry', emoji: '⛴️', model: 'boat', price: 0, speed: 1, what: '', c: '#ffffff', c2: '#c8102e' }), []), sail: Vehicle = useMemo(() => ({ id: 'moored', name: 'Sailboat', emoji: '⛵', model: 'sailboat', price: 0, speed: 1, what: '', c: '#ffffff', c2: '#46c2ff' }), []);
  return (
    <>
      <Bake>
        <InHarbor h={h} along={PIER_L / 2 - 0.7}>
          <Box c="#b07a4a" p={[0, deckY - 0.06, 0]} s={[W * 2, 0.12, L]} />{Array.from({ length: 11 }, (_, i) => <Box key={i} c="#9a6a3e" p={[0, deckY + 0.003, -L / 2 + 0.5 + i]} s={[W * 2, 0.012, 0.05]} />)}
          {[-1, -0.33, 0.33, 1].flatMap((k) => [-1, 1].map((x) => <Cyl key={`${x}${k}`} c="#6a4a2a" p={[x * (W - 0.08), deckY - 0.35, k * (L / 2 - 0.4)]} s={[0.11, 0.11, 1.7]} n={7} />))}
          {/* the boats' side: ladder posts with a light where your boat waits */}
          {[0.6, 3.4].map((z) => <group key={z}><Cyl c="#ffffff" p={[-W + 0.08, deckY + 0.35, z]} s={[0.06, 0.06, 0.8]} n={6} /><Ball c="#7bf0c0" g={2} p={[-W + 0.08, deckY + 0.8, z]} s={0.1} /></group>)}
        </InHarbor>
        {/* the lighthouse, out past the end of the pier */}
        <InHarbor h={h} along={PIER_L + 1.4} side={-2.6}><Cyl c="#8a8a98" p={[0, 0.1, 0]} s={[1.0, 1.4, 0.7]} n={9} /><Cyl c="#ffffff" p={[0, 1.4, 0]} s={[0.55, 0.7, 2]} n={14} /><Cyl c="#ff3b3b" p={[0, 2.95, 0]} s={[0.46, 0.55, 1.1]} n={14} /><Cyl c="#ffffff" p={[0, 4, 0]} s={[0.4, 0.46, 1]} n={14} /><Cyl c="#3a3a48" p={[0, 4.55, 0]} s={[0.6, 0.6, 0.1]} n={14} /><Ball c="#fff3b0" g={2.6} p={[0, 4.9, 0]} s={0.32} /><mesh material={M('#ff3b3b')} position={[0, 5.4, 0]}><coneGeometry args={[0.5, 0.55, 14]} /></mesh></InHarbor>
        {/* the boat shop */}
        <InHarbor h={h} along={-3} side={5} turn={Math.PI / 2}><Box c="#46c2ff" p={[0, 1, 0]} s={[2.8, 2, 2]} /><Box c="#ffffff" p={[0, 2.08, 0]} s={[3.1, 0.18, 2.3]} /><Box c="#1d3a6a" p={[0, 0.75, 1.02]} s={[0.8, 1.5, 0.05]} />{[-1, 1].map((x) => <Box key={x} c="#dff4ff" p={[x, 1.15, 1.02]} s={[0.6, 0.7, 0.05]} />)}<Billboard position={[0, 2.8, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#0b2a4f">🚤 Boats</Label></Billboard></InHarbor>
        <InHarbor h={h} along={-3.4} side={2.6} turn={Math.PI}><Sign text={`⚓ ${c.name} Harbor`} color="#1f5fd6" w={Math.min(4, 1.4 + c.name.length * 0.14)} /></InHarbor>
        <InHarbor h={h} along={-1.6} side={-3.4}><RecycleBin /></InHarbor>
      </Bake>
      <InHarbor h={h} along={4.6} side={-3.2}><Bob><VehicleModel v={ferry} /></Bob></InHarbor>
      <InHarbor h={h} along={1.6} side={-3.4}><Bob><group scale={0.8}><VehicleModel v={sail} /></group></Bob></InHarbor>
      <InHarbor h={h} along={16}><Buoy /></InHarbor>
    </>
  );
};
const Bob: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const g = useRef<THREE.Group>(null); useFrame(({ clock }) => { if (g.current) { g.current.position.y = Math.sin(clock.elapsedTime * 1.3) * 0.05; g.current.rotation.z = Math.sin(clock.elapsedTime * 0.9) * 0.04; } });
  return <group ref={g}>{children}</group>;
};
/** a recycling bin at every harbor: bring your ocean trash here */
const RecycleBin: React.FC = () => (
  <group>
    <mesh material={M('#2f9e57')} position={[0, 0.45, 0]}><boxGeometry args={[0.9, 0.9, 0.7]} /></mesh>
    <mesh material={M('#7bdc5a')} position={[0, 0.95, 0]}><boxGeometry args={[0.95, 0.1, 0.75]} /></mesh>
    <Billboard position={[0, 1.55, 0]}><Label fontSize={0.26} color="#ffffff" outlineWidth={0.05} outlineColor="#0b3a1f">♻️ Recycle here</Label></Billboard>
  </group>
);

// ---------------------------------------------------------------- airports: a runway, a terminal, a control tower, a hangar and a windsock
const InAirport: React.FC<{ a: Airport; x: number; z: number; rot?: number; lift?: number; children: React.ReactNode }> = ({ a, x, z, rot, lift, children }) => {
  const n = useMemo(() => a.at(x, z), [a, x, z]);
  return <At n={n} east={a.e} rot={rot} lift={lift}>{children}</At>;
};
const AirportView: React.FC<{ a: Airport }> = ({ a }) => {
  const ice = !!a.small, k = a.k, half = 0.7 * k;
  const g = useMemo(() => {
    const line = (x0: number, z0: number, x1: number, z1: number) => { const N = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2)); return Array.from({ length: N + 1 }, (_, i) => new THREE.Vector3(...a.at(x0 + ((x1 - x0) * i) / N, z0 + ((z1 - z0) * i) / N))); };
    return { run: ribbon(line(-a.half, 0, a.half, 0), half, 0.045, false), dash: ribbon(line(-a.half, 0, a.half, 0), 0.05 * k, 0.057, false, true), apron: ribbon(line(-a.half * 0.8, half + 1.1, a.half * 0.8, half + 1.1), 1.2, 0.04, false) };
  }, [a, half, k]);
  const planes = useMemo<Vehicle[]>(() => [['#ffffff', '#46c2ff'], ['#ffffff', '#ff5f5f']].map(([c, c2], i) => ({ id: `parked-plane-${i}`, name: 'Plane', emoji: '🛩️', model: 'plane', price: 0, speed: 1, what: '', c, c2 })), []);
  const sock = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (sock.current) sock.current.rotation.y = 0.4 + Math.sin(clock.elapsedTime * 0.7) * 0.5; });
  const N = Math.round(a.half) * 2, door = a.small ? 1.3 : 4.5; // (the terminal stands between the runway and the front doors on the road side)
  return (
    <>
      <mesh geometry={g.run} material={M(ice && a.id === 'ap-an' ? '#d8e8f4' : '#3a3a48')} />{!ice && <mesh geometry={g.apron} material={M('#8a8a98')} />}
      <mesh geometry={g.dash} material={M(a.id === 'ap-an' ? '#ff7a1a' : '#ffffff')} />
      <Bake>
        {Array.from({ length: N + 1 }, (_, i) => -a.half + (i * a.half * 2) / N).flatMap((x) => [-1, 1].map((s) => <InAirport key={`${x}${s}`} a={a} x={x} z={s * (half + 0.06)}><Ball c={s > 0 ? '#7fe8ff' : '#ffd23f'} g={2} p={[0, 0.08, 0]} s={0.07} /></InAirport>))}
        {/* the control tower */}
        <InAirport a={a} x={a.half - (ice ? 0.6 : 1.6)} z={door}><group scale={k}>
          <Cyl c="#e8e8f0" p={[0, 1.0, 0]} s={[0.2, 0.28, 2.0]} n={10} /><Cyl c="#bfe8ff" g={0.9} p={[0, 2.2, 0]} s={[0.45, 0.35, 0.45]} n={10} /><Cyl c="#3a3a48" p={[0, 2.5, 0]} s={[0.5, 0.5, 0.08]} n={10} /><Spinner position={[0, 2.75, 0]} />
        </group></InAirport>
        {/* the terminal (or a little hut) */}
        <InAirport a={a} x={0} z={door}><group scale={ice ? 1 : 1.6}>
          <Box c={a.id === 'ap-an' ? '#ff7a1a' : '#ffffff'} p={[0, ice ? 0.4 : 0.6, 0]} s={[ice ? 1.2 : 3.4, ice ? 0.8 : 1.2, ice ? 0.8 : 1.2]} />
          {!ice && <><mesh material={M('#46c2ff')} position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.4, 1, 1]}><cylinderGeometry args={[0.75, 0.75, 3.6, 18, 1, false, 0, Math.PI]} /></mesh>{[-1, 1].map((s) => <Box key={s} c="#bfe8ff" g={0.7} p={[0, 0.72, s * 0.61]} s={[3.1, 0.42, 0.02]} />)}<Box c="#1d3a6a" p={[0, 0.34, 0.62]} s={[0.7, 0.68, 0.04]} /></>}
          <Billboard position={[0, ice ? 1.45 : 2.1, 0]}><Label fontSize={0.3} color="#ffffff" outlineWidth={0.06} outlineColor="#0b2a4f">{`✈️ ${a.name}`}</Label></Billboard>
        </group></InAirport>
        {!ice && <InAirport a={a} x={-a.half + 1.8} z={4.6}><mesh material={M('#b8c0cc')} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.6, 1.6, 2.8, 16, 1, false, 0, Math.PI]} /></mesh></InAirport>}
      </Bake>
      {(ice ? [[1.3, 1.25]] : [[4, 2.5], [-3.6, 2.5]]).map(([x, z], i) => <InAirport key={i} a={a} x={x} z={z} rot={Math.PI / 2}><group scale={ice ? 0.75 : 1.15}><VehicleModel v={planes[i]} /></group></InAirport>)}
      <InAirport a={a} x={-a.half + 0.2} z={-half - 0.5}>
        <mesh material={M('#5a5a6a')} position={[0, 0.7, 0]}><cylinderGeometry args={[0.03, 0.03, 1.4, 5]} /></mesh>
        <mesh ref={sock} material={M('#ff7a1a')} position={[0, 1.3, 0]}><coneGeometry args={[0.12, 0.6, 8, 1, true]} /></mesh>
      </InAirport>
    </>
  );
};

// ---------------------------------------------------------------- Earth science spots (what the planet is like, and the damage people have done)
const STUMP = '#8a5a3a';
const SiteView: React.FC<{ m: Mark }> = ({ m }) => {
  const smoke = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (smoke.current) smoke.current.children.forEach((c, i) => { const t = (clock.elapsedTime * 0.35 + i / 4) % 1; c.position.y = 3.4 + t * 2.4; c.scale.setScalar(0.3 + t * 0.7); ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - t); }); });
  const label = <Billboard position={[0, m.look === 'volcano' ? 4.4 : 2.6, 0]}><Label fontSize={0.3} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${m.emoji || '🔬'} ${m.name}`}</Label></Billboard>;
  const Out = m.look && OUTDOOR[m.look]; if (Out) return <AtSpot p={m.polar} a={m.az} rot={m.look === 'cadillac' || m.look === 'wigwam' ? Math.PI : 0}><Bake><Out /></Bake></AtSpot>;
  let body: React.ReactNode = null;
  switch (m.look) {
    case 'amazon': body = <>
      {[[0, -1.4], [1.3, -0.6], [-1.4, -0.4], [0.6, 0.9], [-0.7, 1.4], [1.8, 1.2]].map(([x, z], i) => <group key={i} position={[x, 0, z]}>
        <mesh material={M('#6a4a2a')} position={[0, 1.0, 0]}><cylinderGeometry args={[0.1, 0.16, 2.0, 7]} /></mesh>
        <mesh material={M(i % 2 ? '#1f7a3a' : '#2f9e57')} position={[0, 2.2, 0]} scale={[1, 0.7, 1]}><sphereGeometry args={[0.9, 12, 9]} /></mesh>
      </group>)}
      {[[-1.6, -1.8], [-2.2, -0.9], [2.3, -1.6], [-0.5, -2.4]].map(([x, z], i) => <mesh key={'s' + i} material={M(STUMP)} position={[x, 0.15, z]}><cylinderGeometry args={[0.18, 0.22, 0.3, 8]} /></mesh>)}
      <mesh material={M('#ff3b3b')} position={[-0.4, 2.6, -1.4]}><sphereGeometry args={[0.12, 8, 6]} /></mesh>{/* a scarlet macaw */}
    </>; break;
    case 'sahara': body = <>
      {[[0, 0, 2.2], [2.4, 1.2, 1.5], [-2.2, 1.6, 1.7]].map(([x, z, r], i) => <mesh key={i} material={M('#f0d08a')} position={[x, 0, z]} scale={[1, 0.35, 0.7]}><sphereGeometry args={[r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>)}
      <group position={[0.2, 0.75, -1.6]}>{/* a camel: its hump stores fat, not water! */}
        <mesh material={M('#c8945a')} scale={[0.5, 0.4, 0.9]}><sphereGeometry args={[0.6, 12, 9]} /></mesh>
        <mesh material={M('#c8945a')} position={[0, 0.3, 0]}><sphereGeometry args={[0.28, 10, 8]} /></mesh>
        <mesh material={M('#c8945a')} position={[0, 0.35, 0.6]} rotation={[0.5, 0, 0]}><cylinderGeometry args={[0.08, 0.1, 0.6, 6]} /></mesh>
        <mesh material={M('#c8945a')} position={[0, 0.62, 0.78]}><boxGeometry args={[0.16, 0.16, 0.3]} /></mesh>
        {[[-0.18, -0.35], [0.18, -0.35], [-0.18, 0.35], [0.18, 0.35]].map(([x, z], i) => <mesh key={i} material={M('#b07a4a')} position={[x, -0.45, z]}><cylinderGeometry args={[0.05, 0.05, 0.6, 5]} /></mesh>)}
      </group>
    </>; break;
    case 'volcano': body = <>
      <mesh material={M('#5a4a42')} position={[0, 1.6, 0]}><cylinderGeometry args={[0.6, 2.4, 3.2, 14, 1, true]} /></mesh>
      <mesh material={G('#ff5a1a', 2.2)} position={[0, 3.15, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.6, 14]} /></mesh>
      {[0, 1.2, 2.4].map((r) => <mesh key={r} material={G('#ff7a1a', 1.6)} position={[Math.sin(r) * 0.9, 1.6, Math.cos(r) * 1.2]} rotation={[0, r, 0.4]}><boxGeometry args={[0.12, 2.6, 0.05]} /></mesh>)}
      <group ref={smoke}>{[0, 1, 2, 3].map((i) => <mesh key={i}><sphereGeometry args={[0.6, 10, 8]} /><meshBasicMaterial color="#9a9aa8" transparent opacity={0.4} depthWrite={false} /></mesh>)}</group>
    </>; break;
    case 'ice': body = <>
      {[[0, -1, 1.6, 1.2], [1.6, 0.2, 1.1, 0.9], [-1.5, 0.4, 1.3, 1.0]].map(([x, z, w, h], i) => <mesh key={i} material={M(i ? '#dff1ff' : '#bfe0ff')} position={[x, h / 2, z]}><boxGeometry args={[w, h, w * 0.9]} /></mesh>)}
      <mesh material={M('#5ab8ff')} position={[0.3, 0.03, 1.4]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.9, 16]} /></mesh>{/* meltwater */}
      {[[1.2, 1.6], [-0.8, 1.9], [2.0, 1.2]].map(([x, z], i) => <group key={i} position={[x, 0, z]} rotation={[0, i, 0]}><Penguin /></group>)}
    </>; break;
    case 'pangaea': body = <>
      <Board emoji="🧩" text="All the continents were once one: Pangaea!" />
      {(['#ff7a3d', '#46c2ff', '#7bdc5a', '#ffd23f', '#b07cff', '#ff5fa2', '#ffffff'] as const).map((c, i) => <mesh key={i} material={M(c)} position={[Math.cos(i * 0.9) * (0.4 + (i % 3) * 0.25), 0.1, 1.3 + Math.sin(i * 0.9) * 0.45]} rotation={[0, i, 0]}><cylinderGeometry args={[0.22 + (i % 2) * 0.08, 0.22 + (i % 2) * 0.08, 0.14, 5]} /></mesh>)}
    </>; break;
    case 'layers': body = <group position={[0, 1.4, 0]}>
      <mesh material={M('#ffd23f')}><sphereGeometry args={[0.35, 16, 12]} /></mesh>{/* the inner core (solid metal) */}
      <mesh material={M('#ff9a3d')}><sphereGeometry args={[0.6, 20, 14, 0, Math.PI * 1.5]} /></mesh>{/* the outer core (liquid metal) */}
      <mesh material={M('#e8452c')}><sphereGeometry args={[0.95, 24, 16, 0, Math.PI * 1.5]} /></mesh>{/* the mantle */}
      <mesh material={M('#6fd06a')}><sphereGeometry args={[1.02, 24, 16, 0, Math.PI * 1.5]} /></mesh>{/* the crust (thin, like a peach skin) */}
      <mesh material={M('#8a8aa0')} position={[0, -1.15, 0]}><cylinderGeometry args={[0.35, 0.5, 0.5, 10]} /></mesh>
    </group>; break;
    case 'reef': body = <>
      {Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, r = 0.4 + (i % 5) * 0.4, bleached = i % 4 === 0; return <mesh key={i} material={M(bleached ? '#f4f0e8' : ['#ff5fa2', '#ff9a3d', '#b07cff', '#ffd23f'][i % 4])} position={[Math.cos(a) * r, -0.08, Math.sin(a) * r]}><coneGeometry args={[0.16, 0.5, 6]} /></mesh>; })}
      <group position={[0, 0, -1.2]}><Buoy text="🪸 Coral reef" color="#ff5fa2" /></group>
    </>; break;
    case 'patch': body = <group position={[0, 0, 0]}><Buoy text="🗑️ Garbage Patch" color="#ffd23f" /></group>; break;
    case 'arctic': body = <>
      {[[0, 0, 1.6], [2.4, 1.1, 0.9], [-2.0, 1.6, 1.1], [1.0, -2.2, 0.7]].map(([x, z, r], i) => <mesh key={i} material={M('#f4faff')} position={[x, 0.05, z]}><cylinderGeometry args={[r, r * 1.1, 0.22, 9]} /></mesh>)}
      <group position={[0.1, 0.16, 0.1]}>{/* a polar bear (it hunts seals from the sea ice) */}
        <mesh material={M('#fbf8ee')} position={[0, 0.45, 0]} scale={[0.55, 0.5, 1]}><sphereGeometry args={[0.6, 12, 9]} /></mesh>
        <mesh material={M('#fbf8ee')} position={[0, 0.6, 0.6]}><sphereGeometry args={[0.24, 10, 8]} /></mesh>
        <mesh material={M('#1d1d1d')} position={[0, 0.58, 0.84]}><sphereGeometry args={[0.05, 6, 5]} /></mesh>
        {[[-0.2, -0.35], [0.2, -0.35], [-0.2, 0.35], [0.2, 0.35]].map(([x, z], i) => <mesh key={i} material={M('#fbf8ee')} position={[x, 0.15, z]}><cylinderGeometry args={[0.09, 0.09, 0.32, 6]} /></mesh>)}
      </group>
    </>; break;
    case 'trench': body = <>
      <mesh material={M('#0b2a5a')} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.8, 2.4, 32]} /></mesh>
      <Buoy text="🌊 11 km deep down here!" color="#46c2ff" />
    </>; break;
  }
  return <AtSpot p={m.polar} a={m.az}><Bake>{body}</Bake>{m.look !== 'patch' && m.look !== 'trench' && m.look !== 'reef' && label}</AtSpot>;
};

// ---------------------------------------------------------------- trash floating in the oceans (scoop it up with a boat, recycle it)
const TrashPiece: React.FC<{ id: string }> = ({ id }) => {
  switch (id) {
    case 'o-bottle': return <group rotation={[0, 0, Math.PI / 2]}><mesh material={G('#9fdcff', 0.3)}><cylinderGeometry args={[0.12, 0.12, 0.45, 10]} /></mesh><mesh material={M('#1f5fd6')} position={[0, 0.27, 0]}><cylinderGeometry args={[0.06, 0.06, 0.08, 8]} /></mesh></group>;
    case 'o-bag': return <mesh material={M('#f4f4fa')} scale={[1, 0.3, 0.8]}><sphereGeometry args={[0.3, 10, 8]} /></mesh>;
    case 'o-can': return <mesh material={M('#e8202a')} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, 0.26, 10]} /></mesh>;
    case 'o-net': return <mesh material={M('#3a7a5a')} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.38, 0.06, 6, 16]} /></mesh>;
    case 'o-straw': return <mesh material={M('#ff5fa2')} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 0.5, 6]} /></mesh>;
    case 'o-cap': return <mesh material={M('#e8202a')}><cylinderGeometry args={[0.1, 0.1, 0.07, 10]} /></mesh>;
    case 'o-wrapper': return <mesh material={M('#ffd23f')}><boxGeometry args={[0.35, 0.03, 0.22]} /></mesh>;
    case 'o-tire': return <mesh material={M('#1d1d24')} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.28, 0.1, 8, 16]} /></mesh>;
    case 'o-flipflop': return <mesh material={M('#46c2ff')} scale={[0.5, 0.12, 1]}><sphereGeometry args={[0.3, 10, 6]} /></mesh>;
    case 'o-duck': return <group><mesh material={M('#ffd23f')} scale={[1, 0.8, 1.2]}><sphereGeometry args={[0.2, 10, 8]} /></mesh><mesh material={M('#ffd23f')} position={[0, 0.2, 0.15]}><sphereGeometry args={[0.12, 10, 8]} /></mesh><mesh material={M('#ff7a1a')} position={[0, 0.18, 0.28]}><boxGeometry args={[0.1, 0.04, 0.1]} /></mesh></group>;
    case 'o-glass': return <mesh material={G('#3fae5a', 0.2)} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.12, 0.42, 10]} /></mesh>;
    default: return <group>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} material={M(['#ff5fa2', '#46c2ff', '#ffd23f', '#7bdc5a', '#ffffff'][i])} position={[Math.cos(i * 1.3) * 0.18, 0, Math.sin(i * 1.3) * 0.18]}><sphereGeometry args={[0.05, 6, 5]} /></mesh>)}</group>;
  }
};
const RING = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false });
const OceanTrash: React.FC<{ got: number[] }> = ({ got }) => {
  const list = useMemo(() => oceanTrash(), []), refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => { const t = clock.elapsedTime; refs.current.forEach((g, i) => { if (g) { g.position.y = 0.04 + Math.sin(t * 1.5 + i) * 0.05; g.rotation.y = t * 0.3 + i; } }); });
  return (
    <>
      {list.map((x) => got.includes(x.i) ? null : (
        <Near key={x.i} n={x.d} d={52}><At n={x.d} east={[-x.d[2], 0, x.d[0]]}>
          <group ref={(g) => { refs.current[x.i] = g; }}><TrashPiece id={x.item.id} /></group>
          <mesh material={RING} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.45, 0.6, 20]} /></mesh>
        </At></Near>
      ))}
    </>
  );
};

export const EarthCities: React.FC<{ me: React.MutableRefObject<V3>; season?: Season; trashGot?: number[] }> = ({ me, season, trashGot = [] }) => {
  const sites = useMemo(() => (SURF.earth?.marks || []).filter((m) => m.kind === 'fact'), []);
  const ports = useMemo(() => PORTS.map(harborOf), []), aps = useMemo(() => airports(), []);
  return (
    <MeCtx.Provider value={me}>
      <Sea me={me} />
      <Clouds />
      <Forests season={season} />
      <Roads />
      <HighwayScenery />
      {CITIES.map((c) => (
        <Near key={c.id} n={cityDir(c, 0, 0)} d={c.r + 74}>
          <Plaza c={c} />
          <Bake key={season || 'any'}>
            {c.lots.map((l, i) => <InCity key={i} c={c} x={l.x} z={l.z} rot={FACE[l.face]}><Lot l={l} /></InCity>)}
            <CityDecor c={c} season={season} />
          </Bake>
        </Near>
      ))}
      {PLACES.map((p) => <Near key={p.id} n={dirAt(p.polar, p.az)} d={94}><Bake>{p.lots.map((l, i) => <InCity key={i} c={p} x={l.x} z={l.z} rot={FACE[l.face]}><Lot l={l} /></InCity>)}</Bake></Near>)}
      {ports.map((h) => <Near key={h.city.id} n={h.quay} d={74}><HarborPier h={h} /></Near>)}
      {aps.map((a) => <Near key={a.id} n={a.n} d={78}><AirportView a={a} /></Near>)}
      {sites.map((m) => <Near key={m.name} n={markDir(m).toArray() as V3} d={82}><SiteView m={m} /></Near>)}
      {GROUNDS.map((g) => { const n = groundDir(g.id); return <Near key={g.id} n={n} d={70}><At n={n} east={[n[2], 0, -n[0]]}><Buoy text={`🎣 ${g.name}: ${g.fish}`} color="#ff9a3d" /></At></Near>; })}
      <OceanTrash got={trashGot} />
      <Traffic me={me} />
    </MeCtx.Provider>
  );
};
