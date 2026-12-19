// The Moon BattleBot Arena: a stadium in a crater on the Moon. Drive your robot, bash the others,
// capture flags, hold the crater, or launch spin tops into the bowl. Moon gravity makes flipped robots float!
// Every robot near you is one of: you, a robot bot (solo games), or a friend online. Online robots send
// just 7 numbers (see data/bots.ts encode) and each kid's own browser keeps track of its own robot's health.
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Billboard, Stars } from '@react-three/drei';
import { FastCanvas } from './FastCanvas';
import { Label } from './Label';
import { BOT_COLORS, botStats, botCode, encode, decode, F, MODE_IDS, MATCH_SECS, type BotBuild, type Mode } from '../data/bots';
import { remotes, move as sendMove } from '../net/mmo';

/** skill (robot bots only): 0 = gentle, for a brand-new builder; 1 = full strength (see soloPlayers in ArenaView) */
export type ArenaPlayer = { key: string; kind: 'me' | 'bot' | 'remote'; id?: number; nick: string; build: BotBuild; team: number; skill?: number };
export type ArenaInput = { x: number; y: number; attack: boolean; boost: boolean; keys: Record<string, boolean> };
export type ArenaHud = { ents: { key: string; nick: string; team: number; hp: number; max: number; out: boolean; pts: number; carry: boolean; me: boolean; color: string }[]; charge: number; left: number; teamPts: [number, number] };
export type ArenaEnd = { won: boolean; title: string; kos: number; caps: number };
export type ArenaEvents = { onHud: (h: ArenaHud) => void; onEnd: (e: ArenaEnd) => void; onSay: (text: string, emoji: string) => void };

const TEAM = ['#46c2ff', '#ff5f5f'];
const R = 15, BOWL = 12, G = 3.2, BODY = 1.15;
const GAPS = [0, 2.094, 4.189]; // ring-out pockets in the Spin Stadium
const wrap = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

type Ent = ArenaPlayer & {
  st: ReturnType<typeof botStats>; max: number; x: number; z: number; h: number; spd: number; kx: number; kz: number; hop: number; vy: number;
  hp: number; charge: number; attack: boolean; boost: boolean; out: boolean; respawnAt: number; pts: number; carry: boolean; seen: number;
  hitBy: { key: string; at: number } | null; kos: number; caps: number; spinAng: number; think: number; tx: number; tz: number; ai: { turn: number; thr: number; atk: boolean };
};

// ---------------------------------------------------------------- robot models
const mat = (c: string, r = 0.45, m = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const wedgeGeo = (() => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.lineTo(1.05, 0); s.lineTo(1.05, 0.12); s.lineTo(-0.15, 0.78); s.lineTo(-1, 0.78); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); g.translate(0, 0, -0.8); g.rotateY(-Math.PI / 2); return g; })();

