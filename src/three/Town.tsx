// A town on any planet or moon: walk (or ride) around a small round world. The landing pad is at the top,
// with the planet's guide, the Recycling Center, Rocket Mechanic, Trading Post, Real Estate office and
// Vehicle Garage in a ring around it, and your homes farther out. Until you finish the survival mission,
// a dome keeps you near the pad. Weather, gravity and the sky come from the real planet.
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Sparkles } from '@react-three/drei';
import { FastCanvas, Fx } from './FastCanvas';
import { Scientist } from './Scientist';
import { RocketModel } from './RocketModel';
import { Label } from './Label';
import { PetModel } from './Pets';
import { candy, glow } from './Toys';
import { IslandPlayers } from './OnlinePlayers';
import { Terrain, TerrainSky, terrainHeight, setTerrainWorld, terrainSolids, terrainMarks, markDir, sunlight, airless } from './Terrain';
import { type Body, type BuildingId, type Vehicle } from '../data/universe';
import type { Look } from '../store/progress';
import type { RocketSpec } from '../data/galaxy';
import type { Mods } from '../data/rocketParts';
import { PETS, type PetKind } from '../data/shop';
import { DEFAULT_LOOK, type HairStyle } from '../store/progress';
import { move as sendMove } from '../net/mmo';
import { Interior, type RoomId, type InteriorEvents } from './Interior';
import { Model } from './Furniture';
import type { RealRocket } from '../data/realRockets';
import type { LabItem } from '../data/labs';
import { look as drag, resetLook as resetDrag } from '../utils/dragLook';
import { HolidayDecor } from './Holiday';
import { SeasonDecor } from './Season';
import { useHoliday, useSeason, type Season } from '../data/holidays';

export const TR = 26; // town planet radius
export const DOME = 33 * (Math.PI / 180); // how far from the pad you can go before survival (angle)
export type TownInput = { x: number; y: number; keys: Record<string, boolean>; jump: boolean };
export type TownEvents = {
  onNear: (b: string | null) => void; // a building id, home:<plot>, lot:<plot>, friend:<id>, car, or tele (the Teleport Center)
  onDoor: (b: RoomId) => void; // walked up to a shop's front door
  onSpot: (i: number) => void; // walked into a mission item
  onDome: () => void; // bumped the survival dome
  onTick: (t: { riding: boolean; moving: boolean; dt: number }) => void;
  onMark?: (m: { name: string; fact: string; kind: string } | null) => void; // walked up to a real landmark (a volcano, a lander, a lake…), or away from it (null)
};
export type Spot = { p: [number, number, number]; emoji: string };

const UP = new THREE.Vector3(0, 1, 0);
/** a point on the town planet: angle from the top (pad) and angle around */
export const townPoint = (polar: number, az: number, r = TR): [number, number, number] => [Math.sin(polar) * Math.cos(az) * r, Math.cos(polar) * r, Math.sin(polar) * Math.sin(az) * r];
export const BUILDINGS: { id: BuildingId; name: string; emoji: string; az: number; color: string; roof: string }[] = [
  { id: 'npc', name: '', emoji: '❗', az: 0, color: '', roof: '' },
  { id: 'recycle', name: 'Recycling Center', emoji: '♻️', az: 60, color: '#7bdc5a', roof: '#2f9e57' },
  { id: 'mechanic', name: 'Rocket Mechanic', emoji: '🔧', az: 120, color: '#ffb23f', roof: '#ff7a3d' },
  { id: 'shop', name: 'Trading Post', emoji: '🛍️', az: 180, color: '#ff9ad0', roof: '#ff5fa2' },
  { id: 'realty', name: 'Real Estate', emoji: '🏡', az: 240, color: '#46c2ff', roof: '#1f5fd6' },
  { id: 'garage', name: 'Vehicle Dealership', emoji: '🚙', az: 300, color: '#b07cff', roof: '#7c4dff' },
];
/** every town's Teleport Center: a glowing pad across the landing pad from where you arrive */
export const TELE_POINT = townPoint(11 * (Math.PI / 180), 270 * (Math.PI / 180));
/** the holiday centerpiece in Violet Town (a Christmas tree, the New Year ball…), straight ahead when you land */
export const HOLI_POINT = townPoint(15 * (Math.PI / 180), 90 * (Math.PI / 180));
const BPOLAR = 19 * (Math.PI / 180);
export const buildingPoint = (az: number) => townPoint(BPOLAR, (az * Math.PI) / 180);
/** where each home you own on this world stands */
export const homePoint = (k: number) => townPoint(40 * (Math.PI / 180), ((30 + k * 72) * Math.PI) / 180);
/** the carport next to each home, where your vehicle waits for you */
export const carportPoint = (k: number) => townPoint(40 * (Math.PI / 180), ((30 + k * 72 + 11.5) * Math.PI) / 180);
/** friends' houses go next door to yours, down the same street */
export const friendPoint = (base: number, j: number) => townPoint(40 * (Math.PI / 180), ((30 + base * 72 - 15 - j * 14) * Math.PI) / 180);
/** each shop's front door (on the side that faces the landing pad), and the spot just outside it */
export function doorPoint(az: number, out = 0): THREE.Vector3 {
  const n = new THREE.Vector3(...buildingPoint(az)).normalize();
  const t = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
  return n.multiplyScalar(TR).addScaledVector(t, 2.45 + out).normalize();
}
export type Lot = { id: string; name: string; emoji: string; price: number; slot: number; own: boolean };
export type FriendHouse = { id: number; nick: string; j: number };

