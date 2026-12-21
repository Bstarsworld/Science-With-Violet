// Free flight through Violet's Milky Way: the real Sun, planets and moons (squeezed so trips take seconds),
// the ISS and satellites, space junk around Earth to scoop up, the asteroid belt to blast through,
// and a guide that points to where you're going. Flat like a map, so it's easy to steer with one thumb.
import { getSpace } from '../store/space';
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Stars } from '@react-three/drei';
import { FastCanvas, Fx } from './FastCanvas';
import { RocketModel } from './RocketModel';
import { Label } from './Label';
import { FloatingPet } from './Pets';
import { candy } from './Toys';
import { planetTexture, ringTexture, glowTexture, milkyWayTexture } from './planetLook';
import { BODIES, SATS, ZONES, bodyById, mapPos, arriveDist, N_JUNK, N_ROCKS, type Body, type Sat } from '../data/universe';
import { halleyAt, halleyNow, halleyPath } from '../data/halley';
import { STATIONS, type Station } from '../data/business';
import { ROCKETS, type RocketSpec } from '../data/galaxy';
import { SKY, type SkyThing } from '../data/sky';
import type { Mods } from '../data/rocketParts';
import type { PetKind } from '../data/shop';
import { look as drag, resetLook as resetDrag } from '../utils/dragLook';

export type SpaceInput = { x: number; y: number; keys: Record<string, boolean>; fire: boolean; boost: boolean };
/** shared with the HUD every frame (the minimap reads it) */
export type Nav = { x: number; z: number; h: number; speed: number; junk: Float32Array; junkOn: Uint8Array; rocks: Float32Array; rocksOn: Uint8Array; comet: [number, number] };
export type SpaceEvents = {
  onNear: (id: string | null) => void; // close enough to land (or read about it)
  onSat: (id: string | null) => void;
  onZone: (id: string | null) => void;
  onJunk: (i: number) => boolean; // scooped some junk (return false if the backpack is full)
  onRock: () => void; // blasted an asteroid: a space rock for the backpack
  onHit: (what: 'rock' | 'sun') => void;
  onComet: () => void; // flew close to Halley's Comet
  onFuel: (used: number) => void;
  onStation?: (id: string | null) => void; // pulled up at a space gas station
};
type Props = {
  start: string; dest: string | null; auto: boolean; input: React.MutableRefObject<SpaceInput>; ev: SpaceEvents; nav: React.MutableRefObject<Nav>;
  spec: RocketSpec; mods?: Mods; pet: PetKind | null; petWear?: string | null; blaster: { rate: number; power: number }; noFuel: boolean;
  warp: { to: string; n: number } | null; paused: boolean;
  aim?: number | null; // a direction to turn toward (degrees), for scanning a constellation
  skyHi?: string | null; skyKnown?: string[]; // the constellation to light up, and the ones you've found
  film?: Film | null;
};
/** film mode (for trailers): camera moves and pretend kids flying with you */
export type Film = { cam: 'chase' | 'side' | 'orbit' | 'front' | 'top' | 'low' | 'flyby' | 'planet'; wing: number; fire?: boolean };
export const FAKE_KIDS = ['🥇 CosmoKid', '🥈 StarBlazer', '🥉 NovaJay', '🥇 LunaLu', '🥈 RocketRay', '🔰 ZoomZara', '🥉 CometCruz', '🥈 OrbitOllie'];
const WING: [number, number][] = [[-3.8, -3], [3.8, -3], [-7.5, -6.5], [7.5, -6.5], [0, -9.5], [-11, -11], [11, -11], [0, -15]];

const BPOS = Object.fromEntries(BODIES.map((b) => [b.id, mapPos(b)])) as Record<string, [number, number]>;
const SPOS = Object.fromEntries(SATS.map((s) => [s.id, mapPos({ orbit: s.orbit, angle: s.angle, parent: s.parent })])) as Record<string, [number, number]>;
export const bodyPos = (id: string) => BPOS[id] || [0, 0];
export const satPos = (id: string) => SPOS[id];

