// The planet challenges: Meteor Dodge (Comet Cove) and Raindrop Rescue (Cloud Kingdom).
// The page runs the clock and hearts; these scenes move things and report catches and hits.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Stars, AdaptiveDpr } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { candy, glow } from './Toys';
import { RocketModel } from './RocketModel';
import { Scientist } from './Scientist';
import type { RocketSpec } from '../data/galaxy';
import type { Mods } from '../data/rocketParts';
import type { Look } from '../store/progress';

export type ChallengeInput = { x: number; y: number; keys: Record<string, boolean> };
export type ChallengeEvents = { onCatch: (points: number) => void; onHit: () => void };
type Props = { input: React.MutableRefObject<ChallengeInput>; running: boolean; ev: ChallengeEvents; startAt: React.MutableRefObject<number> };

function starGeo(outer = 0.45, inner = 0.2, depth = 0.14) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? inner : outer, a = (i / 10) * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 }); g.center(); return g;
}
const keyX = (k: Record<string, boolean>) => (k['arrowright'] || k['d'] ? 1 : 0) - (k['arrowleft'] || k['a'] ? 1 : 0);
const keyY = (k: Record<string, boolean>) => (k['arrowup'] || k['w'] ? 1 : 0) - (k['arrowdown'] || k['s'] ? 1 : 0);
const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.6} />
    <hemisphereLight args={['#fff1ff', '#3a2a8a', 1]} />
    <directionalLight position={[4, 8, 6]} intensity={2.2} color="#fff4e0" />
    <Environment resolution={64} frames={1}>
      <Lightformer intensity={2} position={[0, 6, 8]} scale={[16, 6, 1]} />
      <Lightformer intensity={1.2} color="#ffc2e6" position={[-8, 2, 0]} rotation-y={Math.PI / 2} scale={[8, 5, 1]} />
    </Environment>
  </>
);

// ======================= METEOR DODGE =======================
type Thing = { on: boolean; kind: 0 | 1; x: number; y: number; z: number; s: number; spin: number };
const N = 48;

