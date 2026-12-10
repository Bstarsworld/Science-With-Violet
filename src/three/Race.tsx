// Rocket Race: a looping track through space. Fly through gates, grab boost rings, dodge space rocks
// and beat the other pilots. Each racer is just { distance, side offset, boost }, so multiplayer later
// only has to send those few numbers for every kid.
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FastCanvas, Fx } from './FastCanvas';
import {useFrame, useThree} from '@react-three/fiber';
import { Environment, Lightformer, Stars, Sparkles, Html, AdaptiveDpr } from '@react-three/drei';
import { candy, glow } from './Toys';
import { RocketModel } from './RocketModel';
import type { RocketSpec } from '../data/galaxy';
import type { Mods } from '../data/rocketParts';
import { raceStates } from '../net/mmo';

export type RaceInput = { x: number; y: number; keys: Record<string, boolean>; boost: boolean; pointer: boolean };
export type RacerDef = { name: string; spec: RocketSpec; mods: Mods; color: string; top: number; accel: number; steer: number; tank: number; bump: number; you?: boolean; remote?: number /* online racer number: moved by the game server */; tm?: number /* team race: which team */ };
export type RaceTick = { place: number; lap: number; laps: number; speed: number; tank: number; boosting: boolean; dots: { x: number; z: number; you: boolean; color: string }[] };
export type RaceResult = { place: number; time: number; order: string[] };
export type RaceEvents = { onTick: (t: RaceTick) => void; onFinish: (r: RaceResult) => void; onRing: () => void; onHit: () => void; onLap: (lap: number) => void; onTrack: (pts: { x: number; z: number }[]) => void; onSelf?: (d: number[]) => void };
type Phase = 'intro' | 'count' | 'play' | 'end';

// dev only: ?simspeed=10 runs the race faster for testing (removed from the real site)
const SIM = import.meta.env.DEV && typeof window !== 'undefined' ? Number(new URLSearchParams(window.location.search).get('simspeed') || 1) : 1;
const RAD = 3.4; // how far from the middle of the track you can fly
const UP = new THREE.Vector3(0, 1, 0);

// a little seeded random so the track is the same for every kid (and every future multiplayer race)
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

type Track = { L: number; N: number; P: THREE.Vector3[]; T: THREE.Vector3[]; S: THREE.Vector3[]; U: THREE.Vector3[]; rings: { s: number; x: number; y: number }[]; rocks: { s: number; x: number; y: number; r: number; spin: number }[] };
function buildTrack(): Track {
  const pts: THREE.Vector3[] = [];
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 82 + Math.sin(a * 3) * 20 + Math.cos(a * 2) * 9;
    pts.push(new THREE.Vector3(Math.cos(a) * r * 1.25, Math.sin(a * 2) * 9 + Math.cos(a * 3) * 5, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
  const L = curve.getLength();
  const N = 1400;
  const P: THREE.Vector3[] = [], T: THREE.Vector3[] = [], S: THREE.Vector3[] = [], U: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) {
    const u = (i % N) / N;
    const p = curve.getPointAt(u), t = curve.getTangentAt(u).normalize();
    const s = new THREE.Vector3().crossVectors(t, UP).normalize();
    P.push(p); T.push(t); S.push(s); U.push(new THREE.Vector3().crossVectors(s, t).normalize());
  }
  const r = rng(7);
  const rings: Track['rings'] = [];
  for (let i = 0; i < 7; i++) { const a = r() * Math.PI * 2, d = r() * 2.2; rings.push({ s: 60 + (i / 7) * (L - 80) + r() * 20, x: Math.cos(a) * d, y: Math.sin(a) * d }); }
  const rocks: Track['rocks'] = [];
  while (rocks.length < 30) {
    const s = 55 + r() * (L - 70);
    if (rings.some((g) => Math.abs(g.s - s) < 8)) continue;
    const a = r() * Math.PI * 2, d = 0.6 + r() * 2.8;
    rocks.push({ s, x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.7 + r() * 0.6, spin: r() * 6 });
  }
  return { L, N, P, T, S, U, rings, rocks };
}

// position + frame anywhere on the loop
function at(tr: Track, s: number, out: { p: THREE.Vector3; t: THREE.Vector3; s: THREE.Vector3; u: THREE.Vector3 }) {
  const w = ((s % tr.L) + tr.L) % tr.L;
  const f = (w / tr.L) * tr.N, i = Math.floor(f), k = f - i;
  out.p.copy(tr.P[i]).lerp(tr.P[i + 1], k);
  out.t.copy(tr.T[i]).lerp(tr.T[i + 1], k).normalize();
  out.s.copy(tr.S[i]).lerp(tr.S[i + 1], k).normalize();
  out.u.copy(tr.U[i]).lerp(tr.U[i + 1], k).normalize();
  return out;
}
const frame = () => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), s: new THREE.Vector3(), u: new THREE.Vector3() });
const crossed = (prev: number, now: number, mark: number, L: number) => Math.floor((prev - mark) / L) !== Math.floor((now - mark) / L) && now > prev;

