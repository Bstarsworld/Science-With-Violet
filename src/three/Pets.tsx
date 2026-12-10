// Space pets that travel with you, and the outfits they wear. Simple toy shapes, cheap to draw.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { PETS, outfitById, type PetKind } from '../data/shop';

const mat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...extra });
const dark = new THREE.MeshBasicMaterial({ color: '#1a0f0a' });
const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });

const Eyes: React.FC<{ y: number; z: number; gap?: number; r?: number }> = ({ y, z, gap = 0.14, r = 0.07 }) => (
  <>{[-1, 1].map((s) => (
    <group key={s} position={[s * gap, y, z]}>
      <mesh material={dark}><sphereGeometry args={[r, 12, 10]} /></mesh>
      <mesh material={shine} position={[r * 0.35, r * 0.35, r * 0.7]}><sphereGeometry args={[r * 0.3, 8, 6]} /></mesh>
    </group>
  ))}</>
);

/** a pet, about 1 unit tall, looking toward +z */
export const PetModel: React.FC<{ kind: PetKind; outfit?: string | null }> = ({ kind, outfit }) => {
  const pet = PETS.find((p) => p.id === kind)!;
  const m = useMemo(() => ({ body: mat(pet.color, kind === 'robo' ? { metalness: 0.3, roughness: 0.25 } : {}), glow: new THREE.MeshStandardMaterial({ color: pet.color, emissive: pet.color, emissiveIntensity: 1.6, toneMapped: false }), pink: mat('#ff9ad0'), white: mat('#ffffff') }), [pet.color, kind]);
  const tail = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (tail.current) tail.current.rotation.z = Math.sin(clock.elapsedTime * 6) * 0.15; });
  let head = 0.9; // where hats sit
  let body: React.ReactNode;
  switch (kind) {
    case 'robo': head = 1.0; body = (<>
      <mesh material={m.body} position={[0, 0.5, 0]}><sphereGeometry args={[0.45, 24, 18]} /></mesh>
      <mesh material={new THREE.MeshBasicMaterial({ color: '#46c2ff' })} position={[0, 0.55, 0.38]} scale={[1, 0.6, 0.3]}><sphereGeometry args={[0.28, 16, 12]} /></mesh>
      <Eyes y={0.56} z={0.46} gap={0.11} r={0.05} />
      <mesh material={m.body} position={[0, 0.98, 0]}><cylinderGeometry args={[0.02, 0.02, 0.2]} /></mesh>
      <mesh material={m.pink} position={[0, 1.1, 0]}><sphereGeometry args={[0.07, 10, 8]} /></mesh>
    </>); break;
    case 'blip': head = 0.85; body = (<>
      <mesh material={m.body} position={[0, 0.45, 0]} scale={[1, 0.9, 1]}><sphereGeometry args={[0.42, 24, 18]} /></mesh>
      <mesh material={dark} position={[0, 0.5, 0.36]} scale={[1, 1.3, 0.4]}><sphereGeometry args={[0.13, 14, 12]} /></mesh>
      {[-1, 1].map((s) => <group key={s} position={[s * 0.2, 0.82, 0]} rotation={[0, 0, -s * 0.4]}><mesh material={m.body} position={[0, 0.15, 0]}><cylinderGeometry args={[0.025, 0.025, 0.3]} /></mesh><mesh material={m.glow} position={[0, 0.32, 0]}><sphereGeometry args={[0.06, 10, 8]} /></mesh></group>)}
    </>); break;
    case 'bunny': head = 1.0; body = (<>
      <mesh material={m.body} position={[0, 0.35, 0]} scale={[1, 0.9, 1.1]}><sphereGeometry args={[0.35, 20, 16]} /></mesh>
      <mesh material={m.body} position={[0, 0.75, 0.12]}><sphereGeometry args={[0.27, 20, 16]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.body} position={[s * 0.1, 1.1, 0.08]} rotation={[0, 0, -s * 0.15]} scale={[0.5, 1.5, 0.4]}><sphereGeometry args={[0.14, 12, 10]} /></mesh>)}
      <Eyes y={0.8} z={0.36} gap={0.1} r={0.045} />
      <mesh material={m.pink} position={[0, 0.72, 0.38]}><sphereGeometry args={[0.035, 8, 6]} /></mesh>
    </>); break;
    case 'rocky': head = 0.95; body = (<>
      <mesh material={m.body} position={[0, 0.45, 0]} scale={[1, 0.8, 1.3]}><sphereGeometry args={[0.35, 20, 16]} /></mesh>
      <mesh material={m.body} position={[0, 0.78, 0.3]}><sphereGeometry args={[0.25, 20, 16]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={mat('#8a3a22')} position={[s * 0.2, 0.85, 0.25]} rotation={[0, 0, s * 0.6]} scale={[0.4, 1, 0.6]}><sphereGeometry args={[0.13, 10, 8]} /></mesh>)}
      <Eyes y={0.82} z={0.5} gap={0.09} r={0.045} />
      {[-1, 1].flatMap((a) => [-1, 1].map((b) => <mesh key={`${a}${b}`} material={dark} position={[a * 0.25, 0.12, b * 0.25]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.11, 0.11, 0.08, 12]} /></mesh>))}
      <group ref={tail} position={[0, 0.55, -0.4]}><mesh material={m.body} rotation={[-0.8, 0, 0]}><capsuleGeometry args={[0.04, 0.22, 4, 8]} /></mesh></group>
    </>); break;
    case 'waterbear': head = 0.85; body = (<>
      <mesh material={m.body} position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.3, 0.45, 8, 16]} /></mesh>
      {[-0.25, 0, 0.25].flatMap((z) => [-1, 1].map((s) => <mesh key={`${z}${s}`} material={m.body} position={[s * 0.28, 0.18, z]}><sphereGeometry args={[0.1, 10, 8]} /></mesh>))}
      <Eyes y={0.55} z={0.6} gap={0.1} r={0.04} />
      <mesh material={m.pink} position={[0, 0.42, 0.66]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.05, 0.02, 6, 12]} /></mesh>
    </>); break;
    case 'jelly': head = 0.95; body = (<>
      <mesh material={new THREE.MeshStandardMaterial({ color: pet.color, transparent: true, opacity: 0.85, emissive: pet.color, emissiveIntensity: 0.4 })} position={[0, 0.65, 0]} scale={[1, 0.75, 1]}><sphereGeometry args={[0.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      {Array.from({ length: 6 }).map((_, i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} material={m.glow} position={[Math.cos(a) * 0.22, 0.35, Math.sin(a) * 0.22]}><capsuleGeometry args={[0.025, 0.4, 4, 6]} /></mesh>; })}
      <Eyes y={0.78} z={0.3} gap={0.1} r={0.045} />
    </>); break;
    case 'ringcat': head = 1.05; body = (<>
      <mesh material={m.body} position={[0, 0.4, 0]} scale={[1, 0.85, 1.2]}><sphereGeometry args={[0.33, 20, 16]} /></mesh>
      <mesh material={m.body} position={[0, 0.82, 0.2]}><sphereGeometry args={[0.27, 20, 16]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.body} position={[s * 0.15, 1.08, 0.18]}><coneGeometry args={[0.08, 0.18, 4]} /></mesh>)}
      <Eyes y={0.86} z={0.44} gap={0.1} r={0.045} />
      <mesh material={m.glow} position={[0, 0.82, 0.2]} rotation={[1.2, 0, 0.2]}><torusGeometry args={[0.42, 0.03, 8, 32]} /></mesh>
      <group ref={tail} position={[0, 0.5, -0.35]}><mesh material={m.body} rotation={[-0.6, 0, 0]}><capsuleGeometry args={[0.05, 0.4, 4, 8]} /></mesh></group>
    </>); break;
    case 'comet': head = 0.85; body = (<>
      <mesh material={m.white} position={[0, 0.5, 0]}><icosahedronGeometry args={[0.35, 1]} /></mesh>
      <Eyes y={0.55} z={0.3} gap={0.1} r={0.05} />
      {[0, 1, 2].map((i) => <mesh key={i} material={new THREE.MeshBasicMaterial({ color: pet.color, transparent: true, opacity: 0.55 - i * 0.15, toneMapped: false, depthWrite: false })} position={[0, 0.5, -0.4 - i * 0.3]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.3 - i * 0.06, 0.5, 12, 1, true]} /></mesh>)}
    </>); break;
    case 'owl': head = 1.05; body = (<>
      <mesh material={m.body} position={[0, 0.5, 0]} scale={[1, 1.15, 0.9]}><sphereGeometry args={[0.38, 20, 16]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.white} position={[s * 0.14, 0.7, 0.28]}><sphereGeometry args={[0.12, 14, 12]} /></mesh>)}
      <Eyes y={0.7} z={0.38} gap={0.14} r={0.06} />
      <mesh material={mat('#ffb23f')} position={[0, 0.58, 0.38]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.05, 0.1, 4]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.glow} position={[s * 0.38, 0.5, 0]} scale={[0.3, 1, 0.8]}><sphereGeometry args={[0.25, 12, 10]} /></mesh>)}
    </>); break;
    case 'starfish': head = 0.95; body = (<>
      <mesh material={m.glow} position={[0, 0.55, 0]}><octahedronGeometry args={[0.38, 0]} /></mesh>
      <mesh material={m.glow} position={[0, 0.55, 0]} rotation={[0, Math.PI / 4, Math.PI / 4]}><octahedronGeometry args={[0.32, 0]} /></mesh>
      <Eyes y={0.6} z={0.3} gap={0.09} r={0.045} />
    </>); break;
  }
  return <group>{body}<Outfit id={outfit} y={head} /></group>;
};