const MeteorField: React.FC<Props & { spec: RocketSpec; mods?: Mods; BOUND: { x: number; y: number } }> = ({ input, running, ev, startAt, spec, mods, BOUND }) => {
  const ship = useRef<THREE.Group>(null);
  const rocks = useRef<THREE.InstancedMesh>(null);
  const stars = useRef<THREE.InstancedMesh>(null);
  const streaks = useRef<THREE.InstancedMesh>(null);
  const power = useRef(1);
  const st = useMemo(() => ({
    pos: new THREE.Vector2(0, -0.4), vel: new THREE.Vector2(), things: Array.from({ length: N }, (): Thing => ({ on: false, kind: 0, x: 0, y: 0, z: 0, s: 1, spin: 0 })),
    spawn: 0, inv: 0, lines: Array.from({ length: 60 }, () => ({ x: (Math.random() - 0.5) * 22, y: (Math.random() - 0.5) * 14, z: -Math.random() * 80 })),
  }), []);
  const geo = useMemo(() => ({ rock: new THREE.DodecahedronGeometry(0.62, 0), star: starGeo() }), []);
  const mat = useMemo(() => ({ rock: candy('#a58bbd', { roughness: 0.8, flatShading: true, emissive: '#ff5f2e', emissiveIntensity: 0.3 }), star: glow('#ffd23f', 2.2), streak: new THREE.MeshBasicMaterial({ color: '#c9e6ff', transparent: true, opacity: 0.5, toneMapped: false }) }), []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const age = running ? (performance.now() - startAt.current) / 1000 : 0;
    const speed = running ? 20 + age * 0.45 : 8;
    // steer: follow the finger / mouse, or the arrow keys
    const k = input.current.keys; const kx = keyX(k), ky = keyY(k);
    let tx = input.current.x * BOUND.x, ty = input.current.y * BOUND.y;
    if (kx || ky) { tx = THREE.MathUtils.clamp(st.pos.x + kx * 6 * dt * 4, -BOUND.x, BOUND.x); ty = THREE.MathUtils.clamp(st.pos.y + ky * 6 * dt * 4, -BOUND.y, BOUND.y); input.current.x = tx / BOUND.x; input.current.y = ty / BOUND.y; }
    const px = st.pos.x, py = st.pos.y;
    st.pos.x += (tx - st.pos.x) * Math.min(1, dt * 7); st.pos.y += (ty - st.pos.y) * Math.min(1, dt * 7);
    st.vel.set((st.pos.x - px) / dt, (st.pos.y - py) / dt);
    st.inv = Math.max(0, st.inv - dt);
    if (ship.current) {
      ship.current.position.set(st.pos.x, st.pos.y, 0);
      ship.current.rotation.set(-Math.PI / 2 + 0.45 + THREE.MathUtils.clamp(st.vel.y * 0.04, -0.4, 0.4), 0, 0);
      ship.current.rotateY(THREE.MathUtils.clamp(-st.vel.x * 0.06, -0.7, 0.7));
      ship.current.visible = st.inv <= 0 || Math.floor(st.inv * 12) % 2 === 0;
    }
    // spawn rocks and stars far ahead
    if (running) {
      st.spawn -= dt;
      if (st.spawn <= 0) {
        st.spawn = Math.max(0.16, 0.42 - age * 0.006);
        const t = st.things.find((x) => !x.on);
        if (t) {
          t.on = true; t.kind = Math.random() < 0.38 ? 1 : 0; t.z = -75; t.s = t.kind ? 1.1 : 0.9 + Math.random() * 1.1; t.spin = Math.random() * 6;
          // every few rocks aim one right at you so you have to move
          const aim = t.kind === 0 && Math.random() < 0.3;
          t.x = aim ? st.pos.x : (Math.random() * 2 - 1) * BOUND.x * 1.1; t.y = aim ? st.pos.y : (Math.random() * 2 - 1) * BOUND.y * 1.1;
        }
      }
    }
    let ri = 0, si = 0;
    for (const t of st.things) {
      if (!t.on) continue;
      const pz = t.z; t.z += speed * dt; t.spin += dt * 2;
      // passing through the ship's plane this frame?
      if (pz < 0 && t.z >= 0 && running) {
        const d = Math.hypot(t.x - st.pos.x, t.y - st.pos.y);
        if (t.kind === 1 && d < 1.0) { t.on = false; ev.onCatch(1); continue; }
        if (t.kind === 0 && d < 0.55 * t.s + 0.42 && st.inv <= 0) { st.inv = 1.4; ev.onHit(); }
      }
      if (t.z > 6) { t.on = false; continue; }
      e.set(t.spin, t.spin * 0.7, 0); q.setFromEuler(e); sc.setScalar(t.s); v.set(t.x, t.y, t.z);
      m4.compose(v, q, sc);
      if (t.kind === 0) rocks.current!.setMatrixAt(ri++, m4); else stars.current!.setMatrixAt(si++, m4);
    }
    rocks.current!.count = ri; stars.current!.count = si;
    rocks.current!.instanceMatrix.needsUpdate = true; stars.current!.instanceMatrix.needsUpdate = true;
    // speed streaks
    st.lines.forEach((l, i) => {
      l.z += speed * 1.6 * dt; if (l.z > 8) { l.z = -80; l.x = (Math.random() - 0.5) * 22; l.y = (Math.random() - 0.5) * 14; }
      v.set(l.x, l.y, l.z); sc.set(1, 1, 0.5 + speed * 0.08); m4.compose(v, q.identity(), sc); streaks.current!.setMatrixAt(i, m4);
    });
    streaks.current!.instanceMatrix.needsUpdate = true;
    power.current = 1;
  });
  return (
    <>
      <group ref={ship}><group scale={0.55}><RocketModel spec={spec} mods={mods} power={power} /></group></group>
      <instancedMesh ref={rocks} args={[geo.rock, mat.rock, N]} frustumCulled={false} />
      <instancedMesh ref={stars} args={[geo.star, mat.star, N]} frustumCulled={false} />
      <instancedMesh ref={streaks} args={[undefined, mat.streak, 60]} frustumCulled={false}><boxGeometry args={[0.03, 0.03, 1.2]} /></instancedMesh>
    </>
  );
};

