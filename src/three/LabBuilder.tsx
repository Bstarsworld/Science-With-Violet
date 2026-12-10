// My Lab: a 3D room on your own lot. Build mode places science gear, furniture and blocks; explore mode lets you walk around.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FastCanvas } from './FastCanvas';
import { Label } from './Label';
import {useFrame, useThree, type ThreeEvent} from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer, Sparkles } from '@react-three/drei';
import { Scientist } from './Scientist';
import type { Look } from '../store/progress';
import type { LabState, Placed } from '../store/labs';
import { itemById, WALLS, FLOORS, type Plot } from '../data/labs';
import { LabGuests, MyBubble } from './OnlinePlayers';
import { move as sendMove } from '../net/mmo';

export type Cell = { x: number; z: number; wall?: 'back' | 'left' };
export type Ghost = { id: string; x: number; z: number; y: number; r: number; c?: string; wall?: 'back' | 'left'; ok: boolean } | null;
export const WALL_Y = 2.3, WALL_H = 4.2;

// footprint after turning: odd turns swap width and depth
export const dims = (id: string, r: number) => { const it = itemById(id); const w = it?.w || 1, d = it?.d || 1; return r % 2 ? [d, w] : [w, d]; };

// ---------------- patterns ----------------
const texCache = new Map<string, THREE.CanvasTexture>();
function pattern(kind: string | undefined, color: string, repeat: number) {
  const key = `${kind}|${color}|${repeat}`;
  if (texCache.has(key)) return texCache.get(key)!;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const base = new THREE.Color(color), dark = base.clone().multiplyScalar(0.86).getStyle(), light = base.clone().lerp(new THREE.Color('#ffffff'), 0.25).getStyle();
  g.fillStyle = base.getStyle(); g.fillRect(0, 0, 128, 128);
  if (kind === 'planks') { g.fillStyle = dark; for (let i = 0; i < 4; i++) { g.fillRect(0, i * 32, 128, 2); g.fillRect(((i * 53) % 128), i * 32, 2, 32); } }
  if (kind === 'tiles') { g.fillStyle = '#e4ddf5'; g.fillRect(0, 0, 128, 3); g.fillRect(0, 0, 3, 128); }
  if (kind === 'checker') { g.fillStyle = color === '#22183a' ? '#ffffff' : light; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }
  if (kind === 'stripes') { g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 14, 128); }
  if (kind === 'stars') { g.fillStyle = '#ffffff'; for (let i = 0; i < 22; i++) { const x = (i * 47) % 128, y = (i * 83) % 128, r = 0.8 + (i % 3); g.globalAlpha = 0.5 + (i % 2) * 0.5; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, kind === 'stripes' || kind === 'stars' ? repeat * 0.5 : repeat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texCache.set(key, t); return t;
}

// ---------------- little building helpers ----------------
type V = [number, number, number];
const Mat: React.FC<{ c: string; r?: number; m?: number; e?: string; ei?: number; o?: number }> = ({ c, r = 0.5, m = 0, e, ei = 1.4, o }) =>
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || '#000000'} emissiveIntensity={e ? ei : 0} transparent={o !== undefined} opacity={o ?? 1} />;
const B: React.FC<{ p?: V; s: V; c: string; r?: number; e?: string; ei?: number; o?: number; rot?: V }> = ({ p = [0, 0, 0], s, c, r, e, ei, o, rot }) => <mesh position={p} rotation={rot}><boxGeometry args={s} /><Mat c={c} r={r} e={e} ei={ei} o={o} /></mesh>;
const Cy: React.FC<{ p?: V; a: [number, number, number, number?]; c: string; r?: number; m?: number; e?: string; ei?: number; o?: number; rot?: V }> = ({ p = [0, 0, 0], a, c, r, m, e, ei, o, rot }) => <mesh position={p} rotation={rot}><cylinderGeometry args={[a[0], a[1], a[2], a[3] || 20]} /><Mat c={c} r={r} m={m} e={e} ei={ei} o={o} /></mesh>;
const S: React.FC<{ p?: V; r: number; c: string; e?: string; ei?: number; o?: number; s?: V; ro?: number }> = ({ p = [0, 0, 0], r, c, e, ei, o, s, ro }) => <mesh position={p} scale={s}><sphereGeometry args={[r, 20, 16]} /><Mat c={c} e={e} ei={ei} o={o} r={ro} /></mesh>;
const Spin: React.FC<{ speed?: number; axis?: 'y' | 'z'; children: React.ReactNode; p?: V }> = ({ speed = 1, axis = 'y', children, p }) => {
  const g = useRef<THREE.Group>(null); useFrame((_, dt) => { if (g.current) g.current.rotation[axis] += dt * speed; });
  return <group ref={g} position={p}>{children}</group>;
};
const Bob: React.FC<{ amp?: number; speed?: number; children: React.ReactNode; p?: V }> = ({ amp = 0.06, speed = 2, children, p = [0, 0, 0] }) => {
  const g = useRef<THREE.Group>(null); const t0 = useMemo(() => Math.random() * 6, []);
  useFrame(({ clock }) => { if (g.current) g.current.position.y = p[1] + Math.sin(clock.elapsedTime * speed + t0) * amp; });
  return <group ref={g} position={p}>{children}</group>;
};
const Flicker: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) { g.current.visible = Math.sin(clock.elapsedTime * 23) + Math.sin(clock.elapsedTime * 7.3) > -0.4; g.current.rotation.y = clock.elapsedTime * 3; } });
  return <group ref={g}>{children}</group>;
};

