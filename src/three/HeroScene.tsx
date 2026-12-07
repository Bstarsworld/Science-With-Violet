// The home page hero: Planet Violet, orbiting portal moons, floating science toys you can pop.
import React, { Suspense, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles, Float, ContactShadows, AdaptiveDpr } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { Scientist, VIOLET_LOOK } from './Scientist';
import { TOYS, candy, glow, glass } from './Toys';
import { soundFx } from '../utils/audio';

export type Portal = { path: string; label: string; sub: string; color: string; toy: keyof typeof TOYS | 'TV' | 'Island'; };

export const PORTALS: Portal[] = [
  { path: '/play/', label: 'Science Island', sub: 'Story mode', color: '#3ee0b5', toy: 'Island' },
  { path: '/lab/', label: 'Potion Lab', sub: 'Mix & explode', color: '#ff5fa2', toy: 'Flask' },
  { path: '/videos/', label: 'Violet TV', sub: 'All episodes', color: '#ff7a59', toy: 'TV' },
  { path: '/games/', label: 'Arcade', sub: '6 science games', color: '#ffd23f', toy: 'Star' },
  { path: '/experiments/', label: 'Try at Home', sub: 'Experiments', color: '#46c2ff', toy: 'TestTube' },
  { path: '/worlds/', label: 'Science Worlds', sub: 'Space, dinos & more', color: '#b07cff', toy: 'Ringed' },
];

