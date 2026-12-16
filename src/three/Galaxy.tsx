// Violet's Galaxy: a map of planets you fly between in your own rocket, plus the Rocket Hangar turntable.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { FastCanvas, Fx } from './FastCanvas';
import {useFrame, useThree} from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, Stars, Float, Html, AdaptiveDpr, RoundedBox } from '@react-three/drei';
import { candy, glow, Flask } from './Toys';
import { RocketModel } from './RocketModel';
import { PLANETS, type Planet, type RocketSpec } from '../data/galaxy';
import type { Mods } from '../data/rocketParts';

const RAINBOW = ['#ff5f5f', '#ffb23f', '#ffd23f', '#3ee0b5', '#46c2ff', '#b07cff'];

// on tall phone screens the map turns sideways so every planet fits
export function layout(p: Planet, portrait: boolean): THREE.Vector3 {
  const [x, y, z] = p.pos;
  return portrait ? new THREE.Vector3(y * 1.0, -x * 1.05, z) : new THREE.Vector3(x, y, z);
}

// ---------- the planets ----------
const PlanetBody: React.FC<{ p: Planet; locked: boolean }> = ({ p, locked }) => {
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (spin.current) spin.current.rotation.y += dt * 0.25; });
  const base = useMemo(() => candy(locked ? '#6d6489' : p.color, { roughness: 0.6, clearcoat: 0.6 }), [p.color, locked]);
  const s = p.size;
  return (
    <group>
      <group ref={spin}>
        <mesh material={base}><sphereGeometry args={[s, 48, 32]} /></mesh>
        {p.id === 'island' && <IslandDressing s={s} />}
        {p.id === 'potion' && <PotionDressing s={s} />}
        {p.id === 'crayon' && <CrayonDressing s={s} />}
        {p.id === 'comet' && <CometDressing s={s} />}
        {p.id === 'cloud' && <CloudDressing s={s} />}
        {p.id === 'mystery' && <MysteryDressing s={s} />}
        {p.id === 'rust' && <RustDressing s={s} />}
      </group>
      {/* atmosphere glow */}
      <mesh scale={1.12}><sphereGeometry args={[s, 32, 24]} /><meshBasicMaterial color={p.color} transparent opacity={locked ? 0.06 : 0.22} side={THREE.BackSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></mesh>
    </group>
  );
};

const onSphere = (s: number, lat: number, lon: number, alt = 0) => {
  const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180;
  const n = new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b));
  return { pos: n.clone().multiplyScalar(s + alt), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n) };
};
const Stick: React.FC<{ s: number; lat: number; lon: number; alt?: number; children: React.ReactNode }> = ({ s, lat, lon, alt = 0, children }) => {
  const t = useMemo(() => onSphere(s, lat, lon, alt), [s, lat, lon, alt]);
  return <group position={t.pos} quaternion={t.quat}>{children}</group>;
};

const IslandDressing: React.FC<{ s: number }> = ({ s }) => {
  const m = useMemo(() => ({ trees: ['#3ee0b5', '#ff9ad0', '#ffd23f', '#7bdc5a'].map((c) => candy(c)), trunk: candy('#c8875a'), dome: candy('#ffffff'), pink: candy('#ff5fa2'), sand: candy('#f2c47a'), sea: candy('#31c8ff', { roughness: 0.1 }) }), []);
  const trees = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ lat: Math.sin(i * 7.3) * 55, lon: i * 41, c: i % 4 })), []);
  return (
    <group>
      {trees.map((t, i) => (
        <Stick key={i} s={s} lat={t.lat} lon={t.lon}>
          <mesh material={m.trunk} position={[0, 0.06, 0]}><cylinderGeometry args={[0.02, 0.03, 0.14, 6]} /></mesh>
          <mesh material={m.trees[t.c]} position={[0, 0.17, 0]}><sphereGeometry args={[0.09, 12, 10]} /></mesh>
        </Stick>
      ))}
      <Stick s={s} lat={90} lon={0}>
        <mesh material={m.dome} scale={[1, 0.8, 1]}><sphereGeometry args={[0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <mesh material={m.pink} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.32, 0.03, 8, 32]} /></mesh>
      </Stick>
      {[[-20, 200], [10, 300]].map(([la, lo], i) => <Stick key={i} s={s - 0.035} lat={la} lon={lo}><mesh material={m.sea} scale={[1, 0.05, 1]}><sphereGeometry args={[0.3, 20, 10]} /></mesh></Stick>)}
    </group>
  );
};

