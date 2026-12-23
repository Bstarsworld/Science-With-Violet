// The famous places out in the open: the sights along the highway from New York to Los Angeles, wonders on the other
// continents, and the islands you can sail to. (Their names and facts are in data/surfaces.ts.)
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Ball, Box, Cone, Cyl, Disc, Live, M, Title, type V3 } from './earthKit';
import { Label } from './Label';

const four = (x: number, z: number): [number, number][] => [[-x, -z], [x, -z], [-x, z], [x, z]];
const Palm: React.FC<{ p?: V3; s?: number }> = ({ p, s = 1 }) => <group position={p} scale={s}><Cyl c="#b07a4a" p={[0.1, 1.4, 0]} r={[0, 0, -0.08]} s={[0.08, 0.14, 2.8]} n={7} />{[0, 1, 2, 3, 4, 5].map((i) => <group key={i} position={[0.22, 2.8, 0]} rotation={[0, i * 1.05, 0]}><Cone c="#2fb84f" p={[0.6, -0.1, 0]} r={[0, 0, -1.9]} s={[0.18, 1.4]} n={4} /></group>)}</group>;
/** a four-legged animal from simple shapes */
const Beast: React.FC<{ c: string; p?: V3; r?: number; s?: number; neck?: number; leg?: number; children?: React.ReactNode }> = ({ c, p, r = 0, s = 1, neck = 0.3, leg = 0.5, children }) => (
  <group position={p} rotation={[0, r, 0]} scale={s}>
    <Ball c={c} p={[0, leg + 0.35, 0]} s={[0.35, 0.36, 0.7]} />{four(0.2, 0.42).map(([x, z], i) => <Cyl key={i} c={c} p={[x, leg / 2, z]} s={[0.08, 0.07, leg]} n={6} />)}
    <Cyl c={c} p={[0, leg + 0.45 + neck / 2, 0.6 + neck * 0.12]} r={[0.25, 0, 0]} s={[0.1, 0.16, neck + 0.2]} n={7} /><Ball c={c} p={[0, leg + 0.6 + neck, 0.75 + neck * 0.24]} s={[0.15, 0.15, 0.27]} />
    {children}
  </group>
);

