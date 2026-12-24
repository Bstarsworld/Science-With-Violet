// The kid in a home: walks there, hops on, does it, hops back off. Just numbers (three/RoomPlay.tsx draws them), so it can be tested.
import type { Move, PoseId } from '../data/play';
import type { Act, P3 } from './roomPlan';

export type Actor = {
  x: number; y: number; z: number; yaw: number; walk: number; tilt: number;
  phase: 'walk' | 'on' | 'do' | 'off'; t: number; k: number; // k: how far into the pose they are (0 to 1)
  step: number; stepT: number; act: Act | null; path: P3[]; foot: P3; // foot: where they are on the floor
  from: [number, number, number, number]; next: { path: P3[]; act: Act | null } | null;
  view: number | null; // which way the camera is, so they can turn and show you what they're doing
};
export const newActor = (at: P3): Actor => ({ x: at[0], y: at[1], z: at[2], yaw: 0, walk: 0, tilt: 0, phase: 'walk', t: 0, k: 0, step: 0, stepT: 0, act: null, path: [], foot: [...at], from: [0, 0, 0, 0], next: null, view: null });

/** go somewhere, and maybe use something there. If they're busy they hop off first. */
export function order(a: Actor, path: P3[], act: Act | null = null) {
  if (a.phase === 'walk') { a.path = [...path]; a.act = act; } else a.next = { path: [...path], act };
}
// on the floor: turn right round to show you a snack or a dance, or a bit to the side when their hands are busy with the item
const SHOW: PoseId[] = ['eat', 'drink', 'blow', 'hug', 'strum', 'dance', 'cheer', 'twirl', 'juggle', 'read', 'ouch', 'float', 'flamingo', 'surf', 'stand', 'wave'];
const SIDE = 0.6;
function facing(a: Actor, act: Act, pose: PoseId) {
  if (act.on || a.view === null || pose === 'shoot' || act.play.move === 'bounce') return act.yaw;
  const d = Math.atan2(Math.sin(a.view - act.yaw), Math.cos(a.view - act.yaw));
  return act.yaw + (SHOW.includes(pose) ? d : Math.max(-SIDE, Math.min(SIDE, d)));
}
const HOP = 0.45, ease = (k: number) => k * k * (3 - 2 * k);
const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

export const BOUNCE = 0.9; // seconds for each trampoline bounce
export const ROCK = (t: number) => Math.sin(t * 4.2) * 0.2 * Math.min(1, t * 2);
export const SWAY = (t: number) => Math.sin(t * 1.9) * 0.16 * Math.min(1, t);
const rampY = (x: number) => { if (x <= 0.1) return 0; const q = Math.sqrt(Math.max(0, (0.95 - x) / 0.85)), s = 1 - q; return 0.1 * s * q + 0.68 * s * s; };
/** how a move carries them around the item, seen from the item: x, y, z and how far they lean */
export function motion(m: Move | undefined, t: number, y0 = 0): [number, number, number, number] {
  if (m === 'bounce') return [0, Math.abs(Math.sin((t / BOUNCE) * Math.PI)) * Math.min(1.25, 0.45 + t * 0.3), 0, 0];
  if (m === 'slide') { const k = Math.min(1, Math.max(0, (t - 0.7) / 0.85)), e = k * k; return [e * 1.5, -e * 0.68, 0, k > 0 && k < 1 ? -0.25 : 0]; }
  if (m === 'rock') { const r = ROCK(t); return [-Math.sin(r) * y0, y0 * (Math.cos(r) - 1), 0, r]; }
  if (m === 'ramp') { const x = Math.sin(t * 2.4) * 0.7 + 0.05; return [x, rampY(x - 0.2), 0, 0]; }
  if (m === 'float') { const k = Math.sin(Math.min(1, t / 5) * Math.PI); return [Math.sin(t * 1.3) * 0.12, k * 1.5, Math.sin(t * 0.9) * 0.08, 0]; }
  if (m === 'hop') return [0, Math.abs(Math.sin(t * 5)) * 0.5, 0, 0];
  if (m === 'sway') return [0, 0, (y0 - 1.2) * Math.sin(SWAY(t)), 0];
  return [0, 0, 0, 0];
}