const PotionDressing: React.FC<{ s: number }> = ({ s }) => {
  const crater = useMemo(() => candy('#8c5ee0', { roughness: 0.8 }), []);
  return (
    <group>
      {[[20, 40, 0.22], [-30, 120, 0.3], [5, 220, 0.18], [-50, 300, 0.25], [40, 180, 0.2]].map(([la, lo, r], i) => <Stick key={i} s={s - 0.04} lat={la} lon={lo}><mesh material={crater} scale={[1, 0.25, 1]}><sphereGeometry args={[r, 16, 10]} /></mesh></Stick>)}
      <Stick s={s} lat={90} lon={0}><group position={[0, 0.42, 0]} scale={0.95}><Flask liquid="#3ee0b5" /></group></Stick>
      <Sparkles count={18} scale={[s * 3, s * 3, s * 3]} size={4} color="#3ee0b5" speed={0.6} />
    </group>
  );
};

const CrayonDressing: React.FC<{ s: number }> = ({ s }) => {
  const m = useMemo(() => RAINBOW.map((c) => candy(c)), []);
  return (
    <group rotation={[0.3, 0, 0.2]}>
      {RAINBOW.map((_, i) => <mesh key={i} material={m[i]} position={[0, -s * 0.75 + i * s * 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[Math.sqrt(Math.max(0.01, s * s - (-s * 0.75 + i * s * 0.3) ** 2)) * 1.01, 0.05, 8, 40]} /></mesh>)}
      {/* a giant crayon stuck in the planet */}
      <Stick s={s} lat={50} lon={20}>
        <mesh material={m[0]} position={[0, 0.35, 0]}><cylinderGeometry args={[0.12, 0.12, 0.6, 16]} /></mesh>
        <mesh material={m[2]} position={[0, 0.78, 0]}><coneGeometry args={[0.12, 0.26, 16]} /></mesh>
      </Stick>
    </group>
  );
};

const CometDressing: React.FC<{ s: number }> = ({ s }) => {
  const ice = useMemo(() => candy('#ffffff', { roughness: 0.2 }), []);
  const rock = useMemo(() => candy('#8a7aa8', { roughness: 0.9, flatShading: true }), []);
  const ring = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (ring.current) ring.current.rotation.y -= dt * 0.8; });
  return (
    <group>
      <mesh material={ice} position={[0, s * 0.82, 0]} scale={[1, 0.35, 1]}><sphereGeometry args={[s * 0.6, 24, 12]} /></mesh>
      <mesh material={ice} position={[0, -s * 0.82, 0]} scale={[1, 0.35, 1]}><sphereGeometry args={[s * 0.6, 24, 12]} /></mesh>
      <group ref={ring} rotation={[0.4, 0, 0.2]}>
        {Array.from({ length: 9 }).map((_, i) => { const a = (i / 9) * Math.PI * 2; return <mesh key={i} material={rock} position={[Math.sin(a) * s * 1.7, Math.sin(a * 3) * 0.1, Math.cos(a) * s * 1.7]} rotation={[a, a * 2, 0]}><dodecahedronGeometry args={[0.1 + (i % 3) * 0.05, 0]} /></mesh>; })}
      </group>
    </group>
  );
};

const CloudDressing: React.FC<{ s: number }> = ({ s }) => {
  const white = useMemo(() => candy('#ffffff', { roughness: 0.9, clearcoat: 0 }), []);
  const puffs = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ lat: Math.sin(i * 3.1) * 60, lon: i * 23, r: 0.25 + (i % 4) * 0.07 })), []);
  return <group>{puffs.map((c, i) => <Stick key={i} s={s - 0.08} lat={c.lat} lon={c.lon}><mesh material={white} scale={[1.4, 0.8, 1]}><sphereGeometry args={[c.r, 14, 10]} /></mesh></Stick>)}</group>;
};

const RustDressing: React.FC<{ s: number }> = ({ s }) => {
  const m = useMemo(() => ({ crater: candy('#b5482a', { roughness: 0.9 }), rock: candy('#8a3a22', { roughness: 0.9, flatShading: true }), rover: candy('#f4f1ea'), wheel: candy('#3a2a4a'), dish: candy('#ffd23f') }), []);
  return (
    <group>
      {[[25, 30, 0.24], [-35, 110, 0.3], [0, 200, 0.2], [-55, 280, 0.22], [45, 240, 0.18]].map(([la, lo, r], i) => <Stick key={i} s={s - 0.04} lat={la} lon={lo}><mesh material={m.crater} scale={[1, 0.22, 1]}><sphereGeometry args={[r, 16, 10]} /></mesh></Stick>)}
      {Array.from({ length: 10 }).map((_, i) => <Stick key={'r' + i} s={s} lat={Math.sin(i * 5.1) * 60} lon={i * 36 + 10}><mesh material={m.rock} position={[0, 0.03, 0]}><dodecahedronGeometry args={[0.05 + (i % 3) * 0.02, 0]} /></mesh></Stick>)}
      {/* the little rover waiting for samples */}
      <Stick s={s} lat={70} lon={0}>
        <mesh material={m.rover} position={[0, 0.1, 0]}><boxGeometry args={[0.22, 0.08, 0.15]} /></mesh>
        {[-1, 1].flatMap((a) => [-1, 1].map((b) => <mesh key={`${a}${b}`} material={m.wheel} position={[a * 0.09, 0.04, b * 0.08]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.03, 10]} /></mesh>))}
        <mesh material={m.dish} position={[0.05, 0.2, 0]} rotation={[0, 0, 0.6]}><coneGeometry args={[0.06, 0.04, 12, 1, true]} /></mesh>
      </Stick>
    </group>
  );
};