export const BotModel: React.FC<{ build: BotBuild; live?: React.MutableRefObject<{ attack: boolean; out: boolean }>; spin?: boolean }> = ({ build, live, spin }) => {
  const paint = useMemo(() => mat(BOT_COLORS[build.color % BOT_COLORS.length], 0.35, 0.35), [build.color]);
  const metal = useMemo(() => mat('#aab2bd', 0.3, 0.8), []), dark = useMemo(() => mat('#2b2f3a', 0.6, 0.2), []), rub = useMemo(() => mat('#1d1d22', 0.9, 0), []);
  const eye = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff' }), []);
  const glove = useMemo(() => mat('#ff3b3b', 0.5, 0), []), led = useMemo(() => new THREE.MeshBasicMaterial({ color: BOT_COLORS[(build.color + 3) % BOT_COLORS.length], toneMapped: false }), [build.color]);
  const w = useRef<THREE.Group>(null), wheels = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null);
  const t0 = useRef(0);
  useFrame((_, dt) => {
    const a = live?.current.attack, out = live?.current.out; t0.current += dt;
    const t = t0.current, g = w.current;
    if (body.current) body.current.rotation.z = out ? 0.5 : 0;
    if (wheels.current) wheels.current.children.forEach((c) => { c.rotation.x += dt * 6; });
    if (!g) return;
    const id = build.weapon;
    if (id === 'w-bar') g.rotation.y += dt * (a ? 28 : 3);
    else if (id === 'w-drum' || id === 'w-saw') g.rotation.x += dt * (a ? 30 : 4);
    else if (id === 'w-hammer') g.rotation.x = a ? -1.3 + (Math.sin(t * 9) * 0.5 + 0.5) * 2.4 : -1.3;
    else if (id === 'w-flipper') g.rotation.x = a ? -Math.max(0, Math.sin(t * 8)) * 1.1 : 0;
    else if (id === 'w-punch') g.children.forEach((c, k) => { c.position.z = 0.9 + (a ? Math.max(0, Math.sin(t * 12 + k * Math.PI)) * 0.9 : 0); });
  });
  if (spin) return <TopModel build={build} />;
  const c = build.chassis;
  return (
    <group>
      <group ref={body}>
        {c === 'c-wedge' && <mesh geometry={wedgeGeo} material={paint} position={[0, 0.25, 0]} castShadow />}
        {c === 'c-box' && (<><mesh material={paint} position={[0, 0.65, 0]} castShadow><boxGeometry args={[1.7, 0.8, 1.9]} /></mesh>{[[-0.85, 0.95], [0.85, 0.95], [-0.85, -0.95], [0.85, -0.95]].map(([x, z], k) => <mesh key={k} material={metal} position={[x, 1.06, z]}><sphereGeometry args={[0.08, 8, 6]} /></mesh>)}</>)}
        {c === 'c-dome' && (<><mesh material={dark} position={[0, 0.35, 0]}><cylinderGeometry args={[1.05, 1.05, 0.25, 28]} /></mesh><mesh material={paint} position={[0, 0.45, 0]} scale={[1, 0.72, 1]} castShadow><sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></>)}
        {c === 'c-rover' && (<><mesh material={paint} position={[0, 0.6, 0]} castShadow><boxGeometry args={[1.5, 0.3, 2]} /></mesh><mesh material={metal} position={[0.4, 1.2, -0.6]}><cylinderGeometry args={[0.04, 0.04, 1, 6]} /></mesh><mesh material={metal} position={[0.4, 1.7, -0.6]} rotation={[0.6, 0, 0]}><sphereGeometry args={[0.32, 16, 8, 0, Math.PI * 2, 0, 1.1]} /></mesh><mesh material={dark} position={[-0.35, 0.95, -0.2]}><boxGeometry args={[0.5, 0.4, 0.6]} /></mesh></>)}
        {/* cute eyes and a light strip */}
        {[-1, 1].map((s) => <group key={s} position={[s * 0.32, c === 'c-wedge' ? 0.95 : c === 'c-dome' ? 0.95 : c === 'c-rover' ? 1.05 : 1.15, c === 'c-wedge' ? -0.25 : c === 'c-dome' ? 0.35 : c === 'c-rover' ? -0.15 : 0.85]}><mesh material={eye}><sphereGeometry args={[0.17, 14, 10]} /></mesh><mesh position={[0, 0, 0.13]}><sphereGeometry args={[0.08, 10, 8]} /><meshBasicMaterial color="#111" /></mesh></group>)}
        <mesh material={led} position={[0, 0.3, -1.02]}><boxGeometry args={[1.2, 0.08, 0.05]} /></mesh>
      </group>
      {/* wheels */}
      {build.wheels === 'h-tread'
        ? [-1, 1].map((s) => <mesh key={s} material={rub} position={[s * 0.98, 0.32, 0]}><capsuleGeometry args={[0.3, 1.5, 4, 10]} /></mesh>)
        : <group ref={wheels}>{(c === 'c-rover' ? [-0.75, 0, 0.75] : [-0.6, 0.6]).flatMap((z) => [-1, 1].map((s) => (
          <group key={`${s}${z}`} position={[s * 0.95, 0.34, z]}>
            <mesh material={build.wheels === 'h-mesh' ? metal : rub} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.34, 0.34, 0.22, 16]} /></mesh>
            {build.wheels === 'h-mecanum' && [0, 1, 2, 3].map((k) => <mesh key={k} material={metal} rotation={[k * 0.785, 0, Math.PI / 2 + 0.6]} position={[0, 0, 0]}><boxGeometry args={[0.24, 0.7, 0.05]} /></mesh>)}
            {build.wheels === 'h-mesh' && <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 0.24, 10, 1, true]} /><meshBasicMaterial color="#e8e8e8" wireframe /></mesh>}
          </group>)))}</group>}
      {/* the weapon, at the front */}
      {build.weapon === 'w-bar' && <group ref={w} position={[0, 1.15, 0.2]}><mesh material={metal}><boxGeometry args={[3.2, 0.14, 0.32]} /></mesh><mesh material={dark}><cylinderGeometry args={[0.2, 0.2, 0.3, 12]} /></mesh></group>}
      {build.weapon === 'w-drum' && <group position={[0, 0.45, 1.15]}><group ref={w}><mesh material={metal} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.38, 0.38, 1.5, 16]} /></mesh>{[0, 1, 2].map((k) => <mesh key={k} material={dark} position={[0, Math.cos(k * 2.09) * 0.4, Math.sin(k * 2.09) * 0.4]}><boxGeometry args={[1.5, 0.12, 0.12]} /></mesh>)}</group></group>}
      {build.weapon === 'w-saw' && <group position={[0, 0.6, 1.2]}><group ref={w}><mesh material={metal} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.55, 0.55, 0.06, 20]} /></mesh>{Array.from({ length: 10 }, (_, k) => <mesh key={k} material={metal} position={[0, Math.cos(k * 0.628) * 0.58, Math.sin(k * 0.628) * 0.58]} rotation={[k * 0.628, 0, 0]}><coneGeometry args={[0.07, 0.16, 4]} /></mesh>)}</group></group>}
      {build.weapon === 'w-hammer' && <group position={[0, 1.0, -0.3]}><group ref={w}><mesh material={metal} position={[0, 0, 0.75]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 1.5, 8]} /></mesh><mesh material={dark} position={[0, 0, 1.5]}><boxGeometry args={[0.6, 0.4, 0.4]} /></mesh></group></group>}
      {build.weapon === 'w-flipper' && <group position={[0, 0.3, 1.0]}><group ref={w}><mesh material={metal} position={[0, 0.05, 0.4]} rotation={[0.15, 0, 0]}><boxGeometry args={[1.5, 0.08, 0.9]} /></mesh></group></group>}
      {build.weapon === 'w-punch' && <group ref={w} position={[0, 0.85, 0]}>{[-1, 1].map((s) => <group key={s} position={[s * 0.55, 0, 0.9]}><mesh material={metal} position={[0, 0, -0.35]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 0.7, 8]} /></mesh><mesh material={glove}><sphereGeometry args={[0.3, 16, 12]} /></mesh></group>)}</group>}
    </group>
  );
};