// ---------------------------------------------------------------- walking on a ball
type Walker = { n: THREE.Vector3; f: THREE.Vector3; walk: React.MutableRefObject<number>; up: number; vy: number };
const tmp = { a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4() };
const camTmp = new THREE.Vector3(), camTmp2 = new THREE.Vector3(), camP0 = new THREE.Vector3(), camMid = new THREE.Vector3(), camF = new THREE.Vector3();
function step(w: Walker, fwd: number, turn: number, dt: number) {
  if (turn) { tmp.q.setFromAxisAngle(w.n, turn * dt); w.f.applyQuaternion(tmp.q); }
  if (fwd) { w.n.addScaledVector(w.f, (fwd * dt) / TR).normalize(); w.f.addScaledVector(w.n, -w.f.dot(w.n)).normalize(); }
  w.walk.current += ((Math.abs(fwd) > 0.1 ? 1 : 0) - w.walk.current) * Math.min(1, dt * 8);
}
function follow(w: Walker, target: THREE.Vector3, speed: number, dt: number, stopAt: number) {
  tmp.a.copy(target).normalize().sub(w.n).multiplyScalar(TR); const d = tmp.a.length();
  tmp.a.addScaledVector(w.n, -tmp.a.dot(w.n));
  if (d < stopAt || tmp.a.lengthSq() < 1e-6) { step(w, 0, 0, dt); return; }
  w.f.lerp(tmp.a.normalize(), Math.min(1, dt * 5)).addScaledVector(w.n, -w.f.dot(w.n)).normalize();
  step(w, Math.min(speed, d * 2), 0, dt);
}
function place(o: THREE.Object3D, w: Walker, lift = 0) {
  tmp.b.crossVectors(w.n, w.f).normalize(); tmp.m.makeBasis(tmp.b, w.n, w.f); o.quaternion.setFromRotationMatrix(tmp.m);
  o.position.copy(w.n).multiplyScalar(TR + terrainHeight(w.n) + w.up + lift);
}
export const OnGround: React.FC<{ p: [number, number, number]; lift?: number; face?: number; children: React.ReactNode }> = ({ p, lift = 0, face = 0, children }) => {
  const t = useMemo(() => {
    const n = new THREE.Vector3(...p).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, n);
    // turn to face the pad at the top
    const toTop = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const localZ = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    let ang = Math.atan2(new THREE.Vector3().crossVectors(localZ, toTop).dot(n), localZ.dot(toTop));
    if (!Number.isFinite(ang)) ang = 0;
    q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, ang + face));
    return { pos: n.multiplyScalar(TR + lift + terrainHeight(n)), q };
  }, [p, lift, face]);
  return <group position={t.pos} quaternion={t.q}>{children}</group>;
};

// ---------------------------------------------------------------- the ground
const Ground: React.FC<{ b: Body; season?: Season }> = ({ b, season }) => {
  const L = b.land!; const pal = L.palette;
  return (
    <>
      <Terrain b={b} season={season} />
      {/* the town square: a big flat pad around the landing spot */}
      <OnGround p={[0, TR, 0]} lift={0.02}><mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[TR * Math.sin(BPOLAR) + 2.6, 48]} /><meshStandardMaterial color={L.surface === 'cloud' ? '#e8e4f4' : '#ffffff'} transparent opacity={L.surface === 'earth' ? 0.0 : 0.32} roughness={0.6} /></mesh></OnGround>
      {L.surface === 'cloud' && <CloudPuffs color={pal.ground} />}
      {L.surface === 'station' && <SolarWings />}
      {L.surface === 'earth' && <Trees season={season} />}
    </>
  );
};
const CloudPuffs: React.FC<{ color: string }> = ({ color }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: 0.9 }), [color]);
  const puffs = useMemo(() => Array.from({ length: 40 }, (_, i) => ({ p: townPoint((52 + (i * 37) % 110) * Math.PI / 180, i * 2.4), s: 1.5 + (i % 4) * 0.7 })), []);
  return <>{puffs.map((q, i) => <OnGround key={i} p={q.p} lift={-0.6}><mesh material={m} scale={[q.s * 1.6, q.s * 0.7, q.s]}><sphereGeometry args={[1, 14, 10]} /></mesh></OnGround>)}</>;
};
const SolarWings: React.FC = () => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a4aa8', metalness: 0.5, roughness: 0.3, emissive: '#0a1a5a' }), []);
  return <>{[0, 90, 180, 270].map((az) => <OnGround key={az} p={townPoint(Math.PI / 2, (az * Math.PI) / 180)}><mesh material={m} position={[0, 6, 0]}><boxGeometry args={[4, 12, 0.2]} /></mesh></OnGround>)}</>;
};
const LEAVES: Record<Season | 'any', string[]> = {
  any: ['#3ee0b5', '#7bdc5a', '#2f9e57'],
  winter: ['#3ee0b5', '#7bdc5a', '#2f9e57'], // evergreen under the snow
  spring: ['#ffb3d1', '#ffd6e8', '#8fe06a'], // cherry blossoms
  summer: ['#2fb84f', '#4fd46a', '#1f8f45'],
  fall: ['#ff8a2a', '#e8452c', '#ffc93c'],
};
const Trees: React.FC<{ season?: Season }> = ({ season }) => {
  const snowy = season === 'winter';
  const m = useMemo(() => ({ trunk: candy('#c8875a'), leaf: LEAVES[season || 'any'].map((c) => candy(c)), snow: candy('#ffffff', { roughness: 0.7 }) }), [season]);
  const t = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ p: townPoint((38 + (i * 29) % 110) * Math.PI / 180, i * 1.9), c: i % 3, s: 0.8 + (i % 4) * 0.2 }))
    .filter((q) => { const n = new THREE.Vector3(...q.p).normalize(); return terrainHeight(n) > -0.05 && !terrainSolids().some((x) => x.n.distanceTo(n) * TR < x.r + 1); }), []); // not in the sea or inside a mountain
  return <>{t.map((q, i) => <OnGround key={i} p={q.p}><group scale={q.s}><mesh material={m.trunk} position={[0, 0.6, 0]}><cylinderGeometry args={[0.15, 0.2, 1.2, 8]} /></mesh><mesh material={m.leaf[q.c]} position={[0, 1.6, 0]}><sphereGeometry args={[0.8, 14, 10]} /></mesh>{snowy && <mesh material={m.snow} position={[0, 1.95, 0]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>}</group></OnGround>)}</>;
};

// ---------------------------------------------------------------- buildings
const Teleporter: React.FC = () => {
  const ring = useRef<THREE.Group>(null);
  const m = useMemo(() => ({
    base: candy('#2a1a5e', { roughness: 0.4 }),
    glow: new THREE.MeshBasicMaterial({ color: '#7fe8ff', toneMapped: false }),
    beam: new THREE.MeshBasicMaterial({ color: '#b07cff', transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }),
  }), []);
  useFrame((_, dt) => { if (ring.current) { ring.current.rotation.y += dt * 1.6; ring.current.position.y = 1.4 + Math.sin(performance.now() / 500) * 0.25; } });
  return (
    <group>
      <mesh material={m.base} position={[0, 0.12, 0]}><cylinderGeometry args={[1.7, 1.9, 0.24, 32]} /></mesh>
      <mesh material={m.glow} position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.15, 1.45, 40]} /></mesh>
      <mesh material={m.beam} position={[0, 2.2, 0]}><cylinderGeometry args={[1.1, 1.3, 4, 24, 1, true]} /></mesh>
      <group ref={ring}>
        <mesh material={m.glow} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.25, 0.07, 8, 40]} /></mesh>
        <mesh material={m.glow} rotation={[Math.PI / 2.4, 0, 0]} position={[0, 0.9, 0]}><torusGeometry args={[0.9, 0.05, 8, 32]} /></mesh>
      </group>
      <Billboard position={[0, 4.6, 0]}><Label fontSize={0.42} color="#7fe8ff" outlineWidth={0.07} outlineColor="#1d0b4f">🌀 Teleport Center</Label></Billboard>
    </group>
  );
};

