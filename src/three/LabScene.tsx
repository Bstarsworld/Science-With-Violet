// Violet's 3D Potion Lab: a big glass flask on a lab table, and every reaction as real 3D effects.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, RoundedBox, ContactShadows, Sparkles, AdaptiveDpr } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Scientist, VIOLET_LOOK } from './Scientist';
import { candy, glass, glow, Flask as SmallFlask, Atom } from './Toys';
import type { FxKind } from '../data/lab';
import { soundFx } from '../utils/audio';

export type Fx = { id: number; kind: FxKind; color: string } | null;
export type Pour = { id: number; color: string } | null;

const TABLE_Y = 0;               // table top
const FLASK_H = 2.6;             // flask height
const LIQ_MAX = 1.25;            // highest liquid level (below the neck)
const MOUTH_Y = TABLE_Y + FLASK_H;

// ---------- particle engine (one instanced mesh, many little spheres) ----------
type P = { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; size: number; grav: number; drag: number; rest: boolean; color: THREE.Color; grow: number; floor: number };
const MAX_P = 2400;
class Engine {
  list: P[] = [];
  spawn(o: Partial<P> & { p: THREE.Vector3; v: THREE.Vector3; color: THREE.Color }) {
    if (this.list.length >= MAX_P) this.list.shift();
    this.list.push({ life: 0, max: 2, size: 0.1, grav: -9.8, drag: 0.2, rest: false, grow: 0.15, floor: TABLE_Y + 0.02, ...o });
  }
  clear() { this.list = []; }
}

const Particles: React.FC<{ engine: Engine }> = ({ engine }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const s = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const im = mesh.current; if (!im) return;
    const L = engine.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const a = L[i];
      a.life += dt;
      if (a.life > a.max) { L.splice(i, 1); continue; }
      if (!a.rest) {
        a.v.y += a.grav * dt;
        a.v.multiplyScalar(1 - a.drag * dt);
        a.p.addScaledVector(a.v, dt);
        // land on the table and pile up (foam), or splash away
        const onTable = Math.abs(a.p.x) < 5 && Math.abs(a.p.z) < 1.8;
        if (onTable && a.p.y < a.floor + a.size && a.v.y < 0) { a.p.y = a.floor + a.size; a.v.set(a.v.x * 0.3, 0, a.v.z * 0.3); if (a.grav < -2) a.rest = true; }
      }
    }
    const n = Math.min(L.length, MAX_P);
    for (let i = 0; i < n; i++) {
      const a = L[i];
      const t = a.life / a.max;
      const sz = a.size * Math.min(1, a.life / a.grow) * (t > 0.85 ? (1 - t) / 0.15 : 1);
      s.setScalar(Math.max(0.0001, sz));
      m.compose(a.p, q, s);
      im.setMatrixAt(i, m);
      im.setColorAt(i, a.color);
    }
    im.count = n;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_P]} castShadow frustumCulled={false}>
      <sphereGeometry args={[1, 12, 9]} />
      <meshPhysicalMaterial roughness={0.35} clearcoat={0.6} sheen={0.5} />
    </instancedMesh>
  );
};

// ---------- the big Erlenmeyer flask ----------
const flaskProfile = () => [
  [0.001, 0], [1.25, 0.02], [1.32, 0.1], [1.3, 0.25], [0.55, 1.75], [0.42, 2.0], [0.42, 2.5], [0.5, 2.6],
].map(([x, y]) => new THREE.Vector2(x, y));
const liquidProfile = () => [
  [0.001, 0.04], [1.2, 0.06], [1.24, 0.12], [1.22, 0.25], [0.83, 1.25], [0.001, 1.25],
].map(([x, y]) => new THREE.Vector2(x, y));