const MysteryDressing: React.FC<{ s: number }> = ({ s }) => {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (ring.current) ring.current.rotation.z += dt * 0.6; });
  return (
    <group>
      <mesh ref={ring} rotation={[1.2, 0, 0]}><torusGeometry args={[s * 1.5, 0.03, 8, 64, Math.PI * 1.5]} /><meshStandardMaterial color="#ffd23f" emissive="#ffd23f" emissiveIntensity={1.5} toneMapped={false} /></mesh>
      <Sparkles count={30} scale={[s * 3.4, s * 3.4, s * 3.4]} size={5} color="#ffd23f" speed={0.3} />
    </group>
  );
};

// ---------- the dotted flight path ----------
const PATH_ORDER = ['island', 'crayon', 'potion', 'comet', 'rust', 'cloud', 'mystery'];
const FlightPath: React.FC<{ portrait: boolean }> = ({ portrait }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(PATH_ORDER.map((id) => layout(PLANETS.find((p) => p.id === id)!, portrait).add(new THREE.Vector3(0, 0, -0.6))));
    return curve.getSpacedPoints(90);
  }, [portrait]);
  useEffect(() => {
    const m = new THREE.Matrix4();
    pts.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); ref.current!.setMatrixAt(i, m); });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [pts]);
  return <instancedMesh ref={ref} args={[undefined, undefined, pts.length]} frustumCulled={false}><sphereGeometry args={[0.035, 8, 6]} /><meshBasicMaterial color="#c9b3ff" transparent opacity={0.6} toneMapped={false} /></instancedMesh>;
};

