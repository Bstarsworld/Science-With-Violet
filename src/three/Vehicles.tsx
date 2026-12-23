// The rides you can buy at each world's Vehicle Dealership: one simple, toy-like model per kind, painted in
// that ride's own colors. Used for your ride, rides parked around town, and other kids' rides online.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { candy } from './Toys';
import type { Vehicle } from '../data/universe';

const cache = new Map<string, THREE.Material>();
const mat = (c: string) => { let m = cache.get(c); if (!m) cache.set(c, (m = candy(c))); return m; };
const glass = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false });

/** flying rides float above the ground and bob, with a soft shadow underneath (jetpacks fly high!) */
const HOVER: Partial<Record<Vehicle['model'], number>> = { jetpack: 1.8, drone: 1.3, glider: 0.9, board: 0.5, blimp: 0.7, ufo: 0.9, balloon: 1.4 };
/** how high you sit in each ride (0 = standing on the ground) */
const SEAT: Partial<Record<Vehicle['model'], number>> = { jetpack: 0, blimp: 0.4, car: 0.45, kart: 0.3, scooter: 0.55, monster: 1.35, boat: 0.45, sailboat: 0.4, rowboat: 0.3, jetski: 0.55, fishboat: 0.62, yacht: 0.95, plane: 0.62, balloon: 0.35, bobsled: 0.3, ufo: 0.5, mech: 1.75 };
export const seatY = (v: Vehicle | null | undefined) => (!v ? 0 : SEAT[v.model] ?? 0.6);
/** sitting down (everything but the jetpack and the balloon basket, where you stand) */
export const sits = (v: Vehicle | null | undefined) => !!v && v.model !== 'jetpack' && v.model !== 'balloon';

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

