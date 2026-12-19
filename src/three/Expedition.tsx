// Team missions: land on a small planet with your crew and do a real science job together.
// You walk around the planet (it's round, so you can walk all the way around). Robot crewmates help when
// you play alone; online, your friends' scientists are your crew. The jobs (spots) are the same on every
// device and on the game server (server/src/shared.ts), so the server can check each one.
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Environment, Lightformer, Stars, Sparkles } from '@react-three/drei';
import { Label } from './Label';
import { FastCanvas, Fx } from './FastCanvas';
import { Scientist } from './Scientist';
import { RocketModel } from './RocketModel';
import { candy, glow } from './Toys';
import { IslandPlayers } from './OnlinePlayers';
import { EXPEDITIONS, MISSION, MISSION_R as R, ROCKET_SPOT, missionSpots, move as sendMove, type MissionId } from '../net/mmo';
import type { Look } from '../store/progress';
import type { RocketSpec } from '../data/galaxy';
import type { Mods } from '../data/rocketParts';
import { look as drag, resetLook as resetDrag } from '../utils/dragLook';

export type ExpInput = { x: number; y: number; keys: Record<string, boolean> };
export type ExpTick = { near: number | null; atRocket: boolean; crewHome: number; crew: number; dist: number };
export type ExpEvents = {
  onGrab: (i: number, who: string) => void; // a grab job done (solo: by you or a robot)
  onPair: (i: number) => void; // you're standing on a two-scientist pad (solo: with a robot)
  onHome: () => void; // you're at the rocket (solo: with the whole crew)
  onTick: (t: ExpTick) => void;
};
export type CrewBot = { name: string; look: Look };

type Theme = { ground: string; ground2: string; sky: string; fog: string; light: string; spot: string };
const THEMES: Record<MissionId, Theme> = {
  comet: { ground: '#dff3ff', ground2: '#9fd8ff', sky: '#0d1a45', fog: '#1d3a7a', light: '#e8f7ff', spot: '#46c2ff' },
  cloud: { ground: '#ffffff', ground2: '#cfe9ff', sky: '#5b8fe0', fog: '#9cc7ff', light: '#fff6e0', spot: '#3ee0b5' },
  rust: { ground: '#d8653a', ground2: '#a8432a', sky: '#3a1426', fog: '#7a2f2a', light: '#ffe0c2', spot: '#ffd23f' },
};

const UP = new THREE.Vector3(0, 1, 0);
const SPOT_V = (id: MissionId) => missionSpots(id).map(([x, y, z]) => new THREE.Vector3(x, y, z));
const ROCKET_V = new THREE.Vector3(...ROCKET_SPOT);

/** something standing on the planet at point p (its "up" points away from the middle) */
const OnPlanet: React.FC<{ p: THREE.Vector3; lift?: number; children: React.ReactNode }> = ({ p, lift = 0, children }) => {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(UP, p.clone().normalize()), [p]);
  const pos = useMemo(() => p.clone().normalize().multiplyScalar(R + lift), [p, lift]);
  return <group position={pos} quaternion={q}>{children}</group>;
};

