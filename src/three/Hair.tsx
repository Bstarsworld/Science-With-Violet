// Every hairstyle a scientist can pick, built from soft shapes around a head of radius 0.58 (head-local space).
// Styles for every kid: fades, waves, afros, twists, cornrows, braids, locs, straight hair, ponytails and more.
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { HairStyle } from '../store/progress';

const TAU = Math.PI * 2;
function seeded(n: number) { let x = n; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }

// ---- textures for wave ridges and coily hair (made once, shared) ----
let waveTex: THREE.CanvasTexture | null = null, coilTex: THREE.CanvasTexture | null = null;
function waves() {
  if (waveTex || typeof document === 'undefined') return waveTex;
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d')!;
  for (let y = 0; y < 256; y++) { const v = 0.5 + 0.5 * Math.sin((y / 256) * TAU * 13); const k = Math.round(70 + v * 185); g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(0, y, 8, 1); }
  waveTex = new THREE.CanvasTexture(c); waveTex.wrapS = waveTex.wrapT = THREE.RepeatWrapping; return waveTex;
}
function coils() {
  if (coilTex || typeof document === 'undefined') return coilTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; const r = seeded(5);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) { const k = r() > 0.5 ? 255 : 0; g.fillStyle = `rgba(${k},${k},${k},0.35)`; g.beginPath(); g.arc(r() * 128, r() * 128, 1 + r() * 2.2, 0, TAU); g.fill(); }
  coilTex = new THREE.CanvasTexture(c); coilTex.wrapS = coilTex.wrapT = THREE.RepeatWrapping; coilTex.repeat.set(6, 3); return coilTex;
}

// ---- building blocks ----
// A shell of hair hugging the head. theta = how far down it reaches, tilt = how much further it reaches at the back.
const Cap: React.FC<{ mat: THREE.Material; r?: number; theta?: number; from?: number; tilt?: number; y?: number; z?: number; s?: [number, number, number] }> =
  ({ mat, r = 0.612, theta = 1.45, from = 0, tilt = 0.45, y = 0, z = 0, s = [1, 1, 1] }) => (
    <mesh material={mat} position={[0, y, z]} rotation={[-tilt, 0, 0]} scale={s} castShadow>
      <sphereGeometry args={[r, 44, 22, 0, TAU, from, theta - from]} />
    </mesh>
  );