type RacerState = { s: number; prev: number; v: number; ox: number; oy: number; vx: number; tx: number; ty: number; tank: number; boosting: boolean; hit: number; done: boolean; time: number; aiBoost: number; seed: number; lap: number };

const TrackDressing: React.FC<{ tr: Track }> = ({ tr }) => {
  const gates = useRef<THREE.InstancedMesh>(null);
  const road = useRef<THREE.InstancedMesh>(null);
  const nGates = Math.floor(tr.L / 22);
  const nRoad = Math.floor(tr.L / 3);
  useEffect(() => {
    const f = frame(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), z = new THREE.Vector3(), c = new THREE.Color();
    const cols = ['#ff5fa2', '#46c2ff', '#ffd23f', '#3ee0b5', '#b07cff'];
    for (let i = 0; i < nGates; i++) {
      at(tr, i * 22 + 11, f); z.copy(f.t).negate(); m.makeBasis(f.s, f.u, z); q.setFromRotationMatrix(m);
      m.compose(f.p, q, sc); gates.current!.setMatrixAt(i, m); gates.current!.setColorAt(i, c.set(cols[i % cols.length]));
    }
    for (let i = 0; i < nRoad; i++) {
      at(tr, i * 3, f); for (const side of [-1, 1]) { const p = f.p.clone().addScaledVector(f.s, side * 3.9).addScaledVector(f.u, -3.2); m.makeTranslation(p.x, p.y, p.z); road.current!.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), m); }
    }
    gates.current!.instanceMatrix.needsUpdate = true; if (gates.current!.instanceColor) gates.current!.instanceColor.needsUpdate = true;
    road.current!.instanceMatrix.needsUpdate = true;
  }, [tr, nGates, nRoad]);
  return (
    <>
      <instancedMesh ref={gates} args={[undefined, undefined, nGates]} frustumCulled={false}><torusGeometry args={[4.7, 0.13, 8, 48]} /><meshStandardMaterial emissive="#ffffff" emissiveIntensity={0.9} toneMapped={false} /></instancedMesh>
      <instancedMesh ref={road} args={[undefined, undefined, nRoad * 2]} frustumCulled={false}><sphereGeometry args={[0.09, 8, 6]} /><meshBasicMaterial color="#c9b3ff" toneMapped={false} /></instancedMesh>
    </>
  );
};

const FinishGate: React.FC<{ tr: Track }> = ({ tr }) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d')!;
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#2b1a4a' : '#ffffff'; g.fillRect(x * 16, y * 16, 16, 16); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const q = useMemo(() => { const f = at(tr, 0, frame()); const m = new THREE.Matrix4().makeBasis(f.s, f.u, f.t.clone().negate()); return { p: f.p, q: new THREE.Quaternion().setFromRotationMatrix(m) }; }, [tr]);
  return (
    <group position={q.p} quaternion={q.q}>
      <mesh><torusGeometry args={[5.1, 0.32, 12, 64]} /><meshStandardMaterial map={tex} emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
      <mesh position={[0, 6.1, 0]}><boxGeometry args={[7, 1.3, 0.2]} /><meshStandardMaterial map={tex} /></mesh>
    </group>
  );
};