// walking on a ball: position is a direction from the middle, forward is a direction along the ground
type Walker = { n: THREE.Vector3; f: THREE.Vector3; walk: React.MutableRefObject<number> };
const tmp = { a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4() };
function stepWalker(w: Walker, forward: number, turn: number, dt: number) {
  if (turn) { tmp.q.setFromAxisAngle(w.n, turn * dt); w.f.applyQuaternion(tmp.q); }
  if (forward) {
    w.n.addScaledVector(w.f, (forward * dt) / R).normalize();
    w.f.addScaledVector(w.n, -w.f.dot(w.n)).normalize();
  }
  w.walk.current += ((Math.abs(forward) > 0.1 ? 1 : 0) - w.walk.current) * Math.min(1, dt * 8);
}
/** turn a walker toward a point and walk there; returns the distance left */
function walkTo(w: Walker, target: THREE.Vector3, speed: number, dt: number, stopAt = 1.2) {
  tmp.a.copy(target).normalize().multiplyScalar(R).sub(tmp.b.copy(w.n).multiplyScalar(R));
  const dist = tmp.a.length();
  tmp.a.addScaledVector(w.n, -tmp.a.dot(w.n));
  if (dist < stopAt || tmp.a.lengthSq() < 1e-6) { stepWalker(w, 0, 0, dt); return dist; }
  tmp.a.normalize();
  w.f.lerp(tmp.a, Math.min(1, dt * 6)).addScaledVector(w.n, -w.f.dot(w.n)).normalize();
  stepWalker(w, speed, 0, dt);
  return dist;
}
function place(o: THREE.Object3D, w: Walker) {
  tmp.b.crossVectors(w.n, w.f).normalize();
  tmp.m.makeBasis(tmp.b, w.n, w.f); o.quaternion.setFromRotationMatrix(tmp.m);
  o.position.copy(w.n).multiplyScalar(R);
}
const surfDist = (a: THREE.Vector3, b: THREE.Vector3) => tmp.a.copy(a).normalize().distanceTo(tmp.b.copy(b).normalize()) * R;

// ---------------- the planet ----------------
const Ground: React.FC<{ id: MissionId; t: Theme }> = ({ id, t }) => {
  const geo = useMemo(() => {
    // a gently bumpy ball, with two-tone patches baked into vertex colors
    const g = new THREE.IcosahedronGeometry(R, 24);
    const pos = g.attributes.position as THREE.BufferAttribute, col: number[] = [];
    const c1 = new THREE.Color(t.ground), c2 = new THREE.Color(t.ground2), c = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const k = Math.sin(v.x * 4.1 + v.y * 2.3) * Math.sin(v.z * 3.7 - v.y * 1.9) * 0.5 + 0.5;
      const bump = (Math.sin(v.x * 9 + v.z * 7) + Math.sin(v.y * 11 - v.x * 5)) * 0.05;
      v.multiplyScalar(R + (v.y > 0.9 ? 0 : bump)); pos.setXYZ(i, v.x, v.y, v.z); // the landing pad stays flat
      c.copy(c1).lerp(c2, k > 0.62 ? 0.85 : k * 0.35); col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    return g;
  }, [t]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: id === 'comet' ? 0.35 : 0.85, metalness: 0, flatShading: id === 'rust' }), [id]);
  return <mesh geometry={geo} material={mat} receiveShadow />;
};

const Scenery: React.FC<{ id: MissionId }> = ({ id }) => {
  const spots = useMemo(() => [...SPOT_V(id), ROCKET_V], [id]);
  const items = useMemo(() => {
    const out: { p: THREE.Vector3; s: number; r: number; k: number }[] = [];
    let seed = id.length * 77 + 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; out.length < 46 && i < 500; i++) {
      const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(R);
      if (spots.some((s) => s.distanceTo(v) < 3)) continue; // keep the jobs and the landing pad clear
      out.push({ p: v, s: 0.5 + rnd() * 0.9, r: rnd() * 6, k: Math.floor(rnd() * 3) });
    }
    return out;
  }, [id, spots]);
  const m = useMemo(() => id === 'comet'
    ? [candy('#ffffff', { roughness: 0.15 }), candy('#bfe8ff', { roughness: 0.1 }), candy('#8a7aa8', { roughness: 0.9, flatShading: true })]
    : id === 'cloud'
      ? [candy('#ffffff', { roughness: 0.9, clearcoat: 0 }), candy('#f4f9ff', { roughness: 0.9, clearcoat: 0 }), candy('#ffd23f')]
      : [candy('#8a3a22', { roughness: 0.9, flatShading: true }), candy('#c25a33', { roughness: 0.9, flatShading: true }), candy('#5a2a1a', { roughness: 0.9, flatShading: true })], [id]);
  return (
    <group>
      {items.map((it, i) => (
        <OnPlanet key={i} p={it.p}>
          <group rotation={[0, it.r, 0]} scale={it.s}>
            {id === 'comet' && (it.k === 2
              ? <mesh material={m[2]} position={[0, 0.3, 0]}><dodecahedronGeometry args={[0.6, 0]} /></mesh>
              : <mesh material={m[it.k]} position={[0, 0.7, 0]} rotation={[0.1, 0, 0.12]}><coneGeometry args={[0.35, 1.6, 6]} /></mesh>)}
            {id === 'cloud' && (it.k === 2
              ? <group position={[0, 0.5, 0]}><mesh material={m[2]}><cylinderGeometry args={[0.04, 0.04, 1, 6]} /></mesh><mesh material={m[2]} position={[0, 0.55, 0]}><sphereGeometry args={[0.18, 10, 8]} /></mesh></group>
              : <group><mesh material={m[it.k]} position={[0, 0.3, 0]} scale={[1.5, 0.9, 1.2]}><sphereGeometry args={[0.6, 14, 10]} /></mesh><mesh material={m[it.k]} position={[0.6, 0.25, 0.1]}><sphereGeometry args={[0.45, 12, 10]} /></mesh></group>)}
            {id === 'rust' && <mesh material={m[it.k]} position={[0, 0.25, 0]} scale={[1, 0.7 + it.k * 0.2, 1]}><dodecahedronGeometry args={[0.55, 0]} /></mesh>}
          </group>
        </OnPlanet>
      ))}
    </group>
  );
};

