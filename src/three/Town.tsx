// A town on any planet or moon: walk (or ride) around a small round world. The landing pad is at the top,
// with the planet's guide, the Recycling Center, Rocket Mechanic, Trading Post, Real Estate office and
// Vehicle Garage in a ring around it, and your homes farther out. Until you finish the survival mission,
// a dome keeps you near the pad. Weather, gravity and the sky come from the real planet.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import { Hover, VehicleModel, seatY, sits } from './Vehicles';
import { rideCode } from '../data/vehicles';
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
import { facingShop, stillHeldDown, CLEAR_OF_SHOP } from '../utils/shopDoor';
import { HolidayDecor } from './Holiday';
import { SeasonDecor } from './Season';
import { cityDoors, cityBlocks, cityAt, landSdf, deckAt, dirAt, placeById, WATER_H, continentAt, oceanAt, harborOf, PORTS, airports, seaPath } from '../data/earth';
import { oceanTrash } from '../data/ocean';
import { EarthCities } from './EarthCities';
import { TR, town, setPlanet } from './planet';
import { isBoat as isBoatRide } from '../data/vehicles';
import { GROUNDS, groundDir, GROUND_R } from '../data/fishing';
import { boostNow } from '../store/boost';
import { useHoliday, useSeason, type Season } from '../data/holidays';

export { TR } from './planet';
const dome = () => town(33); // how far from the pad you can go before survival (angle)
export type TownInput = { x: number; y: number; keys: Record<string, boolean>; jump: boolean; trip?: Trip | null; alt?: number /* how high you are (flying) */; put?: { n: [number, number, number]; to: [number, number, number] } | null /* stand (or float) here, looking there */; stopTrip?: boolean /* take over from the autopilot */ };
const FERRY: Vehicle = { id: 'ferry', name: 'Ferry', emoji: '⛴️', model: 'boat', price: 0, speed: 1, what: '', c: '#ffffff', c2: '#c8102e' };
const SKY_TAXI: Vehicle = { id: 'sky-taxi', name: 'Sky Taxi', emoji: '✈️', model: 'plane', price: 0, speed: 1, what: '', c: '#ffffff', c2: '#46c2ff' };
/** a ferry ride or a flight on autopilot (Earth): from here to another harbor's pier or another airport */
export type Trip = { kind: 'boat' | 'plane'; to: string /* port id or airport id */; name: string; own: boolean };
export type TownEvents = {
  onNear: (b: string | null) => void; // a building id, home:<plot>, lot:<plot>, friend:<id>, car, or tele (the Teleport Center)
  onDoor: (b: RoomId, title?: string, place?: string) => void; // walked up to a shop's front door (city shops have their own names)
  onCity?: (city: string | null) => void; // drove into one of Earth's cities (or left it)
  onSpot: (i: number) => void; // walked into a mission item
  onDome: () => void; // bumped the survival dome
  onTick: (t: { riding: boolean; moving: boolean; dt: number }) => void;
  onMark?: (m: { name: string; fact: string; kind: string } | null) => void; // walked up to a real landmark (a volcano, a lander, a lake…), or away from it (null)
  onPlace?: (kind: 'continent' | 'ocean', id: string) => void; // came to a new continent, or sailed out onto an ocean (Earth)
  onSea?: () => void; // tried to walk (or drive) into deep water
  onTrash?: (i: number) => boolean | void; // scooped up a piece of ocean trash (false: the backpack was full, so it stays)
  onTrip?: (t: Trip, done: boolean, tookOver?: boolean) => void; // a ferry ride or flight started, or arrived (or you took the wheel)
  onGround?: (id: string | null) => void; // sailed into (or out of) a fishing ground
  onLap?: (place: string, part: number) => void; // how much of the way around an island you've sailed (1 = all the way)
};
export type Spot = { p: [number, number, number]; emoji: string };

const UP = new THREE.Vector3(0, 1, 0), arrowM = new THREE.Matrix4(), arrowMat = glow('#ffd23f', 1.6);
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
export const telePoint = () => townPoint(town(11), 270 * (Math.PI / 180));
/** the holiday centerpiece in Violet Town (a Christmas tree, the New Year ball…), straight ahead when you land */
export const holiPoint = () => townPoint(town(15), 90 * (Math.PI / 180));
export const buildingPoint = (az: number) => townPoint(town(19), (az * Math.PI) / 180);
/** where each home you own on this world stands */
export const homePoint = (k: number) => townPoint(town(40), ((30 + k * 72) * Math.PI) / 180);
/** the carport next to each home, where your vehicle waits for you */
export const carportPoint = (k: number) => townPoint(town(40), ((30 + k * 72 + 11.5) * Math.PI) / 180);
/** friends' houses go next door to yours, down the same street */
export const friendPoint = (base: number, j: number) => townPoint(town(40), ((30 + base * 72 - 15 - j * 14) * Math.PI) / 180);
/** each shop's front door (on the side that faces the landing pad), and the spot just outside it */
export function doorPoint(az: number, out = 0): THREE.Vector3 {
  const n = new THREE.Vector3(...buildingPoint(az)).normalize();
  const t = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
  return n.multiplyScalar(TR).addScaledVector(t, 2.45 + out).normalize();
}
export type Lot = { id: string; name: string; emoji: string; price: number; slot: number; own: boolean; at?: [number, number] };
/** where a home stands: Violet Town's street, or (Earth) out on another continent */
export const lotPoint = (l: Pick<Lot, 'slot' | 'at'>) => (l.at ? townPoint((l.at[0] * Math.PI) / 180, (l.at[1] * Math.PI) / 180) : homePoint(l.slot));
export const lotCarport = (l: Pick<Lot, 'slot' | 'at'>) => (l.at ? townPoint((l.at[0] * Math.PI) / 180, (l.at[1] * Math.PI) / 180 + 3.36 / TR / Math.sin((l.at[0] * Math.PI) / 180)) : carportPoint(l.slot));
export type FriendHouse = { id: number; nick: string; j: number };

