// Science Island: a tiny planet you can walk all the way around, plus the 3D stage for the scientist creator.
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, Stars, Float, AdaptiveDpr, RoundedBox } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Scientist, VIOLET_LOOK } from './Scientist';
import { candy, Crystal, Bone, Star, Atom, Rocket, Ringed } from './Toys';
import { ZONES, R, itemId, dailyStar, type Zone, type ItemKind } from '../data/island';
import type { Look } from '../store/progress';

const Y = new THREE.Vector3(0, 1, 0);
const D2R = Math.PI / 180;
export const dir = (lat: number, lon: number) => new THREE.Vector3(Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R), Math.cos(lat * D2R) * Math.cos(lon * D2R));
const LAB = new THREE.Vector3(0, 1, 0);

const OnPlanet: React.FC<{ lat: number; lon: number; alt?: number; yaw?: number; scale?: number; children: React.ReactNode }> = ({ lat, lon, alt = 0, yaw = 0, scale = 1, children }) => {
  const { position, quaternion } = useMemo(() => {
    const d = dir(lat, lon);
    const q = new THREE.Quaternion().setFromUnitVectors(Y, d).multiply(new THREE.Quaternion().setFromAxisAngle(Y, yaw));
    return { position: d.clone().multiplyScalar(R + alt), quaternion: q };
  }, [lat, lon, alt, yaw]);
  return <group position={position} quaternion={quaternion} scale={scale}>{children}</group>;
};

// ---------- the planet ----------
function seeded(n: number) { let s = n; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

const Planet: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(R, 40);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const grass = new THREE.Color('#78d65a'), grass2 = new THREE.Color('#4fbf6a'), plaza = new THREE.Color('#ffe3f3');
    const zc = ZONES.map((z) => ({ d: dir(z.lat, z.lon), c: new THREE.Color(z.ground) }));
    const v = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const n = Math.sin(v.x * 9) * Math.sin(v.y * 7 + 1) * Math.sin(v.z * 8 + 2);
      c.copy(grass).lerp(grass2, 0.5 + n * 0.5);
      for (const z of zc) { const a = v.angleTo(z.d); const w = THREE.MathUtils.smoothstep(0.46, 0.3, a); if (w > 0) c.lerp(z.c, w); }
      const lab = THREE.MathUtils.smoothstep(0.36, 0.26, v.angleTo(LAB)); if (lab > 0) c.lerp(plaza, lab);
      cols.set([c.r, c.g, c.b], i * 3);
      const bump = 1 + (Math.sin(v.x * 13) * Math.cos(v.z * 11) * Math.sin(v.y * 9)) * 0.008;
      pos.setXYZ(i, v.x * R * bump, v.y * R * bump, v.z * R * bump);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.85} />
    </mesh>
  );
};

// ---------- scenery ----------
const treeMats = { trunk: candy('#c8875a', { roughness: 0.7 }), leaves: ['#3ee0b5', '#7bdc5a', '#ff9ad0', '#ffd23f', '#5fd0ff'].map((c) => candy(c, { roughness: 0.5, clearcoat: 0.4 })) };
const Tree: React.FC<{ kind: number; color: number }> = ({ kind, color }) => (
  <group>
    <mesh material={treeMats.trunk} position={[0, 0.7, 0]}><cylinderGeometry args={[0.12, 0.18, 1.4, 10]} /></mesh>
    {kind === 0 ? (
      <mesh material={treeMats.leaves[color]} position={[0, 1.8, 0]}><sphereGeometry args={[0.85, 20, 16]} /></mesh>
    ) : kind === 1 ? (
      <>{[0, 1, 2].map((i) => <mesh key={i} material={treeMats.leaves[color]} position={[0, 1.3 + i * 0.55, 0]}><coneGeometry args={[0.9 - i * 0.22, 0.9, 16]} /></mesh>)}</>
    ) : (
      <>{[[0, 1.9, 0, 0.7], [0.45, 1.6, 0.1, 0.5], [-0.4, 1.65, -0.1, 0.55]].map(([x, y, z, r], i) => <mesh key={i} material={treeMats.leaves[color]} position={[x, y, z]}><sphereGeometry args={[r, 18, 14]} /></mesh>)}</>
    )}
  </group>
);
const flowerMats = ['#ff5fa2', '#ffd23f', '#ffffff', '#b07cff'].map((c) => candy(c, { roughness: 0.4 }));
const Flower: React.FC<{ c: number }> = ({ c }) => (
  <group scale={0.8}>
    <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.025, 0.025, 0.5, 6]} /><meshStandardMaterial color="#2f9e57" /></mesh>
    <mesh material={flowerMats[c]} position={[0, 0.52, 0]}><sphereGeometry args={[0.16, 12, 10]} /></mesh>
    <mesh position={[0, 0.55, 0.08]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color="#ffb23f" /></mesh>
  </group>
);

