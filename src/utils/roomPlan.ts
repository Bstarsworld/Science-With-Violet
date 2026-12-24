// The floor plan of a home: where things are, where you can walk, and where to stand to use something.
// No drawing in here, so scripts/test-play.mjs can check every item in every kind of room.
import type { LabState, Placed } from '../store/labs';
import { itemById, STORY, floorOf } from '../data/labs.ts';
import { playFor, type Play } from '../data/play.ts';

export type P3 = [number, number, number];
export type Act = { n: number; it: Placed; play: Play; stand: P3; standYaw: number; on: P3 | null; yaw: number; rot: number };
export const WALL_Y = 2.3;
export const isBlock = (id: string) => id === 'block' || id === 'glass' || id === 'glow';
/** footprint after turning: odd turns swap width and depth */
export const dims = (id: string, r: number): [number, number] => { const it = itemById(id); const w = it?.w || 1, d = it?.d || 1; return r % 2 ? [d, w] : [w, d]; };

export function worldPos(it: { id: string; x: number; z: number; y: number; r: number; wall?: 'back' | 'left' }, N: number): { p: P3; rot: number } {
  const [w, d] = dims(it.id, it.wall ? 0 : it.r);
  if (it.wall === 'back') return { p: [-N / 2 + it.x + w / 2, WALL_Y + it.y, -N / 2 + 0.06], rot: 0 }; // (y is the floor it's on)
  if (it.wall === 'left') return { p: [-N / 2 + 0.06, WALL_Y + it.y, -N / 2 + it.x + w / 2], rot: Math.PI / 2 };
  return { p: [-N / 2 + it.x + w / 2, it.y, -N / 2 + it.z + d / 2], rot: (it.r * Math.PI) / 2 };
}
/** a spot seen from an item, in the room */
export const fromItem = (p: P3, rot: number, [x, y, z]: P3): P3 => [p[0] + x * Math.cos(rot) + z * Math.sin(rot), p[1] + y, p[2] - x * Math.sin(rot) + z * Math.cos(rot)];

// what's under each floor square: how high you can build there, and whether something is in the way
export function layout(lab: LabState, N: number, skip?: number, level = 0) {
  const top = Array.from({ length: N }, () => new Array<number>(N).fill(level * STORY)); // (each floor starts at its own height)
  const blocked = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  const solid = Array.from({ length: N }, () => new Array<boolean>(N).fill(false)); // can't walk here (tables too, even though things can sit on them)
  for (const it of lab.items) {
    if (it.wall || it.u === skip || floorOf(it.y) !== level) continue;
    const info = itemById(it.id); const [w, d] = dims(it.id, it.r);
    for (let x = it.x; x < it.x + w; x++) for (let z = it.z; z < it.z + d; z++) {
      if (x < 0 || z < 0 || x >= N || z >= N) continue;
      if (isBlock(it.id)) top[x][z] = Math.max(top[x][z], it.y + 1);
      else if (info?.flat) top[x][z] = Math.max(top[x][z], it.y);
      else { solid[x][z] = true; if (info?.surface) top[x][z] = Math.max(top[x][z], it.y + info.surface); else blocked[x][z] = true; }
    }
  }
  return { top, blocked, solid };
}
type Plan = ReturnType<typeof layout>;

export const cellAt = (N: number, x: number, z: number): [number, number] => [Math.min(N - 1, Math.max(0, Math.floor(x + N / 2))), Math.min(N - 1, Math.max(0, Math.floor(z + N / 2)))];
const mid = (N: number, c: number) => -N / 2 + c + 0.5;

/** every square you can walk to from here (around the furniture, climbing one block at a time), and the way there */
function reach(plan: Plan, N: number, from: [number, number]) {
  const seen = new Map<number, number>([[from[0] * N + from[1], -1]]), far = new Map<number, number>([[from[0] * N + from[1], 0]]), q = [from];
  const ok = (x: number, z: number, h: number) => x >= 0 && z >= 0 && x < N && z < N && !plan.solid[x][z] && Math.abs(plan.top[x][z] - h) < 1.05;
  while (q.length) {
    const [x, z] = q.shift()!, k = x * N + z, h = plan.top[x][z];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const a = x + dx, b = z + dz, c = a * N + b; if (seen.has(c) || !ok(a, b, h)) continue;
      if (dx && dz && (!ok(a, z, h) || !ok(x, b, h) || plan.top[a][z] !== h || plan.top[x][b] !== h)) continue; // no squeezing past corners
      seen.set(c, k); far.set(c, far.get(k)! + 1); q.push([a, b]);
    }
  }
  return { seen, far };
}
function wayTo(plan: Plan, N: number, r: ReturnType<typeof reach>, to: [number, number]): P3[] {
  const out: P3[] = []; let k = to[0] * N + to[1];
  if (!r.seen.has(k)) return [[mid(N, to[0]), plan.top[to[0]][to[1]], mid(N, to[1])]]; // boxed in by furniture: squeeze straight through
  while (k >= 0 && r.seen.get(k)! >= 0) { const x = Math.floor(k / N), z = k % N; out.unshift([mid(N, x), plan.top[x][z], mid(N, z)]); k = r.seen.get(k)!; }
  return out.length ? out : [[mid(N, to[0]), plan.top[to[0]][to[1]], mid(N, to[1])]];
}
export function walkTo(lab: LabState, N: number, level: number, from: P3, to: [number, number]): P3[] | null {
  const plan = layout(lab, N, undefined, level); if (plan.solid[to[0]]?.[to[1]] !== false) return null;
  return wayTo(plan, N, reach(plan, N, cellAt(N, from[0], from[2])), to);
}