const Racer: React.FC<{ def: RacerDef; obj: (g: THREE.Group | null) => void; power: React.MutableRefObject<number> }> = ({ def, obj, power }) => (
  <group ref={obj}>
    <group scale={def.you ? 0.9 : 0.85}><RocketModel spec={def.spec} mods={def.mods} power={power} /></group>
    {!def.you && (
      <Html position={[0, 0, 1.4]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-display text-grape shadow" style={{ background: def.color }}>{def.name}</div>
      </Html>
    )}
  </group>
);

const World: React.FC<{ racers: RacerDef[]; laps: number; phase: Phase; input: React.MutableRefObject<RaceInput>; ev: RaceEvents; startAt: React.MutableRefObject<number>; raceKey: number }> = ({ racers, laps, phase, input, ev, startAt, raceKey }) => {
  const tr = useMemo(buildTrack, []);
  const { camera } = useThree();
  const objs = useRef<(THREE.Group | null)[]>([]);
  const powers = useMemo(() => racers.map(() => ({ current: 0.2 })), [racers]);
  const youI = racers.findIndex((r) => r.you);
  const st = useMemo(() => {
    // the starting grid: two by two, you near the back so there is someone to chase
    return racers.map((_, i): RacerState => ({ s: -Math.floor(i / 2) * 6 - 3, prev: 0, v: 0, ox: i % 2 ? 1.7 : -1.7, oy: 0, vx: 0, tx: i % 2 ? 1.7 : -1.7, ty: 0, tank: 0, boosting: false, hit: 0, done: false, time: 0, aiBoost: 2 + i, seed: i * 1.7 + 0.3, lap: 1 }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [racers, raceKey]);
  useEffect(() => { st.forEach((r, i) => { r.tank = racers[i].tank * 0.5; r.prev = r.s; }); }, [st, racers]);
  const order = useRef<number[]>([]);
  useEffect(() => { order.current = []; }, [raceKey]);
  const rocks = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<THREE.Group>(null);
  const streaks = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ f: frame(), g: frame(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), w: new THREE.Vector3(), z: new THREE.Vector3(), sc: new THREE.Vector3(), camPos: new THREE.Vector3(), look: new THREE.Vector3(), lastTick: 0, introT: 0 }), []);
  const streak = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ s: i * 1.3, x: (Math.random() - 0.5) * 16, y: (Math.random() - 0.5) * 12 })), []);
  const ringMat = useMemo(() => glow('#ffd23f', 2.6), []);
  const arrowMat = useMemo(() => glow('#ffffff', 2), []);
  const rockMat = useMemo(() => candy('#a58bbd', { roughness: 0.85, flatShading: true, emissive: '#ff5f2e', emissiveIntensity: 0.25 }), []);
  const rockGeo = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);

  useEffect(() => { ev.onTrack(tr.P.filter((_, i) => i % 20 === 0).map((p) => ({ x: p.x, z: p.z }))); }, [tr, ev]);

  // boost rings sit still on the track
  useEffect(() => {
    rings.current?.children.forEach((g, i) => {
      const ring = tr.rings[i]; at(tr, ring.s, tmp.f);
      g.position.copy(tmp.f.p).addScaledVector(tmp.f.s, ring.x).addScaledVector(tmp.f.u, ring.y);
      tmp.z.copy(tmp.f.t).negate(); tmp.m.makeBasis(tmp.f.s, tmp.f.u, tmp.z); g.quaternion.setFromRotationMatrix(tmp.m);
    });
  }, [tr, tmp]);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05) * SIM;
    const now = performance.now();
    const playing = phase === 'play' || phase === 'end';
    const elapsed = playing ? (now - startAt.current) / 1000 : 0;
    const total = laps * tr.L;
    const you = st[youI];

    st.forEach((r, i) => {
      const d = racers[i];
      r.prev = r.s;
      if (!playing) { powers[i].current += (0.25 - powers[i].current) * Math.min(1, dt * 4); return; }
      // an online racer: follow what the server says, gliding ahead a little between updates
      if (d.remote !== undefined) {
        const net = raceStates.get(d.remote);
        if (net) {
          const v = net.prev && net.at > net.pat ? Math.max(0, (net.d[0] - net.prev[0]) / ((net.at - net.pat) / 1000)) : r.v;
          const want = net.d[0] + v * Math.min(0.3, (now - net.at) / 1000);
          r.v = v; r.s += (want - r.s) * Math.min(1, dt * 8);
          r.ox += (net.d[1] - r.ox) * Math.min(1, dt * 8); r.oy += (net.d[2] - r.oy) * Math.min(1, dt * 8);
          r.boosting = net.d[3] > 0;
          r.lap = Math.min(laps, Math.floor(Math.max(0, r.s) / tr.L) + 1);
        }
        powers[i].current += ((r.boosting ? 1.6 : 1) - powers[i].current) * Math.min(1, dt * 6);
        return;
      }
      const ai = !d.you || r.done;
      // ---- steering ----
      if (!ai) {
        const k = input.current.keys;
        const kx = (k['arrowright'] || k['d'] ? 1 : 0) - (k['arrowleft'] || k['a'] ? 1 : 0);
        const ky = (k['arrowup'] || k['w'] ? 1 : 0) - (k['arrowdown'] || k['s'] ? 1 : 0);
        if (kx || ky) { r.tx = THREE.MathUtils.clamp(r.tx + kx * dt * 9, -RAD, RAD); r.ty = THREE.MathUtils.clamp(r.ty + ky * dt * 9, -RAD, RAD); input.current.pointer = false; }
        else if (input.current.pointer) { r.tx = input.current.x * RAD; r.ty = input.current.y * RAD; }
        r.boosting = (input.current.boost || k[' '] || k['shift']) && r.tank > 0.02;
      } else {
        // computer pilots: wander, aim for boost rings, swerve around rocks
        r.tx = Math.sin(clock.elapsedTime * 0.35 + r.seed * 3) * 2.2; r.ty = Math.cos(clock.elapsedTime * 0.27 + r.seed) * 1.4;
        const w = ((r.s % tr.L) + tr.L) % tr.L;
        for (const g of tr.rings) { const ahead = ((g.s - w) + tr.L) % tr.L; if (ahead < 45 && (r.seed * 7) % 3 > 0.8) { r.tx = g.x; r.ty = g.y; break; } }
        for (const rk of tr.rocks) { const ahead = ((rk.s - w) + tr.L) % tr.L; if (ahead < 22 && Math.hypot(r.ox - rk.x, r.oy - rk.y) < rk.r + 1.1) { r.tx = rk.x + (r.ox >= rk.x ? 1 : -1) * (rk.r + 1.6); r.tx = THREE.MathUtils.clamp(r.tx, -RAD, RAD); break; } }
        r.aiBoost -= dt;
        if (r.aiBoost <= 0 && r.tank > d.tank * 0.6) { r.boosting = true; }
        if (r.boosting && r.tank <= 0.05) { r.boosting = false; r.aiBoost = 4 + ((r.seed * 13) % 5); }
      }
      const pox = r.ox;
      r.ox += (r.tx - r.ox) * Math.min(1, dt * d.steer); r.oy += (r.ty - r.oy) * Math.min(1, dt * d.steer);
      const len = Math.hypot(r.ox, r.oy); if (len > RAD) { r.ox *= RAD / len; r.oy *= RAD / len; }
      r.vx = (r.ox - pox) / dt;
      // ---- speed ----
      if (r.boosting) r.tank = Math.max(0, r.tank - dt); else r.tank = Math.min(d.tank, r.tank + dt * 0.07);
      let top = d.top * (r.boosting ? 1.42 : 1);
      if (!d.you && !r.done && you) { const gap = you.s - r.s; if (gap > 45) top *= 1.06; else if (gap < -70) top *= 0.94; }
      if (r.done) top = d.top * 0.7;
      const acc = d.accel * (r.boosting ? 2 : 1);
      r.v = r.v < top ? Math.min(top, r.v + acc * dt) : r.v - (r.v - top) * Math.min(1, dt * 1.5);
      r.s += r.v * dt;
      r.hit = Math.max(0, r.hit - dt);
      // ---- rings + rocks ----
      for (const g of tr.rings) if (crossed(r.prev, r.s, g.s, tr.L) && Math.hypot(r.ox - g.x, r.oy - g.y) < 1.7) { r.tank = Math.min(d.tank, r.tank + d.tank * 0.5); r.v += 7; if (d.you && !r.done) ev.onRing(); }
      for (const rk of tr.rocks) if (crossed(r.prev, r.s, rk.s, tr.L) && r.hit <= 0 && Math.hypot(r.ox - rk.x, r.oy - rk.y) < rk.r + 0.45) { r.v *= d.bump; r.hit = 1.1; if (d.you && !r.done) ev.onHit(); }
      // ---- laps + finish ----
      const lap = Math.min(laps, Math.floor(Math.max(0, r.s) / tr.L) + 1);
      if (lap !== r.lap) { r.lap = lap; if (d.you && !r.done) ev.onLap(lap); }
      if (!r.done && r.s >= total) {
        r.done = true; r.time = elapsed; order.current.push(i);
        if (d.you) {
          const rest = st.map((_, j) => j).filter((j) => !order.current.includes(j)).sort((a, b) => st[b].s - st[a].s);
          ev.onFinish({ place: order.current.length, time: elapsed, order: [...order.current, ...rest].map((j) => racers[j].name) });
        }
      }
      powers[i].current += ((r.boosting ? 1.6 : 1) - powers[i].current) * Math.min(1, dt * 6);
    });

    // ---- place everything ----
    st.forEach((r, i) => {
      const g = objs.current[i]; if (!g) return;
      at(tr, r.s, tmp.f);
      g.position.copy(tmp.f.p).addScaledVector(tmp.f.s, r.ox).addScaledVector(tmp.f.u, r.oy);
      tmp.m.makeBasis(tmp.f.s, tmp.f.t, tmp.f.u); g.quaternion.setFromRotationMatrix(tmp.m);
      g.rotateY(THREE.MathUtils.clamp(-r.vx * 0.09, -0.8, 0.8));
      g.visible = r.hit <= 0 || Math.floor(r.hit * 14) % 2 === 0;
    });

    // rocks tumble
    if (rocks.current) {
      tr.rocks.forEach((rk, i) => {
        at(tr, rk.s, tmp.f); tmp.v.copy(tmp.f.p).addScaledVector(tmp.f.s, rk.x).addScaledVector(tmp.f.u, rk.y);
        tmp.q.setFromEuler(new THREE.Euler(rk.spin + clock.elapsedTime * 0.6, rk.spin * 0.7 + clock.elapsedTime * 0.4, 0)); tmp.sc.setScalar(rk.r);
        tmp.m.compose(tmp.v, tmp.q, tmp.sc); rocks.current!.setMatrixAt(i, tmp.m);
      });
      rocks.current.instanceMatrix.needsUpdate = true;
    }
    rings.current?.children.forEach((g) => { (g.children[1] as THREE.Object3D).rotation.z = clock.elapsedTime * 3; });

    // ---- camera ----
    const yr = you || st[0];
    at(tr, yr.s, tmp.f);
    const pos = tmp.v.copy(tmp.f.p).addScaledVector(tmp.f.s, yr.ox).addScaledVector(tmp.f.u, yr.oy);
    const cam = camera as THREE.PerspectiveCamera;
    if (phase === 'intro') {
      tmp.introT += dt;
      const a = tmp.introT * 0.35;
      tmp.camPos.copy(pos).addScaledVector(tmp.f.s, Math.sin(a) * 11).addScaledVector(tmp.f.u, 4.5).addScaledVector(tmp.f.t, Math.cos(a) * 11);
      camera.position.lerp(tmp.camPos, Math.min(1, dt * 2));
      camera.lookAt(tmp.look.copy(pos).addScaledVector(tmp.f.t, 4));
    } else {
      tmp.camPos.copy(pos).addScaledVector(tmp.f.t, -7.2).addScaledVector(tmp.f.u, 2.3).addScaledVector(tmp.f.s, -yr.ox * 0.25);
      camera.position.lerp(tmp.camPos, Math.min(1, dt * (phase === 'count' ? 3 : 6)));
      at(tr, yr.s + 10, tmp.g);
      tmp.look.copy(tmp.g.p).addScaledVector(tmp.g.s, yr.ox * 0.6).addScaledVector(tmp.g.u, yr.oy * 0.6 + 0.6);
      camera.up.lerp(tmp.f.u, Math.min(1, dt * 4));
      camera.lookAt(tmp.look);
    }
    const fov = 60 + (yr.boosting ? 14 : 0) + Math.min(10, yr.v * 0.12);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix();

    // speed streaks rush past you
    if (streaks.current) {
      const w = yr.s;
      streak.forEach((k, i) => {
        if (k.s < w - 4 || k.s > w + 90) { k.s = w + 30 + Math.random() * 60; k.x = (Math.random() - 0.5) * 18; k.y = (Math.random() - 0.5) * 12; }
        at(tr, k.s, tmp.g); tmp.w.copy(tmp.g.p).addScaledVector(tmp.g.s, k.x).addScaledVector(tmp.g.u, k.y);
        tmp.z.copy(tmp.g.t).negate(); tmp.m.makeBasis(tmp.g.s, tmp.g.u, tmp.z); tmp.q.setFromRotationMatrix(tmp.m);
        tmp.sc.set(1, 1, 0.4 + yr.v * 0.06 * (yr.boosting ? 1.8 : 1)); tmp.m.compose(tmp.w, tmp.q, tmp.sc); streaks.current!.setMatrixAt(i, tmp.m);
      });
      streaks.current.instanceMatrix.needsUpdate = true;
    }

    // ---- tell the page (10 times a second) ----
    if (now - tmp.lastTick > 100) {
      tmp.lastTick = now;
      if (ev.onSelf && you && playing) ev.onSelf([you.s, you.ox, you.oy, you.boosting ? 1 : 0]);
      const place = st.filter((r) => r.s > yr.s).length + 1;
      ev.onTick({
        place: you && you.done ? order.current.indexOf(youI) + 1 : place, lap: yr.lap, laps, speed: Math.round(yr.v * 10), tank: racers[youI] ? yr.tank / racers[youI].tank : 0, boosting: yr.boosting,
        dots: st.map((r, i) => { at(tr, r.s, tmp.g); return { x: tmp.g.p.x, z: tmp.g.p.z, you: !!racers[i].you, color: racers[i].color }; }),
      });
    }
  });

  return (
    <>
      <TrackDressing tr={tr} />
      <FinishGate tr={tr} />
      <instancedMesh ref={rocks} args={[rockGeo, rockMat, tr.rocks.length]} frustumCulled={false} />
      <group ref={rings}>
        {tr.rings.map((_, i) => (
          <group key={i}>
            <mesh material={ringMat}><torusGeometry args={[1.5, 0.16, 10, 40]} /></mesh>
            <group>{[0, 1, 2].map((k) => <mesh key={k} material={arrowMat} position={[Math.cos((k / 3) * Math.PI * 2) * 0.7, Math.sin((k / 3) * Math.PI * 2) * 0.7, 0]} rotation={[0, 0, (k / 3) * Math.PI * 2 - Math.PI / 2]}><coneGeometry args={[0.18, 0.38, 3]} /></mesh>)}</group>
          </group>
        ))}
      </group>
      <instancedMesh ref={streaks} args={[undefined, undefined, streak.length]} frustumCulled={false}><boxGeometry args={[0.035, 0.035, 1.4]} /><meshBasicMaterial color="#d8ecff" transparent opacity={0.55} toneMapped={false} /></instancedMesh>
      {racers.map((d, i) => <Racer key={d.name + raceKey} def={d} power={powers[i]} obj={(g) => { objs.current[i] = g; }} />)}
    </>
  );
};

