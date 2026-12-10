// A toy rocket built from a recipe (shape + colors + extras), plus any Rocket Garage parts bolted on.
// About 2.2 units tall, pointing up +Y, centered on its body. Extra stages hang below and make it bigger.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { candy, glass, glow } from './Toys';
import type { RocketSpec } from '../data/galaxy';
import { STOCK_MODS, type Mods } from '../data/rocketParts';

const RAINBOW = ['#ff5f5f', '#ffb23f', '#ffd23f', '#3ee0b5', '#46c2ff', '#b07cff'];
type Power = React.MutableRefObject<number> | undefined;

function finGeo(w: number, h: number, swept = false) {
  const s = new THREE.Shape();
  if (swept) { s.moveTo(0, 0); s.lineTo(w * 0.55, -h * 0.62); s.lineTo(w, -h * 1.12); s.lineTo(w * 0.72, -h * 1.08); s.lineTo(0, -h * 0.78); }
  else { s.moveTo(0, 0); s.lineTo(w, -h * 0.55); s.quadraticCurveTo(w * 1.08, -h * 0.95, w * 0.8, -h); s.lineTo(0, -h * 0.72); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 });
  g.translate(0, 0, -0.03);
  return g;
}
function wingGeo(kind: Mods['wings']) {
  const s = new THREE.Shape();
  if (kind === 'glider') { s.moveTo(0, 0.22); s.lineTo(0.95, 0.02); s.quadraticCurveTo(1.02, -0.1, 0.9, -0.16); s.lineTo(0, -0.26); }
  else if (kind === 'jet') { s.moveTo(0, 0.5); s.lineTo(0.78, -0.32); s.lineTo(0.8, -0.46); s.lineTo(0, -0.4); }
  else if (kind === 'dragon') {
    s.moveTo(0, 0.32); s.lineTo(0.45, 0.62); s.lineTo(1.15, 0.42);
    s.quadraticCurveTo(1.0, 0.1, 0.92, -0.12); s.quadraticCurveTo(0.76, 0.0, 0.6, -0.24); s.quadraticCurveTo(0.44, -0.06, 0.28, -0.3); s.quadraticCurveTo(0.14, -0.12, 0, -0.24);
  } else { // butterfly: a big top wing and a smaller bottom wing
    s.moveTo(0, 0.05); s.bezierCurveTo(0.2, 0.75, 1.05, 0.95, 0.95, 0.35); s.bezierCurveTo(0.9, 0.08, 0.4, 0.02, 0, 0.0);
    s.bezierCurveTo(0.35, -0.05, 0.75, -0.2, 0.62, -0.5); s.bezierCurveTo(0.5, -0.72, 0.1, -0.45, 0, -0.1);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: kind === 'butterfly' ? 0.02 : 0.045, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
  g.translate(0, 0, -0.02);
  return g;
}

// stickers wrapped around the body, drawn once per look
const decalCache = new Map<string, THREE.CanvasTexture>();
function decalTex(kind: Mods['decal'], stripe: string, num?: number) {
  const key = `${kind}|${stripe}|${num || ''}`;
  if (decalCache.has(key)) return decalCache.get(key)!;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d')!;
  const W = 1024, H = 256;
  if (kind === 'stripes') { g.fillStyle = stripe; for (const u of [0.025, 0.975]) g.fillRect(u * W - 18, 0, 36, H); g.fillStyle = '#ffffff'; for (const u of [0.07, 0.93]) g.fillRect(u * W - 7, 0, 14, H); }
  if (kind === 'flames') {
    for (let i = 0; i < 10; i++) {
      const x = (i / 10) * W + 30, h = 120 + (i % 3) * 40;
      const grad = g.createLinearGradient(0, H, 0, H - h); grad.addColorStop(0, '#ff3d1f'); grad.addColorStop(0.55, '#ff9a1f'); grad.addColorStop(1, '#ffe14a');
      g.fillStyle = grad; g.beginPath(); g.moveTo(x - 46, H); g.quadraticCurveTo(x - 50, H - h * 0.5, x + 6, H - h); g.quadraticCurveTo(x - 6, H - h * 0.45, x + 46, H); g.fill();
    }
  }
  if (kind === 'bolt') {
    for (const u of [0.25, 0.75]) {
      const x = u * W; g.fillStyle = '#ffe14a'; g.strokeStyle = '#2b1a4a'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(x + 30, 10); g.lineTo(x - 40, 140); g.lineTo(x + 4, 140); g.lineTo(x - 30, 246); g.lineTo(x + 52, 104); g.lineTo(x + 8, 104); g.lineTo(x + 50, 10); g.closePath(); g.stroke(); g.fill();
    }
  }
  if (kind === 'stars') {
    g.fillStyle = stripe;
    for (let i = 0; i < 26; i++) {
      const x = ((i * 397) % W), y = 24 + ((i * 131) % (H - 48)), r = 10 + (i % 4) * 6;
      g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r, a = (k / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill();
    }
  }
  if (kind === 'checker') { const s = 32; for (let y = H - s * 3; y < H; y += s) for (let x = 0; x < W; x += s) { g.fillStyle = ((x + y) / s) % 2 ? '#2b1a4a' : '#ffffff'; g.fillRect(x, y, s, s); } }
  if (num) {
    for (const u of [0.25, 0.75]) {
      const x = u * W, y = H * 0.42;
      g.fillStyle = '#ffffff'; g.strokeStyle = '#2b1a4a'; g.lineWidth = 10;
      g.beginPath(); g.ellipse(x, y, 74, 74, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#2b1a4a'; g.font = 'bold 96px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num), x, y + 6);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  decalCache.set(key, t); return t;
}

export const Flame: React.FC<{ color: string; size?: number; power?: Power }> = ({ color, size = 1, power }) => {
  const g = useRef<THREE.Group>(null);
  const m = useMemo(() => ({ outer: glow(color, 3), inner: glow('#fff6d6', 4) }), [color]);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const p = power ? power.current : 1;
    g.current.visible = p > 0.02;
    g.current.scale.set(0.8 + p * 0.25, (0.7 + p * 0.8) * (1 + Math.sin(clock.elapsedTime * 34) * 0.12), 0.8 + p * 0.25);
  });
  return (
    <group scale={size}>
      <group ref={g}>
        <mesh material={m.outer} position={[0, -0.32, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.2, 0.65, 18]} /></mesh>
        <mesh material={m.inner} position={[0, -0.24, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.11, 0.4, 14]} /></mesh>
      </group>
    </group>
  );
};

// the trail that streams out behind the engines (pointing down -Y)
const Trail: React.FC<{ kind: Mods['trail']; color: string; power?: Power }> = ({ kind, color, power }) => {
  const g = useRef<THREE.Group>(null);
  const puffs = useRef<THREE.Group>(null);
  const bolt = useRef<THREE.Group>(null);
  const m = useMemo(() => ({
    smoke: Array.from({ length: 6 }, () => new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, roughness: 1, depthWrite: false })),
    comet: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
    core: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
    bolt: glow('#fff27a', 4),
  }), [color]);
  const fade = useMemo(() => {
    // rainbow ribbons fade out toward the end
    const geo = new THREE.PlaneGeometry(0.07, 2.4, 1, 8); const col: number[] = [];
    const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const a = 1 - (pos.getY(i) + 1.2) / 2.4; col.push(1 - a, 1 - a, 1 - a); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.translate(0, -1.2, 0); return geo;
  }, []);
  useFrame(({ clock }) => {
    const p = power ? power.current : 1, t = clock.elapsedTime;
    if (g.current) { g.current.visible = p > 0.25; g.current.scale.set(1, 0.5 + p * 0.6, 1); }
    if (puffs.current) puffs.current.children.forEach((c, i) => { const k = (t * 1.6 + i / 6) % 1; c.position.set(Math.sin(i * 9 + t) * 0.06, -k * 2.2, 0); c.scale.setScalar(0.16 + k * 0.35); m.smoke[i].opacity = 0.55 * (1 - k); });
    if (bolt.current && Math.floor(t * 14) !== bolt.current.userData.f) {
      bolt.current.userData.f = Math.floor(t * 14);
      let x = 0; bolt.current.children.forEach((c, i) => { const nx = (Math.random() - 0.5) * 0.36; c.position.set((x + nx) / 2, -i * 0.32 - 0.16, 0); c.rotation.z = Math.atan2(nx - x, 0.32); x = nx; });
    }
  });
  if (kind === 'none') return null;
  return (
    <group ref={g}>
      {kind === 'smoke' && <group ref={puffs}>{m.smoke.map((mat, i) => <mesh key={i} material={mat}><sphereGeometry args={[1, 10, 8]} /></mesh>)}</group>}
      {kind === 'rainbow' && [0, Math.PI / 2].map((ry) => RAINBOW.map((c, i) => <mesh key={ry + c} geometry={fade} position={ry ? [0, 0, (i - 2.5) * 0.065] : [(i - 2.5) * 0.065, 0, 0]} rotation={[0, ry, 0]}><meshBasicMaterial color={c} vertexColors transparent opacity={0.85} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} /></mesh>))}
      {kind === 'sparkle' && <Sparkles count={28} scale={[0.5, 2.2, 0.5]} position={[0, -1.1, 0]} size={6} color={color} speed={2} />}
      {kind === 'lightning' && <group ref={bolt}>{Array.from({ length: 7 }).map((_, i) => <mesh key={i} material={m.bolt}><boxGeometry args={[0.035, 0.36, 0.035]} /></mesh>)}</group>}
      {kind === 'comet' && <><mesh material={m.comet} position={[0, -1.3, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.36, 2.6, 20, 1, true]} /></mesh><mesh material={m.core} position={[0, -0.9, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.15, 1.8, 16, 1, true]} /></mesh></>}
    </group>
  );
};