// spots that are kept clear (lab, zones) so scenery doesn't block paths
const clearSpots = [LAB, ...ZONES.map((z) => dir(z.lat, z.lon))];
export type Obstacle = { p: THREE.Vector3; r: number };
function scatter(): { trees: { lat: number; lon: number; kind: number; color: number; yaw: number; s: number }[]; flowers: { lat: number; lon: number; c: number }[] } {
  const rnd = seeded(7);
  const trees = [], flowers = [];
  let tries = 0;
  while (trees.length < 70 && tries++ < 2000) {
    const lat = Math.asin(rnd() * 2 - 1) / D2R, lon = rnd() * 360;
    const d = dir(lat, lon);
    if (clearSpots.some((c) => d.angleTo(c) < 0.42)) continue;
    trees.push({ lat, lon, kind: Math.floor(rnd() * 3), color: Math.floor(rnd() * 5), yaw: rnd() * 6, s: 0.8 + rnd() * 0.6 });
  }
  for (let i = 0; i < 140; i++) { const lat = Math.asin(rnd() * 2 - 1) / D2R, lon = rnd() * 360; if (clearSpots[0].angleTo(dir(lat, lon)) < 0.25) continue; flowers.push({ lat, lon, c: Math.floor(rnd() * 4) }); }
  return { trees, flowers };
}
const SCENERY = scatter();
const CAVE_ROCKS: [number, number, number][] = [[22, -6, 1.2], [6, -18, 1.0], [6, 10, 0.9], [26, 10, 1.1]];
export const OBSTACLES: Obstacle[] = [
  ...CAVE_ROCKS.map(([la, lo, s]) => ({ p: dir(la, lo).multiplyScalar(R), r: 1.1 * s })),
  ...SCENERY.trees.map((t) => ({ p: dir(t.lat, t.lon).multiplyScalar(R), r: 0.75 * t.s })),
  { p: LAB.clone().multiplyScalar(R), r: 3.3 },
];

const Scenery: React.FC = () => (
  <group>
    {SCENERY.trees.map((t, i) => <OnPlanet key={i} lat={t.lat} lon={t.lon} yaw={t.yaw} scale={t.s}><Tree kind={t.kind} color={t.color} /></OnPlanet>)}
    {SCENERY.flowers.map((f, i) => <OnPlanet key={'f' + i} lat={f.lat} lon={f.lon}><Flower c={f.c} /></OnPlanet>)}
  </group>
);