const Scenery: React.FC = () => {
  const planets = useMemo(() => [
    { p: [0, -40, 0] as const, r: 30, c: '#4fbf6a', e: '#1f6b3a' },
    { p: [260, 50, -180] as const, r: 40, c: '#46c2ff', e: '#1e5fb8' },
    { p: [-240, 70, 160] as const, r: 28, c: '#b07cff', e: '#5a2bb0' },
    { p: [-120, -60, -260] as const, r: 22, c: '#ffd23f', e: '#c98a00' },
  ], []);
  return (
    <>
      {planets.map((pl, i) => <mesh key={i} position={pl.p as unknown as THREE.Vector3Tuple}><sphereGeometry args={[pl.r, 48, 32]} /><meshStandardMaterial color={pl.c} emissive={pl.e} emissiveIntensity={0.35} roughness={0.7} /></mesh>)}
      <mesh position={[0, -40, 0]} rotation={[Math.PI / 2 - 0.2, 0, 0]}><torusGeometry args={[46, 1.2, 8, 96]} /><meshStandardMaterial color="#ff5fa2" roughness={0.9} transparent opacity={0.45} /></mesh>
      <Sparkles count={160} scale={[320, 60, 260]} size={8} color="#c9b3ff" speed={0.2} />
    </>
  );
};