const PURPLE = '#7c4dff', PINK = '#ff5fa2', SKY = '#46c2ff', SUN = '#ffd23f', MINT = '#3ee0b5', WHITE = '#ffffff', INK = '#2b1a4a', WOOD = '#c8875a';

// ---------------- every lab item (each sits on y = 0, centered on its footprint) ----------------
export const Model: React.FC<{ id: string; c?: string }> = ({ id, c }) => {
  switch (id) {
    case 'block': return <B p={[0, 0.5, 0]} s={[1, 1, 1]} c={c || WHITE} r={0.6} />;
    case 'glass': return <B p={[0, 0.5, 0]} s={[1, 1, 1]} c={c || SKY} r={0.05} o={0.45} />;
    case 'glow': return <B p={[0, 0.5, 0]} s={[1, 1, 1]} c={c || SUN} e={c || SUN} r={0.3} />;
    case 'table': return <group><B p={[0, 0.74, 0]} s={[0.92, 0.08, 0.92]} c={WHITE} r={0.25} />{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <Cy key={i} p={[x * 0.38, 0.35, z * 0.38]} a={[0.04, 0.04, 0.7]} c={PURPLE} />)}</group>;
    case 'desk': return <group><B p={[0, 0.74, 0]} s={[1.9, 0.08, 0.86]} c={WOOD} r={0.6} /><B p={[-0.7, 0.36, 0]} s={[0.4, 0.72, 0.8]} c={WHITE} /><B p={[-0.7, 0.5, 0.41]} s={[0.3, 0.04, 0.02]} c={PURPLE} />{[[0.88, -0.36], [0.88, 0.36]].map(([x, z], i) => <Cy key={i} p={[x, 0.36, z]} a={[0.04, 0.04, 0.72]} c={INK} />)}</group>;
    case 'stool': return <group><Cy p={[0, 0.55, 0]} a={[0.26, 0.26, 0.08]} c={PINK} /><Cy p={[0, 0.27, 0]} a={[0.04, 0.06, 0.52]} c={INK} /><Cy p={[0, 0.02, 0]} a={[0.2, 0.22, 0.04]} c={INK} /></group>;
    case 'microscope': return <group><B p={[0, 0.04, 0]} s={[0.42, 0.08, 0.34]} c={WHITE} /><B p={[-0.1, 0.32, 0]} s={[0.08, 0.5, 0.08]} c={PURPLE} rot={[0, 0, 0.2]} /><B p={[0.05, 0.22, 0]} s={[0.26, 0.03, 0.26]} c={INK} /><Cy p={[0.06, 0.5, 0]} a={[0.06, 0.08, 0.36]} c={WHITE} rot={[0, 0, 0.35]} /><Cy p={[0.12, 0.3, 0]} a={[0.04, 0.03, 0.1]} c={SKY} e={SKY} ei={0.5} /></group>;
    case 'golden-microscope': return <group><Model id="microscope" /><mesh position={[0, 0.3, 0]}><sphereGeometry args={[0.45, 16, 12]} /><meshStandardMaterial color={SUN} transparent opacity={0.12} emissive={SUN} emissiveIntensity={1} /></mesh><Sparkles count={10} scale={[0.8, 0.8, 0.8]} position={[0, 0.4, 0]} size={3} color={SUN} /></group>;
    case 'beakers': return <group><Model id="desk" />{([[-0.55, PINK, 0.22], [-0.15, MINT, 0.3], [0.25, SKY, 0.2], [0.6, SUN, 0.26]] as [number, string, number][]).map(([x, col, h], i) => <group key={i} position={[x, 0.78, 0]}><Cy p={[0, h / 2, 0]} a={[0.11, 0.13, h]} c={WHITE} r={0.05} o={0.4} /><Cy p={[0, h * 0.3, 0]} a={[0.1, 0.12, h * 0.6]} c={col} e={col} ei={0.5} /><Bob amp={0.05} speed={3 + i} p={[0, h + 0.06, 0]}><S r={0.04} c={col} e={col} o={0.7} /></Bob></group>)}</group>;
    case 'volcano': return <group><Cy p={[0, 0.3, 0]} a={[0.14, 0.42, 0.6, 16]} c="#8d5532" r={0.8} /><Cy p={[0, 0.62, 0]} a={[0.13, 0.13, 0.06]} c="#ff4d4d" e="#ff7a3d" /><Bob amp={0.08} speed={4}>{[[0, 0.75, 0, 0.09], [0.08, 0.7, 0.05, 0.06], [-0.07, 0.72, -0.03, 0.07]].map(([x, y, z, r], i) => <S key={i} p={[x, y, z]} r={r} c="#ff7a3d" e="#ff4d4d" />)}</Bob></group>;
    case 'telescope': return <group>{[0, 2.1, 4.2].map((a, i) => <Cy key={i} p={[Math.sin(a) * 0.18, 0.38, Math.cos(a) * 0.18]} a={[0.025, 0.025, 0.8]} c={INK} rot={[Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25]} />)}<group position={[0, 0.85, 0]} rotation={[0, 0, 0.7]}><Cy a={[0.1, 0.13, 0.9]} c={PURPLE} /><Cy p={[0, 0.47, 0]} a={[0.11, 0.11, 0.06]} c={SUN} /><Cy p={[0, -0.47, 0]} a={[0.04, 0.04, 0.12]} c={INK} /></group></group>;
    case 'computer': return <group><Model id="desk" /><B p={[0.15, 1.18, -0.15]} s={[0.9, 0.56, 0.05]} c={INK} /><B p={[0.15, 1.18, -0.12]} s={[0.82, 0.48, 0.01]} c={SKY} e={SKY} ei={0.9} /><B p={[0.15, 0.86, -0.15]} s={[0.08, 0.16, 0.08]} c={INK} /><B p={[0.15, 0.8, 0.18]} s={[0.6, 0.03, 0.2]} c={WHITE} /></group>;
    case 'dna': return <group><Cy p={[0, 0.05, 0]} a={[0.25, 0.3, 0.1]} c={INK} /><Spin speed={1.2}>{Array.from({ length: 12 }, (_, i) => { const a = i * 0.55, y = 0.2 + i * 0.075; return <group key={i}><S p={[Math.cos(a) * 0.16, y, Math.sin(a) * 0.16]} r={0.045} c={PINK} /><S p={[-Math.cos(a) * 0.16, y, -Math.sin(a) * 0.16]} r={0.045} c={SKY} /><B p={[0, y, 0]} s={[0.3, 0.015, 0.015]} c={WHITE} rot={[0, -a, 0]} /></group>; })}</Spin></group>;
    case 'geode': return <group><S p={[0, 0.25, 0]} r={0.3} c="#8a7a6a" s={[1, 0.8, 1]} ro={0.9} />{[0, 1.2, 2.4, 3.6, 4.8].map((a, i) => <mesh key={i} position={[Math.cos(a) * 0.12, 0.42, Math.sin(a) * 0.12 + 0.05]} rotation={[0.3 * Math.sin(a), 0, 0.3 * Math.cos(a)]}><coneGeometry args={[0.06, 0.26, 5]} /><Mat c="#b07cff" e="#b07cff" ei={0.9} r={0.1} /></mesh>)}<pointLight position={[0, 0.6, 0]} color="#b07cff" intensity={1.5} distance={2.5} /></group>;
    case 'slime': return <group><Cy p={[0, 0.35, 0]} a={[0.32, 0.28, 0.7]} c={WHITE} o={0.35} r={0.05} /><Cy p={[0, 0.28, 0]} a={[0.3, 0.27, 0.55]} c="#7bdc5a" e="#7bdc5a" ei={0.5} /><Bob amp={0.08} speed={2.5} p={[0.08, 0.6, 0]}><S r={0.07} c="#7bdc5a" e="#7bdc5a" o={0.8} /></Bob><Bob amp={0.06} speed={3.3} p={[-0.1, 0.58, 0.06]}><S r={0.05} c="#7bdc5a" e="#7bdc5a" o={0.8} /></Bob><Cy p={[0, 0.02, 0]} a={[0.34, 0.34, 0.04]} c={INK} /></group>;
    case 'tesla': return <group><Cy p={[0, 0.06, 0]} a={[0.25, 0.3, 0.12]} c={INK} /><Cy p={[0, 0.55, 0]} a={[0.1, 0.12, 0.9]} c="#c8875a" m={0.6} /><mesh position={[0, 1.08, 0]}><torusGeometry args={[0.18, 0.07, 12, 24]} /><Mat c="#c9c4d9" m={0.8} r={0.2} /></mesh><Flicker>{[0, 1.3, 2.6, 3.9, 5.2].map((a, i) => <B key={i} p={[Math.cos(a) * 0.32, 1.1 + (i % 2) * 0.08, Math.sin(a) * 0.32]} s={[0.36, 0.02, 0.02]} c="#bfe9ff" e="#9fdcff" ei={3} rot={[0, -a, (i % 2 ? 0.4 : -0.3)]} />)}</Flicker><pointLight position={[0, 1.2, 0]} color="#9fdcff" intensity={2} distance={3} /></group>;
    case 'robot': return <Bob amp={0.05} speed={2.2}><group><Cy p={[0, 0.12, 0]} a={[0.18, 0.22, 0.12]} c={INK} /><B p={[0, 0.45, 0]} s={[0.42, 0.42, 0.34]} c={WHITE} r={0.25} /><B p={[0, 0.45, 0.18]} s={[0.24, 0.16, 0.02]} c={SKY} e={SKY} /><B p={[0, 0.82, 0]} s={[0.36, 0.28, 0.3]} c={WHITE} r={0.25} />{[-1, 1].map((s) => <S key={s} p={[s * 0.08, 0.84, 0.16]} r={0.04} c={SKY} e={SKY} />)}<Cy p={[0, 1.02, 0]} a={[0.015, 0.015, 0.14]} c={INK} /><S p={[0, 1.1, 0]} r={0.04} c={PINK} e={PINK} />{[-1, 1].map((s) => <Cy key={'a' + s} p={[s * 0.27, 0.45, 0]} a={[0.04, 0.04, 0.3]} c={PURPLE} rot={[0, 0, s * 0.4]} />)}</group></Bob>;
    case 'rocketmodel': return <group><Cy p={[0, 0.04, 0]} a={[0.34, 0.38, 0.08]} c={INK} /><Cy p={[0, 0.55, 0]} a={[0.14, 0.14, 0.7]} c={WHITE} /><mesh position={[0, 1.02, 0]}><coneGeometry args={[0.14, 0.26, 20]} /><Mat c={PINK} /></mesh><S p={[0, 0.66, 0.13]} r={0.05} c={SKY} e={SKY} ei={0.5} />{[0, 2.1, 4.2].map((a, i) => <B key={i} p={[Math.sin(a) * 0.16, 0.3, Math.cos(a) * 0.16]} s={[0.04, 0.24, 0.18]} c={PURPLE} rot={[0, a, 0]} />)}</group>;
    case 'globe': return <group><Cy p={[0, 0.03, 0]} a={[0.16, 0.18, 0.06]} c={INK} /><Cy p={[0, 0.25, 0]} a={[0.02, 0.02, 0.4]} c={INK} /><Spin speed={0.8} p={[0, 0.5, 0]}><S r={0.22} c={SKY} />{[[0.1, 0.08, 0.17], [-0.15, -0.04, 0.14], [0.05, -0.12, -0.18], [-0.08, 0.12, -0.17]].map(([x, y, z], i) => <S key={i} p={[x, y, z]} r={0.08} s={[1, 0.6, 0.5]} c="#7bdc5a" />)}</Spin></group>;
    case 'fishtank': return <group><B p={[0, 0.3, 0]} s={[1.8, 0.6, 0.7]} c={INK} /><B p={[0, 0.95, 0]} s={[1.7, 0.7, 0.6]} c="#7fd6ff" o={0.35} r={0.05} /><B p={[0, 0.65, 0]} s={[1.7, 0.06, 0.6]} c="#ffe08a" />{[0, 1, 2].map((i) => <Spin key={i} speed={0.6 + i * 0.3} p={[0, 0.85 + i * 0.12, 0]}><group position={[0.45 + i * 0.1, 0, 0]} rotation={[0, Math.PI / 2, 0]}><S r={0.06} s={[1.4, 1, 0.6]} c={[PINK, SUN, '#ff7a3d'][i]} /></group></Spin>)}<B p={[0, 1.32, 0]} s={[1.8, 0.04, 0.7]} c={INK} /></group>;
    case 'plant': return <group><Cy p={[0, 0.15, 0]} a={[0.18, 0.14, 0.3]} c={PINK} />{[0, 1.25, 2.5, 3.75, 5].map((a, i) => <S key={i} p={[Math.cos(a) * 0.1, 0.45 + (i % 2) * 0.1, Math.sin(a) * 0.1]} r={0.14} s={[0.6, 1.2, 0.6]} c={['#3ee0b5', '#7bdc5a'][i % 2]} />)}</group>;
    case 'tree': return <group><Cy p={[0, 0.2, 0]} a={[0.25, 0.2, 0.4]} c={WHITE} /><Cy p={[0, 0.7, 0]} a={[0.05, 0.07, 0.7]} c={WOOD} /><S p={[0, 1.25, 0]} r={0.42} c="#7bdc5a" /><S p={[0.2, 1.05, 0.1]} r={0.26} c="#3ee0b5" /></group>;
    case 'bookshelf': return <group><B p={[0, 0.9, 0]} s={[1.8, 1.8, 0.45]} c={WOOD} r={0.7} />{[0.35, 0.9, 1.45].map((y, k) => <group key={y}><B p={[0, y - 0.05, 0.05]} s={[1.68, 0.4, 0.4]} c="#8d5532" />{Array.from({ length: 9 }, (_, i) => <B key={i} p={[-0.72 + i * 0.18, y - 0.06, 0.1]} s={[0.12, 0.3 + ((i * 7) % 3) * 0.04, 0.3]} c={[PINK, SKY, SUN, MINT, PURPLE, '#ff7a3d'][(i + k * 2) % 6]} />)}</group>)}</group>;
    case 'couch': return <group><B p={[0, 0.25, 0.05]} s={[1.8, 0.4, 0.8]} c={PURPLE} r={0.8} /><B p={[0, 0.6, -0.3]} s={[1.8, 0.6, 0.22]} c={PURPLE} r={0.8} />{[-1, 1].map((s) => <B key={s} p={[s * 0.85, 0.45, 0.05]} s={[0.2, 0.5, 0.8]} c="#6a3de0" r={0.8} />)}<B p={[-0.4, 0.5, 0.05]} s={[0.7, 0.12, 0.65]} c="#9d78ff" r={0.9} /><B p={[0.4, 0.5, 0.05]} s={[0.7, 0.12, 0.65]} c="#9d78ff" r={0.9} /></group>;
    case 'beanbag': return <group><S p={[0, 0.25, 0]} r={0.42} s={[1, 0.65, 1]} c={c || PINK} ro={0.9} /><S p={[0, 0.42, -0.18]} r={0.3} s={[1.1, 0.9, 0.6]} c={c || PINK} ro={0.9} /></group>;
    case 'rug': return <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.95, 40]} /><Mat c={c || '#ffd6ec'} r={0.95} /></mesh>;
    case 'lamp': return <group><Cy p={[0, 0.03, 0]} a={[0.18, 0.2, 0.06]} c={INK} /><Cy p={[0, 0.7, 0]} a={[0.025, 0.025, 1.3]} c={INK} /><Cy p={[0, 1.38, 0]} a={[0.15, 0.28, 0.32]} c={SUN} e={SUN} ei={0.6} /><pointLight position={[0, 1.2, 0]} color="#fff1c2" intensity={2.5} distance={4} /></group>;
    case 'nappod': return <group><B p={[0, 0.2, 0]} s={[1.8, 0.4, 0.9]} c={WHITE} /><B p={[0.05, 0.47, 0]} s={[1.6, 0.14, 0.8]} c={SKY} r={0.9} /><B p={[-0.65, 0.58, 0]} s={[0.35, 0.12, 0.6]} c={WHITE} r={0.9} /><mesh position={[0, 0.4, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.55]}><cylinderGeometry args={[0.9, 0.9, 1.8, 24, 1, true, 0, Math.PI]} /><meshStandardMaterial color={PURPLE} transparent opacity={0.25} side={THREE.DoubleSide} /></mesh></group>;
    case 'trampoline': return <group>{[0, 1.57, 3.14, 4.71].map((a, i) => <Cy key={i} p={[Math.cos(a + 0.78) * 0.75, 0.18, Math.sin(a + 0.78) * 0.75]} a={[0.04, 0.04, 0.36]} c={INK} />)}<Cy p={[0, 0.37, 0]} a={[0.95, 0.95, 0.06, 32]} c={SKY} /><Cy p={[0, 0.4, 0]} a={[0.8, 0.8, 0.02, 32]} c={INK} /></group>;
    case 'arcade': return <group><B p={[0, 0.85, 0]} s={[0.7, 1.7, 0.6]} c={PURPLE} /><B p={[0, 1.2, 0.29]} s={[0.55, 0.42, 0.04]} c={INK} /><B p={[0, 1.2, 0.31]} s={[0.48, 0.36, 0.01]} c={MINT} e={MINT} ei={0.9} /><B p={[0, 0.82, 0.38]} s={[0.6, 0.06, 0.3]} c={INK} rot={[0.3, 0, 0]} /><S p={[-0.12, 0.88, 0.42]} r={0.04} c={PINK} e={PINK} /><S p={[0.12, 0.88, 0.42]} r={0.04} c={SUN} e={SUN} /><B p={[0, 1.6, 0.25]} s={[0.66, 0.16, 0.12]} c={SUN} e={SUN} ei={0.6} /></group>;
    case 'lavalamp': return <group><Cy p={[0, 0.08, 0]} a={[0.1, 0.14, 0.16]} c={INK} /><Cy p={[0, 0.38, 0]} a={[0.07, 0.11, 0.45]} c={PINK} o={0.55} e={PINK} ei={0.4} /><Bob amp={0.12} speed={1.1} p={[0, 0.38, 0]}><S r={0.05} c={SUN} e={SUN} /></Bob><Bob amp={0.1} speed={0.8} p={[0.01, 0.32, 0]}><S r={0.04} c={SUN} e={SUN} /></Bob><Cy p={[0, 0.65, 0]} a={[0.05, 0.07, 0.08]} c={INK} /></group>;
    case 'discoball': return <group><Cy p={[0, 1.7, 0]} a={[0.01, 0.01, 1.0]} c={INK} /><Spin speed={0.8} p={[0, 1.05, 0]}><mesh><icosahedronGeometry args={[0.3, 1]} /><meshStandardMaterial color="#e8e4ff" metalness={1} roughness={0.1} flatShading /></mesh></Spin><Sparkles count={18} scale={[2.5, 1.6, 2.5]} position={[0, 1, 0]} size={4} color="#ffffff" /><pointLight position={[0, 1, 0]} color="#ff9ad0" intensity={1.5} distance={4} /></group>;
    case 'ballpit': return <group><Cy p={[0, 0.25, 0]} a={[0.95, 0.95, 0.5, 32]} c={SKY} o={0.5} />{Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = 0.15 + (i % 6) * 0.13; return <S key={i} p={[Math.cos(a) * r, 0.3 + (i % 3) * 0.1, Math.sin(a) * r]} r={0.12} c={[PINK, SUN, MINT, PURPLE, '#ff5f5f'][i % 5]} />; })}</group>;
    case 'trophy-rookie': case 'trophy-star': case 'trophy-galaxy': {
      const m = id === 'trophy-galaxy' ? SUN : id === 'trophy-star' ? '#d9e2ff' : '#e08a4f';
      return <group><B p={[0, 0.1, 0]} s={[0.42, 0.2, 0.42]} c={INK} /><B p={[0, 0.25, 0]} s={[0.3, 0.1, 0.3]} c={WHITE} /><Cy p={[0, 0.38, 0]} a={[0.04, 0.08, 0.16]} c={m} m={0.9} r={0.2} /><Cy p={[0, 0.62, 0]} a={[0.22, 0.08, 0.34, 24]} c={m} m={0.9} r={0.2} />{[-1, 1].map((s) => <mesh key={s} position={[s * 0.22, 0.64, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.08, 0.025, 8, 20, Math.PI]} /><Mat c={m} m={0.9} r={0.2} /></mesh>)}{id === 'trophy-galaxy' && <Sparkles count={12} scale={[0.8, 0.8, 0.8]} position={[0, 0.7, 0]} size={3} color={SUN} />}</group>;
    }
    case 'meteorite': return <group><Cy p={[0, 0.3, 0]} a={[0.2, 0.25, 0.6]} c={WHITE} /><Bob amp={0.05} p={[0, 0.82, 0]}><mesh><dodecahedronGeometry args={[0.2, 0]} /><Mat c="#5a4a6a" r={0.9} m={0.4} /></mesh></Bob><mesh position={[0, 0.82, 0]}><sphereGeometry args={[0.32, 16, 12]} /><meshStandardMaterial color={SKY} transparent opacity={0.18} /></mesh></group>;
    case 'butterfly-dome': return <group><Cy p={[0, 0.05, 0]} a={[0.36, 0.38, 0.1]} c={WOOD} /><mesh position={[0, 0.1, 0]}><sphereGeometry args={[0.36, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#e6f7ff" transparent opacity={0.3} /></mesh><S p={[0, 0.2, 0]} r={0.1} c="#7bdc5a" />{[0, 1].map((i) => <Spin key={i} speed={1.5 + i} p={[0, 0.3 + i * 0.1, 0]}><group position={[0.18, 0, 0]}><Bob amp={0.03} speed={8}>{[-1, 1].map((s) => <mesh key={s} position={[0, 0, s * 0.03]} rotation={[0, s * 0.5, 0]}><circleGeometry args={[0.05, 8]} /><meshStandardMaterial color={[SUN, PINK][i]} side={THREE.DoubleSide} /></mesh>)}</Bob></group></Spin>)}</group>;
    // wall things: drawn facing +z, centered on the wall spot
    case 'chalkboard': return <group><B s={[1.8, 1.1, 0.06]} c={WOOD} /><B p={[0, 0, 0.035]} s={[1.65, 0.95, 0.01]} c="#2f5a45" r={0.9} /><Label position={[0, 0.12, 0.05]} fontSize={0.2} color="#ffffff">E = mc²</Label><Label position={[0, -0.18, 0.05]} fontSize={0.13} color="#ffd23f">H₂O + CO₂</Label></group>;
    case 'poster-planets': return <group><B s={[0.8, 1.0, 0.03]} c="#1b1048" /><S p={[0, 0.1, 0.03]} r={0.16} s={[1, 1, 0.2]} c="#ffb23f" /><mesh position={[0, 0.1, 0.05]} rotation={[1.3, 0, 0.2]}><torusGeometry args={[0.25, 0.02, 6, 30]} /><Mat c="#ffd23f" /></mesh><S p={[-0.22, -0.28, 0.03]} r={0.07} s={[1, 1, 0.2]} c={SKY} /><S p={[0.24, -0.3, 0.03]} r={0.05} s={[1, 1, 0.2]} c={PINK} /></group>;
    case 'poster-violet': return <group><B s={[0.8, 1.0, 0.03]} c={PURPLE} /><Label position={[0, 0.3, 0.03]} fontSize={0.13} color="#ffffff">SCIENCE</Label><Label position={[0, 0.14, 0.03]} fontSize={0.1} color="#ffd23f">with Violet</Label><S p={[0, -0.22, 0.03]} r={0.16} s={[1, 1, 0.2]} c="#a86c48" /><S p={[0, -0.12, 0.02]} r={0.17} s={[1.1, 0.7, 0.2]} c="#2e1d0e" /></group>;
    case 'window': return <group><B s={[0.85, 0.95, 0.06]} c={WHITE} /><B p={[0, 0, 0.035]} s={[0.72, 0.82, 0.01]} c="#a8e6ff" e="#a8e6ff" ei={0.4} /><B p={[0, 0, 0.05]} s={[0.04, 0.82, 0.02]} c={WHITE} /><B p={[0, 0, 0.05]} s={[0.72, 0.04, 0.02]} c={WHITE} /></group>;
    case 'neon': return <group><B s={[1.7, 0.7, 0.04]} c="#1b1048" /><Label position={[0, 0, 0.04]} fontSize={0.42} color="#ff5fa2" outlineWidth={0.015} outlineColor="#ffffff">LAB</Label><pointLight position={[0, 0, 0.5]} color="#ff5fa2" intensity={1.5} distance={3} /></group>;
    case 'trophies': return <group><B p={[0, -0.3, 0.1]} s={[1.8, 0.06, 0.3]} c={WOOD} />{[-0.6, 0, 0.6].map((x, i) => <group key={i} position={[x, -0.27, 0.1]}><Cy p={[0, 0.05, 0]} a={[0.08, 0.1, 0.1]} c={INK} /><Cy p={[0, 0.22, 0]} a={[0.13, 0.05, 0.22]} c={[SUN, '#c9c4d9', '#c8875a'][i]} m={0.8} r={0.2} /></group>)}</group>;
    default: return <B p={[0, 0.4, 0]} s={[0.8, 0.8, 0.8]} c={PINK} />;
  }
};