/** one frame. Tells you when a step starts (its number) or when it's all over (-1). */
export function tick(a: Actor, dt: number, say: (act: Act, step: number) => void) {
  a.t += dt;
  const act = a.act;
  if (a.phase === 'walk') {
    a.tilt = 0; a.k = 0;
    let left = dt * 2.6, moving = false;
    while (a.path.length && left > 0) {
      const p = a.path[0], dx = p[0] - a.x, dz = p[2] - a.z, dist = Math.hypot(dx, dz);
      if (dist < 0.02) { a.x = p[0]; a.z = p[2]; if (a.path.length === 1 && Math.abs(p[1] - a.y) > 0.03) break; a.path.shift(); continue; }
      const s = Math.min(dist, left); a.x += (dx / dist) * s; a.z += (dz / dist) * s; left -= s; moving = true;
      a.yaw = turn(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 14)); a.foot = [a.x, p[1], a.z];
    }
    if (a.path.length) a.foot = [a.x, a.path[0][1], a.z];
    a.y += (a.foot[1] - a.y) * Math.min(1, dt * 10);
    a.walk = moving ? Math.min(1, a.walk + dt * 4) : Math.max(0, a.walk - dt * 4);
    if (!a.path.length && act) { a.phase = 'on'; a.t = 0; a.from = [a.x, a.y, a.z, a.yaw]; a.foot = [...act.stand]; }
    return;
  }
  a.walk = Math.max(0, a.walk - dt * 6);
  if (!act) { a.phase = 'walk'; return; }
  const base = act.on || act.stand, hop = act.on ? 0.55 : 0, secs = act.on ? HOP : 0.25;
  if (a.phase === 'on') {
    const k = Math.min(1, a.t / secs), e = ease(k);
    a.x = a.from[0] + (base[0] - a.from[0]) * e; a.y = a.from[1] + (base[1] - a.from[1]) * e + Math.sin(k * Math.PI) * hop; a.z = a.from[2] + (base[2] - a.from[2]) * e;
    a.yaw = turn(a.from[3], act.yaw, e); a.k = e;
    if (k >= 1) { if (a.next) leave(a); else { a.phase = 'do'; a.t = 0; a.step = 0; a.stepT = 0; say(act, 0); } }
    return;
  }
  if (a.phase === 'do') {
    a.stepT += dt; a.k = 1;
    const steps = act.play.steps, last = a.step === steps.length - 1;
    const [mx, my, mz, tilt] = motion(act.play.move, a.t, base[1] - act.it.y);
    a.x = base[0] + mx * Math.cos(act.rot) + mz * Math.sin(act.rot); a.y = base[1] + my; a.z = base[2] - mx * Math.sin(act.rot) + mz * Math.cos(act.rot); a.yaw = turn(a.yaw, facing(a, act, steps[a.step].pose), Math.min(1, dt * 8)); a.tilt = tilt;
    if (a.next) { say(act, -1); leave(a); return; }
    if (a.stepT < steps[a.step].s || (last && act.play.stay)) return;
    if (!last) { a.step++; a.stepT = 0; say(act, a.step); return; }
    say(act, -1); leave(a); return;
  }
  // hopping back off
  const k = Math.min(1, a.t / secs), e = ease(k), s = act.stand;
  a.x = a.from[0] + (s[0] - a.from[0]) * e; a.y = a.from[1] + (s[1] - a.from[1]) * e + Math.sin(k * Math.PI) * hop; a.z = a.from[2] + (s[2] - a.from[2]) * e;
  a.yaw = turn(a.from[3], act.on ? act.standYaw + Math.PI : act.standYaw, e); a.k = 1 - e; a.tilt *= 1 - e;
  if (k >= 1) { const n = a.next; a.phase = 'walk'; a.t = 0; a.act = null; a.next = null; a.foot = [...s]; a.path = []; if (n) { a.path = n.path; a.act = n.act; } }
}
function leave(a: Actor) { a.phase = 'off'; a.t = 0; a.from = [a.x, a.y, a.z, a.yaw]; }
