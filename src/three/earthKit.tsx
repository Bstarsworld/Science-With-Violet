// Drawing helpers shared by everything built on Earth (EarthCities, EarthSites, EarthLandmarks).
import React, { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { Label } from './Label';
import { candy, glow } from './Toys';
import { terrainHeight } from './Terrain';
import { TR_EARTH as TR, WATER_H, cityDir, cityFrame, type CityLot, type Face } from '../data/earth';

export type V3 = [number, number, number];
export const UP = new THREE.Vector3(0, 1, 0);
export const FACE: Record<Face, number> = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

// Only draw things that are close enough to see: the rest is over the horizon, and every mesh costs a draw call each
// frame (iPads feel that). Checked a few times a second, not every frame.
export const MeCtx = createContext<React.MutableRefObject<V3> | null>(null);
export const Near: React.FC<{ n: V3; d: number; children: React.ReactNode }> = ({ n, d, children }) => {
  const me = useContext(MeCtx), g = useRef<THREE.Group>(null), tick = useRef(Math.floor(Math.random() * 8));
  const t = useMemo(() => ({ d: new THREE.Vector3(...n).normalize(), you: new THREE.Vector3(), c: Math.cos(d / TR) }), [n, d]);
  const check = () => { if (g.current && me) { t.you.set(...me.current).normalize(); g.current.visible = t.you.dot(t.d) > t.c; } };
  useLayoutEffect(check);
  useFrame(() => { if (tick.current++ % 8 === 0) check(); });
  return <group ref={g}>{children}</group>;
};
/** stand something on the ground at a direction from the planet's center: +Y up, +X east, +Z south */
export const At: React.FC<{ n: V3; east: V3; rot?: number; lift?: number; children: React.ReactNode }> = ({ n, east, rot = 0, lift = 0, children }) => {
  const t = useMemo(() => {
    const up = new THREE.Vector3(...n).normalize();
    const e = new THREE.Vector3(...east); e.addScaledVector(up, -e.dot(up)).normalize();
    const z = new THREE.Vector3().crossVectors(e, up).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(e, up, z)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rot));
    return { pos: up.clone().multiplyScalar(TR + Math.max(WATER_H, terrainHeight(up)) + lift), q }; // (out at sea: on the water)
  }, [n, east, rot, lift]);
  return <group position={t.pos} quaternion={t.q}>{children}</group>;
};
type Spot = { polar: number; az: number };
/** a spot in a city's own map (x east, z north) */
export const InCity: React.FC<{ c: Spot; x: number; z: number; rot?: number; lift?: number; children: React.ReactNode }> = ({ c, x, z, rot, lift, children }) => {
  const n = useMemo(() => cityDir(c, x, z), [c, x, z]); const { e } = useMemo(() => cityFrame(c), [c]);
  return <At n={n} east={e} rot={rot} lift={lift}>{children}</At>;
};
/** stand something at a spot given by polar/az degrees */
export const AtSpot: React.FC<{ p: number; a: number; rot?: number; lift?: number; children: React.ReactNode }> = ({ p, a, rot, lift, children }) => {
  const c = useMemo(() => ({ polar: p, az: a }), [p, a]); return <InCity c={c} x={0} z={0} rot={rot} lift={lift}>{children}</InCity>;
};

// ---------------------------------------------------------------- materials
const mats = new Map<string, THREE.Material>();
export const M = (c: string) => { let m = mats.get(c); if (!m) { mats.set(c, (m = candy(c))); m.userData.flat = c; } return m; };
export const G = (c: string, i = 1.8) => { const k = `g${c}${i}`; let m = mats.get(k); if (!m) { mats.set(k, (m = glow(c, i))); m.userData.glow = true; } return m; };
const windowTex = new Map<string, THREE.Texture>();
/** a wall full of windows (some lit), cached per color */
function windows(base: string, glass: string, lit: number) {
  const k = base + glass + lit; let t = windowTex.get(k); if (t) return t;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d')!;
  x.fillStyle = base; x.fillRect(0, 0, 64, 64);
  let s = 7;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { s = (s * 9301 + 49297) % 233280; x.fillStyle = s / 233280 < lit ? '#fff3b0' : glass; x.fillRect(4 + i * 15, 5 + j * 15, 10, 10); }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; windowTex.set(k, t); return t;
}
const towerMats = new Map<string, THREE.Material>();
export function towerMat(l: Pick<CityLot, 'c' | 'look' | 'w' | 'h'>) {
  const k = `${l.c}|${l.look}|${l.w}|${l.h}`; let m = towerMats.get(k); if (m) return m;
  const tex = windows(l.c, l.look === 'brick' ? '#3a4a6a' : '#5aa8e8', l.look === 'brick' ? 0.35 : 0.2).clone();
  tex.repeat.set(Math.max(1, Math.round(l.w / 1.1)), Math.max(1, Math.round(l.h / 1.1))); tex.needsUpdate = true;
  m = new THREE.MeshStandardMaterial({ map: tex, roughness: l.look === 'glass' || l.look === 'spire' ? 0.25 : 0.8, metalness: l.look === 'glass' || l.look === 'spire' ? 0.25 : 0 });
  towerMats.set(k, m); return m;
}

