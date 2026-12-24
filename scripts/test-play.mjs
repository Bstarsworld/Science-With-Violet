// Uses every item in the game the way a kid would (each way it can be turned, in tidy and crowded rooms, upstairs too) and makes
// sure they walk there, do it, and get back to the floor. Run it after adding items or changing data/play.ts: npm run test:play
import { readFileSync } from 'node:fs';
import { ITEMS, BLOCK_KINDS, STORY, itemById } from '../src/data/labs.ts';
import { PLAYS, playFor, playSecs, POSES, HOLDS, FXS } from '../src/data/play.ts';
import { layout, planUse, walkTo, startSpot, dims, cellAt, isBlock } from '../src/utils/roomPlan.ts';
import { newActor, order, tick } from '../src/utils/actor.ts';

let runs = 0; const bad = new Set(); const check = (ok, msg) => { runs++; if (!ok) bad.add(msg); };
const DT = 1 / 30, ok3 = (a) => [a.x, a.y, a.z, a.yaw, a.tilt].every(Number.isFinite);
const src = (f) => readFileSync(new URL(`../src/three/${f}`, import.meta.url), 'utf8');
const poses = src('poses.ts'), props = src('PlayProps.tsx');
const all = [...ITEMS, ...BLOCK_KINDS.map((b) => itemById(b.id) || { ...b })];

// every item has something to do, and everything it needs is drawn
for (const i of all) {
  const p = playFor(i.id, i); check(p?.steps.length && p.say && p.do && p.e, `${i.id}: nothing to do`);
  const secs = playSecs(p); check(secs >= 0.8 && secs <= 9, `${i.id}: takes ${secs}s`);
  if (i.cat !== 'trinket' && i.cat !== 'brand') check(PLAYS[i.id], `${i.id}: only has the "look at it" show`);
}
for (const k of Object.keys(PLAYS)) check(itemById(k) || isBlock(k), `${k} in PLAYS isn't an item`);
for (const p of POSES) check(new RegExp(`\\n  ${p}: \\(`).test(poses), `pose ${p} isn't drawn`);
for (const h of HOLDS) check(new RegExp(`\\b${h}: \\{ at:`).test(props), `${h} isn't drawn`);
for (const f of FXS) check(new RegExp(`\\b${f}: \\{ pics:`).test(props), `${f} isn't drawn`);
for (const b of ['bed-single', 'bed-bunk', 'nappod']) { const s = PLAYS[b].steps; check(s.length === 1 && s[0].pose === 'sleep' && s[0].s === 5 && s[0].fx === 'zzz', `${b}: should be 5 seconds of Z's`); }