export function MeteorDodge(props: Props & { spec: RocketSpec; mods?: Mods }) {
  const compact = typeof window !== 'undefined' && window.innerWidth / window.innerHeight < 0.9;
  const bound = compact ? { x: 1.45, y: 2.6 } : { x: 3.4, y: 2.1 };
  return (
    <Canvas dpr={[1, 1.6]} camera={{ position: [0, 2.3, 7.4], fov: 55, near: 0.1, far: 200 }} gl={{ antialias: true }} onCreated={({ camera }) => camera.lookAt(0, -0.2, -8)}>
      <AdaptiveDpr pixelated />
      <color attach="background" args={['#0f0830']} />
      <fog attach="fog" args={['#0f0830', 55, 95]} />
      <Lights />
      <Stars radius={90} depth={40} count={2500} factor={4} saturation={0.6} fade speed={2} />
      {/* Comet Cove, far away */}
      <group position={[14, 7, -70]}>
        <mesh><sphereGeometry args={[9, 48, 32]} /><meshStandardMaterial color="#46c2ff" emissive="#1e5fb8" emissiveIntensity={0.3} /></mesh>
        <mesh position={[0, 7.4, 0]} scale={[1, 0.35, 1]}><sphereGeometry args={[5.4, 32, 16]} /><meshStandardMaterial color="#ffffff" /></mesh>
      </group>
      <MeteorField {...props} BOUND={bound} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.9} luminanceThreshold={0.75} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.3} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  );
}

// ======================= RAINDROP RESCUE =======================
type Drop = { on: boolean; kind: 0 | 1 | 2; x: number; y: number; v: number; warn: number }; // 0 raindrop, 1 rainbow drop, 2 lightning
const ND = 40;
const BUCKET_Y = 2.55;

function dropGeo() {
  const pts = [] as THREE.Vector2[];
  for (let i = 0; i <= 16; i++) { const t = i / 16; const a = t * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * 0.22 * (1 - t * 0.55) * (t < 0.5 ? 1 : 1 - (t - 0.5) * 1.4), -Math.cos(a) * 0.22 + t * 0.32)); }
  pts[pts.length - 1].x = 0;
  return new THREE.LatheGeometry(pts, 20);
}
function boltGeo() {
  const s = new THREE.Shape();
  s.moveTo(0.1, 0.6); s.lineTo(-0.22, 0.02); s.lineTo(0.02, 0.02); s.lineTo(-0.12, -0.6); s.lineTo(0.24, 0.1); s.lineTo(0.0, 0.1); s.lineTo(0.18, 0.6); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); g.center(); return g;
}