export const RocketModel: React.FC<{ spec: RocketSpec; power?: Power; mods?: Mods }> = ({ spec, power, mods }) =>
  spec.shape === 'saucer' ? <Saucer spec={spec} power={power} mods={mods} /> : <Tube spec={spec} power={power} mods={mods || STOCK_MODS} />;

function paintMat(color: string, finish: Mods['finish'], extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  if (finish === 'metal') return candy(color, { metalness: 0.55, roughness: 0.3, ...extra });
  if (finish === 'chrome') return candy(color, { metalness: 0.9, roughness: 0.16, clearcoat: 1, envMapIntensity: 1.5, ...extra });
  if (finish === 'glow') return candy(color, { emissive: color, emissiveIntensity: 0.5, ...extra });
  return candy(color, extra);
}

const Tube: React.FC<{ spec: RocketSpec; power?: Power; mods: Mods }> = ({ spec, power, mods }) => {
  const col = { body: mods.colors?.body || spec.body, nose: mods.colors?.nose || spec.nose, fins: mods.colors?.fins || spec.fins, stripe: mods.colors?.stripe || spec.stripe };
  const flameColor = mods.flame || spec.flame;
  const fin = mods.finish;
  const m = useMemo(() => ({
    body: paintMat(col.body, fin), nose: paintMat(col.nose, fin), fins: paintMat(col.fins, fin), stripe: paintMat(col.stripe, fin, { emissive: col.stripe, emissiveIntensity: fin === 'glow' ? 0.6 : 0.15 }),
    win: glass('#8fdcff'), rim: candy('#ffd23f', { metalness: 0.4, roughness: 0.25 }), dark: candy('#3b3550', { roughness: 0.5 }), steel: candy('#c9cbe0', { metalness: 0.9, roughness: 0.2 }),
    bottle: new THREE.MeshPhysicalMaterial({ color: col.body, roughness: 0.05, transmission: 0.35, thickness: 0.2, transparent: true, opacity: 0.8, clearcoat: 1, emissive: col.body, emissiveIntensity: 0.12 }),
    water: new THREE.MeshPhysicalMaterial({ color: '#46c2ff', roughness: 0.1, transmission: 0.4, emissive: '#1e90ff', emissiveIntensity: 0.25, transparent: true, opacity: 0.85 }),
    rainbow: RAINBOW.map((c) => candy(c)),
    podGlow: glow(mods.boosterGlow || col.stripe, 2.2),
    wing: mods.wings === 'butterfly' ? new THREE.MeshPhysicalMaterial({ color: col.stripe, emissive: col.fins, emissiveIntensity: 0.35, roughness: 0.2, clearcoat: 1, iridescence: 1, transparent: true, opacity: 0.85, side: THREE.DoubleSide }) : paintMat(col.fins, fin),
    eye: candy('#ffffff'), pupil: candy('#1a1030'), heat: candy('#ff7a3d', { emissive: '#ff5f2e', emissiveIntensity: 0.35 }),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [spec, col.body, col.nose, col.fins, col.stripe, fin, mods.boosterGlow, mods.wings]);

  const chunky = spec.shape === 'chunky';
  const bottle = spec.shape === 'bottle';
  const R = chunky ? 0.42 : 0.34;
  const finW = mods.fins === 'big' ? 0.64 : mods.fins === 'swept' ? 0.4 : chunky ? 0.5 : 0.42;
  const finH = mods.fins === 'big' ? 0.88 : mods.fins === 'swept' ? 0.82 : chunky ? 0.7 : 0.62;
  const finG = useMemo(() => finGeo(finW, finH, mods.fins === 'swept'), [finW, finH, mods.fins]);
  const wingG = useMemo(() => (mods.wings === 'none' ? null : wingGeo(mods.wings)), [mods.wings]);
  const body = useMemo(() => {
    if (bottle) {
      const pts = [[0.001, 0.75], [0.25, 0.72], [0.33, 0.6], [0.34, -0.15], [0.3, -0.42], [0.12, -0.62], [0.1, -0.8], [0.001, -0.8]];
      return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40);
    }
    const pts: [number, number][] = [[0.001, -0.78], [R * 0.6, -0.76], [R * 0.95, -0.6], [R, -0.2], [R, 0.35], [R * 0.93, 0.55]];
    return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  }, [bottle, R]);
  const top = bottle ? 0.74 : 0.55;
  const topR = bottle ? 0.25 : R * 0.93;
  const nFins = chunky ? 4 : 3;
  // extra stages hang below the body and push the engines down
  const SL = mods.frame === 2 ? 1.05 : mods.frame === 1 ? 0.55 : 0;
  const base = (bottle ? -0.8 : -0.78) - SL;
  const finY = (bottle ? -0.1 : -0.25) - SL;
  const engineSpots: [number, number][] = mods.engines === 3 ? [[0, 0.16], [0.14, -0.08], [-0.14, -0.08]] : mods.engines === 2 ? [[0.14, 0], [-0.14, 0]] : [[0, 0]];
  const eScale = mods.engines === 1 ? 1 : 0.62;
  const podAngles = mods.boosters === 4 ? [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4] : mods.boosters === 2 ? (chunky ? [(3 * Math.PI) / 4, (5 * Math.PI) / 4] : [Math.PI / 2, (3 * Math.PI) / 2]) : [];
  const drill = useRef<THREE.Group>(null);
  const wings = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (drill.current) drill.current.rotation.y += dt * (4 + (power ? power.current : 1) * 10);
    if (wings.current && (mods.wings === 'butterfly' || mods.wings === 'dragon')) {
      const f = Math.sin(clock.elapsedTime * (mods.wings === 'butterfly' ? 6 : 3)) * 0.25;
      wings.current.children.forEach((c, i) => { c.rotation.y = (i ? -1 : 1) * f; });
    }
  });
  const decal = mods.decal !== 'none' || mods.num ? decalTex(mods.decal, col.stripe, mods.num) : null;

  return (
    <group scale={mods.frame === 2 ? 1.08 : 1}>
      <mesh geometry={body} material={bottle ? m.bottle : m.body} />
      {bottle && <mesh material={m.water} position={[0, -0.47, 0]}><cylinderGeometry args={[0.27, 0.12, 0.38, 28]} /></mesh>}

      {/* extra stages */}
      {SL > 0 && (
        <group>
          <mesh material={m.body} position={[0, -0.62 - SL / 2 - 0.08, 0]}><cylinderGeometry args={[R * 0.98, R * 0.92, SL + 0.3, 40]} /></mesh>
          <mesh material={m.dark} position={[0, -0.6, 0]}><cylinderGeometry args={[R * 1.01, R * 1.01, 0.08, 40]} /></mesh>
          <mesh material={m.stripe} position={[0, -0.62 - SL * 0.5, 0]}><cylinderGeometry args={[R * 0.99, R * 0.99, 0.1, 40, 1, true]} /></mesh>
          {mods.frame === 2 && <mesh material={m.dark} position={[0, -0.62 - SL * 0.82, 0]}><cylinderGeometry args={[R * 0.97, R * 0.97, 0.06, 40]} /></mesh>}
          <mesh material={m.dark} position={[0, base + 0.02, 0]}><cylinderGeometry args={[R * 0.92, R * 0.7, 0.12, 40]} /></mesh>
        </group>
      )}

      {/* nose */}
      {mods.nose === 'stock' && <mesh material={m.nose} position={[0, top + (chunky ? 0.3 : 0.38), 0]}><coneGeometry args={[topR, chunky ? 0.6 : 0.76, 36]} /></mesh>}
      {mods.nose === 'needle' && (
        <group position={[0, top, 0]}>
          <mesh material={m.nose} position={[0, 0.6, 0]}><coneGeometry args={[topR, 1.2, 36]} /></mesh>
          <mesh material={m.steel} position={[0, 1.32, 0]}><cylinderGeometry args={[0.012, 0.03, 0.4, 10]} /></mesh>
        </group>
      )}
      {mods.nose === 'shark' && (
        <group position={[0, top, 0]}>
          <mesh material={m.nose} position={[0, 0.42, 0]}><coneGeometry args={[topR, 0.84, 36]} /></mesh>
          {[-1, 1].map((s) => <group key={s} position={[s * topR * 0.42, 0.3, topR * 0.66]}><mesh material={m.eye}><sphereGeometry args={[0.07, 14, 10]} /></mesh><mesh material={m.pupil} position={[0, 0, 0.05]}><sphereGeometry args={[0.038, 10, 8]} /></mesh></group>)}
          {Array.from({ length: 7 }).map((_, i) => { const a = -0.9 + i * 0.3; return <mesh key={i} material={m.eye} position={[Math.sin(a) * topR * 0.86, 0.12, Math.cos(a) * topR * 0.86]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.03, 0.08, 6]} /></mesh>; })}
          <mesh material={m.nose} position={[0, 0.3, -topR * 0.62]} rotation={[0.5, 0, 0]} scale={[0.25, 1, 1]}><coneGeometry args={[0.16, 0.36, 4]} /></mesh>
        </group>
      )}
      {mods.nose === 'dome' && (
        <group position={[0, top, 0]}>
          <mesh material={m.nose} scale={[1, 0.85, 1]}><sphereGeometry args={[topR * 1.02, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          <mesh material={m.heat} position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[topR * 0.78, 0.04, 10, 36]} /></mesh>
        </group>
      )}
      {mods.nose === 'drill' && (
        <group position={[0, top, 0]}>
          <group ref={drill}>
            <mesh material={m.steel} position={[0, 0.44, 0]}><coneGeometry args={[topR, 0.9, 24]} /></mesh>
            {[0.12, 0.34, 0.56].map((y, i) => <mesh key={i} material={m.nose} position={[0, y, 0]} rotation={[Math.PI / 2 + 0.25, 0, i]}><torusGeometry args={[topR * (1 - y / 0.9) + 0.02, 0.03, 8, 28]} /></mesh>)}
          </group>
        </group>
      )}
      <mesh material={m.rim} position={[0, top + 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[topR, 0.035, 10, 40]} /></mesh>

      {/* stripe bands */}
      {spec.extra === 'rainbow'
        ? RAINBOW.map((_, i) => <mesh key={i} material={m.rainbow[i]} position={[0, -0.32 + i * 0.1, 0]}><cylinderGeometry args={[R * 1.012, R * 1.012, 0.1, 40, 1, true]} /></mesh>)
        : !bottle && <mesh material={m.stripe} position={[0, -0.3, 0]}><cylinderGeometry args={[R * 1.015, R * 1.015, 0.14, 40, 1, true]} /></mesh>}
      {decal && <mesh position={[0, -0.1, 0]}><cylinderGeometry args={[R * 1.02, R * 1.02, 0.9, 48, 1, true]} /><meshStandardMaterial map={decal} transparent alphaTest={0.3} roughness={0.35} polygonOffset polygonOffsetFactor={-2} /></mesh>}
      {/* porthole */}
      {!bottle && (
        <group position={[0, 0.25, R * 0.98]}>
          <mesh material={m.rim}><torusGeometry args={[0.13, 0.035, 12, 32]} /></mesh>
          <mesh material={m.win} scale={[1, 1, 0.5]}><sphereGeometry args={[0.12, 20, 14]} /></mesh>
        </group>
      )}

      {/* fins */}
      {Array.from({ length: nFins }).map((_, i) => {
        const a = (i / nFins) * Math.PI * 2 + (chunky ? Math.PI / 4 : 0);
        return <mesh key={i} geometry={finG} material={m.fins} position={[Math.sin(a) * (R * 0.85), finY, Math.cos(a) * (R * 0.85)]} rotation={[0, a - Math.PI / 2, 0]} />;
      })}
      {mods.fins === 'ring' && <mesh material={m.stripe} position={[0, finY - finH * 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[R * 0.85 + finW * 0.8, 0.045, 10, 48]} /></mesh>}
      {mods.fins === 'grid' && [0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <group key={i} position={[Math.sin(a) * (R + 0.13), 0.38, Math.cos(a) * (R + 0.13)]} rotation={[0, a, 0]}>
            {[-0.09, 0, 0.09].map((x) => <mesh key={'v' + x} material={m.steel} position={[x, 0, 0]}><boxGeometry args={[0.02, 0.22, 0.04]} /></mesh>)}
            {[-0.09, 0, 0.09].map((y) => <mesh key={'h' + y} material={m.steel} position={[0, y, 0]}><boxGeometry args={[0.22, 0.02, 0.04]} /></mesh>)}
          </group>
        );
      })}

      {/* wings */}
      {wingG && (
        <group ref={wings} position={[0, -0.08 - SL * 0.35, 0]}>
          <group position={[R * 0.9, 0, 0]}><mesh geometry={wingG} material={m.wing} /></group>
          <group position={[-R * 0.9, 0, 0]} scale={[-1, 1, 1]}><mesh geometry={wingG} material={m.wing} /></group>
        </group>
      )}

      {/* side boosters: chunky rockets come with two */}
      {chunky && [-1, 1].map((s) => (
        <group key={s} position={[s * (R + 0.14), -0.35 - SL * 0.5, 0]}>
          <mesh material={m.stripe}><capsuleGeometry args={[0.12, 0.42, 8, 16]} /></mesh>
          <mesh material={m.nose} position={[0, 0.36, 0]}><coneGeometry args={[0.12, 0.22, 16]} /></mesh>
          <group position={[0, -0.32, 0]} scale={0.55}><Flame color={flameColor} power={power} /></group>
        </group>
      ))}
      {podAngles.map((a, i) => (
        <group key={i} position={[Math.sin(a) * (R + 0.12), -0.3 - SL * 0.55, Math.cos(a) * (R + 0.12)]}>
          <mesh material={m.body}><capsuleGeometry args={[0.1, 0.5 + SL * 0.25, 8, 16]} /></mesh>
          <mesh material={m.nose} position={[0, 0.38 + SL * 0.12, 0]}><coneGeometry args={[0.1, 0.22, 16]} /></mesh>
          {mods.boosterGlow && <mesh material={m.podGlow} position={[0, 0.05, 0]}><cylinderGeometry args={[0.104, 0.104, 0.07, 18, 1, true]} /></mesh>}
          <mesh material={m.dark} position={[0, -0.36 - SL * 0.12, 0]}><cylinderGeometry args={[0.06, 0.09, 0.1, 14]} /></mesh>
          <group position={[0, -0.42 - SL * 0.12, 0]} scale={0.5}><Flame color={mods.boosterGlow || flameColor} power={power} /></group>
        </group>
      ))}

      {spec.extra === 'spikes' && [0.45, 0.2, -0.05, -0.3].map((y, i) => <mesh key={i} material={m.nose} position={[0, y, -R * 0.95]} rotation={[-Math.PI / 2 - 0.3, 0, 0]}><coneGeometry args={[0.08, 0.22, 10]} /></mesh>)}
      {spec.extra === 'stars' && [[0.6, 0.1], [2.2, -0.05], [4, 0.2]].map(([a, y], i) => <mesh key={i} material={m.stripe} position={[Math.sin(a) * R, y, Math.cos(a) * R]}><sphereGeometry args={[0.06, 10, 8]} /></mesh>)}

      {/* engines + flames */}
      {engineSpots.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh material={bottle ? m.rim : m.dark} position={[0, base - 0.05, 0]} scale={eScale}><cylinderGeometry args={[bottle ? 0.08 : 0.16, bottle ? 0.08 : 0.22, 0.14, 20]} /></mesh>
          <group position={[0, base - 0.14, 0]}><Flame color={flameColor} power={power} size={(bottle ? 0.8 : 1) * eScale * mods.flameSize} /></group>
        </group>
      ))}
      <group position={[0, base - 0.5 * mods.flameSize, 0]}><Trail kind={mods.trail} color={flameColor} power={power} /></group>
      {(spec.extra === 'sparkle' || spec.rare) && <Sparkles count={24} scale={[1.6, 2.4, 1.6]} size={5} color={spec.extra === 'rainbow' ? '#ffffff' : col.stripe} speed={0.5} />}
    </group>
  );
};