// ---------------------------------------------------------------- walking on a ball
type Walker = { n: THREE.Vector3; f: THREE.Vector3; walk: React.MutableRefObject<number>; up: number; vy: number };
const tmp = { a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4() };
const camTmp = new THREE.Vector3(), camTmp2 = new THREE.Vector3(), camP0 = new THREE.Vector3(), camP1 = new THREE.Vector3(), camMid = new THREE.Vector3(), camF = new THREE.Vector3();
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
/** the height you stand at: the ground, or (Earth) a pier or bridge, or the top of the sea */
let onEarth = false;
/** you bumped into the shore or a pier: slide along it instead of sticking. Moves n (from prev) the closest way that's open
 *  and returns how far it had to turn, or 0 if every way is blocked (then n is back at prev). */
const SLIDES = [0.45, -0.45, 0.85, -0.85, 1.2, -1.2, 1.5, -1.5], slideMv = new THREE.Vector3(), slideTry = new THREE.Vector3();
export function slideAlong(n: THREE.Vector3, prev: THREE.Vector3, open: (p: THREE.Vector3) => boolean, side = 1): number {
  slideMv.copy(n).sub(prev);
  for (const a0 of SLIDES) { const a = a0 * side; slideTry.copy(slideMv).applyAxisAngle(prev, a).multiplyScalar(0.85).add(prev).normalize(); if (open(slideTry)) { n.copy(slideTry); return a; } }
  n.copy(prev); return 0;
}
const solidAt = (n: THREE.Vector3) => Math.max(terrainHeight(n), deckAt(n));
export function groundAt(n: THREE.Vector3) { const h = terrainHeight(n); return onEarth ? Math.max(h, WATER_H, deckAt(n)) : h; }
function place(o: THREE.Object3D, w: Walker, lift = 0) {
  tmp.b.crossVectors(w.n, w.f).normalize(); tmp.m.makeBasis(tmp.b, w.n, w.f); o.quaternion.setFromRotationMatrix(tmp.m);
  o.position.copy(w.n).multiplyScalar(TR + groundAt(w.n) + w.up + lift);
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
    return { pos: n.multiplyScalar(TR + lift + groundAt(n)), q };
  }, [p, lift, face]);
  return <group position={t.pos} quaternion={t.q}>{children}</group>;
};