export { N_JUNK, N_ROCKS };
function seeded(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
/** where the junk and asteroids start (the same every visit) */
export function makeField() {
  const r = seeded(4242), junk = new Float32Array(N_JUNK * 2), rocks = new Float32Array(N_ROCKS * 2), rockSize = new Float32Array(N_ROCKS);
  const [ex, ez] = BPOS.earth;
  for (let i = 0; i < N_JUNK; i++) {
    // most junk circles Earth; some drifts around Mars and Jupiter
    const near = i < 90 ? [ex, ez, 6, 13] : i < 105 ? [...BPOS.mars, 4, 9] : [...BPOS.jupiter, 14, 22];
    const a = r() * Math.PI * 2, d = near[2] + r() * (near[3] - near[2]);
    junk[i * 2] = near[0] + Math.cos(a) * d; junk[i * 2 + 1] = near[1] + Math.sin(a) * d;
  }
  for (let i = 0; i < N_ROCKS; i++) {
    const a = r() * Math.PI * 2, d = 197 + r() * 29;
    rocks[i * 2] = Math.cos(a) * d; rocks[i * 2 + 1] = Math.sin(a) * d; rockSize[i] = 0.5 + r() * 1.3;
  }
  return { junk, rocks, rockSize };
}

const startPoint = (id: string): [number, number, number] => {
  const b = bodyById(id) || bodyById('earth')!; const [x, z] = BPOS[b.id];
  const out = Math.hypot(x, z) > 1 ? [x / Math.hypot(x, z), z / Math.hypot(x, z)] : [0, 1];
  const d = arriveDist(b) + 1.5;
  // park on the sunny side, pointing sideways along the orbit (so the camera behind you isn't inside the planet)
  return [x - out[0] * d, z - out[1] * d, Math.atan2(out[1], -out[0])];
};

// ---------------------------------------------------------------- one planet / moon
const Planet: React.FC<{ b: Body }> = ({ b }) => {
  const spin = useRef<THREE.Mesh>(null);
  const [x, z] = BPOS[b.id];
  const tex = useMemo(() => (b.look === 'station' || b.look === 'sat' ? null : planetTexture(b)), [b]);
  const mat = useMemo(() => b.look === 'sun'
    ? new THREE.MeshBasicMaterial({ map: tex!, toneMapped: false, color: '#fff2c0' })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: b.look === 'gas' || b.look === 'cloud' ? 0.9 : 0.8, metalness: 0 }), [b, tex]);
  useFrame((_, dt) => { if (spin.current) spin.current.rotation.y += dt * (b.spin ?? 0.15); });
  const ringGeo = useMemo(() => {
    if (!b.rings) return null;
    const inner = b.size * 1.35, outer = b.size * 2.3, g = new THREE.RingGeometry(inner, outer, 96, 1);
    const pos = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5); }
    return g;
  }, [b]);
  const ringMat = useMemo(() => (b.rings ? new THREE.MeshBasicMaterial({ map: ringTexture(b.rings), transparent: true, side: THREE.DoubleSide, depthWrite: false }) : null), [b]);
  if (b.look === 'station') return <group position={[x, 0, z]}><Station /><NameTag b={b} /></group>;
  return (
    <group position={[x, 0, z]}>
      <group rotation={[0, 0, b.tilt ?? 0.1]}>
        <mesh ref={spin} material={mat}><sphereGeometry args={[b.size, b.size > 5 ? 48 : 32, b.size > 5 ? 32 : 20]} /></mesh>
        {ringGeo && <mesh geometry={ringGeo} material={ringMat!} rotation={[-Math.PI / 2, 0, 0]} />}
      </group>
      {b.look === 'sun' && <>
        <sprite scale={[b.size * 5, b.size * 5, 1]}><spriteMaterial map={glowTexture('#ffb23f')} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
        <pointLight intensity={2.6} distance={0} decay={0} color="#fff4e0" />
      </>}
      {b.look === 'earth' && <mesh scale={1.06}><sphereGeometry args={[b.size, 32, 20]} /><meshBasicMaterial color="#7fd6ff" transparent opacity={0.18} side={THREE.BackSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>}
      {b.look === 'comet' && <CometTail b={b} />}
      <NameTag b={b} />
    </group>
  );
};
/** a name tag that never gets huge when you fly right up to it */
const Tag: React.FC<{ y: number; size: number; color?: string; children: string }> = ({ y, size, color = '#ffffff', children }) => {
  const g = useRef<THREE.Group>(null); const w = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => { const o = g.current; if (!o) return; o.getWorldPosition(w); const d = w.distanceTo(camera.position); o.scale.setScalar(Math.min(1, d / (size * 45))); });
  return <Billboard ref={g} position={[0, y, 0]}><Label fontSize={size} color={color} outlineWidth={size * 0.08} outlineColor="#1d0b4f">{children}</Label></Billboard>;
};
const NameTag: React.FC<{ b: Body }> = ({ b }) => <Tag y={b.size + (b.kind === 'moon' || b.kind === 'station' ? 1.1 : 2.2)} size={b.kind === 'planet' || b.kind === 'star' ? 1.6 : 0.8}>{b.name}</Tag>;
const CometTail: React.FC<{ b: Body }> = ({ b }) => {
  const [x, z] = BPOS[b.id]; const away = Math.atan2(x, z); // tail points away from the Sun
  return (
    <group rotation={[0, away, 0]}>
      {[0, 1].map((k) => <mesh key={k} position={[k * 0.6 - 0.3, 0, b.size + 6]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[b.size * (1.6 - k * 0.5), 12 - k * 3, 16, 1, true]} /><meshBasicMaterial color={k ? '#ffffff' : '#7fe8ff'} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} /></mesh>)}
    </group>
  );
};

// Halley's Comet: a dark icy middle, a glowing fuzzy head, and two tails that point away from the Sun
// and grow long when it swoops close to the Sun (the ice turns to gas)
const Halley: React.FC = () => {
  const g = useRef<THREE.Group>(null), tail = useRef<THREE.Group>(null);
  const glow = useMemo(() => glowTexture('#bff4ff'), []);
  const path = useMemo(() => new THREE.BufferGeometry().setFromPoints(halleyPath(160).map(([x, z]) => new THREE.Vector3(x, -0.5, z))), []);
  useFrame(() => {
    const [x, y, z] = halleyAt(halleyNow()), o = g.current, t = tail.current; if (!o || !t) return;
    o.position.set(x, y, z);
    const r = Math.hypot(x, z); t.rotation.y = Math.atan2(x, z); // away from the Sun
    const len = Math.max(0.35, Math.min(2.6, 140 / r)); t.scale.set(0.6 + len * 0.4, 0.6 + len * 0.4, len);
  });
  return (
    <>
      <lineLoop geometry={path}><lineBasicMaterial color="#7fe8ff" transparent opacity={0.14} toneMapped={false} /></lineLoop>
      <group ref={g}>
        <mesh rotation={[0.4, 0.2, 0]} scale={[1.6, 1, 1.1]}><icosahedronGeometry args={[0.9, 1]} /><meshStandardMaterial color="#5a5560" roughness={0.9} flatShading /></mesh>
        <sprite scale={[9, 9, 1]}><spriteMaterial map={glow} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
        <group ref={tail}>
          {/* blue gas tail (straight) and a wider white dust tail */}
          <mesh position={[0, 0, 10]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[2.2, 20, 20, 1, true]} /><meshBasicMaterial color="#6fd8ff" transparent opacity={0.28} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} /></mesh>
          <mesh position={[1.2, 0, 8]} rotation={[-Math.PI / 2, 0, -0.12]}><coneGeometry args={[3.6, 16, 20, 1, true]} /><meshBasicMaterial color="#fff6e0" transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} /></mesh>
        </group>
        <Tag y={3.4} size={1.1} color="#bff4ff">☄️ Halley's Comet</Tag>
      </group>
    </>
  );
};

