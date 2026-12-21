// Earth's four cities and the roads between them: the Beltway around Violet Town, a highway to each city,
// and the Ring Road that joins Los Angeles, New York City, London and Tokyo on the far side of the planet.
// Skyscrapers, landmarks (Big Ben's clock keeps real time, the London Eye turns), shops you can walk into,
// science billboards, street lights, and little cars driving around (they stop for you).
import React, { createContext, useContext, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { Label } from './Label';
import { candy, glow } from './Toys';
import { VehicleModel } from './Vehicles';
import { terrainHeight, markDir } from './Terrain';
import {
  CITIES, CITY_POLAR, BELT_POLAR, HIGHWAYS, RING_ARCS, ROAD_HALF, TR_EARTH as TR, BILLBOARD_SPOTS, billboardFor, cityDir, cityFrame, dirAt,
  WATER_H, PIER_H, BRIDGE_H, PORTS, harborOf, airports, landSdf, type City, type CityLot, type Port, type Harbor, type Airport,
} from '../data/earth';
import { SURF, type Mark } from '../data/surfaces';
import { oceanTrash } from '../data/ocean';
import { movieOf } from '../data/movies';
import type { Vehicle } from '../data/universe';
import type { Season } from '../data/holidays';

type V3 = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);
const FACE: Record<CityLot['face'], number> = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

/** stand something on the ground at a direction from the planet's center: +Y up, +Z facing south, +X east */
// Only draw things on your side of the planet: the far side is hidden behind Earth anyway, and every
// mesh costs a draw call each frame (iPads feel that). Checked a few times a second, not every frame.
const MeCtx = createContext<React.MutableRefObject<V3> | null>(null);
const Near: React.FC<{ n: V3 | { x: number; y: number; z: number }; deg: number; children: React.ReactNode }> = ({ n, deg, children }) => {
  const me = useContext(MeCtx), g = useRef<THREE.Group>(null), tick = useRef(Math.floor(Math.random() * 8));
  const t = useMemo(() => ({ d: (Array.isArray(n) ? new THREE.Vector3(...n) : new THREE.Vector3(n.x, n.y, n.z)).normalize(), you: new THREE.Vector3(), c: Math.cos((deg * Math.PI) / 180) }), [n, deg]);
  useFrame(() => { if (!g.current || !me || tick.current++ % 8) return; t.you.set(...me.current).normalize(); g.current.visible = t.you.dot(t.d) > t.c; });
  return <group ref={g}>{children}</group>;
};
const At: React.FC<{ n: V3; east: V3; rot?: number; lift?: number; children: React.ReactNode }> = ({ n, east, rot = 0, lift = 0, children }) => {
  const t = useMemo(() => {
    const up = new THREE.Vector3(...n).normalize();
    const e = new THREE.Vector3(...east); e.addScaledVector(up, -e.dot(up)).normalize();
    const z = new THREE.Vector3().crossVectors(e, up).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, up, z)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rot));
    return { pos: up.clone().multiplyScalar(TR + Math.max(WATER_H, terrainHeight(up)) + lift), q }; // (out at sea: on the water)
  }, [n, east, rot, lift]);
  return <group position={t.pos} quaternion={t.q}>{children}</group>;
};
const InCity: React.FC<{ c: City | Port; x: number; z: number; rot?: number; lift?: number; children: React.ReactNode }> = ({ c, x, z, rot, lift, children }) => {
  const n = useMemo(() => cityDir(c, x, z), [c, x, z]); const { e } = useMemo(() => cityFrame(c), [c]);
  return <At n={n} east={e} rot={rot} lift={lift}>{children}</At>;
};

