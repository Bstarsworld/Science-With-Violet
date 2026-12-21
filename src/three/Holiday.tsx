// Holiday decorations for Violet Town on Earth: lights on every shop, a big centerpiece in the town square,
// little decorations around town, falling snow or confetti, and fireworks. Which holiday it is comes from
// data/holidays.ts (it changes by itself with the date).
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Sparkles } from '@react-three/drei';
import { Label } from './Label';
import { candy } from './Toys';
import { OnGround, townPoint, buildingPoint, BUILDINGS, TR, HOLI_POINT } from './Town';
import { type Holiday, type HolidayId, useNow, newYearAt } from '../data/holidays';

type Prop = 'present' | 'cane' | 'snowman' | 'balloon' | 'heart' | 'egg' | 'flower' | 'pumpkin' | 'jack' | 'lantern' | 'diya' | 'clover' | 'gold' | 'star' | 'pie';
type Kit = { lights: string[]; props: Prop[]; fall?: string[]; fireworks?: string[]; snow?: boolean };
const PARTY = ['#ffd23f', '#ff5fa2', '#46c2ff', '#7bdc5a', '#b07cff', '#ffffff'];
const KIT: Record<HolidayId, Kit> = {
  xmas: { lights: ['#ff3b3b', '#3ee07a', '#ffd23f', '#46c2ff'], props: ['present', 'cane', 'snowman', 'present', 'cane'], snow: true },
  countdown: { lights: ['#ffd23f', '#ffffff', '#ff5fa2', '#46c2ff'], props: ['balloon', 'star', 'balloon'], fall: ['#ffd23f', '#ffffff'] },
  newyear: { lights: ['#ffd23f', '#ffffff', '#ff5fa2', '#46c2ff'], props: ['balloon', 'star'], fall: PARTY, fireworks: PARTY },
  lunar: { lights: ['#ff3b3b', '#ffd23f'], props: ['lantern'], fall: ['#ffd23f'], fireworks: ['#ff3b3b', '#ffd23f'] },
  valentine: { lights: ['#ff5fa2', '#ff3b3b', '#ffffff'], props: ['heart', 'balloon'], fall: ['#ff5fa2', '#ffb3d9'] },
  pi: { lights: ['#ffd23f', '#46c2ff', '#ff5fa2'], props: ['pie', 'balloon'], fall: ['#ffd23f'] },
  shamrock: { lights: ['#3ee07a', '#ffd23f', '#ffffff'], props: ['clover', 'gold'], fall: ['#3ee07a', '#ffd23f'] },
  easter: { lights: ['#ffb3d9', '#bfe8ff', '#fff3a0', '#c9b3ff'], props: ['egg', 'flower'] },
  earthday: { lights: ['#3ee07a', '#46c2ff'], props: ['flower'], fall: ['#7bdc5a'] },
  july4: { lights: ['#ff3b3b', '#ffffff', '#3b6bff'], props: ['balloon', 'star'], fireworks: ['#ff3b3b', '#ffffff', '#3b6bff'] },
  moon: { lights: ['#ffffff', '#bfe8ff'], props: ['star'], fall: ['#ffffff'] },
  diwali: { lights: ['#ffb23f', '#ffd23f', '#ff5fa2'], props: ['diya'], fall: ['#ffd23f'], fireworks: ['#ffd23f', '#ff7a3d', '#ff5fa2'] },
  halloween: { lights: ['#ff7a1a', '#9b4dff', '#7bdc5a'], props: ['jack', 'pumpkin'], fall: ['#9b4dff', '#ff7a1a'] },
  thanks: { lights: ['#ff7a1a', '#ffd23f', '#c8501e'], props: ['pumpkin'], fall: ['#ff7a1a', '#ffb23f', '#c8501e'] },
};
const BANNER: Partial<Record<HolidayId, string>> = { xmas: '🎄 Merry Christmas from Violet Town!' };

// shared materials (one per color)
const cache = new Map<string, THREE.Material>();
const mat = (c: string) => { let m = cache.get(c); if (!m) cache.set(c, (m = candy(c))); return m; };
const lit = (c: string, k = 2) => { const key = `${c}*${k}`; let m = cache.get(key); if (!m) cache.set(key, (m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, toneMapped: false }))); return m; };
const deg = Math.PI / 180;
/** spots around the town square for the little decorations (angle from the pad, angle around) */
const SPOTS: [number, number][] = [[9, 0], [9, 180], [19, 30], [19, 150], [19, 210], [19, 330], [25, 180], [25, 270], [26, 15], [24, 110], [28, 60], [28, 240]];