/** a spin top for the Spin Stadium (looks change with the top you picked) */
const TopModel: React.FC<{ build: BotBuild }> = ({ build }) => {
  const paint = useMemo(() => mat(BOT_COLORS[build.color % BOT_COLORS.length], 0.25, 0.6), [build.color]);
  const metal = useMemo(() => mat('#c9ced6', 0.2, 0.9), []);
  const t = build.top, blades = t === 't-attack' ? 3 : t === 't-defense' ? 8 : t === 't-stamina' ? 4 : 5;
  return (
    <group position={[0, 0.2, 0]}>
      <mesh material={metal} position={[0, 0.15, 0]}><coneGeometry args={[0.35, 0.5, 16]} /></mesh>
      <mesh material={paint} position={[0, 0.55, 0]}><cylinderGeometry args={[t === 't-defense' ? 1.25 : 1.05, 0.5, 0.35, 28]} /></mesh>
      {Array.from({ length: blades }, (_, k) => <mesh key={k} material={metal} position={[Math.cos((k / blades) * Math.PI * 2) * 1.05, 0.6, Math.sin((k / blades) * Math.PI * 2) * 1.05]} rotation={[0, -(k / blades) * Math.PI * 2, 0]}><boxGeometry args={[t === 't-attack' ? 0.7 : 0.4, 0.18, 0.22]} /></mesh>)}
      <mesh material={paint} position={[0, 0.85, 0]}><cylinderGeometry args={[0.45, 0.6, 0.3, 20]} /></mesh>
      <mesh position={[0, 1.02, 0]}><cylinderGeometry args={[0.25, 0.25, 0.06, 16]} /><meshBasicMaterial color={BOT_COLORS[(build.color + 4) % 10]} toneMapped={false} /></mesh>
    </group>
  );
};

/** a small spinning preview of a robot (for the garage) */
export const BotPreview: React.FC<{ build: BotBuild; spin?: boolean }> = ({ build, spin }) => {
  const live = useRef({ attack: true, out: false });
  const Turn: React.FC = () => { const g = useRef<THREE.Group>(null); useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * (spin ? 12 : 0.7); }); return <group ref={g}><BotModel build={build} live={live} spin={spin} /></group>; };
  return (
    <FastCanvas loading="Building your robot…" dpr={[1, 1.5]} camera={{ position: [3.2, 2.6, 4.2], fov: 40 }} seeThrough>
      <ambientLight intensity={0.8} /><directionalLight position={[3, 6, 4]} intensity={1.6} />
      <group position={[0, -0.4, 0]}><Turn /><mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2, 32]} /><meshStandardMaterial color="#8f8c87" /></mesh></group>
    </FastCanvas>
  );
};

// ---------------------------------------------------------------- the stadium
const floorTex = (mode: string) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d')!;
  x.fillStyle = '#7d7a76'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,38,36' : '200,196,190'},${Math.random() * 0.25})`; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 512, Math.random() * 3, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 3; for (let k = 32; k < 512; k += 64) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, 512); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(512, k); x.stroke(); }
  x.strokeStyle = mode === 'koth' ? '#ffd23f' : 'rgba(255,255,255,0.6)'; x.lineWidth = 8; x.beginPath(); x.arc(256, 256, 70, 0, 7); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const Stadium: React.FC<{ mode: Mode }> = ({ mode }) => {
  const tex = useMemo(() => floorTex(mode.id), [mode.id]);
  const crowd = useRef<THREE.InstancedMesh>(null);
  const N = 220;
  useEffect(() => {
    const m = crowd.current; if (!m) return; const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 * 3.0, row = i % 3; o.position.set(Math.cos(a) * (R + 3 + row * 1.6), 1.1 + row * 1.0, Math.sin(a) * (R + 3 + row * 1.6)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(BOT_COLORS[i % BOT_COLORS.length])); }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const m = crowd.current; if (!m) return; const o = new THREE.Object3D(), t = clock.elapsedTime;
    for (let i = 0; i < N; i += 1) { const a = (i / N) * Math.PI * 2 * 3.0, row = i % 3; o.position.set(Math.cos(a) * (R + 3 + row * 1.6), 1.1 + row * 1.0 + Math.max(0, Math.sin(t * 6 + i * 1.7)) * 0.25, Math.sin(a) * (R + 3 + row * 1.6)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.instanceMatrix.needsUpdate = true;
  });
  const bowl = useMemo(() => new THREE.LatheGeometry([[0, -0.6], [4, -0.45], [8, 0], [BOWL, 0.9], [BOWL + 0.2, 1.4]].map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  return (
    <group>
      {mode.id === 'spin'
        ? (<><mesh geometry={bowl}><meshStandardMaterial color="#c9ced6" metalness={0.5} roughness={0.35} side={THREE.DoubleSide} /></mesh>
          {GAPS.map((a) => <mesh key={a} position={[Math.cos(a) * (BOWL + 0.4), 0.9, Math.sin(a) * (BOWL + 0.4)]} rotation={[0, -a, 0]}><boxGeometry args={[1.2, 0.3, 4]} /><meshBasicMaterial color="#ff5f5f" toneMapped={false} /></mesh>)}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.7, 0]}><circleGeometry args={[R + 2, 48]} /><meshStandardMaterial color="#55524e" /></mesh></>)
        : <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[R + 0.3, 64]} /><meshStandardMaterial map={tex} roughness={0.95} /></mesh>}
      {/* wall and bumpers */}
      {mode.id !== 'spin' && <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[R + 0.3, R + 0.3, 1, 64, 1, true]} /><meshStandardMaterial color="#3a3f4b" side={THREE.DoubleSide} metalness={0.4} /></mesh>}
      {mode.id !== 'spin' && Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * (R + 0.2), 1.05, Math.sin(a) * (R + 0.2)]} rotation={[0, -a, 0]}><boxGeometry args={[0.2, 0.18, 3.4]} /><meshBasicMaterial color={k % 2 ? '#ffd23f' : '#2b2f3a'} toneMapped={false} /></mesh>; })}
      {/* stands, crowd, light towers */}
      {[0, 1, 2].map((r) => <mesh key={r} position={[0, 0.5 + r * 1.0, 0]}><cylinderGeometry args={[R + 3.8 + r * 1.6, R + 3.8 + r * 1.6, 1 + r * 0.0, 64, 1, true]} /><meshStandardMaterial color={['#4a4f5c', '#555a68', '#606676'][r]} side={THREE.DoubleSide} /></mesh>)}
      <instancedMesh ref={crowd} args={[undefined, undefined, N]} frustumCulled={false}><capsuleGeometry args={[0.28, 0.5, 4, 8]} /><meshStandardMaterial /></instancedMesh>
      {[45, 135, 225, 315].map((d) => { const a = (d * Math.PI) / 180, x = Math.cos(a) * (R + 9), z = Math.sin(a) * (R + 9); return (
        <group key={d} position={[x, 0, z]}><mesh position={[0, 6, 0]}><cylinderGeometry args={[0.18, 0.25, 12, 8]} /><meshStandardMaterial color="#9aa3ad" metalness={0.6} /></mesh>
          <mesh position={[0, 12.3, 0]}><boxGeometry args={[2, 1, 0.5]} /><meshBasicMaterial color="#fff6d6" toneMapped={false} /></mesh></group>); })}
      {/* Earth hanging in the black sky, like the Apollo astronauts saw it */}
      <mesh position={[-60, 45, -120]}><sphereGeometry args={[14, 32, 24]} /><meshStandardMaterial color="#2f7fd8" emissive="#123a6a" emissiveIntensity={0.6} /></mesh>
      <mesh position={[-60, 45, -120]} scale={1.02}><sphereGeometry args={[14, 24, 16]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.35} /></mesh>
      <Billboard position={[0, 9.5, -R - 6]}><Label fontSize={1.6} outlineWidth={0}>🤖 Tranquility BattleBot Arena</Label></Billboard>
    </group>
  );
};