const BigFlask: React.FC<{ level: number; color: string; glowOn: boolean; fx: Fx; shake: React.MutableRefObject<number> }> = ({ level, color, glowOn, fx, shake }) => {
  const g = useRef<THREE.Group>(null);
  const liq = useRef<THREE.Mesh>(null);
  const flaskGeo = useMemo(() => new THREE.LatheGeometry(flaskProfile(), 64), []);
  const liqGeo = useMemo(() => new THREE.LatheGeometry(liquidProfile(), 64), []);
  const glassMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#eefaff', roughness: 0.03, transmission: 1, thickness: 0.25, ior: 1.45, clearcoat: 1, transparent: true, side: THREE.DoubleSide, envMapIntensity: 1.4 }), []);
  const liqMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, transmission: 0.45, thickness: 1.5, clearcoat: 1, emissive: color, emissiveIntensity: 0.15, transparent: true, opacity: 0.95 }), []);
  const target = useMemo(() => new THREE.Color(color), [color]);
  const cur = useRef(0);
  useFrame(({ clock }, dt) => {
    cur.current += (level - cur.current) * Math.min(1, dt * 3);
    if (liq.current) {
      liq.current.scale.set(1, Math.max(0.001, cur.current), 1);
      liq.current.visible = cur.current > 0.01;
      liqMat.color.lerp(target, dt * 2.5);
      liqMat.emissive.copy(liqMat.color);
      liqMat.emissiveIntensity = THREE.MathUtils.lerp(liqMat.emissiveIntensity, glowOn ? 3.2 : 0.15, dt * 3);
    }
    if (g.current) {
      const k = shake.current;
      g.current.rotation.z = Math.sin(clock.elapsedTime * 40) * 0.05 * k;
      g.current.position.x = Math.sin(clock.elapsedTime * 33) * 0.04 * k;
      shake.current = Math.max(0, k - dt * 0.8);
    }
  });
  return (
    <group ref={g}>
      <mesh ref={liq} geometry={liqGeo} material={liqMat} />
      <mesh geometry={flaskGeo} material={glassMat} castShadow />
      {/* measuring lines */}
      {[0.4, 0.75, 1.1].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.31 - y * 0.62, 0.008, 4, 48, 0.6]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.6} /></mesh>)}
    </group>
  );
};