// ---------- Violet's lab at the north pole ----------
const Lab: React.FC<{ powered: number; violetHappy: React.MutableRefObject<number> }> = ({ powered, violetHappy }) => {
  const white = useMemo(() => candy('#ffffff', { roughness: 0.25, clearcoat: 1 }), []);
  const pink = useMemo(() => candy('#ff5fa2', { roughness: 0.3, clearcoat: 1 }), []);
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#c9f1ff', roughness: 0.05, transmission: 0.7, thickness: 0.4, transparent: true, opacity: 0.8, clearcoat: 1 }), []);
  const beacon = useRef<THREE.Mesh>(null);
  const done = powered >= 5;
  useFrame(({ clock }) => {
    if (beacon.current) { const m = beacon.current.material as THREE.MeshStandardMaterial; m.emissiveIntensity = done ? 3 + Math.sin(clock.elapsedTime * 4) : 0.25 + powered * 0.35; beacon.current.rotation.y = clock.elapsedTime * (done ? 2 : 0.4); }
  });
  return (
    <group>
      <OnPlanet lat={90} lon={0}>
        <mesh material={white} position={[0, 0, 0]} scale={[1, 0.8, 1]}><sphereGeometry args={[3, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <mesh material={pink} position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[3.02, 0.22, 16, 64]} /></mesh>
        <mesh material={glass} position={[0, 1.2, 2.55]} rotation={[0.35, 0, 0]}><circleGeometry args={[0.8, 32]} /></mesh>
        <mesh material={pink} position={[0, 0.8, 2.85]}><boxGeometry args={[1.3, 1.6, 0.3]} /></mesh>
        <mesh position={[0, 0.8, 3.01]}><planeGeometry args={[1.0, 1.35]} /><meshStandardMaterial color="#3b1a8a" /></mesh>
        {/* antenna and beacon */}
        <mesh material={white} position={[0, 3.2, 0]}><cylinderGeometry args={[0.12, 0.18, 1.6, 12]} /></mesh>
        <mesh ref={beacon} position={[0, 4.4, 0]}><octahedronGeometry args={[0.7, 0]} /><meshStandardMaterial color={done ? '#ffd23f' : '#9b8cc9'} emissive={done ? '#ffd23f' : '#b07cff'} emissiveIntensity={0.3} toneMapped={false} /></mesh>
        {/* five crystal slots: one lights up for every zone you finish */}
        {ZONES.map((z, i) => {
          const a = (i / 5) * Math.PI * 2; const on = i < powered;
          return (
            <group key={z.id} position={[Math.sin(a) * 3.9, 0, Math.cos(a) * 3.9]}>
              <mesh material={white} position={[0, 0.3, 0]}><cylinderGeometry args={[0.35, 0.45, 0.6, 16]} /></mesh>
              <Float speed={on ? 3 : 0} floatIntensity={on ? 0.4 : 0}>
                <mesh position={[0, 1.05, 0]}><octahedronGeometry args={[0.32, 0]} /><meshStandardMaterial color={on ? z.color : '#6b6285'} emissive={on ? z.color : '#000000'} emissiveIntensity={on ? 2.4 : 0} toneMapped={!on} /></mesh>
              </Float>
            </group>
          );
        })}
        {done && <Sparkles count={70} scale={[9, 7, 9]} position={[0, 3, 0]} size={6} color="#ffd23f" speed={0.8} />}
      </OnPlanet>
      <OnPlanet lat={77} lon={34} yaw={-0.6}>
        <Scientist look={VIOLET_LOOK} wave happy={violetHappy} />
      </OnPlanet>
    </group>
  );
};

// ---------- zone landmarks ----------
const Landmark: React.FC<{ z: Zone; done: boolean }> = ({ z, done }) => {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (ring.current) ring.current.rotation.z = clock.elapsedTime * 0.8; });
  const rock = useMemo(() => candy('#7a64b8', { roughness: 0.8 }), []);
  const sand = useMemo(() => candy('#f6d08a', { roughness: 0.9 }), []);
  const boneM = useMemo(() => candy('#fff6e6', { roughness: 0.5 }), []);
  return (
    <group>
      {/* the quest pad */}
      <OnPlanet lat={z.lat} lon={z.lon}>
        <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[1.3, 1.4, 0.16, 40]} /><meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} /></mesh>
        <mesh ref={ring} position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[1.15, 0.05, 8, 48, Math.PI * 1.6]} /><meshStandardMaterial color={z.color} emissive={z.color} emissiveIntensity={2} toneMapped={false} /></mesh>
        <Float speed={2} floatIntensity={0.6}>
          <mesh position={[0, 2.2, 0]}><octahedronGeometry args={[0.45, 0]} /><meshStandardMaterial color={done ? z.color : '#ffffff'} emissive={z.color} emissiveIntensity={done ? 2.5 : 0.6} toneMapped={false} transparent opacity={done ? 1 : 0.55} /></mesh>
        </Float>
      </OnPlanet>
      {z.id === 'caves' && <>
        {CAVE_ROCKS.map(([la, lo, s], i) => (
          <OnPlanet key={i} lat={la} lon={lo} yaw={i} scale={s}>
            <mesh material={rock} position={[0, 0.5, 0]}><dodecahedronGeometry args={[1.1, 0]} /></mesh>
            {[0, 1, 2].map((k) => <mesh key={k} position={[Math.sin(k * 2.1) * 0.6, 1.3 + k * 0.1, Math.cos(k * 2.1) * 0.6]} rotation={[Math.sin(k) * 0.5, 0, Math.cos(k) * 0.5]}><octahedronGeometry args={[0.35 - k * 0.05, 0]} /><meshStandardMaterial color={['#b07cff', '#ff9ad0', '#46c2ff'][k]} emissive={['#b07cff', '#ff9ad0', '#46c2ff'][k]} emissiveIntensity={1.4} toneMapped={false} /></mesh>)}
          </OnPlanet>
        ))}
      </>}
      {z.id === 'dino' && <>
        <OnPlanet lat={z.lat + 6} lon={z.lon - 9} yaw={0.8}>
          {/* a giant fossil skeleton poking out of the sand */}
          <mesh material={sand} scale={[2.6, 0.5, 1.4]}><sphereGeometry args={[1, 24, 16]} /></mesh>
          {[-1.2, -0.6, 0, 0.6, 1.2].map((x, i) => <mesh key={i} material={boneM} position={[x, 0.1, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.9 - Math.abs(x) * 0.25, 0.08, 8, 24, Math.PI]} /></mesh>)}
          <mesh material={boneM} position={[0, 0.95, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.1, 2.8, 6, 12]} /></mesh>
          <mesh material={boneM} position={[2.1, 1.05, 0]} scale={[1.3, 0.8, 0.8]}><sphereGeometry args={[0.45, 20, 16]} /></mesh>
        </OnPlanet>
        {[[-8, 10], [10, 14], [-4, -12]].map(([la, lo], i) => <OnPlanet key={i} lat={z.lat + la} lon={z.lon + lo} yaw={i}><mesh material={sand} scale={[1.4, 0.35, 1.1]}><sphereGeometry args={[1, 18, 12]} /></mesh></OnPlanet>)}
      </>}
      {z.id === 'weather' && <>
        <OnPlanet lat={z.lat + 10} lon={z.lon - 2}>
          <mesh position={[0, 2.2, 0]}><coneGeometry args={[2.8, 4.6, 7]} /><meshStandardMaterial color="#8fa3c9" roughness={0.9} flatShading /></mesh>
          <mesh position={[0, 3.75, 0]}><coneGeometry args={[1.12, 1.6, 7]} /><meshStandardMaterial color="#ffffff" roughness={0.6} flatShading /></mesh>
          <RainCloud />
        </OnPlanet>
        <OnPlanet lat={z.lat - 2} lon={z.lon - 12} yaw={1.2}>
          {['#ff5f5f', '#ffb23f', '#ffd23f', '#3ee0b5', '#46c2ff', '#b07cff'].map((c, i) => <mesh key={c} position={[0, 0, 0]}><torusGeometry args={[3 - i * 0.22, 0.11, 8, 48, Math.PI]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.6} /></mesh>)}
        </OnPlanet>
      </>}
      {z.id === 'space' && <>
        <OnPlanet lat={z.lat + 8} lon={z.lon - 6} yaw={0.5}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[1.6, 1.8, 0.4, 32]} /><meshStandardMaterial color="#5b6390" roughness={0.6} /></mesh>
          <group position={[0, 1.75, 0]} scale={2.4}><Rocket flame={false} /></group>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 1.25, 1.6, 0]}><boxGeometry args={[0.16, 3, 0.16]} /><meshStandardMaterial color="#ffd23f" /></mesh>)}
        </OnPlanet>
        <OnPlanet lat={z.lat - 4} lon={z.lon + 12} yaw={-0.8}>
          <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.1, 0.14, 1.2, 10]} /><meshStandardMaterial color="#ffffff" /></mesh>
          <mesh position={[0, 1.5, 0]} rotation={[-0.7, 0, 0]}><sphereGeometry args={[0.95, 32, 12, 0, Math.PI * 2, 0, 0.9]} /><meshPhysicalMaterial color="#ffffff" side={THREE.DoubleSide} clearcoat={1} roughness={0.3} /></mesh>
        </OnPlanet>
      </>}
      {z.id === 'bubbles' && <>
        <OnPlanet lat={z.lat + 6} lon={z.lon - 4}>
          <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[3.2, 3.2, 0.12, 48]} /><meshPhysicalMaterial color="#31c8ff" roughness={0.05} clearcoat={1} transmission={0.2} emissive="#0a7fb8" emissiveIntensity={0.3} /></mesh>
          <BubbleCluster />
        </OnPlanet>
      </>}
    </group>
  );
};