function stripeTexture(colors: string[]) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  colors.forEach((col, i) => grad.addColorStop(i / (colors.length - 1), col));
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
  // soft wavy bands
  for (let b = 0; b < 7; b++) {
    g.beginPath(); const y0 = 20 + b * 34;
    g.moveTo(0, y0);
    for (let x = 0; x <= 512; x += 8) g.lineTo(x, y0 + Math.sin(x / 40 + b) * 6);
    g.lineTo(512, y0 + 12); for (let x = 512; x >= 0; x -= 8) g.lineTo(x, y0 + 12 + Math.sin(x / 40 + b) * 6);
    g.fillStyle = `rgba(255,255,255,${0.12 + (b % 3) * 0.06})`; g.fill();
  }
  // polka sprinkles
  for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(Math.random() * 512, Math.random() * 256, 2 + Math.random() * 6, 0, 7); g.fillStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.25})`; g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// soft glowing rim around a planet (brighter at the edges, like an atmosphere)
export function fresnel(color: string, power = 1.4) {
  return new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, p: { value: power } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 c; uniform float p; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0) * p; gl_FragColor = vec4(c * f * 1.6, f); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
  });
}

const Clouds: React.FC<{ R: number; mat: THREE.Material }> = ({ R, mat }) => {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y -= dt * 0.05; });
  const puffs = useMemo(() => [[30, 0.95], [150, 1.05], [260, 0.85]].map(([lon, s]) => ({ lon: lon as number, s: s as number })), []);
  return (
    <group ref={g} rotation={[0.25, 0, 0.1]}>
      {puffs.map(({ lon, s }) => {
        const a = (lon * Math.PI) / 180, r = R * 1.16;
        return (
          <group key={lon} position={[Math.cos(a) * r, 0.4, Math.sin(a) * r]} rotation={[0, -a, 0]} scale={s * 0.55}>
            {[[0, 0, 0, 0.55], [0.55, -0.1, 0, 0.42], [-0.55, -0.12, 0, 0.4], [0.2, 0.3, 0, 0.42]].map(([x, y, z, r2], k) => <mesh key={k} material={mat} position={[x, y, z]}><sphereGeometry args={[r2, 20, 16]} /></mesh>)}
          </group>
        );
      })}
    </group>
  );
};

const TV: React.FC = () => {
  const m = useMemo(() => ({ body: candy('#ff7a59'), screen: glow('#ffe1f0', 1.2), play: candy('#ff5fa2'), leg: candy('#ffd23f') }), []);
  return (
    <group>
      <mesh material={m.body}><boxGeometry args={[0.8, 0.6, 0.35]} /></mesh>
      <mesh material={m.screen} position={[0, 0, 0.18]}><planeGeometry args={[0.62, 0.44]} /></mesh>
      <mesh material={m.play} position={[0.02, 0, 0.2]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.12, 0.2, 3]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.leg} position={[s * 0.15, 0.42, 0]} rotation={[0, 0, -s * 0.5]}><capsuleGeometry args={[0.02, 0.22, 4, 8]} /></mesh>)}
    </group>
  );
};
const Island: React.FC = () => {
  const m = useMemo(() => ({ sand: candy('#ffe1a8', { roughness: 0.6 }), grass: candy('#3ee0b5'), trunk: candy('#b9764d'), leaf: candy('#2fcf7a') }), []);
  return (
    <group>
      <mesh material={m.sand} scale={[1, 0.45, 1]}><sphereGeometry args={[0.45, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh material={m.grass} position={[0, 0.17, 0]} scale={[1, 0.25, 1]}><sphereGeometry args={[0.36, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh material={m.trunk} position={[0.05, 0.4, 0]} rotation={[0, 0, -0.15]}><capsuleGeometry args={[0.04, 0.4, 4, 8]} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => <mesh key={i} material={m.leaf} position={[0.1 + Math.cos(i * 1.25) * 0.16, 0.65, Math.sin(i * 1.25) * 0.16]} rotation={[Math.sin(i * 1.25) * 0.8, 0, -Math.cos(i * 1.25) * 0.8]} scale={[1, 0.3, 0.5]}><sphereGeometry args={[0.18, 12, 8]} /></mesh>)}
    </group>
  );
};

const ToyOf: React.FC<{ name: Portal['toy']; color?: string }> = ({ name, color }) => {
  if (name === 'TV') return <TV />;
  if (name === 'Island') return <Island />;
  const C = TOYS[name] as React.FC<any>;
  return <C color={color} liquid={color} />;
};

// burst of sparkles when a toy pops
const Burst: React.FC<{ at: THREE.Vector3; color: string; onDone: () => void }> = ({ at, color, onDone }) => {
  const g = useRef<THREE.Group>(null);
  const dirs = useMemo(() => Array.from({ length: 18 }, () => new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random() * 2.5)), []);
  const mats = useMemo(() => [glow(color, 3), glow('#ffd23f', 3), glow('#ffffff', 3)], [color]);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    if (!g.current) return;
    g.current.children.forEach((c, i) => { c.position.copy(dirs[i]).multiplyScalar(t.current * (1 - t.current * 0.6)); c.scale.setScalar(Math.max(0, 1 - t.current * 1.4)); });
    if (t.current > 0.75) onDone();
  });
  return <group ref={g} position={at}>{dirs.map((_, i) => <mesh key={i} material={mats[i % 3]}><octahedronGeometry args={[0.07, 0]} /></mesh>)}</group>;
};

type Floater = { id: number; toy: keyof typeof TOYS; color: string; pos: THREE.Vector3; scale: number; spin: THREE.Vector3 };
const TOY_NAMES: (keyof typeof TOYS)[] = ['Atom', 'Flask', 'TestTube', 'Rocket', 'DNA', 'Magnifier', 'Ringed', 'Magnet', 'Star', 'Gear', 'Bone', 'Crystal', 'Heart'];
const COLORS = ['#ff5fa2', '#46c2ff', '#3ee0b5', '#ffd23f', '#b07cff', '#ff9a6b'];
let nextId = 1;
function randomFloater(i?: number): Floater {
  const k = i ?? Math.floor(Math.random() * 100);
  const side = k % 2 ? 1 : -1;
  return {
    id: nextId++, toy: TOY_NAMES[k % TOY_NAMES.length], color: COLORS[k % COLORS.length],
    pos: new THREE.Vector3(side * (6.5 + Math.random() * 4.5), -3.5 + Math.random() * 7.5, -3 - Math.random() * 5),
    scale: 0.7 + Math.random() * 0.5, spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5),
  };
}

const FloatingToy: React.FC<{ f: Floater; onPop: (f: Floater, at: THREE.Vector3) => void }> = ({ f, onPop }) => {
  const g = useRef<THREE.Group>(null);
  const boost = useRef(0);
  const [hover, setHover] = useState(false);
  const t0 = useMemo(() => Math.random() * 10, []);
  useFrame(({ clock, pointer }, dt) => {
    if (!g.current) return;
    const t = clock.elapsedTime + t0;
    boost.current = Math.max(0, boost.current - dt * 2);
    g.current.rotation.x += f.spin.x * dt * (0.6 + boost.current * 8);
    g.current.rotation.y += f.spin.y * dt * (0.8 + boost.current * 8);
    g.current.position.set(f.pos.x + Math.sin(t * 0.5) * 0.4 - pointer.x * 0.6, f.pos.y + Math.sin(t * 0.8) * 0.35 - pointer.y * 0.4, f.pos.z);
    const s = f.scale * (hover ? 1.25 : 1);
    g.current.scale.lerp(new THREE.Vector3(s, s, s), 0.15);
  });
  return (
    <group ref={g}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); boost.current = 1; soundFx.playHover?.(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      onClick={(e) => { e.stopPropagation(); document.body.style.cursor = ''; onPop(f, g.current!.position.clone()); }}>
      <ToyOf name={f.toy} color={f.color} />
      <mesh visible={false}><sphereGeometry args={[0.7, 8, 8]} /></mesh>
    </group>
  );
};

const PortalMoon: React.FC<{ p: Portal; i: number; n: number; onGo: (p: Portal) => void; compact: boolean; label: React.MutableRefObject<(HTMLDivElement | null)[]> }> = ({ p, i, n, onGo, compact, label }) => {
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const g = useRef<THREE.Group>(null);
  const moon = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(p.color).lerp(new THREE.Color('#ffffff'), 0.55), roughness: 0.04, transmission: 0.92, thickness: 0.6, ior: 1.35, iridescence: 0.7, iridescenceIOR: 1.5, clearcoat: 1, attenuationColor: new THREE.Color(p.color), attenuationDistance: 4 }), [p.color]);
  const base = useMemo(() => candy(p.color, { emissive: p.color, emissiveIntensity: 0.25 }), [p.color]);
  const halo = useMemo(() => fresnel(p.color, 1.5), [p.color]);
  const home = useMemo(() => {
    const D: [number, number, number][] = [[-6.3, 1.9, 0.5], [-7.0, -0.7, 0], [-5.8, -2.8, 0.8], [6.3, 1.9, 0.5], [7.0, -0.7, 0], [5.8, -2.8, 0.8]];
    const C: [number, number, number][] = [[-2.5, 3.6, 0], [2.5, 3.6, 0], [-3.0, 0.4, 0.5], [3.0, 0.4, 0.5], [-2.3, -3.0, 0.5], [2.3, -3.0, 0.5]];
    return new THREE.Vector3(...(compact ? C : D)[i % 6]);
  }, [i, compact]);
  useFrame(({ clock, camera, size }) => {
    if (!g.current) return;
    const t = clock.elapsedTime + i * 1.3;
    g.current.position.set(home.x + Math.sin(t * 0.4) * 0.15, home.y + Math.sin(t * 0.9) * 0.18, home.z);
    const s = (compact ? 0.72 : 1) * (hover ? 1.18 : 1);
    g.current.scale.lerp(new THREE.Vector3(s, s, s), 0.18);
    if (moon.current) moon.current.rotation.y += 0.01;
    const el = label.current[i];
    if (el) {
      tmp.set(0, -1.0, 0); g.current.localToWorld(tmp); tmp.project(camera);
      el.style.transform = `translate(-50%, 0) translate(${((tmp.x + 1) / 2) * size.width}px, ${((1 - tmp.y) / 2) * size.height}px) scale(${hover ? 1.08 : compact ? 0.85 : 1})`;
      el.style.opacity = '1';
    }
  });
  return (
    <group ref={g}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); soundFx.playHover?.(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      onClick={(e) => { e.stopPropagation(); document.body.style.cursor = ''; onGo(p); }}>
      <mesh ref={moon} material={mat}><sphereGeometry args={[0.85, 48, 36]} /></mesh>
      <mesh material={halo} scale={hover ? 1.22 : 1.1}><sphereGeometry args={[0.85, 32, 24]} /></mesh>
      <mesh material={base} position={[0, -0.78, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.42, 0.07, 12, 40]} /></mesh>
      <Float speed={3} rotationIntensity={1.2} floatIntensity={0.4}>
        <group scale={0.82}><ToyOf name={p.toy} color={p.color} /></group>
      </Float>
    </group>
  );
};

const PlanetViolet: React.FC<{ onViolet: () => void; compact: boolean }> = ({ onViolet, compact }) => {
  const spin = useRef<THREE.Group>(null);
  const happy = useRef(0);
  const tex = useMemo(() => stripeTexture(['#ff7ab8', '#a77bff', '#5fc8ff', '#5fe8c0', '#ffd84d', '#ff8fc7']), []);
  const m = useMemo(() => ({
    planet: new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.25, sheen: 0.35, sheenColor: new THREE.Color('#ffd6f5') }),
    atmo: fresnel('#ff9be0', 1.25), cloud: candy('#ffffff', { roughness: 0.6, clearcoat: 0.2, sheen: 1, sheenColor: new THREE.Color('#ffe9ff') }),
    ring: new THREE.MeshPhysicalMaterial({ color: '#ffc6ec', roughness: 0.25, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 900, clearcoat: 1, emissive: '#7a3cff', emissiveIntensity: 0.25, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
    ring2: glow('#ffd23f', 1.6),
    dome: glass('#e6f6ff'), pad: candy('#7c4dff'), tree: candy('#3ee0b5'), trunk: candy('#b9764d'), lava: glow('#ff7a3d', 2.5), cone: candy('#a66bff'),
  }), [tex]);
  useFrame((_, dt) => { if (spin.current) spin.current.rotation.y += dt * 0.12; });
  const R = 2.6;
  const onSurface = (lat: number, lon: number, h = 0) => {
    const phi = (90 - lat) * (Math.PI / 180), th = lon * (Math.PI / 180);
    const v = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)).multiplyScalar(R + h);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
    return { position: v, quaternion: q };
  };
  return (
    <group position={[0, compact ? -0.3 : -2.05, 0]} scale={compact ? 0.78 : 1}>
      <group ref={spin}>
        <mesh material={m.planet} castShadow receiveShadow><sphereGeometry args={[R, 96, 64]} /></mesh>
        {/* little world on the surface */}
        <group {...onSurface(35, 20)}><group scale={0.9}><TOYS.Rocket flame={false} /></group></group>
        <group {...onSurface(28, 140)}><mesh material={m.cone} position={[0, 0.35, 0]}><coneGeometry args={[0.5, 0.8, 24]} /></mesh><mesh material={m.lava} position={[0, 0.72, 0]}><sphereGeometry args={[0.16, 16, 12]} /></mesh></group>
        <group {...onSurface(40, 250)}><mesh material={m.trunk} position={[0, 0.3, 0]}><capsuleGeometry args={[0.07, 0.4, 4, 8]} /></mesh><mesh material={m.tree} position={[0, 0.75, 0]}><sphereGeometry args={[0.35, 20, 16]} /></mesh></group>
        <group {...onSurface(10, 320)}><mesh material={m.dome} position={[0, 0, 0]}><sphereGeometry args={[0.55, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh><group position={[0, 0.28, 0]} scale={0.6}><TOYS.Flask liquid="#ff5fa2" /></group></group>
        <group {...onSurface(-15, 80)}><group position={[0, 0.3, 0]} scale={0.8}><TOYS.Crystal color="#46c2ff" /></group></group>
        <group {...onSurface(-10, 200)}><group position={[0, 0.3, 0]} scale={0.8}><TOYS.Crystal color="#ffd23f" /></group></group>
      </group>
      <mesh material={m.atmo} scale={1.13}><sphereGeometry args={[R, 64, 48]} /></mesh>
      <group rotation={[Math.PI / 2 - 0.5, 0.22, 0]}>
        <mesh material={m.ring}><ringGeometry args={[R * 1.32, R * 1.72, 128]} /></mesh>
        <mesh material={m.ring2}><ringGeometry args={[R * 1.78, R * 1.8, 128]} /></mesh>
      </group>
      <Clouds R={R} mat={m.cloud} />
      {/* Violet sits on top of her planet, legs dangling over the front, and waves */}
      <group position={[0, Math.cos(0.32) * R - 0.04, Math.sin(0.32) * R]} rotation={[0.32, 0, 0]} scale={1.05}>
        <Scientist look={VIOLET_LOOK} wave sit happy={happy}
          onClick={(e: any) => { e.stopPropagation(); happy.current++; onViolet(); }}
          onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { document.body.style.cursor = ''; }} />
      </group>
    </group>
  );
};

const CameraRig: React.FC<{ compact: boolean }> = ({ compact }) => {
  const { camera } = useThree();
  const target = useMemo(() => new THREE.Vector3(0, compact ? 0.1 : 0.4, 0), [compact]);
  useFrame(({ pointer }) => {
    const base = compact ? new THREE.Vector3(0, 1.5, 15.5) : new THREE.Vector3(0, 1.6, 15);
    camera.position.lerp(base.add(new THREE.Vector3(pointer.x * 1.4, pointer.y * 0.8, 0)), 0.04);
    camera.lookAt(target);
  });
  return null;
};

export default function HeroScene({ onGo, onViolet }: { onGo: (p: Portal) => void; onViolet: () => void }) {
  const [floaters, setFloaters] = useState<Floater[]>(() => Array.from({ length: 12 }, (_, i) => randomFloater(i)));
  const [bursts, setBursts] = useState<{ id: number; at: THREE.Vector3; color: string }[]>([]);
  const compact = typeof window !== 'undefined' && window.innerWidth < 760;
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const pop = (f: Floater, at: THREE.Vector3) => {
    soundFx.playPop?.(0.8 + Math.random() * 0.8);
    setBursts((b) => [...b, { id: f.id, at, color: f.color }]);
    setFloaters((fl) => fl.map((x) => (x.id === f.id ? randomFloater() : x)));
  };
  return (
    <div className="relative w-full h-full">
    <Canvas shadows dpr={[1, 1.75]} gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} camera={{ position: [0, 1.6, 15], fov: compact ? 52 : 38 }}>
      <AdaptiveDpr pixelated />
      <CameraRig compact={compact} />
      <ambientLight intensity={0.25} />
      <hemisphereLight args={['#ffe9ff', '#3b1a8a', 0.55]} />
      <directionalLight position={[5, 9, 6]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} color="#fff1e0" />
      <pointLight position={[-7, 2, 3]} intensity={60} color="#ff5fa2" distance={18} />
      <pointLight position={[7, -1, 3]} intensity={60} color="#46c2ff" distance={18} />
      <pointLight position={[0, 2.4, 5.5]} intensity={22} distance={8.5} color="#fff0e2" />
      <Suspense fallback={null}>
        <Environment resolution={256} frames={1}>
          <Lightformer intensity={1.4} color="#ffffff" position={[0, 5, -5]} scale={[12, 3, 1]} />
          <Lightformer intensity={1.6} color="#ffb3dd" position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} />
          <Lightformer intensity={1.6} color="#a8e6ff" position={[6, 1, 2]} rotation-y={-Math.PI / 2} scale={[8, 4, 1]} />
          <Lightformer intensity={1} color="#c9b3ff" position={[0, -4, 3]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
        </Environment>
        <PlanetViolet onViolet={onViolet} compact={compact} />
        {PORTALS.map((p, i) => <PortalMoon key={p.path} p={p} i={i} n={PORTALS.length} onGo={onGo} compact={compact} label={labels} />)}
        {!compact && floaters.map((f) => <FloatingToy key={f.id} f={f} onPop={pop} />)}
        {compact && floaters.slice(0, 5).map((f) => <FloatingToy key={f.id} f={{ ...f, pos: new THREE.Vector3(f.pos.x * 0.4, f.pos.y + 3, f.pos.z - 4) }} onPop={pop} />)}
        {bursts.map((b) => <Burst key={b.id} at={b.at} color={b.color} onDone={() => setBursts((x) => x.filter((y) => y.id !== b.id))} />)}
        <Sparkles count={70} scale={[22, 12, 10]} size={3} speed={0.35} color="#fff1b8" />
        <ContactShadows position={[0, -4.2, 0]} opacity={0.35} scale={14} blur={2.8} far={5} color="#2a0d66" />
      </Suspense>
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.7} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette eskil={false} offset={0.25} darkness={0.55} />
      </EffectComposer>
    </Canvas>
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
      {PORTALS.map((p, i) => (
        <div key={p.path} ref={(el) => { labels.current[i] = el; }} className="absolute left-0 top-0 text-center whitespace-nowrap transition-opacity duration-500" style={{ opacity: 0 }}>
          <div className="font-display text-[15px] text-white px-3 py-1 rounded-full" style={{ background: p.color, boxShadow: `0 4px 0 rgba(0,0,0,.25), 0 8px 20px -6px ${p.color}` }}>{p.label}</div>
          <div className="text-[11px] font-semibold text-white/80 mt-1">{p.sub}</div>
        </div>
      ))}
    </div>
    </div>
  );
}