/** the sailboat's triangle sail (drawn sideways along the boom) */
const sailShape = (() => { const sh = new THREE.Shape(); sh.moveTo(0.05, -0.85); sh.lineTo(1.1, -0.85); sh.lineTo(0.05, 1.35); sh.closePath(); return sh; })();
export const VehicleModel: React.FC<{ v: Vehicle }> = ({ v }) => {
  const m = useMemo(() => ({ a: mat('#ffffff'), b: mat(v.c || '#ff5fa2'), c: mat(v.c2 || '#46c2ff'), d: mat('#3a2a4a'), y: mat(v.c || '#ffd23f'), k: mat('#1d1d1d'), w: mat('#ffffff') }), [v.c, v.c2]);
  const spin = useRef<THREE.Group>(null), legs = useRef<THREE.Group>(null), prop = useRef<THREE.Group>(null), flag = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, dt) => {
    if (spin.current) spin.current.rotation.y += dt * (v.model === 'ufo' ? 2 : 18);
    if (prop.current) prop.current.rotation.z += dt * 30;
    if (flag.current) flag.current.rotation.y = Math.sin(clock.elapsedTime * 5) * 0.25;
    if (legs.current) { const t = clock.elapsedTime * 6; legs.current.children.forEach((l, i) => { l.rotation.x = Math.sin(t + i * Math.PI) * 0.5; }); }
  });
  const wheel = (key: string | number, x: number, y: number, z: number, r = 0.3, w = 0.22) => <mesh key={key} material={m.k} position={[x, y, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r, r, w, 14]} /></mesh>;
  const wheels = (n: number, w = 0.7, l = 1.2) => Array.from({ length: n }).map((_, i) => { const row = Math.floor(i / 2), side = i % 2 ? 1 : -1; return <mesh key={i} material={m.d} position={[side * w, 0.3, -l / 2 + (row / Math.max(1, n / 2 - 1)) * l]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 0.22, 14]} /></mesh>; });
  const wake = (r: number) => <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[r, r + 0.38, 24]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.42} depthWrite={false} /></mesh>;
  switch (v.model) {
    case 'bike': return <group><mesh material={m.b} position={[0, 0.7, 0]}><boxGeometry args={[0.15, 0.15, 1.3]} /></mesh><mesh material={m.d} position={[0, 0.35, 0.7]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.32, 0.06, 8, 20]} /></mesh><mesh material={m.d} position={[0, 0.35, -0.7]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.32, 0.06, 8, 20]} /></mesh></group>;
    case 'rover': case 'crawler': return <group><mesh material={v.c ? m.b : v.model === 'rover' ? m.a : m.y} position={[0, 0.75, 0]}><boxGeometry args={[1.4, 0.35, 1.9]} /></mesh>{wheels(6, 0.85, 1.6)}<mesh material={m.c} position={[0.4, 1.5, 0.6]}><boxGeometry args={[0.25, 0.25, 0.25]} /></mesh><mesh material={m.a} position={[0.4, 1.15, 0.6]}><cylinderGeometry args={[0.04, 0.04, 0.6]} /></mesh></group>;
    case 'blimp': return <group position={[0, 1.6, 0]}><mesh material={m.y} scale={[1, 1, 2]}><sphereGeometry args={[0.9, 20, 14]} /></mesh><mesh material={m.a} position={[0, -1.1, 0]}><boxGeometry args={[0.7, 0.4, 1]} /></mesh></group>;
    case 'glider': return <group position={[0, 0.6, 0]}><mesh material={m.c} scale={[1, 0.15, 1]}><sphereGeometry args={[1.3, 20, 10]} /></mesh><mesh material={m.b} position={[0, 0.1, -0.9]}><boxGeometry args={[2.4, 0.06, 0.4]} /></mesh></group>;
    case 'sled': return <group><mesh material={m.c} position={[0, 0.45, 0]}><boxGeometry args={[1, 0.3, 1.8]} /></mesh>{[-1, 1].map((s) => <mesh key={s} material={m.a} position={[s * 0.45, 0.15, 0]}><boxGeometry args={[0.08, 0.08, 2]} /></mesh>)}</group>;
    case 'sub': return <group position={[0, 0.6, 0]}><mesh material={m.y} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.6, 1.2, 8, 16]} /></mesh><mesh material={m.c} position={[0, 0.5, 0.3]}><sphereGeometry args={[0.35, 14, 10]} /></mesh></group>;
    case 'drone': return <group position={[0, 1.2, 0]}><mesh material={v.c ? m.b : m.a}><boxGeometry args={[1, 0.3, 1]} /></mesh><group ref={spin}>{[0, 1, 2, 3].map((i) => <mesh key={i} material={m.d} position={[Math.cos(i * 1.57) * 0.8, 0.3, Math.sin(i * 1.57) * 0.8]}><boxGeometry args={[0.7, 0.03, 0.12]} /></mesh>)}</group></group>;
    case 'hopper': return <group><mesh material={m.b} position={[0, 0.9, 0]}><sphereGeometry args={[0.6, 16, 12]} /></mesh>{[-1, 1].map((s) => <mesh key={s} material={m.d} position={[s * 0.5, 0.35, 0]} rotation={[0, 0, s * 0.4]}><cylinderGeometry args={[0.06, 0.06, 0.8]} /></mesh>)}</group>;
    case 'board': return <group><mesh material={m.b} position={[0, 0.4, 0]}><boxGeometry args={[0.8, 0.1, 1.8]} /></mesh><mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.7, 20]} /><meshBasicMaterial color={v.c2 || '#7fe8ff'} transparent opacity={0.5} toneMapped={false} /></mesh></group>;
    case 'sail': return <group><mesh material={m.a} position={[0, 0.35, 0]}><boxGeometry args={[0.9, 0.12, 2]} /></mesh><mesh material={m.y} position={[0, 1.8, -0.2]}><coneGeometry args={[0.9, 2.6, 3]} /></mesh></group>;
    case 'jetpack': return <group position={[0, 0.9, -0.45]}>{[-1, 1].map((s) => <mesh key={s} material={m.a} position={[s * 0.22, 0, 0]}><capsuleGeometry args={[0.16, 0.5, 6, 10]} /></mesh>)}<mesh position={[0, -0.6, 0]}><coneGeometry args={[0.18, 0.5, 10]} /><meshBasicMaterial color="#ffb23f" toneMapped={false} /></mesh></group>;
    case 'car': return (
      <group>
        <mesh material={m.b} position={[0, 0.55, 0]}><boxGeometry args={[1.35, 0.5, 2.3]} /></mesh>
        <mesh material={m.b} position={[0, 1.0, -0.15]}><boxGeometry args={[1.2, 0.45, 1.2]} /></mesh>
        <mesh material={glass} position={[0, 1.0, 0.47]}><boxGeometry args={[1.1, 0.38, 0.04]} /></mesh>
        {[-1, 1].flatMap((s) => [wheel(`f${s}`, s * 0.68, 0.3, 0.75), wheel(`b${s}`, s * 0.68, 0.3, -0.75)])}
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.45, 0.6, 1.16]}><circleGeometry args={[0.12, 12]} /><meshBasicMaterial color="#fff6c0" toneMapped={false} /></mesh>)}
        <mesh material={m.c} position={[0, 0.82, 0]}><boxGeometry args={[1.37, 0.06, 2.32]} /></mesh>
      </group>);
    case 'kart': return (
      <group>
        <mesh material={m.b} position={[0, 0.3, 0]}><boxGeometry args={[1.1, 0.2, 1.8]} /></mesh>
        <mesh material={m.c} position={[0, 0.42, 0.75]}><boxGeometry args={[1.1, 0.18, 0.3]} /></mesh>
        <mesh material={m.k} position={[0, 0.55, -0.15]}><boxGeometry args={[0.6, 0.5, 0.12]} /></mesh>
        <mesh material={m.k} position={[0, 0.72, 0.35]} rotation={[-0.6, 0, 0]}><torusGeometry args={[0.18, 0.04, 6, 16]} /></mesh>
        {[-1, 1].flatMap((s) => [wheel(`f${s}`, s * 0.62, 0.22, 0.6, 0.22, 0.25), wheel(`b${s}`, s * 0.62, 0.25, -0.6, 0.26, 0.3)])}
      </group>);
    case 'scooter': return (
      <group>
        <mesh material={m.b} position={[0, 0.35, -0.2]}><boxGeometry args={[0.5, 0.35, 1.1]} /></mesh>
        <mesh material={m.c} position={[0, 0.6, -0.35]}><boxGeometry args={[0.45, 0.12, 0.6]} /></mesh>
        <mesh material={m.b} position={[0, 0.75, 0.45]} rotation={[0.25, 0, 0]}><boxGeometry args={[0.45, 1.0, 0.15]} /></mesh>
        <mesh material={m.k} position={[0, 1.25, 0.58]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.8, 8]} /></mesh>
        {wheel('f', 0, 0.22, 0.6, 0.22, 0.15)}{wheel('b', 0, 0.22, -0.65, 0.22, 0.15)}
      </group>);
    case 'monster': return (
      <group>
        <mesh material={m.b} position={[0, 1.3, 0]}><boxGeometry args={[1.5, 0.5, 2.2]} /></mesh>
        <mesh material={m.b} position={[0, 1.75, -0.2]}><boxGeometry args={[1.3, 0.45, 1.1]} /></mesh>
        <mesh material={glass} position={[0, 1.75, 0.37]}><boxGeometry args={[1.2, 0.36, 0.04]} /></mesh>
        <mesh material={m.c} position={[0, 0.95, 0]}><boxGeometry args={[0.3, 0.3, 1.8]} /></mesh>
        {[-1, 1].flatMap((s) => [wheel(`f${s}`, s * 0.9, 0.6, 0.8, 0.6, 0.5), wheel(`b${s}`, s * 0.9, 0.6, -0.8, 0.6, 0.5)])}
      </group>);
    case 'boat': return (
      <group>
        <mesh material={m.a} position={[0, 0.35, -0.1]}><boxGeometry args={[1.2, 0.45, 1.9]} /></mesh>
        <mesh material={m.a} position={[0, 0.35, 1.0]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[0.85, 0.45, 0.85]} /></mesh>
        <mesh material={m.c} position={[0, 0.2, 0.1]}><boxGeometry args={[1.22, 0.12, 2.2]} /></mesh>
        <mesh material={glass} position={[0, 0.8, 0.45]} rotation={[-0.5, 0, 0]}><boxGeometry args={[1.0, 0.4, 0.04]} /></mesh>
        <mesh material={m.k} position={[0, 0.5, -1.15]}><boxGeometry args={[0.3, 0.6, 0.25]} /></mesh>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.1, 1.5, 24]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} /></mesh>
      </group>);
    case 'plane': return ( // a biplane: two wings stacked, a spinning propeller, and a little tail
      <group position={[0, 0.15, 0]}>
        <mesh material={m.b} position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.2, 2.4, 12]} /></mesh>
        <mesh material={m.b} position={[0, 0.55, 1.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.34, 0.32, 0.25, 12]} /></mesh>
        <mesh material={m.c} position={[0, 0.3, 0.35]}><boxGeometry args={[3.2, 0.07, 0.7]} /></mesh>
        <mesh material={m.c} position={[0, 1.15, 0.35]}><boxGeometry args={[3.2, 0.07, 0.7]} /></mesh>
        {[-1.3, -0.5, 0.5, 1.3].map((x) => <mesh key={x} material={m.k} position={[x, 0.72, 0.35]}><cylinderGeometry args={[0.025, 0.025, 0.85, 5]} /></mesh>)}
        <mesh material={m.c} position={[0, 0.62, -1.15]}><boxGeometry args={[1.2, 0.05, 0.4]} /></mesh>
        <mesh material={m.b} position={[0, 0.95, -1.2]}><boxGeometry args={[0.05, 0.6, 0.4]} /></mesh>
        <mesh material={glass} position={[0, 0.95, 0.15]} rotation={[-0.4, 0, 0]}><boxGeometry args={[0.45, 0.25, 0.03]} /></mesh>
        <group ref={prop} position={[0, 0.55, 1.36]}>
          <mesh material={m.k}><boxGeometry args={[0.12, 1.1, 0.04]} /></mesh>
          <mesh material={m.a} position={[0, 0, 0.03]}><sphereGeometry args={[0.1, 10, 8]} /></mesh>
        </group>
        {[-0.5, 0.5].map((x) => <group key={x}><mesh material={m.k} position={[x, 0.12, 0.55]}><cylinderGeometry args={[0.02, 0.02, 0.45, 5]} /></mesh><mesh material={m.k} position={[x, -0.05, 0.55]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.16, 0.1, 12]} /></mesh></group>)}
      </group>);
    case 'sailboat': return ( // a little sailing boat: the wind pushes on the sail
      <group>
        <mesh material={m.a} position={[0, 0.3, -0.15]}><boxGeometry args={[1.0, 0.4, 1.9]} /></mesh>
        <mesh material={m.a} position={[0, 0.3, 0.85]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[0.7, 0.4, 0.7]} /></mesh>
        <mesh material={m.c} position={[0, 0.14, -0.05]}><boxGeometry args={[1.02, 0.1, 2.15]} /></mesh>
        <mesh material={mat('#c89a64')} position={[0, 0.51, -0.15]}><boxGeometry args={[0.9, 0.03, 1.8]} /></mesh>
        <mesh material={m.k} position={[0, 1.65, 0.15]}><cylinderGeometry args={[0.04, 0.05, 2.6, 6]} /></mesh>
        <group position={[0, 0, 0.15]} rotation={[0, 1.15, 0]}>{/* the boom swings out, like a sail catching the wind (so you can see it from behind) */}
          <mesh material={m.k} position={[0, 0.75, -0.55]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 1.1, 5]} /></mesh>
          <mesh position={[0, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}><shapeGeometry args={[sailShape]} /><meshStandardMaterial color={v.c2 || '#46c2ff'} side={THREE.DoubleSide} roughness={0.7} /></mesh>
          <mesh position={[0.01, 1.25, -0.4]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.2, 16]} /><meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} /></mesh>
        </group>
        <mesh ref={flag} position={[0, 3.0, 0.15]}><boxGeometry args={[0.02, 0.18, 0.3]} /><meshStandardMaterial color="#ffd23f" /></mesh>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.0, 1.35, 24]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} /></mesh>
      </group>);
    case 'rowboat': return ( // a little wooden boat with a motor on the back
      <group>
        <mesh material={m.b} position={[0, 0.26, -0.1]}><boxGeometry args={[1.05, 0.36, 1.7]} /></mesh>
        <mesh material={m.b} position={[0, 0.26, 0.78]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[0.74, 0.36, 0.74]} /></mesh>
        <mesh material={m.c} position={[0, 0.46, -0.05]}><boxGeometry args={[1.12, 0.07, 1.85]} /></mesh>
        <mesh material={m.k} position={[0, 0.5, -1.05]}><boxGeometry args={[0.24, 0.5, 0.22]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={mat('#8a5a2a')} position={[s * 0.75, 0.5, 0]} rotation={[0.5, 0, s * 1.2]}><cylinderGeometry args={[0.03, 0.03, 1.3, 5]} /></mesh>)}
        {wake(0.95)}
      </group>);
    case 'jetski': return (
      <group>
        <mesh material={m.b} position={[0, 0.3, -0.1]}><boxGeometry args={[0.72, 0.32, 1.7]} /></mesh>
        <mesh material={m.b} position={[0, 0.34, 0.85]} rotation={[-0.35, 0, 0]}><coneGeometry args={[0.36, 0.9, 4]} /></mesh>
        <mesh material={m.c} position={[0, 0.5, 0.45]} rotation={[-0.4, 0, 0]}><boxGeometry args={[0.6, 0.34, 0.75]} /></mesh>
        <mesh material={m.k} position={[0, 0.56, -0.4]}><boxGeometry args={[0.38, 0.2, 0.95]} /></mesh>
        <mesh material={m.k} position={[0, 0.98, 0.4]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.95, 6]} /></mesh>
        <mesh material={m.k} position={[0, 0.8, 0.46]} rotation={[-0.4, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.4, 6]} /></mesh>
        <mesh material={m.w} position={[0, 0.3, -1.15]} rotation={[-1.1, 0, 0]}><coneGeometry args={[0.2, 0.8, 8]} /></mesh>
        {wake(0.85)}
      </group>);
    case 'fishboat': return ( // a cabin at the front, a net on a frame at the back
      <group>
        <mesh material={m.b} position={[0, 0.4, -0.2]}><boxGeometry args={[1.5, 0.6, 2.6]} /></mesh>
        <mesh material={m.b} position={[0, 0.4, 1.1]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[1.06, 0.6, 1.06]} /></mesh>
        <mesh material={mat('#c8102e')} position={[0, 0.16, 0]}><boxGeometry args={[1.52, 0.16, 3]} /></mesh>
        <mesh material={m.c} position={[0, 0.74, 0]}><boxGeometry args={[1.6, 0.1, 2.9]} /></mesh>
        <mesh material={m.c} position={[0, 1.25, 0.95]}><boxGeometry args={[1.0, 0.95, 0.7]} /></mesh>
        <mesh material={glass} position={[0, 1.4, 1.32]}><boxGeometry args={[0.84, 0.36, 0.05]} /></mesh>
        <mesh material={mat('#c8102e')} position={[0, 1.78, 0.95]}><boxGeometry args={[1.15, 0.1, 0.9]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={mat('#ffd23f')} position={[s * 0.6, 1.4, -1.25]} rotation={[0.25, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 1.5, 6]} /></mesh>)}
        <mesh material={mat('#ffd23f')} position={[0, 2.1, -1.43]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 1.3, 6]} /></mesh>
        <mesh position={[0, 1.55, -1.45]}><coneGeometry args={[0.45, 1.0, 9, 3, true]} /><meshBasicMaterial color="#2f9e57" wireframe /></mesh>
        {[-0.45, 0.45].map((x) => <mesh key={x} material={mat('#46c2ff')} position={[x, 0.92, -0.75]}><boxGeometry args={[0.42, 0.28, 0.42]} /></mesh>)}
        {wake(1.35)}
      </group>);
    case 'yacht': return (
      <group>
        <mesh material={m.b} position={[0, 0.45, -0.3]}><boxGeometry args={[1.8, 0.7, 3.4]} /></mesh>
        <mesh material={m.b} position={[0, 0.45, 1.4]} rotation={[0, Math.PI / 4, 0]}><boxGeometry args={[1.27, 0.7, 1.27]} /></mesh>
        <mesh material={m.c} position={[0, 0.3, 0]}><boxGeometry args={[1.84, 0.16, 3.9]} /></mesh>
        <mesh material={mat('#c89a64')} position={[0, 0.82, -0.3]}><boxGeometry args={[1.6, 0.05, 3.3]} /></mesh>
        <mesh material={m.b} position={[0, 1.15, 0.75]}><boxGeometry args={[1.3, 0.65, 1.1]} /></mesh>
        <mesh material={m.k} position={[0, 1.25, 1.31]}><boxGeometry args={[1.15, 0.3, 0.04]} /></mesh>
        <mesh material={m.c} position={[0, 1.53, 0.7]}><boxGeometry args={[1.5, 0.1, 1.4]} /></mesh>
        <mesh material={m.w} position={[0, 2.0, 0.6]}><cylinderGeometry args={[0.04, 0.05, 0.9, 6]} /></mesh>
        <mesh ref={flag} material={m.w} position={[0, 2.45, 0.6]}><boxGeometry args={[0.7, 0.12, 0.1]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={m.w} position={[s * 0.82, 1.1, -0.9]}><boxGeometry args={[0.04, 0.05, 2]} /></mesh>)}
        {wake(1.7)}
      </group>);
    case 'balloon': return (
      <group>
        <mesh material={mat('#a8743a')} position={[0, 0.3, 0]}><cylinderGeometry args={[0.55, 0.45, 0.6, 12]} /></mesh>
        {[0, 1, 2, 3].map((i) => <mesh key={i} material={m.k} position={[Math.cos(i * 1.57 + 0.78) * 0.5, 1.15, Math.sin(i * 1.57 + 0.78) * 0.5]}><cylinderGeometry args={[0.02, 0.02, 1.2, 4]} /></mesh>)}
        <mesh position={[0, 1.65, 0]}><coneGeometry args={[0.12, 0.3, 8]} /><meshBasicMaterial color="#ffb23f" toneMapped={false} /></mesh>
        <group position={[0, 2.9, 0]}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <mesh key={i} material={i % 2 ? m.b : m.c} rotation={[0, (i * Math.PI) / 4, 0]}><sphereGeometry args={[1.25, 8, 14, 0, Math.PI / 4]} /></mesh>)}
        </group>
      </group>);
    case 'bobsled': return (
      <group>
        <mesh material={m.b} position={[0, 0.35, 0]} scale={[1, 0.55, 1]}><capsuleGeometry args={[0.5, 1.5, 6, 14]} /></mesh>
        <mesh material={m.b} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.5]}><capsuleGeometry args={[0.52, 1.4, 6, 14]} /></mesh>
        <mesh material={m.c} position={[0, 0.5, 0.6]}><boxGeometry args={[0.9, 0.08, 0.5]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={mat('#c0c0c0')} position={[s * 0.4, 0.05, 0]}><boxGeometry args={[0.06, 0.06, 2.1]} /></mesh>)}
      </group>);
    case 'ufo': return (
      <group position={[0, 0.3, 0]}>
        <mesh material={m.b} scale={[1, 0.28, 1]}><sphereGeometry args={[1.25, 24, 12]} /></mesh>
        <mesh material={glass} position={[0, 0.25, 0]}><sphereGeometry args={[0.6, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        <group ref={spin}>{[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.cos(i * 1.047) * 1.05, -0.05, Math.sin(i * 1.047) * 1.05]}><sphereGeometry args={[0.09, 8, 6]} /><meshBasicMaterial color={i % 2 ? (v.c2 || '#7fe8ff') : '#ffd23f'} toneMapped={false} /></mesh>)}</group>
        <mesh position={[0, -0.4, 0]}><coneGeometry args={[0.8, 0.8, 18, 1, true]} /><meshBasicMaterial color={v.c2 || '#7fe8ff'} transparent opacity={0.18} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh>
      </group>);
    case 'mech': return (
      <group>
        <group ref={legs}>{[-1, 1].map((s) => <group key={s} position={[s * 0.4, 1.3, 0]}><mesh material={m.c} position={[0, -0.6, 0]}><boxGeometry args={[0.25, 1.2, 0.3]} /></mesh><mesh material={m.k} position={[0, -1.22, 0.12]}><boxGeometry args={[0.4, 0.16, 0.6]} /></mesh></group>)}</group>
        <mesh material={m.b} position={[0, 1.5, 0]}><boxGeometry args={[1.2, 0.5, 1.0]} /></mesh>
        <mesh position={[0, 1.55, 0.51]}><circleGeometry args={[0.13, 12]} /><meshBasicMaterial color={v.c2 || '#7fe8ff'} toneMapped={false} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={m.c} position={[s * 0.75, 1.45, 0.1]}><boxGeometry args={[0.2, 0.2, 0.8]} /></mesh>)}
      </group>);
  }
  return null;
};