const RainCloud: React.FC = () => {
  const drops = useRef<THREE.Group>(null);
  useFrame((_, dt) => { drops.current?.children.forEach((d, i) => { d.position.y -= dt * (3 + (i % 3)); if (d.position.y < 0.6) d.position.y = 6.2; }); });
  return (
    <group position={[0, 6.6, 0]}>
      {[[0, 0, 0, 1], [0.9, -0.1, 0.2, 0.75], [-0.9, -0.1, -0.1, 0.8], [0.3, 0.4, -0.3, 0.7]].map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 20, 16]} /><meshStandardMaterial color="#f4f7ff" roughness={1} /></mesh>)}
      <group ref={drops} position={[0, -6.6, 0]}>
        {Array.from({ length: 14 }).map((_, i) => <mesh key={i} position={[Math.sin(i * 2.4) * 1.1, 1 + ((i * 0.37) % 5), Math.cos(i * 1.7) * 0.7]}><capsuleGeometry args={[0.04, 0.18, 4, 6]} /><meshStandardMaterial color="#46c2ff" emissive="#46c2ff" emissiveIntensity={0.8} /></mesh>)}
      </group>
    </group>
  );
};

const BubbleCluster: React.FC = () => {
  const g = useRef<THREE.Group>(null);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transmission: 1, thickness: 0.05, iridescence: 1, iridescenceIOR: 1.3, iridescenceThicknessMinimum: 100, iridescenceThicknessMaximum: 800, transparent: true, opacity: 0.6, clearcoat: 1, emissive: '#7fe8ff', emissiveIntensity: 0.35 }), []);
  useFrame(({ clock }) => { g.current?.children.forEach((b, i) => { const t = clock.elapsedTime * 0.4 + i; b.position.set(Math.sin(t * 0.7 + i) * 2.2, 0.8 + ((t * 0.6) % 4), Math.cos(t * 0.5 + i * 2) * 2.2); }); });
  return <group ref={g}>{Array.from({ length: 9 }).map((_, i) => <mesh key={i} material={mat}><sphereGeometry args={[0.25 + (i % 3) * 0.15, 24, 18]} /></mesh>)}</group>;
};