// ---------- the room ----------
function wallTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#6d3fe0'); gr.addColorStop(1, '#a66bff');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let y = 0; y < 512; y += 48) for (let x = (y / 48) % 2 ? 24 : 0; x < 1024; x += 48) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const JAR_COLORS = ['#ff5fa2', '#46c2ff', '#3ee0b5', '#ffd23f', '#b07cff', '#ff9a6b', '#7dffd9'];
const Room: React.FC<{ uv: boolean }> = ({ uv }) => {
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ map: wallTexture(), roughness: 0.9 }), []);
  const wood = useMemo(() => candy('#ffd9a8', { roughness: 0.5, clearcoat: 0.5 }), []);
  const top = useMemo(() => candy('#fff8ef', { roughness: 0.35 }), []);
  const shelf = useMemo(() => candy('#ffffff', { roughness: 0.4 }), []);
  const porthole = useMemo(() => candy('#ffd23f', { metalness: 0.3 }), []);
  const space = useMemo(() => glow('#1a0b4a', 1), []);
  const jars = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ x: -6.2 + (i % 11) * 1.2 + (i > 10 ? 0.6 : 0), y: i > 10 ? 5.05 : 3.75, h: 0.4 + ((i * 37) % 5) * 0.1, c: JAR_COLORS[i % JAR_COLORS.length], round: i % 3 === 0 })), []);
  return (
    <group>
      <mesh material={wall} position={[0, 4, -3.2]} receiveShadow><planeGeometry args={[30, 14]} /></mesh>
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 20]} /><meshStandardMaterial color="#3b1a8a" roughness={0.8} /></mesh>
      {/* shelves with jars */}
      {[3.5, 4.8].map((y) => <RoundedBox key={y} args={[14.5, 0.14, 0.7]} radius={0.06} position={[0, y, -2.85]} material={shelf} castShadow />)}
      {jars.map((j, i) => (
        <group key={i} position={[j.x, j.y + j.h / 2, -2.75]}>
          <mesh castShadow>{j.round ? <sphereGeometry args={[j.h * 0.55, 20, 16]} /> : <cylinderGeometry args={[0.2, 0.22, j.h, 20]} />}<meshPhysicalMaterial color={j.c} roughness={0.15} clearcoat={1} emissive={j.c} emissiveIntensity={uv ? 1.6 : 0.25} transparent opacity={0.9} /></mesh>
          <mesh position={[0, j.round ? j.h * 0.55 : j.h / 2 + 0.05, 0]}><cylinderGeometry args={[0.12, 0.12, 0.1, 12]} /><meshStandardMaterial color="#c8875a" /></mesh>
        </group>
      ))}
      {/* porthole window to space */}
      <group position={[0, 7.0, -3.1]}>
        <mesh material={porthole}><torusGeometry args={[1.0, 0.16, 16, 48]} /></mesh>
        <mesh material={space}><circleGeometry args={[1.0, 48]} /></mesh>
        <group position={[0.3, 0.2, 0.1]} scale={0.35}><mesh><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#ff9bd2" emissive="#ff5fa2" emissiveIntensity={0.6} /></mesh></group>
      </group>
      {/* the table */}
      <RoundedBox args={[11, 0.35, 3.8]} radius={0.15} position={[0, TABLE_Y - 0.175, 0]} material={top} receiveShadow castShadow />
      <RoundedBox args={[10.4, 2.4, 3.2]} radius={0.2} position={[0, TABLE_Y - 1.55, 0]} material={wood} receiveShadow />
      {/* a few props */}
      <group position={[4.1, 0.55, -0.6]} scale={1.1}><SmallFlask liquid="#3ee0b5" /></group>
      <group position={[3.2, 0.42, 0.6]} scale={0.8}><SmallFlask liquid="#ffd23f" /></group>
      <group position={[-4.3, 2.6, -1.2]} scale={0.9}><Atom /></group>
      {/* the stand under the flask */}
      <mesh position={[0, TABLE_Y + 0.03, 0]}><cylinderGeometry args={[1.55, 1.6, 0.06, 48]} /><meshPhysicalMaterial color="#ffffff" roughness={0.2} clearcoat={1} /></mesh>
      <mesh position={[0, TABLE_Y + 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.55, 0.03, 8, 64]} /><meshStandardMaterial color="#ff5fa2" emissive="#ff5fa2" emissiveIntensity={2} toneMapped={false} /></mesh>
    </group>
  );
};

// ---------- reaction effects ----------
const BubblesInside: React.FC<{ engine: Engine; on: boolean; color: string; level: number }> = ({ engine, on, color, level }) => {
  const acc = useRef(0); const c = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    if (!on || level < 0.05) return;
    acc.current += dt * 40;
    while (acc.current > 1) {
      acc.current--;
      const r = Math.random() * 0.9, a = Math.random() * 6.28;
      c.set(color).lerp(new THREE.Color('#ffffff'), 0.6);
      engine.spawn({ p: new THREE.Vector3(Math.cos(a) * r, TABLE_Y + 0.15, Math.sin(a) * r), v: new THREE.Vector3(0, 0.9 + Math.random(), 0), grav: 0.5, drag: 0.5, size: 0.04 + Math.random() * 0.05, max: Math.max(0.2, (level * LIQ_MAX) / 1.2), color: c.clone(), grow: 0.05 });
    }
  });
  return null;
};

const Blobs: React.FC<{ on: boolean; kind: 'lava' | 'rain'; color: string }> = ({ on, kind, color }) => {
  const g = useRef<THREE.Group>(null);
  const mats = useMemo(() => [color, '#ffd23f', '#46c2ff', '#3ee0b5', '#b07cff', '#ff9a6b'].map((c) => glow(c, 0.8)), [color]);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.children.forEach((b, i) => {
      const t = clock.elapsedTime * (kind === 'lava' ? 0.35 : 0.5) + i * 0.37;
      if (kind === 'lava') { const y = (Math.sin(t * 1.3) * 0.5 + 0.5); b.position.set(Math.sin(i * 2.3) * (0.7 - y * 0.35), 0.2 + y * 0.95, Math.cos(i * 1.7) * (0.6 - y * 0.3)); b.scale.set(1, 1 + Math.sin(t * 4) * 0.15, 1); }
      else { const y = 1 - ((t % 1 + 1) % 1); b.position.set(Math.sin(i * 2.3) * (0.75 - y * 0.35), 0.15 + y * 1.0, Math.cos(i * 1.7) * (0.6 - y * 0.3)); b.scale.setScalar(y > 0.25 ? 0.6 : 1 + (0.25 - y) * 5); }
    });
  });
  if (!on) return null;
  return <group ref={g}>{Array.from({ length: 9 }).map((_, i) => <mesh key={i} material={mats[i % mats.length]}><sphereGeometry args={[kind === 'lava' ? 0.17 : 0.07, 16, 12]} /></mesh>)}</group>;
};

