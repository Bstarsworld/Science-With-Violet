// A toy rocket built from a recipe (shape + colors + extras). About 2.2 units tall, pointing up +Y, centered on its body.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { candy, glass, glow } from './Toys';
import type { RocketSpec } from '../data/galaxy';

const RAINBOW = ['#ff5f5f', '#ffb23f', '#ffd23f', '#3ee0b5', '#46c2ff', '#b07cff'];

function finGeo(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(w, -h * 0.55); s.quadraticCurveTo(w * 1.08, -h * 0.95, w * 0.8, -h); s.lineTo(0, -h * 0.72); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 });
  g.translate(0, 0, -0.03);
  return g;
}

export const Flame: React.FC<{ color: string; size?: number; power?: React.MutableRefObject<number> }> = ({ color, size = 1, power }) => {
  const g = useRef<THREE.Group>(null);
  const m = useMemo(() => ({ outer: glow(color, 3), inner: glow('#fff6d6', 4) }), [color]);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const p = power ? power.current : 1;
    g.current.visible = p > 0.02;
    g.current.scale.set(0.8 + p * 0.25, (0.7 + p * 0.8) * (1 + Math.sin(clock.elapsedTime * 34) * 0.12), 0.8 + p * 0.25);
  });
  return (
    <group ref={g} scale={size}>
      <mesh material={m.outer} position={[0, -0.32, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.2, 0.65, 18]} /></mesh>
      <mesh material={m.inner} position={[0, -0.24, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.11, 0.4, 14]} /></mesh>
    </group>
  );
};

export const RocketModel: React.FC<{ spec: RocketSpec; power?: React.MutableRefObject<number> }> = ({ spec, power }) =>
  spec.shape === 'saucer' ? <Saucer spec={spec} power={power} /> : <Tube spec={spec} power={power} />;