// the International Space Station: a truss, modules and big solar wings
const Station: React.FC = () => {
  const m = useMemo(() => ({ white: candy('#f2f4f8', { roughness: 0.4 }), panel: new THREE.MeshStandardMaterial({ color: '#2a4aa8', metalness: 0.4, roughness: 0.3, emissive: '#0a1a5a' }), gold: candy('#ffd23f', { metalness: 0.6 }) }), []);
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.2; });
  return (
    <group ref={g} scale={0.55}>
      <mesh material={m.white} rotation={[0, 0, Math.PI / 2]}><boxGeometry args={[0.25, 5, 0.25]} /></mesh>
      {[-1, 0, 1].map((k) => <mesh key={k} material={m.white} position={[0, 0, k * 0.8]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.35, 0.35, 0.8, 16]} /></mesh>)}
      {[-2.2, -1.5, 1.5, 2.2].flatMap((x) => [-1, 1].map((s) => <mesh key={`${x}${s}`} material={m.panel} position={[x, 0, s * 1.3]}><boxGeometry args={[0.55, 0.03, 1.8]} /></mesh>))}
      <mesh material={m.gold} position={[0, 0.4, 0]}><sphereGeometry args={[0.18, 12, 10]} /></mesh>
    </group>
  );
};
/** a space gas station: a spinning ring, a hub with fuel tanks, a docking pad with blinking lights and a big sign */
const GasStation: React.FC<{ g: Station }> = ({ g }) => {
  const ring = useRef<THREE.Group>(null), blink = useRef<THREE.MeshStandardMaterial>(null);
  const m = useMemo(() => ({ hull: candy('#e8e4f4', { metalness: 0.4 }), trim: candy(g.color), tank: candy('#ffffff', { metalness: 0.3 }), dark: candy('#3a3a5a') }), [g.color]);
  useFrame(({ clock }, dt) => { if (ring.current) ring.current.rotation.y += dt * 0.25; if (blink.current) blink.current.emissiveIntensity = 0.6 + (Math.floor(clock.elapsedTime * 2) % 2) * 2.2; });
  return (
    <group position={[g.x, 0.6, g.z]}>
      <group ref={ring}>
        <mesh material={m.hull} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[3.2, 0.35, 10, 40]} /></mesh>
        {[0, 1, 2, 3].map((i) => <mesh key={i} material={m.dark} rotation={[0, (i * Math.PI) / 2, 0]} position={[0, 0, 0]}><boxGeometry args={[6.2, 0.14, 0.14]} /></mesh>)}
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 3.2, 0.36, Math.sin(a) * 3.2]}><sphereGeometry args={[0.12, 8, 6]} /><meshStandardMaterial ref={i === 0 ? blink : undefined} color={g.color} emissive={g.color} emissiveIntensity={1.5} toneMapped={false} /></mesh>; })}
      </group>
      <mesh material={m.hull}><cylinderGeometry args={[1.1, 1.3, 1.2, 20]} /></mesh>
      <mesh material={m.trim} position={[0, 0.75, 0]}><cylinderGeometry args={[0.9, 1.1, 0.3, 20]} /></mesh>
      {[-1, 1].map((k) => <mesh key={k} material={m.tank} position={[k * 1.6, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.35, 0.9, 6, 12]} /></mesh>)}
      <mesh material={m.dark} position={[0, -0.4, 1.9]}><boxGeometry args={[1.6, 0.12, 1.4]} /></mesh>
      <Tag y={2.4} size={0.75} color="#ffe680">{`${g.emoji} ${g.name}`}</Tag>
      <Tag y={1.6} size={0.45} color="#ffffff">⛽ Fuel · 🍿 Snacks · 🎁 Souvenirs</Tag>
    </group>
  );
};

const SatModel: React.FC<{ s: Sat }> = ({ s }) => {
  const [x, z] = SPOS[s.id];
  const m = useMemo(() => ({ body: candy(s.model === 'voyager' ? '#e8e4f0' : '#d9d4cc', { metalness: 0.4 }), gold: candy('#ffd23f', { metalness: 0.7, roughness: 0.25 }), panel: new THREE.MeshStandardMaterial({ color: '#2a4aa8', metalness: 0.4, roughness: 0.3 }) }), [s.model]);
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.3; });
  return (
    <group position={[x, 0.5, z]}>
      <group ref={g} scale={s.model === 'jwst' ? 0.9 : 0.5}>
        {s.model === 'jwst'
          ? <>{Array.from({ length: 7 }).map((_, i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} material={m.gold} position={i ? [Math.cos(a) * 0.5, Math.sin(a) * 0.5 + 0.6, 0] : [0, 0.6, 0]}><cylinderGeometry args={[0.28, 0.28, 0.06, 6]} /></mesh>; })}
            <mesh position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.6, 1.6]} /><meshStandardMaterial color="#ff9ad0" metalness={0.6} roughness={0.2} side={THREE.DoubleSide} /></mesh></>
          : s.model === 'hubble'
            ? <><mesh material={m.body} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 1.6, 16]} /></mesh>{[-1, 1].map((k) => <mesh key={k} material={m.panel} position={[0, 0, k * 0.9]}><boxGeometry args={[1.1, 0.03, 0.9]} /></mesh>)}</>
            : s.model === 'voyager'
              ? <><mesh material={m.body} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.8, 0.3, 24, 1, true]} /></mesh><mesh material={m.gold} position={[0, 0, 0.3]}><cylinderGeometry args={[0.2, 0.2, 0.05, 16]} /></mesh><mesh material={m.body} position={[0, 0, -0.8]}><boxGeometry args={[0.03, 0.03, 1.8]} /></mesh></>
              : <><mesh material={m.gold}><boxGeometry args={[0.5, 0.5, 0.5]} /></mesh>{[-1, 1].map((k) => <mesh key={k} material={m.panel} position={[k * 0.8, 0, 0]}><boxGeometry args={[1, 0.03, 0.45]} /></mesh>)}</>}
      </group>
      <Tag y={1.4} size={0.55} color="#ffe680">{`${s.emoji} ${s.name}`}</Tag>
    </group>
  );
};

