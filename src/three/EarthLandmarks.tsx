// The famous buildings in Earth's cities that you can walk into (the insides are in Interior.tsx, their words in data/landmarks.ts).
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Ball, Box, Cone, Cyl, Disc, G, Live, M, Title, towerMat, type V3 } from './earthKit';
import type { CityLot } from '../data/earth';

type L = { l: CityLot };
const four = (x: number, z: number): [number, number][] => [[-x, -z], [x, -z], [-x, z], [x, z]];
const Door: React.FC<{ z: number; w?: number }> = ({ z, w = 1.1 }) => <group position={[0, 0, z]}><Box c="#d9b56a" p={[0, 0.85, 0]} s={[w + 0.24, 1.7, 0.08]} /><Box c="#3a2a4a" p={[0, 0.78, 0.03]} s={[w, 1.56, 0.08]} /><Box c="#ffd23f" g={1.4} p={[0, 1.85, 0.05]} s={[w + 0.3, 0.12, 0.1]} /></group>;
const name = (l: CityLot, y = l.h + 0.8) => <Title y={y}>{`${l.emoji} ${l.name}`}</Title>;

const Empire: React.FC<L> = ({ l }) => (
  <group>
    {([[3.4, 2.2, 0], [2.7, 3, 2.2], [2.1, 5, 5.2], [1.5, 1.3, 10.2]] as const).map(([w, h, y], i) => <mesh key={i} material={towerMat({ ...l, look: 'brick', w, h })} position={[0, y + h / 2, 0]}><boxGeometry args={[w, h, w]} /></mesh>)}
    <Cyl c="#9fb0c8" p={[0, 12.2, 0]} s={[0.35, 0.55, 1.5]} /><Cone c="#9fb0c8" p={[0, 13.4, 0]} s={[0.32, 0.9]} /><Cyl c="#c9d2e0" p={[0, 14.6, 0]} s={[0.02, 0.06, 1.8]} n={6} /><Ball c="#ff4d5a" g={2.4} p={[0, 15.5, 0]} s={0.1} />
    {[0, 1, 2, 3].map((k) => <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}><Box c="#46c2ff" g={1.1} p={[0, 11.1, 0.77]} s={[1.1, 0.5, 0.02]} /></group>)}<Door z={1.72} />{name(l, 16.4)}
  </group>
);
/** a museum with columns; what stands outside (or on the roof) is up to you */
const Museum: React.FC<L & { children?: React.ReactNode }> = ({ l, children }) => (
  <group>
    <Box c={l.c} p={[0, l.h / 2, -0.15]} s={[l.w, l.h, l.d - 0.3]} />{[0, 1].map((k) => <Box key={k} c="#f4efe4" p={[0, 0.06 + k * 0.1, l.d / 2 + 0.1 - k * 0.1]} s={[l.w * 0.7, 0.12, 0.6]} />)}
    {[-0.36, -0.21, 0.21, 0.36].map((x) => <Cyl key={x} c="#fffaf0" p={[x * l.w, l.h * 0.42, l.d / 2 + 0.05]} s={[0.13, 0.15, l.h * 0.78]} />)}<Box c="#f4efe4" p={[0, l.h * 0.86, l.d / 2 + 0.02]} s={[l.w * 0.9, 0.3, 0.6]} />
    <mesh material={M(l.c2 || '#7a4a3a')} position={[0, l.h + 0.02, 0]} rotation={[0, 0, 0]} scale={[1, 0.35, 1]}><cylinderGeometry args={[0.05, l.w * 0.6, 1.8, 4, 1]} /></mesh><Door z={l.d / 2 - 0.12} />{children}{name(l, l.h + 1.6)}
  </group>
);
const Dino: React.FC<{ p: V3; r?: number; s?: number }> = ({ p, r = 0, s = 1 }) => <group position={p} rotation={[0, r, 0]} scale={s}><Ball c="#5fae5a" p={[0, 1.1, 0]} s={[0.4, 0.45, 0.75]} />{four(0.22, 0.4).map(([x, z], i) => <Cyl key={i} c="#4f9a4a" p={[x, 0.42, z]} s={[0.13, 0.15, 0.85]} n={7} />)}<Cyl c="#5fae5a" p={[0, 2.05, 0.95]} r={[0.35, 0, 0]} s={[0.12, 0.25, 1.9]} n={8} /><Ball c="#5fae5a" p={[0, 3, 1.35]} s={[0.18, 0.17, 0.32]} /><Cone c="#5fae5a" p={[0, 0.95, -1.3]} r={[-1.75, 0, 0]} s={[0.24, 1.6]} /></group>;
const Jpl: React.FC<L> = ({ l }) => {
  const dish = useRef<THREE.Group>(null); useFrame(({ clock }) => { if (dish.current) dish.current.rotation.y = Math.sin(clock.elapsedTime * 0.25) * 1.2; });
  return <group>
    <Box c={l.c} p={[0, l.h / 2, 0]} s={[l.w, l.h, l.d]} /><Box c={l.c2!} p={[0, l.h * 0.8, l.d / 2 + 0.03]} s={[l.w, 0.3, 0.06]} />{[-1.35, 1.35].map((x) => <Box key={x} c="#8fd0ff" p={[x, l.h * 0.42, l.d / 2 + 0.02]} s={[0.9, 0.9, 0.05]} />)}<Door z={l.d / 2} />
    <Live><group position={[-1, l.h, -0.4]}><Cyl c="#c9d2e0" p={[0, 0.35, 0]} s={[0.12, 0.2, 0.7]} /><group ref={dish} position={[0, 0.9, 0]}><mesh material={M('#ffffff')} rotation={[-0.9, 0, 0]} scale={[1, 0.5, 1]}><sphereGeometry args={[0.95, 20, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38]} /></mesh><Cyl c="#ff5f5f" p={[0, 0.42, 0.52]} r={[0.7, 0, 0]} s={[0.04, 0.04, 1.1]} n={5} /></group></group></Live>
    <group position={[1.1, l.h, 0.3]}>{four(0.42, 0.5).map(([x, z], i) => <Cyl key={i} c="#2a2a34" p={[x, 0.16, z]} r={[0, 0, Math.PI / 2]} s={[0.16, 0.16, 0.14]} />)}<Box c="#f4f4fa" p={[0, 0.42, 0]} s={[0.7, 0.2, 0.95]} /><Cyl c="#c9c9d9" p={[0.18, 0.8, 0.3]} s={[0.04, 0.04, 0.6]} n={6} /><Box c="#ffffff" p={[0.18, 1.13, 0.32]} s={[0.26, 0.14, 0.14]} /></group>{name(l, l.h + 2.6)}
  </group>;
};
const TarPits: React.FC<L> = ({ l }) => (
  <group>
    <Box c={l.c} p={[0, 1.1, -0.3]} s={[l.w, 2.2, l.d - 0.6]} /><Box c="#8a6a4a" p={[0, 2.3, -0.3]} s={[l.w + 0.2, 0.25, l.d - 0.4]} />{[-1.1, 0, 1.1].map((x) => <Box key={x} c="#a8845a" p={[x, 1.7, l.d / 2 - 0.58]} s={[0.8, 0.5, 0.06]} />)}<Door z={l.d / 2 - 0.6} />
    <Disc c="#1d1a1c" p={[-2.9, 0.05, 1.3]} s={1.1} />{/* a mammoth stuck in the tar */}
    <group position={[-2.9, -0.2, 1.3]} rotation={[0, 0.9, 0]}><Ball c="#7a4a2a" p={[0, 0.95, 0]} s={[0.5, 0.55, 0.7]} />{four(0.28, 0.35).map(([x, z], i) => <Cyl key={i} c="#6a3f24" p={[x, 0.35, z]} s={[0.14, 0.14, 0.7]} n={7} />)}<Ball c="#7a4a2a" p={[0, 1.4, 0.75]} s={[0.36, 0.42, 0.36]} />{[-1, 1].map((s) => <mesh key={s} material={M('#fff3d8')} position={[s * 0.2, 1.05, 1.1]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.32, 0.05, 6, 12, Math.PI]} /></mesh>)}<Cyl c="#7a4a2a" p={[0, 0.95, 1.1]} s={[0.12, 0.07, 0.9]} n={7} /></group>{name(l, 3.3)}
  </group>
);
const Greenwich: React.FC<L> = ({ l }) => {
  const ball = useRef<THREE.Group>(null); useFrame(({ clock }) => { const t = clock.elapsedTime % 12; if (ball.current) ball.current.position.y = t < 6 ? 0 : t < 9 ? ((t - 6) / 3) * 1 : t < 11.6 ? 1 : (12 - t) * 2.5; }); // (the real red time ball goes up at 12:55 and drops at exactly 1 o'clock)
  return <group>
    <Box c={l.c} p={[0, 1.2, 0]} s={[l.w, 2.4, l.d]} /><Box c="#ffffff" p={[0, 2.45, 0]} s={[l.w + 0.15, 0.15, l.d + 0.15]} />{[-1.2, 1.2].map((x) => <Box key={x} c="#bfe0ff" p={[x, 1.3, l.d / 2 + 0.02]} s={[0.5, 1, 0.05]} />)}<Door z={l.d / 2} />
    <Cyl c={l.c} p={[1, 2.9, 0]} s={[0.8, 0.8, 0.8]} n={18} /><Ball c="#5fa88a" p={[1, 3.3, 0]} s={0.8} half /><Box c={l.c} p={[-1.1, 3, 0]} s={[1, 1.1, 1]} /><Cyl c="#ffffff" p={[-1.1, 4.5, 0]} s={[0.03, 0.03, 2]} n={5} />
    <Live><group ref={ball}><Ball c="#e8202a" p={[-1.1, 4.1, 0]} s={0.34} /></group></Live><Box c="#ffd23f" g={1} p={[2.2, 0.05, 1.2]} s={[0.08, 0.04, 2.8]} />{name(l, 6)}
  </group>;
};
const Globe: React.FC<L> = ({ l }) => {
  const g = useRef<THREE.Group>(null); useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.3; });
  return <group>
    <Box c={l.c} p={[0, 0.9, -0.3]} s={[l.w, 1.8, l.d - 0.6]} /><mesh material={G('#8fd8ff', 0.5)} position={[0, 1.3, -0.3]} rotation={[0, 0, Math.PI / 2]} scale={[0.75, 1, 1]}><cylinderGeometry args={[1.25, 1.25, l.w * 0.96, 24]} /></mesh><Box c="#ffffff" p={[0, 0.85, l.d / 2 - 0.4]} s={[1.8, 1.7, 0.5]} /><Door z={l.d / 2 - 0.12} />
    <Live><group position={[0, 3.4, -0.3]}><group ref={g}><Ball c="#1f6fd6" s={1.1} />{[[0.5, 0.5, 0.75, 0.5], [-0.8, 0.2, 0.6, 0.45], [0.2, -0.5, -0.9, 0.5], [-0.5, 0.7, -0.6, 0.42], [0.9, -0.3, -0.35, 0.4]].map(([x, y, z, s], i) => <Ball key={i} c="#5fd06a" p={[x * 0.92, y * 0.92, z * 0.92]} s={s} />)}</group></group></Live>{name(l, 5.2)}
  </group>;
};
const Tomorrow: React.FC<L> = ({ l }) => (
  <group>
    <Disc c="#6fd0f0" p={[0, 0.05, 0.4]} s={3} /><Box c="#ffffff" p={[0, 0.9, 0]} s={[2.6, 1.5, 2.2]} />{[-1, 0, 1].map((k) => <Box key={k} c="#8fd8ff" p={[k * 0.85, 0.95, 1.11]} s={[0.6, 0.9, 0.03]} />)}<Door z={l.d / 2 - 0.36} />
    <Box c="#ffffff" p={[0, 1.95, 0.2]} r={[0.05, 0, 0]} s={[2.2, 0.35, 4.6]} />{Array.from({ length: 9 }, (_, i) => <Box key={i} c="#f4f8ff" p={[0, 2.25 + Math.sin(i * 0.8) * 0.12, -1.8 + i * 0.5]} r={[0, 0, 0]} s={[3.8 - Math.abs(i - 4) * 0.3, 0.07, 0.24]} />)}{name(l, 3.6)}
  </group>
);
const Aquarium: React.FC<L> = ({ l }) => (
  <group>
    <Box c={l.c} p={[0, l.h / 2, 0]} s={[l.w, l.h, l.d]} />{[0, 1, 2, 3, 4, 5].map((i) => <Ball key={i} c="#ffffff" p={[-l.w / 2 + 0.32 + i * 0.63, l.h, l.d / 2]} s={[0.33, 0.3, 0.2]} />)}<Box c="#0b5a9a" p={[-1.2, 1.1, l.d / 2 + 0.03]} s={[1, 1.2, 0.05]} /><Box c="#0b5a9a" p={[1.2, 1.1, l.d / 2 + 0.03]} s={[1, 1.2, 0.05]} /><Door z={l.d / 2} />
    <group position={[0, l.h + 0.9, 0]} rotation={[0, Math.PI / 2, 0]}><Ball c="#ff8a2a" s={[0.3, 0.6, 1]} />{[-0.35, 0.3].map((z) => <Cyl key={z} c="#ffffff" p={[0, 0, z]} r={[Math.PI / 2, 0, 0]} s={[0.56, 0.58, 0.16]} n={18} />)}<Cone c="#ff8a2a" p={[0, 0, -1.2]} r={[1.57, 0, 0]} s={[0.5, 0.7]} n={4} />{[-1, 1].map((s) => <Ball key={s} c="#1d1d2a" p={[s * 0.24, 0.18, 0.68]} s={0.1} />)}</group>{name(l, l.h + 2.4)}
  </group>
);
/** the Gateway Arch: a real arch shape (as wide as it is tall), with the museum's door under it */
const Arch: React.FC<L> = ({ l }) => {
  const geo = useMemo(() => { const H = l.h, W = l.h * 0.5, pts = Array.from({ length: 41 }, (_, i) => { const t = -1 + i / 20, a = 2.2; return new THREE.Vector3(t * W, H * (1 - (Math.cosh(a * t) - 1) / (Math.cosh(a) - 1)), 0); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.32, 3); }, [l.h]);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e4ecf6', metalness: 0.7, roughness: 0.18, emissive: '#7f94b0', emissiveIntensity: 0.25, flatShading: true }), []);
  return <group><Disc c="#8fd06a" p={[0, 0.03, 0]} s={4.6} /><mesh geometry={geo} material={steel} /><Box c="#c9d2e0" p={[0, 0.6, 0]} s={[3, 1.2, l.d - 0.2]} /><Box c="#8fd8ff" p={[0, 0.7, l.d / 2 - 0.08]} s={[2.6, 0.7, 0.04]} /><Door z={l.d / 2 - 0.06} />{name(l, l.h + 1)}</group>;
};
/** Ellis Island: red brick with white stone, big arched windows and four copper-topped towers */
const Ellis: React.FC<L> = ({ l }) => (
  <group>
    <Box c={l.c} p={[0, 1.2, 0]} s={[l.w, 2.4, l.d]} /><Box c={l.c2!} p={[0, 2.45, 0]} s={[l.w + 0.12, 0.16, l.d + 0.12]} /><Box c={l.c} p={[0, 2.9, 0]} s={[l.w * 0.6, 0.9, l.d * 0.8]} />
    {[-1.35, 1.35].map((x) => <group key={x}><Box c="#fff6e0" p={[x, 1.2, l.d / 2 + 0.02]} s={[1, 1.5, 0.05]} /><Box c="#7fb8e0" p={[x, 1.15, l.d / 2 + 0.05]} s={[0.76, 1.25, 0.04]} /></group>)}<Door z={l.d / 2} />
    {four(l.w * 0.32, l.d * 0.38).map(([x, z], i) => <group key={i} position={[x, 2.5, z]}><Box c={l.c2!} p={[0, 0.7, 0]} s={[0.55, 1.4, 0.55]} /><Ball c="#5fc9a8" p={[0, 1.4, 0]} s={[0.36, 0.4, 0.36]} /><Cone c="#5fc9a8" p={[0, 1.95, 0]} s={[0.08, 0.5]} n={6} /></group>)}
    <Cyl c="#ffffff" p={[2.9, 1.7, 1.4]} s={[0.03, 0.04, 3.4]} n={5} /><Box c="#c8102e" p={[3.35, 3.1, 1.4]} s={[0.85, 0.5, 0.03]} /><Box c="#1f3a8a" p={[3.1, 3.22, 1.42]} s={[0.36, 0.26, 0.02]} />{name(l, 5.6)}
  </group>
);
/** the Statue of Liberty: a star-shaped fort, a tall stone pedestal, and Lady Liberty holding up her torch */
const Liberty: React.FC<L> = ({ l }) => {
  const flame = useRef<THREE.Group>(null); useFrame(({ clock }) => { flame.current?.scale.set(1, 1 + Math.sin(clock.elapsedTime * 12) * 0.12, 1); });
  const g = l.c, robe = useMemo(() => new THREE.LatheGeometry([[0.98, 0], [0.86, 0.5], [0.78, 1.4], [0.7, 2.4], [0.62, 2.9], [0.3, 3.15], [0.2, 3.3]].map(([x, y]) => new THREE.Vector2(x, y)), 18), []);
  return <group>
    {[0, 1].map((k) => <mesh key={k} material={M('#cbbd9a')} position={[0, 0.3, 0]} rotation={[0, (k * Math.PI) / 4, 0]}><boxGeometry args={[3.7, 0.6, 3.7]} /></mesh>)}<Box c={l.c2!} p={[0, 1.5, 0]} s={[2, 1.9, 2]} /><Box c="#b3a27e" p={[0, 2.5, 0]} s={[2.25, 0.25, 2.25]} /><Box c={l.c2!} p={[0, 3.2, 0]} s={[1.65, 1.2, 1.65]} /><Box c="#b3a27e" p={[0, 3.85, 0]} s={[2, 0.2, 2]} /><Door z={1.86} />
    <group position={[0, 3.95, 0]}><mesh material={M(g)} geometry={robe} />{[0, 1, 2, 3, 4, 5].map((i) => <group key={i} rotation={[0, i * 1.05, 0]}><Box c="#54b898" p={[0, 1.3, 0.8]} r={[-0.08, 0, 0.12]} s={[0.1, 2.5, 0.1]} /></group>)}
      <Cyl c={g} p={[0, 3.35, 0]} s={[0.17, 0.2, 0.3]} /><Ball c={g} p={[0, 3.72, 0]} s={[0.32, 0.38, 0.34]} /><Cyl c={g} p={[0, 3.95, 0]} s={[0.4, 0.37, 0.16]} n={16} />{Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.42; return <group key={i} position={[0, 4, 0]} rotation={[0, 0, -a]}><Cone c={g} p={[0, 0.62, 0]} s={[0.06, 0.6]} n={5} /></group>; })}
      <Cyl c={g} p={[-0.78, 3.7, 0.1]} r={[0, 0, 0.32]} s={[0.13, 0.2, 1.9]} n={9} /><Cyl c="#d9b56a" p={[-1.08, 4.75, 0.1]} s={[0.26, 0.1, 0.42]} />
      <Live><group ref={flame} position={[-1.08, 4.95, 0.1]}><Cone c="#ffb23f" g={2.6} p={[0, 0.3, 0]} s={[0.2, 0.62]} /></group></Live>
      <Cyl c={g} p={[0.62, 2.5, 0.3]} r={[0.5, 0, -0.5]} s={[0.13, 0.2, 1]} n={9} /><Box c="#4aa888" p={[0.72, 2.35, 0.68]} r={[0.25, 0.2, -0.25]} s={[0.5, 0.75, 0.14]} /></group>
    {name(l, 10.4)}
  </group>;
};
/** the science base, opera house and others keep their own look in EarthCities */
export const WALK_IN: Partial<Record<NonNullable<CityLot['look']>, React.FC<L>>> = {
  empire: Empire, jpl: Jpl, tarpits: TarPits, greenwich: Greenwich, globe: Globe, tomorrow: Tomorrow, aquarium: Aquarium, arch: Arch, immigration: Ellis, statue: Liberty,
  museum: ({ l }) => <Museum l={l}><Dino p={[l.w / 2 + 0.9, 0, 0.7]} r={0.3} s={0.8} /></Museum>,
};