const RainField: React.FC<Props & { look: Look; HALF: number }> = ({ input, running, ev, startAt, look, HALF }) => {
  const kid = useRef<THREE.Group>(null);
  const water = useRef<THREE.Mesh>(null);
  const walk = useRef(0);
  const drops = useRef<THREE.InstancedMesh>(null);
  const gold = useRef<THREE.InstancedMesh>(null);
  const bolts = useRef<THREE.InstancedMesh>(null);
  const clouds = useRef<THREE.Group>(null);
  const flash = useRef<THREE.PointLight>(null);
  const st = useMemo(() => ({ x: 0, vx: 0, items: Array.from({ length: ND }, (): Drop => ({ on: false, kind: 0, x: 0, y: 0, v: 0, warn: 0 })), spawn: 0, inv: 0, fill: 0, flash: 0 }), []);
  const geo = useMemo(() => ({ drop: dropGeo(), bolt: boltGeo() }), []);
  const mat = useMemo(() => ({
    drop: new THREE.MeshPhysicalMaterial({ color: '#46c2ff', emissive: '#1e90ff', emissiveIntensity: 0.6, roughness: 0.05, clearcoat: 1 }),
    gold: new THREE.MeshPhysicalMaterial({ color: '#ff9ad0', emissive: '#ff5fa2', emissiveIntensity: 1.2, roughness: 0.05, clearcoat: 1, iridescence: 1 }),
    bolt: glow('#fff27a', 3),
  }), []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const bucket = useMemo(() => ({ out: candy('#ff5fa2'), rim: candy('#ffd23f'), water: new THREE.MeshPhysicalMaterial({ color: '#46c2ff', emissive: '#1e90ff', emissiveIntensity: 0.5, roughness: 0.1 }) }), []);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const age = running ? (performance.now() - startAt.current) / 1000 : 0;
    const k = input.current.keys; const kx = keyX(k);
    let tx = input.current.x * HALF;
    if (kx) { tx = THREE.MathUtils.clamp(st.x + kx * 9 * dt * 3, -HALF, HALF); input.current.x = tx / HALF; }
    const px = st.x; st.x += (tx - st.x) * Math.min(1, dt * 9); st.vx = (st.x - px) / dt;
    st.inv = Math.max(0, st.inv - dt);
    walk.current += ((Math.abs(st.vx) > 0.6 ? 1 : 0) - walk.current) * Math.min(1, dt * 8);
    if (kid.current) {
      kid.current.position.x = st.x;
      kid.current.rotation.y += (THREE.MathUtils.clamp(st.vx * 0.12, -0.9, 0.9) - kid.current.rotation.y) * Math.min(1, dt * 8);
      kid.current.visible = st.inv <= 0 || Math.floor(st.inv * 12) % 2 === 0;
    }
    if (water.current) { const f = 0.15 + (st.fill % 10) / 10 * 0.8; water.current.scale.y += (f - water.current.scale.y) * Math.min(1, dt * 6); water.current.position.y = -0.27 + water.current.scale.y * 0.27; }
    if (clouds.current) clouds.current.children.forEach((c, i) => { c.position.x = Math.sin(clock.elapsedTime * 0.25 + i * 1.7) * HALF * 0.85; });
    // spawn
    if (running) {
      st.spawn -= dt;
      if (st.spawn <= 0) {
        st.spawn = Math.max(0.22, 0.55 - age * 0.008);
        const d = st.items.find((x) => !x.on);
        if (d) {
          const r = Math.random();
          d.on = true; d.kind = r < 0.07 ? 1 : r < 0.27 + Math.min(0.12, age * 0.004) ? 2 : 0;
          d.x = (Math.random() * 2 - 1) * HALF; d.y = 6.5; d.v = (d.kind === 2 ? 5.5 : 3.4) + age * 0.07 + Math.random(); d.warn = d.kind === 2 ? 0.55 : 0;
        }
      }
    }
    let di = 0, gi = 0, bi = 0;
    st.flash = Math.max(0, st.flash - dt * 3);
    for (const d of st.items) {
      if (!d.on) continue;
      if (d.warn > 0) { d.warn -= dt; if (d.warn <= 0) st.flash = 1; } else d.y -= d.v * dt;
      const dx = Math.abs(d.x - st.x);
      if (running && d.kind !== 2 && d.y < BUCKET_Y + 0.35 && d.y > BUCKET_Y - 0.25 && dx < 0.72) { d.on = false; st.fill++; ev.onCatch(d.kind === 1 ? 5 : 1); continue; }
      if (running && d.kind === 2 && d.y < BUCKET_Y + 0.5 && d.y > 0.2 && dx < 0.6 && st.inv <= 0) { d.on = false; st.inv = 1.4; ev.onHit(); continue; }
      if (d.y < -0.5) { d.on = false; continue; }
      v.set(d.x, d.y, 0);
      if (d.kind === 2) { q.setFromAxisAngle(v.clone().set(0, 1, 0), clock.elapsedTime * 3); m4.compose(v, q, one.clone().multiplyScalar(d.warn > 0 ? 0.6 : 1.1)); bolts.current!.setMatrixAt(bi++, m4); }
      else { q.identity(); m4.compose(v, q, one.clone().multiplyScalar(d.kind === 1 ? 1.5 : 1)); (d.kind === 1 ? gold : drops).current!.setMatrixAt(d.kind === 1 ? gi++ : di++, m4); }
    }
    drops.current!.count = di; gold.current!.count = gi; bolts.current!.count = bi;
    drops.current!.instanceMatrix.needsUpdate = true; gold.current!.instanceMatrix.needsUpdate = true; bolts.current!.instanceMatrix.needsUpdate = true;
    if (flash.current) flash.current.intensity = st.flash * 60;
  });
  return (
    <>
      {/* fluffy clouds */}
      <group ref={clouds} position={[0, 6.9, -1]}>
        {[0, 1, 2].map((i) => (
          <group key={i} position={[0, i * 0.25, -i * 0.8]} scale={1 - i * 0.12}>
            {[[0, 0, 0, 1.1], [1.1, -0.15, 0.2, 0.85], [-1.1, -0.1, 0, 0.9], [0.4, 0.5, -0.3, 0.8], [-0.5, 0.4, 0.2, 0.7]].map(([x, y, z, r], j) => <mesh key={j} position={[x, y, z]}><sphereGeometry args={[r, 20, 16]} /><meshStandardMaterial color={i === 0 ? '#ffffff' : '#dfe7ff'} roughness={1} /></mesh>)}
          </group>
        ))}
      </group>
      <pointLight ref={flash} position={[0, 6, 3]} color="#fff6b0" intensity={0} distance={30} />
      {/* the ground */}
      <mesh position={[0, -0.02, -3]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[16, 48]} /><meshStandardMaterial color="#7bdc5a" roughness={0.9} /></mesh>
      {[-6.5, -4, 4.5, 7].map((x, i) => <mesh key={i} position={[x, 0.5, -3 - (i % 2)]}><sphereGeometry args={[1 + (i % 2) * 0.4, 20, 16]} /><meshStandardMaterial color={['#3ee0b5', '#ff9ad0', '#ffd23f', '#5fd0ff'][i]} /></mesh>)}
      {/* you, with a bucket on your head */}
      <group ref={kid}>
        <Scientist look={look} walk={walk} scale={0.82} />
        <group position={[0, BUCKET_Y, 0]}>
          <mesh material={bucket.out}><cylinderGeometry args={[0.6, 0.42, 0.6, 28, 1, true]} /></mesh>
          <mesh material={bucket.out} position={[0, -0.29, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.42, 28]} /></mesh>
          <mesh material={bucket.rim} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.6, 0.05, 10, 36]} /></mesh>
          <mesh ref={water} material={bucket.water} scale={[1, 0.15, 1]}><cylinderGeometry args={[0.56, 0.44, 0.54, 28]} /></mesh>
        </group>
      </group>
      <instancedMesh ref={drops} args={[geo.drop, mat.drop, ND]} frustumCulled={false} />
      <instancedMesh ref={gold} args={[geo.drop, mat.gold, ND]} frustumCulled={false} />
      <instancedMesh ref={bolts} args={[geo.bolt, mat.bolt, ND]} frustumCulled={false} />
    </>
  );
};

export function RaindropRescue(props: Props & { look: Look }) {
  const compact = typeof window !== 'undefined' && window.innerWidth / window.innerHeight < 0.9;
  return (
    <Canvas dpr={[1, 1.6]} camera={{ position: [0, 3.6, compact ? 15 : 11.5], fov: compact ? 56 : 48, near: 0.1, far: 120 }} gl={{ antialias: true }} onCreated={({ camera }) => camera.lookAt(0, 3.4, 0)}>
      <AdaptiveDpr pixelated />
      <color attach="background" args={['#7fb6ff']} />
      <fog attach="fog" args={['#a9ccff', 18, 40]} />
      <Lights />
      <RainField {...props} HALF={compact ? 3.1 : 5.2} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.6} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.35} darkness={0.4} />
      </EffectComposer>
    </Canvas>
  );
}
