// Starland Park on Ceres: build rides on the spots around the park, watch guests wander in, and ride
// every ride from the seat (the camera rides along). Ceres's gravity is tiny, so the rides are extra floaty.
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, OrbitControls, Stars } from '@react-three/drei';
import { FastCanvas } from './FastCanvas';
import { Label } from './Label';
import { SLOTS, rideById, type RideId } from '../data/park';
import { STANDS } from '../data/business';

const RING = 14;
const slotAt = (k: number) => { const a = (k / SLOTS) * Math.PI * 2, x = Math.cos(a) * RING, z = Math.sin(a) * RING; return { x, z, rot: Math.atan2(-x, -z) }; };
const std = (c: string, e: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...e });
const M = { pink: std('#ff5fa2'), blue: std('#46c2ff'), yellow: std('#ffd23f'), green: std('#3ee0b5'), purple: std('#7c4dff', { metalness: 0.3 }), white: std('#f4f3ee'), metal: std('#c9ced6', { metalness: 0.7, roughness: 0.3 }), dark: std('#2b2f3a'), lamp: new THREE.MeshBasicMaterial({ color: '#fff6d6', toneMapped: false }) };
const PLANETS = ['#b1aca6', '#e8c27a', '#2f7fd8', '#c1440e', '#d8b48a', '#e8d29a', '#9fe0e8', '#3f6fe0'];

// ---------------- where the seat is at time t (shared by the ride and the ride-along camera)
const coasterCurve = new THREE.CatmullRomCurve3([[-3.5, 0.6, 2.5], [-1.5, 3.2, 3.6], [1.5, 0.8, 3.4], [3.4, 2.6, 2], [3.8, 5, 0], [2.6, 6.4, -1.2], [1.4, 4.8, 0], [2.6, 2.8, -0.8], [1.6, 0.8, -3], [-1.5, 2.6, -3.6], [-3.6, 1.2, -2.2], [-4, 0.8, 0.4]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), true);
const dropY = (t: number) => { const k = t % 16; return k < 6 ? 0.8 + (k / 6) * 8.4 : k < 8 ? 9.2 : 9.2 - Math.min(1, ((k - 8) / 8) ** 2) * 8.4; };
const swingA = (t: number) => 1.05 * Math.sin((t / 9) * Math.PI * 2); // a slow swing: Ceres gravity is weak
function seat(id: RideId, t: number, pos: THREE.Vector3, look: THREE.Vector3) {
  if (id === 'carousel') { const a = t * 0.6 - 0.35, r = 3.05; pos.set(Math.cos(a) * r, 2.1 + Math.sin(t * 2) * 0.15, -Math.sin(a) * r); look.set(Math.cos(a + 0.9) * 4.2, 1.5, -Math.sin(a + 0.9) * 4.2); }
  else if (id === 'ferris') { const a = t * 0.25; pos.set(Math.cos(a) * 3, 4.4 + Math.sin(a) * 3 - 0.2, 0.8); look.set(pos.x * 0.3, pos.y - 1, 30); }
  else if (id === 'spinner') { const a = t * 1.6, r = 2.4; pos.set(Math.cos(a) * r, 1.9, -Math.sin(a) * r); look.set(Math.cos(a + 0.4) * r * 2, 1.2, -Math.sin(a + 0.4) * r * 2); }
  else if (id === 'bumper') { pos.set(2.2 * Math.sin(t * 0.9), 0.9, 2.2 * Math.sin(t * 1.3 + 1)); look.set(pos.x + 0.9 * 2.2 * Math.cos(t * 0.9), 0.7, pos.z + 1.3 * 2.2 * Math.cos(t * 1.3 + 1)); }
  else if (id === 'swing') { const a = swingA(t); pos.set(Math.sin(a) * 4, 5.6 - Math.cos(a) * 4 + 0.6, 0); look.set(pos.x + Math.cos(a) * Math.sign(Math.cos((t / 9) * Math.PI * 2)) * 4, pos.y - 0.5, 6); }
  else if (id === 'drop') { const y = dropY(t); pos.set(0, y + 0.9, 1.75); look.set(0, y - 1.5, 12); }
  else if (id === 'dome') { pos.set(0, 1, 0); look.set(Math.cos(t * 0.15) * 4, 5, Math.sin(t * 0.15) * 4); }
  else { const u = (t * 0.05) % 1, p = coasterCurve.getPointAt(u), q = coasterCurve.getTangentAt(u); pos.copy(p).add(new THREE.Vector3(0, 0.55, 0)); look.copy(p).addScaledVector(q, 3).add(new THREE.Vector3(0, 0.35, 0)); }
}