const SlimeBlob: React.FC<{ on: boolean }> = ({ on }) => {
  const r = useRef<THREE.Mesh>(null); const squish = useRef(0);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#4cff7a', roughness: 0.1, transmission: 0.4, thickness: 1, clearcoat: 1, emissive: '#18c94a', emissiveIntensity: 0.3 }), []);
  const appear = useRef(0);
  useFrame(({ clock }, dt) => {
    if (!r.current) return;
    appear.current = on ? Math.min(1, appear.current + dt * 1.5) : 0;
    squish.current = Math.max(0, squish.current - dt * 2);
    const t = clock.elapsedTime; const w = Math.sin(t * 5) * 0.06 + squish.current * 0.5;
    r.current.scale.set((1 + w) * appear.current, (0.55 - w * 0.6) * appear.current, (1 + w) * appear.current);
  });
  return (
    <mesh ref={r} material={mat} position={[-2.4, TABLE_Y + 0.3, 0.6]} castShadow
      onClick={(e) => { e.stopPropagation(); squish.current = 1; soundFx.playBubble?.(); }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
      <sphereGeometry args={[0.6, 40, 30]} />
    </mesh>
  );
};

type Bub = { id: number; p: THREE.Vector3; v: THREE.Vector3; r: number; t: number };
const FloatingBubbles: React.FC<{ on: number }> = ({ on }) => {
  const [list, setList] = useState<Bub[]>([]);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transmission: 1, thickness: 0.05, iridescence: 1, iridescenceIOR: 1.3, iridescenceThicknessMinimum: 100, iridescenceThicknessMaximum: 800, transparent: true, opacity: 0.55, clearcoat: 1 }), []);
  useEffect(() => {
    if (!on) return;
    let n = 0; const id = setInterval(() => {
      if (n++ > 14) return clearInterval(id);
      setList((l) => [...l.slice(-20), { id: Math.random(), p: new THREE.Vector3((Math.random() - 0.5) * 0.4, MOUTH_Y + 0.1, 0), v: new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.6 + Math.random() * 0.6, (Math.random() - 0.5) * 0.6), r: 0.18 + Math.random() * 0.3, t: 0 }]);
    }, 260);
    return () => clearInterval(id);
  }, [on]);
  const refs = useRef<Record<number, THREE.Mesh | null>>({});
  useFrame((_, dt) => {
    list.forEach((b) => { b.t += dt; b.p.addScaledVector(b.v, dt); b.v.x += Math.sin(b.t * 2 + b.r * 10) * dt * 0.3; const m = refs.current[b.id]; if (m) { m.position.copy(b.p); m.scale.setScalar(Math.min(1, b.t * 3)); } });
  });
  return (
    <group>
      {list.filter((b) => b.t < 14).map((b) => (
        <mesh key={b.id} ref={(el) => { refs.current[b.id] = el; }} material={mat} position={b.p}
          onClick={(e) => { e.stopPropagation(); soundFx.playPop?.(1.4 + Math.random()); setList((l) => l.filter((x) => x.id !== b.id)); }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
          <sphereGeometry args={[b.r, 32, 24]} />
        </mesh>
      ))}
    </group>
  );
};