// ---------------------------------------------------------------- simple shapes
type P = { c: string; p?: V3; r?: V3; g?: number /* glows this much */ };
const mt = (c: string, g?: number) => (g ? G(c, g) : M(c));
export const Box: React.FC<P & { s: V3 }> = ({ c, p, r, g, s }) => <mesh material={mt(c, g)} position={p} rotation={r}><boxGeometry args={s} /></mesh>;
export const Cyl: React.FC<P & { s: [top: number, bottom: number, h: number]; n?: number }> = ({ c, p, r, g, s, n = 12 }) => <mesh material={mt(c, g)} position={p} rotation={r}><cylinderGeometry args={[s[0], s[1], s[2], n]} /></mesh>;
export const Cone: React.FC<P & { s: [r: number, h: number]; n?: number }> = ({ c, p, r, g, s, n = 12 }) => <mesh material={mt(c, g)} position={p} rotation={r}><coneGeometry args={[s[0], s[1], n]} /></mesh>;
export const Ball: React.FC<P & { s: number | V3; half?: boolean }> = ({ c, p, r, g, s, half }) => <mesh material={mt(c, g)} position={p} rotation={r} scale={s}><sphereGeometry args={half ? [1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2] : [1, 16, 12]} /></mesh>;
export const Disc: React.FC<P & { s: number; n?: number }> = ({ c, p, g, s, n = 24 }) => <mesh material={mt(c, g)} position={p} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[s, n]} /></mesh>;
export const Title: React.FC<{ y: number; size?: number; children: string }> = ({ y, size = 0.36, children }) => <Billboard position={[0, y, 0]}><Label fontSize={size} color="#ffffff" outlineWidth={size * 0.18} outlineColor="#1d0b4f">{children}</Label></Billboard>;

// ---------------------------------------------------------------- joining a whole scene of little shapes into a few big ones
/** things inside that move by themselves go in here, so they're left alone */
export const Live: React.FC<{ children: React.ReactNode }> = ({ children }) => <group userData={{ live: true }}>{children}</group>;
const painted = candy('#ffffff'); painted.vertexColors = true;
/** join meshes (moved into the root's space) into one shape; color: paint each one its own color */
export function joinMeshes(list: { geo: THREE.BufferGeometry; m: THREE.Matrix4; c?: string }[]) {
  let nv = 0, ni = 0; for (const { geo } of list) { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = list[0]?.c ? new Float32Array(nv * 3) : null, idx = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(), k = new THREE.Color(); let o = 0, q = 0;
  for (const { geo, m, c } of list) {
    const p = geo.attributes.position, n = geo.attributes.normal; nm.getNormalMatrix(m); if (c) k.set(c); const flip = m.determinant() < 0;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(pos, (o + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(nor, (o + i) * 3); if (col) k.toArray(col, (o + i) * 3); }
    const cnt = geo.index ? geo.index.count : p.count; for (let i = 0; i < cnt; i += 3) for (let j = 0; j < 3; j++) { const s = i + (flip ? 2 - j : j); idx[q++] = o + (geo.index ? geo.index.getX(s) : s); }
    o += p.count;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g;
}
/** a city is hundreds of little boxes and balls: once they're in place, this joins all the plain-colored ones into one shape
 *  (and the glowing ones by color), so the whole city costs only a few draw calls. Give it a new key to build it again. */
export const Bake: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const g = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const root = g.current; if (!root) return;
    root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), flat: { geo: THREE.BufferGeometry; m: THREE.Matrix4; c: string }[] = [], glows = new Map<THREE.Material, { geo: THREE.BufferGeometry; m: THREE.Matrix4 }[]>(), gone: THREE.Object3D[] = [];
    const walk = (o: THREE.Object3D) => {
      if (o.userData.live) return;
      const x = o as THREE.Mesh, mat = x.material as THREE.Material | undefined;
      if (x.isMesh && !(x as THREE.InstancedMesh).isInstancedMesh && mat && !Array.isArray(mat) && x.geometry?.attributes.normal) {
        const item = { geo: x.geometry, m: inv.clone().multiply(x.matrixWorld) };
        if (mat.userData.flat) { flat.push({ ...item, c: mat.userData.flat }); gone.push(x); }
        else if (mat.userData.glow) { const l = glows.get(mat); if (l) l.push(item); else glows.set(mat, [item]); gone.push(x); }
      }
      o.children.forEach(walk);
    };
    root.children.forEach(walk);
    if (!gone.length) return;
    const made: THREE.Mesh[] = []; if (flat.length) made.push(new THREE.Mesh(joinMeshes(flat), painted)); glows.forEach((l, m) => made.push(new THREE.Mesh(joinMeshes(l), m)));
    for (const o of gone) { let up = o.parent; o.removeFromParent(); while (up && up !== root && !up.children.length && !up.userData.live) { const nx: THREE.Object3D | null = up.parent; up.removeFromParent(); up = nx; } }
    for (const m of made) { m.userData.live = true; m.matrixAutoUpdate = false; root.add(m); }
    return () => { setTimeout(() => { let top: THREE.Object3D = root; while (top.parent) top = top.parent; if (!(top as THREE.Scene).isScene) made.forEach((m) => m.geometry.dispose()); }, 0); };
  }, []);
  return <group ref={g}>{children}</group>;
};