// ---------------------------------------------------------------- the ground
const Ground: React.FC<{ b: Body; season?: Season; me: React.MutableRefObject<[number, number, number]> }> = ({ b, season, me }) => {
  const L = b.land!; const pal = L.palette;
  return (
    <>
      <Terrain b={b} season={season} me={me} />
      {/* the town square: a big flat pad around the landing spot */}
      <OnGround p={[0, TR, 0]} lift={0.02}><mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[TR * Math.sin(town(19)) + 2.6, 48]} /><meshStandardMaterial color={L.surface === 'cloud' ? '#e8e4f4' : '#ffffff'} transparent opacity={L.surface === 'earth' ? 0.0 : 0.32} roughness={0.6} /></mesh></OnGround>
      {L.surface === 'cloud' && <CloudPuffs color={pal.ground} />}
      {L.surface === 'station' && <SolarWings />}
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

// (the vehicles themselves are drawn in Vehicles.tsx)
export { Hover, VehicleModel } from './Vehicles';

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
  riding: Vehicle | null; myRide?: Vehicle; free: boolean; spots: Spot[]; got: Set<number>; homes: { id: string; name: string; emoji: string }[];
  npcLook: Look; npcBusy: boolean; input: React.MutableRefObject<TownInput>; ev: TownEvents; active: boolean; online: boolean; startAt?: BuildingId | null;
  bots?: number; filmCam?: string | null; // film mode: pretend kids, and a camera move instead of the chase camera
  trashGot?: number[];
  boat?: { v: Vehicle; at: [number, number, number] } | null; // Earth: your boat, tied up where you left it
  goal?: [number, number, number] | null; // where your mission wants you to go: an arrow points the way
  lots: Lot[]; friends: FriendHouse[]; parked: [number, number, number] | null; where: React.MutableRefObject<[number, number, number]>;
  inside: RoomId | null; insideTitle?: string; insideCity?: string; iev: InteriorEvents; ownsVehicle: boolean; rockets: RealRocket[]; seen: string[]; brands: LabItem[];
};
/** dev only: ?view=20 lifts the camera up high to look over the land */
const DEV_VIEW = import.meta.env.DEV && typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('view') || 0) : 0;
const ROOM_AT: [number, number, number] = [0, 600, 0]; // the insides of the shops are built far above the town
const World: React.FC<Props> = ({ body, look, spec, mods, pet, petWear, riding, myRide: myRideIn, free, spots, got, npcLook, npcBusy, input, ev, active, online, bots = 0, filmCam = null, trashGot = [], boat = null, goal = null, lots, friends, parked, where, inside, insideTitle, insideCity, iev, ownsVehicle, rockets, seen, brands }) => {
  const L = body.land!; const pal = L.palette; const myRide = myRideIn || L.vehicle;
  setTerrainWorld(body.id); onEarth = body.id === 'earth'; // the ground's shape for this world (walking, buildings and landmarks all use it)
  const { camera } = useThree();
  const me = useMemo<Walker>(() => {
    // dev only: ?spawn=polar,az,turn starts you somewhere else on the planet (for checking landmarks)
    const sp = import.meta.env.DEV ? new URLSearchParams(location.search).get('spawn')?.split(',').map(Number) : null;
    const n = new THREE.Vector3(...townPoint(sp ? (sp[0] * Math.PI) / 180 : town(6), ((sp?.[1] ?? 90) * Math.PI) / 180)).normalize();
    const f = sp ? new THREE.Vector3(Math.cos((sp[0] * Math.PI) / 180) * Math.cos((sp[1] * Math.PI) / 180), -Math.sin((sp[0] * Math.PI) / 180), Math.cos((sp[0] * Math.PI) / 180) * Math.sin((sp[1] * Math.PI) / 180)).normalize() // facing away from the pad
      : new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize();
    if (sp?.[2]) f.applyAxisAngle(n, (sp[2] * Math.PI) / 180);
    return { n, f, walk: { current: 0 }, up: 0, vy: 0 };
  }, []);
  if (import.meta.env.DEV) (window as unknown as { __me?: Walker }).__me = me; // dev only: lets a test script see where you are and steer
  const bumpSide = useRef(1), bumpAt = useRef(-9);
  const buddy = useMemo<Walker>(() => ({ n: me.n.clone(), f: me.f.clone(), walk: { current: 0 }, up: 0, vy: 0 }), [me]);
  const meG = useRef<THREE.Group>(null), petG = useRef<THREE.Group>(null), skyG = useRef<THREE.Group>(null), skyN = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const happy = useRef(0);
  const camPos = useMemo(() => new THREE.Vector3(), []), want = useMemo(() => new THREE.Vector3(), []), look2 = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { resetDrag(); }, []);
  const first = useRef(true); const near = useRef<string | null>(null); const lastDome = useRef(0);
  const grav = Math.max(0.15, L.gravity) * 9.8;
  const homeSpots = useMemo(() => lots.map((h) => ({ ...h, p: new THREE.Vector3(...lotPoint(h)) })), [lots]);
  const base = lots.find((l) => l.own && !l.at)?.slot ?? 0;
  const friendSpots = useMemo(() => friends.map((f) => ({ ...f, p: new THREE.Vector3(...friendPoint(base, f.j)) })), [friends, base]);
  const doors = useMemo(() => BUILDINGS.filter((b) => b.id !== 'npc').map((b) => ({ id: b.id as RoomId, p: doorPoint(b.az), c: new THREE.Vector3(...buildingPoint(b.az)).normalize() })), []);
  const parkedV = useMemo(() => (parked ? new THREE.Vector3(...parked).normalize() : null), [parked]);
  const boatAt = boat?.at, boatV = useMemo(() => (boatAt ? new THREE.Vector3(...boatAt).normalize() : null), [boatAt]);
  const goalRef = useRef<THREE.Vector3 | null>(null); goalRef.current = useMemo(() => (goal ? new THREE.Vector3(...goal).normalize() : null), [goal]);
  const arrowG = useRef<THREE.Group>(null);
  const insideRef = useRef(inside);
  const lastDoor = useRef(-9);
  // Earth's cities: solid buildings, shop doors, and which city you're in
  const isEarth = body.id === 'earth';
  const cDoors = useMemo(() => (isEarth ? cityDoors().map((d) => ({ ...d, dv: new THREE.Vector3(...d.door), ov: new THREE.Vector3(...d.out), av: new THREE.Vector3(...d.ahead), cv: new THREE.Vector3(...d.center), id: `city:${d.city.id}:${d.i}` })) : []), [isEarth]);
  // coming back out of a shop: a few steps out from its door, facing the town square, so pushing up walks away from
  // the shop (a city shop on Earth: out in the middle of its street, looking down the street)
  const wasIn = useRef<{ room: RoomId; city?: string } | null>(null);
  const heldDown = useRef(false), cameOut = useRef<THREE.Vector3 | null>(null); // (where you came out, until you've walked clear of the shop)
  useLayoutEffect(() => {
    const was = wasIn.current; wasIn.current = inside ? { room: inside, city: insideCity } : null;
    if (was && !inside) {
      const d = was.city ? cDoors.find((x) => x.city.id === was.city && (x.lot.k === was.room || x.lot.room === was.room)) : null, b = BUILDINGS.find((x) => x.id === was.room);
      if (d) { me.n.copy(d.ov); me.f.copy(d.av); } else if (b) { me.n.copy(doorPoint(b.az, 2.6)); me.f.set(0, 1, 0); }
      me.f.addScaledVector(me.n, -me.f.dot(me.n)).normalize();
      me.up = 0; me.vy = 0; buddy.n.copy(me.n); first.current = true; drag.yaw = 0; heldDown.current = true; cameOut.current = me.n.clone();
    }
    insideRef.current = inside; // (only now, so no frame walks around at the old spot by the door)
  }, [inside, insideCity, me, buddy, cDoors]);
  const cBlocks = useMemo(() => (isEarth ? cityBlocks().map((b) => ({ n: new THREE.Vector3(...b.n), r: b.r, h: b.h })) : []), [isEarth]);
  const inCity = useRef<string | null>(null);
  const bpts = useMemo(() => BUILDINGS.map((b) => ({ id: b.id, p: new THREE.Vector3(...buildingPoint(b.az)) })), []);
  const teleV = useMemo(() => new THREE.Vector3(...telePoint()).normalize(), []);
  const spotV = useMemo(() => spots.map((s) => new THREE.Vector3(...s.p)), [spots]);
  const gotRef = useRef(got); gotRef.current = got;
  useEffect(() => { happy.current++; }, [got.size]);
  const marks = useMemo(() => terrainMarks().map((m) => ({ m: { name: m.name!, fact: m.fact!, kind: m.kind as string }, n: markDir(m), r: (m.solid || 0) + 3.2 })), [body.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const nearMark = useRef<string | null>(null);
  const wind = L.weather === 'wind' && !free; // before the Anchor Boots, Neptune's wind pushes you around
  const seasonNow = useSeason(), season = body.id === 'earth' && !filmCam ? seasonNow : undefined; // Earth follows the real seasons (snow in winter, blossoms in spring…)
  const holiday = useHoliday(), holi = body.id === 'earth' && !filmCam ? holiday : null; // Violet Town dresses up for the holidays
  const holiRef = useRef(holi); holiRef.current = holi;
  const rideCodeRef = useRef(0); rideCodeRef.current = rideCode(riding?.id);
  const holiV = useMemo(() => new THREE.Vector3(...holiPoint()).normalize(), []);
  // Earth: harbors, airports, trips across the oceans, and the trash floating in them
  const ports = useMemo(() => (isEarth ? PORTS.map((pt) => { const h = harborOf(pt); return { id: pt.id, quay: new THREE.Vector3(...h.quay), bin: new THREE.Vector3(...h.bin), dock: new THREE.Vector3(...h.dock), end: new THREE.Vector3(...h.end) }; }) : []), [isEarth]);
  const aps = useMemo(() => (isEarth ? airports().map((a) => ({ id: a.id, gate: new THREE.Vector3(...a.gate) })) : []), [isEarth]);
  const trash = useMemo(() => (isEarth ? oceanTrash().map((t) => ({ i: t.i, v: new THREE.Vector3(...t.d) })) : []), [isEarth]);
  const trashGotRef = useRef(trashGot); trashGotRef.current = trashGot;
  const scooped = useRef(new Set<number>()); // (reported, waiting for the kid's backpack to catch up)
  const fishGrounds = useMemo(() => (isEarth ? GROUNDS.map((g) => ({ id: g.id, v: new THREE.Vector3(...groundDir(g.id)) })) : []), [isEarth]);
  const groundRef = useRef<string | null>(null);
  // sailing around Lady Liberty: add up the angle you've gone around her island
  const liberty = useMemo(() => { if (!isEarth) return null; const p = placeById('liberty')!; const v = new THREE.Vector3(...dirAt(p.polar, p.az)), e = new THREE.Vector3(0, 1, 0).cross(v).normalize(); return { v, e, t: new THREE.Vector3().crossVectors(v, e) }; }, [isEarth]);
  const lap = useRef({ last: NaN, sum: 0, told: 0 });
  const placeRef = useRef(''), lastSea = useRef(-9), prevN = useMemo(() => new THREE.Vector3(), []);
  type Going = { t: Trip; pts: THREE.Vector3[]; seg: number; along: number; cov: number; total: number; land: THREE.Vector3; peak: number };
  const trip = useRef<Going | null>(null);
  const [tripRide, setTripRide] = useState<Vehicle | null>(null);
  const startTrip = (t: Trip) => {
    let pts: THREE.Vector3[] = [], land: THREE.Vector3;
    if (t.kind === 'boat') {
      const to = ports.find((x) => x.id === t.to); if (!to) return;
      const from = ports.reduce((a, b) => (b.quay.distanceTo(me.n) < a.quay.distanceTo(me.n) ? b : a));
      const atHarbor = from.quay.distanceTo(me.n) * TR < 14, path = seaPath(atHarbor ? from.dock : me.n, to.dock); if (!path) return; // (already out at sea in your own boat? go from here)
      pts = [me.n.clone(), ...(atHarbor ? [from.dock.clone()] : []), ...path.map((d) => new THREE.Vector3(...d)), to.dock.clone(), ...(t.own ? [] : [to.quay.clone()])]; land = t.own ? to.dock : to.quay; // (your own boat stops at the dock)
    } else {
      const to = aps.find((x) => x.id === t.to); if (!to) return;
      const a = me.n.clone(), b = to.gate.clone(), w = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))), N = Math.max(2, Math.ceil(w / 0.03));
      for (let i = 0; i <= N; i++) { const k = i / N; pts.push(w < 1e-4 ? b.clone() : a.clone().multiplyScalar(Math.sin((1 - k) * w)).addScaledVector(b, Math.sin(k * w)).divideScalar(Math.sin(w))); }
      land = to.gate;
    }
    let total = 0; for (let i = 1; i < pts.length; i++) total += pts[i - 1].distanceTo(pts[i]) * TR;
    trip.current = { t, pts, seg: 0, along: 0, cov: 0, total: Math.max(0.1, total), land: land.clone(), peak: Math.min(24, 3 + total * 0.1) };
    setTripRide(t.own ? null : t.kind === 'boat' ? FERRY : SKY_TAXI); ev.onTrip?.(t, false);
  };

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
    // (still holding the stick down from walking out of a shop: that doesn't back you into it)
    if (heldDown.current) { if (stillHeldDown(fwd)) { fwd = 0; turn = 0; } else heldDown.current = false; }
    // looked around by dragging the screen? walking goes where the camera looks
    if (active && !filmCam && (fwd || turn) && drag.yaw) { me.f.applyAxisAngle(me.n, drag.yaw); drag.yaw = 0; }
    // Earth: boats float (and crawl slowly on land), the biplane flies, and trips across the oceans run on autopilot
    const model = riding?.model, isBoat = isEarth ? isBoatRide(riding) : model === 'boat' || model === 'sailboat', isPlane = model === 'plane';
    if (input.current.put) { // (launching a boat, or stepping off one onto the pier)
      const { n: pn, to } = input.current.put; input.current.put = null; me.n.set(...pn).normalize(); me.f.set(...to).normalize().sub(me.n); me.f.addScaledVector(me.n, -me.f.dot(me.n)).normalize();
      me.up = 0; me.vy = 0; buddy.n.copy(me.n); first.current = true; drag.yaw = 0;
    }
    if (input.current.stopTrip) { input.current.stopTrip = false; if (trip.current?.t.own) { ev.onTrip?.(trip.current.t, true, true); trip.current = null; setTripRide(null); } }
    if (isEarth && input.current.trip) { if (!trip.current) startTrip(input.current.trip); input.current.trip = null; }
    const going = trip.current; if (going) { fwd = 0; turn = 0; }
    const solidHere = isEarth ? Math.max(terrainHeight(me.n), deckAt(me.n)) : 0;
    const speed = 5 * (riding ? riding.speed : 1) * boostNow() * (isEarth && isBoat ? (solidHere > WATER_H + 0.03 ? 0.4 : 1.25) : 1); // (a snack from a city diner gives you a little zoom)
    prevN.copy(me.n);
    if (going) {
      const sp = going.t.kind === 'plane' ? Math.max(16, going.total / 11) : Math.max(14, going.total / 16);
      let left = sp * dt; going.cov = Math.min(going.total, going.cov + left);
      while (left > 0 && going.seg < going.pts.length - 1) { const segLen = going.pts[going.seg].distanceTo(going.pts[going.seg + 1]) * TR; if (going.along + left < segLen) { going.along += left; left = 0; } else { left -= segLen - going.along; going.seg++; going.along = 0; } }
      if (going.seg >= going.pts.length - 1) {
        me.n.copy(going.land); me.up = 0; me.vy = 0; buddy.n.copy(me.n); trip.current = null; setTripRide(null); ev.onTrip?.(going.t, true);
      } else {
        const a = going.pts[going.seg], b = going.pts[going.seg + 1], segLen = Math.max(1e-6, a.distanceTo(b) * TR);
        me.n.copy(a).lerp(b, going.along / segLen).normalize();
        tmp.a.copy(b).sub(a).addScaledVector(me.n, -tmp.a.copy(b).sub(a).dot(me.n)); if (tmp.a.lengthSq() > 1e-10) me.f.lerp(tmp.a.normalize(), Math.min(1, dt * 6)).addScaledVector(me.n, -me.f.dot(me.n)).normalize();
        me.up = going.t.kind === 'plane' ? Math.sin(Math.PI * (going.cov / going.total)) * going.peak : 0; me.vy = 0;
      }
      me.walk.current = 0;
    } else step(me, fwd * speed, turn * 2.5, dt);
    input.current.alt = me.up;
    if (wind) { tmp.a.set(1, 0, 0).addScaledVector(me.n, -me.n.x).normalize(); me.n.addScaledVector(tmp.a, (Math.sin(now * 0.7) * 0.5 + 0.6) * 1.2 * dt / TR).normalize(); }
    // jump (gravity is the planet's real gravity, so the Moon is bouncy and Jupiter is heavy)
    if (going) { /* (the trip sets your height) */ }
    else if (isPlane) { // take off when you fly forward, glide down and land when you stop (out at sea, you hover above the waves)
      const target = Math.abs(fwd) > 0.1 ? (isEarth ? 13 : 6.5) : solidHere < WATER_H ? 2.5 : 0;
      me.up += (target - me.up) * Math.min(1, dt * (target > me.up ? 0.9 : 1.4)); me.vy = 0; input.current.jump = false;
    } else {
      if ((active || filmCam) && (input.current.jump || k[' ']) && me.up <= 0.001) { me.vy = 5.2; input.current.jump = false; }
      me.vy -= grav * dt; me.up = Math.max(0, me.up + me.vy * dt); if (me.up === 0) me.vy = 0;
    }
    // Earth: no walking (or driving) into deep water. Wading at the beach is fine, and you can always walk back toward land
    if (isEarth && !going && !isBoat && !isPlane && model !== 'balloon') {
      const open = (p: THREE.Vector3) => { const s = solidAt(p); return s >= WATER_H - 0.12 || s >= solidHere - 0.001; };
      if (!open(me.n) && Math.abs(slideAlong(me.n, prevN, open)) % 1.5 < 0.01) { if (now - lastSea.current > 5) { lastSea.current = now; ev.onSea?.(); } }
    }
    // boats stop at the shore (they can slide back into the water from anywhere)
    if (isEarth && !going && isBoat) {
      const open = (p: THREE.Vector3) => { const s = solidAt(p); return s <= WATER_H + 0.06 || s <= solidHere + 0.001; };
      if (!open(me.n)) { const a = slideAlong(me.n, prevN, open, bumpSide.current); if (a) { bumpSide.current = Math.sign(a); if (fwd > 0) me.f.applyAxisAngle(me.n, Math.sign(a) * 1.1 * dt).normalize(); } bumpAt.current = now; }
      else if (now - bumpAt.current > 1) bumpSide.current = 1; // (keep going the same way around, don't dither)
    }
    const high = me.up > 2.5; // (flying over the rooftops: buildings don't get in the way)
    // the survival dome
    if (!free) {
      const polar = Math.acos(Math.min(1, me.n.y));
      if (polar > dome()) {
        tmp.a.set(0, 1, 0).addScaledVector(me.n, -me.n.y).normalize(); me.n.addScaledVector(tmp.a, (polar - dome() + 0.01)).normalize();
        if (now - lastDome.current > 2.5) { lastDome.current = now; ev.onDome(); }
      }
    }
    // keep out of buildings
    if (!high) for (const b of bpts) { if (b.id === 'npc') continue; tmp.a.copy(b.p).normalize(); const d = tmp.a.distanceTo(me.n) * TR; if (d < 2.3) me.n.addScaledVector(tmp.b.copy(me.n).sub(tmp.a).normalize(), (2.3 - d) / TR).normalize(); }
    // walk up to a shop's door, facing it, and you go in
    if (cameOut.current && cameOut.current.distanceTo(me.n) * TR > CLEAR_OF_SHOP) cameOut.current = null;
    if (active && !cameOut.current && fwd > 0.1 && me.up < 0.5 && now - lastDoor.current > 1.2) for (const d of doors) { if (d.p.distanceTo(me.n) * TR < 1.0 && facingShop(me.n, me.f, d.c)) { lastDoor.current = now; ev.onDoor(d.id); break; } }
    // your houses and your friends' houses are solid too
    if (!high) for (const h of [...homeSpots.filter((x) => x.own), ...friendSpots]) { tmp.a.copy(h.p).normalize(); const d = tmp.a.distanceTo(me.n) * TR; if (d < 2.1) me.n.addScaledVector(tmp.b.copy(me.n).sub(tmp.a).normalize(), (2.1 - d) / TR).normalize(); }
    // the holiday centerpiece is solid too
    if (holiRef.current && !high) { const d = holiV.distanceTo(me.n) * TR; if (d < 2.3) me.n.addScaledVector(tmp.b.copy(me.n).sub(holiV).normalize(), (2.3 - d) / TR).normalize(); }
    // city buildings are solid, and walking into a city shop's door takes you inside
    if (isEarth) {
      if (!high) for (const b of cBlocks) { const d = b.n.distanceTo(me.n) * TR; if (d < b.r + 0.4) me.n.addScaledVector(tmp.b.copy(me.n).sub(b.n).normalize(), (b.r + 0.4 - d) / TR).normalize(); }
      if (active && !cameOut.current && fwd > 0.1 && me.up < 0.5 && now - lastDoor.current > 1.2) for (const d of cDoors) {
        if ((d.lot.k === 'gas' || d.lot.k === 'diner' || d.lot.k === 'cinema' || d.lot.room) && d.dv.distanceTo(me.n) * TR < 0.9 && facingShop(me.n, me.f, d.cv)) { lastDoor.current = now; ev.onDoor((d.lot.room || d.lot.k) as RoomId, `${d.lot.emoji} ${d.lot.name}`, d.city.id); break; }
      }
      const c = cityAt(me.n)?.id || null; if (c !== inCity.current) { inCity.current = c; ev.onCity?.(c); }
      // a new continent, or out on an ocean? (a little in from the coast either way, so the beach doesn't flicker)
      const sd = landSdf(me.n), cont = sd > 0.5 ? continentAt(me.n) : null, oc = sd < -1 ? oceanAt(me.n) : null;
      const key = cont ? `continent:${cont.id}` : oc ? `ocean:${oc.id}` : placeRef.current;
      if (key !== placeRef.current) { placeRef.current = key; const [kind, id] = key.split(':'); ev.onPlace?.(kind as 'continent' | 'ocean', id); }
      // in a fishing ground? (in any boat)
      let gr: string | null = null; if (isBoat && !going) for (const g of fishGrounds) if (g.v.distanceTo(me.n) * TR < GROUND_R) gr = g.id;
      if (gr !== groundRef.current) { groundRef.current = gr; ev.onGround?.(gr); }
      // going around the Statue of Liberty by boat
      if (liberty) {
        const L2 = lap.current, away = liberty.v.distanceTo(me.n) * TR;
        if (isBoat && !going && away < 26) {
          const a = Math.atan2(me.n.dot(liberty.t), me.n.dot(liberty.e));
          if (Number.isFinite(L2.last)) { const d = a - L2.last; L2.sum += Math.atan2(Math.sin(d), Math.cos(d)); }
          L2.last = a; const part = Math.min(1, Math.abs(L2.sum) / (Math.PI * 1.96));
          if (part >= 1) { ev.onLap?.('liberty', 1); L2.sum = 0; L2.told = 0; } else if (Math.abs(part - L2.told) >= 0.04) { L2.told = part; ev.onLap?.('liberty', part); }
        } else if (Number.isFinite(L2.last)) { L2.last = NaN; L2.sum = 0; L2.told = 0; ev.onLap?.('liberty', -1); }
      }
      // scoop up floating trash you sail (or fly low) over
      if (me.up < 2) for (const t of trash) if (!scooped.current.has(t.i) && !trashGotRef.current.includes(t.i) && t.v.distanceTo(me.n) * TR < 1.9) { if (ev.onTrash?.(t.i) !== false) scooped.current.add(t.i); }
    }
    // mountains, volcanoes and landers are solid too
    if (!high) for (const s of terrainSolids()) { const d = s.n.distanceTo(me.n) * TR; if (d < s.r) me.n.addScaledVector(tmp.b.copy(me.n).sub(s.n).normalize(), (s.r - d) / TR).normalize(); }
    // walked up to a real landmark? tell the kid about it
    let mk: (typeof marks)[number] | null = null;
    for (const x of marks) if (x.n.distanceTo(me.n) * TR < x.r) mk = x;
    if ((mk?.m.name || null) !== nearMark.current) { nearMark.current = mk?.m.name || null; ev.onMark?.(mk ? mk.m : null); }
    if (isEarth && skyG.current) { tmp.q.setFromUnitVectors(skyN, me.n); skyG.current.quaternion.premultiply(tmp.q).normalize(); skyN.copy(me.n); }
    where.current = [me.n.x * TR, me.n.y * TR, me.n.z * TR];
    if (arrowG.current) { // the mission arrow: floats in front of you, pointing at your goal
      const gv = goalRef.current, show = !!gv && !going && gv.distanceTo(me.n) * TR > 7; arrowG.current.visible = show;
      if (show && gv) {
        tmp.a.copy(gv).addScaledVector(me.n, -gv.dot(me.n)); if (tmp.a.lengthSq() < 1e-9) tmp.a.copy(me.f); tmp.a.normalize();
        tmp.b.crossVectors(me.n, tmp.a); arrowM.makeBasis(tmp.b, me.n, tmp.a); arrowG.current.quaternion.setFromRotationMatrix(arrowM);
        arrowG.current.position.copy(me.n).multiplyScalar(TR + Math.max(solidHere, isEarth ? WATER_H : 0) + me.up + (riding ? 3.4 : 2.9) + Math.sin(now * 4) * 0.1).addScaledVector(tmp.a, 0.9);
      }
    }
    if (meG.current) place(meG.current, me);
    follow(buddy, me.n, speed * 1.1, dt, 1.6);
    if (petG.current) place(petG.current, buddy, 0.6 + Math.sin(now * 3) * 0.15);
    // what am I next to?
    let n: string | null = null;
    for (const b of bpts) { const door = b.id === 'npc' ? 3 : 4.2; if (tmp.a.copy(b.p).normalize().distanceTo(me.n) * TR < door) n = b.id; }
    for (const h of homeSpots) if (tmp.a.copy(h.p).normalize().distanceTo(me.n) * TR < 3.6) n = h.own ? `home:${h.id}` : `lot:${h.id}`;
    for (const f of friendSpots) if (tmp.a.copy(f.p).normalize().distanceTo(me.n) * TR < 3.4) n = `friend:${f.id}`;
    if (teleV.distanceTo(me.n) * TR < 2.4) n = 'tele';
    let doorD = 99; for (const d of cDoors) { const x = d.dv.distanceTo(me.n) * TR; if (x < 2.2 && x < doorD) { n = d.id; doorD = x; } }
    if (isEarth) {
      for (const pt of ports) { if (pt.quay.distanceTo(me.n) * TR < 2.4 || (isBoat && (pt.dock.distanceTo(me.n) * TR < 5 || pt.end.distanceTo(me.n) * TR < 4))) n = `harbor:${pt.id}`; if (pt.bin.distanceTo(me.n) * TR < 1.7) n = `bin:${pt.id}`; }
      for (const a of aps) if (a.gate.distanceTo(me.n) * TR < 2.6) n = `airport:${a.id}`;
    }
    if (!riding && parkedV) { const x = parkedV.distanceTo(me.n) * TR; if (x < 2.6 && x < doorD) n = 'car'; } // (parked by a door? whichever is closer)
    if (!n && !riding && boatV && boatV.distanceTo(me.n) * TR < 7) n = 'boat';
    if (going || me.up > 1.5) n = null;
    if (n !== near.current) { near.current = n; ev.onNear(n as Parameters<TownEvents['onNear']>[0]); }
    spotV.forEach((p, i) => { if (!gotRef.current.has(i) && tmp.a.copy(p).normalize().distanceTo(me.n) * TR < 1.6 + me.up * 0.3) ev.onSpot(i); });
    ev.onTick({ riding: !!riding, moving: Math.abs(fwd) > 0.1, dt });
    // (the last number is walking (0/1) plus 2 × your ride's code, so other kids see what you're driving)
    if (online) sendMove([me.n.x * TR, me.n.y * TR, me.n.z * TR, me.f.x, me.f.y, me.f.z, me.up, (me.walk.current > 0.5 ? 1 : 0) + 2 * rideCodeRef.current]);
    // camera behind and above
    // behind and above you; drag the screen to swing the camera around, or higher and lower
    camF.copy(me.f).applyAxisAngle(me.n, drag.yaw); const ca = 0.6 + drag.pitch + (inCity.current ? 0.3 : 0); // (a little higher in Earth's cities, over the rooftops)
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
    // in Earth's cities: when the camera would be inside a building, swing it up over your head instead
    if (cBlocks.length) {
      camP1.copy(me.n).multiplyScalar(TR + 10.5 + me.up).addScaledVector(camF, -2.5);
      for (let i = 0; i < 6; i++) {
        camTmp.copy(want).normalize(); const h = want.length() - TR;
        if (!cBlocks.some((b) => h < b.h + 0.8 && camTmp.distanceTo(camTmp2.copy(b.n)) * TR < b.r + 0.5)) break;
        want.lerp(camP1, 0.35);
      }
    }
    if (first.current) { camPos.copy(want); first.current = false; } else camPos.lerp(want, 1 - Math.exp(-dt * 5));
    camera.position.copy(camPos); camera.up.copy(me.n); camera.lookAt(look2);
  });

  const w = WEATHER[L.weather];
  const shownRide = riding || tripRide; // (on a ferry or a sky taxi, you ride that)
  const spotMat = useMemo(() => glow(pal.accent, 1.8), [pal.accent]);
  const pad = useMemo(() => glow('#ffd23f', 1.5), []);
  return (
    <>
      {inside && <Interior kind={inside} look={look} pet={pet} petWear={petWear} input={input} active={active} vehicle={myRide} ownsVehicle={ownsVehicle} spec={spec} mods={mods} rockets={rockets} seen={seen} brands={brands} ev={iev} origin={ROOM_AT} title={insideTitle} />}
      <group visible={!inside}>
      <group ref={skyG}>
      <TerrainSky b={body} />
      <ambientLight intensity={airless(body.id) ? 0.32 : 0.6} />
      <hemisphereLight args={[pal.light, pal.ground2, airless(body.id) ? 0.6 : 1.1]} />
      <directionalLight position={[30, 60, 20]} intensity={sunlight(body.id)} color={pal.light} />
      </group>
      <Ground b={body} season={season} me={where} />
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
      <OnGround p={telePoint()}><Teleporter /></OnGround>
      {holi && <HolidayDecor h={holi} />}
      {season && <SeasonDecor season={season} />}
      {isEarth && !filmCam && <EarthCities me={where} season={season} trashGot={trashGot} />}
      {lots.map((h) => h.own
        ? <React.Fragment key={h.id}><OnGround p={lotPoint(h)}><Home name={h.name} emoji={h.emoji} /></OnGround><OnGround p={lotCarport(h)}><Carport /></OnGround></React.Fragment>
        : <OnGround key={h.id} p={lotPoint(h)}><ForSale name={h.name} emoji={h.emoji} price={h.price} /></OnGround>)}
      {friends.map((f) => <OnGround key={f.id} p={friendPoint(base, f.j)}><Home name={`${f.nick}’s house`} emoji="🤝" roof={['#46c2ff', '#7bdc5a', '#ffb23f', '#b07cff'][f.j % 4]} color="#bfe8ff" /></OnGround>)}
      {!riding && parked && (
        <OnGround p={parked} face={Math.PI / 2}>
          <VehicleModel v={myRide} />
          <Billboard position={[0, myRide.model === 'balloon' ? 4.6 : myRide.model === 'monster' || myRide.model === 'mech' ? 3.4 : 2.6, 0]}><Label fontSize={0.32} color="#ffd23f" outlineWidth={0.05} outlineColor="#1d0b4f">{`${myRide.emoji} Your ${myRide.name}`}</Label></Billboard>
        </OnGround>
      )}
      {/* your boat, tied up where you left it */}
      {boat && (
        <OnGround p={boat.at}>
          <VehicleModel v={boat.v} />
          <Billboard position={[0, 3.2, 0]}><Label fontSize={0.32} color="#ffd23f" outlineWidth={0.05} outlineColor="#1d0b4f">{`${boat.v.emoji} Your ${boat.v.name}`}</Label></Billboard>
        </OnGround>
      )}
      {/* this way to your mission! */}
      <group ref={arrowG} visible={false}>
        <mesh material={arrowMat} position={[0, 0, 0.45]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.45]}><coneGeometry args={[0.42, 0.7, 4]} /></mesh>
        <mesh material={arrowMat} position={[0, 0, -0.15]}><boxGeometry args={[0.24, 0.16, 0.6]} /></mesh>
      </group>
      {goal && (
        <OnGround p={goal}><mesh position={[0, 7, 0]}><cylinderGeometry args={[0.35, 0.9, 14, 12, 1, true]} /><meshBasicMaterial color="#ffd23f" transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} /></mesh></OnGround>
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
      {!free && <mesh><sphereGeometry args={[TR + 0.05, 48, 16, 0, Math.PI * 2, 0, dome()]} /><meshBasicMaterial color={pal.accent} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} /></mesh>}
      {!free && <mesh position={[0, Math.cos(dome()) * TR, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[Math.sin(dome()) * TR, 0.08, 8, 96]} /><meshBasicMaterial color={pal.accent} toneMapped={false} /></mesh>}
      <group ref={meG}>
        <Hover v={shownRide}>
        {shownRide && <VehicleModel v={shownRide} />}
        <group position={[0, seatY(shownRide), 0]}><Scientist look={{ ...look, pet: 'none' }} walk={shownRide ? undefined : me.walk} sit={sits(shownRide)} happy={happy} scale={0.7} /></group>
        {L.helmet && look.top !== 'spacesuit' && <mesh position={[0, seatY(shownRide) + 1.55, 0]}><sphereGeometry args={[0.62, 24, 16]} /><meshStandardMaterial color="#d9f4ff" transparent opacity={0.22} roughness={0.05} depthWrite={false} /></mesh>}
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
    const polar = town(7 + ((i * 37) % 22)), az = i * 2.39;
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
      if (polar > town(30)) { tmp.a.set(0, 1, 0).addScaledVector(k.w.n, -k.w.n.y).normalize(); turn = Math.sign(tmp.a.clone().cross(k.w.f).dot(k.w.n)) * -1.5; }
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
      <group position={[0, k.ride ? seatY(vehicle) : 0, 0]}><Scientist look={k.look} walk={k.ride ? undefined : k.w.walk} sit={k.ride && sits(vehicle)} scale={0.7} /></group>
      </Hover>
      {k.pet && <group position={[0.9, 0.7, -0.5]} scale={0.38}><PetModel kind={k.pet} /></group>}
      <Billboard position={[0, k.ride ? 3.2 : 2.6, 0]}><Label fontSize={0.36} color="#ffffff" outlineWidth={0.06} outlineColor="#1d0b4f">{NAMES[i % NAMES.length]}</Label></Billboard>
    </group>
  ))}</>;
};

export default function TownScene(props: Props) {
  const compact = typeof window !== 'undefined' && window.innerWidth < 760; setPlanet(props.body.id);
  return (
    <FastCanvas loading={`Landing on ${props.body.name}…`} dpr={[1, 1.6]} camera={{ fov: compact ? 64 : 55, near: props.body.id === 'earth' ? 0.25 : 0.1, far: props.body.id === 'earth' ? 900 : 400, position: [0, TR + 8, -10] }} gl={{ antialias: true }}>
      <World {...props} />
    </FastCanvas>
  );
}