// ---------------- the jobs ----------------
const Beam: React.FC<{ color: string }> = ({ color }) => (
  <mesh position={[0, 4, 0]}><cylinderGeometry args={[0.16, 0.5, 8, 12, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} /></mesh>
);
const Job: React.FC<{ id: MissionId; i: number; p: THREE.Vector3; done: boolean; t: Theme; busy: boolean }> = ({ id, i, p, done, t, busy }) => {
  const spin = useRef<THREE.Group>(null);
  const m = useMemo(() => ({ glow: glow(t.spot, 2), green: glow('#3ee0b5', 2), metal: candy('#e8e4f4', { metalness: 0.5, roughness: 0.3 }), dark: candy('#3a2a4a'), red: glow('#ff5f5f', 1.6) }), [t]);
  useFrame((st, dt) => { if (spin.current) { spin.current.rotation.y += dt * (done ? 4 : 1.2); spin.current.position.y = 1.0 + Math.sin(st.clock.elapsedTime * 2 + i) * 0.15; } });
  if (EXPEDITIONS[id].kind === 'pair') {
    return (
      <OnPlanet p={p}>
        {/* the weather station: mast, spinning cups, and a pad for two */}
        <mesh material={m.metal} position={[0, 1.5, 0]}><cylinderGeometry args={[0.07, 0.09, 3, 8]} /></mesh>
        <group ref={spin} position={[0, 1, 0]}><group position={[0, 2.05, 0]}>
          {[0, 1, 2].map((k) => <mesh key={k} material={done ? m.green : m.dark} position={[Math.cos(k * 2.09) * 0.45, 0, Math.sin(k * 2.09) * 0.45]}><sphereGeometry args={[0.13, 10, 8, 0, Math.PI]} /></mesh>)}
        </group></group>
        <mesh material={done ? m.green : m.red} position={[0, 2.2, 0.12]}><sphereGeometry args={[0.12, 10, 8]} /></mesh>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[MISSION.pairR - 0.35, MISSION.pairR, 40]} /><meshBasicMaterial color={done ? '#3ee0b5' : busy ? '#ffd23f' : '#ffffff'} transparent opacity={0.85} toneMapped={false} /></mesh>
        {!done && [-0.8, 0.8].map((x) => <mesh key={x} position={[x, 0.05, 0.6]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.38, 18]} /><meshBasicMaterial color={busy ? '#ffd23f' : '#ffffff'} transparent opacity={0.6} toneMapped={false} /></mesh>)}
        {!done && <Beam color={t.spot} />}
      </OnPlanet>
    );
  }
  if (done) return <OnPlanet p={p}><mesh material={m.green} position={[0, 0.25, 0]}><coneGeometry args={[0.18, 0.5, 6]} /></mesh></OnPlanet>; // a little marker where it was
  return (
    <OnPlanet p={p}>
      <group ref={spin}>
        {id === 'comet'
          ? <mesh material={m.glow} scale={[0.5, 0.85, 0.5]}><octahedronGeometry args={[0.8, 0]} /></mesh>
          : <mesh material={m.glow}><dodecahedronGeometry args={[0.55, 0]} /></mesh>}
      </group>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.9, 1.15, 32]} /><meshBasicMaterial color={t.spot} transparent opacity={0.6} toneMapped={false} /></mesh>
      <Beam color={t.spot} />
    </OnPlanet>
  );
};

