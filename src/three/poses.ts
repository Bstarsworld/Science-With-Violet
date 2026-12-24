// How a scientist moves while playing with things at home. Every pose is a handful of numbers that change with time;
// Scientist.tsx blends smoothly from one to the next. (Arms: x swings them forward, out opens them to the side.)
import type { PoseId } from '../data/play';

export type PoseState = { id: PoseId; t: number; k: number; lift: number }; // k: 0 = standing as usual, 1 = all the way in the pose. lift: how high above the floor
/** body x,y,z · body turn x,y,z · left arm x,out · right arm x,out · left leg x,out · right leg x,out · head x,y,z · eyes open */
export type Joints = number[];
const sin = Math.sin, abs = Math.abs, PI = Math.PI;
type P = { y?: number; z?: number; rx?: number; ry?: number; rz?: number; l?: [number, number]; r?: [number, number]; ll?: [number, number]; lr?: [number, number]; h?: [number, number, number]; eyes?: number };
const LEGS: [number, number] = [-1.42, 0.12];

const POSE: Record<PoseId, (t: number) => P> = {
  stand: () => ({}),
  sleep: (t) => ({ y: 0.47 + sin(t * 2.4) * 0.02, rx: -PI / 2, l: [0, 0.14], r: [0, 0.14], h: [0.12, 0.16, 0], eyes: 0.1 }),
  rest: (t) => ({ y: 0.47 + sin(t * 2.4) * 0.02, rx: -PI / 2, l: [-2.5, 0.75], r: [-2.5, 0.75], ll: [-0.12, 0], lr: [0.05, -0.12], h: [0.2, 0, 0], eyes: 0.1 }),
  sit: (t) => ({ l: [-0.55, 0.05], r: [-0.55, 0.05], ll: [LEGS[0] + sin(t * 2.4) * 0.14, LEGS[1]], lr: [LEGS[0] + sin(t * 2.4 + 1.8) * 0.14, LEGS[1]], h: [0, sin(t * 0.8) * 0.3, sin(t * 1.6) * 0.06] }),
  jump: (t) => ({ l: [-0.3, 2.3 + sin(t * 9) * 0.35], r: [-0.3, 2.3 + sin(t * 9) * 0.35], ll: [sin(t * 7) * 0.35, 0.22], lr: [-sin(t * 7) * 0.35, 0.22], h: [-0.12, 0, 0] }),
  dance: (t) => ({ y: abs(sin(t * 6.6)) * 0.14, ry: sin(t * 3.3) * 0.5, rz: sin(t * 6.6) * 0.09, l: [-0.4, 1.5 + sin(t * 6.6) * 1.0], r: [-0.4, 1.5 - sin(t * 6.6) * 1.0], ll: [Math.max(0, sin(t * 6.6)) * -0.7, 0.1], lr: [Math.max(0, -sin(t * 6.6)) * -0.7, 0.1], h: [0, 0, sin(t * 6.6) * 0.18] }),
  drum: (t) => ({ l: [-1.05 - Math.max(0, sin(t * 13)) * 0.7, 0.2], r: [-1.05 - Math.max(0, -sin(t * 13)) * 0.7, 0.2], h: [0.1 + sin(t * 13) * 0.08, sin(t * 3) * 0.3, 0] }),
  keys: (t) => ({ rx: 0.06, l: [-1.3 + sin(t * 15) * 0.1, -0.12 + sin(t * 2.6) * 0.2], r: [-1.3 - sin(t * 15) * 0.1, -0.12 - sin(t * 2.6) * 0.2], h: [0.12, sin(t * 2.6) * 0.15, sin(t * 3) * 0.05] }),
  pianist: (t) => ({ l: [-1.3 + sin(t * 12) * 0.1, 0.1 + sin(t * 2) * 0.25], r: [-1.3 - sin(t * 12) * 0.1, 0.1 + sin(t * 2.6) * 0.25], ll: LEGS, lr: LEGS, rz: sin(t * 2.6) * 0.06, h: [0.1, sin(t * 2.6) * 0.2, sin(t * 2.6) * 0.1] }),
  strum: (t) => ({ y: abs(sin(t * 6)) * 0.06, rz: sin(t * 3) * 0.06, l: [-1.15, 0.45], r: [-0.85 + sin(t * 12) * 0.22, -0.45], h: [0.1 + sin(t * 6) * 0.1, 0.15, 0], ll: [0, 0.14], lr: [0, 0.14] }),
  eat: (t) => ({ r: [-1.72 + sin(t * 5) * 0.2, -0.6], l: [-0.1, 0.1], h: [sin(t * 10) * 0.06, 0, sin(t * 2.5) * 0.08] }),
  drink: (t) => ({ r: [-1.85 + sin(t * 2) * 0.08, -0.6], l: [-0.1, 0.1], h: [-0.2 + sin(t * 6) * 0.03, 0, 0], eyes: 0.35 }),
  blow: (t) => ({ rx: 0.12, l: [0.35, 0.3], r: [0.35, 0.3], h: [0.06 + sin(t * 3) * 0.04, 0, 0] }),
  peer: (t) => ({ rx: 0.26, l: [-1.0, 0.0], r: [-1.0, 0.0], h: [0.12, 0, sin(t * 1.6) * 0.14] }),
  reach: (t) => ({ rx: 0.1, l: [-0.3, 0.1], r: [-1.6 + sin(t * 6) * 0.15, 0], h: [0.05, 0, 0] }),
  stir: (t) => ({ rx: 0.08, l: [-0.7, 0.35], r: [-1.25 + sin(t * 7) * 0.18, Math.cos(t * 7) * 0.28 - 0.1], h: [0.2, 0, 0] }),
  scrub: (t) => ({ rx: 0.12, l: [-1.25 + sin(t * 11) * 0.16, -0.5], r: [-1.25 - sin(t * 11) * 0.16, -0.5], h: [0.2, 0, sin(t * 5) * 0.06] }),
  read: (t) => ({ l: [-1.2, -0.25], r: [-1.2 - Math.max(0, sin(t * 2.2) - 0.9) * 3, -0.25], h: [0.26, sin(t * 2.2) * 0.16, 0] }),
  write: (t) => ({ rx: 0.05, l: [-0.2, 0.2], r: [-1.6 + sin(t * 8) * 0.18, Math.cos(t * 5) * 0.3], h: [0, sin(t * 2.5) * 0.12, 0] }),
  point: (t) => ({ l: [0, 0.5], r: [-1.75 + sin(t * 8) * 0.07, 0.05], h: [-0.1, 0, 0.08] }),
  pour: (t) => ({ rx: 0.06, l: [0, 0.35], r: [-1.05 + sin(t * 4) * 0.1, -0.05 + sin(t * 2.2) * 0.2], h: [0.18, 0, 0] }),
  hammer: (t) => ({ rx: 0.08, l: [-0.9, 0.05], r: [-1.35 - Math.max(0, sin(t * 9)) * 1.1, 0], h: [0.18, 0, 0] }),
  hug: (t) => ({ rx: 0.16, rz: sin(t * 3) * 0.08, l: [-1.35, -0.25 + sin(t * 3) * 0.05], r: [-1.35, -0.25 + sin(t * 3) * 0.05], h: [0.1, 0, 0.22], eyes: 0.1 }),
  cheer: (t) => ({ y: abs(sin(t * 8)) * 0.32, l: [-0.2, 2.5 + sin(t * 16) * 0.2], r: [-0.2, 2.5 - sin(t * 16) * 0.2], h: [-0.14, 0, 0] }),
  twirl: (t) => ({ y: abs(sin(t * 6)) * 0.1, ry: t * 7, l: [0, 1.5], r: [0, 1.5], lr: [0.5, 0], h: [-0.08, 0, 0.1] }),
  wave: (t) => ({ l: [0, 0.2], r: [-0.25, 2.45 + sin(t * 9) * 0.4], h: [0, 0, 0.12] }),
  shoot: (t) => { const k = (t / SHOT) % 1, up = k < 0.25 ? k / 0.25 : k < 0.5 ? 1 : 1 - (k - 0.5) * 2; return { y: sin(Math.min(1, k * 2) * PI) * 0.35, l: [-1.1 - up * 1.4, 0.05], r: [-1.1 - up * 1.4, 0.05], h: [-0.28, 0, 0] }; },
  juggle: (t) => ({ l: [-1.2 - Math.max(0, sin(t * 8)) * 0.4, 0.15], r: [-1.2 - Math.max(0, -sin(t * 8)) * 0.4, 0.15], h: [-0.28, sin(t * 4) * 0.12, 0] }),
  zap: (t) => ({ rz: sin(t * 45) * 0.05, l: [0, 1.6 + sin(t * 50) * 0.12], r: [0, 1.6 - sin(t * 50) * 0.12], ll: [0, 0.25], lr: [0, 0.25], h: [0, 0, sin(t * 48) * 0.07], eyes: 1.35 }),
  ouch: (t) => ({ y: abs(sin(t * 10)) * 0.2, rx: -0.12, l: [-1.2, -0.4], r: [-1.5 + sin(t * 26) * 0.25, 0.2], h: [-0.1, sin(t * 14) * 0.15, 0], eyes: 0.2 }),
  sniff: (t) => ({ rx: 0.42 + sin(t * 3) * 0.05, l: [0.5, 0.2], r: [0.5, 0.2], h: [-0.12 + sin(t * 6) * 0.05, 0, 0], eyes: 0.1 }),
  flamingo: (t) => ({ rz: sin(t * 2.6) * 0.1, l: [0, 1.4 + sin(t * 5) * 0.2], r: [0, 1.4 - sin(t * 5) * 0.2], lr: [1.25, -0.1], h: [0, 0, -sin(t * 2.6) * 0.12] }),
  float: (t) => ({ rz: sin(t * 1.6) * 0.1, l: [-0.2, 0.7], r: [-0.25, 2.75], ll: [sin(t * 5) * 0.4, 0.05], lr: [-sin(t * 5) * 0.4, 0.05], h: [-0.1, sin(t * 1.2) * 0.4, 0] }),
  surf: (t) => ({ y: -0.04, ry: 1.1, rz: sin(t * 2.4) * 0.16, l: [0, 1.45 + sin(t * 3) * 0.3], r: [0, 1.45 - sin(t * 3) * 0.3], ll: [0, 0.32], lr: [0, 0.32], h: [0, -0.9, 0] }),
  ride: (t) => ({ l: [-1.15, -0.1], r: sin(t * 1.5) > 0.2 ? [-0.3, 2.4 + sin(t * 9) * 0.3] : [-1.15, -0.1], ll: [-0.75, 0.62], lr: [-0.75, 0.62], h: [-0.08, 0, 0] }),
  slide: () => ({ l: [-0.4, 2.4], r: [-0.4, 2.4], ll: LEGS, lr: LEGS, h: [-0.1, 0, 0] }),
  swim: (t) => ({ y: sin(t * 5) * 0.12, ry: sin(t * 1.6) * 0.7, l: [-1.2 + sin(t * 6) * 0.7, 0.9 + Math.cos(t * 6) * 0.5], r: [-1.2 - sin(t * 6) * 0.7, 0.9 - Math.cos(t * 6) * 0.5], h: [-0.1, 0, sin(t * 5) * 0.1] }),
};
export const SHOT = 1.1; // seconds for each shot at the hoop

export function joints(id: PoseId, t: number, out: Joints) {
  const p = (POSE[id] || POSE.stand)(t), l = p.l || [0, 0.12], r = p.r || [0, 0.12], ll = p.ll || [0, 0], lr = p.lr || [0, 0], h = p.h || [0, 0, 0];
  const v = [0, p.y || 0, p.z || 0, p.rx || 0, p.ry || 0, p.rz || 0, l[0], l[1], r[0], r[1], ll[0], ll[1], lr[0], lr[1], h[0], h[1], h[2], p.eyes ?? 1];
  for (let i = 0; i < v.length; i++) out[i] = v[i];
  return out;
}
/** where the top of the head is, from the feet (in the kid's own direction), for things that come out of it */
export const headSpot = (id: PoseId): [number, number, number] => (id === 'sleep' || id === 'rest' ? [0.1, 0.62, -1.2] : id === 'peer' || id === 'sniff' || id === 'hug' ? [0, 1.5, 0.45] : [0, 1.6, 0]);