const Tube: React.FC<{ spec: RocketSpec; power?: React.MutableRefObject<number> }> = ({ spec, power }) => {
  const m = useMemo(() => ({
    body: candy(spec.body), nose: candy(spec.nose), fins: candy(spec.fins), stripe: candy(spec.stripe, { emissive: spec.stripe, emissiveIntensity: 0.15 }),
    win: glass('#8fdcff'), rim: candy('#ffd23f', { metalness: 0.4, roughness: 0.25 }), dark: candy('#3b3550', { roughness: 0.5 }),
    bottle: new THREE.MeshPhysicalMaterial({ color: spec.body, roughness: 0.05, transmission: 0.35, thickness: 0.2, transparent: true, opacity: 0.8, clearcoat: 1, emissive: spec.body, emissiveIntensity: 0.12 }),
    water: new THREE.MeshPhysicalMaterial({ color: '#46c2ff', roughness: 0.1, transmission: 0.4, emissive: '#1e90ff', emissiveIntensity: 0.25, transparent: true, opacity: 0.85 }),
    rainbow: RAINBOW.map((c) => candy(c)),
  }), [spec]);
  const fin = useMemo(() => finGeo(spec.shape === 'chunky' ? 0.5 : 0.42, spec.shape === 'chunky' ? 0.7 : 0.62), [spec.shape]);

  const chunky = spec.shape === 'chunky';
  const R = chunky ? 0.42 : 0.34;
  const body = useMemo(() => {
    if (spec.shape === 'bottle') {
      // a soda bottle, flying neck-down like Violet's real bottle rocket
      const pts = [[0.001, 0.75], [0.25, 0.72], [0.33, 0.6], [0.34, -0.15], [0.3, -0.42], [0.12, -0.62], [0.1, -0.8], [0.001, -0.8]];
      return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40);
    }
    const pts: [number, number][] = [[0.001, -0.78], [R * 0.6, -0.76], [R * 0.95, -0.6], [R, -0.2], [R, 0.35], [R * 0.93, 0.55]];
    return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40);
  }, [spec.shape, R]);
  const top = spec.shape === 'bottle' ? 0.74 : 0.55;
  const topR = spec.shape === 'bottle' ? 0.25 : R * 0.93;
  const nFins = chunky ? 4 : 3;

  return (
    <group>
      <mesh geometry={body} material={spec.shape === 'bottle' ? m.bottle : m.body} />
      {spec.shape === 'bottle' && <mesh material={m.water} position={[0, -0.47, 0]}><cylinderGeometry args={[0.27, 0.12, 0.38, 28]} /></mesh>}
      {/* nose cone */}
      <mesh material={m.nose} position={[0, top + (chunky ? 0.3 : 0.38), 0]}><coneGeometry args={[topR, chunky ? 0.6 : 0.76, 36]} /></mesh>
      <mesh material={m.rim} position={[0, top + 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[topR, 0.035, 10, 40]} /></mesh>
      {/* stripe bands */}
      {spec.extra === 'rainbow'
        ? RAINBOW.map((_, i) => <mesh key={i} material={m.rainbow[i]} position={[0, -0.32 + i * 0.1, 0]}><cylinderGeometry args={[R * 1.012, R * 1.012, 0.1, 40, 1, true]} /></mesh>)
        : spec.shape !== 'bottle' && <mesh material={m.stripe} position={[0, -0.3, 0]}><cylinderGeometry args={[R * 1.015, R * 1.015, 0.14, 40, 1, true]} /></mesh>}
      {/* porthole */}
      {spec.shape !== 'bottle' && (
        <group position={[0, 0.25, R * 0.98]}>
          <mesh material={m.rim} rotation={[0, 0, 0]}><torusGeometry args={[0.13, 0.035, 12, 32]} /></mesh>
          <mesh material={m.win} scale={[1, 1, 0.5]}><sphereGeometry args={[0.12, 20, 14]} /></mesh>
        </group>
      )}
      {/* fins */}
      {Array.from({ length: nFins }).map((_, i) => {
        const a = (i / nFins) * Math.PI * 2 + (chunky ? Math.PI / 4 : 0);
        return <mesh key={i} geometry={fin} material={m.fins} position={[Math.sin(a) * (R * 0.85), spec.shape === 'bottle' ? -0.1 : -0.25, Math.cos(a) * (R * 0.85)]} rotation={[0, a - Math.PI / 2, 0]} />;
      })}
      {/* side boosters on the chunky rockets */}
      {chunky && [-1, 1].map((s) => (
        <group key={s} position={[s * (R + 0.14), -0.35, 0]}>
          <mesh material={m.stripe}><capsuleGeometry args={[0.12, 0.42, 8, 16]} /></mesh>
          <mesh material={m.nose} position={[0, 0.36, 0]}><coneGeometry args={[0.12, 0.22, 16]} /></mesh>
          <group position={[0, -0.32, 0]} scale={0.55}><Flame color={spec.flame} power={power} /></group>
        </group>
      ))}
      {spec.extra === 'spikes' && [0.45, 0.2, -0.05, -0.3].map((y, i) => <mesh key={i} material={m.nose} position={[0, y, -R * 0.95]} rotation={[-Math.PI / 2 - 0.3, 0, 0]}><coneGeometry args={[0.08, 0.22, 10]} /></mesh>)}
      {spec.extra === 'stars' && [[0.6, 0.1], [2.2, -0.05], [4, 0.2]].map(([a, y], i) => <mesh key={i} material={m.stripe} position={[Math.sin(a) * R, y, Math.cos(a) * R]}><sphereGeometry args={[0.06, 10, 8]} /></mesh>)}
      {/* nozzle + flame */}
      <mesh material={spec.shape === 'bottle' ? m.rim : m.dark} position={[0, spec.shape === 'bottle' ? -0.86 : -0.83, 0]}><cylinderGeometry args={[spec.shape === 'bottle' ? 0.08 : 0.16, spec.shape === 'bottle' ? 0.08 : 0.22, 0.14, 20]} /></mesh>
      <group position={[0, -0.92, 0]}><Flame color={spec.flame} power={power} size={spec.shape === 'bottle' ? 0.8 : 1} /></group>
      {(spec.extra === 'sparkle' || spec.rare) && <Sparkles count={24} scale={[1.6, 2.4, 1.6]} size={5} color={spec.extra === 'rainbow' ? '#ffffff' : spec.stripe} speed={0.5} />}
    </group>
  );
};

const Saucer: React.FC<{ spec: RocketSpec; power?: React.MutableRefObject<number> }> = ({ spec, power }) => {
  const lights = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const m = useMemo(() => ({ hull: candy(spec.body, { metalness: 0.3, roughness: 0.2 }), dome: glass('#b8fff0'), ring: candy(spec.fins), light: RAINBOW.map((c) => glow(c, 3)) }), [spec]);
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
      <mesh ref={beam} position={[0, -0.75, 0]}><coneGeometry args={[0.55, 1.2, 24, 1, true]} /><meshBasicMaterial color={spec.flame} transparent opacity={0.25} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} /></mesh>
      <Sparkles count={20} scale={[2, 1.5, 2]} size={5} color={spec.flame} speed={0.5} />
    </group>
  );
};