const Building: React.FC<{ id: BuildingId; name: string; emoji: string; color: string; roof: string; locked: boolean }> = ({ name, emoji, color, roof, locked }) => {
  const m = useMemo(() => ({ wall: candy(color, { roughness: 0.5 }), roof: candy(roof), door: candy('#3a2a4a'), glass: new THREE.MeshStandardMaterial({ color: '#bfe8ff', emissive: '#46c2ff', emissiveIntensity: 0.5 }) }), [color, roof]);
  return (
    <group>
      <mesh material={m.wall} position={[0, 1.3, 0]}><boxGeometry args={[3.6, 2.6, 3]} /></mesh>
      <mesh material={m.roof} position={[0, 2.6, 0]} scale={[1, 0.7, 0.85]}><sphereGeometry args={[2.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh material={m.roof} position={[0, 2.7, 1.52]}><boxGeometry args={[3.8, 0.3, 0.12]} /></mesh>
      <mesh material={m.door} position={[0, 0.85, 1.51]}><boxGeometry args={[1, 1.7, 0.06]} /></mesh>
      <mesh material={m.glass} position={[0.32, 0.85, 1.55]}><circleGeometry args={[0.07, 10]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.glass} position={[s * 1.15, 1.55, 1.52]}><planeGeometry args={[0.7, 0.6]} /></mesh>)}
      <mesh position={[0, 0.03, 2.5]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.7, 0.95, 28]} /><meshBasicMaterial color={locked ? '#888888' : '#ffd23f'} transparent opacity={0.8} toneMapped={false} /></mesh>
      <Billboard position={[0, 4.6, 0]}><Label fontSize={0.42} color="#ffffff" outlineWidth={0.07} outlineColor="#1d0b4f">{`${locked ? '🔒' : emoji} ${name}`}</Label></Billboard>
    </group>
  );
};
const Home: React.FC<{ name: string; emoji: string; roof?: string; color?: string }> = ({ name, emoji, roof = '#ff5fa2', color = '#ffe680' }) => {
  const m = useMemo(() => ({ wall: candy('#fff4e0'), roof: candy(roof), door: candy('#7c4dff') }), [roof]);
  return (
    <group>
      <mesh material={m.wall} position={[0, 1.1, 0]}><boxGeometry args={[3, 2.2, 2.6]} /></mesh>
      <mesh material={m.roof} position={[0, 2.8, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[2.4, 1.4, 4]} /></mesh>
      <mesh material={m.door} position={[0, 0.7, 1.32]}><boxGeometry args={[0.8, 1.4, 0.1]} /></mesh>
      <group position={[1.6, 0, 1.6]} scale={0.8}><Model id="flower-bed" /></group>
      <group position={[-1.9, 0, 1.7]} scale={0.9}><Model id="tree-blossom" /></group>
      <Billboard position={[0, 4, 0]}><Label fontSize={0.4} color={color} outlineWidth={0.06} outlineColor="#1d0b4f">{`${emoji} ${name}`}</Label></Billboard>
    </group>
  );
};
const Carport: React.FC = () => (
  <group>
    {[[-1.2, -1.1], [1.2, -1.1], [-1.2, 1.1], [1.2, 1.1]].map(([x, z], i) => <mesh key={i} position={[x, 1.1, z]}><cylinderGeometry args={[0.07, 0.07, 2.2, 8]} /><meshStandardMaterial color="#ffffff" /></mesh>)}
    <mesh position={[0, 2.25, 0]}><boxGeometry args={[2.8, 0.14, 2.8]} /><meshStandardMaterial color="#7c4dff" /></mesh>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.6, 2.6]} /><meshStandardMaterial color="#d9d3e8" /></mesh>
  </group>
);
const ForSale: React.FC<{ name: string; emoji: string; price: number }> = ({ name, emoji, price }) => (
  <group>
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.6, 3.2]} /><meshStandardMaterial color="#c8a77a" transparent opacity={0.65} /></mesh>
    {[[-1.8, 0], [1.8, 0], [0, -1.6]].map(([x, z], i) => <mesh key={i} position={[x, 0.25, z]} rotation={[0, i === 2 ? 0 : Math.PI / 2, 0]}><boxGeometry args={[i === 2 ? 3.6 : 3.2, 0.08, 0.08]} /><meshStandardMaterial color="#ffffff" /></mesh>)}
    <group position={[1.1, 0, 1.3]}><Model id="sign-sale" /></group>
    <Billboard position={[0, 2.4, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${emoji} ${name} · 🪙 ${price}`}</Label></Billboard>
  </group>
);

// ---------------------------------------------------------------- vehicles (one simple model per kind)
/** flying rides float above the ground and bob, with a soft shadow underneath (jetpacks fly high!) */
const HOVER: Partial<Record<Vehicle['model'], number>> = { jetpack: 1.8, drone: 1.3, glider: 0.9, board: 0.5, blimp: 0.7 };
export const Hover: React.FC<{ v: Vehicle | null | undefined; seed?: number; children: React.ReactNode }> = ({ v, seed = 0, children }) => {
  const g = useRef<THREE.Group>(null), sh = useRef<THREE.Mesh>(null), fl = useRef<THREE.Mesh>(null);
  const h = (v && HOVER[v.model]) || 0;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed, y = h ? h + Math.sin(t * 2.6) * h * 0.09 : 0;
    if (g.current) { g.current.position.y = y; g.current.rotation.z = h ? Math.sin(t * 1.7) * 0.05 : 0; g.current.rotation.x = h ? Math.sin(t * 1.3) * 0.04 : 0; }
    if (sh.current) { const k = 1 - Math.min(0.5, y / 5); sh.current.scale.setScalar(k); ((sh.current.material as THREE.MeshBasicMaterial).opacity = 0.3 * k); }
    if (fl.current) fl.current.scale.set(1, 0.8 + Math.sin(t * 31) * 0.25 + Math.sin(t * 17) * 0.15, 1);
  });
  return (<>
    {h > 0 && <mesh ref={sh} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}><circleGeometry args={[0.7, 20]} /><meshBasicMaterial color="#000000" transparent opacity={0.3} depthWrite={false} /></mesh>}
    <group ref={g}>{children}
      {v?.model === 'jetpack' && <mesh ref={fl} position={[0, 0.1, -0.45]}><coneGeometry args={[0.22, 1.1, 10]} /><meshBasicMaterial color="#ffd36a" transparent opacity={0.75} toneMapped={false} /></mesh>}
    </group>
  </>);
};
export const VehicleModel: React.FC<{ v: Vehicle }> = ({ v }) => {
  const m = useMemo(() => ({ a: candy('#ffffff'), b: candy('#ff5fa2'), c: candy('#46c2ff'), d: candy('#3a2a4a'), y: candy('#ffd23f') }), []);
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (spin.current) spin.current.rotation.y += dt * 18; });
  const wheels = (n: number, w = 0.7, l = 1.2) => Array.from({ length: n }).map((_, i) => { const row = Math.floor(i / 2), side = i % 2 ? 1 : -1; return <mesh key={i} material={m.d} position={[side * w, 0.3, -l / 2 + (row / Math.max(1, n / 2 - 1)) * l]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 0.22, 14]} /></mesh>; });
  switch (v.model) {
    case 'bike': return <group><mesh material={m.b} position={[0, 0.7, 0]}><boxGeometry args={[0.15, 0.15, 1.3]} /></mesh><mesh material={m.d} position={[0, 0.35, 0.7]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.32, 0.06, 8, 20]} /></mesh><mesh material={m.d} position={[0, 0.35, -0.7]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.32, 0.06, 8, 20]} /></mesh></group>;
    case 'rover': case 'crawler': return <group><mesh material={v.model === 'rover' ? m.a : m.y} position={[0, 0.75, 0]}><boxGeometry args={[1.4, 0.35, 1.9]} /></mesh>{wheels(6, 0.85, 1.6)}<mesh material={m.c} position={[0.4, 1.5, 0.6]}><boxGeometry args={[0.25, 0.25, 0.25]} /></mesh><mesh material={m.a} position={[0.4, 1.15, 0.6]}><cylinderGeometry args={[0.04, 0.04, 0.6]} /></mesh></group>;
    case 'blimp': return <group position={[0, 1.6, 0]}><mesh material={m.y} scale={[1, 1, 2]}><sphereGeometry args={[0.9, 20, 14]} /></mesh><mesh material={m.a} position={[0, -1.1, 0]}><boxGeometry args={[0.7, 0.4, 1]} /></mesh></group>;
    case 'glider': return <group position={[0, 0.6, 0]}><mesh material={m.c} scale={[1, 0.15, 1]}><sphereGeometry args={[1.3, 20, 10]} /></mesh><mesh material={m.b} position={[0, 0.1, -0.9]}><boxGeometry args={[2.4, 0.06, 0.4]} /></mesh></group>;
    case 'sled': return <group><mesh material={m.c} position={[0, 0.45, 0]}><boxGeometry args={[1, 0.3, 1.8]} /></mesh>{[-1, 1].map((s) => <mesh key={s} material={m.a} position={[s * 0.45, 0.15, 0]}><boxGeometry args={[0.08, 0.08, 2]} /></mesh>)}</group>;
    case 'sub': return <group position={[0, 0.6, 0]}><mesh material={m.y} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.6, 1.2, 8, 16]} /></mesh><mesh material={m.c} position={[0, 0.5, 0.3]}><sphereGeometry args={[0.35, 14, 10]} /></mesh></group>;
    case 'drone': return <group position={[0, 1.2, 0]}><mesh material={m.a}><boxGeometry args={[1, 0.3, 1]} /></mesh><group ref={spin}>{[0, 1, 2, 3].map((i) => <mesh key={i} material={m.d} position={[Math.cos(i * 1.57) * 0.8, 0.3, Math.sin(i * 1.57) * 0.8]}><boxGeometry args={[0.7, 0.03, 0.12]} /></mesh>)}</group></group>;
    case 'hopper': return <group><mesh material={m.b} position={[0, 0.9, 0]}><sphereGeometry args={[0.6, 16, 12]} /></mesh>{[-1, 1].map((s) => <mesh key={s} material={m.d} position={[s * 0.5, 0.35, 0]} rotation={[0, 0, s * 0.4]}><cylinderGeometry args={[0.06, 0.06, 0.8]} /></mesh>)}</group>;
    case 'board': return <group><mesh material={m.b} position={[0, 0.4, 0]}><boxGeometry args={[0.8, 0.1, 1.8]} /></mesh><mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.7, 20]} /><meshBasicMaterial color="#7fe8ff" transparent opacity={0.5} toneMapped={false} /></mesh></group>;
    case 'sail': return <group><mesh material={m.a} position={[0, 0.35, 0]}><boxGeometry args={[0.9, 0.12, 2]} /></mesh><mesh material={m.y} position={[0, 1.8, -0.2]}><coneGeometry args={[0.9, 2.6, 3]} /></mesh></group>;
    case 'jetpack': return <group position={[0, 0.9, -0.45]}>{[-1, 1].map((s) => <mesh key={s} material={m.a} position={[s * 0.22, 0, 0]}><capsuleGeometry args={[0.16, 0.5, 6, 10]} /></mesh>)}<mesh position={[0, -0.6, 0]}><coneGeometry args={[0.18, 0.5, 10]} /><meshBasicMaterial color="#ffb23f" toneMapped={false} /></mesh></group>;
  }
  return null;
};

// ---------------------------------------------------------------- weather
const WEATHER: Record<string, { color: string; count: number; size: number; speed: number } | null> = {
  none: null, wind: { color: '#dfe8ff', count: 140, size: 5, speed: 3 }, dust: { color: '#ffb48a', count: 160, size: 6, speed: 1.2 },
  acid: { color: '#d8ff6a', count: 120, size: 4, speed: 1.5 }, snow: { color: '#ffffff', count: 160, size: 5, speed: 0.4 }, methane: { color: '#ffb23f', count: 120, size: 4, speed: 1.4 },
  geysers: { color: '#e8f7ff', count: 80, size: 6, speed: 1 }, volcano: { color: '#ff7a2a', count: 90, size: 7, speed: 0.8 }, heat: { color: '#ffd23f', count: 70, size: 4, speed: 0.6 },
  storm: { color: '#ffe0c0', count: 120, size: 5, speed: 2 }, sparkle: { color: '#ffffff', count: 60, size: 3, speed: 0.3 },
};

// ---------------------------------------------------------------- you, your pet and the other scientists
type Props = {
  body: Body; look: Look; spec: RocketSpec; mods?: Mods; pet: PetKind | null; petWear?: string | null;
  riding: Vehicle | null; free: boolean; spots: Spot[]; got: Set<number>; homes: { id: string; name: string; emoji: string }[];
  npcLook: Look; npcBusy: boolean; input: React.MutableRefObject<TownInput>; ev: TownEvents; active: boolean; online: boolean; startAt?: BuildingId | null;
  bots?: number; filmCam?: string | null; // film mode: pretend kids, and a camera move instead of the chase camera
  lots: Lot[]; friends: FriendHouse[]; parked: [number, number, number] | null; where: React.MutableRefObject<[number, number, number]>;
  inside: RoomId | null; iev: InteriorEvents; ownsVehicle: boolean; rockets: RealRocket[]; seen: string[]; brands: LabItem[];
};
/** dev only: ?view=20 lifts the camera up high to look over the land */
const DEV_VIEW = import.meta.env.DEV && typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('view') || 0) : 0;
const ROOM_AT: [number, number, number] = [0, 600, 0]; // the insides of the shops are built far above the town
const World: React.FC<Props> = ({ body, look, spec, mods, pet, petWear, riding, free, spots, got, npcLook, npcBusy, input, ev, active, online, bots = 0, filmCam = null, lots, friends, parked, where, inside, iev, ownsVehicle, rockets, seen, brands }) => {
  const L = body.land!; const pal = L.palette;
  setTerrainWorld(body.id); // the ground's shape for this world (walking, buildings and landmarks all use it)
  const { camera } = useThree();
  const me = useMemo<Walker>(() => {
    // dev only: ?spawn=polar,az,turn starts you somewhere else on the planet (for checking landmarks)
    const sp = import.meta.env.DEV ? new URLSearchParams(location.search).get('spawn')?.split(',').map(Number) : null;
    const n = new THREE.Vector3(...townPoint(((sp?.[0] ?? 6) * Math.PI) / 180, ((sp?.[1] ?? 90) * Math.PI) / 180)).normalize();
    const f = sp ? new THREE.Vector3(Math.cos((sp[0] * Math.PI) / 180) * Math.cos((sp[1] * Math.PI) / 180), -Math.sin((sp[0] * Math.PI) / 180), Math.cos((sp[0] * Math.PI) / 180) * Math.sin((sp[1] * Math.PI) / 180)).normalize() // facing away from the pad
      : new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize();
    if (sp?.[2]) f.applyAxisAngle(n, (sp[2] * Math.PI) / 180);
    return { n, f, walk: { current: 0 }, up: 0, vy: 0 };
  }, []);
  const buddy = useMemo<Walker>(() => ({ n: me.n.clone(), f: me.f.clone(), walk: { current: 0 }, up: 0, vy: 0 }), [me]);
  const meG = useRef<THREE.Group>(null), petG = useRef<THREE.Group>(null);
  const happy = useRef(0);
  const camPos = useMemo(() => new THREE.Vector3(), []), want = useMemo(() => new THREE.Vector3(), []), look2 = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { resetDrag(); }, []);
  const first = useRef(true); const near = useRef<string | null>(null); const lastDome = useRef(0);
  const grav = Math.max(0.15, L.gravity) * 9.8;
  const homeSpots = useMemo(() => lots.map((h) => ({ ...h, p: new THREE.Vector3(...homePoint(h.slot)) })), [lots]);
  const base = lots.find((l) => l.own)?.slot ?? 0;
  const friendSpots = useMemo(() => friends.map((f) => ({ ...f, p: new THREE.Vector3(...friendPoint(base, f.j)) })), [friends, base]);
  const doors = useMemo(() => BUILDINGS.filter((b) => b.id !== 'npc').map((b) => ({ id: b.id as RoomId, p: doorPoint(b.az) })), []);
  const parkedV = useMemo(() => (parked ? new THREE.Vector3(...parked).normalize() : null), [parked]);
  const insideRef = useRef(inside); insideRef.current = inside;
  const lastDoor = useRef(-9);
  // coming back out of a shop: a few steps out from its door (past where "Go in" shows), facing the town square,
  // so pushing up walks away from the shop
  const prevInside = useRef<RoomId | null>(null);
  useEffect(() => {
    const was = prevInside.current; prevInside.current = inside;
    if (was && !inside) {
      const b = BUILDINGS.find((x) => x.id === was)!; const n = doorPoint(b.az, 2.6);
      me.n.copy(n); me.f.set(0, 1, 0).addScaledVector(n, -n.y).normalize(); me.up = 0; me.vy = 0;
      buddy.n.copy(n); first.current = true;
    }
  }, [inside, me, buddy]);
  const bpts = useMemo(() => BUILDINGS.map((b) => ({ id: b.id, p: new THREE.Vector3(...buildingPoint(b.az)) })), []);
  const teleV = useMemo(() => new THREE.Vector3(...TELE_POINT).normalize(), []);
  const spotV = useMemo(() => spots.map((s) => new THREE.Vector3(...s.p)), [spots]);
  const gotRef = useRef(got); gotRef.current = got;
  useEffect(() => { happy.current++; }, [got.size]);
  const marks = useMemo(() => terrainMarks().map((m) => ({ m: { name: m.name!, fact: m.fact!, kind: m.kind as string }, n: markDir(m), r: (m.solid || 0) + 3.2 })), [body.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const nearMark = useRef<string | null>(null);
  const wind = L.weather === 'wind' && !free; // before the Anchor Boots, Neptune's wind pushes you around
  const seasonNow = useSeason(), season = body.id === 'earth' && !filmCam ? seasonNow : undefined; // Earth follows the real seasons (snow in winter, blossoms in spring…)
  const holiday = useHoliday(), holi = body.id === 'earth' && !filmCam ? holiday : null; // Violet Town dresses up for the holidays
  const holiRef = useRef(holi); holiRef.current = holi;
  const holiV = useMemo(() => new THREE.Vector3(...HOLI_POINT).normalize(), []);

  useFrame((st, dtRaw) => {
    if (insideRef.current) return; // the shop's own camera and controls take over
    const dt = Math.min(dtRaw, 0.05), k = input.current.keys, now = st.clock.elapsedTime;
    let fwd = active ? input.current.y : 0, turn = active ? -input.current.x : 0;
    if (filmCam) {
      // (no hops on floaty worlds: on Europa a jump would carry you out of the shot)
      // wander around town for the camera: drift in lazy curves, and turn back toward the middle before leaving town
      fwd = riding ? 0.3 : 0.55; turn = Math.sin(now * 0.35) * 0.45;
      const polar = Math.acos(Math.max(-1, Math.min(1, me.n.y)));
      if (polar > 0.3) { tmp.a.set(0, 1, 0).addScaledVector(me.n, -me.n.y).normalize(); tmp.b.crossVectors(me.n, me.f); turn = tmp.a.dot(tmp.b) > 0 ? 0.9 : -0.9; }
      if (Math.sin(now * 1.7) > 0.995 && me.up <= 0.001 && grav > 4) input.current.jump = true;
    }
    if (active) { if (k.arrowup || k.w) fwd = 1; if (k.arrowdown || k.s) fwd = -0.6; if (k.arrowleft || k.a) turn = 1; if (k.arrowright || k.d) turn = -1; }
    // looked around by dragging the screen? walking goes where the camera looks
    if (active && !filmCam && (fwd || turn) && drag.yaw) { me.f.applyAxisAngle(me.n, drag.yaw); drag.yaw = 0; }
    const speed = 5 * (riding ? riding.speed : 1);
    step(me, fwd * speed, turn * 2.5, dt);
    if (wind) { tmp.a.set(1, 0, 0).addScaledVector(me.n, -me.n.x).normalize(); me.n.addScaledVector(tmp.a, (Math.sin(now * 0.7) * 0.5 + 0.6) * 1.2 * dt / TR).normalize(); }
    // jump (gravity is the planet's real gravity, so the Moon is bouncy and Jupiter is heavy)
    if ((active || filmCam) && (input.current.jump || k[' ']) && me.up <= 0.001) { me.vy = 5.2; input.current.jump = false; }
    me.vy -= grav * dt; me.up = Math.max(0, me.up + me.vy * dt); if (me.up === 0) me.vy = 0;
    // the survival dome
    if (!free) {
      const polar = Math.acos(Math.min(1, me.n.y));
      if (polar > DOME) {
        tmp.a.set(0, 1, 0).addScaledVector(me.n, -me.n.y).normalize(); me.n.addScaledVector(tmp.a, (polar - DOME + 0.01)).normalize();
        if (now - lastDome.current > 2.5) { lastDome.current = now; ev.onDome(); }
      }
    }
    // keep out of buildings
    for (const b of bpts) { if (b.id === 'npc') continue; tmp.a.copy(b.p).normalize(); const d = tmp.a.distanceTo(me.n) * TR; if (d < 2.3) me.n.addScaledVector(tmp.b.copy(me.n).sub(tmp.a).normalize(), (2.3 - d) / TR).normalize(); }
    // walk up to a shop's door and you go in
    if (active && fwd > 0.1 && now - lastDoor.current > 1.2) for (const d of doors) { if (d.p.distanceTo(me.n) * TR < 1.0) { lastDoor.current = now; ev.onDoor(d.id); break; } }
    // your houses and your friends' houses are solid too
    for (const h of [...homeSpots.filter((x) => x.own), ...friendSpots]) { tmp.a.copy(h.p).normalize(); const d = tmp.a.distanceTo(me.n) * TR; if (d < 2.1) me.n.addScaledVector(tmp.b.copy(me.n).sub(tmp.a).normalize(), (2.1 - d) / TR).normalize(); }
    // the holiday centerpiece is solid too
    if (holiRef.current) { const d = holiV.distanceTo(me.n) * TR; if (d < 2.3) me.n.addScaledVector(tmp.b.copy(me.n).sub(holiV).normalize(), (2.3 - d) / TR).normalize(); }
    // mountains, volcanoes and landers are solid too
    for (const s of terrainSolids()) { const d = s.n.distanceTo(me.n) * TR; if (d < s.r) me.n.addScaledVector(tmp.b.copy(me.n).sub(s.n).normalize(), (s.r - d) / TR).normalize(); }
    // walked up to a real landmark? tell the kid about it
    let mk: (typeof marks)[number] | null = null;
    for (const x of marks) if (x.n.distanceTo(me.n) * TR < x.r) mk = x;
    if ((mk?.m.name || null) !== nearMark.current) { nearMark.current = mk?.m.name || null; ev.onMark?.(mk ? mk.m : null); }
    where.current = [me.n.x * TR, me.n.y * TR, me.n.z * TR];
    if (meG.current) place(meG.current, me);
    follow(buddy, me.n, speed * 1.1, dt, 1.6);
    if (petG.current) place(petG.current, buddy, 0.6 + Math.sin(now * 3) * 0.15);
    // what am I next to?
    let n: string | null = null;
    for (const b of bpts) { const door = b.id === 'npc' ? 3 : 4.2; if (tmp.a.copy(b.p).normalize().distanceTo(me.n) * TR < door) n = b.id; }
    for (const h of homeSpots) if (tmp.a.copy(h.p).normalize().distanceTo(me.n) * TR < 3.6) n = h.own ? `home:${h.id}` : `lot:${h.id}`;
    for (const f of friendSpots) if (tmp.a.copy(f.p).normalize().distanceTo(me.n) * TR < 3.4) n = `friend:${f.id}`;
    if (teleV.distanceTo(me.n) * TR < 2.4) n = 'tele';
    if (!riding && parkedV && parkedV.distanceTo(me.n) * TR < 2.6) n = 'car';
    if (n !== near.current) { near.current = n; ev.onNear(n as Parameters<TownEvents['onNear']>[0]); }
    spotV.forEach((p, i) => { if (!gotRef.current.has(i) && tmp.a.copy(p).normalize().distanceTo(me.n) * TR < 1.6 + me.up * 0.3) ev.onSpot(i); });
    ev.onTick({ riding: !!riding, moving: Math.abs(fwd) > 0.1, dt });
    if (online) sendMove([me.n.x * TR, me.n.y * TR, me.n.z * TR, me.f.x, me.f.y, me.f.z, me.up, me.walk.current > 0.5 ? 1 : 0]);
    // camera behind and above
    // behind and above you; drag the screen to swing the camera around, or higher and lower
    camF.copy(me.f).applyAxisAngle(me.n, drag.yaw); const ca = 0.6 + drag.pitch;
    want.copy(me.n).multiplyScalar(TR + Math.sin(ca) * 11.5 + me.up * 0.5).addScaledVector(camF, -Math.cos(ca) * 11.5);
    look2.copy(me.n).multiplyScalar(TR + 1.4 + me.up).addScaledVector(camF, 2);
    if (DEV_VIEW) { const base = TR + me.up; want.copy(me.n).multiplyScalar(base + DEV_VIEW).addScaledVector(me.f, -DEV_VIEW * 0.9); look2.copy(me.n).multiplyScalar(base).addScaledVector(me.f, DEV_VIEW * 0.5); }
    else if (filmCam) {
      tmp.b.crossVectors(me.n, me.f).normalize(); const base = TR + me.up;
      if (filmCam === 'orbit') { const a = now * 0.3; want.copy(me.n).multiplyScalar(base + 4.2).addScaledVector(me.f, Math.cos(a) * 10).addScaledVector(tmp.b, Math.sin(a) * 10); look2.copy(me.n).multiplyScalar(base + 1.2); }
      else if (filmCam === 'front') { want.copy(me.n).multiplyScalar(base + 2.2).addScaledVector(me.f, 7.5).addScaledVector(tmp.b, 1.5); look2.copy(me.n).multiplyScalar(base + 1.3); }
      else if (filmCam === 'crane') { const k2 = (Math.sin(now * 0.3 - 1.2) + 1) / 2; want.copy(me.n).multiplyScalar(base + 1.5 + k2 * 11).addScaledVector(me.f, -5 - k2 * 9).addScaledVector(tmp.b, 3); look2.copy(me.n).multiplyScalar(base + 0.5 - k2 * 2).addScaledVector(me.f, 2 + k2 * 4); }
      else if (filmCam === 'wide') { want.copy(me.n).multiplyScalar(base + 22).addScaledVector(me.f, -20); look2.copy(me.n).multiplyScalar(base).addScaledVector(me.f, 6); }
      else if (filmCam === 'low') { want.copy(me.n).multiplyScalar(base + 0.6).addScaledVector(me.f, 5).addScaledVector(tmp.b, -3.5); look2.copy(me.n).multiplyScalar(base + 2.2).addScaledVector(me.f, -2); }
    }
    // keep the camera out of the buildings: slide it in toward the player until it's in the open
    camP0.copy(me.n).multiplyScalar(TR + 1.2 + me.up);
    // (also when a building stands between the camera and you: from behind a shop, walking away from the camera
    // looked like walking back into the shop)
    for (let i = 0; i < 6; i++) {
      camTmp.copy(want).normalize(); const h = want.length() - TR;
      camMid.copy(camTmp).add(me.n).normalize();
      const by = (p: THREE.Vector3, r: number) => { camTmp2.copy(p).normalize(); return (h < 5.4 && camTmp.distanceTo(camTmp2) * TR < r) || (h < 9 && camMid.distanceTo(camTmp2) * TR < r); };
      const hit = bpts.some((b) => b.id !== 'npc' && by(b.p, 3.4)) || homeSpots.some((x) => x.own && by(x.p, 2.8));
      if (!hit) break; want.lerp(camP0, 0.3);
    }
    if (first.current) { camPos.copy(want); first.current = false; } else camPos.lerp(want, 1 - Math.exp(-dt * 5));
    camera.position.copy(camPos); camera.up.copy(me.n); camera.lookAt(look2);
  });

  const w = WEATHER[L.weather];
  const spotMat = useMemo(() => glow(pal.accent, 1.8), [pal.accent]);
  const pad = useMemo(() => glow('#ffd23f', 1.5), []);
  return (
    <>
      {inside && <Interior kind={inside} look={look} pet={pet} petWear={petWear} input={input} active={active} vehicle={L.vehicle} ownsVehicle={ownsVehicle} spec={spec} mods={mods} rockets={rockets} seen={seen} brands={brands} ev={iev} origin={ROOM_AT} />}
      <group visible={!inside}>
      <TerrainSky b={body} />
      <ambientLight intensity={airless(body.id) ? 0.32 : 0.6} />
      <hemisphereLight args={[pal.light, pal.ground2, airless(body.id) ? 0.6 : 1.1]} />
      <directionalLight position={[30, 60, 20]} intensity={sunlight(body.id)} color={pal.light} />
      <Ground b={body} season={season} />
      {/* the landing pad and your rocket */}
      <OnGround p={[0, TR, 0]}>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.4, 2.8, 48]} /><primitive object={pad} attach="material" /></mesh>
        <group position={[0, 0, -0.6]} scale={1.3}><RocketModel spec={spec} mods={mods} /></group>
      </OnGround>
      {/* the planet's guide */}
      <OnGround p={buildingPoint(0)}>
        <Scientist look={npcLook} wave scale={0.75} />
        <Billboard position={[0, 2.7, 0]}><Label fontSize={0.4} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{`${npcBusy ? '❗ ' : ''}${L.npc.name}`}</Label></Billboard>
        {npcBusy && <mesh position={[0, 3.7, 0]} material={pad}><sphereGeometry args={[0.25, 12, 10]} /></mesh>}
      </OnGround>
      {BUILDINGS.filter((b) => b.id !== 'npc').map((b) => <OnGround key={b.id} p={buildingPoint(b.az)}><Building {...b} locked={!free} /></OnGround>)}
      <OnGround p={TELE_POINT}><Teleporter /></OnGround>
      {holi && <HolidayDecor h={holi} />}
      {season && <SeasonDecor season={season} />}
      {lots.map((h) => h.own
        ? <React.Fragment key={h.id}><OnGround p={homePoint(h.slot)}><Home name={h.name} emoji={h.emoji} /></OnGround><OnGround p={carportPoint(h.slot)}><Carport /></OnGround></React.Fragment>
        : <OnGround key={h.id} p={homePoint(h.slot)}><ForSale name={h.name} emoji={h.emoji} price={h.price} /></OnGround>)}
      {friends.map((f) => <OnGround key={f.id} p={friendPoint(base, f.j)}><Home name={`${f.nick}’s house`} emoji="🤝" roof={['#46c2ff', '#7bdc5a', '#ffb23f', '#b07cff'][f.j % 4]} color="#bfe8ff" /></OnGround>)}
      {!riding && parked && (
        <OnGround p={parked} face={Math.PI / 2}>
          <VehicleModel v={L.vehicle} />
          <Billboard position={[0, 2.6, 0]}><Label fontSize={0.32} color="#ffd23f" outlineWidth={0.05} outlineColor="#1d0b4f">{`${L.vehicle.emoji} Your ${L.vehicle.name}`}</Label></Billboard>
        </OnGround>
      )}
      {/* mission items */}
      {spots.map((s, i) => !got.has(i) && (
        <OnGround key={i} p={s.p}>
          <mesh material={spotMat} position={[0, 0.9, 0]}><octahedronGeometry args={[0.45, 0]} /></mesh>
          <Billboard position={[0, 1.9, 0]}><Label fontSize={0.8}>{s.emoji}</Label></Billboard>
          <mesh position={[0, 4, 0]}><cylinderGeometry args={[0.15, 0.5, 8, 10, 1, true]} /><meshBasicMaterial color={pal.accent} transparent opacity={0.25} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} /></mesh>
        </OnGround>
      ))}
      {/* the survival dome */}
      {!free && <mesh><sphereGeometry args={[TR + 0.05, 48, 16, 0, Math.PI * 2, 0, DOME]} /><meshBasicMaterial color={pal.accent} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} /></mesh>}
      {!free && <mesh position={[0, Math.cos(DOME) * TR, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[Math.sin(DOME) * TR, 0.08, 8, 96]} /><meshBasicMaterial color={pal.accent} toneMapped={false} /></mesh>}
      <group ref={meG}>
        <Hover v={riding}>
        {riding && <VehicleModel v={riding} />}
        <group position={[0, riding && riding.model !== 'jetpack' ? (riding.model === 'blimp' ? 0.4 : 0.6) : 0, 0]}><Scientist look={{ ...look, pet: 'none' }} walk={riding ? undefined : me.walk} sit={!!riding && riding.model !== 'jetpack'} happy={happy} scale={0.7} /></group>
        {L.helmet && look.top !== 'spacesuit' && <mesh position={[0, (riding ? 0.6 : 0) + 1.55, 0]}><sphereGeometry args={[0.62, 24, 16]} /><meshStandardMaterial color="#d9f4ff" transparent opacity={0.22} roughness={0.05} depthWrite={false} /></mesh>}
        </Hover>
      </group>
      {pet && <group ref={petG}><group scale={0.6}><PetModel kind={pet} outfit={petWear} /></group></group>}
      {online && <IslandPlayers radius={TR} world="planet" />}
      {bots > 0 && <FakeKids n={bots} vehicle={L.vehicle} />}
      {w && <Sparkles count={w.count} scale={[60, 40, 60]} position={[0, TR, 0]} size={w.size} speed={w.speed} color={w.color} />}
      </group>
      <Fx bloom={{ intensity: 0.7, luminanceThreshold: 0.8, luminanceSmoothing: 0.2 }} vignette={{ offset: 0.3, darkness: 0.5 }} />
    </>
  );
};

// ---------------------------------------------------------------- pretend kids (film mode for trailers)
const NAMES = ['🥇 CosmoKid', '🥈 StarBlazer', '🥉 NovaJay', '🥇 LunaLu', '🥈 RocketRay', '🔰 ZoomZara', '🥉 CometCruz', '🥈 OrbitOllie', '🥇 GalaxyGabi', '🔰 MoonMilo'];
const SKINS = ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#ffdbac', '#5c3a21', '#a86b3c'];
const HAIRS = ['#2b1a12', '#6b3e1f', '#e8c35a', '#111111', '#b5532a', '#3a2418'];
const STYLES: HairStyle[] = ['puffs', 'curls', 'bob', 'spiky', 'bun', 'afro', 'braids', 'ponytail', 'pigtails', 'fade', 'locs', 'curlytop', 'swoop', 'twists'];
const SHIRTS = ['#ff5fa2', '#46c2ff', '#ffd23f', '#7bdc5a', '#b07cff', '#ff7a3d'];
const fakeLook = (i: number): Look => ({ ...DEFAULT_LOOK, name: NAMES[i % NAMES.length], skin: SKINS[(i * 3) % SKINS.length], hair: HAIRS[(i * 5) % HAIRS.length], hairStyle: STYLES[(i * 7) % STYLES.length], shirt: SHIRTS[i % SHIRTS.length], build: i % 2 ? 'boy' : 'girl', hat: i % 4 === 3 ? 'cap' : 'none', goggles: i % 3 === 0 ? 'round' : 'none', pet: 'none', top: (['labcoat', 'hoodie', 'tee'] as const)[i % 3] });
const FakeKids: React.FC<{ n: number; vehicle: Vehicle }> = ({ n, vehicle }) => {
  const kids = useMemo(() => Array.from({ length: n }, (_, i) => {
    const polar = (7 + ((i * 37) % 22)) * (Math.PI / 180), az = i * 2.39;
    const nn = new THREE.Vector3(...townPoint(polar, az)).normalize();
    const f = new THREE.Vector3(Math.cos(az + 1.6), 0, Math.sin(az + 1.6)).addScaledVector(nn, -0).projectOnPlane(nn).normalize();
    return { w: { n: nn, f, walk: { current: 0 }, up: 0, vy: 0 } as Walker, look: fakeLook(i), ride: i % 4 === 1, pet: i % 2 === 0 ? PETS[(i * 3) % PETS.length].id : null, speed: 2.2 + (i % 3) * 0.6, seed: i * 1.7 };
  }), [n]);
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), t = clock.elapsedTime;
    kids.forEach((k, i) => {
      const polar = Math.acos(Math.min(1, k.w.n.y));
      let turn = Math.sin(t * 0.4 + k.seed) * 0.8;
      if (polar > 30 * (Math.PI / 180)) { tmp.a.set(0, 1, 0).addScaledVector(k.w.n, -k.w.n.y).normalize(); turn = Math.sign(tmp.a.clone().cross(k.w.f).dot(k.w.n)) * -1.5; }
      const stopGo = Math.sin(t * 0.3 + k.seed * 2) > -0.6 ? 1 : 0; // sometimes they stop and look around
      step(k.w, stopGo * k.speed * (k.ride ? vehicle.speed * 0.6 : 1), turn, dt);
      for (const b of BUILDINGS) { if (b.id === 'npc') continue; tmp.a.set(...buildingPoint(b.az)).normalize(); const d = tmp.a.distanceTo(k.w.n) * TR; if (d < 2.4) k.w.n.addScaledVector(tmp.b.copy(k.w.n).sub(tmp.a).normalize(), (2.4 - d) / TR).normalize(); } // walk around buildings, not through them
      k.w.f.addScaledVector(k.w.n, -k.w.f.dot(k.w.n)).normalize();
      if (Math.sin(t * 1.3 + k.seed * 3) > 0.985 && k.w.up <= 0.001) k.w.vy = 4.5;
      k.w.vy -= 9.8 * 0.6 * dt; k.w.up = Math.max(0, k.w.up + k.w.vy * dt); if (k.w.up === 0) k.w.vy = 0;
      const g = refs.current[i]; if (g) place(g, k.w);
    });
  });
  return <>{kids.map((k, i) => (
    <group key={i} ref={(el) => { refs.current[i] = el; }}>
      <Hover v={k.ride ? vehicle : null} seed={i * 1.3}>
      {k.ride && <VehicleModel v={vehicle} />}
      <group position={[0, k.ride && vehicle.model !== 'jetpack' ? 0.6 : 0, 0]}><Scientist look={k.look} walk={k.ride ? undefined : k.w.walk} sit={k.ride && vehicle.model !== 'jetpack'} scale={0.7} /></group>
      </Hover>
      {k.pet && <group position={[0.9, 0.7, -0.5]} scale={0.38}><PetModel kind={k.pet} /></group>}
      <Billboard position={[0, k.ride ? 3.2 : 2.6, 0]}><Label fontSize={0.36} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{NAMES[i % NAMES.length]}</Label></Billboard>
    </group>
  ))}</>;
};

export default function TownScene(props: Props) {
  const compact = typeof window !== 'undefined' && window.innerWidth < 760;
  return (
    <FastCanvas loading={`Landing on ${props.body.name}…`} dpr={[1, 1.6]} camera={{ fov: compact ? 64 : 55, near: 0.1, far: 400, position: [0, TR + 8, -10] }} gl={{ antialias: true }}>
      <World {...props} />
    </FastCanvas>
  );
}