// ---------------- where things go ----------------
export function worldPos(it: { id: string; x: number; z: number; y: number; r: number; wall?: 'back' | 'left' }, N: number): { p: V; rot: number } {
  const [w, d] = dims(it.id, it.wall ? 0 : it.r);
  if (it.wall === 'back') return { p: [-N / 2 + it.x + w / 2, WALL_Y, -N / 2 + 0.06], rot: 0 };
  if (it.wall === 'left') return { p: [-N / 2 + 0.06, WALL_Y, -N / 2 + it.x + w / 2], rot: Math.PI / 2 };
  return { p: [-N / 2 + it.x + w / 2, it.y, -N / 2 + it.z + d / 2], rot: (it.r * Math.PI) / 2 };
}

const PlacedItem: React.FC<{ it: Placed; N: number; selected: boolean; onClick: (e: ThreeEvent<MouseEvent>) => void; onMove: (e: ThreeEvent<PointerEvent>) => void }> = ({ it, N, selected, onClick, onMove }) => {
  const { p, rot } = worldPos(it, N);
  const [w, d] = dims(it.id, 0);
  return (
    <group position={p} rotation={[0, rot, 0]} onClick={onClick} onPointerMove={onMove}>
      <Model id={it.id} c={it.c} />
      {selected && <mesh position={[0, it.wall ? 0 : 0.04, it.wall ? 0.1 : 0]} rotation={it.wall ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}><ringGeometry args={[Math.max(w, d) * 0.55, Math.max(w, d) * 0.64, 40]} /><meshBasicMaterial color={SUN} toneMapped={false} /></mesh>}
    </group>
  );
};