const Outfit: React.FC<{ id?: string | null; y: number }> = ({ id, y }) => {
  const o = id ? outfitById(id) : null;
  const m = useMemo(() => (o ? new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.4, metalness: o.kind === 'crown' ? 0.6 : 0 }) : null), [o]);
  if (!o || !m) return null;
  switch (o.kind) {
    case 'party': return <mesh material={m} position={[0, y + 0.15, 0]}><coneGeometry args={[0.14, 0.32, 16]} /></mesh>;
    case 'hat': return <group position={[0, y, 0]}><mesh material={m}><sphereGeometry args={[0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh><mesh material={m} position={[0, 0, 0.16]} scale={[1, 0.15, 0.8]}><sphereGeometry args={[0.16, 12, 6]} /></mesh></group>;
    case 'crown': return <group position={[0, y + 0.06, 0]}><mesh material={m}><cylinderGeometry args={[0.17, 0.17, 0.1, 16, 1, true]} /></mesh>{[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return <mesh key={i} material={m} position={[Math.sin(a) * 0.17, 0.1, Math.cos(a) * 0.17]}><coneGeometry args={[0.04, 0.12, 4]} /></mesh>; })}</group>;
    case 'bow': return <group position={[0.12, y - 0.02, 0.1]}>{[-1, 1].map((s) => <mesh key={s} material={m} position={[s * 0.08, 0, 0]} rotation={[0, 0, s * 0.5]} scale={[1, 0.6, 0.4]}><coneGeometry args={[0.08, 0.16, 4]} /></mesh>)}</group>;
    case 'scarf': return <mesh material={m} position={[0, y - 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.28, 0.06, 8, 20]} /></mesh>;
    case 'cape': return <mesh material={m} position={[0, y - 0.45, -0.32]} rotation={[0.2, 0, 0]}><planeGeometry args={[0.5, 0.55]} /></mesh>;
    case 'shades': return <group position={[0, y - 0.3, 0.42]}>{[-1, 1].map((s) => <mesh key={s} material={m} position={[s * 0.1, 0, 0]}><boxGeometry args={[0.14, 0.07, 0.02]} /></mesh>)}</group>;
    case 'antenna': return <group position={[0, y, 0]}>{[-1, 1].map((s) => <group key={s} rotation={[0, 0, -s * 0.35]}><mesh material={m} position={[0, 0.12, 0]}><cylinderGeometry args={[0.015, 0.015, 0.24]} /></mesh><mesh material={new THREE.MeshBasicMaterial({ color: o.color, toneMapped: false })} position={[0, 0.26, 0]}><sphereGeometry args={[0.05, 10, 8]} /></mesh></group>)}</group>;
    case 'helmet': return <mesh position={[0, y - 0.35, 0]}><sphereGeometry args={[0.58, 24, 16]} /><meshStandardMaterial color={o.color} transparent opacity={0.25} roughness={0.05} depthWrite={false} /></mesh>;
  }
  return null;
};

/** a pet that floats along next to whatever it's attached to, bobbing a little */
export const FloatingPet: React.FC<{ kind: PetKind; outfit?: string | null; position?: [number, number, number]; scale?: number }> = ({ kind, outfit, position = [1.2, 0.6, 0], scale = 0.6 }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { const t = clock.elapsedTime; if (g.current) { g.current.position.y = position[1] + Math.sin(t * 2.4) * 0.12; g.current.rotation.y = Math.sin(t * 0.8) * 0.5; } });
  return <group ref={g} position={position} scale={scale}><PetModel kind={kind} outfit={outfit} /></group>;
};