// ---------------------------------------------------------------- materials
const mats = new Map<string, THREE.Material>();
const M = (c: string) => { let m = mats.get(c); if (!m) mats.set(c, (m = candy(c))); return m; };
const G = (c: string, i = 1.8) => { const k = `g${c}${i}`; let m = mats.get(k); if (!m) mats.set(k, (m = glow(c, i))); return m; };
const windowTex = new Map<string, THREE.Texture>();
/** a wall full of windows (some lit), cached per color */
function windows(base: string, glass: string, lit: number) {
  const k = base + glass + lit; let t = windowTex.get(k); if (t) return t;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d')!;
  x.fillStyle = base; x.fillRect(0, 0, 64, 64);
  let s = 7;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { s = (s * 9301 + 49297) % 233280; x.fillStyle = s / 233280 < lit ? '#fff3b0' : glass; x.fillRect(4 + i * 15, 5 + j * 15, 10, 10); }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; windowTex.set(k, t); return t;
}
const towerMats = new Map<string, THREE.Material>();
function towerMat(l: CityLot) {
  const k = `${l.c}|${l.look}|${l.w}|${l.h}`; let m = towerMats.get(k); if (m) return m;
  const tex = windows(l.c, l.look === 'brick' ? '#3a4a6a' : '#5aa8e8', l.look === 'brick' ? 0.35 : 0.2).clone();
  tex.repeat.set(Math.max(1, Math.round(l.w / 1.1)), Math.max(1, Math.round(l.h / 1.1))); tex.needsUpdate = true;
  m = new THREE.MeshStandardMaterial({ map: tex, roughness: l.look === 'glass' || l.look === 'spire' ? 0.25 : 0.8, metalness: l.look === 'glass' || l.look === 'spire' ? 0.25 : 0 });
  towerMats.set(k, m); return m;
}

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
/** a thin upright wall along a line of points (heights above the planet's surface), seen from both sides: bridge railings */
function wall(pts: THREE.Vector3[], lo: number, hi: number) {
  const pos: number[] = [], idx: number[] = [];
  for (let side = 0; side < 2; side++) { // each face gets its own corners, so the light shades both faces properly
    const o = side * pts.length * 2;
    pts.forEach((p) => { const a = p.clone().multiplyScalar(TR + lo), b = p.clone().multiplyScalar(TR + hi); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); });
    for (let i = 0; i < pts.length - 1; i++) { const k = o + i * 2; if (side) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); else idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const circle = (polar: number) => Array.from({ length: 240 }, (_, i) => new THREE.Vector3(...dirAt(polar, i * 1.5)));
const arc = (polar: number, from: number, to: number) => { const span = (((to - from) % 360) + 360) % 360; return Array.from({ length: Math.round(span / 1.5) + 1 }, (_, i) => new THREE.Vector3(...dirAt(polar, from + i * 1.5))); };
/** a straight street in a city's (or port's) own map, from one spot to another */
const street = (c: City | Port, x0: number, z0: number, x1: number, z1: number) => { const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.5)); return Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(...cityDir(c, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n))); };
const meridian = (az: number, from: number, to: number) => Array.from({ length: Math.round(Math.abs(to - from)) + 1 }, (_, i) => new THREE.Vector3(...dirAt(from + Math.sign(to - from) * i, az)));

const Roads: React.FC = () => {
  const g = useMemo(() => {
    const roads: { pts: THREE.Vector3[]; closed: boolean; lift: number }[] = [
      { pts: circle(BELT_POLAR), closed: true, lift: 0.05 },
      ...RING_ARCS.map(([a, b]) => ({ pts: arc(CITY_POLAR, a, b), closed: false, lift: 0.07 })),
      ...HIGHWAYS.map((az) => ({ pts: meridian(az, BELT_POLAR, CITY_POLAR), closed: false, lift: 0.06 })),
      // the road down to each harbor, and the smaller cities' own crossing streets
      ...PORTS.map((c) => { const h = harborOf(c); return { pts: street(c, 0, 0, h.out[0] * (h.coast - 0.6), h.out[1] * (h.coast - 0.6)), closed: false, lift: 0.065 }; }),
      ...CITIES.filter((c) => c.streets).flatMap((c) => [{ pts: street(c, -c.r - 0.4, 0, c.r + 0.4, 0), closed: false, lift: 0.068 }, { pts: street(c, 0, -c.r - 0.4, 0, c.r + 0.4), closed: false, lift: 0.069 }]),
    ];
    return {
      road: roads.map((r) => ribbon(r.pts, ROAD_HALF, r.lift, r.closed)),
      lines: roads.map((r) => ribbon(r.pts, 0.07, r.lift + 0.012, r.closed, true)),
      edges: roads.flatMap((r) => [-1, 1].map((s) => { const off = r.pts.map((p, i, a) => { const t = a[Math.min(a.length - 1, i + 1)].clone().sub(a[Math.max(0, i - 1)]); const sd = new THREE.Vector3().crossVectors(t, p).normalize(); return p.clone().addScaledVector(sd, (s * (ROAD_HALF - 0.12)) / TR).normalize(); }); return ribbon(off, 0.05, r.lift + 0.01, r.closed); })),
    };
  }, []);
  const asphalt = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a4a5a', roughness: 0.9 }), []);
  return (
    <>
      {g.road.map((x, i) => <mesh key={i} geometry={x} material={asphalt} />)}
      {g.lines.map((x, i) => <mesh key={'l' + i} geometry={x} material={M('#ffd23f')} />)}
      {g.edges.map((x, i) => <mesh key={'e' + i} geometry={x} material={M('#ffffff')} />)}
    </>
  );
};