let count = 0;
/** how to use something: where to walk, where to stand and where to hop on. tap: the square that was tapped */
export function planUse(lab: LabState, N: number, level: number, from: P3, it: Placed, tap?: { x: number; z: number }): { path: P3[]; act: Act } {
  const plan = layout(lab, N, undefined, level), r = reach(plan, N, cellAt(N, from[0], from[2]));
  const play = playFor(it.id), { p, rot } = worldPos(it, N), [w, d] = it.wall ? [1, 1] : dims(it.id, it.r);
  // the squares around it, each with how good it is (0 = right in front) and which way to face
  const spots: { c: [number, number]; side: number; yaw: number }[] = [];
  if (it.wall) {
    const n = itemById(it.id)?.w || 1;
    for (let out = 0; out < 3; out++) for (let i = 0; i < n; i++) spots.push(it.wall === 'back' ? { c: [it.x + i, out], side: out, yaw: Math.PI } : { c: [out, it.x + i], side: out, yaw: -Math.PI / 2 });
  } else {
    const front = ((it.r % 4) + 4) % 4; // 0: +z, 1: +x, 2: -z, 3: -x
    const add = (dir: number, c: [number, number]) => { const turn = (dir - front + 4) % 4; spots.push({ c, side: [0, 1, 2, 1][turn], yaw: dir * (Math.PI / 2) + Math.PI }); };
    for (let i = 0; i < w; i++) { add(0, [it.x + i, it.z + d]); add(2, [it.x + i, it.z - 1]); }
    for (let k = 0; k < d; k++) { add(1, [it.x + w, it.z + k]); add(3, [it.x - 1, it.z + k]); }
  }
  const inside = spots.filter((s) => s.c[0] >= 0 && s.c[1] >= 0 && s.c[0] < N && s.c[1] < N);
  const free = inside.filter((s) => !plan.solid[s.c[0]][s.c[1]]), can = free.filter((s) => r.seen.has(s.c[0] * N + s.c[1]));
  const cost = (s: (typeof spots)[number]) => (r.far.get(s.c[0] * N + s.c[1]) ?? 40) + s.side * (play.on && !it.wall ? 0.5 : 60) + Math.abs(plan.top[s.c[0]][s.c[1]] - it.y % STORY - level * STORY) * 2;
  const best = (can.length ? can : free.length ? free : inside).reduce<(typeof spots)[number] | null>((a, b) => (!a || cost(b) < cost(a) ? b : a), null) || { c: cellAt(N, p[0], p[2]), side: 0, yaw: rot };
  const pull = it.wall || play.on ? 0 : 0.12; // a little closer than the middle of the square
  const stand: P3 = [mid(N, best.c[0]) - Math.sin(best.yaw + Math.PI) * pull, plan.top[best.c[0]][best.c[1]], mid(N, best.c[1]) - Math.cos(best.yaw + Math.PI) * pull];
  let on: P3 | null = null, yaw = best.yaw;
  if (play.on) {
    const taps: P3 | null = tap ? [mid(N, tap.x), 0, mid(N, tap.z)] : null;
    const all = play.on.map((s) => ({ s, q: fromItem(p, rot, [s[0], s[1], s[2]]) }));
    const pick = all.reduce((a, b) => { const f = (o: typeof a) => (taps ? Math.hypot(o.q[0] - taps[0], o.q[2] - taps[2]) : Math.hypot(o.q[0] - stand[0], o.q[2] - stand[2])); return f(b) < f(a) - 0.01 ? b : a; });
    yaw = rot + pick.s[3]; on = pick.q;
    if (itemById(it.id)?.flat && !isBlock(it.id)) { // a rug with furniture on it: use a part of it that's free
      const mine: [number, number][] = []; for (let x = it.x; x < it.x + w; x++) for (let z = it.z; z < it.z + d; z++) if (plan.solid[x]?.[z] === false) mine.push([x, z]);
      if (mine.length < w * d) {
        const c = mine.sort((a, b) => Math.hypot(mid(N, a[0]) - stand[0], mid(N, a[1]) - stand[2]) - Math.hypot(mid(N, b[0]) - stand[0], mid(N, b[1]) - stand[2]))[0];
        on = c ? [mid(N, c[0]), plan.top[c[0]][c[1]], mid(N, c[1])] : null; if (!on) yaw = best.yaw;
      }
    }
    if (on && isBlock(it.id)) on[1] = plan.solid[it.x]?.[it.z] ? it.y + 1 : plan.top[it.x]?.[it.z] ?? it.y + 1; // the top of the whole tower
  }
  const path = wayTo(plan, N, r, best.c); path[path.length - 1] = stand;
  return { path, act: { n: ++count, it, play, stand, standYaw: best.yaw, on, yaw, rot } };
}
/** where the kid starts: by the front of the room, on the nearest free square */
export function startSpot(lab: LabState, N: number, level: number): P3 {
  const plan = layout(lab, N, undefined, level); let best: P3 = [0.5, level * STORY, N / 2 - 1.5], far = Infinity;
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
    if (plan.solid[x][z] || plan.top[x][z] > level * STORY) continue;
    const q = Math.hypot(mid(N, x) - 0.5, mid(N, z) - (N / 2 - 1.5)); if (q < far) { far = q; best = [mid(N, x), plan.top[x][z], mid(N, z)]; }
  }
  return best;
}