// ---------- a planet you can click ----------
const PlanetNode: React.FC<{ p: Planet; pos: THREE.Vector3; locked: boolean; selected: boolean; onPick: (id: string) => void }> = ({ p, pos, locked, selected, onPick }) => {
  const g = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  useFrame((_, dt) => { if (g.current) { const t = hover || selected ? 1.12 : 1; g.current.scale.lerp(new THREE.Vector3(t, t, t), Math.min(1, dt * 8)); } });
  useEffect(() => { document.body.style.cursor = hover ? 'pointer' : ''; return () => { document.body.style.cursor = ''; }; }, [hover]);
  return (
    <group position={pos}>
      <Float speed={1.4} floatIntensity={0.35} rotationIntensity={0.1}>
        <group ref={g} onPointerOver={(e) => { e.stopPropagation(); setHover(true); }} onPointerOut={() => setHover(false)} onClick={(e) => { e.stopPropagation(); onPick(p.id); }}>
          <PlanetBody p={p} locked={locked} />
          {/* bigger invisible hit area for little fingers */}
          <mesh visible={false}><sphereGeometry args={[p.size * 1.5, 12, 8]} /></mesh>
        </group>
      </Float>
      <Html position={[0, -p.size - 0.45, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`whitespace-nowrap font-display text-[13px] sm:text-sm px-3 py-1 rounded-full shadow-[0_3px_0_rgba(0,0,0,.3)] ${selected ? 'bg-sun text-grape' : locked ? 'bg-black/55 text-white/80' : 'bg-white/90 text-grape'}`}>
          {locked ? '🔒' : p.emoji} {p.soon ? '???' : p.name}{locked && p.stars ? ` · ⭐${p.stars}` : ''}
        </div>
      </Html>
    </group>
  );
};

// ---------- your rocket, parked by a planet or flying between them ----------
const Ship: React.FC<{ spec: RocketSpec; mods?: Mods; from: THREE.Vector3; to: THREE.Vector3; fromSize: number; toSize: number; flying: boolean; onArrive: () => void }> = ({ spec, mods, from, to, fromSize, toSize, flying, onArrive }) => {
  const g = useRef<THREE.Group>(null);
  const power = useRef(0.15);
  const t = useRef(1);
  const arrived = useRef(true);
  const { camera } = useThree();
  const park = (c: THREE.Vector3, s: number) => c.clone().add(new THREE.Vector3(s + 0.55, s * 0.35, 0.6));
  useEffect(() => { if (flying) { t.current = 0; arrived.current = false; } }, [flying, to]);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), quat: new THREE.Quaternion() }), []);
  useFrame(({ clock }, dt) => {
    if (!g.current) return;
    const a = park(from, fromSize), b = park(to, toSize);
    if (!arrived.current) {
      t.current = Math.min(1, t.current + dt / 2.1);
      const e = t.current < 0.5 ? 2 * t.current * t.current : 1 - (-2 * t.current + 2) ** 2 / 2;
      // arc up and toward the camera so the flight is easy to see
      tmp.c.copy(a).lerp(b, 0.5).add(new THREE.Vector3(0, 1.6, 2.2));
      const bez = (u: number, out: THREE.Vector3) => out.copy(a).multiplyScalar((1 - u) ** 2).addScaledVector(tmp.c, 2 * (1 - u) * u).addScaledVector(b, u * u);
      bez(e, tmp.p); bez(Math.min(1, e + 0.02), tmp.q);
      g.current.position.copy(tmp.p);
      const d = tmp.q.sub(tmp.p);
      if (d.lengthSq() > 1e-6) { tmp.quat.setFromUnitVectors(tmp.up, d.normalize()); g.current.quaternion.slerp(tmp.quat, Math.min(1, dt * 10)); }
      power.current = 1;
      if (t.current >= 1) { arrived.current = true; onArrive(); }
    } else {
      g.current.position.lerp(b.clone().add(new THREE.Vector3(0, Math.sin(clock.elapsedTime * 2) * 0.08, 0)), Math.min(1, dt * 3));
      tmp.quat.setFromEuler(new THREE.Euler(0, 0, -0.35));
      g.current.quaternion.slerp(tmp.quat, Math.min(1, dt * 3));
      power.current += (0.15 - power.current) * Math.min(1, dt * 3);
    }
    void camera;
  });
  return <group ref={g} scale={0.42}><RocketModel spec={spec} mods={mods} power={power} /></group>;
};

// ---------- camera that fits the whole galaxy ----------
const Fit: React.FC<{ portrait: boolean }> = ({ portrait }) => {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const w = portrait ? 8.4 : 15.5, h = portrait ? 21 : 10.2;
    const cy = portrait ? 0.1 : -0.9; // leave room at the bottom for Violet's bubble
    const tan = Math.tan((cam.fov * Math.PI) / 360);
    const dist = Math.max(h / 2 / tan, w / 2 / (tan * (size.width / size.height)));
    cam.position.set(portrait ? 0 : 0.6, cy, dist + 1);
    cam.lookAt(portrait ? 0 : 0.6, cy, 0);
    cam.updateProjectionMatrix();
  }, [camera, size, portrait]);
  useFrame(({ clock }) => { camera.position.x += Math.sin(clock.elapsedTime * 0.2) * 0.002; });
  return null;
};

const Nebula: React.FC = () => {
  const tex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }, []);
  if (!tex) return null;
  return (
    <group position={[0, 0, -14]}>
      {[[-9, 4, '#ff5fa2', 16], [8, -3, '#46c2ff', 18], [2, 6, '#b07cff', 14], [-4, -6, '#3ee0b5', 12]].map(([x, y, c, s], i) => (
        <sprite key={i} position={[x as number, y as number, 0]} scale={[s as number, s as number, 1]}><spriteMaterial map={tex} color={c as string} transparent opacity={0.28} depthWrite={false} /></sprite>
      ))}
    </group>
  );
};