// ---------------- the player in explore mode ----------------
const Walker: React.FC<{ look: Look; target: React.MutableRefObject<{ x: number; y: number; z: number } | null>; start: V; hop: React.MutableRefObject<number>; online?: boolean }> = ({ look, target, start, hop, online }) => {
  const g = useRef<THREE.Group>(null); const walk = useRef(0);
  useFrame((_, dt) => {
    const o = g.current; if (!o) return;
    const t = target.current;
    if (t) {
      const dx = t.x - o.position.x, dz = t.z - o.position.z, dist = Math.hypot(dx, dz);
      if (dist > 0.05) { const step = Math.min(dist, dt * 2.6); o.position.x += (dx / dist) * step; o.position.z += (dz / dist) * step; o.rotation.y = Math.atan2(dx, dz); walk.current = Math.min(1, walk.current + dt * 4); }
      else walk.current = Math.max(0, walk.current - dt * 4);
      o.position.y += (t.y - o.position.y) * Math.min(1, dt * 10);
    }
    if (online) sendMove([o.position.x, o.position.y, o.position.z, o.rotation.y, walk.current > 0.5 ? 1 : 0]);
  });
  return <group ref={g} position={start}><Scientist look={look} walk={walk} happy={hop} scale={0.6} />{online && <MyBubble y={2.75} />}</group>;
};