// thin circles showing each planet's path around the Sun
const Orbits: React.FC = () => {
  const lines = useMemo(() => BODIES.filter((b) => !b.parent && b.orbit > 0).map((b) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * b.orbit, -0.6, Math.sin(a) * b.orbit)); }
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: b.kind === 'planet' ? '#8a7cff' : '#5a4c9a', transparent: true, opacity: 0.35 }));
  }), []);
  return <>{lines.map((l, i) => <primitive key={i} object={l} />)}</>;
};

// far-away nebulas and the Milky Way glow, for a pretty sky
const Sky: React.FC = () => {
  const g = useRef<THREE.Mesh>(null); const tex = useMemo(() => milkyWayTexture(), []);
  useFrame(({ camera }) => { g.current?.position.copy(camera.position); });
  return (
    <>
      <mesh ref={g} rotation={[0.35, 0, 0.12]} renderOrder={-1}><sphereGeometry args={[1950, 48, 24]} /><meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} toneMapped={false} fog={false} /></mesh>
      <Stars radius={900} depth={300} count={4500} factor={12} saturation={0.4} fade speed={0.3} />
    </>
  );
};

// ---------------------------------------------------------------- the real night sky (stays far away, like a planetarium dome)
const SKY_R = 1700;
const skyDir = (s: SkyThing, x: number, y: number) => {
  const el = ((s.el + y * s.scale) * Math.PI) / 180, az = ((s.az - (x * s.scale) / Math.cos((s.el * Math.PI) / 180)) * Math.PI) / 180;
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(SKY_R);
};
const Constellations: React.FC<{ hi: string | null; known: string[] }> = ({ hi, known }) => {
  const g = useRef<THREE.Group>(null); const hiLines = useRef<THREE.LineBasicMaterial>(null);
  const stars = useMemo(() => SKY.flatMap((s) => s.stars.map((st) => ({ p: skyDir(s, st.x, st.y), size: 14 + st.mag * 34, color: st.color || '#ffffff' }))), []);
  const tex = useMemo(() => glowTexture('#ffffff'), []);
  const lines = useMemo(() => Object.fromEntries(SKY.map((s) => {
    const pts: THREE.Vector3[] = []; for (const [a, b] of s.lines) pts.push(skyDir(s, s.stars[a].x, s.stars[a].y), skyDir(s, s.stars[b].x, s.stars[b].y));
    return [s.id, new THREE.BufferGeometry().setFromPoints(pts)];
  })), []);
  const glows = useMemo(() => SKY.filter((s) => s.fuzzy).map((s) => ({ s, p: skyDir(s, 0, 0) })), []);
  useFrame(({ camera, clock }) => { g.current?.position.copy(camera.position); if (hiLines.current) hiLines.current.opacity = 0.55 + Math.sin(clock.elapsedTime * 4) * 0.35; });
  return (
    <group ref={g}>
      {stars.map((s, i) => <sprite key={i} position={s.p} scale={[s.size, s.size, 1]}><spriteMaterial map={tex} color={s.color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></sprite>)}
      {glows.map(({ s, p }) => <sprite key={s.id} position={p} scale={[s.fuzzy!.w * 30 * s.scale, s.fuzzy!.h * 30 * s.scale, 1]}><spriteMaterial map={tex} color={s.fuzzy!.color} transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>)}
      {SKY.filter((s) => s.lines.length && (s.id === hi || known.includes(s.id))).map((s) => (
        <lineSegments key={s.id} geometry={lines[s.id]}>
          {s.id === hi ? <lineBasicMaterial ref={hiLines} color="#ffd23f" transparent toneMapped={false} /> : <lineBasicMaterial color="#9fb7ff" transparent opacity={0.45} toneMapped={false} />}
        </lineSegments>
      ))}
      {SKY.filter((s) => s.id === hi || known.includes(s.id)).map((s) => (
        <Billboard key={s.id} position={skyDir(s, 0, -Math.max(...s.stars.map((x) => -x.y), 2) - 4)}>
          <Label fontSize={s.id === hi ? 46 : 32} color={s.id === hi ? '#ffd23f' : '#cfd9ff'} outlineWidth={4} outlineColor="#1d0b4f">{`${s.emoji} ${s.name}`}</Label>
        </Billboard>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------- the whole flight
const tmp = { f: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), m: new THREE.Matrix4(), o: new THREE.Object3D(), c: new THREE.Vector3(), l: new THREE.Vector3() };
const Flight: React.FC<Props> = ({ start, dest, auto, input, ev, nav, spec, mods, pet, petWear, blaster, noFuel, warp, paused, aim = null, skyHi = null, skyKnown = [], film = null }) => {
  const wing = useRef<(THREE.Group | null)[]>([]);
  const flyby = useMemo(() => new THREE.Vector3(), []); const flybyAt = useRef(-99);
  const { camera } = useThree();
  const ship = useRef<THREE.Group>(null);
  const guide = useRef<THREE.Group>(null);
  const dots = useRef<THREE.InstancedMesh>(null);
  const power = useRef(0.3);
  const st = useMemo(() => { const [x, z, h] = startPoint(start); return { x, z, h, v: 0, near: null as string | null, sat: null as string | null, gas: null as string | null, zone: null as string | null, sunAt: 0, fireAt: 0, flash: 0, comet: false }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const field = useMemo(makeField, []);
  const junkMesh = useRef<THREE.InstancedMesh>(null), rockMesh = useRef<THREE.InstancedMesh>(null), boltMesh = useRef<THREE.InstancedMesh>(null);
  const deadAt = useMemo(() => ({ junk: new Float64Array(N_JUNK), rocks: new Float64Array(N_ROCKS) }), []);
  const bolts = useMemo(() => Array.from({ length: 24 }, () => ({ on: false, x: 0, z: 0, dx: 0, dz: 0, t: 0 })), []);
  const boom = useRef<THREE.Mesh>(null); const boomT = useRef(9);
  const solid = useMemo(() => BODIES.map((b) => ({ id: b.id, x: BPOS[b.id][0], z: BPOS[b.id][1], r: b.size, near: b.size * 1.6 + 6, land: !!b.land })), []);

  // share the field with the minimap
  useEffect(() => { resetDrag(); }, []);
  useEffect(() => {
    nav.current = { x: st.x, z: st.z, h: st.h, speed: 0, junk: field.junk, junkOn: new Uint8Array(N_JUNK).fill(1), rocks: field.rocks, rocksOn: new Uint8Array(N_ROCKS).fill(1), comet: [0, 0] };
  }, [field, nav, st]);

  // put the junk and asteroids in place
  const junkColors = useMemo(() => ['#c9c4d9', '#ffb23f', '#46c2ff', '#ff5f5f', '#ffffff'].map((c) => new THREE.Color(c)), []);
  useEffect(() => {
    const j = junkMesh.current, r = rockMesh.current; if (!j || !r) return;
    for (let i = 0; i < N_JUNK; i++) { tmp.o.position.set(field.junk[i * 2], 0, field.junk[i * 2 + 1]); tmp.o.rotation.set(i, i * 2, i * 3); tmp.o.scale.setScalar(0.35 + (i % 3) * 0.12); tmp.o.updateMatrix(); j.setMatrixAt(i, tmp.o.matrix); j.setColorAt(i, junkColors[i % 5]); }
    const rc = ['#9a8a78', '#b5a48e', '#7d6f63', '#a88f74', '#c2b5a5'].map((c) => new THREE.Color(c));
    for (let i = 0; i < N_ROCKS; i++) { tmp.o.position.set(field.rocks[i * 2], (i % 7) * 0.3 - 1, field.rocks[i * 2 + 1]); tmp.o.rotation.set(i * 1.3, i * 0.7, i); tmp.o.scale.setScalar(field.rockSize[i]); tmp.o.updateMatrix(); r.setMatrixAt(i, tmp.o.matrix); r.setColorAt(i, rc[i % 5]); }
    j.instanceMatrix.needsUpdate = true; if (j.instanceColor) j.instanceColor.needsUpdate = true; r.instanceMatrix.needsUpdate = true; if (r.instanceColor) r.instanceColor.needsUpdate = true;
  }, [field, junkColors]);
  const hide = (m: THREE.InstancedMesh | null, i: number) => { if (!m) return; tmp.o.position.set(0, -9999, 0); tmp.o.scale.setScalar(0.0001); tmp.o.updateMatrix(); m.setMatrixAt(i, tmp.o.matrix); m.instanceMatrix.needsUpdate = true; };
  const showJunk = (i: number) => { const j = junkMesh.current; if (!j) return; tmp.o.position.set(field.junk[i * 2], 0, field.junk[i * 2 + 1]); tmp.o.rotation.set(i, i * 2, i * 3); tmp.o.scale.setScalar(0.35 + (i % 3) * 0.12); tmp.o.updateMatrix(); j.setMatrixAt(i, tmp.o.matrix); j.instanceMatrix.needsUpdate = true; };
  const showRock = (i: number) => { const r = rockMesh.current; if (!r) return; tmp.o.position.set(field.rocks[i * 2], (i % 7) * 0.3 - 1, field.rocks[i * 2 + 1]); tmp.o.rotation.set(i * 1.3, i * 0.7, i); tmp.o.scale.setScalar(field.rockSize[i]); tmp.o.updateMatrix(); r.setMatrixAt(i, tmp.o.matrix); r.instanceMatrix.needsUpdate = true; };
  const killRock = (i: number, now: number) => { nav.current.rocksOn[i] = 0; deadAt.rocks[i] = now; hide(rockMesh.current, i); };
  const explode = (x: number, z: number) => { boomT.current = 0; boom.current?.position.set(x, 0, z); };

  // teleport
  useEffect(() => {
    if (!warp) return;
    const [x, z, h] = startPoint(warp.to); st.x = x; st.z = z; st.h = h; st.v = 0; st.flash = 1;
  }, [warp, st]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), now = state.clock.elapsedTime, k = input.current.keys;
    // ---- steering
    let thrust = input.current.y, turn = -input.current.x;
    if (k.arrowup || k.w) thrust = 1; if (k.arrowdown || k.s) thrust = -0.5;
    if (k.arrowleft || k.a) turn = 1; if (k.arrowright || k.d) turn = -1;
    const manual = Math.abs(thrust) > 0.05 || Math.abs(turn) > 0.05;
    const target = dest ? BPOS[dest] || SPOS[dest] : null;
    const tb = dest ? bodyById(dest) : null;
    if (auto && target && !manual) {
      const dx = target[0] - st.x, dz = target[1] - st.z, d = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz); let diff = want - st.h; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      turn = Math.max(-1, Math.min(1, diff * 2.5));
      const stop = tb ? arriveDist(tb) + 1 : 4;
      thrust = d > stop ? (Math.abs(diff) > 1.2 ? 0.3 : 1) : 0;
    } else if (auto && aim !== null && !manual) {
      let diff = (aim * Math.PI) / 180 - st.h; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      turn = Math.max(-1, Math.min(1, diff * 2.5)); thrust = 0.25;
    }
    if (paused) { thrust = 0; turn = 0; }
    const boosting = (k.shift || input.current.boost) && thrust > 0 && !noFuel;
    const ups = getSpace().ups || {}, fast = 1 + 0.1 * Math.min(3, ups.thrust || 0), grab = 1.8 * [1, 1.6, 2.2, 2.8][Math.min(3, ups.magnet || 0)];
    const top = noFuel ? 9 : (boosting ? 46 : 24) * fast;
    st.v += (thrust * top - st.v) * Math.min(1, dt * (thrust ? 1.4 : 2.2));
    st.h += turn * 2.1 * dt;
    if (thrust > 0) ev.onFuel(dt * (boosting ? 0.55 : 0.14));
    tmp.f.set(Math.sin(st.h), 0, Math.cos(st.h));
    st.x += tmp.f.x * st.v * dt; st.z += tmp.f.z * st.v * dt;
    // ---- bump into planets (and stay away from the Sun)
    let near: string | null = null, nearD = 1e9;
    for (const s of solid) {
      const dx = st.x - s.x, dz = st.z - s.z, d = Math.hypot(dx, dz);
      if (s.id === 'sun') {
        if (d < s.r + 22) { const push = (s.r + 22 - d) * dt * 3; st.x += (dx / d) * push * 4; st.z += (dz / d) * push * 4; if (now - st.sunAt > 1) { st.sunAt = now; ev.onHit('sun'); } }
        continue;
      }
      if (d < s.r + 0.9) { st.x = s.x + (dx / d) * (s.r + 0.9); st.z = s.z + (dz / d) * (s.r + 0.9); st.v *= 0.3; }
      if (d < s.near && d - s.r < nearD) { nearD = d - s.r; near = s.id; }
    }
    if (Math.hypot(st.x, st.z) > 640) { const d = Math.hypot(st.x, st.z); st.x *= 640 / d; st.z *= 640 / d; } // the edge of the map
    if (near !== st.near) { st.near = near; ev.onNear(near); }
    let sat: string | null = null;
    for (const s of SATS) { const p = SPOS[s.id]; if (Math.hypot(st.x - p[0], st.z - p[1]) < 4) sat = s.id; }
    if (sat !== st.sat) { st.sat = sat; ev.onSat(sat); }
    let gas: string | null = null;
    for (const g of STATIONS) if (Math.hypot(st.x - g.x, st.z - g.z) < 7) gas = g.id;
    if (gas !== st.gas) { st.gas = gas; ev.onStation?.(gas); }
    // ---- zones
    const rs = Math.hypot(st.x, st.z), [ex, ez] = BPOS.earth;
    const zone = Math.hypot(st.x - ex, st.z - ez) < 14 ? 'junk' : rs > ZONES[1].inner && rs < ZONES[1].outer ? 'belt' : rs > ZONES[2].inner ? 'kuiper' : null;
    if (zone !== st.zone) { st.zone = zone; ev.onZone(zone); }
    // ---- Halley's Comet
    const n = nav.current;
    const hc = halleyAt(halleyNow()); n.comet[0] = hc[0]; n.comet[1] = hc[2];
    const nearComet = Math.hypot(hc[0] - st.x, hc[2] - st.z) < 14;
    if (nearComet && !st.comet) ev.onComet(); st.comet = nearComet;
    // ---- scoop junk, bump asteroids
    for (let i = 0; i < N_JUNK; i++) {
      if (!n.junkOn[i]) { if (now - deadAt.junk[i] > 50) { n.junkOn[i] = 1; showJunk(i); } continue; }
      if (Math.abs(field.junk[i * 2] - st.x) < grab && Math.abs(field.junk[i * 2 + 1] - st.z) < grab) {
        if (ev.onJunk(i)) { n.junkOn[i] = 0; deadAt.junk[i] = now; hide(junkMesh.current, i); }
      }
    }
    if (rs > 185 && rs < 240) for (let i = 0; i < N_ROCKS; i++) {
      if (!n.rocksOn[i]) continue;
      const dx = field.rocks[i * 2] - st.x, dz = field.rocks[i * 2 + 1] - st.z, r = field.rockSize[i] + 0.8;
      if (dx * dx + dz * dz < r * r) { killRock(i, now); explode(field.rocks[i * 2], field.rocks[i * 2 + 1]); st.v *= 0.4; ev.onHit('rock'); }
    }
    for (let i = 0; i < N_ROCKS; i++) if (!n.rocksOn[i] && now - deadAt.rocks[i] > 45) { n.rocksOn[i] = 1; showRock(i); }
    // ---- blasters
    if ((input.current.fire || k[' '] || film?.fire) && now - st.fireAt > blaster.rate && !paused) {
      st.fireAt = now;
      const sides = blaster.power > 1 ? [-0.5, 0.5] : [0];
      for (const off of sides) {
        const b = bolts.find((q) => !q.on); if (!b) break;
        tmp.s.set(tmp.f.z, 0, -tmp.f.x);
        b.on = true; b.t = 0; b.x = st.x + tmp.f.x * 1.6 + tmp.s.x * off; b.z = st.z + tmp.f.z * 1.6 + tmp.s.z * off; b.dx = tmp.f.x * (70 + st.v); b.dz = tmp.f.z * (70 + st.v);
      }
    }
    const bm = boltMesh.current;
    bolts.forEach((b, i) => {
      if (b.on) {
        b.t += dt; b.x += b.dx * dt; b.z += b.dz * dt; if (b.t > 1.1) b.on = false;
        const br = Math.hypot(b.x, b.z);
        if (b.on && br > 185 && br < 240) for (let j = 0; j < N_ROCKS; j++) {
          if (!n.rocksOn[j]) continue;
          const dx = field.rocks[j * 2] - b.x, dz = field.rocks[j * 2 + 1] - b.z, r = field.rockSize[j] + 0.6;
          if (dx * dx + dz * dz < r * r) { killRock(j, now); explode(b.x, b.z); b.on = false; ev.onRock(); break; }
        }
      }
      if (bm) { tmp.o.position.set(b.x, 0, b.z); tmp.o.quaternion.setFromUnitVectors(tmp.up, tmp.c.set(b.dx, 0, b.dz).normalize()); tmp.o.scale.setScalar(b.on ? 1 : 0.0001); tmp.o.updateMatrix(); bm.setMatrixAt(i, tmp.o.matrix); }
    });
    if (bm) bm.instanceMatrix.needsUpdate = true;
    if (boom.current) { boomT.current += dt; const t = boomT.current; boom.current.visible = t < 0.4; boom.current.scale.setScalar(0.5 + t * 8); (boom.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 - t * 2); }
    // ---- move the rocket and the camera
    const g = ship.current;
    if (g) {
      g.position.set(st.x, Math.sin(now * 2) * 0.15, st.z);
      tmp.s.crossVectors(tmp.f, tmp.up).normalize();
      tmp.m.makeBasis(tmp.s, tmp.f, tmp.up); g.quaternion.setFromRotationMatrix(tmp.m);
      g.rotateY(-turn * 0.35 * Math.min(1, st.v / 10)); // lean into turns
    }
    power.current += ((thrust > 0 ? (boosting ? 1.7 : 1) : 0.25) - power.current) * Math.min(1, dt * 5);
    // pretend kids flying in formation (film mode)
    if (film?.wing) {
      tmp.s.set(tmp.f.z, 0, -tmp.f.x);
      wing.current.forEach((w, i) => {
        if (!w) return; const [sx, bz] = WING[i % WING.length];
        w.position.set(st.x + tmp.s.x * sx + tmp.f.x * bz + Math.sin(now * 0.9 + i) * 0.6, Math.sin(now * 1.7 + i * 2) * 0.5, st.z + tmp.s.z * sx + tmp.f.z * bz + Math.cos(now * 0.7 + i) * 0.6);
        if (g) w.quaternion.copy(g.quaternion);
      });
    }
    const back = 10 + st.v * 0.12, high = 4.8 + st.v * 0.08;
    const cam = film?.cam || 'chase'; const W = film?.wing ? 1.3 : 1; // pull back to fit the formation
    // drag the screen to swing the camera around the rocket (or higher/lower); steering slowly brings it back behind
    if (manual && !drag.drag) drag.yaw *= Math.exp(-dt * 1.2);
    if (cam === 'chase') {
      const cy = Math.cos(drag.yaw), sy = Math.sin(drag.yaw), fx = tmp.f.x * cy + tmp.f.z * sy, fz = -tmp.f.x * sy + tmp.f.z * cy;
      const d = Math.hypot(back, high), ca = Math.max(0.05, Math.min(1.3, Math.atan2(high, back) + drag.pitch)), b2 = Math.cos(ca) * d, h2 = Math.sin(ca) * d;
      tmp.c.set(st.x - fx * b2 * W, h2 * W, st.z - fz * b2 * W); tmp.l.set(st.x + fx * 8, 0, st.z + fz * 8);
    }
    else if (cam === 'side') { tmp.c.set(st.x + tmp.f.z * 15 * W - tmp.f.x * 3, 2.5 * W, st.z - tmp.f.x * 15 * W - tmp.f.z * 3); tmp.l.set(st.x + tmp.f.x * 3, 0, st.z + tmp.f.z * 3); }
    else if (cam === 'orbit') { const a = now * 0.22; tmp.c.set(st.x + Math.cos(a) * 17 * W, (5 + Math.sin(now * 0.3) * 2) * W, st.z + Math.sin(a) * 17 * W); tmp.l.set(st.x, 0, st.z); }
    else if (cam === 'front') { tmp.c.set(st.x + tmp.f.x * 16 * W + tmp.f.z * 3, 2.2 * W, st.z + tmp.f.z * 16 * W - tmp.f.x * 3); tmp.l.set(st.x - tmp.f.x * 4, 0.5, st.z - tmp.f.z * 4); }
    else if (cam === 'top') { tmp.c.set(st.x - tmp.f.x * 12, 24, st.z - tmp.f.z * 12); tmp.l.set(st.x + tmp.f.x * 4, 0, st.z + tmp.f.z * 4); }
    else if (cam === 'low') { tmp.c.set(st.x - tmp.f.x * 7 + tmp.f.z * 2, -2.4, st.z - tmp.f.z * 7 - tmp.f.x * 2); tmp.l.set(st.x + tmp.f.x * 12, 2.5, st.z + tmp.f.z * 12); }
    else if (cam === 'flyby') {
      if (now - flybyAt.current > 6) { flybyAt.current = now; flyby.set(st.x + tmp.f.x * (34 + st.v * 1.2) + tmp.f.z * 7, 1.8, st.z + tmp.f.z * (34 + st.v * 1.2) - tmp.f.x * 7); }
      tmp.c.copy(flyby); tmp.l.set(st.x, 0, st.z);
    } else { // planet: a slow orbit around where you're going, with the rocket passing through
      const tp = dest ? BPOS[dest] || SPOS[dest] : null; const tb2 = dest ? bodyById(dest) : null; const R2 = (tb2?.size || 4) * 3.2 + 12, a = now * 0.12;
      if (tp) { tmp.c.set(tp[0] + Math.cos(a) * R2, R2 * 0.35, tp[1] + Math.sin(a) * R2); tmp.l.set((tp[0] * 2 + st.x) / 3, 0, (tp[1] * 2 + st.z) / 3); } else { tmp.c.set(st.x - tmp.f.x * back, high, st.z - tmp.f.z * back); tmp.l.set(st.x, 0, st.z); }
    }
    camera.position.lerp(tmp.c, st.flash > 0 || cam === 'flyby' ? 1 : 1 - Math.exp(-dt * 4));
    camera.lookAt(tmp.l);
    if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 2);
    // ---- the guide: chevrons around the rocket and a dotted path toward where you're going
    const gd = guide.current, dm = dots.current;
    if (gd && dm) {
      const ok = !!target && !(film && film.cam !== 'chase'); gd.visible = ok; dm.visible = ok; // cinematic shots hide the guide
      if (target) {
        const dx = target[0] - st.x, dz = target[1] - st.z, d = Math.hypot(dx, dz);
        gd.position.set(st.x, 0.2, st.z); gd.rotation.y = Math.atan2(dx, dz);
        const steps = 30, len = Math.min(d - 2, 70);
        for (let i = 0; i < steps; i++) {
          const t = ((i + (now * 2) % 1) / steps) * len;
          tmp.o.position.set(st.x + (dx / d) * t, -0.3, st.z + (dz / d) * t); tmp.o.rotation.set(0, 0, 0); tmp.o.scale.setScalar(t > 3 && t < d - 2 ? 1 : 0.0001); tmp.o.updateMatrix(); dm.setMatrixAt(i, tmp.o.matrix);
        }
        dm.instanceMatrix.needsUpdate = true;
        gd.visible = ok && d > 6;
      }
    }
    n.x = st.x; n.z = st.z; n.h = st.h; n.speed = st.v;
  });

  const m = useMemo(() => ({
    rock: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, flatShading: true, emissive: '#3a2c22' }),
    junk: new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5 }),
    bolt: new THREE.MeshBasicMaterial({ color: '#7fffd4', toneMapped: false }),
    arrow: new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false, transparent: true, opacity: 0.9 }),
    dot: new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false, transparent: true, opacity: 0.7 }),
  }), []);
  const rockGeo = useMemo(() => { // a lumpy space potato instead of a perfect shape
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, v = new THREE.Vector3(), r = seeded(9);
    const bump = new Map<string, number>();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const key = v.toArray().map((n) => n.toFixed(3)).join(); if (!bump.has(key)) bump.set(key, 0.72 + r() * 0.5); v.multiplyScalar(bump.get(key)!); p.setXYZ(i, v.x, v.y * 0.8, v.z); }
    g.computeVertexNormals(); return g;
  }, []);
  const kuiper = useMemo(() => { const r = seeded(77), g = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ color: '#cfe9ff', roughness: 0.6, flatShading: true }), 220); for (let i = 0; i < 220; i++) { const a = r() * Math.PI * 2, d = 515 + r() * 60; tmp.o.position.set(Math.cos(a) * d, r() * 3 - 1.5, Math.sin(a) * d); tmp.o.scale.setScalar(0.6 + r() * 1.4); tmp.o.rotation.set(i, i, i); tmp.o.updateMatrix(); g.setMatrixAt(i, tmp.o.matrix); } g.frustumCulled = false; return g; }, []);

  return (
    <>
      <color attach="background" args={['#04020d']} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#bfd4ff', '#2a1166', 0.4]} />
      <Sky />
      <Orbits />
      {BODIES.map((b) => <Planet key={b.id} b={b} />)}
      {SATS.map((s) => <SatModel key={s.id} s={s} />)}
      {STATIONS.map((g) => <GasStation key={g.id} g={g} />)}
      <instancedMesh ref={junkMesh} args={[new THREE.BoxGeometry(1, 0.5, 0.7), m.junk, N_JUNK]} frustumCulled={false} />
      <instancedMesh ref={rockMesh} args={[rockGeo, m.rock, N_ROCKS]} frustumCulled={false} />
      <primitive object={kuiper} />
      <Halley />
      <instancedMesh ref={boltMesh} args={[new THREE.CapsuleGeometry(0.12, 1.2, 4, 8), m.bolt, 24]} frustumCulled={false} />
      <mesh ref={boom} visible={false}><sphereGeometry args={[0.6, 12, 8]} /><meshBasicMaterial color="#ffb23f" transparent opacity={0.8} toneMapped={false} depthWrite={false} /></mesh>
      <group ref={ship}>
        <group scale={0.75}><RocketModel spec={spec} mods={mods} power={power} /></group>
        <pointLight position={[0, -5, 4]} intensity={2.2} distance={14} decay={0} color="#fff4e8" />
        {pet && <group rotation={[Math.PI / 2, Math.PI, 0]}><FloatingPet kind={pet} outfit={petWear} position={[1.4, 0.4, -0.6]} scale={0.55} /></group>}
      </group>
      <Constellations hi={skyHi} known={skyKnown} />
      {film?.wing ? Array.from({ length: Math.min(film.wing, WING.length) }).map((_, i) => (
        <group key={i} ref={(el) => { wing.current[i] = el; }}>
          <group scale={0.75}><RocketModel spec={ROCKETS[(i * 3 + 1) % ROCKETS.length]} power={power} /></group>
          <Tag y={3.2} size={0.5} color="#ffe680">{FAKE_KIDS[i % FAKE_KIDS.length]}</Tag>
        </group>
      )) : null}
      <group ref={guide}>{[0, 1, 2].map((i) => <mesh key={i} material={m.arrow} position={[0, 0, 3.2 + i * 0.9]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.45 - i * 0.08, 0.7, 3]} /></mesh>)}</group>
      <instancedMesh ref={dots} args={[new THREE.SphereGeometry(0.16, 6, 4), m.dot, 30]} frustumCulled={false} />
      <Fx bloom={{ intensity: 0.9, luminanceThreshold: 0.75, luminanceSmoothing: 0.2 }} vignette={{ offset: 0.3, darkness: 0.6 }} />
    </>
  );
};

export default function SpaceScene(props: Props) {
  return (
    <FastCanvas loading="Opening the Milky Way…" dpr={[1, 1.6]} camera={{ fov: 60, near: 0.3, far: 2400, position: [0, 30, 60] }} gl={{ antialias: true }}>
      <Flight {...props} />
    </FastCanvas>
  );
}