export const HolidayDecor: React.FC<{ h: Holiday }> = ({ h }) => {
  const kit = KIT[h.id];
  return (
    <>
      <ShopLights colors={kit.lights} />
      <OnGround p={HOLI_POINT}><Centerpiece h={h} kit={kit} /></OnGround>
      {SPOTS.map(([p, a], i) => <OnGround key={i} p={townPoint(p * deg, a * deg)}><PropModel kind={kit.props[i % kit.props.length]} color={kit.lights[i % kit.lights.length]} seed={i} /></OnGround>)}
      {kit.fall?.map((c) => <Sparkles key={c} count={Math.round(120 / kit.fall!.length)} scale={[60, 30, 60]} position={[0, TR + 8, 0]} size={5} speed={0.6} color={c} />)}
      {kit.fireworks && <Fireworks colors={kit.fireworks} />}
    </>
  );
};

// ---------------------------------------------------------------- twinkly lights along every shop's roof
const ShopLights: React.FC<{ colors: string[] }> = ({ colors }) => {
  const ms = useMemo(() => colors.map((c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2, toneMapped: false })), [colors]);
  useFrame(({ clock }) => { const t = clock.elapsedTime; ms.forEach((m, i) => { m.emissiveIntensity = 1.2 + 1.3 * (Math.sin(t * 3 + i * 1.7) > 0 ? 1 : 0.2); }); });
  const bulb = useMemo(() => new THREE.SphereGeometry(0.11, 8, 6), []);
  const n = 11;
  return <>{BUILDINGS.filter((b) => b.id !== 'npc').map((b) => (
    <OnGround key={b.id} p={buildingPoint(b.az)}>
      {Array.from({ length: n }, (_, i) => { const x = -1.85 + (3.7 * i) / (n - 1); return <mesh key={i} geometry={bulb} material={ms[i % ms.length]} position={[x, 2.5 - Math.sin((i / (n - 1)) * Math.PI) * 0.18, 1.64]} />; })}
      {Array.from({ length: 7 }, (_, i) => <mesh key={`s${i}`} geometry={bulb} material={ms[(i + 1) % ms.length]} position={[1.85, 0.4 + i * 0.33, 1.6]} />)}
      {Array.from({ length: 7 }, (_, i) => <mesh key={`t${i}`} geometry={bulb} material={ms[(i + 2) % ms.length]} position={[-1.85, 0.4 + i * 0.33, 1.6]} />)}
    </OnGround>
  ))}</>;
};