const starTex = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#0b0a24'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(255,255,255,${Math.random()})`; x.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 2.2, Math.random() * 2.2); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

/** one ride, animated from the same clock as its seat */
const RideModel: React.FC<{ id: RideId; clock: React.MutableRefObject<number> }> = ({ id, clock }) => {
  const g = useRef<THREE.Group>(null), car = useRef<THREE.Group>(null);
  const tube = useMemo(() => (id === 'coaster' ? new THREE.TubeGeometry(coasterCurve, 180, 0.12, 6, true) : null), [id]);
  const posts = useMemo(() => (id === 'coaster' ? coasterCurve.getSpacedPoints(28).slice(0, 28) : []), [id]);
  const dome = useMemo(() => (id === 'dome' ? starTex() : null), [id]);
  useFrame(() => {
    const t = clock.current, o = g.current; if (!o) return;
    if (id === 'carousel') o.rotation.y = t * 0.6;
    else if (id === 'ferris') { o.rotation.z = t * 0.25; o.children.forEach((c) => { if (c.userData.g) c.rotation.z = -t * 0.25; }); }
    else if (id === 'spinner') o.rotation.y = t * 1.6;
    else if (id === 'swing') o.rotation.z = swingA(t);
    else if (id === 'drop') o.position.y = dropY(t);
    else if (id === 'bumper') o.children.forEach((c, k) => { const s = k * 1.7; c.position.set(2.2 * Math.sin(t * (0.9 + k * 0.07) + s), 0.35, 2.2 * Math.sin(t * (1.3 - k * 0.05) + 1 + s * 0.7)); c.rotation.y = Math.atan2(Math.cos(t * 0.9 + s), Math.cos(t * 1.3 + 1 + s)); });
    else if (id === 'coaster' && car.current) { const u = (t * 0.05) % 1, p = coasterCurve.getPointAt(u); car.current.position.copy(p).add(new THREE.Vector3(0, 0.25, 0)); car.current.lookAt(p.clone().add(coasterCurve.getTangentAt(u))); }
  });
  switch (id) {
    case 'carousel': return (<group>
      <mesh material={M.pink} position={[0, 0.15, 0]}><cylinderGeometry args={[3.2, 3.3, 0.3, 32]} /></mesh>
      <mesh material={M.yellow} position={[0, 3.6, 0]}><coneGeometry args={[3.5, 1.4, 32]} /></mesh>
      <mesh material={M.metal} position={[0, 1.9, 0]}><cylinderGeometry args={[0.3, 0.3, 3.4, 12]} /></mesh>
      <group ref={g}>{PLANETS.map((c, k) => { const a = (k / 8) * Math.PI * 2; return (<group key={k} position={[Math.cos(a) * 2.3, 0, -Math.sin(a) * 2.3]}><mesh material={M.metal} position={[0, 1.9, 0]}><cylinderGeometry args={[0.04, 0.04, 3.2, 6]} /></mesh><mesh position={[0, 1.4 + (k % 2) * 0.3, 0]}><sphereGeometry args={[0.42, 16, 12]} /><meshStandardMaterial color={c} /></mesh>{k === 5 && <mesh position={[0, 1.7, 0]} rotation={[1.2, 0, 0]}><torusGeometry args={[0.65, 0.07, 4, 24]} /><meshStandardMaterial color="#e8d29a" /></mesh>}</group>); })}</group>
    </group>);
    case 'ferris': return (<group>
      {[-0.6, 0.6].map((z) => <mesh key={z} material={M.white} position={[0, 2.2, z]}><cylinderGeometry args={[0.1, 0.14, 4.4, 6]} /></mesh>)}
      <group ref={g} position={[0, 4.4, 0]}>
        <mesh material={M.blue}><torusGeometry args={[3, 0.1, 8, 40]} /></mesh>
        {Array.from({ length: 8 }, (_, k) => <mesh key={k} material={M.white} rotation={[0, 0, (k / 8) * Math.PI * 2]}><boxGeometry args={[6, 0.06, 0.06]} /></mesh>)}
        {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return <group key={'g' + k} userData={{ g: 1 }} position={[Math.cos(a) * 3, Math.sin(a) * 3, 0]}><mesh material={[M.pink, M.yellow, M.green][k % 3]} position={[0, -0.45, 0]}><boxGeometry args={[0.7, 0.55, 0.6]} /></mesh></group>; })}
      </group>
    </group>);
    case 'spinner': return (<group>
      <mesh material={M.metal} position={[0, 1.1, 0]}><cylinderGeometry args={[0.25, 0.35, 2.2, 8]} /></mesh>
      <group ref={g} position={[0, 2.2, 0]}>{Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2; return (<group key={k} rotation={[0, a, 0]}><mesh material={M.metal} position={[1.2, 0, 0]} rotation={[0, 0, -0.25]}><boxGeometry args={[2.4, 0.07, 0.07]} /></mesh><mesh material={[M.pink, M.blue, M.yellow][k % 3]} position={[2.4, -0.4, 0]}><sphereGeometry args={[0.42, 14, 10]} /></mesh></group>); })}</group>
    </group>);
    case 'bumper': return (<group>
      <mesh material={M.dark} position={[0, 0.05, 0]}><boxGeometry args={[6.4, 0.1, 6.4]} /></mesh>
      {[[0, 3.2, 6.4, 0.3], [0, -3.2, 6.4, 0.3], [3.2, 0, 0.3, 6.4], [-3.2, 0, 0.3, 6.4]].map(([x, z, w, d], k) => <mesh key={k} material={M.yellow} position={[x, 0.35, z]}><boxGeometry args={[w, 0.5, d]} /></mesh>)}
      <group ref={g}>{Array.from({ length: 5 }, (_, k) => <group key={k}><mesh material={[M.pink, M.blue, M.green, M.yellow, M.purple][k]}><boxGeometry args={[0.8, 0.35, 1.1]} /></mesh><mesh material={M.dark} position={[0, -0.12, 0]}><cylinderGeometry args={[0.65, 0.65, 0.12, 16]} /></mesh></group>)}</group>
    </group>);
    case 'swing': return (<group>
      {[-1.5, 1.5].map((z) => [-1, 1].map((x) => <mesh key={`${x}${z}`} material={M.white} position={[x * 1.4, 2.8, z]} rotation={[0, 0, x * 0.42]}><cylinderGeometry args={[0.1, 0.12, 6, 6]} /></mesh>))}
      <mesh material={M.metal} position={[0, 5.6, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.12, 0.12, 3.4, 8]} /></mesh>
      <group ref={g} position={[0, 5.6, 0]}><mesh material={M.metal} position={[0, -2, 0]}><boxGeometry args={[0.1, 4, 0.1]} /></mesh><group position={[0, -4.2, 0]}><mesh material={M.purple} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.4, 1]}><capsuleGeometry args={[0.7, 2.4, 6, 12]} /></mesh><mesh material={M.yellow} position={[0, 0.5, 0]}><boxGeometry args={[0.15, 0.6, 2.4]} /></mesh></group></group>
    </group>);
    case 'drop': return (<group>
      <mesh material={M.white} position={[0, 5, 0]}><cylinderGeometry args={[0.3, 0.45, 10, 10]} /></mesh>
      <mesh material={M.lamp} position={[0, 10.2, 0]}><sphereGeometry args={[0.4, 12, 10]} /></mesh>
      <group ref={g}><mesh material={M.yellow}><cylinderGeometry args={[1.1, 1.1, 0.45, 20]} /></mesh>{Array.from({ length: 8 }, (_, k) => <mesh key={k} material={M.pink} position={[Math.cos(k * 0.785) * 1.15, 0.35, Math.sin(k * 0.785) * 1.15]}><boxGeometry args={[0.3, 0.4, 0.3]} /></mesh>)}</group>
    </group>);
    case 'dome': return (<group>
      <mesh position={[0, 0, 0]}><sphereGeometry args={[3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial map={dome!} side={THREE.DoubleSide} toneMapped={false} /></mesh>
      <mesh material={M.white} position={[0, 0.05, 0]}><cylinderGeometry args={[3.7, 3.7, 0.1, 32]} /></mesh>
      <mesh material={M.metal} position={[0, 3.6, 0]}><sphereGeometry args={[0.35, 12, 8]} /></mesh>
    </group>);
    case 'coaster': return (<group>
      <mesh geometry={tube!} material={M.purple} />
      {posts.map((p, k) => <mesh key={k} material={M.metal} position={[p.x, p.y / 2, p.z]}><cylinderGeometry args={[0.05, 0.05, p.y, 5]} /></mesh>)}
      <group ref={car}><mesh material={M.pink}><boxGeometry args={[0.5, 0.35, 0.9]} /></mesh><mesh material={M.yellow} position={[0, 0.2, -0.2]}><boxGeometry args={[0.5, 0.25, 0.1]} /></mesh></group>
    </group>);
  }
  return null;
};

