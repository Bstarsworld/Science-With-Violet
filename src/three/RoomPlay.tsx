// Drawing the fun in a home: the kid who walks over and uses things, what they hold, and the little pictures
// (PlayProps.tsx) that float around. What each item does is in data/play.ts.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Scientist } from './Scientist';
import { S } from './Furniture';
import { SHOT, type PoseState } from './poses';
import { heldParts, FxCloud, TOP, type Show } from './PlayProps';
import { MyBubble } from './OnlinePlayers';
import { move as sendMove } from '../net/mmo';
import { soundFx } from '../utils/audio';
import { tick, order, BOUNCE, type Actor } from '../utils/actor';
import { worldPos, fromItem, type Act } from '../utils/roomPlan';
import { POSES, HOLDS, FXS, type Beat } from '../data/play';
import type { Look } from '../store/progress';
import type { LabState } from '../store/labs';

/** the basketball: out of the hands, up and through the hoop */
const HoopBall: React.FC<{ actor: React.RefObject<Actor>; act: Act; N: number }> = ({ actor, act, N }) => {
  const g = useRef<THREE.Group>(null);
  const hoop = useMemo(() => { const { p, rot } = worldPos(act.it, N); return fromItem(p, rot, [0, 1.95, 0.1]); }, [act, N]);
  useFrame(() => {
    const a = actor.current, o = g.current; if (!o || !a) return; const k = (a.stepT / SHOT) % 1;
    const hx = a.x + Math.sin(a.yaw) * 0.42, hz = a.z + Math.cos(a.yaw) * 0.42, hy = a.y + 0.85;
    if (k < 0.25) o.position.set(hx, hy + k * 3, hz);
    else if (k < 0.75) { const q = (k - 0.25) * 2; o.position.set(hx + (hoop[0] - hx) * q, hy + 0.75 + (hoop[1] - hy - 0.75) * q + Math.sin(q * Math.PI) * 0.6, hz + (hoop[2] - hz) * q); }
    else { const q = (k - 0.75) * 4; o.position.set(hoop[0], hoop[1] - q * q * 1.7, hoop[2]); }
    o.rotation.x += 0.12;
  });
  return <group ref={g}><S r={0.15} c="#ff9a3d" ro={0.8} /></group>;
};

// ---------------- sounds that go with it ----------------
const TUNE = [262, 262, 392, 392, 440, 440, 392, 0, 349, 349, 330, 330, 294, 294, 262, 0]; // Twinkle, Twinkle, Little Star
const CHORD = [[196, 247, 294], [262, 330, 392], [294, 370, 440], [262, 330, 392]];
const BEAT: Record<Beat, [number, (n: number) => void]> = {
  snore: [1.7, () => soundFx.playSnore()], boing: [BOUNCE, () => soundFx.playPop(0.7)], drum: [0.24, (n) => soundFx.playDrum(([0, 2, 1, 2, 0, 0, 1, 2] as const)[n % 8])],
  piano: [0.33, (n) => { const f = TUNE[n % TUNE.length]; if (f) soundFx.playNote(f, 0.6); }], guitar: [0.5, (n) => CHORD[Math.floor(n / 2) % 4].forEach((f) => soundFx.playNote(f, 0.45, 'sawtooth', 0.03))],
  dance: [0.24, (n) => { if (n % 4 === 0) soundFx.playDrum(0); if (n % 4 === 2) soundFx.playDrum(2); soundFx.playNote([392, 0, 494, 587, 0, 494, 392, 330][n % 8] || 196, 0.18, 'square', 0.025); }],
  munch: [0.5, () => soundFx.playDrum(1)], splash: [0.6, () => soundFx.playPour()], type: [0.16, (n) => soundFx.playNote(700 + ((n * 7) % 5) * 90, 0.05, 'square', 0.03)], hammer: [0.7, () => { soundFx.playDrum(0); soundFx.playNote(900, 0.08, 'square', 0.04); }],
  water: [0.55, () => soundFx.playPour()], zap: [0.42, () => soundFx.playZap()], pop: [0.4, (n) => soundFx.playPop(1 + (n % 3) * 0.2)], chime: [1.4, () => soundFx.playChime()], gulp: [0.55, () => soundFx.playBubble()], rumble: [0.24, () => soundFx.playRumble()], squeak: [0.75, (n) => soundFx.playHover(n % 2 ? 420 : 560)],
};