/** the city's paved ground (a round plaza that follows the planet's curve) */
const Plaza: React.FC<{ c: City }> = ({ c }) => {
  const geo = useMemo(() => {
    const rings = 10, segs = 56, R = c.r + 0.6, pos: number[] = [], idx: number[] = [];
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
  const m = towerMat(l), body = l.look === 'spire' ? l.h * 0.72 : l.h;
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
        <group ref={sign}><mesh material={M(l.c2 || '#ff5fa2')} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.55, 0.55, 0.12, 24]} /></mesh>
          <Label position={[0, 0, 0.07]} fontSize={0.45}>{l.emoji || '🍔'}</Label>
          <group rotation={[0, Math.PI, 0]}><Label position={[0, 0, 0.07]} fontSize={0.45}>{l.emoji || '🍔'}</Label></group></group>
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
const Liberty: React.FC<{ l: CityLot }> = ({ l }) => {
  const flame = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (flame.current) flame.current.scale.set(1, 1 + Math.sin(clock.elapsedTime * 12) * 0.15, 1); });
  const g = M(l.c);
  return (
    <group>
      <mesh material={M('#e6dcc0')} position={[0, 0.15, 0]}><boxGeometry args={[2.6, 0.3, 2.6]} /></mesh>
      <mesh material={M(l.c2 || '#9a8a6a')} position={[0, 1.0, 0]}><boxGeometry args={[1.4, 1.5, 1.4]} /></mesh>
      <mesh material={g} position={[0, 2.5, 0]}><coneGeometry args={[0.55, 1.9, 14]} /></mesh>
      <mesh material={g} position={[0, 3.6, 0]}><sphereGeometry args={[0.3, 14, 10]} /></mesh>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} material={g} position={[Math.sin((i - 3) * 0.4) * 0.32, 3.82, Math.cos((i - 3) * 0.4) * 0.12]} rotation={[0, 0, (3 - i) * 0.25]}><coneGeometry args={[0.05, 0.3, 4]} /></mesh>)}
      <mesh material={g} position={[0.4, 3.75, 0]} rotation={[0, 0, -0.25]}><cylinderGeometry args={[0.08, 0.1, 1.2, 8]} /></mesh>
      <mesh material={M('#d9b56a')} position={[0.56, 4.4, 0]}><cylinderGeometry args={[0.13, 0.07, 0.3, 10]} /></mesh>
      <mesh ref={flame} material={G('#ffb23f', 2.6)} position={[0.56, 4.68, 0]}><coneGeometry args={[0.12, 0.35, 10]} /></mesh>
      <mesh material={g} position={[-0.38, 2.9, 0.15]} rotation={[0.4, 0, 0.3]}><boxGeometry args={[0.25, 0.4, 0.1]} /></mesh>
      <Billboard position={[0, l.h + 0.6, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${l.emoji} ${l.name}`}</Label></Billboard>
    </group>
  );
};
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
          <group ref={(g) => { if (g) hr.current[k] = g; }} position={[0, 0, 0.02]}><mesh material={M('#1d1d2a')} position={[0, 0.17, 0]}><boxGeometry args={[0.06, 0.34, 0.01]} /></mesh></group>
          <group ref={(g) => { if (g) mn.current[k] = g; }} position={[0, 0, 0.03]}><mesh material={M('#1d1d2a')} position={[0, 0.25, 0]}><boxGeometry args={[0.04, 0.5, 0.01]} /></mesh></group>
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
      <group ref={wheel} position={[0, hub, 0]}>
        <mesh material={M(l.c)}><torusGeometry args={[R, 0.07, 6, 48]} /></mesh>
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} material={M('#dfe6f0')} rotation={[0, 0, (i / 12) * Math.PI]}><boxGeometry args={[0.03, R * 2, 0.03]} /></mesh>)}
        {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <mesh key={'c' + i} material={M(l.c2 || '#46c2ff')} position={[Math.cos(a) * R, Math.sin(a) * R, 0.18]}><sphereGeometry args={[0.17, 10, 8]} /></mesh>; })}
        <mesh material={M('#c9d2e0')} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.4, 12]} /></mesh>
      </group>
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
  return <group ref={g} position={position}>{[0, 1, 2].map((i) => <mesh key={i} material={M('#ff3b3b')} position={[Math.cos(i * 2.1) * 0.25, 0, Math.sin(i * 2.1) * 0.25]}><sphereGeometry args={[0.07, 8, 6]} /></mesh>)}</group>;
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
  if (l.look === 'statue') return <Liberty l={l} />;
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
/** the smaller cities: trees and lamps along their two streets, welcome signs where you drive in, and a science billboard */
const SmallDecor: React.FC<{ c: City; season?: Season }> = ({ c, season }) => {
  const day = Math.floor(Date.now() / 86400000), e = c.r - 0.6, t = billboardFor(CITIES.indexOf(c) * 2, day);
  const trees: [number, number][] = [[1.7, e], [-1.7, -e], [e, -1.7], [-e, 1.7], [1.7, -1.7 - (e - 1.7) / 2]];
  const lights: [number, number, number][] = [[1.4, 1.6, Math.PI], [-1.4, -1.6, 0], [1.6, -1.4, Math.PI / 2], [-1.6, 1.4, -Math.PI / 2]];
  const welcome = `${c.emoji} Welcome to ${c.name}!`;
  return (
    <>
      {trees.map(([x, z], i) => <InCity key={'t' + i} c={c} x={x} z={z}><Tree kind={c.trees} season={season} /></InCity>)}
      {lights.map(([x, z, r], i) => <InCity key={'l' + i} c={c} x={x} z={z} rot={r}><StreetLight /></InCity>)}
      <InCity c={c} x={-c.r - 0.4} z={-1.9} rot={-Math.PI / 2}><Sign text={welcome} color={CITY_COLOR[c.id]} w={Math.min(3.6, 1.2 + welcome.length * 0.11)} /></InCity>
      <InCity c={c} x={-1.9} z={c.r + 0.4} rot={Math.PI}><Sign text={welcome} color={CITY_COLOR[c.id]} w={Math.min(3.6, 1.2 + welcome.length * 0.11)} /></InCity>
      <InCity c={c} x={c.r + 0.2} z={1.9} rot={Math.PI / 2}><Board emoji={t.emoji} text={t.text} /></InCity>
    </>
  );
};
const CityDecor: React.FC<{ c: City; season?: Season }> = ({ c, season }) => {
  if (c.streets) return <SmallDecor c={c} season={season} />;
  const day = Math.floor(Date.now() / 86400000);
  const trees: [number, number][] = [[2.4, 2.3], [-2.4, 2.3], [2.4, -2.3], [-2.4, -2.3], [10.3, 2.3], [-10.3, -2.3], [2.3, 10.3], [-2.3, -10.3], [6.4, -2.3], [-6.4, 2.3]];
  const lights: [number, number, number][] = [[6.4, 2.1, Math.PI], [-6.4, -2.1, 0], [2.1, 6.4, Math.PI / 2], [-2.1, -6.4, -Math.PI / 2], [10.4, -2.1, 0], [-10.4, 2.1, Math.PI]];
  const color = CITY_COLOR[c.id];
  const welcome = `${c.emoji} Welcome to ${c.name}!`;
  return (
    <>
      {trees.map(([x, z], i) => <InCity key={'t' + i} c={c} x={x} z={z}><Tree kind={c.trees} season={season} /></InCity>)}
      {lights.map(([x, z, r], i) => <InCity key={'l' + i} c={c} x={x} z={z} rot={r}><StreetLight /></InCity>)}
      <InCity c={c} x={12.2} z={2.6} rot={Math.PI / 2}><Sign text={welcome} color={color} /></InCity>
      <InCity c={c} x={-12.2} z={-2.6} rot={-Math.PI / 2}><Sign text={welcome} color={color} /></InCity>
      <InCity c={c} x={-2.6} z={12.2} rot={Math.PI}><Sign text={welcome} color={color} /></InCity>
      {BILLBOARD_SPOTS.map((b, i) => { const t = billboardFor(i + CITIES.indexOf(c) * 2, day); return <InCity key={'b' + i} c={c} x={b.x} z={b.z} rot={FACE[b.face]}><Board emoji={t.emoji} text={t.text} /></InCity>; })}
      {/* crosswalk stripes where the roads meet */}
      {[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((k) => <InCity key={`cw${s}${k}`} c={c} x={s * 1.9} z={-1 + k * 0.5} lift={0.085}><mesh material={M('#ffffff')} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.7, 0.25]} /></mesh></InCity>))}
    </>
  );
};

// ---------------------------------------------------------------- traffic (cars stop when you're in the way)
const CAR_COLORS: [string, string][] = [['#ff5f7a', '#ffffff'], ['#46c2ff', '#ffffff'], ['#ffd23f', '#222222'], ['#7bdc5a', '#ffffff'], ['#b07cff', '#ffd23f'], ['#ff9a3d', '#ffffff'], ['#ffffff', '#46c2ff'], ['#c8102e', '#ffd23f']];
type Car = { polar: number; az: number; dir: 1 | -1; speed: number; v: Vehicle; arc?: [number, number]; base: number };
const Traffic: React.FC<{ me: React.MutableRefObject<V3> }> = ({ me }) => {
  const cars = useMemo<Car[]>(() => {
    const out: Car[] = []; let k = 0;
    const add = (polar: number, n: number, sp: number, arc?: [number, number]) => { for (let i = 0; i < n; i++, k++) { const dir = (i % 2 ? -1 : 1) as 1 | -1; const [c, c2] = CAR_COLORS[k % CAR_COLORS.length]; const span = arc ? (((arc[1] - arc[0]) % 360) + 360) % 360 : 360; out.push({ base: polar, arc, polar: polar + dir * (0.55 / TR) * (180 / Math.PI), az: (arc ? arc[0] : 0) + ((i + 0.5) * span) / n + k * (arc ? 0 : 7), dir, speed: sp * (0.85 + (k % 3) * 0.12), v: { id: `traffic-${k}`, name: 'Car', emoji: '🚗', model: k % 5 === 4 ? 'scooter' : 'car', price: 0, speed: 1, what: '', c, c2 } }); } };
    for (const a of RING_ARCS) add(CITY_POLAR, 4, 3.2, a); // (the Ring Road stops at the oceans: cars turn around in the cities at each end)
    add(BELT_POLAR, 4, 2.6);
    return out;
  }, []);
  const refs = useRef<(THREE.Group | null)[]>([]);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), f: new THREE.Vector3(), e: new THREE.Vector3(), z: new THREE.Vector3(), m: new THREE.Matrix4(), you: new THREE.Vector3(), ahead: new THREE.Vector3() }), []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw); tmp.you.set(...me.current);
    cars.forEach((c, i) => {
      const g = refs.current[i]; if (!g) return;
      const r = TR * Math.sin((c.polar * Math.PI) / 180), step = ((c.speed * dt) / Math.max(1, r)) * (180 / Math.PI) * c.dir;
      // stop if you're standing in front of me
      tmp.ahead.set(...dirAt(c.polar, c.az + c.dir * 6)).multiplyScalar(TR);
      const here = tmp.p.set(...dirAt(c.polar, c.az)).multiplyScalar(TR);
      const blocked = tmp.you.distanceTo(tmp.ahead) < 2.2 || (tmp.you.distanceTo(here) < 3.2 && tmp.you.clone().sub(here).dot(tmp.ahead.clone().sub(here)) > 0);
      if (!blocked) c.az = (c.az + step + 360) % 360;
      if (c.arc) { const span = (((c.arc[1] - c.arc[0]) % 360) + 360) % 360, at = (((c.az - c.arc[0]) % 360) + 360) % 360; if ((c.dir > 0 && at > span && at < span + 30) || (c.dir < 0 && at > 330)) { c.dir = (c.dir * -1) as 1 | -1; c.polar = c.base + c.dir * (0.55 / TR) * (180 / Math.PI); } }
      const n = tmp.p.set(...dirAt(c.polar, c.az)).normalize();
      tmp.f.set(...dirAt(c.polar, c.az + c.dir)).normalize().sub(n).normalize(); // driving direction
      tmp.e.crossVectors(n, tmp.f).normalize(); tmp.z.copy(tmp.f);
      tmp.m.makeBasis(tmp.e, n, tmp.z); g.quaternion.setFromRotationMatrix(tmp.m);
      g.position.copy(n).multiplyScalar(TR + 0.07);
    });
  });
  return <>{cars.map((c, i) => <group key={i} ref={(g) => { refs.current[i] = g; }}><group scale={0.85}><VehicleModel v={c.v} /></group></group>)}</>;
};

// ---------------------------------------------------------------- the oceans
const Sea: React.FC = () => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a86d8', transparent: true, opacity: 0.84, roughness: 0.15, metalness: 0.1 }), []);
  const g = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (g.current) g.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 0.8) * 0.0006); }); // (a gentle swell)
  return <mesh ref={g} material={mat}><sphereGeometry args={[TR + WATER_H, 160, 110]} /></mesh>;
};
/** stand something at a spot given by polar/az degrees, facing north */
const AtSpot: React.FC<{ p: number; a: number; rot?: number; lift?: number; children: React.ReactNode }> = ({ p, a, rot, lift, children }) => {
  const n = useMemo(() => dirAt(p, a), [p, a]), e = useMemo<V3>(() => [-Math.sin((a * Math.PI) / 180), 0, Math.cos((a * Math.PI) / 180)], [a]);
  return <At n={n} east={e} rot={rot} lift={lift}>{children}</At>;
};
/** a red and white buoy bobbing on the water, with a sign on top */
const Buoy: React.FC<{ text?: string; color?: string }> = ({ text, color = '#ff3b3b' }) => {
  const g = useRef<THREE.Group>(null); useFrame(({ clock }) => { if (g.current) { g.current.position.y = Math.sin(clock.elapsedTime * 1.6) * 0.06; g.current.rotation.z = Math.sin(clock.elapsedTime * 1.1) * 0.08; } });
  return (
    <group ref={g}>
      <mesh material={M(color)} position={[0, 0.15, 0]}><cylinderGeometry args={[0.28, 0.35, 0.45, 12]} /></mesh>
      <mesh material={M('#ffffff')} position={[0, 0.5, 0]}><cylinderGeometry args={[0.18, 0.26, 0.3, 12]} /></mesh>
      <mesh material={G('#fff3b0', 2)} position={[0, 0.75, 0]}><sphereGeometry args={[0.09, 8, 6]} /></mesh>
      {text && <Billboard position={[0, 1.4, 0]}><Label fontSize={0.26} color="#ffffff" outlineWidth={0.05} outlineColor="#0b2a4f">{text}</Label></Billboard>}
    </group>
  );
};

// ---------------------------------------------------------------- harbors: a road down to the sea, a wooden pier, a lighthouse, a ferry and a recycling bin
const HarborPier: React.FC<{ h: Harbor }> = ({ h }) => {
  const c = h.city, [hx, hz] = h.out, rot = Math.atan2(hx, hz), mid = h.coast + 0.8;
  const deckY = PIER_H - WATER_H;
  const ferry: Vehicle = useMemo(() => ({ id: 'ferry', name: 'Ferry', emoji: '⛴️', model: 'boat', price: 0, speed: 1, what: '', c: '#ffffff', c2: '#c8102e' }), []);
  return (
    <>
      <InCity c={c} x={hx * mid} z={hz * mid} rot={rot}>
        <mesh material={M('#b07a4a')} position={[0, deckY - 0.06, 0]}><boxGeometry args={[1.4, 0.12, 4.8]} /></mesh>
        {[-1.8, -0.6, 0.6, 1.8].flatMap((z) => [-0.62, 0.62].map((x) => <mesh key={`${x}${z}`} material={M('#6a4a2a')} position={[x, deckY - 0.7, z]}><cylinderGeometry args={[0.07, 0.07, 1.3, 6]} /></mesh>))}
        {[-0.68, 0.68].map((x) => <mesh key={x} material={M('#8a5a3a')} position={[x, deckY + 0.25, 0.4]}><boxGeometry args={[0.05, 0.05, 4]} /></mesh>)}
        {/* the lighthouse at the end of the pier */}
        <group position={[-0.95, 0, 2.6]}>
          <mesh material={M('#ffffff')} position={[0, 0.6, 0]}><cylinderGeometry args={[0.32, 0.42, 1.3, 12]} /></mesh>
          <mesh material={M('#ff3b3b')} position={[0, 1.55, 0]}><cylinderGeometry args={[0.26, 0.32, 0.7, 12]} /></mesh>
          <mesh material={M('#ffffff')} position={[0, 2.25, 0]}><cylinderGeometry args={[0.22, 0.26, 0.7, 12]} /></mesh>
          <mesh material={G('#fff3b0', 2.6)} position={[0, 2.75, 0]}><sphereGeometry args={[0.2, 10, 8]} /></mesh>
          <mesh material={M('#ff3b3b')} position={[0, 3.05, 0]}><coneGeometry args={[0.28, 0.35, 12]} /></mesh>
        </group>
      </InCity>
      <InCity c={c} x={hx * (h.coast + 1.6) + hz * 1.3} z={hz * (h.coast + 1.6) - hx * 1.3} rot={rot}><Bob><group scale={0.95}><VehicleModel v={ferry} /></group></Bob></InCity>
      <InCity c={c} x={hx * (h.coast - 1.4) + hz * 1.9} z={hz * (h.coast - 1.4) - hx * 1.9} rot={rot + Math.PI / 2}><Sign text={`⚓ ${c.name} Harbor`} color="#1f5fd6" w={Math.min(3.6, 1.4 + c.name.length * 0.12)} /></InCity>
      <InCity c={c} x={hx * (h.coast - 1.6) - hz * 2.2} z={hz * (h.coast - 1.6) + hx * 2.2} rot={rot}><RecycleBin /></InCity>
      <InCity c={c} x={hx * (h.coast + 4.6)} z={hz * (h.coast + 4.6)}><Buoy /></InCity>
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
  const g = useMemo(() => {
    const pts = Array.from({ length: Math.round(a.half * 8) + 1 }, (_, i) => new THREE.Vector3(...a.at(-a.half + i / 4, 0)));
    return { run: ribbon(pts, 0.7, 0.045, false), dash: ribbon(pts, 0.05, 0.055, false, true) };
  }, [a]);
  const plane: Vehicle = useMemo(() => ({ id: 'parked-plane', name: 'Plane', emoji: '🛩️', model: 'plane', price: 0, speed: 1, what: '', c: '#ffffff', c2: '#46c2ff' }), []);
  const ice = !!a.small, sock = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (sock.current) sock.current.rotation.y = 0.4 + Math.sin(clock.elapsedTime * 0.7) * 0.5; });
  const side = 1; // (the buildings stand on this side of the runway, where the airport's space was saved)
  return (
    <>
      <mesh geometry={g.run} material={M(ice ? '#d8e8f4' : '#3a3a48')} />
      <mesh geometry={g.dash} material={M(ice ? '#ff7a1a' : '#ffffff')} />
      {Array.from({ length: Math.round(a.half) * 2 + 1 }, (_, i) => -a.half + i * (a.half * 2) / (Math.round(a.half) * 2)).flatMap((x) => [-0.75, 0.75].map((z) => <InAirport key={`${x}${z}`} a={a} x={x} z={z}><mesh material={G(z > 0 ? '#7fe8ff' : '#ffd23f', 2)} position={[0, 0.08, 0]}><sphereGeometry args={[0.06, 6, 5]} /></mesh></InAirport>))}
      {/* the control tower */}
      <InAirport a={a} x={a.half - 0.6} z={side * (ice ? 1.3 : 2.4)}>
        <mesh material={M('#e8e8f0')} position={[0, 1.0, 0]}><cylinderGeometry args={[0.2, 0.28, 2.0, 10]} /></mesh>
        <mesh material={G('#bfe8ff', 0.9)} position={[0, 2.2, 0]}><cylinderGeometry args={[0.45, 0.35, 0.45, 10]} /></mesh>
        <mesh material={M('#3a3a48')} position={[0, 2.5, 0]}><cylinderGeometry args={[0.5, 0.5, 0.08, 10]} /></mesh>
        <Spinner position={[0, 2.75, 0]} />
      </InAirport>
      {/* the terminal (or, on the ice, a little hut) */}
      <InAirport a={a} x={0} z={side * (ice ? 1.3 : 2.3)} rot={Math.PI}>
        <mesh material={M(ice ? '#ff7a1a' : '#ffffff')} position={[0, ice ? 0.4 : 0.55, 0]}><boxGeometry args={[ice ? 1.2 : 2.6, ice ? 0.8 : 1.1, ice ? 0.8 : 1.1]} /></mesh>
        {!ice && <mesh material={G('#bfe8ff', 0.8)} position={[0, 0.65, -0.56]}><boxGeometry args={[2.3, 0.4, 0.02]} /></mesh>}
        <Billboard position={[0, ice ? 1.45 : 1.75, 0]}><Label fontSize={0.3} color="#ffffff" outlineWidth={0.06} outlineColor="#0b2a4f">{`✈️ ${a.name}`}</Label></Billboard>
      </InAirport>
      {!ice && <InAirport a={a} x={-a.half + 0.9} z={side * 2.3} rot={Math.PI / 2}><mesh material={M('#b8c0cc')} position={[0, 0, 0]} rotation={[0, 0, 0]}><cylinderGeometry args={[0.9, 0.9, 1.6, 16, 1, false, -Math.PI / 2, Math.PI]} /></mesh></InAirport>}
      <InAirport a={a} x={1.3} z={side * 1.25} rot={Math.PI / 2}><group scale={0.75}><VehicleModel v={plane} /></group></InAirport>
      <InAirport a={a} x={-a.half + 0.2} z={side * -1.1}>
        <mesh material={M('#5a5a6a')} position={[0, 0.7, 0]}><cylinderGeometry args={[0.03, 0.03, 1.4, 5]} /></mesh>
        <mesh ref={sock} material={M('#ff7a1a')} position={[0, 1.3, 0]}><coneGeometry args={[0.12, 0.6, 8, 1, true]} /></mesh>
      </InAirport>
    </>
  );
};

// ---------------------------------------------------------------- the highway bridges over the Arctic Ocean (from Violet Island to the northern cities)
const Bridges: React.FC = () => {
  const parts = useMemo(() => HIGHWAYS.flatMap((az) => {
    const out: { p: number; az: number }[] = [];
    for (let p = BELT_POLAR; p <= CITY_POLAR; p += 0.5) { const d = dirAt(p, az); if (landSdf({ x: d[0], y: d[1], z: d[2] }) < 0.6) out.push({ p, az }); }
    return out;
  }), []);
  // the railings: one long strip per side of each bridge (not hundreds of little boxes: far fewer draw calls)
  const rails = useMemo(() => {
    const runs: { p: number; az: number }[][] = [];
    parts.forEach((q, i) => { const prev = parts[i - 1]; if (prev && prev.az === q.az && Math.abs(q.p - prev.p - 0.5) < 1e-6) runs[runs.length - 1].push(q); else runs.push([q]); });
    return runs.filter((r) => r.length > 1).flatMap((r) => [-1, 1].map((sd) => {
      const pts = r.map(({ p, az }) => { const d = new THREE.Vector3(...dirAt(p, az)), e = new THREE.Vector3(-Math.sin((az * Math.PI) / 180), 0, Math.cos((az * Math.PI) / 180)); return d.multiplyScalar(TR).addScaledVector(e, sd * (ROAD_HALF + 0.02)).normalize(); });
      return wall(pts, BRIDGE_H, BRIDGE_H + 0.4); // (Golden Gate orange)
    }));
  }, [parts]);
  return (
    <>
      {parts.filter((_, i) => i % 6 === 0).map(({ p, az }) => <AtSpot key={`${p}-${az}`} p={p} a={az}><mesh material={M('#c8c8d4')} position={[0, -0.4, 0]}><boxGeometry args={[2.4, 1.0, 0.35]} /></mesh></AtSpot>)}
      {rails.map((g, i) => <mesh key={i} geometry={g} material={M('#e8563a')} />)}
    </>
  );
};

// ---------------------------------------------------------------- Earth science spots (what the planet is like, and the damage people have done)
const STUMP = '#8a5a3a';
const SiteView: React.FC<{ m: Mark }> = ({ m }) => {
  const smoke = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (smoke.current) smoke.current.children.forEach((c, i) => { const t = (clock.elapsedTime * 0.35 + i / 4) % 1; c.position.y = 3.4 + t * 2.4; c.scale.setScalar(0.3 + t * 0.7); ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - t); }); });
  const label = <Billboard position={[0, m.look === 'volcano' ? 4.4 : 2.6, 0]}><Label fontSize={0.3} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${m.emoji || '🔬'} ${m.name}`}</Label></Billboard>;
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
  return <AtSpot p={m.polar} a={m.az}>{body}{m.look !== 'patch' && m.look !== 'trench' && m.look !== 'reef' && label}</AtSpot>;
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
        <Near key={x.i} n={x.d} deg={48}><At n={x.d} east={[-x.d[2], 0, x.d[0]]}>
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
      <Sea />
      <Roads />
      <Bridges />
      {CITIES.map((c) => (
        <Near key={c.id} n={cityDir(c, 0, 0)} deg={95}>
          <Plaza c={c} />
          {c.lots.map((l, i) => <InCity key={i} c={c} x={l.x} z={l.z} rot={FACE[l.face]}><Lot l={l} /></InCity>)}
          <CityDecor c={c} season={season} />
        </Near>
      ))}
      {ports.map((h) => <Near key={h.city.id} n={h.quay} deg={72}><HarborPier h={h} /></Near>)}
      {aps.map((a) => <Near key={a.id} n={a.n} deg={72}><AirportView a={a} /></Near>)}
      {sites.map((m) => <Near key={m.name} n={markDir(m)} deg={72}><SiteView m={m} /></Near>)}
      <OceanTrash got={trashGot} />
      <Traffic me={me} />
    </MeCtx.Provider>
  );
};