const Farm: React.FC = () => (
  <group>
    <Box c="#c8322a" p={[0, 1.3, 0]} s={[3.6, 2.6, 4]} /><mesh material={M('#7a5a48')} position={[0, 2.6, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.62, 1, 1]}><cylinderGeometry args={[2.05, 2.05, 4.2, 5, 1]} /></mesh>
    <Box c="#ffffff" p={[0, 1, 2.02]} s={[1.6, 2, 0.06]} /><Box c="#c8322a" p={[0, 1, 2.05]} s={[1.35, 1.75, 0.05]} />{[-1, 1].map((s) => <Box key={s} c="#ffffff" p={[0, 1, 2.09]} r={[0, 0, s * 0.9]} s={[0.12, 2, 0.03]} />)}
    <Cyl c="#d8dde8" p={[2.8, 2.1, -1]} s={[0.8, 0.8, 4.2]} n={16} /><Ball c="#9aa6b8" p={[2.8, 4.2, -1]} s={0.8} half />
    {[[-3, 1.5], [-3.6, 0.4], [-2.9, 2.7]].map(([x, z], i) => <Cyl key={i} c="#e8c14a" p={[x, 0.45, z]} r={[Math.PI / 2, 0, i]} s={[0.45, 0.45, 0.8]} n={14} />)}
    {[[3.2, 2.4, 0.6], [4.3, 1.2, 2.2]].map(([x, z, r], i) => <Beast key={i} c="#ffffff" p={[x, 0, z]} r={r}><Ball c="#2a2a2a" p={[0.12, 1, 0.1]} s={[0.26, 0.22, 0.3]} /><Ball c="#ffb3c8" p={[0, 1.08, 1.0]} s={[0.1, 0.09, 0.08]} /></Beast>)}
    {[0, 1, 2, 3].flatMap((i) => [0, 1, 2, 3, 4].map((j) => <Cone key={`${i}${j}`} c="#6fae3a" p={[-5.2 + i * 0.7, 0.55, -3 + j * 0.8]} s={[0.2, 1.1]} n={5} />))}
    <Title y={5.6}>🐄 Pennsylvania farm country</Title>
  </group>
);
const mirror = new THREE.MeshStandardMaterial({ color: '#dfeaf6', metalness: 0.75, roughness: 0.08, emissive: '#6f9fd0', emissiveIntensity: 0.28 });
const Bean: React.FC = () => {
  const geo = useMemo(() => { const g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setY(i, y < 0 ? y * 0.75 + (1 - x * x) * 0.85 : y); } g.computeVertexNormals(); return g; }, []);
  return (
    <group>
      <Disc c="#c9ccd4" p={[0, 0.03, 0]} s={3.6} /><mesh geometry={geo} material={mirror} position={[0, 0.95, 0.6]} scale={[2.3, 1.25, 1.2]} />
      {([[-3.6, 9, '#2a2d38', 1.6], [-1.3, 6.5, '#8fb4d8', 1.7], [1.1, 7.6, '#c9b08a', 1.5], [3.4, 5.4, '#a7c4e8', 1.8]] as const).map(([x, h, c, w], i) => <group key={i} position={[x, 0, -3.2]}><Box c={c} p={[0, h / 2, 0]} s={[w, h, w]} />{i === 0 && <><Box c={c} p={[0, h + 0.8, 0]} s={[w * 0.55, 1.6, w * 0.55]} />{[-0.25, 0.25].map((q) => <Cyl key={q} c="#ffffff" p={[q, h + 2.4, 0]} s={[0.04, 0.06, 1.8]} n={5} />)}</>}{Array.from({ length: Math.floor(h) }, (_, k) => <Box key={k} c="#fff3b0" g={0.7} p={[0, 0.7 + k, w / 2 + 0.01]} s={[w * 0.75, 0.3, 0.02]} />)}</group>)}
      <Title y={3.4}>🫘 Chicago: The Bean</Title>
    </group>
  );
};
const Whale: React.FC = () => (
  <group>
    <Disc c="#3f9fd8" p={[0, 0.04, 0.4]} s={4.2} />
    <Ball c="#3b8fe0" p={[0, 1.1, -0.2]} s={[1.5, 1.35, 2.7]} /><Ball c="#ffffff" p={[0, 0.75, 0.25]} s={[1.38, 0.95, 2.45]} />
    <Box c="#ff5f7a" p={[0, 0.95, 2.35]} s={[1.5, 0.16, 0.5]} />{[-1, 1].map((s) => <group key={s}><Ball c="#ffffff" p={[s * 1.02, 1.75, 1.45]} s={0.24} /><Ball c="#1d1d2a" p={[s * 1.12, 1.78, 1.6]} s={0.12} /><Box c="#3b8fe0" p={[s * 1.75, 0.65, 0.4]} r={[0, 0, s * -0.4]} s={[1.1, 0.14, 0.7]} /><Box c="#3b8fe0" p={[s * 0.6, 2.35, -3.2]} r={[0.5, s * 0.5, 0]} s={[1.1, 0.16, 0.7]} /></group>)}
    <Cyl c="#3b8fe0" p={[0, 1.6, -2.7]} r={[-0.8, 0, 0]} s={[0.35, 0.8, 1.8]} /><Box c="#1f5fd6" p={[0, 2.75, 0.3]} s={[0.9, 0.55, 0.9]} />
    <Title y={4.2}>🐳 The Blue Whale of Catoosa</Title>
  </group>
);
const CARS = ['#ff5fa2', '#46c2ff', '#ffd23f', '#7bdc5a', '#b07cff', '#ff7a3d', '#3ee0b5', '#e8452c', '#1f8fd6', '#ffb3d1'];
const Cadillacs: React.FC = () => (
  <group>
    {CARS.map((c, i) => <group key={c} position={[-5.4 + i * 1.2, 0.75, 0]} rotation={[-0.95, 0, 0]}><Box c={c} p={[0, 0, 0]} s={[0.8, 0.45, 2.7]} /><Box c={CARS[(i + 3) % 10]} p={[0, 0.35, 0.1]} s={[0.68, 0.35, 1.1]} />{[-1, 1].map((s) => <React.Fragment key={s}><Box c={c} p={[s * 0.36, 0.36, -1.1]} s={[0.07, 0.4, 0.7]} /><Cyl c="#22222c" p={[s * 0.4, -0.22, -0.8]} r={[0, 0, Math.PI / 2]} s={[0.24, 0.24, 0.12]} /></React.Fragment>)}</group>)}
    <Title y={3.6}>🚗 Cadillac Ranch, Texas</Title>
  </group>
);
const Petrified: React.FC = () => (
  <group>
    {([[0, 0, 0.3, 0.55, 3.4], [2, 1.3, 1.2, 0.4, 2.2], [-2.2, 0.9, -0.5, 0.45, 2.6], [1.2, -1.7, 2.3, 0.5, 2.4], [-1.4, -1.8, 0.9, 0.35, 1.8]] as const).map(([x, z, r, w, l], i) => <group key={i} position={[x, w * 0.9, z]} rotation={[0, r, Math.PI / 2]}><Cyl c="#8a5a48" s={[w, w, l]} n={10} />{[-1, 1].map((s) => <group key={s}><Cyl c="#d8563a" p={[0, s * (l / 2 + 0.01), 0]} s={[w * 0.9, w * 0.9, 0.03]} /><Cyl c="#f0c04a" p={[0, s * (l / 2 + 0.03), 0]} s={[w * 0.6, w * 0.6, 0.03]} /><Cyl c="#b07cff" p={[0, s * (l / 2 + 0.05), 0]} s={[w * 0.3, w * 0.3, 0.03]} /></group>)}</group>)}
    <Title y={2.6}>🪨 Petrified Forest, Arizona</Title>
  </group>
);
const Wigwams: React.FC = () => (
  <group>
    {[[-3.4, 0.4], [0, -0.6], [3.4, 0.4]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Cone c="#fff6e8" p={[0, 1.7, 0]} s={[1.4, 3.4]} n={18} /><Cyl c="#d8322a" p={[0, 1.55, 0]} s={[0.72, 0.8, 0.18]} n={18} /><Box c="#7a4a2a" p={[0, 0.6, 1.12]} r={[-0.35, 0, 0]} s={[0.6, 1.15, 0.1]} />{[-0.1, 0.1].map((q) => <Cyl key={q} c="#8a5a3a" p={[q, 3.5, 0]} r={[0, 0, q * 5]} s={[0.03, 0.03, 0.7]} n={5} />)}</group>)}
    <group position={[5.6, 0, 1.6]}><Cyl c="#5a5a6a" p={[0, 1.6, 0]} s={[0.08, 0.08, 3.2]} n={6} /><Box c="#ffd23f" p={[0, 3, 0]} s={[2.4, 1, 0.12]} /><Label position={[0, 3, 0.08]} fontSize={0.26} color="#c8102e">SLEEP IN A WIGWAM!</Label></group>
    <Title y={4.6}>⛺ Wigwam Motel, Arizona</Title>
  </group>
);
const Crater: React.FC = () => {
  const geo = useMemo(() => new THREE.LatheGeometry([[7, 0], [6, 0.7], [5.2, 1.45], [4.7, 1.5], [3.8, 0.8], [2.4, 0.18], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 36), []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b8794a', roughness: 1, side: THREE.DoubleSide, flatShading: true }), []);
  return <group scale={[0.75, 0.9, 0.75]}><mesh geometry={geo} material={m} />{[[5.6, 1.1], [2, 5.4], [-4.8, 2.6], [-3, -4.6], [4.2, -3.6]].map(([x, z], i) => <Ball key={i} c="#9a6238" p={[x, 1.1, z]} s={[0.5, 0.4, 0.45]} />)}<Ball c="#4a4048" p={[0.4, 0.3, 0.2]} s={[0.45, 0.35, 0.4]} /><Title y={3.4}>☄️ Meteor Crater, Arizona</Title></group>;
};
const LAYERS = ['#8a4a3a', '#c8643a', '#e0956a', '#b85238', '#eebf8f', '#d07a4c'];
const Canyon: React.FC = () => (
  <group>
    <Box c="#3f9fc8" p={[0, 0.05, 0]} s={[13, 0.08, 1.6]} />
    {([[-4.4, -2.9, 4, 3], [0, -3.4, 4.4, 3.4], [4.4, -2.8, 4, 2.8], [-4.8, 2.9, 3, 2.6], [4.6, 3, 3.2, 2.4]] as const).map(([x, z, w, d], i) => <group key={i} position={[x, 0, z]}>{LAYERS.slice(0, i > 2 ? 4 : 6).map((c, k) => <Box key={k} c={c} p={[0, 0.35 + k * 0.62, 0]} s={[w - k * 0.42 + (k % 2) * 0.25, 0.64, d - k * 0.32 + (k % 2) * 0.2]} />)}</group>)}
    <Title y={5.2}>🏜️ The Grand Canyon</Title>
  </group>
);
const Stonehenge: React.FC = () => (
  <group>
    {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return i === 4 ? null : <group key={i} position={[Math.sin(a) * 3.2, 0, Math.cos(a) * 3.2]} rotation={[0, a, 0]}><Box c="#9aa0a6" p={[0, 1.05, 0]} s={[0.8, 2.1, 0.45]} />{i % 2 === 0 && i !== 10 && <group position={[0.8, 0, -0.2]} rotation={[0, 0.26, 0]}><Box c="#b0b5ba" p={[0, 2.28, 0]} s={[2, 0.36, 0.5]} /></group>}</group>; })}
    {[-1, 1].map((s) => <Box key={s} c="#8a9096" p={[s * 0.6, 1.4, 0]} s={[0.6, 2.8, 0.45]} />)}<Box c="#a8adb2" p={[0, 3, 0]} s={[2, 0.4, 0.55]} />
    <Title y={4.4}>🪨 Stonehenge</Title>
  </group>
);
const Eiffel: React.FC = () => (
  <group>
    <Disc c="#9fd87a" p={[0, 0.03, 0]} s={4.4} />
    {four(1.75, 1.75).map(([x, z], i) => <mesh key={i} material={M('#8a6a4a')} position={[x * 0.77, 1.7, z * 0.77]} rotation={[Math.sign(z) * -0.24, 0, Math.sign(x) * 0.24]}><boxGeometry args={[0.55, 3.6, 0.55]} /></mesh>)}
    <Box c="#a07a54" p={[0, 3.4, 0]} s={[2.5, 0.3, 2.5]} /><mesh material={M('#8a6a4a')} position={[0, 5, 0]} rotation={[0, Math.PI / 4, 0]}><cylinderGeometry args={[0.7, 1.4, 3.1, 4]} /></mesh>
    <Box c="#a07a54" p={[0, 6.55, 0]} s={[1.35, 0.25, 1.35]} /><mesh material={M('#8a6a4a')} position={[0, 9, 0]} rotation={[0, Math.PI / 4, 0]}><cylinderGeometry args={[0.16, 0.68, 4.8, 4]} /></mesh>
    <Box c="#a07a54" p={[0, 11.45, 0]} s={[0.5, 0.3, 0.5]} /><Cyl c="#8a6a4a" p={[0, 12.2, 0]} s={[0.03, 0.07, 1.4]} n={6} /><Ball c="#ffd23f" g={2} p={[0, 12.95, 0]} s={0.12} />
    <Title y={13.8}>🗼 Eiffel Tower, Paris</Title>
  </group>
);
const GreatWall: React.FC = () => (
  <group>
    {Array.from({ length: 13 }, (_, i) => { const x = -7.8 + i * 1.3, h = 1.5 + Math.sin(i * 0.7) * 0.5, z = Math.sin(i * 0.45) * 0.9; return <group key={i} position={[x, 0, z]}><Box c="#b8a486" p={[0, h / 2, 0]} s={[1.36, h, 1.3]} />{[-0.35, 0.35].flatMap((q) => [-0.58, 0.58].map((w) => <Box key={`${q}${w}`} c="#a08c6e" p={[q, h + 0.15, w]} s={[0.36, 0.3, 0.14]} />))}{i % 4 === 2 && <><Box c="#c4b192" p={[0, h + 0.8, 0]} s={[1.7, 1.9, 1.8]} /><Box c="#8a765a" p={[0, h + 1.85, 0]} s={[2, 0.25, 2.1]} /><Box c="#3a2f26" p={[0, h + 0.8, 0.91]} s={[0.4, 0.6, 0.03]} /></>}</group>; })}
    <Title y={5}>🧱 The Great Wall of China</Title>
  </group>
);
const Taj: React.FC = () => (
  <group>
    <Box c="#f0e8dc" p={[0, 0.25, -0.6]} s={[6, 0.5, 5]} /><Box c="#ffffff" p={[0, 1.7, -0.6]} s={[3.2, 2.4, 3.2]} />
    <Box c="#cfd8e4" p={[0, 1.5, 1.02]} s={[1, 1.8, 0.05]} />{[-1.1, 1.1].map((x) => <Box key={x} c="#cfd8e4" p={[x, 1.5, 1.02]} s={[0.55, 1.1, 0.05]} />)}
    <Cyl c="#ffffff" p={[0, 3.2, -0.6]} s={[0.9, 0.95, 0.7]} n={20} /><Ball c="#ffffff" p={[0, 4.1, -0.6]} s={[1.2, 1.15, 1.2]} /><Cone c="#ffffff" p={[0, 5.45, -0.6]} s={[0.45, 0.8]} /><Cyl c="#d9b56a" p={[0, 6.1, -0.6]} s={[0.02, 0.05, 0.7]} n={5} />
    {four(1.15, 1.15).map(([x, z], i) => <Ball key={i} c="#ffffff" p={[x, 3.1, z - 0.6]} s={[0.4, 0.5, 0.4]} />)}
    {four(2.7, 2.2).map(([x, z], i) => <group key={i} position={[x, 0.5, z - 0.6]}><Cyl c="#ffffff" p={[0, 2, 0]} s={[0.17, 0.24, 4]} /><Ball c="#ffffff" p={[0, 4.15, 0]} s={0.25} /></group>)}
    <Box c="#46b0e0" p={[0, 0.04, 4.2]} s={[1.2, 0.06, 4]} />{[-1.1, 1.1].flatMap((x) => [2.8, 4.2, 5.6].map((z) => <Cone key={`${x}${z}`} c="#2f8a4a" p={[x, 0.6, z]} s={[0.24, 1.2]} n={7} />))}
    <Title y={7.2}>🕌 Taj Mahal, India</Title>
  </group>
);
const Safari: React.FC = () => (
  <group>
    {[[-2.6, -1.4, 0.4], [-3.4, 0.6, 1.4]].map(([x, z, r], i) => <Beast key={i} c="#e8b04a" p={[x, 0, z]} r={r} s={1.15} neck={1.9} leg={1.4}>{[[0.28, 1.9, 0.2], [0.3, 1.7, -0.3], [-0.3, 1.8, 0], [0, 2.6, 0.75], [0, 3.1, 0.88]].map((q, k) => <Ball key={k} c="#9a5a2a" p={q as V3} s={0.13} />)}{[-0.07, 0.07].map((q) => <Cyl key={q} c="#9a5a2a" p={[q, 4, 1.15]} s={[0.03, 0.03, 0.25]} n={5} />)}</Beast>)}
    <group position={[2.4, 0, -0.6]} rotation={[0, -0.7, 0]} scale={1.2}><Ball c="#8a909c" p={[0, 1.25, 0]} s={[0.8, 0.8, 1.15]} />{four(0.45, 0.6).map(([x, z], i) => <Cyl key={i} c="#7f8591" p={[x, 0.4, z]} s={[0.24, 0.24, 0.9]} n={8} />)}<Ball c="#8a909c" p={[0, 1.6, 1.25]} s={[0.5, 0.55, 0.5]} />{[-1, 1].map((s) => <React.Fragment key={s}><Ball c="#9aa0ac" p={[s * 0.68, 1.65, 1.1]} s={[0.42, 0.5, 0.08]} /><Cone c="#fffbe8" p={[s * 0.25, 1.1, 1.75]} r={[2, 0, 0]} s={[0.07, 0.6]} n={7} /></React.Fragment>)}<Cyl c="#8a909c" p={[0, 0.95, 1.72]} r={[-0.15, 0, 0]} s={[0.17, 0.09, 1.3]} n={8} /></group>
    {[[0.2, 2, 2.3], [1.4, 2.8, 2.8]].map(([x, z, r], i) => <Beast key={i} c="#ffffff" p={[x, 0, z]} r={r} neck={0.45} leg={0.6}>{[-0.4, -0.15, 0.1, 0.35].map((q) => <Cyl key={q} c="#1d1d24" p={[0, 0.95, q]} r={[Math.PI / 2, 0, 0]} s={[0.355, 0.355, 0.09]} n={14} />)}</Beast>)}
    {[[-0.6, -3], [4, 2.2]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><Cyl c="#7a5232" p={[0, 1.4, 0]} r={[0, 0, 0.12]} s={[0.12, 0.18, 2.8]} n={7} /><Ball c="#6aa84a" p={[-0.2, 2.9, 0]} s={[1.8, 0.4, 1.6]} /></group>)}
    <Title y={5.8}>🦒 African savanna</Title>
  </group>
);
/** Hawaii: a volcano with glowing lava, palm trees and a surfboard */
const Hawaii: React.FC = () => (
  <group>
    <Cyl c="#5a4238" p={[0, 1.7, 0]} s={[0.8, 4, 3.4]} n={18} /><Disc c="#ff5a1a" g={2.2} p={[0, 3.42, 0]} s={0.75} />{[0.4, 2.3, 4.4].map((a) => <Box key={a} c="#ff7a1a" g={1.6} p={[Math.sin(a) * 2.35, 1.75, Math.cos(a) * 2.35]} r={[0, a, 0]} s={[0.26, 0.1, 0.1]} />)}
    {[0.4, 2.3, 4.4].map((a) => <group key={'l' + a} rotation={[0, a, 0]}><Box c="#ff7a1a" g={1.6} p={[0, 1.78, 2.4]} r={[0.756, 0, 0]} s={[0.26, 0.08, 4.4]} /></group>)}
    <Palm p={[4.6, 0, 1.4]} /><Palm p={[-4.4, 0, 2]} s={0.9} /><Palm p={[1.6, 0, 4.9]} s={1.1} /><Ball c="#ffd23f" p={[3, 0.9, 4.4]} s={[0.3, 0.95, 0.07]} />
    <Title y={5.6}>🌺 Hawaii</Title>
  </group>
);
/** Galápagos: giant tortoises, and iguanas sunning on black lava rock */
const Tortoise: React.FC<{ p: V3; r: number; s: number }> = ({ p, r, s }) => <group position={p} rotation={[0, r, 0]} scale={s}><Ball c="#5a5a3a" p={[0, 0.4, 0]} s={[0.8, 0.75, 1]} half /><Ball c="#7a7a4a" p={[0, 0.42, 0]} s={[0.86, 0.16, 1.06]} />{four(0.6, 0.6).map(([x, z], i) => <Cyl key={i} c="#8a8a5a" p={[x, 0.22, z]} s={[0.18, 0.2, 0.45]} n={8} />)}<Cyl c="#8a8a5a" p={[0, 0.75, 1.1]} r={[0.6, 0, 0]} s={[0.12, 0.16, 0.7]} n={8} /><Ball c="#8a8a5a" p={[0, 1.05, 1.35]} s={[0.17, 0.16, 0.24]} /></group>;
const Galapagos: React.FC = () => (
  <group>
    <Tortoise p={[0, 0, 0]} r={0.5} s={1.4} /><Tortoise p={[2.6, 0, 1.6]} r={2.4} s={0.8} /><Tortoise p={[-2.4, 0, 1.4]} r={-0.8} s={1} />
    {[[2.6, -1.8, 1.1], [-2.4, -2, 0.9], [0.4, -2.8, 1.3]].map(([x, z, s], i) => <group key={i} position={[x, 0, z]}><Ball c="#2e2a30" p={[0, 0.25, 0]} s={[s, s * 0.6, s * 0.8]} /><group position={[0, s * 0.6 + 0.3, 0]} rotation={[0, i * 2, 0]}><Ball c="#4a5a4a" s={[0.14, 0.12, 0.5]} /><Ball c="#5a6a5a" p={[0, 0.08, 0.5]} s={[0.12, 0.11, 0.16]} />{[-0.25, 0, 0.25].map((q) => <Cone key={q} c="#c8563a" p={[0, 0.17, q]} s={[0.05, 0.16]} n={4} />)}</group></group>)}
    <Title y={3.4}>🐢 Galápagos Islands</Title>
  </group>
);
/** Iceland: a geyser that shoots up every few seconds, and a warm blue pool */
const Iceland: React.FC = () => {
  const jet = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = (clock.elapsedTime % 9) / 9, h = t < 0.35 ? Math.sin((t / 0.35) * Math.PI) : 0; if (jet.current) { jet.current.scale.set(0.6 + h * 0.5, Math.max(0.03, h), 0.6 + h * 0.5); jet.current.visible = h > 0.02; } });
  return (
    <group>
      <Disc c="#c8b89a" p={[0, 0.04, 0]} s={2.4} /><Disc c="#5ad0e8" p={[0, 0.07, 0]} s={1.2} /><Disc c="#7fe8f0" p={[3.6, 0.05, 1.6]} s={1.7} />
      {[[-3, -2, 1.6], [3.4, -2.6, 1.9], [-4, 1.6, 1.2]].map(([x, z, s], i) => <group key={i}><Cone c="#5a626e" p={[x, s * 0.8, z]} s={[s, s * 1.6]} n={7} /><Cone c="#ffffff" p={[x, s * 1.36, z]} s={[s * 0.36, s * 0.56]} n={7} /></group>)}
      <Live><group ref={jet}><Cyl c="#e8faff" g={0.5} p={[0, 3, 0]} s={[0.55, 0.22, 6]} />{[[0, 6.1, 0, 1], [0.6, 5.7, 0.2, 0.7], [-0.6, 5.6, -0.2, 0.75]].map(([x, y, z, s], i) => <Ball key={i} c="#ffffff" p={[x, y, z]} s={s} />)}</group></Live>
      <Title y={4}>♨️ Iceland’s geyser</Title>
    </group>
  );
};
/** Madagascar: baobab trees with fat trunks, and ring-tailed lemurs */
const Madagascar: React.FC = () => (
  <group>
    {[[0, -1.4, 1.2], [3, 0.4, 1], [-3, 0.2, 1.05], [1.6, -4, 0.9]].map(([x, z, s], i) => <group key={i} position={[x, 0, z]} scale={s}><Cyl c="#c89a78" p={[0, 2, 0]} s={[0.55, 0.8, 4]} n={12} />{[0, 1.25, 2.5, 3.75, 5].map((a) => <group key={a} rotation={[0, a, 0]}><Cyl c="#c89a78" p={[0.6, 4.2, 0]} r={[0, 0, -1.1]} s={[0.07, 0.14, 1.2]} n={6} /><Ball c="#5fae4a" p={[1.15, 4.55, 0]} s={[0.55, 0.25, 0.55]} /></group>)}</group>)}
    {[[0.8, 1.6, 0.4], [-0.9, 2, -0.5], [0, 2.8, 0]].map(([x, z, r], i) => <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}><Ball c="#9aa0a8" p={[0, 0.4, 0]} s={[0.22, 0.34, 0.24]} /><Ball c="#ffffff" p={[0, 0.85, 0.05]} s={0.18} /><Ball c="#1d1d24" p={[0, 0.82, 0.2]} s={0.07} />{[0, 1, 2, 3, 4, 5].map((k) => <Cyl key={k} c={k % 2 ? '#ffffff' : '#1d1d24'} p={[0, 0.35 + k * 0.18, -0.3 - Math.sin(k * 0.5) * 0.12]} s={[0.07, 0.07, 0.18]} n={7} />)}</group>)}
    <Title y={6.6}>🐒 Madagascar</Title>
  </group>
);

export const OUTDOOR: Record<string, React.FC> = {
  farm: Farm, bean: Bean, whale: Whale, cadillac: Cadillacs, petrified: Petrified, wigwam: Wigwams, crater: Crater, canyon: Canyon,
  stonehenge: Stonehenge, eiffel: Eiffel, greatwall: GreatWall, taj: Taj, safari: Safari, hawaii: Hawaii, galapagos: Galapagos, iceland: Iceland, madagascar: Madagascar,
};