const Saucer: React.FC<{ spec: RocketSpec; power?: Power; mods?: Mods }> = ({ spec, power, mods }) => {
  const lights = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const body = mods?.colors?.body || spec.body, ring = mods?.colors?.fins || spec.fins;
  const flame = mods?.flame || spec.flame;
  const m = useMemo(() => ({ hull: paintMat(body, mods?.finish || 'gloss', { metalness: 0.3, roughness: 0.2 }), dome: glass('#b8fff0'), ring: paintMat(ring, mods?.finish || 'gloss'), light: RAINBOW.map((c) => glow(c, 3)) }), [body, ring, mods?.finish]);
  useFrame(({ clock }) => {
    if (lights.current) lights.current.rotation.y = clock.elapsedTime * 1.5;
    if (beam.current) { const p = power ? power.current : 1; beam.current.visible = p > 0.05; beam.current.scale.y = 0.6 + p * 0.6; }
  });
  return (
    <group rotation={[0.25, 0, 0]}>
      <mesh material={m.hull} scale={[1, 0.28, 1]}><sphereGeometry args={[0.85, 40, 20]} /></mesh>
      <mesh material={m.ring} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.82, 0.07, 12, 48]} /></mesh>
      <mesh material={m.dome} position={[0, 0.16, 0]}><sphereGeometry args={[0.42, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <group ref={lights}>{Array.from({ length: 10 }).map((_, i) => { const a = (i / 10) * Math.PI * 2; return <mesh key={i} material={m.light[i % 6]} position={[Math.sin(a) * 0.82, 0, Math.cos(a) * 0.82]}><sphereGeometry args={[0.06, 10, 8]} /></mesh>; })}</group>
      {mods && mods.boosters > 0 && [-1, 1].map((s) => <group key={s} position={[s * 0.95, -0.05, 0]}><mesh material={m.ring} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.09, 0.3, 8, 14]} /></mesh></group>)}
      <mesh ref={beam} position={[0, -0.75, 0]}><coneGeometry args={[0.55, 1.2, 24, 1, true]} /><meshBasicMaterial color={flame} transparent opacity={0.25} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} /></mesh>
      {mods && <group position={[0, -0.9, 0]}><Trail kind={mods.trail} color={flame} power={power} /></group>}
      <Sparkles count={20} scale={[2, 1.5, 2]} size={5} color={flame} speed={0.5} />
    </group>
  );
};