/** guests wandering around the park's main path */
const Guests: React.FC<{ n: number }> = ({ n }) => {
  const m = useRef<THREE.InstancedMesh>(null), N = 70;
  const g = useMemo(() => Array.from({ length: N }, (_, i) => ({ a: Math.random() * Math.PI * 2, r: 7.5 + Math.random() * 2.5, v: (Math.random() < 0.5 ? -1 : 1) * (0.05 + Math.random() * 0.08), ph: Math.random() * 9 })), []);
  useEffect(() => { const mm = m.current; if (!mm) return; const c = new THREE.Color(); for (let i = 0; i < N; i++) mm.setColorAt(i, c.set(['#ff5fa2', '#46c2ff', '#ffd23f', '#3ee0b5', '#b07cff', '#ff7a3d'][i % 6])); if (mm.instanceColor) mm.instanceColor.needsUpdate = true; }, []);
  useFrame(({ clock }, dt) => {
    const mm = m.current; if (!mm) return; const o = new THREE.Object3D(), t = clock.elapsedTime;
    g.forEach((p, i) => { p.a += p.v * dt; const show = i < n; o.position.set(Math.cos(p.a) * p.r, show ? 0.55 + Math.abs(Math.sin(t * 5 + p.ph)) * 0.35 : -20, Math.sin(p.a) * p.r); o.updateMatrix(); mm.setMatrixAt(i, o.matrix); });
    mm.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={m} args={[undefined, undefined, N]} frustumCulled={false}><capsuleGeometry args={[0.22, 0.5, 4, 8]} /><meshStandardMaterial /></instancedMesh>;
};

/** a little snack cart: striped umbrella, counter and a spinning sign */
const Stand: React.FC<{ k: number; emoji: string; name: string }> = ({ k, emoji, name }) => {
  const sign = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (sign.current) sign.current.rotation.y += dt; });
  const c = [M.pink, M.blue, M.yellow][k % 3];
  return (
    <group>
      <mesh material={M.white} position={[0, 0.5, 0]}><boxGeometry args={[1.8, 1, 1]} /></mesh>
      <mesh material={c} position={[0, 1.04, 0]}><boxGeometry args={[1.9, 0.08, 1.1]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={M.dark} position={[s * 0.6, 0.12, 0.55]}><cylinderGeometry args={[0.16, 0.16, 0.12, 12]} /></mesh>)}
      <mesh material={M.metal} position={[0, 1.8, 0]}><cylinderGeometry args={[0.04, 0.04, 1.6, 6]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} material={i % 2 ? M.white : c} position={[0, 2.55, 0]} rotation={[0, (i / 8) * Math.PI * 2, 0]}><coneGeometry args={[1.3, 0.5, 8, 1, true, 0, Math.PI / 4]} /></mesh>)}
      <group ref={sign} position={[0, 3.3, 0]}><Billboard><Label fontSize={0.8}>{emoji}</Label></Billboard></group>
      <Billboard position={[0, 4.1, 0]}><Label fontSize={0.42}>{name}</Label></Billboard>
    </group>
  );
};