// ---------------- the room ----------------
export type LabProps = {
  plot: Plot; lab: LabState; look: Look; mode: 'build' | 'explore'; ghost: Ghost; selected: number | null;
  onHover: (c: Cell | null) => void; onCell: (c: Cell) => void; onItem: (it: Placed, c: Cell) => void;
  walkTarget: React.MutableRefObject<{ x: number; y: number; z: number } | null>; hop: React.MutableRefObject<number>;
  online?: boolean; // friends can be in the lab with you
};
export default function LabBuilder(props: LabProps) {
  const N = props.plot.size;
  return (
    <FastCanvas seeThrough loading="Unlocking your lab…" dpr={[1, 1.75]} camera={{ position: [N * 1.05, N * 1.15, N * 1.4], fov: 40, near: 0.1, far: 300 }} gl={{ antialias: true, alpha: true }}>
      <Room {...props} />
      <FitCamera N={N} />
      <OrbitControls target={[0, -0.9, 0]} enablePan={false} minPolarAngle={0.35} maxPolarAngle={1.28} minDistance={N * 0.6} maxDistance={N * 2.6} minAzimuthAngle={-0.35} maxAzimuthAngle={1.9} makeDefault />
    </FastCanvas>
  );
}

// start far enough back that the whole room fits, closer on wide screens, further on phones
function FitCamera({ N }: { N: number }) {
  const { camera, size } = useThree();
  React.useLayoutEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect < 0.8 ? 2.1 : aspect < 1.2 ? 1.6 : 1.25;
    camera.position.set(N * 0.72 * k, N * 0.8 * k, N * 0.95 * k);
    camera.lookAt(0, -0.9, 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [N]);
  return null;
}