// ---------------------------------------------------------------- the match
const spawn = (i: number, p: ArenaPlayer, all: ArenaPlayer[], mode: Mode) => {
  if (mode.teams) {
    const mates = all.filter((q) => q.team === p.team), k = mates.indexOf(p), x = p.team ? 10 : -10, z = (k - (mates.length - 1) / 2) * 3.4;
    return { x, z, h: p.team ? -Math.PI / 2 : Math.PI / 2 };
  }
  const a = (i / all.length) * Math.PI * 2, r = mode.id === 'spin' ? 8 : 10, x = Math.cos(a) * r, z = Math.sin(a) * r;
  return { x, z, h: Math.atan2(-x, -z) };
};
const base = (team: number) => ({ x: team ? 12 : -12, z: 0 });

const Match: React.FC<{ mode: Mode; players: ArenaPlayer[]; input: React.MutableRefObject<ArenaInput>; ev: ArenaEvents; startAt: number; online: boolean }> = ({ mode, players, input, ev, startAt, online }) => {
  const { camera } = useThree();
  const mi = MODE_IDS.indexOf(mode.id);
  const ents = useMemo<Ent[]>(() => players.map((p, i) => {
    const st = botStats(p.build), s = spawn(i, p, players, mode), max = mode.id === 'spin' ? st.spin : st.hp;
    return { ...p, st, max, x: s.x, z: s.z, h: s.h, spd: 0, kx: 0, kz: 0, hop: 0, vy: 0, hp: max, charge: 100, attack: false, boost: false, out: false, respawnAt: 0, pts: 0, carry: false, seen: performance.now(), hitBy: null, kos: 0, caps: 0, spinAng: 0, think: 0, tx: 0, tz: 0, ai: { turn: 0, thr: 0, atk: false } };
  }), [players, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const me = ents.find((e) => e.kind === 'me')!;
  const refs = useRef<Record<string, THREE.Group | null>>({});
  const lives = useMemo(() => Object.fromEntries(ents.map((e) => [e.key, { current: { attack: false, out: false } }])), [ents]);
  const flags = useRef<(THREE.Group | null)[]>([null, null]);
  const sparks = useRef<THREE.InstancedMesh>(null);
  const sp = useMemo(() => Array.from({ length: 50 }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, life: 0 })), []);
  const spk = useRef(0);
  const ended = useRef(false), lastHud = useRef(0), lastSend = useRef(0), cam = useRef(new THREE.Vector3(0, 14, 22));
  const remoteOut = useRef(new Set<string>());
  // how this match ended on my screen, and the first other player whose screen says they won
  const result = useRef<{ won: boolean; title: string } | null>(null), told = useRef<Ent | null>(null);

  const burst = (x: number, y: number, z: number, n = 6) => { for (let k = 0; k < n; k++) { const s = sp[spk.current++ % sp.length]; Object.assign(s, { x, y, z, vx: (Math.random() - 0.5) * 8, vy: 2 + Math.random() * 5, vz: (Math.random() - 0.5) * 8, life: 0.6 }); } };
  const enemy = (a: Ent, b: Ent) => a !== b && (!mode.teams || a.team !== b.team);
  const alive = (e: Ent) => !e.out;

  useFrame((_, rawDt) => {
    const dt = Math.min(0.05, rawDt), now = performance.now(), live = now >= startAt && !ended.current;
    const left = Math.max(0, MATCH_SECS - Math.max(0, (now - startAt) / 1000));
    // ---- online robots: read what they sent
    for (const e of ents) {
      if (e.kind !== 'remote') continue;
      const r = remotes.get(e.id!), d = r?.d ? decode(r.d) : null;
      // their match is over: they say whether they won (or were knocked out), so a winner who stops sending moves
      // isn't taken for a robot that dropped out (that made both kids' screens say 'You win!')
      if (d && d.mode === mi && d.stage === 2 && d.flags & (F.won | F.out)) {
        e.seen = now; if (d.flags & F.out) e.out = true;
        if (d.flags & F.won && !told.current) {
          told.current = e;
          const r = result.current; // both screens said 'I won' at the same moment: the lower player number wins, on both
          if (r?.won && enemy(e, me) && (e.id ?? 0) < (me.id ?? 0)) result.current = { won: false, title: mode.teams ? `${e.team ? 'Red' : 'Blue'} team wins!` : `${e.nick} wins!` };
        }
        continue;
      }
      if (!d || d.mode !== mi || d.stage !== 1) { if (now - e.seen > 6000 && !e.out) { e.out = true; } continue; }
      e.seen = now; const k = Math.min(1, dt * 12);
      if (me.attack && !me.out && mode.id !== 'spin' && enemy(me, e)) { const dx = e.x - me.x, dz = e.z - me.z, dd = Math.hypot(dx, dz); if (dd < me.st.reach + BODY && Math.abs(wrap(Math.atan2(dx, dz) - me.h)) < 1.15) { e.hitBy = { key: me.key, at: now }; if (Math.random() < dt * 14) burst(me.x + Math.sin(me.h) * 1.4, 0.7, me.z + Math.cos(me.h) * 1.4, 2); } }
      if (mode.id === 'spin' && Math.hypot(e.x - me.x, e.z - me.z) < BODY * 2.2) e.hitBy = { key: me.key, at: now };
      e.x += (d.x - e.x) * k; e.z += (d.z - e.z) * k; e.h = d.h; e.hop = d.hop; e.hp = d.hp; e.pts = d.pts;
      e.attack = !!(d.flags & F.attack); e.carry = !!(d.flags & F.carry);
      const wasOut = e.out; e.out = !!(d.flags & F.out);
      if (e.out && !wasOut && !remoteOut.current.has(e.key + Math.floor(now / 5000))) { remoteOut.current.add(e.key + Math.floor(now / 5000)); if (e.hitBy?.key === me.key && now - e.hitBy.at < 2500) { me.kos++; ev.onSay(`You knocked out ${e.nick}!`, '💥'); } burst(e.x, 1, e.z, 14); }
    }
    // ---- my robot and the robot bots
    for (const e of ents) {
      if (e.kind === 'remote') continue;
      if (e.out) { if (mode.respawn && live && now > e.respawnAt) { const s = spawn(ents.indexOf(e), e, ents, mode); Object.assign(e, { out: false, hp: e.max, x: s.x, z: s.z, h: s.h, spd: 0, kx: 0, kz: 0, charge: 100 }); } else continue; }
      let turn = 0, thr = 0, atk = false, boost = false;
      if (e.kind === 'me') {
        const k = input.current.keys;
        thr = input.current.y; turn = -input.current.x;
        if (k.arrowup || k.w) thr = 1; if (k.arrowdown || k.s) thr = -0.7; if (k.arrowleft || k.a) turn = 1; if (k.arrowright || k.d) turn = -1;
        atk = input.current.attack || !!k[' '] || !!k.j; boost = input.current.boost || !!k.shift;
      } else { // a robot bot thinks a few times a second
        if (now > e.think) {
          e.think = now + 200 + Math.random() * 150 + (1 - (e.skill ?? 1)) * 250; // gentle bots react slower
          let tx = 0, tz = 0, fight: Ent | null = null;
          const foes = ents.filter((o) => enemy(e, o) && alive(o)).sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z));
          if (mode.id === 'ctf') {
            const carrier = ents.find((o) => o.team !== e.team && o.carry && alive(o));
            if (e.carry) ({ x: tx, z: tz } = base(e.team)); else if (carrier) { tx = carrier.x; tz = carrier.z; fight = carrier; } else ({ x: tx, z: tz } = base(1 - e.team));
            if (!fight && foes[0] && Math.hypot(foes[0].x - e.x, foes[0].z - e.z) < 3.5) fight = foes[0];
          } else if (mode.id === 'koth') {
            const inHill = foes.find((o) => Math.hypot(o.x, o.z) < 4);
            if (Math.hypot(e.x, e.z) > 3 && !inHill) { tx = 0; tz = 0; } else if (inHill) { fight = inHill; tx = inHill.x; tz = inHill.z; } else { tx = 0; tz = 0; }
          } else if (foes[0]) { fight = foes[0]; tx = foes[0].x; tz = foes[0].z; }
          const want = Math.atan2(tx - e.x, tz - e.z), diff = wrap(want - e.h), dist = Math.hypot(tx - e.x, tz - e.z);
          e.ai = { turn: Math.max(-1, Math.min(1, diff * 2.2)), thr: dist < 1.2 && !fight ? 0 : Math.abs(diff) < 1.3 ? 0.85 : 0.25, atk: !!fight && Math.hypot(fight.x - e.x, fight.z - e.z) < e.st.reach + 1.6 && Math.abs(diff) < 0.8 && e.charge > 15 };
        }
        ({ turn, thr, atk } = e.ai);
      }
      if (!live) { thr = 0; turn = 0; atk = false; boost = false; }
      // charge: attacking and boosting use it up, it fills back when you rest
      if (atk && e.charge > 0) e.charge = Math.max(0, e.charge - dt * (mode.id === 'spin' ? 0 : 30)); else atk = false;
      if (boost && e.charge > 0 && thr > 0) e.charge = Math.max(0, e.charge - dt * 45); else boost = false;
      if (!atk && !boost) e.charge = Math.min(100, e.charge + dt * 18);
      e.attack = atk; e.boost = boost;
      if (mode.id === 'spin') { // spin tops: slide around the bowl
        const steer = 9 / e.st.topWeight;
        e.kx += (Math.sin(e.h) * thr) * steer * dt; e.kz += (Math.cos(e.h) * thr) * steer * dt; e.h += turn * 3 * dt;
        if (atk && e.charge >= 35 && live) { const dash = 9 * (e.kind === 'bot' ? 0.6 + 0.4 * (e.skill ?? 1) : 1); e.charge -= 35; e.kx += Math.sin(e.h) * dash; e.kz += Math.cos(e.h) * dash; }
        e.kx += -e.x * 0.55 * dt; e.kz += -e.z * 0.55 * dt; // the bowl slopes to the middle
        e.kx *= Math.exp(-0.5 * dt); e.kz *= Math.exp(-0.5 * dt);
        e.x += e.kx * dt; e.z += e.kz * dt;
        if (live) e.hp -= dt * 2.4;
        e.spinAng += dt * (6 + 30 * Math.max(0, e.hp) / e.max);
        const r = Math.hypot(e.x, e.z);
        if (r > BOWL - 0.6) {
          const a = Math.atan2(e.z, e.x), inGap = GAPS.some((g) => Math.abs(wrap(a - g)) < 0.18);
          if (inGap && r > BOWL) { e.hp = 0; burst(e.x, 1, e.z, 16); ev.onSay(`${e.kind === 'me' ? 'You' : e.nick} went out of the ring!`, '🌀'); }
          else if (!inGap) { const nx = e.x / r, nz = e.z / r, vn = e.kx * nx + e.kz * nz; if (vn > 0) { e.kx -= 1.6 * vn * nx; e.kz -= 1.6 * vn * nz; } e.x = nx * (BOWL - 0.6); e.z = nz * (BOWL - 0.6); }
        }
      } else { // robots: drive like a little tank
        const top = e.st.speed * (boost ? 1.6 : 1) * (e.kind === 'bot' ? 0.65 + 0.2 * (e.skill ?? 1) : 1);
        e.spd += (thr * top - e.spd) * Math.min(1, dt * 4 / e.st.weight);
        if (e.hop <= 0) e.h += turn * e.st.turn * dt;
        e.kx *= Math.exp(-3 * dt); e.kz *= Math.exp(-3 * dt);
        const grip = e.hop > 0 ? 0.15 : 1;
        e.x += (Math.sin(e.h) * e.spd * grip + e.kx) * dt; e.z += (Math.cos(e.h) * e.spd * grip + e.kz) * dt;
        if (e.hop > 0 || e.vy > 0) { e.vy -= G * dt; e.hop = Math.max(0, e.hop + e.vy * dt); if (e.hop === 0) { e.vy = 0; burst(e.x, 0.2, e.z, 3); } }
        const r = Math.hypot(e.x, e.z); if (r > R - BODY) { e.x *= (R - BODY) / r; e.z *= (R - BODY) / r; e.spd *= 0.5; }
      }
      // ---- getting hit by the others' weapons (each kid's browser does its own robot)
      if (live && mode.id !== 'spin') for (const o of ents) {
        if (!enemy(o, e) || o.out || !o.attack) continue;
        const dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz);
        if (d > o.st.reach + BODY || d < 0.01) continue;
        if (Math.abs(wrap(Math.atan2(dx, dz) - o.h)) > 1.15) continue;
        e.hp -= o.st.power * (o.kind === 'bot' ? 0.5 + 0.5 * (o.skill ?? 1) : 1) * dt; e.hitBy = { key: o.key, at: now };
        const push = (o.build.weapon === 'w-hammer' ? 2 : 5) * dt * 6 / e.st.weight; e.kx += (dx / d) * push; e.kz += (dz / d) * push;
        if ((o.build.weapon === 'w-flipper' || o.build.weapon === 'w-drum') && e.hop <= 0 && Math.random() < dt * 3) { e.vy = (o.build.weapon === 'w-flipper' ? 5 : 3.6) / Math.sqrt(e.st.weight); e.hop = 0.01; if (e.kind === 'me') ev.onSay('Flipped! Moon gravity is weak, so you float down slowly.', '🌙'); }
        if (Math.random() < dt * 14) burst(o.x + Math.sin(o.h) * 1.4, 0.7, o.z + Math.cos(o.h) * 1.4, 2);
      }
      // ---- knocked out?
      if (e.hp <= 0 && !e.out) {
        e.hp = 0; e.out = true; e.carry = false; e.respawnAt = now + 4000; burst(e.x, 1, e.z, 18);
        const by = e.hitBy && now - e.hitBy.at < 2500 ? ents.find((q) => q.key === e.hitBy!.key) : null;
        if (by && by.kind !== 'remote') by.kos++;
        ev.onSay(e.kind === 'me' ? (mode.respawn ? 'Your robot got knocked out! Rebooting in 4 seconds…' : 'Your robot is out!') : by?.kind === 'me' ? `You knocked out ${e.nick}!` : `${e.nick} is out!`, '💥');
      }
      // ---- objectives
      if (live && !e.out && mode.id === 'koth' && Math.hypot(e.x, e.z) < 4 && !ents.some((o) => o !== e && !o.out && Math.hypot(o.x, o.z) < 4)) { e.pts += dt; }
      if (live && !e.out && mode.id === 'ctf') {
        const mine = base(e.team), theirs = base(1 - e.team);
        const mateCarry = ents.some((o) => o !== e && o.team === e.team && o.carry);
        if (!e.carry && !mateCarry && Math.hypot(e.x - theirs.x, e.z - theirs.z) < 2) { e.carry = true; ev.onSay(e.kind === 'me' ? 'You grabbed the flag! Drive it home!' : `${e.nick} grabbed a flag!`, '🚩'); }
        if (e.carry && Math.hypot(e.x - mine.x, e.z - mine.z) < 2.5) { e.carry = false; e.pts += 1; e.caps++; ev.onSay(e.kind === 'me' ? 'Captured! +1 for your team!' : `${e.nick} captured a flag!`, '🏁'); }
      }
    }
    // ---- bumping into each other
    for (let i = 0; i < ents.length; i++) for (let j = i + 1; j < ents.length; j++) {
      const a = ents[i], b = ents[j]; if (a.out || b.out || a.hop > 1 || b.hop > 1) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = BODY * 2;
      if (d >= min || d < 0.001) continue;
      const nx = dx / d, nz = dz / d, over = min - d;
      const aLocal = a.kind !== 'remote', bLocal = b.kind !== 'remote';
      const wa = bLocal ? b.st.weight / (a.st.weight + b.st.weight) : 1, wb = aLocal ? a.st.weight / (a.st.weight + b.st.weight) : 1;
      if (aLocal) { a.x -= nx * over * wa; a.z -= nz * over * wa; }
      if (bLocal) { b.x += nx * over * wb; b.z += nz * over * wb; }
      if (mode.id === 'spin' && live) { // tops clash: bounce apart and both lose spin
        const rel = Math.hypot(a.kx - b.kx, a.kz - b.kz);
        if (aLocal) { a.kx -= nx * (2 + rel) * wa * 1.2; a.kz -= nz * (2 + rel) * wa * 1.2; a.hp -= (3 + rel * 1.2) * b.st.attack / a.st.topWeight * 0.5; a.hitBy = { key: b.key, at: now }; }
        if (bLocal) { b.kx += nx * (2 + rel) * wb * 1.2; b.kz += nz * (2 + rel) * wb * 1.2; b.hp -= (3 + rel * 1.2) * a.st.attack / b.st.topWeight * 0.5; b.hitBy = { key: a.key, at: now }; }
        burst((a.x + b.x) / 2, 0.8, (a.z + b.z) / 2, 4);
      }
    }
    // ---- draw everything
    for (const e of ents) {
      const g = refs.current[e.key]; if (!g) continue;
      const spinBowlY = mode.id === 'spin' ? Math.max(-0.6, (Math.hypot(e.x, e.z) / BOWL) ** 2 * 0.9 - 0.45) : 0;
      g.position.set(e.x, e.hop + spinBowlY, e.z);
      const body = g.children[0] as THREE.Group; // turn only the robot, so its name tag stays upright
      if (mode.id === 'spin') { body.rotation.set(Math.sin(now / 300) * (1 - e.hp / e.max) * 0.25, e.spinAng, 0); }
      else { body.rotation.set(e.hop > 0 ? Math.sin(now / 200) * 0.4 : 0, e.h, 0); }
      g.visible = !(e.out && !mode.respawn && mode.id === 'spin');
      lives[e.key].current.attack = e.attack; lives[e.key].current.out = e.out;
    }
    // flags follow whoever carries them
    for (const t of [0, 1]) { const fg = flags.current[t]; if (!fg) continue; const c = ents.find((o) => o.team !== t && o.carry && !o.out); const b = base(t); if (c) fg.position.set(c.x, c.hop + 1.4, c.z); else fg.position.set(b.x, 0, b.z); }
    // sparks
    const sm = sparks.current; if (sm) { const o = new THREE.Object3D(); sp.forEach((s, k) => { if (s.life > 0) { s.life -= dt; s.vy -= G * 2 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; } o.position.set(s.x, s.life > 0 ? s.y : -50, s.z); o.scale.setScalar(Math.max(0.01, s.life * 0.5)); o.updateMatrix(); sm.setMatrixAt(k, o.matrix); }); sm.instanceMatrix.needsUpdate = true; }
    // ---- camera: behind my robot (or watching the whole arena once I'm out)
    const watch = me.out && !mode.respawn;
    const want = watch ? new THREE.Vector3(Math.sin(now / 4000) * 20, 16, Math.cos(now / 4000) * 20) : new THREE.Vector3(me.x - Math.sin(me.h) * 8.5, 5.8 + me.hop, me.z - Math.cos(me.h) * 8.5);
    if (mode.id === 'spin' && !watch) want.set(me.x * 0.6, 15, me.z * 0.6 + 13);
    else if (!watch) { const r = Math.hypot(want.x, want.z), lim = R - 1.2; if (r > lim) { want.x *= lim / r; want.z *= lim / r; want.y += (r - lim) * 0.6; } } // stay inside the wall
    cam.current.lerp(want, Math.min(1, dt * 3)); camera.position.copy(cam.current);
    camera.lookAt(watch ? 0 : mode.id === 'spin' ? me.x * 0.8 : me.x + Math.sin(me.h) * 2, 0.5, watch ? 0 : mode.id === 'spin' ? me.z * 0.8 : me.z + Math.cos(me.h) * 2);
    // ---- tell the others where I am
    if (online && now - lastSend.current > 100) {
      lastSend.current = now;
      const fl = (me.attack ? F.attack : 0) | (me.carry ? F.carry : 0) | (me.out ? F.out : 0) | (ended.current && result.current?.won ? F.won : 0);
      sendMove(encode(mi, ended.current ? 2 : 1, me.x, me.z, wrap(me.h), me.hop, me.hp, fl, Math.floor(me.pts), me.team, botCode(me.build)));
    }
    // ---- scores and the end of the match
    const teamPts: [number, number] = [0, 0]; for (const e of ents) if (mode.teams) teamPts[e.team] += Math.floor(e.pts);
    if (now - lastHud.current > 180) {
      lastHud.current = now;
      ev.onHud({ ents: ents.map((e) => ({ key: e.key, nick: e.nick, team: e.team, hp: Math.max(0, e.hp), max: e.max, out: e.out, pts: Math.floor(e.pts), carry: e.carry, me: e.kind === 'me', color: mode.teams ? TEAM[e.team] : BOT_COLORS[e.build.color % 10] })), charge: me.charge, left: live || now < startAt ? left : 0, teamPts });
    }
    if (live && !ended.current) {
      let winner: Ent[] | null = null, title = '';
      const sideOf = (e: Ent) => (mode.teams ? `t${e.team}` : e.key);
      const t = told.current;
      if (t) winner = mode.teams ? ents.filter((e) => e.team === t.team) : [t]; // another screen already called it
      else if (!mode.respawn) {
        const sides = new Set(ents.filter((e) => !e.out && e.hp > 0).map(sideOf));
        if (sides.size <= 1) { const s = [...sides][0]; winner = ents.filter((e) => sideOf(e) === s); }
      } else if (mode.id === 'koth') { const top = ents.find((e) => e.pts >= mode.goal); if (top) winner = [top]; }
      else if (mode.id === 'ctf') { const t = teamPts.findIndex((p) => p >= mode.goal); if (t >= 0) winner = ents.filter((e) => e.team === t); }
      if (!winner && left <= 0) { // time's up: most points, or the most health left
        const score = (e: Ent) => (mode.respawn ? e.pts : Math.max(0, e.hp) / e.max);
        if (mode.teams) { const sum = [0, 1].map((t) => ents.filter((e) => e.team === t).reduce((a, e) => a + score(e), 0)); winner = ents.filter((e) => e.team === (sum[1] > sum[0] ? 1 : 0)); }
        else { const best = [...ents].sort((a, b) => score(b) - score(a))[0]; winner = [best]; }
        title = 'Time’s up! ';
      }
      if (winner) {
        ended.current = true;
        const won = winner.includes(me);
        title += winner.length ? (won ? (mode.teams ? 'Your team wins!' : 'You win!') : mode.teams ? `${winner[0].team ? 'Red' : 'Blue'} team wins!` : `${winner[0].nick} wins!`) : 'It’s a tie!';
        result.current = { won, title };
        setTimeout(() => { const r = result.current!; ev.onEnd({ won: r.won, title: r.title, kos: me.kos, caps: me.caps }); }, 1600);
      }
    }
  });
  return (
    <>
      {ents.map((e) => (
        <group key={e.key} ref={(g) => { refs.current[e.key] = g; }}>
          <group><BotModel build={e.build} live={lives[e.key]} spin={mode.id === 'spin'} /></group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[1.3, 1.5, 28]} /><meshBasicMaterial color={mode.teams ? TEAM[e.team] : e.kind === 'me' ? '#ffd23f' : '#ffffff'} transparent opacity={e.kind === 'me' ? 0.9 : 0.45} toneMapped={false} /></mesh>
          {e.kind !== 'me' && <Billboard position={[0, 2.6, 0]}><Label fontSize={0.42} outlineWidth={0}>{e.nick}</Label></Billboard>}
        </group>
      ))}
      {mode.id === 'koth' && <Hill />}
      {mode.id === 'ctf' && [0, 1].map((t) => (<group key={t}>
        <mesh position={[base(t).x, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.5, 32]} /><meshBasicMaterial color={TEAM[t]} transparent opacity={0.45} toneMapped={false} /></mesh>
        <group ref={(g) => { flags.current[t] = g; }}><mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.06, 0.06, 2.4, 8]} /><meshStandardMaterial color="#dddddd" metalness={0.6} /></mesh><mesh position={[0.45, 2.1, 0]}><boxGeometry args={[0.9, 0.55, 0.04]} /><meshBasicMaterial color={TEAM[t]} toneMapped={false} side={THREE.DoubleSide} /></mesh></group>
      </group>))}
      <instancedMesh ref={sparks} args={[undefined, undefined, sp.length]} frustumCulled={false}><sphereGeometry args={[0.12, 6, 4]} /><meshBasicMaterial color="#ffd36a" toneMapped={false} /></instancedMesh>
    </>
  );
};
const Hill: React.FC = () => {
  const m = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (m.current) (m.current.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.sin(clock.elapsedTime * 3) * 0.1; });
  return (<><mesh ref={m} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[4, 40]} /><meshBasicMaterial color="#ffd23f" transparent opacity={0.3} toneMapped={false} /></mesh>
    <mesh position={[0, 2, 0]}><cylinderGeometry args={[4, 4, 4, 40, 1, true]} /><meshBasicMaterial color="#ffd23f" transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} /></mesh>
    <Billboard position={[0, 4.6, 0]}><Label fontSize={0.8}>👑</Label></Billboard></>);
};

export default function ArenaScene(props: { mode: Mode; players: ArenaPlayer[]; input: React.MutableRefObject<ArenaInput>; ev: ArenaEvents; startAt: number; online: boolean; matchKey: number }) {
  return (
    <FastCanvas loading="Opening the arena…" dpr={[1, 1.5]} camera={{ position: [0, 14, 22], fov: 58, near: 0.1, far: 600 }} gl={{ antialias: true }}>
      <color attach="background" args={['#05060c']} />
      <Stars radius={200} depth={60} count={2500} factor={5} fade />
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#dfe6ff', '#3a3632', 0.7]} />
      <directionalLight position={[20, 30, 10]} intensity={1.8} />
      <Stadium mode={props.mode} />
      <Match key={props.matchKey} {...props} />
    </FastCanvas>
  );
}