// ---------------------------------------------------------------- the big thing in the middle of town
const Centerpiece: React.FC<{ h: Holiday; kit: Kit }> = ({ h, kit }) => {
  const spin = useRef<THREE.Group>(null), sway = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => { if (spin.current) spin.current.rotation.y += dt * 0.5; if (sway.current) { sway.current.rotation.y = Math.sin(clock.elapsedTime * 0.8) * 0.45; sway.current.position.y = sway.current.userData.y + Math.sin(clock.elapsedTime * 1.3) * 0.2; } }); // flat things sway instead of spinning (so you never see them edge-on)
  const top = { xmas: 9.6, countdown: 12.4, newyear: 12.4 }[h.id as string] ?? 8.4;
  const banner = BANNER[h.id] || `${h.emoji} ${h.title}`;
  let body: React.ReactNode = null;
  switch (h.id) {
    case 'xmas': body = <XmasTree />; break;
    case 'countdown': case 'newyear': body = <BallTower h={h} />; break;
    case 'valentine': body = <group ref={sway} userData={{ y: 3.4 }} position={[0, 3.4, 0]} scale={2.6}><Heart color="#ff3b6b" /></group>; break;
    case 'pi': body = <><mesh material={mat('#e0a04a')} position={[0, 0.5, 0]}><cylinderGeometry args={[2, 1.7, 1, 32]} /></mesh><mesh material={mat('#c0392b')} position={[0, 1.02, 0]}><cylinderGeometry args={[1.85, 1.85, 0.06, 32]} /></mesh>
      <Billboard position={[0, 4.4, 0]}><Label fontSize={3} color="#ffd23f" outlineWidth={0.3} outlineColor="#1d0b4f">π</Label></Billboard></>; break;
    case 'shamrock': body = <><Rainbow /><group ref={sway} userData={{ y: 3 }} position={[0, 3, 0]} scale={1.8}><Clover /></group><group position={[3.3, 0, 0.6]} scale={1.6}><PropModel kind="gold" color="" seed={0} /></group></>; break;
    case 'easter': body = <>{[['#ff9ad0', -1.6, 0.2], ['#7fd6ff', 1.6, 0.1], ['#ffd23f', 0, -1.2]].map(([c, x, z], i) => <group key={i} position={[x as number, 0, z as number]} scale={2.3 - i * 0.25}><PropModel kind="egg" color={c as string} seed={i} /></group>)}</>; break;
    case 'earthday': body = <group ref={spin} position={[0, 3, 0]}><Globe /></group>; break;
    case 'july4': body = <group ref={sway} userData={{ y: 3.6 }} position={[0, 3.6, 0]} scale={2.2}><Star colors={['#ff3b3b', '#ffffff', '#3b6bff']} /></group>; break;
    case 'moon': body = <group position={[0, 3, 0]}><Moon /></group>; break;
    case 'diwali': body = <><mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.6, 3, 8]} /><meshBasicMaterial color="#ff5fa2" toneMapped={false} /></mesh><mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 8]}><ringGeometry args={[0.6, 1.6, 8]} /><meshBasicMaterial color="#ffd23f" toneMapped={false} /></mesh><group scale={2.6}><PropModel kind="diya" color="" seed={0} /></group></>; break;
    case 'halloween': body = <group scale={2.8}><PropModel kind="jack" color="" seed={0} /></group>; break;
    case 'thanks': body = <>{[[0, 0, 0, 2.6], [-1.9, 0, 0.8, 1.6], [1.8, 0, 0.9, 1.4], [0.6, 0, 1.9, 1.1], [-0.9, 0, -1.6, 1.3]].map(([x, y, z, s], i) => <group key={i} position={[x, y, z]} scale={s}><PropModel kind="pumpkin" color="" seed={i} /></group>)}</>; break;
    case 'lunar': body = <><mesh material={mat('#c0392b')} position={[-2.4, 3, 0]}><cylinderGeometry args={[0.15, 0.15, 6, 10]} /></mesh><mesh material={mat('#c0392b')} position={[2.4, 3, 0]}><cylinderGeometry args={[0.15, 0.15, 6, 10]} /></mesh><mesh material={mat('#ffd23f')} position={[0, 6, 0]}><boxGeometry args={[5.6, 0.3, 0.3]} /></mesh>
      <group position={[0, 2.4, 0]} scale={2.4}><Lantern /></group></>; break;
  }
  return (
    <group>
      {body}
      <Billboard position={[0, top, 0]}><Label fontSize={0.62} color="#ffffff" outlineWidth={0.1} outlineColor="#1d0b4f">{banner}</Label></Billboard>
      {h.id !== 'xmas' && kit.lights[0] && <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.6, 2.85, 40]} /><meshBasicMaterial color={kit.lights[0]} transparent opacity={0.8} toneMapped={false} /></mesh>}
    </group>
  );
};

const XmasTree: React.FC = () => {
  const balls = useMemo(() => Array.from({ length: 30 }, (_, i) => {
    const layer = i % 4, y = 1.6 + layer * 1.35 + ((i * 7) % 5) * 0.12, r = (2.3 - layer * 0.5) * (1 - ((i * 7) % 5) * 0.07) * 0.82, a = i * 2.4;
    return { p: [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number], c: ['#ff3b3b', '#ffd23f', '#46c2ff', '#ff5fa2', '#ffffff'][i % 5] };
  }), []);
  const leaf = mat('#1f8a4c');
  return (
    <group>
      <mesh material={mat('#8a5a3a')} position={[0, 0.6, 0]}><cylinderGeometry args={[0.35, 0.45, 1.2, 10]} /></mesh>
      {[0, 1, 2, 3].map((k) => <mesh key={k} material={leaf} position={[0, 2.1 + k * 1.35, 0]}><coneGeometry args={[2.6 - k * 0.55, 2.4, 16]} /></mesh>)}
      {[0, 1, 2, 3].map((k) => <mesh key={`s${k}`} material={mat('#ffffff')} position={[0, 1.02 + k * 1.35, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.5 - k * 0.55, 0.09, 6, 28]} /></mesh>)}
      {balls.map((b, i) => <mesh key={i} material={lit(b.c, 1.4)} position={b.p}><sphereGeometry args={[0.17, 10, 8]} /></mesh>)}
      <group position={[0, 7.75, 0]} scale={0.9}><Star colors={['#ffd23f']} /></group>
      {[[-1.7, 1.3, '#ff3b3b'], [1.6, 1.1, '#46c2ff'], [0.2, 2.1, '#b07cff'], [-0.8, -1.9, '#7bdc5a'], [1.3, -1.6, '#ff5fa2'], [2.2, 0, '#ffd23f']].map(([x, z, c], i) => <group key={i} position={[x as number, 0, z as number]} scale={1 + (i % 3) * 0.2}><PropModel kind="present" color={c as string} seed={i} /></group>)}
    </group>
  );
};

