// Where each step of an Earth mission wants you to go, so an arrow can point the way.
import type { Step } from './universe';
import { PORTS, SITE_AT, cityById, cityDir, cityDoors, dirAt, harborOf, placeById, continentAt, islandAt } from './earth';
import { GROUNDS, groundDir } from './fishing';

type V = [number, number, number];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nearest = (from: V, list: V[]) => list.reduce((a, b) => (dot(b, from) > dot(a, from) ? b : a));
/** a unit direction from Earth's middle (null: this step has no one place) */
export function goalOf(s: Step, from: V): V | null {
  const l = Math.hypot(...from) || 1, me: V = [from[0] / l, from[1] / l, from[2] / l];
  if (s.k === 'city') { const c = cityById(s.id); return c ? cityDir(c, 0, 0) : null; }
  if (s.k === 'mark') { const a = SITE_AT[s.site]; return a ? dirAt(a[0], a[1]) : null; }
  if (s.k === 'stamp') return cityDoors().find((d) => d.lot.room === s.room)?.out || null;
  if (s.k === 'circle') { const p = placeById(s.place); return p ? dirAt(p.polar, p.az) : null; }
  if (s.k === 'catch') return nearest(me, GROUNDS.map((g) => groundDir(g.id)));
  if (s.k === 'sell') return nearest(me, PORTS.map((p) => harborOf(p).dock));
  return null;
}
/** is there an ocean in between? (then you need a boat or a plane) */
export function acrossSea(from: V, to: V): boolean {
  const n = (v: V) => { const l = Math.hypot(...v) || 1; return { x: v[0] / l, y: v[1] / l, z: v[2] / l }; }, a = n(from), b = n(to);
  const A = continentAt(a)?.id, B = continentAt(b)?.id;
  return A !== B || islandAt(a)?.id !== islandAt(b)?.id;
}