const Cork: React.FC<{ fire: number; engine: Engine }> = ({ fire, engine }) => {
  const r = useRef<THREE.Mesh>(null); const st = useRef({ t: -1, y: MOUTH_Y });
  const mat = useMemo(() => candy('#c8875a', { roughness: 0.6, clearcoat: 0.2 }), []);
  useEffect(() => { if (fire) st.current = { t: 0, y: MOUTH_Y }; }, [fire]);
  useFrame((_, dt) => {
    const s = st.current; if (!r.current) return;
    if (s.t < 0) { r.current.visible = false; return; }
    r.current.visible = true; s.t += dt;
    if (s.t < 1.6) { r.current.position.set(Math.sin(s.t * 60) * 0.02 * s.t, MOUTH_Y + 0.05, 0); }
    else {
      if (s.t - dt < 1.6) soundFx.playPop?.(0.5);
      s.y += dt * 14; r.current.position.set(0, s.y, 0); r.current.rotation.x += dt * 9;
      engine.spawn({ p: new THREE.Vector3((Math.random() - 0.5) * 0.2, s.y - 0.3, 0), v: new THREE.Vector3((Math.random() - 0.5), -1, (Math.random() - 0.5)), grav: 0.6, drag: 1.5, size: 0.16, max: 1.2, color: new THREE.Color('#f3efff'), grow: 0.2 });
      if (s.y > 16) s.t = -1;
    }
  });
  return <mesh ref={r} material={mat} visible={false}><cylinderGeometry args={[0.47, 0.38, 0.4, 24]} /></mesh>;
};