/** a tall pole with a sparkly ball: counts down to midnight, and drops in the last minute of the year */
const BallTower: React.FC<{ h: Holiday }> = ({ h }) => {
  const now = useNow(250);
  const ball = useRef<THREE.Group>(null);
  const target = h.id === 'countdown' ? newYearAt(now) : 0;
  const left = Math.max(0, target - now);
  useFrame((_, dt) => {
    if (!ball.current) return;
    const y = h.id === 'newyear' ? 1.4 : 1.4 + 8.4 * Math.min(1, left / 60000); // falls during the last 60 seconds
    ball.current.position.y += (y - ball.current.position.y) * Math.min(1, dt * 6); ball.current.rotation.y += dt * 0.8;
  });
  const s = Math.floor(left / 1000), d = Math.floor(s / 86400), pad = (n: number) => String(n).padStart(2, '0');
  const clock = d > 0 ? `${d} day${d === 1 ? '' : 's'} · ${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  const ballMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#dfe8ff', metalness: 0.9, roughness: 0.15, emissive: '#7fe8ff', emissiveIntensity: 0.9, flatShading: true }), []);
  return (
    <group>
      <mesh material={mat('#3a2a4a')} position={[0, 0.3, 0]}><boxGeometry args={[2, 0.6, 2]} /></mesh>
      <mesh material={mat('#c8d0e0')} position={[0, 5.2, 0]}><cylinderGeometry args={[0.16, 0.2, 10, 12]} /></mesh>
      <group ref={ball} position={[0, h.id === 'newyear' ? 1.4 : 9.8, 0]}>
        <mesh material={ballMat}><icosahedronGeometry args={[1.05, 1]} /></mesh>
        <Sparkles count={14} scale={[2.6, 2.6, 2.6]} size={4} speed={0.6} color="#ffffff" />
      </group>
      {h.id === 'countdown'
        ? <Billboard position={[0, 11.3, 0]}><Label fontSize={0.6} color="#ffd23f" outlineWidth={0.1} outlineColor="#1d0b4f">{`⏳ ${h.year + 1} in ${clock}`}</Label></Billboard>
        : <Billboard position={[0, 5.6, 0]}><Label fontSize={1.6} color="#ffd23f" outlineWidth={0.18} outlineColor="#1d0b4f">{String(h.year)}</Label></Billboard>}
    </group>
  );
};

const Heart: React.FC<{ color: string }> = ({ color }) => (
  <group>
    {[-1, 1].map((s) => <mesh key={s} material={lit(color, 0.5)} position={[s * 0.27, 0.15, 0]}><sphereGeometry args={[0.36, 16, 12]} /></mesh>)}
    <mesh material={lit(color, 0.5)} position={[0, -0.3, 0]} rotation={[Math.PI, 0, Math.PI / 4]}><coneGeometry args={[0.5, 0.75, 4]} /></mesh>
  </group>
);
const Clover: React.FC = () => (
  <group>
    {[0, 1, 2].map((i) => <group key={i} rotation={[0, 0, (i * 2 * Math.PI) / 3]}><group position={[0, 0.48, 0]} rotation={[0, 0, Math.PI]} scale={0.8}><Heart color="#2fbf5a" /></group></group>)}
    <mesh material={mat('#2f9e57')} position={[0.15, -0.9, 0]} rotation={[0, 0, 0.25]}><cylinderGeometry args={[0.06, 0.06, 1.2, 8]} /></mesh>
  </group>
);
const Rainbow: React.FC = () => (
  <group position={[0, 0, -1.2]}>{['#ff3b3b', '#ff9a3b', '#ffd23f', '#3ee07a', '#46c2ff', '#9b4dff'].map((c, i) => <mesh key={c} material={lit(c, 0.9)}><torusGeometry args={[5 - i * 0.3, 0.15, 8, 40, Math.PI]} /></mesh>)}</group>
);
const Star: React.FC<{ colors: string[] }> = ({ colors }) => (
  <group>
    <mesh material={lit(colors[0], 1.6)}><sphereGeometry args={[0.32, 12, 10]} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => <mesh key={i} material={lit(colors[i % colors.length], 1.6)} rotation={[0, 0, (i * 2 * Math.PI) / 5]} position={[-Math.sin((i * 2 * Math.PI) / 5) * 0.55, Math.cos((i * 2 * Math.PI) / 5) * 0.55, 0]}><coneGeometry args={[0.24, 0.7, 4]} /></mesh>)}
  </group>
);
const Globe: React.FC = () => (
  <group>
    <mesh material={mat('#2f7ee8')}><sphereGeometry args={[2, 32, 24]} /></mesh>
    {[[0.3, 0.5, 1], [-0.7, 0.1, 0.7], [0.9, -0.4, -0.2], [-0.2, -0.6, -0.8], [0.1, 0.9, -0.4]].map(([x, y, z], i) => { const v = new THREE.Vector3(x, y, z).normalize().multiplyScalar(1.88); return <mesh key={i} material={mat('#3fae5a')} position={v.toArray()} scale={[0.9, 0.9, 0.9]}><sphereGeometry args={[0.6, 12, 10]} /></mesh>; })}
    <mesh><sphereGeometry args={[2.25, 24, 18]} /><meshBasicMaterial color="#bfe8ff" transparent opacity={0.15} depthWrite={false} /></mesh>
  </group>
);
const Moon: React.FC = () => (
  <group>
    <mesh material={mat('#d8d8e0')}><sphereGeometry args={[2, 32, 24]} /></mesh>
    {[[0.4, 0.6, 1], [-0.8, 0.2, 0.6], [0.6, -0.5, 0.7], [-0.3, -0.7, 0.8], [0.2, 0.2, 1]].map(([x, y, z], i) => { const v = new THREE.Vector3(x, y, z).normalize().multiplyScalar(1.95); return <mesh key={i} material={mat('#a8a8b4')} position={v.toArray()}><sphereGeometry args={[0.25 + (i % 3) * 0.12, 10, 8]} /></mesh>; })}
    <mesh material={mat('#ffffff')} position={[0, 2.6, 0]}><cylinderGeometry args={[0.04, 0.04, 1.4, 6]} /></mesh>
    <mesh material={mat('#ff3b3b')} position={[0.35, 3.05, 0]}><boxGeometry args={[0.7, 0.45, 0.04]} /></mesh>
  </group>
);
const Lantern: React.FC = () => (
  <group>
    <mesh material={lit('#e8202a', 0.8)} scale={[1, 0.8, 1]}><sphereGeometry args={[0.6, 16, 12]} /></mesh>
    {[0.48, -0.48].map((y) => <mesh key={y} material={mat('#ffd23f')} position={[0, y, 0]}><cylinderGeometry args={[0.3, 0.3, 0.12, 14]} /></mesh>)}
    <mesh material={mat('#ffd23f')} position={[0, -0.8, 0]}><cylinderGeometry args={[0.05, 0.12, 0.5, 8]} /></mesh>
    <mesh material={mat('#ffd23f')} position={[0, 0.9, 0]}><cylinderGeometry args={[0.02, 0.02, 0.6, 6]} /></mesh>
  </group>
);

// ---------------------------------------------------------------- the little decorations
const PropModel: React.FC<{ kind: Prop; color: string; seed: number }> = ({ kind, color, seed }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current && kind === 'balloon') g.current.position.y = Math.sin(clock.elapsedTime * 1.4 + seed) * 0.15; });
  switch (kind) {
    case 'present': return <group><mesh material={mat(color)} position={[0, 0.4, 0]}><boxGeometry args={[0.8, 0.8, 0.8]} /></mesh><mesh material={mat('#ffffff')} position={[0, 0.4, 0]}><boxGeometry args={[0.84, 0.82, 0.16]} /></mesh><mesh material={mat('#ffffff')} position={[0, 0.4, 0]}><boxGeometry args={[0.16, 0.82, 0.84]} /></mesh>{[-1, 1].map((s) => <mesh key={s} material={mat('#ffffff')} position={[s * 0.14, 0.9, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.13, 0.04, 6, 14]} /></mesh>)}</group>;
    case 'cane': return <group><mesh material={mat('#ffffff')} position={[0, 0.85, 0]}><cylinderGeometry args={[0.09, 0.09, 1.7, 10]} /></mesh>{[0.3, 0.7, 1.1, 1.5].map((y) => <mesh key={y} material={mat('#e8202a')} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.092, 0.04, 6, 12]} /></mesh>)}<mesh material={mat('#e8202a')} position={[0.28, 1.7, 0]}><torusGeometry args={[0.28, 0.09, 8, 16, Math.PI]} /></mesh></group>;
    case 'snowman': return <group><mesh material={mat('#ffffff')} position={[0, 0.55, 0]}><sphereGeometry args={[0.6, 16, 12]} /></mesh><mesh material={mat('#ffffff')} position={[0, 1.4, 0]}><sphereGeometry args={[0.42, 16, 12]} /></mesh><mesh material={mat('#ffffff')} position={[0, 2.0, 0]}><sphereGeometry args={[0.3, 14, 10]} /></mesh><mesh material={mat('#ff7a1a')} position={[0, 2.0, 0.38]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.06, 0.3, 8]} /></mesh>{[-1, 1].map((s) => <mesh key={s} material={mat('#1d1d1d')} position={[s * 0.1, 2.1, 0.26]}><sphereGeometry args={[0.04, 6, 6]} /></mesh>)}<mesh material={mat('#1d1d1d')} position={[0, 2.38, 0]}><cylinderGeometry args={[0.22, 0.22, 0.32, 14]} /></mesh><mesh material={mat('#1d1d1d')} position={[0, 2.23, 0]}><cylinderGeometry args={[0.34, 0.34, 0.04, 14]} /></mesh><mesh material={mat('#e8202a')} position={[0, 1.72, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.07, 8, 18]} /></mesh></group>;
    case 'balloon': return <group ref={g}>{[0, 1, 2].map((i) => { const c = PARTY[(seed + i) % PARTY.length]; return <group key={i} position={[(i - 1) * 0.45, 0, (i % 2) * 0.2]}><mesh material={mat('#ffffff')} position={[0, 1.1 + i * 0.15, 0]}><cylinderGeometry args={[0.01, 0.01, 2.2, 4]} /></mesh><mesh material={mat(c)} position={[0, 2.4 + i * 0.15, 0]} scale={[1, 1.2, 1]}><sphereGeometry args={[0.38, 14, 12]} /></mesh></group>; })}</group>;
    case 'heart': return <group position={[0, 1.2, 0]} scale={1.1}><Heart color={['#ff3b6b', '#ff9ad0', '#ff5fa2'][seed % 3]} /><mesh material={mat('#ffffff')} position={[0, -0.9, 0]}><cylinderGeometry args={[0.03, 0.03, 0.8, 6]} /></mesh></group>;
    case 'egg': return <group><mesh material={mat(color)} position={[0, 0.6, 0]} scale={[0.85, 1.15, 0.85]}><sphereGeometry args={[0.5, 18, 14]} /></mesh>{[0.45, 0.75].map((y, i) => <mesh key={y} material={mat(['#ffffff', '#ff5fa2', '#7bdc5a', '#ffd23f'][(seed + i) % 4])} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1]}><torusGeometry args={[0.41, 0.045, 6, 22]} /></mesh>)}</group>;
    case 'flower': return <group>{[0, 1, 2].map((i) => <group key={i} position={[(i - 1) * 0.5, 0, (i % 2) * 0.35]}><mesh material={mat('#2f9e57')} position={[0, 0.45, 0]}><cylinderGeometry args={[0.03, 0.03, 0.9, 6]} /></mesh>{[0, 1, 2, 3, 4].map((k) => <mesh key={k} material={mat(['#ff9ad0', '#ffd23f', '#c9b3ff', '#ffffff'][(seed + i) % 4])} position={[Math.cos(k * 1.26) * 0.16, 0.95, Math.sin(k * 1.26) * 0.16]}><sphereGeometry args={[0.11, 8, 6]} /></mesh>)}<mesh material={mat('#ffb23f')} position={[0, 0.97, 0]}><sphereGeometry args={[0.08, 8, 6]} /></mesh></group>)}</group>;
    case 'pumpkin': case 'jack': return <group>{[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} material={mat('#ff7a1a')} position={[Math.cos(i * 1.047) * 0.18, 0.45, Math.sin(i * 1.047) * 0.18]} scale={[0.8, 0.85, 0.8]}><sphereGeometry args={[0.45, 14, 10]} /></mesh>)}<mesh material={mat('#3f7a2a')} position={[0, 0.95, 0]}><cylinderGeometry args={[0.05, 0.08, 0.25, 6]} /></mesh>
      {kind === 'jack' && <>{[-1, 1].map((s) => <mesh key={s} material={lit('#ffd23f', 2.5)} position={[s * 0.18, 0.58, 0.58]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.08, 0.14, 3]} /></mesh>)}<mesh material={lit('#ffd23f', 2.5)} position={[0, 0.32, 0.58]}><boxGeometry args={[0.36, 0.07, 0.02]} /></mesh></>}</group>;
    case 'lantern': return <group><mesh material={mat('#c0392b')} position={[0, 1.1, 0]}><cylinderGeometry args={[0.05, 0.05, 2.2, 6]} /></mesh><mesh material={mat('#c0392b')} position={[0.35, 2.2, 0]}><boxGeometry args={[0.8, 0.06, 0.06]} /></mesh><group position={[0.65, 1.7, 0]} scale={0.55}><Lantern /></group></group>;
    case 'diya': return <group><mesh material={mat('#c8501e')} position={[0, 0.18, 0]} rotation={[Math.PI, 0, 0]}><sphereGeometry args={[0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh><mesh material={lit('#ffb23f', 3)} position={[0, 0.38, 0]}><coneGeometry args={[0.07, 0.28, 8]} /></mesh></group>;
    case 'clover': return <group position={[0, 1.3, 0]} scale={0.8}><Clover /></group>;
    case 'gold': return <group><mesh material={mat('#1d1d1d')} position={[0, 0.3, 0]}><cylinderGeometry args={[0.4, 0.3, 0.6, 16]} /></mesh>{[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} material={lit('#ffd23f', 1)} position={[Math.cos(i) * 0.2, 0.62 + (i % 2) * 0.06, Math.sin(i) * 0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.03, 10]} /></mesh>)}</group>;
    case 'star': return <group><mesh material={mat('#c8d0e0')} position={[0, 0.9, 0]}><cylinderGeometry args={[0.04, 0.04, 1.8, 6]} /></mesh><group position={[0, 2, 0]} scale={0.55}><Star colors={[color || '#ffd23f']} /></group></group>;
    case 'pie': return <group><mesh material={mat('#e0a04a')} position={[0, 0.15, 0]}><cylinderGeometry args={[0.5, 0.42, 0.3, 18]} /></mesh><Billboard position={[0, 0.9, 0]}><Label fontSize={0.5} color="#ffd23f" outlineWidth={0.06} outlineColor="#1d0b4f">π</Label></Billboard></group>;
  }
  return null;
};

// ---------------------------------------------------------------- winter snow, falling around wherever you are
export const Snow: React.FC = () => {
  const N = 900, R = 24, H = 18;
  const { camera } = useThree();
  const f = useMemo(() => {
    const pos = new Float32Array(N * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!;
    const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const m = new THREE.PointsMaterial({ size: 0.22, map: new THREE.CanvasTexture(c), color: '#ffffff', transparent: true, alphaTest: 0.2, depthWrite: false, toneMapped: false });
    const sp = Float32Array.from({ length: N }, () => 1.1 + Math.random() * 1.1), ph = Float32Array.from({ length: N }, () => Math.random() * 6.283);
    return { pos, geo, m, sp, ph, ready: false, n: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), p: new THREE.Vector3(), d: new THREE.Vector3() };
  }, []);
  const drop = (i: number, high: boolean) => { // a new flake somewhere above the ground near the camera
    const r = Math.sqrt(Math.random()) * R, t = Math.random() * 6.283, h = high ? H * (0.7 + Math.random() * 0.3) : Math.random() * H;
    f.p.copy(f.n).multiplyScalar(TR + h).addScaledVector(f.a, Math.cos(t) * r).addScaledVector(f.b, Math.sin(t) * r);
    f.pos[i * 3] = f.p.x; f.pos[i * 3 + 1] = f.p.y; f.pos[i * 3 + 2] = f.p.z;
  };
  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), time = st.clock.elapsedTime;
    f.n.copy(camera.position).normalize();
    f.a.set(0, 1, 0); if (Math.abs(f.n.y) > 0.9) f.a.set(1, 0, 0); f.a.cross(f.n).normalize(); f.b.crossVectors(f.n, f.a);
    if (!f.ready) { for (let i = 0; i < N; i++) drop(i, false); f.ready = true; }
    for (let i = 0; i < N; i++) {
      f.p.set(f.pos[i * 3], f.pos[i * 3 + 1], f.pos[i * 3 + 2]);
      const len = f.p.length(); f.d.copy(f.p).divideScalar(len);
      // drift down toward the ground, swaying a little side to side
      f.p.addScaledVector(f.d, -f.sp[i] * dt).addScaledVector(f.a, Math.sin(time * 0.9 + f.ph[i]) * 0.5 * dt).addScaledVector(f.b, Math.cos(time * 0.7 + f.ph[i]) * 0.4 * dt);
      if (len < TR - 0.2) { drop(i, true); continue; } // landed: start again at the top
      if (f.d.distanceTo(f.n) * TR > R + 4) { drop(i, false); continue; } // left behind as you walk: move it near you
      f.pos[i * 3] = f.p.x; f.pos[i * 3 + 1] = f.p.y; f.pos[i * 3 + 2] = f.p.z;
    }
    (f.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });
  return <points geometry={f.geo} material={f.m} frustumCulled={false} />;
};

// ---------------------------------------------------------------- fireworks over the town
const Fireworks: React.FC<{ colors: string[] }> = ({ colors }) => {
  const B = 8, P = 56, LIFE = 2.2;
  const f = useMemo(() => {
    const pos = new Float32Array(B * P * 3), col = new Float32Array(B * P * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // round sparks in solid colors (bright enough to see against the daytime sky)
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!;
    const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const m = new THREE.PointsMaterial({ size: 0.3, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: false, toneMapped: false });
    const dirs = Array.from({ length: P }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / P, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });
    const bursts = Array.from({ length: B }, (_, i) => ({ o: new THREE.Vector3(), t: LIFE - i * 0.45, c: new THREE.Color(), sp: 6 }));
    return { pos, col, geo, m, dirs, bursts };
  }, []);
  const fw = useMemo(() => ({ fwd: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3() }), []);
  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    // each new burst goes off in the sky in front of wherever you're looking, so you always see the show
    camera.getWorldDirection(fw.fwd); fw.right.setFromMatrixColumn(camera.matrixWorld, 0); fw.up.setFromMatrixColumn(camera.matrixWorld, 1); // (the screen's own right and up)
    f.bursts.forEach((b, bi) => {
      b.t += dt;
      if (b.t > LIFE) { b.o.copy(camera.position).addScaledVector(fw.fwd, 21 + Math.random() * 8).addScaledVector(fw.right, (Math.random() - 0.5) * 20).addScaledVector(fw.up, 5 + Math.random() * 4); b.c.set(colors[Math.floor(Math.random() * colors.length)]); b.sp = 3 + Math.random() * 1.6; b.t = -Math.random() * 0.7; }
      // sparks fly out, droop, and wink out one by one near the end (hidden ones sit far below the ground)
      const k = Math.max(0, b.t), d = b.sp * (1 - Math.exp(-2.2 * k)), fade = 1.25 - 0.35 * (k / LIFE);
      for (let i = 0; i < P; i++) {
        const j = (bi * P + i) * 3, v = f.dirs[i], gone = b.t < 0 || k > LIFE * (0.65 + 0.35 * ((i * 7) % 11) / 11);
        f.pos[j] = b.o.x + v.x * d; f.pos[j + 1] = gone ? -999 : b.o.y + v.y * d - 0.6 * k * k; // (droops toward the town, which is "down" near the top of the planet) f.pos[j + 2] = b.o.z + v.z * d;
        f.col[j] = b.c.r * fade; f.col[j + 1] = b.c.g * fade; f.col[j + 2] = b.c.b * fade;
      }
    });
    f.geo.attributes.position.needsUpdate = true; f.geo.attributes.color.needsUpdate = true;
  });
  return <points geometry={f.geo} material={f.m} frustumCulled={false} />;
};