// ---------- collectibles ----------
const Drop: React.FC = () => (
  <group>
    <mesh position={[0, -0.05, 0]}><sphereGeometry args={[0.34, 24, 18]} /><meshPhysicalMaterial color="#46c2ff" emissive="#1e90ff" emissiveIntensity={0.7} roughness={0.05} clearcoat={1} transmission={0.3} /></mesh>
    <mesh position={[0, 0.33, 0]}><coneGeometry args={[0.29, 0.5, 24]} /><meshPhysicalMaterial color="#46c2ff" emissive="#1e90ff" emissiveIntensity={0.7} roughness={0.05} clearcoat={1} transmission={0.3} /></mesh>
  </group>
);
const ItemModel: React.FC<{ kind: ItemKind | 'daily' }> = ({ kind }) => {
  if (kind === 'geode') return <group scale={0.9}><Crystal /></group>;
  if (kind === 'fossil') return <group scale={0.9}><Bone /></group>;
  if (kind === 'drop') return <Drop />;
  if (kind === 'shard') return <group scale={0.7}><Star color="#ffe066" /></group>;
  if (kind === 'atom') return <group scale={0.7}><Atom color="#3ee0b5" /></group>;
  return <group scale={1.1}><Star color="#ffd23f" /></group>;
};
const Collectible: React.FC<{ lat: number; lon: number; kind: ItemKind | 'daily'; color: string }> = ({ lat, lon, kind, color }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 1.6; g.current.position.y = 1.3 + Math.sin(clock.elapsedTime * 2.5 + lat) * 0.2; } });
  return (
    <OnPlanet lat={lat} lon={lon}>
      <group ref={g}><ItemModel kind={kind} /></group>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.45, 0.65, 32]} /><meshBasicMaterial color={color} transparent opacity={0.7} toneMapped={false} /></mesh>
      <Sparkles count={10} scale={[1.6, 2.4, 1.6]} position={[0, 1.3, 0]} size={4} color={color} speed={0.6} />
    </OnPlanet>
  );
};