const FxRunner: React.FC<{ fx: Fx; engine: Engine; shake: React.MutableRefObject<number>; flash: React.MutableRefObject<number>; camShake: React.MutableRefObject<number> }> = ({ fx, engine, shake, flash, camShake }) => {
  const st = useRef<{ kind: FxKind | null; t: number; color: THREE.Color }>({ kind: null, t: 0, color: new THREE.Color() });
  useEffect(() => { if (fx) { st.current = { kind: fx.kind, t: 0, color: new THREE.Color(fx.color) }; if (fx.kind === 'boom') { flash.current = 1; camShake.current = 1; } } }, [fx?.id]);
  useFrame((_, dt) => {
    const s = st.current; if (!s.kind) return; s.t += dt;
    const k = s.kind, t = s.t, col = s.color;
    const rnd = (a: number) => (Math.random() - 0.5) * a;
    const mouth = () => new THREE.Vector3(rnd(0.5), MOUTH_Y, rnd(0.5));
    if (k === 'fizz' && t < 3) { shake.current = Math.max(shake.current, 0.3); for (let i = 0; i < 3; i++) engine.spawn({ p: mouth(), v: new THREE.Vector3(rnd(1.5), 2 + Math.random() * 2, rnd(1.5)), grav: -4, drag: 0.6, size: 0.06 + Math.random() * 0.06, max: 1.6, color: new THREE.Color('#ffffff').lerp(col, 0.3) }); }
    if (k === 'foam' && t < 4) { shake.current = Math.max(shake.current, 0.5); for (let i = 0; i < 8; i++) engine.spawn({ p: mouth(), v: new THREE.Vector3(rnd(2.2), 1.5 + Math.random() * 2.5, rnd(2.2)), grav: -5, drag: 0.4, size: 0.08 + Math.random() * 0.1, max: 9, color: col.clone().lerp(new THREE.Color('#ffffff'), Math.random() * 0.5) }); }
    if (k === 'tower' && t < 5) { shake.current = Math.max(shake.current, 0.7); camShake.current = Math.max(camShake.current, 0.15); for (let i = 0; i < 14; i++) { const up = t < 3.2; engine.spawn({ p: new THREE.Vector3(rnd(0.6), MOUTH_Y, rnd(0.6)), v: new THREE.Vector3(rnd(up ? 0.8 : 3), up ? 5 + Math.random() * 3 : 2, rnd(up ? 0.8 : 3)), grav: -3.5, drag: 0.9, size: 0.09 + Math.random() * 0.12, max: 10, color: (i % 3 ? col.clone() : new THREE.Color('#ffe1f0')).lerp(new THREE.Color('#ffffff'), Math.random() * 0.3) }); } }
    if (k === 'geyser' && t < 3.5) { shake.current = Math.max(shake.current, 0.6); for (let i = 0; i < 10; i++) engine.spawn({ p: new THREE.Vector3(rnd(0.3), MOUTH_Y, rnd(0.3)), v: new THREE.Vector3(rnd(1.6), 9 + Math.random() * 4 * Math.min(1, t * 2), rnd(1.6)), grav: -9.8, drag: 0.1, size: 0.07 + Math.random() * 0.07, max: 2.6, color: (i % 2 ? col.clone() : new THREE.Color('#f5e1c8')) }); }
    if ((k === 'pink' || k === 'green' || k === 'glow') && t < 1.5) { for (let i = 0; i < 2; i++) engine.spawn({ p: new THREE.Vector3(rnd(2.5), MOUTH_Y - 1 + Math.random() * 2, rnd(1.5)), v: new THREE.Vector3(rnd(0.5), 0.8, rnd(0.5)), grav: 0.2, drag: 0.5, size: 0.05, max: 1.5, color: col.clone().multiplyScalar(2) }); }
    if (k === 'slime' && t < 1.2) { shake.current = Math.max(shake.current, 0.4); }
    if (k === 'rocket' && t < 1.6) { shake.current = Math.max(shake.current, 0.25 + t * 0.4); }
    if (k === 'fizzle' && t < 0.6) { for (let i = 0; i < 2; i++) engine.spawn({ p: mouth(), v: new THREE.Vector3(rnd(0.4), 1 + Math.random(), rnd(0.4)), grav: 0.5, drag: 1, size: 0.15, max: 1.2, color: new THREE.Color('#bdb6d6') }); }
    if (k === 'boom') {
      if (t < 0.06) {
        for (let i = 0; i < 160; i++) { const d = new THREE.Vector3().randomDirection(); d.y = Math.abs(d.y) * 1.3; engine.spawn({ p: new THREE.Vector3(0, MOUTH_Y - 0.4, 0), v: d.multiplyScalar(4 + Math.random() * 8), grav: -6, drag: 0.8, size: 0.08 + Math.random() * 0.18, max: 2.5, color: new THREE.Color(['#ffb23f', '#ff5f2e', '#ffd23f', '#ff3d8b'][i % 4]) }); }
        for (let i = 0; i < 40; i++) engine.spawn({ p: new THREE.Vector3(rnd(1.5), MOUTH_Y + Math.random(), rnd(1)), v: new THREE.Vector3(rnd(2), 1 + Math.random() * 1.5, rnd(2)), grav: 0.4, drag: 1.2, size: 0.35 + Math.random() * 0.45, max: 3.5, color: new THREE.Color('#4a4458'), grow: 0.4 });
      }
      shake.current = Math.max(shake.current, 1 - t);
    }
    if (t > 12) s.kind = null;
  });
  return null;
};

const Rig: React.FC<{ camShake: React.MutableRefObject<number>; compact: boolean }> = ({ camShake, compact }) => {
  const { camera } = useThree();
  const look = useMemo(() => new THREE.Vector3(0, 1.7, 0), []);
  useFrame(({ pointer, clock }, dt) => {
    const k = camShake.current; camShake.current = Math.max(0, k - dt * 1.2);
    const base = compact ? new THREE.Vector3(0, 3.6, 13.5) : new THREE.Vector3(0, 3.4, 9.6);
    base.x += pointer.x * 0.9 + Math.sin(clock.elapsedTime * 50) * 0.25 * k;
    base.y += pointer.y * 0.4 + Math.cos(clock.elapsedTime * 43) * 0.2 * k;
    camera.position.lerp(base, 0.08);
    camera.lookAt(look);
  });
  return null;
};

const Flash: React.FC<{ flash: React.MutableRefObject<number> }> = ({ flash }) => {
  const l = useRef<THREE.PointLight>(null);
  useFrame((_, dt) => { flash.current = Math.max(0, flash.current - dt * 2.5); if (l.current) l.current.intensity = flash.current * 400; });
  return <pointLight ref={l} position={[0, MOUTH_Y + 0.5, 1]} color="#ffb23f" distance={20} intensity={0} />;
};