export default function GalaxyMap({ rocket, mods, at, target, locked, onPick, onArrive }: { rocket: RocketSpec; mods?: Mods; at: string; target: string | null; locked: (p: Planet) => boolean; onPick: (id: string) => void; onArrive: (id: string) => void }) {
  const [portrait, setPortrait] = useState(false);
  useEffect(() => { const f = () => setPortrait(window.innerWidth / window.innerHeight < 0.9); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  const pos = useMemo(() => Object.fromEntries(PLANETS.map((p) => [p.id, layout(p, portrait)])), [portrait]);
  const from = PLANETS.find((p) => p.id === at)!;
  const to = PLANETS.find((p) => p.id === (target || at))!;
  return (
    <FastCanvas loading="Warming up the rockets…" dpr={[1, 1.75]} camera={{ fov: 42, near: 0.1, far: 200 }} gl={{ antialias: true }} onPointerMissed={() => {}}>
      <AdaptiveDpr pixelated />
      <color attach="background" args={['#160a3a']} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#fff1ff', '#3a2a8a', 1]} />
      <directionalLight position={[6, 8, 10]} intensity={2.4} color="#fff4e0" />
      <pointLight position={[-8, -2, 4]} intensity={40} color="#ff5fa2" distance={20} />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={2} position={[0, 8, 10]} scale={[20, 8, 1]} />
        <Lightformer intensity={1.2} color="#ffc2e6" position={[-10, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 6, 1]} />
      </Environment>
      <Fit portrait={portrait} />
      <Stars radius={60} depth={30} count={2200} factor={4} saturation={0.7} fade speed={0.8} />
      <Nebula />
      <FlightPath portrait={portrait} />
      {PLANETS.map((p) => <PlanetNode key={p.id} p={p} pos={pos[p.id]} locked={locked(p)} selected={p.id === (target || at)} onPick={onPick} />)}
      <Ship spec={rocket} mods={mods} from={pos[from.id]} to={pos[to.id]} fromSize={from.size} toSize={to.size} flying={!!target && target !== at} onArrive={() => onArrive(to.id)} />
      <Fx bloom={{ intensity: 0.8, luminanceThreshold: 0.8, luminanceSmoothing: 0.2 }} vignette={{ offset: 0.3, darkness: 0.5 }} />
    </FastCanvas>
  );
}

// ---------- the Rocket Hangar turntable ----------
export function HangarStage({ spec, launch, mods }: { spec: RocketSpec; launch: React.MutableRefObject<number>; mods?: Mods }) {
  return (
    <FastCanvas seeThrough loading="Rolling out your rocket…" resize={{ offsetSize: true }} dpr={[1, 1.75]} camera={{ position: [0, 0.6, 6.2], fov: 34 }} gl={{ antialias: true, alpha: true }} onCreated={({ camera }) => camera.lookAt(0, 0.35, 0)}>
      <ambientLight intensity={0.6} />
      <hemisphereLight args={['#fff1ff', '#5a3bb0', 1]} />
      <directionalLight position={[3, 6, 5]} intensity={2.2} />
      <pointLight position={[-3, 1, 2]} intensity={20} color="#ff5fa2" />
      <pointLight position={[3, 1, 2]} intensity={20} color="#46c2ff" />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={2} position={[0, 5, 5]} scale={[10, 4, 1]} />
        <Lightformer intensity={1.2} color="#ffc2e6" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} />
        {/* more light all around, so mirror chrome has something bright to reflect */}
        <Lightformer intensity={1.4} color="#9fd8ff" position={[6, 1, 0]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} />
        <Lightformer intensity={0.9} color="#c9b4ff" position={[0, -4, 2]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer form="ring" intensity={1.6} position={[0, 2, -5]} scale={3} />
      </Environment>
      <HangarRocket spec={spec} launch={launch} mods={mods} />
    </FastCanvas>
  );
}
const HangarRocket: React.FC<{ spec: RocketSpec; launch: React.MutableRefObject<number>; mods?: Mods }> = ({ spec, launch, mods }) => {
  const g = useRef<THREE.Group>(null);
  const power = useRef(0.2);
  const pad = useMemo(() => glow('#ff5fa2', 2), []);
  const seen = useRef(launch.current);
  const hop = useRef(0);
  useFrame((_, dt) => {
    if (!g.current) return;
    if (launch.current !== seen.current) { seen.current = launch.current; hop.current = 1; }
    g.current.rotation.y += dt * 0.6;
    hop.current = Math.max(0, hop.current - dt * 0.8);
    const h = Math.sin(hop.current * Math.PI) * 0.5;
    g.current.position.y = 0.5 + h;
    power.current += ((hop.current > 0 ? 1 : 0.25) - power.current) * Math.min(1, dt * 6);
  });
  return (
    <group position={[0, -0.6, 0]}>
      <RoundedBox args={[2.2, 0.22, 2.2]} radius={0.1} position={[0, -0.6, 0]}><meshPhysicalMaterial color="#ffffff" clearcoat={1} roughness={0.2} /></RoundedBox>
      <mesh material={pad} position={[0, -0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.8, 0.9, 48]} /></mesh>
      <group ref={g} position={[0, 0.5, 0]}><group scale={mods?.frame === 2 ? 0.78 : mods?.frame === 1 ? 0.88 : 1} position={[0, mods?.frame ? 0.3 : 0, 0]}><RocketModel spec={spec} mods={mods} power={power} /></group></group>
    </group>
  );
};