export default function RaceScene(props: { racers: RacerDef[]; laps: number; phase: Phase; input: React.MutableRefObject<RaceInput>; ev: RaceEvents; startAt: React.MutableRefObject<number>; raceKey: number }) {
  return (
    <FastCanvas loading="Building the race track…" dpr={[1, 1.5]} camera={{ position: [0, 10, 30], fov: 60, near: 0.1, far: 900 }} gl={{ antialias: true }}>
      <AdaptiveDpr pixelated />
      <color attach="background" args={['#120835']} />
      <fog attach="fog" args={['#120835', 140, 520]} />
      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#fff1ff', '#3a2a8a', 1]} />
      <directionalLight position={[60, 120, 40]} intensity={2.4} color="#fff4e0" />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={2} position={[0, 8, 10]} scale={[20, 8, 1]} />
        <Lightformer intensity={1.2} color="#ffc2e6" position={[-10, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 6, 1]} />
      </Environment>
      <Stars radius={400} depth={80} count={3000} factor={6} saturation={0.6} fade speed={1} />
      <Scenery />
      <World {...props} />
      <Fx bloom={{ intensity: 0.85, luminanceThreshold: 0.75, luminanceSmoothing: 0.2 }} vignette={{ offset: 0.3, darkness: 0.55 }} />
    </FastCanvas>
  );
}