// ---------------- scientists ----------------
const Me: React.FC<{ w: Walker; look: Look; input: React.MutableRefObject<ExpInput>; active: boolean; online: boolean; happy: React.MutableRefObject<number> }> = ({ w, look, input, active, online, happy }) => {
  const g = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const camPos = useMemo(() => new THREE.Vector3(), []), camLook = useMemo(() => new THREE.Vector3(), []), want = useMemo(() => new THREE.Vector3(), []);
  const first = useRef(true);
  const camF = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => { resetDrag(); }, []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), k = input.current.keys;
    let fwd = active ? input.current.y : 0, turn = active ? -input.current.x : 0;
    if (active) {
      if (k.arrowup || k.w) fwd = 1; if (k.arrowdown || k.s) fwd = -0.6;
      if (k.arrowleft || k.a) turn = 1; if (k.arrowright || k.d) turn = -1;
    }
    if (active && (fwd || turn) && drag.yaw) { w.f.applyAxisAngle(w.n, drag.yaw); drag.yaw = 0; } // walk where the camera looks
    stepWalker(w, fwd * 5.5, turn * 2.6, dt);
    if (g.current) place(g.current, w);
    if (online) sendMove([w.n.x * R, w.n.y * R, w.n.z * R, w.f.x, w.f.y, w.f.z, 0, w.walk.current > 0.5 ? 1 : 0]);
    // the camera floats behind you and a bit above
    camF.copy(w.f).applyAxisAngle(w.n, drag.yaw); const ca = 0.59 + drag.pitch; // drag the screen to swing it around you
    want.copy(w.n).multiplyScalar(R + Math.sin(ca) * 11.5).addScaledVector(camF, -Math.cos(ca) * 11.5);
    camLook.copy(w.n).multiplyScalar(R + 1.2).addScaledVector(camF, 2);
    if (first.current) { camPos.copy(want); first.current = false; } else camPos.lerp(want, 1 - Math.exp(-dt * 5));
    camera.position.copy(camPos); camera.up.copy(w.n); camera.lookAt(camLook);
  });
  return <group ref={g}><Scientist look={look} walk={w.walk} happy={happy} scale={0.7} /></group>;
};

const Bot: React.FC<{ w: Walker; bot: CrewBot; happy: React.MutableRefObject<number> }> = ({ w, bot, happy }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(() => { if (g.current) place(g.current, w); });
  return (
    <group ref={g}>
      <Scientist look={bot.look} walk={w.walk} happy={happy} scale={0.66} />
      <Billboard position={[0, 2.4, 0]}><Label fontSize={0.34} color="#ffffff" outlineWidth={0.05} outlineColor="#2a1166">{bot.name}</Label></Billboard>
    </group>
  );
};

// a big arrow over your head pointing at the next job (or the rocket)
const Pointer: React.FC<{ w: Walker; target: React.MutableRefObject<THREE.Vector3 | null> }> = ({ w, target }) => {
  const g = useRef<THREE.Group>(null);
  const m = useMemo(() => glow('#ffd23f', 1.8), []);
  const d = useMemo(() => new THREE.Vector3(), []), right = useMemo(() => new THREE.Vector3(), []), mtx = useMemo(() => new THREE.Matrix4(), []);
  useFrame((st) => {
    const o = g.current; if (!o) return;
    const t = target.current;
    if (!t || surfDist(w.n, t) < 3) { o.visible = false; return; }
    o.visible = true;
    d.copy(t).normalize().sub(w.n).addScaledVector(w.n, -d.dot(w.n)).normalize();
    right.crossVectors(w.n, d).normalize();
    mtx.makeBasis(right, w.n, d); o.quaternion.setFromRotationMatrix(mtx);
    o.position.copy(w.n).multiplyScalar(R + 3.1 + Math.sin(st.clock.elapsedTime * 4) * 0.12).addScaledVector(d, 0.6);
  });
  return (
    <group ref={g}>
      <mesh material={m} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.35]}><coneGeometry args={[0.32, 0.6, 4]} /></mesh>
      <mesh material={m} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.15]}><boxGeometry args={[0.18, 0.55, 0.12]} /></mesh>
    </group>
  );
};