// ---------- the player ----------
export type Input = { x: number; y: number; jump: boolean };
export type GameEvents = {
  onCollect: (id: string) => void;
  onNear: (spot: string | null) => void;
  hud: React.MutableRefObject<{ arrow: HTMLElement | null; dist: HTMLElement | null }>;
};

const Player: React.FC<{ look: Look; input: React.MutableRefObject<Input>; items: { id: string; p: THREE.Vector3 }[]; target: THREE.Vector3 | null; ev: GameEvents; paused: boolean }> = ({ look, input, items, target, ev, paused }) => {
  const { camera } = useThree();
  const root = useRef<THREE.Group>(null);
  const walk = useRef(0);
  const st = useMemo(() => {
    const p = dir(68, 0).multiplyScalar(R);
    const up = p.clone().normalize();
    const fwd = new THREE.Vector3(0, 0, 1); fwd.addScaledVector(up, -fwd.dot(up)).normalize();
    return { p, fwd, hop: 0, vy: 0, near: null as string | null, got: new Set<string>(), camPos: p.clone().addScaledVector(up, 6).addScaledVector(fwd, -10) };
  }, []);
  const keys = useRef<Record<string, boolean>>({});
  useEffect(() => { if (import.meta.env.DEV) (window as any).__island = { st, dir, R }; }, [st]);
  useEffect(() => {
    const dn = (e: KeyboardEvent) => { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault(); keys.current[e.key.toLowerCase()] = true; };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);
  const tmp = useMemo(() => ({ axis: new THREE.Vector3(), m: new THREE.Matrix4(), right: new THREE.Vector3(), v: new THREE.Vector3(), look: new THREE.Vector3(), camT: new THREE.Vector3() }), []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const k = keys.current;
    let mx = input.current.x, my = input.current.y;
    if (k['arrowup'] || k['w']) my = 1; if (k['arrowdown'] || k['s']) my = -1;
    if (k['arrowleft'] || k['a']) mx = -1; if (k['arrowright'] || k['d']) mx = 1;
    if (paused) { mx = 0; my = 0; }
    const up = st.p.clone().normalize();
    // turn
    if (mx) st.fwd.applyAxisAngle(up, -mx * dt * 2.6);
    // walk around the sphere
    const speed = my * (my > 0 ? 7.5 : 4);
    if (speed) {
      tmp.axis.crossVectors(up, st.fwd).normalize();
      const ang = (speed * dt) / R;
      st.p.applyAxisAngle(tmp.axis, ang); st.fwd.applyAxisAngle(tmp.axis, ang);
    }
    // bump into trees and the lab
    for (const o of OBSTACLES) {
      tmp.v.subVectors(st.p, o.p); const d = tmp.v.length(); const min = o.r + 0.45;
      if (d < min && d > 0.0001) { st.p.addScaledVector(tmp.v, (min - d) / d); }
    }
    st.p.setLength(R);
    const n = st.p.clone().normalize();
    st.fwd.addScaledVector(n, -st.fwd.dot(n)).normalize();
    // jump
    if ((k[' '] || input.current.jump) && st.hop <= 0.001 && !paused) { st.vy = 7; input.current.jump = false; }
    st.vy -= 22 * dt; st.hop = Math.max(0, st.hop + st.vy * dt); if (st.hop === 0) st.vy = Math.max(0, st.vy);
    walk.current += ((Math.abs(my) > 0.1 || Math.abs(mx) > 0.1 ? 1 : 0) - walk.current) * Math.min(1, dt * 8);
    // place the scientist
    if (root.current) {
      tmp.right.crossVectors(n, st.fwd).normalize();
      tmp.m.makeBasis(tmp.right, n, st.fwd);
      root.current.quaternion.setFromRotationMatrix(tmp.m);
      root.current.position.copy(n).multiplyScalar(R + st.hop);
    }
    // camera behind and above
    tmp.camT.copy(st.p).addScaledVector(n, 5.2 + st.hop * 0.3).addScaledVector(st.fwd, -9.5);
    st.camPos.lerp(tmp.camT, Math.min(1, dt * 4));
    camera.position.copy(st.camPos);
    camera.up.lerp(n, Math.min(1, dt * 5)).normalize();
    tmp.look.copy(st.p).addScaledVector(n, 1.6).addScaledVector(st.fwd, 3);
    camera.lookAt(tmp.look);
    // pick things up
    for (const it of items) if (!st.got.has(it.id) && it.p.distanceToSquared(st.p) < 2.6) { st.got.add(it.id); ev.onCollect(it.id); }
    // what are we standing near?
    let near: string | null = null;
    if (st.p.distanceTo(LAB.clone().multiplyScalar(R)) < 7.5) near = 'lab';
    else for (const z of ZONES) if (st.p.distanceTo(dir(z.lat, z.lon).multiplyScalar(R)) < 2.6) near = z.id;
    if (near !== st.near) { st.near = near; ev.onNear(near); }
    // the compass arrow
    const h = ev.hud.current;
    if (target && h.arrow) {
      tmp.v.copy(target).sub(st.p);
      const a = Math.atan2(tmp.v.dot(tmp.right), tmp.v.dot(st.fwd));
      h.arrow.style.transform = `rotate(${a}rad)`;
      if (h.dist) h.dist.textContent = `${Math.round(st.p.distanceTo(target))} m`;
    }
  });
  return (
    <group ref={root}>
      <Scientist look={look} walk={walk} scale={0.72} />
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.6, 24]} /><meshBasicMaterial color="#000000" transparent opacity={0.22} depthWrite={false} /></mesh>
    </group>
  );
};

