// The things kids hold while they play at home (a book, a smoothie, a guitar…) and the little pictures that float
// around them (Z's, music notes, hearts, bubbles…). Used for you (RoomPlay) and for friends in the room (LabGuests).
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Cy, S, RB, B } from './Furniture';
import { headSpot } from './poses';
import type { Fx, Hold, PoseId } from '../data/play';

// ---------------- things to hold ----------------
type V = [number, number, number];
const RED = '#ff4d5a', WOOD = '#c8875a', INK = '#2b1a4a', SUN = '#ffd23f', STEEL = '#c9cfe0', PINK = '#ff5fa2', SKY = '#46c2ff', CREAM = '#fff4e0';
const Cup: React.FC<{ c: string; inside: string; straw?: boolean }> = ({ c, inside, straw }) => <group><Cy a={[0.13, 0.1, 0.26]} c={c} /><Cy p={[0, 0.125, 0]} a={[0.11, 0.11, 0.02]} c={inside} />{straw && <Cy p={[0.03, 0.22, 0]} a={[0.02, 0.02, 0.3, 8]} c={RED} rot={[0, 0, -0.2]} />}</group>;
const Gum: React.FC = () => { const g = useRef<THREE.Mesh>(null), t = useRef(0); useFrame((_, dt) => { t.current += dt; g.current?.scale.setScalar(0.15 + Math.min(1, t.current / 3.2) * 0.85); }); return <mesh ref={g}><sphereGeometry args={[0.34, 20, 16]} /><meshStandardMaterial color={PINK} transparent opacity={0.8} roughness={0.15} /></mesh>; };
const Juggle: React.FC = () => { const g = useRef<THREE.Group>(null), t = useRef(0); useFrame((_, dt) => { t.current += dt; g.current?.children.forEach((o, i) => { const a = t.current * 5 + (i * Math.PI * 2) / 3; o.position.set(Math.cos(a) * 0.5, 0.45 + Math.sin(a) * 0.7, 0); }); }); return <group ref={g}><S r={0.13} c={RED} /><S r={0.13} c={SUN} /><S r={0.13} c={SKY} /></group>; };
/** where each thing goes: in the right hand (upright when the arm points forward), on the body, on the head, or under the feet */
const HOLD: Record<Hold, { at: 'hand' | 'body' | 'head' | 'feet'; p?: V; rot?: V; node: React.ReactNode }> = {
  apple: { at: 'hand', node: <group><S r={0.15} c={RED} /><Cy p={[0, 0.17, 0]} a={[0.015, 0.015, 0.1, 6]} c={WOOD} /><S p={[0.05, 0.19, 0]} r={0.05} s={[1.3, 0.4, 0.8]} c="#7bdc5a" /></group> },
  carrot: { at: 'hand', node: <group rotation={[Math.PI, 0, 0]}><mesh><coneGeometry args={[0.09, 0.42, 12]} /><meshStandardMaterial color="#ff9a3d" /></mesh><S p={[0, -0.24, 0]} r={0.08} s={[1, 1.3, 1]} c="#7bdc5a" /></group> },
  cookie: { at: 'hand', node: <group rotation={[Math.PI / 2, 0, 0]}><Cy a={[0.17, 0.17, 0.05]} c="#d9a066" />{[[0.06, 0.05], [-0.07, 0.02], [0.02, -0.08]].map(([x, z], i) => <S key={i} p={[x, 0.03, z]} r={0.03} c="#5a3a1a" />)}</group> },
  cake: { at: 'hand', node: <group><Cy p={[0, -0.09, 0]} a={[0.2, 0.17, 0.03]} c="#ffffff" /><RB s={[0.2, 0.18, 0.24]} c="#ffb3d1" rad={0.03} /><S p={[0, 0.13, 0]} r={0.05} c={RED} /></group> },
  food: { at: 'hand', node: <group><Cy a={[0.02, 0.02, 0.36, 8]} c={STEEL} /><S p={[0, 0.22, 0]} r={0.1} c="#ff9a3d" /></group> },
  smoothie: { at: 'hand', node: <Cup c="#ffe3f0" inside={PINK} straw /> }, cup: { at: 'hand', node: <Cup c="#ffffff" inside={SKY} /> }, cocoa: { at: 'hand', node: <Cup c={SKY} inside="#6b3e1f" /> },
  popcorn: { at: 'hand', node: <group><Cy a={[0.13, 0.1, 0.24]} c={RED} /><S p={[0, 0.13, 0]} r={0.11} s={[1, 0.6, 1]} c={SUN} /></group> },
  gum: { at: 'head', p: [0, -0.18, 0.85], node: <Gum /> },
  book: { at: 'body', p: [0, 1.28, 0.72], rot: [-0.75, 0, 0], node: <group>{[-1, 1].map((s) => <group key={s} position={[s * 0.19, 0, 0]} rotation={[0, s * -0.22, 0]}><B s={[0.38, 0.5, 0.05]} c={PINK} /><B p={[0, 0, 0.035]} s={[0.34, 0.45, 0.03]} c={CREAM} /></group>)}</group> },
  chalk: { at: 'hand', node: <Cy a={[0.035, 0.035, 0.2, 8]} c="#ffffff" /> }, pencil: { at: 'hand', node: <group><Cy a={[0.035, 0.035, 0.34, 6]} c={SUN} /><Cy p={[0, 0.19, 0]} a={[0.036, 0.036, 0.05, 6]} c={PINK} /></group> },
  can: { at: 'hand', node: <group><Cy a={[0.15, 0.17, 0.28]} c={SKY} /><Cy p={[0, 0.02, 0.24]} a={[0.03, 0.04, 0.32, 8]} c={SKY} rot={[0.9, 0, 0]} /><mesh position={[0, 0.12, -0.12]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.13, 0.025, 8, 20]} /><meshStandardMaterial color="#ffffff" /></mesh></group> },
  flask: { at: 'hand', node: <group><mesh><coneGeometry args={[0.17, 0.32, 20]} /><meshStandardMaterial color="#3ee0b5" emissive="#3ee0b5" emissiveIntensity={0.4} /></mesh><Cy p={[0, 0.16, 0]} a={[0.05, 0.05, 0.16]} c="#ffffff" /></group> },
  hammer: { at: 'hand', node: <group><Cy p={[0, 0.12, 0]} a={[0.035, 0.035, 0.5, 8]} c={WOOD} /><RB p={[0, 0.38, 0]} s={[0.14, 0.14, 0.34]} c={STEEL} rad={0.03} /></group> },
  wrench: { at: 'hand', node: <group><RB p={[0, 0.12, 0]} s={[0.07, 0.44, 0.05]} c={STEEL} rad={0.02} /><mesh position={[0, 0.4, 0]} rotation={[0, 0, 2.3]}><torusGeometry args={[0.09, 0.035, 8, 20, 4.7]} /><meshStandardMaterial color={STEEL} metalness={0.5} roughness={0.3} /></mesh></group> },
  spoon: { at: 'hand', node: <group rotation={[Math.PI, 0, 0]}><Cy p={[0, 0.14, 0]} a={[0.025, 0.025, 0.44, 8]} c={WOOD} /><S p={[0, 0.38, 0]} r={0.08} s={[1, 1.2, 0.5]} c={WOOD} /></group> },
  slime: { at: 'body', p: [0, 0.98, 0.72], node: <group><S r={0.2} s={[1.5, 0.8, 1]} c="#7bdc5a" e="#7bdc5a" ei={0.3} /><S p={[0.05, -0.22, 0]} r={0.08} s={[0.7, 1.8, 0.7]} c="#7bdc5a" e="#7bdc5a" ei={0.3} /></group> },
  guitar: { at: 'body', p: [0, 0.92, 0.62], rot: [0, 0, 1.15], node: <group><S r={0.3} s={[1, 1, 0.35]} c="#ff9a3d" /><S p={[0, 0.3, 0]} r={0.22} s={[1, 1, 0.42]} c="#ff9a3d" /><Cy p={[0, 0.08, 0.1]} a={[0.09, 0.09, 0.02]} c={INK} rot={[Math.PI / 2, 0, 0]} /><RB p={[0, 0.75, 0.04]} s={[0.09, 0.7, 0.06]} c={WOOD} rad={0.02} /><RB p={[0, 1.14, 0.04]} s={[0.15, 0.18, 0.06]} c={INK} rad={0.02} /></group> },
  cone: { at: 'head', p: [0, 0.95, 0], node: <group><mesh><coneGeometry args={[0.36, 0.9, 20]} /><meshStandardMaterial color="#ff9a3d" /></mesh><Cy p={[0, -0.02, 0]} a={[0.15, 0.2, 0.13]} c="#ffffff" /><RB p={[0, -0.44, 0]} s={[0.85, 0.08, 0.85]} c="#ff9a3d" rad={0.03} /></group> },
  balloon: { at: 'body', p: [0.86, 2.1, 0.12], node: <group><Cy p={[0, 0.3, 0]} a={[0.01, 0.01, 1.1, 6]} c="#ffffff" />{([[-0.25, 1.05, PINK], [0.2, 1.2, SUN], [0, 1.5, SKY]] as [number, number, string][]).map(([x, y, c]) => <S key={c} p={[x, y, 0]} r={0.32} s={[1, 1.15, 1]} c={c} ro={0.2} />)}</group> },
  board: { at: 'feet', p: [0, -0.02, 0], node: <group><RB s={[0.42, 0.08, 1.5]} c={PINK} rad={0.035} />{[-0.5, 0.5].map((z) => <Cy key={z} p={[0, -0.07, z]} a={[0.07, 0.07, 0.4, 12]} c={SUN} rot={[0, 0, Math.PI / 2]} />)}</group> },
  balls: { at: 'body', p: [0, 1.7, 0.75], node: <Juggle /> },
};
const Blanket: React.FC = () => <group position={[0, 0.62, 0.05]}><mesh scale={[0.7, 0.9, 0.5]}><sphereGeometry args={[1, 28, 18]} /><meshStandardMaterial color="#9d78ff" roughness={0.9} /></mesh><mesh position={[0, 0.6, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[0.96, 0.7, 1]}><torusGeometry args={[0.55, 0.07, 10, 32]} /><meshStandardMaterial color={CREAM} roughness={0.9} /></mesh></group>;
/** the parts to hang on the scientist for a pose */
export function heldParts(hold: Hold | undefined, pose: PoseId) {
  const h = hold && HOLD[hold], node = h ? <group position={h.p} rotation={h.rot}>{h.node}</group> : null;
  return { hand: h?.at === 'hand' ? node : null, onBody: h?.at === 'body' ? node : pose === 'sleep' ? <Blanket /> : null, onHead: h?.at === 'head' ? node : null, atFeet: h?.at === 'feet' ? node : null };
}

// ---------------- little pictures that float around ----------------
const pics = new Map<string, THREE.CanvasTexture>();
function picture(ch: string) {
  let t = pics.get(ch); if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (ch === 'Z') { g.font = '104px "Titan One", "Fredoka", system-ui, sans-serif'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#5b2fd0'; g.strokeText('Z', 64, 68); g.fillStyle = '#ffffff'; g.fillText('Z', 64, 68); }
  else if (ch === 'o') { g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fillStyle = 'rgba(190,235,255,.45)'; g.fill(); g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); g.beginPath(); g.ellipse(44, 42, 13, 8, -0.7, 0, 7); g.fillStyle = '#ffffff'; g.fill(); }
  else if (ch === 'puff') { const r = g.createRadialGradient(64, 64, 6, 64, 64, 60); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
  else if (ch[0] === '#') { g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fillStyle = ch; g.fill(); g.beginPath(); g.ellipse(46, 42, 14, 9, -0.7, 0, 7); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); }
  else { g.font = '92px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; g.fillStyle = '#7c4dff'; g.fillText(ch, 64, 70); }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; pics.set(ch, t); return t;
}
type Flow = 'zzz' | 'rise' | 'burst' | 'orbit' | 'fall' | 'pour';
const FX: Record<Fx, { pics: string[]; from: 'head' | 'item' | 'kid'; flow: Flow; n: number; life: number; size: number }> = {
  zzz: { pics: ['Z'], from: 'head', flow: 'zzz', n: 3, life: 2.7, size: 0.56 },
  notes: { pics: ['🎵', '🎶'], from: 'head', flow: 'rise', n: 6, life: 2, size: 0.4 }, hearts: { pics: ['❤️', '💜'], from: 'head', flow: 'rise', n: 6, life: 1.8, size: 0.34 },
  stars: { pics: ['⭐', '✨'], from: 'head', flow: 'burst', n: 8, life: 1.2, size: 0.3 }, yum: { pics: ['😋', '✨', '❤️'], from: 'head', flow: 'rise', n: 4, life: 1.8, size: 0.32 },
  steam: { pics: ['puff'], from: 'item', flow: 'rise', n: 8, life: 1.6, size: 0.55 }, drops: { pics: ['💧'], from: 'item', flow: 'pour', n: 9, life: 0.8, size: 0.2 },
  bubbles: { pics: ['o'], from: 'item', flow: 'rise', n: 10, life: 1.9, size: 0.26 }, germs: { pics: ['🦠'], from: 'head', flow: 'orbit', n: 5, life: 9, size: 0.36 },
  space: { pics: ['🪐', '⭐', '🌍', '☄️', '🌙'], from: 'head', flow: 'orbit', n: 5, life: 9, size: 0.42 }, lava: { pics: ['#ff4d2e', '#ff9a3d', '#ffd23f'], from: 'item', flow: 'burst', n: 16, life: 1.2, size: 0.22 },
  bolts: { pics: ['⚡'], from: 'head', flow: 'burst', n: 9, life: 0.6, size: 0.4 }, petals: { pics: ['🌸', '🌼'], from: 'item', flow: 'fall', n: 10, life: 2, size: 0.24 },
  ideas: { pics: ['💡', '⭐', '🚀'], from: 'head', flow: 'rise', n: 3, life: 2, size: 0.42 }, code: { pics: ['👾', '⭐', '💜'], from: 'item', flow: 'rise', n: 6, life: 1.5, size: 0.3 },
  party: { pics: ['🎉', '#ff5fa2', '#ffd23f', '#46c2ff', '#3ee0b5'], from: 'head', flow: 'burst', n: 15, life: 1.4, size: 0.2 }, fish: { pics: ['#ffd23f', '#ff9a3d'], from: 'item', flow: 'pour', n: 9, life: 0.9, size: 0.1 },
  birds: { pics: ['🐦', '🐤'], from: 'item', flow: 'orbit', n: 4, life: 9, size: 0.4 }, toys: { pics: ['🧸', '🪀', '🚗', '🦖'], from: 'item', flow: 'burst', n: 8, life: 1.1, size: 0.36 },
  butterflies: { pics: ['🦋'], from: 'item', flow: 'orbit', n: 5, life: 9, size: 0.34 }, balls: { pics: ['#ff5fa2', '#ffd23f', '#3ee0b5', '#7c4dff', '#ff5f5f'], from: 'kid', flow: 'burst', n: 16, life: 1.1, size: 0.24 },
  hoop: { pics: ['#ff9a3d'], from: 'item', flow: 'burst', n: 0, life: 1, size: 0.3 }, ouch: { pics: ['💥', '⭐'], from: 'head', flow: 'burst', n: 6, life: 0.9, size: 0.34 },
  smoke: { pics: ['puff'], from: 'item', flow: 'fall', n: 10, life: 1.1, size: 0.6 }, frogs: { pics: ['🐸', '💚'], from: 'item', flow: 'burst', n: 5, life: 1.4, size: 0.34 },
};
// how high the interesting part of an item is
export const TOP: Record<string, number> = { volcano: 0.75, tesla: 1.15, tree: 1.6, 'tree-blossom': 1.9, pond: 0.25, rocketmodel: 0.5, stove: 1.15, sink: 1.1, birdbath: 0.95, fishtank: 1.35, 'jelly-tank': 1.3, 'toy-chest': 0.65, beakers: 1.1, slime: 0.8, 'flower-bed': 0.9, 'veggie-patch': 0.6, plant: 0.8, 'plant-monstera': 1.4, computer: 1.2, arcade: 1.3, 'rocking-rocket': 0.3, 'butterfly-dome': 0.6 };
const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };

export type Show = { fx?: Fx; pose: PoseId; t: number; left: number; pos: THREE.Vector3; yaw: number; item: V | null; kid?: number };
/** draws whatever the show says, every frame. at: a live picture of who's doing what */
export const FxCloud: React.FC<{ show: React.RefObject<Show>; fx: Fx }> = ({ show, fx }) => {
  const def = FX[fx], g = useRef<THREE.Group>(null);
  const mats = useMemo(() => Array.from({ length: def.n }, (_, i) => new THREE.SpriteMaterial({ map: picture(def.pics[i % def.pics.length]), transparent: true, depthWrite: false, toneMapped: false })), [def]);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  const o = useMemo(() => ({ from: new THREE.Vector3(), to: new THREE.Vector3() }), []);
  useFrame(() => {
    const s = show.current, grp = g.current; if (!s || !grp) return;
    const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw), at = (v: THREE.Vector3, x: number, y: number, z: number) => v.set(s.pos.x + x * cs + z * sn, s.pos.y + y, s.pos.z - x * sn + z * cs);
    const h = headSpot(s.pose);
    if (def.from === 'head') at(o.from, h[0], h[1], h[2]); else if (def.from === 'kid' || !s.item) at(o.from, 0, 0.9, def.from === 'kid' ? 0 : 0.6); else o.from.set(...s.item);
    at(o.to, 0.18, 1.05, 0.42); // the hand
    const fade = Math.min(1, Math.max(0, s.left * 4));
    grp.children.forEach((sp, i) => {
      const a = s.t - (i * def.life) / def.n, k = (a % def.life) / def.life, m = mats[i], r = rnd(i + Math.floor(Math.max(0, a) / def.life) * 17), q = rnd(i * 3 + 7), p = sp.position;
      const orbit = def.flow === 'orbit'; sp.visible = a > 0 || orbit; if (!sp.visible) return;
      let size = def.size, alpha = Math.min(1, k * 6) * Math.min(1, (1 - k) * 3);
      p.copy(o.from);
      if (def.flow === 'zzz') { p.x += k * 0.7 + Math.sin(k * 6) * 0.08; p.y += k * 1.5; p.z -= k * 0.25; size *= 0.45 + k * 0.85; }
      else if (def.flow === 'rise') { p.x += (r - 0.5) * 0.8 + Math.sin(k * 6 + i) * 0.12; p.z += (q - 0.5) * 0.6; p.y += k * 1.1; size *= 0.7 + k * 0.5; }
      else if (def.flow === 'burst') { const w = r * Math.PI * 2, d = k * (0.5 + q * 0.6); p.x += Math.cos(w) * d; p.z += Math.sin(w) * d; p.y += k * (1.5 + q * 0.8) - k * k * 1.9; }
      else if (def.flow === 'fall') { const w = r * Math.PI * 2, d = 0.2 + q * 0.55; p.x += Math.cos(w) * d * (0.6 + k); p.z += Math.sin(w) * d * (0.6 + k); p.y += 0.3 - k * (fx === 'smoke' ? 0.35 : 1.1); }
      else if (def.flow === 'pour') { p.lerpVectors(o.to, o.from, k); p.y += Math.sin(k * Math.PI) * 0.15; p.x += (r - 0.5) * 0.25 * k; }
      else { const w = s.t * 1.3 + (i / def.n) * Math.PI * 2; p.x += Math.cos(w) * 0.85; p.z += Math.sin(w) * 0.85; p.y += 0.1 + Math.sin(s.t * 2 + i * 2) * 0.18; alpha = Math.min(1, s.t * 3); }
      m.opacity = alpha * fade; sp.scale.setScalar(size);
    });
  });
  return <group ref={g}>{mats.map((m, i) => <sprite key={i} material={m} raycast={() => null} renderOrder={5} />)}</group>;
};