export default function LabScene({ level, color, fx, pour, uv, violetHappy, slime, bubbles }: { level: number; color: string; fx: Fx; pour: Pour; uv: boolean; violetHappy: React.MutableRefObject<number>; slime: boolean; bubbles: number }) {
  const engine = useMemo(() => new Engine(), []);
  const shake = useRef(0), flash = useRef(0), camShake = useRef(0);
  const compact = typeof window !== 'undefined' && window.innerWidth < 760;
  // pour stream
  useEffect(() => {
    if (!pour) return;
    const c = new THREE.Color(pour.color);
    let n = 0; const id = setInterval(() => {
      for (let i = 0; i < 4; i++) engine.spawn({ p: new THREE.Vector3((Math.random() - 0.5) * 0.12, MOUTH_Y + 1.3, (Math.random() - 0.5) * 0.12), v: new THREE.Vector3(0, -3, 0), grav: -9.8, drag: 0, size: 0.06, max: 0.38, color: c, grow: 0.01 });
      if (++n > 14) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [pour?.id]);
  const kind = fx?.kind;
  const glowOn = uv && (kind === 'glow');
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: [0, 3.4, 9.6], fov: compact ? 50 : 42 }} gl={{ antialias: true }}>
      <AdaptiveDpr pixelated />
      <color attach="background" args={[uv ? '#12052e' : '#2a1166']} />
      <fog attach="fog" args={[uv ? '#12052e' : '#2a1166', 14, 30]} />
      <Rig camShake={camShake} compact={compact} />
      <ambientLight intensity={uv ? 0.08 : 0.35} />
      <hemisphereLight args={[uv ? '#5a2bff' : '#fff1ff', '#3b1a8a', uv ? 0.25 : 0.7]} />
      <directionalLight position={[4, 9, 6]} intensity={uv ? 0.3 : 2.2} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <pointLight position={[-5, 4, 3]} intensity={uv ? 120 : 40} color={uv ? '#7a2bff' : '#ff5fa2'} distance={16} />
      <pointLight position={[5, 4, 3]} intensity={40} color={uv ? '#7a2bff' : '#46c2ff'} distance={16} />
      <Flash flash={flash} />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2} position={[0, 5, 5]} scale={[10, 4, 1]} />
        <Lightformer intensity={1.2} color="#ffc2e6" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} />
        <Lightformer intensity={1.2} color="#a8e6ff" position={[6, 2, 0]} rotation-y={-Math.PI / 2} scale={[6, 4, 1]} />
      </Environment>
      <Room uv={uv} />
      <BigFlask level={level} color={color} glowOn={glowOn} fx={fx} shake={shake} />
      <BubblesInside engine={engine} on={kind === 'fizz' || kind === 'foam' || kind === 'tower' || kind === 'geyser' || kind === 'lava' || kind === 'rocket'} color={color} level={level} />
      <Blobs on={kind === 'lava' || kind === 'rain'} kind={kind === 'rain' ? 'rain' : 'lava'} color={color} />
      <SlimeBlob on={slime} />
      <FloatingBubbles on={bubbles} />
      <Cork fire={kind === 'rocket' ? fx!.id : 0} engine={engine} />
      <Particles engine={engine} />
      <FxRunner fx={fx} engine={engine} shake={shake} flash={flash} camShake={camShake} />
      <group position={compact ? [-1.9, TABLE_Y, 1.4] : [-3.6, TABLE_Y, 0.9]} rotation={[0, 0.45, 0]} scale={compact ? 0.8 : 0.95}>
        <Scientist look={VIOLET_LOOK} wave happy={violetHappy} />
      </group>
      {uv && <Sparkles count={60} scale={[12, 6, 4]} position={[0, 3, 0]} size={4} color="#b48cff" speed={0.4} />}
      <ContactShadows position={[0, TABLE_Y + 0.005, 0]} opacity={0.3} scale={12} blur={2.5} far={3} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={uv ? 1.4 : 0.6} luminanceThreshold={0.8} luminanceSmoothing={0.25} mipmapBlur />
        <Vignette offset={0.3} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  );
}