function Room({ plot, lab, look, mode, ghost, selected, onHover, onCell, onItem, walkTarget, hop, online }: LabProps) {
  const N = plot.size;
  const wall = WALLS.find((w) => w.id === lab.wall) || WALLS[0];
  const floor = FLOORS.find((f) => f.id === lab.floor) || FLOORS[0];
  const floorTex = useMemo(() => pattern(floor.pattern, floor.color, N / 2), [floor, N]);
  const wallTex = useMemo(() => pattern(wall.pattern, wall.color, N / 2), [wall, N]);
  const clicky = (e: ThreeEvent<MouseEvent>) => e.delta < 8;
  const cellOf = (p: THREE.Vector3): Cell => ({ x: Math.min(N - 1, Math.max(0, Math.floor(p.x + N / 2))), z: Math.min(N - 1, Math.max(0, Math.floor(p.z + N / 2))) });
  const wallCell = (e: ThreeEvent<PointerEvent | MouseEvent>, side: 'back' | 'left'): Cell => ({ x: Math.max(0, Math.min(N - 1, Math.floor((side === 'back' ? e.point.x : e.point.z) + N / 2))), z: 0, wall: side });
  const ghostPos = ghost ? worldPos(ghost, N) : null;
  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#fff4ff', '#6a4bd0', 0.9]} />
      <directionalLight position={[N * 0.6, N * 1.2, N * 0.8]} intensity={1.8} />
      <Environment resolution={64} frames={1}><Lightformer intensity={1.5} position={[0, 6, 6]} scale={[12, 6, 1]} /><Lightformer intensity={0.8} color="#ffc2e6" position={[-6, 3, 0]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} /></Environment>

      {/* the lot: a chunk of the planet with the lab on it */}
      <mesh position={[0, -0.75, 0]}><cylinderGeometry args={[N * 0.8, N * 0.66, 1.3, 48]} /><meshStandardMaterial color={plot.ground} roughness={0.85} /></mesh>
      <mesh position={[0, -1.4 - N * 0.3, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[N * 0.66, N * 0.6, 48]} /><meshStandardMaterial color={new THREE.Color(plot.ground).multiplyScalar(0.72)} roughness={0.9} /></mesh>
      {/* floor */}
      <mesh position={[0, -0.1, 0]}><boxGeometry args={[N + 0.3, 0.2, N + 0.3]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}
        onPointerMove={(e) => { e.stopPropagation(); onHover(cellOf(e.point)); }} onPointerLeave={() => onHover(null)}
        onClick={(e) => { if (!clicky(e)) return; e.stopPropagation(); onCell(cellOf(e.point)); }}>
        <planeGeometry args={[N, N]} /><meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      {mode === 'build' && <gridHelper args={[N, N, '#ffffff', '#ffffff']} position={[0, 0.012, 0]} material-transparent material-opacity={0.25} />}
      {/* the two back walls */}
      <mesh position={[0, WALL_H / 2, -N / 2 - 0.1]} onPointerMove={(e) => { e.stopPropagation(); onHover(wallCell(e, 'back')); }} onClick={(e) => { if (!clicky(e)) return; e.stopPropagation(); onCell(wallCell(e, 'back')); }}>
        <boxGeometry args={[N + 0.3, WALL_H, 0.2]} /><meshStandardMaterial map={wallTex} roughness={0.85} />
      </mesh>
      <mesh position={[-N / 2 - 0.1, WALL_H / 2, 0]} onPointerMove={(e) => { e.stopPropagation(); onHover(wallCell(e, 'left')); }} onClick={(e) => { if (!clicky(e)) return; e.stopPropagation(); onCell(wallCell(e, 'left')); }}>
        <boxGeometry args={[0.2, WALL_H, N + 0.1]} /><meshStandardMaterial map={wallTex} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.12, -N / 2 + 0.02]}><boxGeometry args={[N, 0.24, 0.06]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh position={[-N / 2 + 0.02, 0.12, 0]}><boxGeometry args={[0.06, 0.24, N]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh position={[0, WALL_H + 0.08, -N / 2 - 0.1]}><boxGeometry args={[N + 0.5, 0.18, 0.4]} /><meshStandardMaterial color="#7c4dff" /></mesh>
      <mesh position={[-N / 2 - 0.1, WALL_H + 0.08, 0]}><boxGeometry args={[0.4, 0.18, N + 0.5]} /><meshStandardMaterial color="#7c4dff" /></mesh>

      {/* everything in the lab */}
      {lab.items.map((it) => (
        <PlacedItem key={it.u} it={it} N={N} selected={selected === it.u}
          onMove={(e) => { if (mode !== 'build') return; e.stopPropagation(); onHover(it.wall ? { x: it.x, z: 0, wall: it.wall } : cellOf(e.point)); }}
          onClick={(e) => { if (!clicky(e)) return; e.stopPropagation(); onItem(it, it.wall ? { x: it.x, z: 0, wall: it.wall } : cellOf(e.point)); }} />
      ))}

      {/* what you're about to place */}
      {mode === 'build' && ghost && ghostPos && (
        <group position={ghostPos.p} rotation={[0, ghostPos.rot, 0]}>
          <Model id={ghost.id} c={ghost.c} />
          {!ghost.wall && (() => { const [w, d] = dims(ghost.id, 0); return <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshBasicMaterial color={ghost.ok ? '#3ee0b5' : '#ff4d4d'} transparent opacity={0.45} depthWrite={false} /></mesh>; })()}
          {ghost.wall && (() => { const [w] = dims(ghost.id, 0); return <mesh position={[0, 0, 0.12]}><planeGeometry args={[w, 1.2]} /><meshBasicMaterial color={ghost.ok ? '#3ee0b5' : '#ff4d4d'} transparent opacity={0.3} depthWrite={false} /></mesh>; })()}
        </group>
      )}

      {mode === 'explore' && <Walker look={look} target={walkTarget} start={[0.5, 0, N / 2 - 1.5]} hop={hop} online={online} />}
      {online && <LabGuests />}
      <Sparkles count={24} scale={[N, 3, N]} position={[0, 2, 0]} size={3} color="#ffffff" speed={0.3} opacity={0.5} />
    </>
  );
}
