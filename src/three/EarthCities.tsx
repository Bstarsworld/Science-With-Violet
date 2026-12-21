// Earth's four cities and the roads between them: the Beltway around Violet Town, a highway to each city,
// and the Ring Road that joins Los Angeles, New York City, London and Tokyo on the far side of the planet.
// Skyscrapers, landmarks (Big Ben's clock keeps real time, the London Eye turns), shops you can walk into,
// science billboards, street lights, and little cars driving around (they stop for you).
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { Label } from './Label';
import { candy, glow } from './Toys';
import { VehicleModel } from './Vehicles';
import { terrainHeight } from './Terrain';
import {
  CITIES, CITY_POLAR, BELT_POLAR, HIGHWAYS, ROAD_HALF, CITY_R, TR_EARTH as TR, BILLBOARD_SPOTS, billboardFor, cityDir, cityFrame, dirAt,
  type City, type CityLot,
} from '../data/earth';
import { movieOf } from '../data/movies';
import type { Vehicle } from '../data/universe';
import type { Season } from '../data/holidays';

type V3 = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);
const FACE: Record<CityLot['face'], number> = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

/** stand something on the ground at a direction from the planet's center: +Y up, +Z facing south, +X east */
const At: React.FC<{ n: V3; east: V3; rot?: number; lift?: number; children: React.ReactNode }> = ({ n, east, rot = 0, lift = 0, children }) => {
  const t = useMemo(() => {
    const up = new THREE.Vector3(...n).normalize();
    const e = new THREE.Vector3(...east); e.addScaledVector(up, -e.dot(up)).normalize();
    const z = new THREE.Vector3().crossVectors(e, up).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, up, z)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rot));
    return { pos: up.clone().multiplyScalar(TR + terrainHeight(up) + lift), q };
  }, [n, east, rot, lift]);
  return <group position={t.pos} quaternion={t.q}>{children}</group>;
};
const InCity: React.FC<{ c: City; x: number; z: number; rot?: number; lift?: number; children: React.ReactNode }> = ({ c, x, z, rot, lift, children }) => {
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
const circle = (polar: number) => Array.from({ length: 240 }, (_, i) => new THREE.Vector3(...dirAt(polar, i * 1.5)));
const meridian = (az: number, from: number, to: number) => Array.from({ length: Math.round(Math.abs(to - from)) + 1 }, (_, i) => new THREE.Vector3(...dirAt(from + Math.sign(to - from) * i, az)));

const Roads: React.FC = () => {
  const g = useMemo(() => {
    const roads: { pts: THREE.Vector3[]; closed: boolean; lift: number }[] = [
      { pts: circle(BELT_POLAR), closed: true, lift: 0.05 },
      { pts: circle(CITY_POLAR), closed: true, lift: 0.07 },
      ...HIGHWAYS.map((az) => ({ pts: meridian(az, BELT_POLAR, CITY_POLAR), closed: false, lift: 0.06 })),
      ...CITIES.map((c) => ({ pts: meridian(c.az, CITY_POLAR, CITY_POLAR + 23), closed: false, lift: 0.06 })),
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
    const rings = 10, segs = 56, R = CITY_R + 0.6, pos: number[] = [], idx: number[] = [];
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
  return <TempleGate l={l} />;
};

// ---------------------------------------------------------------- street things
const Tree: React.FC<{ kind: City['trees']; season?: Season }> = ({ kind, season }) => {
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

const CityDecor: React.FC<{ c: City; season?: Season }> = ({ c, season }) => {
  const day = Math.floor(Date.now() / 86400000);
  const trees: [number, number][] = [[2.4, 2.3], [-2.4, 2.3], [2.4, -2.3], [-2.4, -2.3], [10.3, 2.3], [-10.3, -2.3], [2.3, 10.3], [-2.3, -10.3], [6.4, -2.3], [-6.4, 2.3]];
  const lights: [number, number, number][] = [[6.4, 2.1, Math.PI], [-6.4, -2.1, 0], [2.1, 6.4, Math.PI / 2], [-2.1, -6.4, -Math.PI / 2], [10.4, -2.1, 0], [-10.4, 2.1, Math.PI]];
  const color = { la: '#ff7a3d', nyc: '#1f5fd6', london: '#c8102e', tokyo: '#e8452c' }[c.id];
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
type Car = { polar: number; az: number; dir: 1 | -1; speed: number; v: Vehicle };
const Traffic: React.FC<{ me: React.MutableRefObject<V3> }> = ({ me }) => {
  const cars = useMemo<Car[]>(() => {
    const out: Car[] = []; let k = 0;
    const add = (polar: number, n: number, sp: number) => { for (let i = 0; i < n; i++, k++) { const dir = (i % 2 ? -1 : 1) as 1 | -1; const [c, c2] = CAR_COLORS[k % CAR_COLORS.length]; out.push({ polar: polar + dir * (0.55 / TR) * (180 / Math.PI), az: (i * 360) / n + k * 7, dir, speed: sp * (0.85 + (k % 3) * 0.12), v: { id: `traffic-${k}`, name: 'Car', emoji: '🚗', model: k % 5 === 4 ? 'scooter' : 'car', price: 0, speed: 1, what: '', c, c2 } }); } };
    add(CITY_POLAR, 8, 3.2); add(BELT_POLAR, 4, 2.6);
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
      const n = tmp.p.set(...dirAt(c.polar, c.az)).normalize();
      tmp.f.set(...dirAt(c.polar, c.az + c.dir)).normalize().sub(n).normalize(); // driving direction
      tmp.e.crossVectors(n, tmp.f).normalize(); tmp.z.copy(tmp.f);
      tmp.m.makeBasis(tmp.e, n, tmp.z); g.quaternion.setFromRotationMatrix(tmp.m);
      g.position.copy(n).multiplyScalar(TR + 0.07);
    });
  });
  return <>{cars.map((c, i) => <group key={i} ref={(g) => { refs.current[i] = g; }}><group scale={0.85}><VehicleModel v={c.v} /></group></group>)}</>;
};

export const EarthCities: React.FC<{ me: React.MutableRefObject<V3>; season?: Season }> = ({ me, season }) => (
  <>
    <Roads />
    {CITIES.map((c) => (
      <group key={c.id}>
        <Plaza c={c} />
        {c.lots.map((l, i) => <InCity key={i} c={c} x={l.x} z={l.z} rot={FACE[l.face]}><Lot l={l} /></InCity>)}
        <CityDecor c={c} season={season} />
      </group>
    ))}
    <Traffic me={me} />
  </>
);