// ---------------- the whole world ----------------
type WorldProps = {
  id: MissionId; look: Look; spec: RocketSpec; mods?: Mods; got: number[]; done: boolean; active: boolean; online: boolean;
  input: React.MutableRefObject<ExpInput>; ev: ExpEvents; bots: CrewBot[];
};
const World: React.FC<WorldProps> = ({ id, look, spec, mods, got, done, active, online, input, ev, bots }) => {
  const t = THEMES[id], def = EXPEDITIONS[id];
  const spots = useMemo(() => SPOT_V(id), [id]);
  const gotSet = useMemo(() => new Set(got), [got]);
  const gotRef = useRef(gotSet); gotRef.current = gotSet;
  const start = (k: number) => { const n = new THREE.Vector3(Math.sin(k * 2.1) * 0.12, 1, Math.cos(k * 2.1) * 0.12 + 0.2).normalize(); return { n, f: new THREE.Vector3(0, 0, 1).addScaledVector(n, -n.z).normalize(), walk: { current: 0 } }; };
  const me = useMemo<Walker>(() => start(0), []);
  const crew = useMemo<Walker[]>(() => bots.map((_, k) => start(k + 1)), [bots]);
  const happy = useRef(0), botHappy = useMemo(() => bots.map(() => ({ current: 0 })), [bots]);
  const target = useRef<THREE.Vector3 | null>(null);
  const claims = useRef<number[]>(bots.map(() => -1));
  const rest = useRef<number[]>(bots.map((_, k) => performance.now() + 4000 + k * 2500)); // robots start late and stop to study each find
  const lastTick = useRef(0), lastSend = useRef(0);
  useEffect(() => { happy.current++; botHappy.forEach((h) => h.current++); }, [got.length]); // everyone cheers when a job is done

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), now = performance.now();
    const allGot = gotRef.current.size >= spots.length;
    // which job is closest to me
    let near: number | null = null, nd = 1e9;
    spots.forEach((s, i) => { if (gotRef.current.has(i)) return; const d = surfDist(me.n, s); if (d < nd) { nd = d; near = i; } });
    target.current = allGot ? ROCKET_V : near !== null ? spots[near] : null;
    const atRocket = surfDist(me.n, ROCKET_V) < MISSION.homeR;

    // robot crew (playing alone)
    let crewHome = 0;
    crew.forEach((w, k) => {
      if (done) { walkTo(w, ROCKET_V, 3.6, dt, 1.6 + k * 0.8); return; }
      if (allGot) { if (walkTo(w, ROCKET_V, 3.6, dt, 1.6 + k * 0.8) < MISSION.homeR) crewHome++; return; }
      if (def.kind === 'pair') {
        // the robot nearest a pad you're heading to joins you there; the others follow you around
        const pad = near !== null && nd < 7 ? spots[near] : null;
        if (pad && k === 0) walkTo(w, pad, 4.2, dt, 1.0); else walkTo(w, me.n, 4.4, dt, 2.2 + k * 1.2);
        return;
      }
      // grab jobs: each robot picks a different nearby job, slower than you so you find most of them
      if (now < rest.current[k]) { walkTo(w, me.n, 3, dt, 2.5 + k); return; }
      let c = claims.current[k];
      if (c < 0 || gotRef.current.has(c)) {
        let best = -1, bd = 1e9;
        spots.forEach((s, i) => { if (gotRef.current.has(i) || claims.current.includes(i) || i === near) return; const d = surfDist(w.n, s) + surfDist(me.n, s) * 0.7; if (d < bd) { bd = d; best = i; } });
        claims.current[k] = c = best;
      }
      if (c < 0) { walkTo(w, me.n, 4, dt, 2.5); return; }
      if (walkTo(w, spots[c], 1.7, dt, 0.6) < MISSION.grabR * 0.6 && !online) { ev.onGrab(c, bots[k].name); claims.current[k] = -1; rest.current[k] = now + 7000; }
    });

    if (active && !done) {
      if (!allGot && near !== null && nd < MISSION.grabR && def.kind === 'grab') {
        if (now - lastSend.current > 400) { lastSend.current = now; ev.onGrab(near, 'you'); }
      } else if (!allGot && near !== null && nd < MISSION.pairR && def.kind === 'pair') {
        const helper = online || crew.some((w) => surfDist(w.n, spots[near!]) < MISSION.pairR);
        if (helper && now - lastSend.current > 400) { lastSend.current = now; ev.onPair(near); }
      } else if (allGot && atRocket && (online || crewHome >= crew.length) && now - lastSend.current > 600) {
        lastSend.current = now; ev.onHome();
      }
    }
    if (now - lastTick.current > 150) { lastTick.current = now; ev.onTick({ near, atRocket, crewHome, crew: crew.length, dist: Math.round(nd) }); }
  });

  const pairBusy = (i: number) => def.kind === 'pair' && surfDist(me.n, spots[i]) < MISSION.pairR;
  return (
    <>
      <color attach="background" args={[t.sky]} />
      <fog attach="fog" args={[t.fog, 26, 60]} />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={[t.light, t.ground2, 1.0]} />
      <directionalLight position={[20, 30, 10]} intensity={2} color={t.light} />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={2} position={[0, 10, 10]} scale={[20, 8, 1]} />
        <Lightformer intensity={1.2} color={t.spot} position={[-10, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 6, 1]} />
      </Environment>
      <Stars radius={120} depth={40} count={id === 'cloud' ? 300 : 2000} factor={5} saturation={0.4} fade speed={0.5} />
      <Ground id={id} t={t} />
      <Scenery id={id} />
      {spots.map((p, i) => <Job key={i} id={id} i={i} p={p} t={t} done={gotSet.has(i)} busy={pairBusy(i)} />)}
      {/* the landing pad and your rocket */}
      <OnPlanet p={ROCKET_V}>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[MISSION.homeR - 0.4, MISSION.homeR, 48]} /><meshBasicMaterial color={gotSet.size >= spots.length ? '#ffd23f' : '#ffffff'} transparent opacity={0.8} toneMapped={false} /></mesh>
        <group position={[-1.8, 0, -1.6]} scale={1.15}><RocketModel spec={spec} mods={mods} /></group>
      </OnPlanet>
      <Me w={me} look={look} input={input} active={active && !done} online={online} happy={happy} />
      <Pointer w={me} target={target} />
      {bots.map((b, k) => <Bot key={b.name} w={crew[k]} bot={b} happy={botHappy[k]} />)}
      {online && <IslandPlayers radius={R} world="mission" />}
      {id === 'cloud' && <Sparkles count={60} scale={[40, 40, 40]} size={6} color="#ffffff" speed={0.3} />}
      {id === 'comet' && <Sparkles count={50} scale={[40, 40, 40]} size={4} color="#bfe8ff" speed={0.4} />}
      <Fx bloom={{ intensity: 0.7, luminanceThreshold: 0.8, luminanceSmoothing: 0.2 }} vignette={{ offset: 0.3, darkness: 0.5 }} />
    </>
  );
};

export default function ExpeditionScene(props: WorldProps) {
  const compact = typeof window !== 'undefined' && window.innerWidth < 760;
  return (
    <FastCanvas loading={`Landing on ${EXPEDITIONS[props.id].planet}…`} dpr={[1, 1.6]} camera={{ fov: compact ? 64 : 55, near: 0.1, far: 300, position: [0, R + 6, -8] }} gl={{ antialias: true }}>
      <World {...props} />
    </FastCanvas>
  );
}