export default function IslandGame({ look, input, found, quests, ev, paused, violetHappy }: { look: Look; input: React.MutableRefObject<Input>; found: string[]; quests: string[]; ev: GameEvents; paused: boolean; violetHappy: React.MutableRefObject<number> }) {
  const daily = useMemo(() => dailyStar(), []);
  const items = useMemo(() => {
    const list: { id: string; p: THREE.Vector3 }[] = [];
    ZONES.forEach((z) => z.items.forEach(([la, lo], i) => { const id = itemId(z, i); if (!found.includes(id)) list.push({ id, p: dir(la, lo).multiplyScalar(R) }); }));
    if (!found.includes(daily.id)) list.push({ id: daily.id, p: dir(daily.lat, daily.lon).multiplyScalar(R) });
    return list;
  }, [found, daily]);
  const powered = ZONES.filter((z) => quests.includes(z.id)).length;
  const target = useMemo(() => {
    const next = ZONES.find((z) => !quests.includes(z.id));
    return next ? dir(next.lat, next.lon).multiplyScalar(R) : LAB.clone().multiplyScalar(R);
  }, [quests]);
  const compact = typeof window !== 'undefined' && window.innerWidth < 760;
  return (
    <Canvas dpr={[1, compact ? 1.5 : 1.75]} camera={{ fov: compact ? 62 : 52, near: 0.1, far: 300 }} gl={{ antialias: true }}>
      <AdaptiveDpr pixelated />
      <color attach="background" args={['#24104f']} />
      <fog attach="fog" args={['#3a1f86', 28, 60]} />
      <ambientLight intensity={0.5} />
      <hemisphereLight args={['#fff1ff', '#5a3bb0', 1.1]} />
      <directionalLight position={[20, 30, 10]} intensity={2.2} color="#fff4e0" />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2} position={[0, 10, 10]} scale={[20, 8, 1]} />
        <Lightformer intensity={1.2} color="#ffc2e6" position={[-10, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer intensity={1.2} color="#a8e6ff" position={[10, 2, 0]} rotation-y={-Math.PI / 2} scale={[10, 6, 1]} />
      </Environment>
      <Stars radius={120} depth={40} count={2500} factor={5} saturation={0.6} fade speed={0.6} />
      <group position={[-60, 40, -70]} scale={9}><Ringed color="#ff9ad0" ring="#ffd23f" /></group>
      <group position={[70, -20, 40]} scale={5}><Ringed color="#46c2ff" ring="#c9b3ff" /></group>
      <Planet />
      <Scenery />
      <Lab powered={powered} violetHappy={violetHappy} />
      {ZONES.map((z) => <Landmark key={z.id} z={z} done={quests.includes(z.id)} />)}
      {ZONES.map((z) => z.items.map(([la, lo], i) => !found.includes(itemId(z, i)) && <Collectible key={itemId(z, i)} lat={la} lon={lo} kind={z.item.kind} color={z.color} />))}
      {!found.includes(daily.id) && <Collectible lat={daily.lat} lon={daily.lon} kind="daily" color="#ffd23f" />}
      <Player look={look} input={input} items={items} target={target} ev={ev} paused={paused} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.7} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.3} darkness={0.55} />
      </EffectComposer>
    </Canvas>
  );
}