type Inst = { p: THREE.Vector3; q?: THREE.Quaternion; s: THREE.Vector3; k?: number };
const Many: React.FC<{ items: Inst[]; color: string; tips?: string; rough?: number; children: React.ReactElement }> = ({ items, color, tips, rough = 0.75, children }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: rough, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(tips || color) }), [color, tips, rough]);
  useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const m4 = new THREE.Matrix4(), c = new THREE.Color(), a = new THREE.Color(color), b = new THREE.Color(tips || color), q0 = new THREE.Quaternion();
    items.forEach((it, i) => { m4.compose(it.p, it.q || q0, it.s); im.setMatrixAt(i, m4); c.copy(a).lerp(b, it.k || 0); im.setColorAt(i, c); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, [items, color, tips]);
  return <instancedMesh key={items.length} ref={ref} args={[undefined, undefined, items.length]} material={mat} castShadow>{children}</instancedMesh>;
};

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0);
const along = (d: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
// a point on the head-hugging shell: a = angle from the (tilted) crown, b = angle around (0 = back, ±PI = front)
const onShell = (a: number, b: number, r: number, tilt = 0.45) => v3(Math.sin(a) * Math.sin(b) * r, Math.cos(a) * r, -Math.sin(a) * Math.cos(b) * r).applyAxisAngle(v3(1, 0, 0), -tilt);
// is this spot on the shell where the face is? (keep it clear)
const onFace = (p: THREE.Vector3) => p.z > 0.18 && p.y < 0.34 && Math.abs(p.x) < 0.5;

// ---- the styles ----
const Afro: React.FC<P> = ({ mat, color, tips }) => {
  const bumps = useMemo(() => {
    const r = seeded(21); const out: Inst[] = [];
    for (let i = 0; i < 600 && out.length < 170; i++) {
      const u = r() * 2 - 1, t = r() * TAU, s = Math.sqrt(1 - u * u);
      const p = v3(s * Math.cos(t) * 0.68 * 1.14, 0.5 + u * 0.68 * 0.9, -0.36 + s * Math.sin(t) * 0.68 * 1.02);
      if (p.y < -0.2 || (p.z > 0.05 && p.y < 0.56) || (p.z > 0.25 && p.y < 0.75)) continue;
      out.push({ p, s: v3(1, 1, 1).multiplyScalar(0.1 + r() * 0.06), k: r() * r() * 0.6 });
    }
    return out;
  }, []);
  return (<group>
    <Cap mat={mat} theta={1.45} />
    <mesh material={mat} position={[0, 0.5, -0.36]} scale={[1.14, 0.9, 1.02]} castShadow><sphereGeometry args={[0.68, 40, 30]} /></mesh>
    <Many items={bumps} color={color} tips={tips}><icosahedronGeometry args={[1, 1]} /></Many>
  </group>);
};

const Twists: React.FC<P> = ({ mat, color, tips }) => {
  const items = useMemo(() => {
    const r = seeded(7); const out: Inst[] = [];
    for (let i = 0; i < 500 && out.length < 150; i++) {
      const a = Math.acos(1 - r() * 1.15), b = (r() * 2 - 1) * Math.PI;
      const n = onShell(a, b, 1); if (onFace(n.clone().multiplyScalar(0.62))) continue;
      const len = 0.12 + r() * 0.06;
      const d = n.clone().lerp(UP, 0.45).normalize();
      out.push({ p: n.clone().multiplyScalar(0.63).addScaledVector(d, len * 0.4), q: along(d), s: v3(1, 1, 1).multiplyScalar(len), k: r() * r() * 0.5 });
    }
    return out;
  }, []);
  return (<group><Cap mat={mat} r={0.632} theta={1.42} /><Many items={items} color={color} tips={tips}><capsuleGeometry args={[0.32, 0.7, 4, 8]} /></Many></group>);
};

const ROWS = [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36];
const Cornrows: React.FC<P> = ({ mat, dark }) => (
  <group>
    <Cap mat={dark} r={0.6} />
    {ROWS.map((x) => {
      const R = Math.sqrt(0.615 * 0.615 - x * x);
      return (<group key={x} position={[x, 0, -0.02]} rotation={[0, Math.PI / 2, 0]}><group rotation={[0, 0, -0.43]}>
        <mesh material={mat} castShadow><torusGeometry args={[R, 0.046, 8, 40, 3.0 - Math.abs(x) * 0.6]} /></mesh>
      </group></group>);
    })}
  </group>
);

const Braids: React.FC<P> = (pp) => {
  const { color, tips } = pp;
  const [links, beads] = useMemo(() => {
    const out: Inst[] = [], bd: Inst[] = [];
    const N = 16;
    for (let j = 0; j < N; j++) {
      const a = -1.75 + (3.5 * j) / (N - 1);
      const out0 = v3(Math.sin(a), 0, -Math.cos(a));
      const start = out0.clone().multiplyScalar(0.58).add(v3(0, -0.02 + Math.cos(a) * 0.08, -0.03));
      for (let i = 0; i < 10; i++) {
        const p = start.clone().addScaledVector(out0, 0.035 * Math.min(i, 3)).add(v3(0, -0.085 * i, 0));
        out.push({ p, s: v3(1, 1.25, 1).multiplyScalar(0.056 - i * 0.0015), k: i > 7 ? 0.25 : 0 });
        if (i === 9) bd.push({ p: p.clone().add(v3(0, -0.07, 0)), s: v3(1, 1, 1).multiplyScalar(0.05) });
      }
    }
    return [out, bd];
  }, []);
  return (<group>
    <Cornrows {...pp} />
    <Many items={links} color={color} tips={tips}><sphereGeometry args={[1, 10, 8]} /></Many>
    <Many items={beads} color="#ffd23f" rough={0.2}><sphereGeometry args={[1, 12, 10]} /></Many>
  </group>);
};

const Locs: React.FC<P> = ({ mat, color, tips }) => {
  const items = useMemo(() => {
    const r = seeded(13); const out: Inst[] = [];
    const ring = (y: number, rad: number, span: number, n: number, len: [number, number]) => {
      for (let j = 0; j < n; j++) {
        const a = -span + (2 * span * j) / (n - 1) + (r() - 0.5) * 0.12;
        const o = v3(Math.sin(a), 0, -Math.cos(a));
        const l = len[0] + r() * (len[1] - len[0]);
        const d = v3(o.x * 0.2, -1, o.z * 0.2).normalize();
        const p = o.clone().multiplyScalar(rad).add(v3(0, y, 0)).addScaledVector(d, l / 2);
        out.push({ p, q: along(d), s: v3(1, l / 0.6, 1), k: r() < 0.5 ? 0.15 : 0.6 + r() * 0.4 });
      }
    };
    ring(0.32, 0.56, 2.05, 15, [0.55, 0.75]);
    ring(0.08, 0.6, 1.85, 15, [0.6, 0.8]);
    return out;
  }, []);
  return (<group><Cap mat={mat} r={0.625} /><Many items={items} color={color} tips={tips}><capsuleGeometry args={[0.068, 0.5, 4, 10]} /></Many></group>);
};

const Fade: React.FC<P & { top?: boolean }> = ({ mat, faded, top = true }) => (
  <group>
    {top && <Cap mat={mat} theta={1.02} r={0.616} />}
    <Cap mat={faded} from={top ? 1.0 : 0} theta={1.45} r={0.6} />
  </group>
);

const Frohawk: React.FC<P> = (pp) => {
  const items = useMemo(() => {
    const r = seeded(3); const out: Inst[] = [];
    for (let i = 0; i < 34; i++) {
      const a = -0.95 + (2.7 * i) / 33; // front of the head to the back
      const p = v3(0, Math.cos(a) * 0.66, Math.sin(-a) * 0.66).applyAxisAngle(v3(1, 0, 0), -0.2);
      out.push({ p: p.add(v3((r() - 0.5) * 0.14, 0.04, 0)), s: v3(0.85, 1, 1).multiplyScalar(0.15 + r() * 0.05 + (1 - Math.abs(a - 0.4) / 1.4) * 0.07), k: r() * 0.5 });
    }
    return out;
  }, []);
  return (<group><Fade {...pp} top={false} /><Many items={items} color={pp.color} tips={pp.tips}><icosahedronGeometry args={[1, 1]} /></Many></group>);
};

const CurlyTop: React.FC<P> = (pp) => {
  const items = useMemo(() => {
    const r = seeded(17); const out: Inst[] = [];
    for (let i = 0; i < 500 && out.length < 90; i++) {
      const a = Math.acos(1 - r() * 0.42), b = (r() * 2 - 1) * Math.PI;
      const n = onShell(a, b, 1, 0.2);
      out.push({ p: n.multiplyScalar(0.62 + r() * 0.1).add(v3(0, 0.03, 0)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), s: v3(1, 1, 1).multiplyScalar(0.085 + r() * 0.045), k: r() * r() });
    }
    return out;
  }, []);
  return (<group><Fade {...pp} top={false} /><Many items={items} color={pp.color} tips={pp.tips}><torusGeometry args={[0.75, 0.42, 8, 14]} /></Many></group>);
};

const Long: React.FC<P> = ({ mat, side }) => (
  <group>
    <Cap mat={mat} r={0.615} tilt={0.4} />
    <mesh material={side} position={[0, -0.28, -0.04]} castShadow><cylinderGeometry args={[0.61, 0.7, 0.86, 40, 1, true, Math.PI - 1.95, 3.9]} /></mesh>
  </group>
);

export type P = { mat: THREE.Material; dark: THREE.Material; faded: THREE.Material; side: THREE.Material; wave: THREE.Material; coil: THREE.Material; color: string; tips?: string };

export const HairModel: React.FC<{ style: HairStyle; color: string; tips?: string; skin: string; base: THREE.Material }> = ({ style, color, tips, skin, base }) => {
  const pp = useMemo<P>(() => {
    const mk = (c: THREE.ColorRepresentation, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.75, sheen: 0.55, sheenRoughness: 0.45, sheenColor: new THREE.Color(tips || color).lerp(new THREE.Color('#ffffff'), 0.25), ...extra });
    return {
      mat: base, color, tips,
      dark: mk(new THREE.Color(color).multiplyScalar(0.7)),
      faded: mk(new THREE.Color(color).lerp(new THREE.Color(skin), 0.45), { sheen: 0.2 }),
      side: mk(color, { side: THREE.DoubleSide }),
      wave: mk(color, { bumpMap: waves(), bumpScale: 3, sheen: 0.9, sheenRoughness: 0.3, roughness: 0.55 }),
      coil: mk(color, { bumpMap: coils(), bumpScale: 4, roughness: 0.9 }),
    };
  }, [base, color, tips, skin]);
  const { mat } = pp;
  switch (style) {
    case 'fade': return <Fade {...pp} />;
    case 'waves': return <Cap mat={pp.wave} r={0.61} />;
    case 'minifro': return <Cap mat={pp.coil} r={0.655} theta={1.42} />;
    case 'afro': return <Afro {...pp} mat={pp.coil} />;
    case 'twists': return <Twists {...pp} mat={pp.coil} />;
    case 'cornrows': return <Cornrows {...pp} />;
    case 'braids': return <Braids {...pp} />;
    case 'locs': return <Locs {...pp} />;
    case 'frohawk': return <Frohawk {...pp} faded={pp.faded} />;
    case 'curlytop': return <CurlyTop {...pp} />;
    case 'crop': return (<group><Cap mat={mat} r={0.62} />
      <mesh material={mat} position={[0.05, 0.43, 0.32]} rotation={[0.35, 0, -0.12]} scale={[1.25, 0.42, 0.75]} castShadow><sphereGeometry args={[0.3, 24, 16]} /></mesh></group>);
    case 'swoop': return (<group><Cap mat={mat} r={0.62} />
      <mesh material={mat} position={[0.1, 0.42, 0.33]} rotation={[0.4, 0.1, -0.38]} scale={[1.4, 0.46, 0.66]} castShadow><sphereGeometry args={[0.33, 24, 16]} /></mesh>
      <mesh material={mat} position={[-0.22, 0.5, 0.22]} rotation={[0.3, 0, 0.2]} scale={[1, 0.5, 0.8]}><sphereGeometry args={[0.24, 20, 14]} /></mesh></group>);
    case 'fringe': return (<group><Cap mat={mat} r={0.618} theta={1.2} tilt={0} /><Cap mat={mat} r={0.612} theta={1.5} tilt={0.45} /></group>);
    case 'long': return <Long {...pp} />;
    case 'ponytail': return (<group><Cap mat={mat} r={0.615} />
      <group position={[0, 0.36, -0.56]} rotation={[0.35, 0, 0]}>
        <mesh material={pp.dark} rotation={[Math.PI / 2 - 0.35, 0, 0]} position={[0, 0, -0.04]}><torusGeometry args={[0.11, 0.05, 8, 20]} /></mesh>
        <mesh material={mat} position={[0, -0.02, -0.12]}><sphereGeometry args={[0.17, 18, 14]} /></mesh>
        <mesh material={mat} position={[0, -0.42, -0.2]} castShadow><capsuleGeometry args={[0.16, 0.5, 6, 14]} /></mesh>
      </group></group>);
    case 'pigtails': return (<group><Cap mat={mat} r={0.615} />
      {[-1, 1].map((sx) => (<group key={sx} position={[sx * 0.52, 0.14, -0.26]} rotation={[0.1, 0, sx * 0.45]}>
        <mesh material={pp.dark} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.08, 0.04, 8, 18]} /></mesh>
        <mesh material={mat} position={[sx * 0.04, -0.26, 0]} castShadow><capsuleGeometry args={[0.11, 0.34, 6, 14]} /></mesh>
      </group>))}</group>);
    // ---- newer styles
    case 'mohawk': return (<group><Fade {...pp} top={false} />
      <mesh material={mat} rotation={[0, Math.PI / 2, 0]} position={[0, 0.02, 0]} scale={[1, 1, 0.32]}><sphereGeometry args={[0.66, 28, 16, 0, Math.PI * 2, 0, 1.75]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => { const a = -0.75 + (i / 7) * 2.2, r = 0.72; return <mesh key={i} material={mat} position={[0, Math.cos(a) * r, -Math.sin(a) * r]} rotation={[-a, 0, 0]} castShadow><coneGeometry args={[0.13, 0.42, 10]} /></mesh>; })}</group>);
    case 'pixie': return (<group><Cap mat={mat} r={0.62} theta={1.3} />
      <mesh material={mat} position={[-0.14, 0.4, 0.4]} rotation={[0.5, 0, 0.5]} scale={[1.3, 0.38, 0.7]} castShadow><sphereGeometry args={[0.28, 20, 14]} /></mesh></group>);
    case 'highpuff': return (<group><Cap mat={pp.coil} r={0.615} />
      <mesh material={pp.dark} position={[0, 0.6, -0.14]} rotation={[0.3, 0, 0]}><torusGeometry args={[0.15, 0.05, 8, 20]} /></mesh>
      <mesh material={pp.coil} position={[0, 0.84, -0.2]} castShadow><sphereGeometry args={[0.34, 24, 18]} /></mesh></group>);
    case 'bantu': return (<group><Cap mat={mat} r={0.612} />
      {[[0, 0.62, 0.05], [0.34, 0.5, 0.06], [-0.34, 0.5, 0.06], [0.2, 0.5, -0.34], [-0.2, 0.5, -0.34], [0.45, 0.2, -0.3], [-0.45, 0.2, -0.3]].map((p, i) => (
        <group key={i} position={p as [number, number, number]}><mesh material={pp.coil} scale={[1, 0.8, 1]}><sphereGeometry args={[0.12, 14, 12]} /></mesh><mesh material={pp.coil} position={[0, 0.07, 0]}><sphereGeometry args={[0.07, 10, 8]} /></mesh></group>))}</group>);
    case 'topknot': return (<group><Cap mat={mat} r={0.615} />
      <mesh material={pp.dark} position={[0, 0.64, -0.06]}><torusGeometry args={[0.1, 0.04, 8, 18]} /></mesh>
      <mesh material={mat} position={[0, 0.78, -0.06]} castShadow><sphereGeometry args={[0.18, 18, 14]} /></mesh></group>);
    case 'spacebuns': return (<group><Cap mat={mat} r={0.615} />
      {[-1, 1].map((sx) => (<group key={sx} position={[sx * 0.33, 0.6, -0.08]}>
        <mesh material={pp.dark} rotation={[Math.PI / 2, 0, sx * 0.5]}><torusGeometry args={[0.13, 0.04, 8, 18]} /></mesh>
        <mesh material={mat} position={[sx * 0.04, 0.13, 0]} castShadow><sphereGeometry args={[0.2, 18, 14]} /></mesh></group>))}</group>);
    case 'sidepony': return (<group><Cap mat={mat} r={0.615} tilt={0.3} />
      <group position={[0.56, 0.2, -0.16]} rotation={[0.25, 0, -0.5]}>
        <mesh material={pp.dark} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.1, 0.05, 8, 18]} /></mesh>
        <mesh material={mat} position={[0.06, -0.14, 0]}><sphereGeometry args={[0.17, 16, 12]} /></mesh>
        <mesh material={mat} position={[0.1, -0.52, 0.06]} rotation={[0.2, 0, 0.35]} castShadow><capsuleGeometry args={[0.16, 0.62, 6, 14]} /></mesh></group></group>);
    case 'wavylong': return (<group><Cap mat={pp.wave} r={0.615} tilt={0.4} />
      <mesh material={pp.side} position={[0, -0.38, -0.06]} castShadow><cylinderGeometry args={[0.61, 0.8, 1.06, 40, 1, true, Math.PI - 2, 4]} /></mesh>
      {Array.from({ length: 9 }, (_, i) => { const a = Math.PI - 2 + (i / 8) * 4; return <mesh key={i} material={mat} position={[Math.sin(a) * 0.78, -0.9, Math.cos(a) * 0.78 - 0.06]}><sphereGeometry args={[0.11, 10, 8]} /></mesh>; })}</group>);
    default: return null;
  }
};

// styles drawn by the classic sphere-cluster hair in Scientist.tsx
export const CLASSIC: HairStyle[] = ['curlyback', 'puffs', 'curls', 'bob', 'spiky', 'bun', 'buzz', 'bald'];