// ---------------- new clothes from the wardrobe (just for fun, until they leave) ----------------
const OUTFITS: Partial<Look>[] = [{ coat: '#ff5fa2', shirt: '#ffd23f', pants: '#7c4dff' }, { coat: '#46c2ff', shirt: '#ffffff', pants: '#22183a' }, { coat: '#3ee0b5', shirt: '#ff7a3d', pants: '#46c2ff' }, { coat: '#ffd23f', shirt: '#ff4d5a', pants: '#2f5bd8' }, { coat: '#b07cff', shirt: '#3ee0b5', pants: '#ff5fa2' }];

// ---------------- the kid ----------------
export type Doing = { act: Act; step: number } | null;
export const Player: React.FC<{ look: Look; actor: React.RefObject<Actor>; lab: LabState; N: number; online?: boolean; onStep: (act: Act, step: number) => void }> = ({ look, actor, lab, N, online, onStep }) => {
  const g = useRef<THREE.Group>(null), lean = useRef<THREE.Group>(null), walk = useRef(0);
  const pose = useRef<PoseState>({ id: 'stand', t: 0, k: 0, lift: 0 });
  const show = useRef<Show>({ pose: 'stand', t: 0, left: 1, pos: new THREE.Vector3(), yaw: 0, item: null });
  const [doing, setDoing] = useState<Doing>(null);
  const [outfit, setOutfit] = useState(-1);
  const beats = useRef(0), busy = useRef(false);
  const wear = useMemo(() => (outfit < 0 ? look : { ...look, ...OUTFITS[outfit % OUTFITS.length] }), [look, outfit]);
  // something they're using was put away (or synced away): hop off
  useEffect(() => { const a = actor.current!; if (a.act && !lab.items.some((it) => it.u === a.act!.it.u)) order(a, []); }, [lab, actor]);
  useFrame(({ camera }, dt0) => {
    const a = actor.current, o = g.current; if (!a || !o) return;
    a.view = Math.atan2(camera.position.x - a.x, camera.position.z - a.z);
    tick(a, Math.min(dt0, 0.1), (act, step) => {
      beats.current = 0; busy.current = step >= 0; setDoing(step < 0 ? null : { act, step });
      if (step === 1 && act.play.dress) setOutfit((n) => n + 1);
      if (step < 0 && act.on) soundFx.playPop(1.2);
      onStep(act, step);
    });
    if (busy.current && a.phase !== 'do') { busy.current = false; setDoing(null); } // (went upstairs in the middle of it)
    o.position.set(a.x, a.y, a.z); o.rotation.y = a.yaw; walk.current = a.walk;
    if (lean.current) lean.current.rotation.set(a.act?.play.move === 'sway' ? 0 : a.tilt, 0, a.act?.play.move === 'sway' ? a.tilt : 0);
    const st = a.act && a.phase === 'do' ? a.act.play.steps[a.step] : null, P = pose.current, sh = show.current;
    if (st) {
      P.id = st.pose; P.t = a.stepT; const b = st.beat && BEAT[st.beat];
      if (b && a.stepT >= beats.current * b[0] && a.stepT < st.s - 0.1) { b[1](beats.current); beats.current++; }
      sh.t = a.stepT; sh.left = a.act!.play.stay && a.step === a.act!.play.steps.length - 1 ? 1 : st.s - a.stepT; sh.pose = st.pose;
      const { p } = worldPos(a.act!.it, N); sh.item = [p[0], p[1] + (a.act!.it.wall ? 0 : TOP[a.act!.it.id] ?? 0.9), p[2]];
    } else if (a.phase === 'walk') P.id = 'stand';
    P.k = st ? 1 : a.phase === 'off' ? a.k : 0; P.lift = a.act?.on && a.phase !== 'walk' ? Math.max(0, a.y - a.act.stand[1]) : 0;
    sh.pos.copy(o.position); sh.yaw = a.yaw;
    if (online) sendMove(st ? [a.x, a.y, a.z, a.yaw, 0, POSES.indexOf(st.pose), st.hold ? HOLDS.indexOf(st.hold) + 1 : 0, st.fx ? FXS.indexOf(st.fx) + 1 : 0] : [a.x, a.y, a.z, a.yaw, a.walk > 0.5 ? 1 : 0]);
  });
  const st = doing?.act.play.steps[doing.step], held = heldParts(st?.hold, st?.pose || 'stand');
  return (
    <>
      <group ref={g}><group ref={lean}><Scientist look={wear} walk={walk} pose={pose} scale={0.6} {...held} /></group>{online && <MyBubble y={2.75} />}</group>
      {st?.fx && st.fx !== 'hoop' && <FxCloud key={`${doing!.act.n}-${doing!.step}`} fx={st.fx} show={show} />}
      {st?.fx === 'hoop' && <HoopBall actor={actor} act={doing!.act} N={N} />}
    </>
  );
};