// ---------- the scientist creator's turntable ----------
export function CreatorStage({ look, spin, bump }: { look: Look; spin: React.MutableRefObject<number>; bump: React.MutableRefObject<number> }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.5, 9.2], fov: 36 }} gl={{ antialias: true, alpha: true }} onCreated={({ camera }) => camera.lookAt(0, 0.9, 0)}>
      <ambientLight intensity={0.6} />
      <hemisphereLight args={['#fff1ff', '#5a3bb0', 1]} />
      <directionalLight position={[3, 6, 5]} intensity={2} />
      <pointLight position={[-4, 2, 2]} intensity={30} color="#ff5fa2" />
      <pointLight position={[4, 2, 2]} intensity={30} color="#46c2ff" />
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2} position={[0, 5, 5]} scale={[10, 4, 1]} />
        <Lightformer intensity={1.2} color="#ffc2e6" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} />
      </Environment>
      <Turntable look={look} spin={spin} bump={bump} />
      <Sparkles count={30} scale={[5, 4, 3]} position={[0, 1.6, 0]} size={4} color="#ffd23f" speed={0.4} />
    </Canvas>
  );
}
const Turntable: React.FC<{ look: Look; spin: React.MutableRefObject<number>; bump: React.MutableRefObject<number> }> = ({ look, spin, bump }) => {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) { spin.current += dt * 0.35; g.current.rotation.y += (spin.current - g.current.rotation.y) * Math.min(1, dt * 8); } });
  return (
    <group position={[0, -0.6, 0]}>
      <RoundedBox args={[3, 0.3, 3]} radius={0.14} position={[0, -0.15, 0]}><meshPhysicalMaterial color="#ffffff" clearcoat={1} roughness={0.2} /></RoundedBox>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.2, 1.32, 64]} /><meshStandardMaterial color="#ff5fa2" emissive="#ff5fa2" emissiveIntensity={2} toneMapped={false} /></mesh>
      <group ref={g}><Scientist look={look} wave happy={bump} /></group>
      <group position={[-2.2, 1.6, -1]} scale={0.6}><Float speed={2}><Atom /></Float></group>
      <group position={[2.3, 2.3, -1.2]} scale={0.55}><Float speed={2.5}><Star /></Float></group>
    </group>
  );
};