const inRoom = (N, x, z) => Math.abs(x) <= N / 2 && Math.abs(z) <= N / 2;
function use(name, lab, N, level, it, tap) {
  const a = newActor(startSpot(lab, N, level)); const { path, act } = planUse(lab, N, level, a.foot, it, tap); order(a, path, act);
  const plan = layout(lab, N, undefined, level), solid = (x, z) => { const c = cellAt(N, x, z); return plan.solid[c[0]][c[1]]; }, boxed = solid(act.stand[0], act.stand[2]) || path.length === 1;
  const seen = []; let slept = 0, t = 0;
  for (; t < 60; t += DT) {
    tick(a, DT, (_, s) => seen.push(s));
    if (!ok3(a)) { check(false, `${name}: got lost`); return a; }
    if (a.phase === 'walk' && !boxed) check(!solid(a.x, a.z), `${name}: walked through furniture`);
    if (a.phase === 'do' && act.play.steps[a.step].fx === 'zzz') slept += DT;
    if (seen.length && seen.at(-1) !== -1 && act.play.stay && a.t > 8) order(a, []); // had enough sitting
    if (seen.at(-1) === -1 && a.phase === 'walk') break;
  }
  check(seen.join() === [...act.play.steps.keys(), -1].join(), `${name}: steps were ${seen}`);
  check(t < 40, `${name}: never finished`); check(inRoom(N, a.x, a.z), `${name}: ended up outside`);
  check(Math.hypot(a.x - act.stand[0], a.z - act.stand[2]) < 0.05 && Math.abs(a.y - act.stand[1]) < 0.05, `${name}: didn't get back to the floor`);
  if (act.play.steps[0].fx === 'zzz') check(Math.abs(slept - 5) < 0.1, `${name}: slept ${slept.toFixed(1)}s`);
  return a;
}
let u = 1;
const put = (id, x, z, y = 0, r = 0, wall) => ({ u: u++, id, x, z, y, r, ...(wall ? { wall } : {}) });
for (const i of all) for (const level of [0, 1]) for (const N of [8, 12]) {
  const y = level * STORY;
  if (i.wall) for (const wall of ['back', 'left']) for (const x of [0, 3, N - i.w]) { const it = put(i.id, x, 0, y, 0, wall); use(`${i.id} on the ${wall} wall`, { items: [it] }, N, level, it); use(`${i.id} above a couch`, { items: [it, put('couch', 3, 0, y), put('bookshelf', 0, 3, y, 1)] }, N, level, it); }
  else for (let r = 0; r < 4; r++) {
    const [w, d] = dims(i.id, r);
    for (const [x, z] of [[3, 3], [0, 0], [N - w, N - d]]) { // in the middle and in the corners
      const it = put(i.id, x, z, y, r);
      use(`${i.id} turned ${r}`, { items: [it] }, N, level, it, { x, z });
      // crowded: something right next to it on two sides
      const crowd = [put('fridge', x + w, z, y), put('fridge', x, z + d, y), put('fridge', x - 1, z, y)].filter((q) => q.x >= 0 && q.x < N && q.z < N);
      use(`${i.id} turned ${r}, crowded`, { items: [it, ...crowd] }, N, level, it);
    }
    if (!isBlock(i.id) && w === 1 && d === 1) { const t = put('table', 3, 3, y), it = put(i.id, 3, 3, y + 0.78, r); use(`${i.id} on a table`, { items: [t, it] }, N, level, it); }
  }
}
// walled in by fridges, a rug under a sofa, a block tower, changing your mind half way
{ const it = put('bed-single', 3, 3), ring = []; for (let x = 2; x < 6; x++) for (let z = 2; z < 5; z++) if (z !== 3 || x < 3 || x > 4) ring.push(put('fridge', x, z)); use('bed behind fridges', { items: [it, ...ring] }, 8, 0, it); }
{ const rug = put('rug', 2, 2), lab = { items: [rug, put('couch', 2, 2)] }; const { act } = planUse(lab, 8, 0, [0, 0, 0], rug); check(act.on && !layout(lab, 8).solid[cellAt(8, act.on[0], act.on[2])[0]][cellAt(8, act.on[0], act.on[2])[1]], 'rug: twirls inside the couch'); use('rug under a couch', lab, 8, 0, rug); }
{ const lab = { items: [0, 1, 2, 3].map((y) => put('block', 4, 4, y)) }; const { act } = planUse(lab, 8, 0, [0, 0, 0], lab.items[0]); check(act.on[1] === 4, 'block tower: not standing on top'); }
{ const bed = put('bed-single', 1, 1), tr = put('trampoline', 5, 5), lab = { items: [bed, tr] }, a = newActor([0, 0, 0]); const p = planUse(lab, 8, 0, a.foot, bed); order(a, p.path, p.act); const seen = [];
  for (let t = 0; t < 40; t += DT) { tick(a, DT, (act, s) => { seen.push(act.it.id + s); if (seen.length === 1) { const q = planUse(lab, 8, 0, a.foot, tr); order(a, q.path, q.act); } }); check(ok3(a), 'changing your mind: got lost'); }
  check(seen.join() === 'bed-single0,bed-single-1,trampoline0,trampoline-1', `changing your mind: ${seen}`); check(walkTo(lab, 8, 0, a.foot, [1, 1]) === null, 'walks onto the bed square'); }

if (bad.size) { console.log(`❌ ${bad.size} problems in ${runs} checks`); [...bad].slice(0, 40).forEach((b) => console.log(' - ' + b)); process.exit(1); }
console.log(`✅ ${all.length} items played with, ${runs} checks, 0 failed`);