const Scene: React.FC<{ slots: (RideId | null)[]; picked: number | null; onPick: (k: number) => void; riding: { slot: number; at: number } | null; guests: number; onStand?: (id: string) => void }> = ({ slots, picked, onPick, riding, guests, onStand }) => {
  const { camera } = useThree();
  const clock = useRef(0), groups = useRef<(THREE.Group | null)[]>([]);
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3() }), []);
  const ctl = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const rocks = useMemo(() => Array.from({ length: 40 }, () => { const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 60; return { p: [Math.cos(a) * r, 15 + Math.random() * 40, Math.sin(a) * r] as [number, number, number], s: 1 + Math.random() * 3.5 }; }), []);
  useFrame((_, dt) => {
    clock.current += dt;
    if (riding) {
      const id = slots[riding.slot], g = groups.current[riding.slot]; if (!id || !g) return;
      seat(id, clock.current, tmp.p, tmp.l); g.localToWorld(tmp.p); g.localToWorld(tmp.l);
      camera.position.lerp(tmp.p, Math.min(1, dt * 8)); camera.lookAt(tmp.l);
    }
  });
  useEffect(() => { if (!riding) { camera.position.set(0, 22, 30); camera.lookAt(0, 0, 0); ctl.current?.target.set(0, 0, 0); ctl.current?.update(); } }, [riding, camera]);
  return (
    <>
      <color attach="background" args={['#05040e']} />
      <Stars radius={220} depth={60} count={3000} factor={5} fade />
      <ambientLight intensity={0.6} /><hemisphereLight args={['#e8e4ff', '#5a5249', 0.7]} /><directionalLight position={[30, 40, 10]} intensity={1.7} />
      {rocks.map((r, k) => <mesh key={k} position={r.p} scale={r.s}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#6e6660" flatShading /></mesh>)}
      {/* the ground: Ceres is dark gray, with a bright path and a fountain-sized asteroid in the middle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[28, 64]} /><meshStandardMaterial color="#6f6a64" roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}><ringGeometry args={[7, 10, 64]} /><meshStandardMaterial color="#d8cfc0" roughness={1} /></mesh>
      <mesh position={[0, 1.6, 0]}><dodecahedronGeometry args={[1.8, 1]} /><meshStandardMaterial color="#8a837b" flatShading /></mesh>
      <mesh position={[0, 3.8, 0]}><torusGeometry args={[2.4, 0.12, 8, 40]} /><meshBasicMaterial color="#ffd23f" toneMapped={false} /></mesh>
      <Billboard position={[0, 6, 0]}><Label fontSize={1.3}>🎢 Starland Park</Label></Billboard>
      {Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return <group key={k} position={[Math.cos(a) * 24, 0, Math.sin(a) * 24]}><mesh material={M.metal} position={[0, 1.5, 0]}><cylinderGeometry args={[0.06, 0.08, 3, 6]} /></mesh><mesh material={M.lamp} position={[0, 3.1, 0]}><sphereGeometry args={[0.25, 10, 8]} /></mesh></group>; })}
      {slots.map((id, k) => { const s = slotAt(k); return (
        <group key={k} ref={(g) => { groups.current[k] = g; }} position={[s.x, 0, s.z]} rotation={[0, s.rot, 0]} onClick={(e) => { e.stopPropagation(); if (!riding) onPick(k); }}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><circleGeometry args={[4.6, 40]} /><meshStandardMaterial color={picked === k ? '#ffd23f' : id ? '#9b938a' : '#57524c'} roughness={1} /></mesh>
          {id ? <RideModel id={id} clock={clock} /> : <Billboard position={[0, 1.2, 0]}><Label fontSize={0.9}>➕</Label></Billboard>}
          {id && <Billboard position={[0, id === 'drop' ? 11.5 : id === 'ferris' ? 8.4 : 6.2, 0]}><Label fontSize={0.6}>{`${rideById(id)!.emoji} ${rideById(id)!.name}`}</Label></Billboard>}
        </group>); })}
      <Guests n={Math.min(70, guests)} />
      {/* food stands on the path: tap one for snacks (or to buy the stand) */}
      {STANDS.map((st, k) => { const a = ([1, 7, 11][k] * Math.PI) / 8, x = Math.cos(a) * 11, z = Math.sin(a) * 11; return (
        <group key={st.id} position={[x, 0, z]} rotation={[0, Math.atan2(-x, -z), 0]} onClick={(e) => { e.stopPropagation(); if (!riding) onStand?.(st.id); }}>
          <Stand k={k} emoji={st.emoji} name={st.name} />
        </group>); })}
      {!riding && <OrbitControls ref={ctl} enablePan={false} minDistance={12} maxDistance={48} maxPolarAngle={1.35} />}
    </>
  );
};

export default function ParkScene(props: { slots: (RideId | null)[]; picked: number | null; onPick: (k: number) => void; riding: { slot: number; at: number } | null; guests: number; onStand?: (id: string) => void }) {
  return (
    <FastCanvas loading="Opening Starland…" dpr={[1, 1.5]} camera={{ position: [0, 22, 30], fov: 55, near: 0.1, far: 800 }} gl={{ antialias: true }}>
      <Scene {...props} />
    </FastCanvas>
  );
}
