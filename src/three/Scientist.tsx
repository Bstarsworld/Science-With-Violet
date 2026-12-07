// A chibi 3D scientist built from soft shapes. Used for Violet, the scientist creator and the player.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import type { Look } from '../store/progress';

export const VIOLET_LOOK: Look = {
  name: 'Violet', skin: '#d49b6a', hair: '#22130c', hairStyle: 'puffs', coat: '#ffffff', shirt: '#ff5fa2',
  goggles: 'lab', hat: 'none', pet: 'none',
};

const soft = (color: string, rough = 0.55, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: rough, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff'), ...extra });

type Props = {
  look: Look;
  walk?: React.MutableRefObject<number>; // 0..1 walking speed, read every frame
  wave?: boolean;
  happy?: React.MutableRefObject<number>; // bump this to make them jump for joy
  onClick?: (e: any) => void;
  onPointerOver?: (e: any) => void;
  onPointerOut?: (e: any) => void;
} & Omit<ThreeElements['group'], 'onClick' | 'onPointerOver' | 'onPointerOut'>;

export const Scientist: React.FC<Props> = ({ look, walk, wave, happy, ...group }) => {
  const m = useMemo(() => ({
    skin: soft(look.skin, 0.6),
    hair: soft(look.hair, 0.85),
    coat: soft(look.coat, 0.6),
    shirt: soft(look.shirt, 0.5),
    pants: soft('#3a2a78', 0.7),
    shoe: soft('#ffffff', 0.3, { clearcoat: 1, clearcoatRoughness: 0.15 }),
    sole: soft('#ff5fa2', 0.4),
    eye: new THREE.MeshPhysicalMaterial({ color: '#1a0f0a', roughness: 0.15, clearcoat: 1 }),
    white: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    cheek: new THREE.MeshBasicMaterial({ color: '#ff6b8f', transparent: true, opacity: 0.45, depthWrite: false }),
    mouth: new THREE.MeshBasicMaterial({ color: '#a3194f' }),
    lens: new THREE.MeshPhysicalMaterial({ color: '#b6ecff', roughness: 0.05, transmission: 0.6, thickness: 0.2, transparent: true, opacity: 0.55, clearcoat: 1 }),
    rim: soft(look.goggles === 'star' ? '#ffd23f' : '#ff5fa2', 0.3, { clearcoat: 1 }),
    band: soft('#2a1166', 0.6),
    hat: soft(look.hat === 'crown' ? '#ffd23f' : look.hat === 'helmet' ? '#ffffff' : look.hat === 'cap' ? '#46c2ff' : '#ff5fa2', 0.35, { clearcoat: look.hat === 'crown' ? 1 : 0.3, metalness: look.hat === 'crown' ? 0.6 : 0 }),
    button: soft('#c9b3ff', 0.3, { clearcoat: 1 }),
  }), [look]);

  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const t0 = useRef(Math.random() * 10);
  const phase = useRef(0);
  const jump = useRef(0);
  const lastHappy = useRef(0);

  useFrame((_, dt) => {
    const t = (t0.current += dt);
    const s = walk ? walk.current : 0;
    phase.current += dt * (4 + s * 7);
    const sw = Math.sin(phase.current) * s;
    if (happy && happy.current !== lastHappy.current) { lastHappy.current = happy.current; jump.current = 1; }
    jump.current = Math.max(0, jump.current - dt * 1.6);
    const j = Math.sin(jump.current * Math.PI) * 0.6;
    if (body.current) {
      body.current.position.y = Math.abs(Math.sin(phase.current)) * 0.08 * s + Math.sin(t * 2) * 0.02 * (1 - s) + j;
      body.current.rotation.z = Math.sin(phase.current) * 0.04 * s;
    }
    if (legL.current && legR.current) { legL.current.rotation.x = sw * 0.7; legR.current.rotation.x = -sw * 0.7; }
    if (armL.current) { armL.current.rotation.x = -sw * 0.8; armL.current.rotation.z = 0.12 + j * 1.5; }
    if (armR.current) {
      if (wave && s < 0.1) { armR.current.rotation.z = -2.3 + Math.sin(t * 7) * 0.35; armR.current.rotation.x = 0; }
      else { armR.current.rotation.x = sw * 0.8; armR.current.rotation.z = -0.12 - j * 1.5; }
    }
    if (head.current) { head.current.rotation.y = Math.sin(t * 0.7) * 0.12 * (1 - s); head.current.rotation.z = Math.sin(t * 1.3) * 0.04; }
    if (eyes.current) { const blink = (t % 3.6) < 0.12 ? 0.1 : 1; eyes.current.scale.y = blink; }
  });

  const hair = HAIR[look.hairStyle] || HAIR.puffs;
  const coatLong = useMemo(() => new THREE.CylinderGeometry(0.4, 0.58, 0.95, 28, 1, false), []);

  return (
    <group ref={root} {...group}>
      <group ref={body}>
        {/* legs */}
        {[-1, 1].map((sx) => (
          <group key={sx} ref={sx < 0 ? legL : legR} position={[sx * 0.2, 0.62, 0]}>
            <mesh material={m.pants} position={[0, -0.27, 0]} castShadow><capsuleGeometry args={[0.13, 0.32, 6, 14]} /></mesh>
            <mesh material={m.shoe} position={[0, -0.56, 0.07]} scale={[1, 0.7, 1.35]} castShadow><sphereGeometry args={[0.17, 20, 16]} /></mesh>
            <mesh material={m.sole} position={[0, -0.63, 0.07]} scale={[1.02, 0.25, 1.38]}><sphereGeometry args={[0.17, 20, 10]} /></mesh>
          </group>
        ))}
        {/* lab coat + shirt */}
        <mesh geometry={coatLong} material={m.coat} position={[0, 1.02, 0]} castShadow />
        <mesh material={m.shirt} position={[0, 1.3, 0.3]} rotation={[0.25, 0, 0]} scale={[1, 1.25, 0.5]}><coneGeometry args={[0.2, 0.42, 3]} /></mesh>
        {[0.98, 0.78].map((y) => <mesh key={y} material={m.button} position={[0, y, 0.47]}><sphereGeometry args={[0.045, 12, 10]} /></mesh>)}
        <mesh material={m.coat} position={[0.27, 0.82, 0.44]} rotation={[0.25, 0.4, 0]} scale={[1, 0.8, 0.25]}><boxGeometry args={[0.2, 0.18, 0.1]} /></mesh>
        <mesh material={m.rim} position={[0.27, 0.93, 0.45]} rotation={[0.25, 0.4, 0]}><capsuleGeometry args={[0.015, 0.12, 4, 8]} /></mesh>
        {/* arms */}
        {[-1, 1].map((sx) => (
          <group key={sx} ref={sx < 0 ? armL : armR} position={[sx * 0.46, 1.38, 0]}>
            <mesh material={m.coat} position={[sx * 0.04, -0.27, 0]} castShadow><capsuleGeometry args={[0.12, 0.36, 6, 14]} /></mesh>
            <mesh material={m.skin} position={[sx * 0.05, -0.56, 0]}><sphereGeometry args={[0.12, 16, 14]} /></mesh>
          </group>
        ))}
        {/* head */}
        <group ref={head} position={[0, 1.95, 0]}>
          <mesh material={m.skin} castShadow><sphereGeometry args={[0.58, 40, 32]} /></mesh>
          {[-1, 1].map((sx) => <mesh key={sx} material={m.skin} position={[sx * 0.56, -0.02, 0]} scale={[0.5, 1, 0.8]}><sphereGeometry args={[0.15, 16, 12]} /></mesh>)}
          <group ref={eyes} position={[0, 0.02, 0]}>
            {[-1, 1].map((sx) => (
              <group key={sx} position={[sx * 0.2, 0, 0.5]}>
                <mesh material={m.eye} scale={[1, 1.25, 0.6]}><sphereGeometry args={[0.1, 20, 16]} /></mesh>
                <mesh material={m.white} position={[0.035, 0.05, 0.06]}><sphereGeometry args={[0.032, 10, 8]} /></mesh>
              </group>
            ))}
          </group>
          {[-1, 1].map((sx) => <mesh key={sx} material={m.cheek} position={[sx * 0.33, -0.15, 0.47]} rotation={[0, sx * 0.55, 0]}><circleGeometry args={[0.085, 20]} /></mesh>)}
          <mesh material={m.mouth} position={[0, -0.2, 0.53]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.09, 0.022, 8, 20, Math.PI]} /></mesh>
          <mesh material={m.skin} position={[0, -0.07, 0.58]}><sphereGeometry args={[0.045, 12, 10]} /></mesh>
          {/* hair */}
          {hair.map(([x, y, z, r, sy = 1], i) => (
            <mesh key={i} material={m.hair} position={[x, y, z]} scale={[1, sy, 1]} castShadow><sphereGeometry args={[r, 20, 16]} /></mesh>
          ))}
          {/* goggles */}
          {look.goggles !== 'none' && (
            <group position={look.goggles === 'lab' ? [0, 0.3, 0.12] : [0, 0.02, 0.06]} rotation={look.goggles === 'lab' ? [-0.35, 0, 0] : [0, 0, 0]}>
              {[-1, 1].map((sx) => (
                <group key={sx} position={[sx * 0.2, 0, 0.5]}>
                  <mesh material={m.rim}><torusGeometry args={[0.135, 0.035, 12, 28]} /></mesh>
                  <mesh material={m.lens}><circleGeometry args={[0.13, 24]} /></mesh>
                </group>
              ))}
              <mesh material={m.rim} position={[0, 0, 0.53]}><boxGeometry args={[0.12, 0.035, 0.035]} /></mesh>
              {look.goggles === 'lab' && <mesh material={m.band} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}><torusGeometry args={[0.56, 0.04, 8, 40]} /></mesh>}
            </group>
          )}
          {/* hats */}
          {look.hat === 'beanie' && (<group position={[0, 0.38, -0.02]}><mesh material={m.hat} scale={[1, 0.75, 1]}><sphereGeometry args={[0.56, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh><mesh material={m.white} position={[0, 0.46, 0]}><sphereGeometry args={[0.12, 14, 12]} /></mesh></group>)}
          {look.hat === 'cap' && (<group position={[0, 0.35, 0]}><mesh material={m.hat} scale={[1, 0.62, 1]}><sphereGeometry args={[0.58, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh><mesh material={m.hat} position={[0, 0.02, 0.55]} scale={[1, 0.12, 0.9]}><cylinderGeometry args={[0.35, 0.35, 0.2, 24, 1, false, -Math.PI / 2, Math.PI]} /></mesh></group>)}
          {look.hat === 'helmet' && (<group><mesh material={m.lens} scale={1.25}><sphereGeometry args={[0.6, 32, 24]} /></mesh><mesh material={m.rim} position={[0, -0.6, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.5, 0.07, 10, 32]} /></mesh></group>)}
          {look.hat === 'crown' && (<group position={[0, 0.5, 0]}><mesh material={m.hat}><cylinderGeometry args={[0.34, 0.34, 0.18, 6, 1, true]} /></mesh>{[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} material={m.hat} position={[Math.cos(k * 1.047) * 0.34, 0.16, Math.sin(k * 1.047) * 0.34]}><coneGeometry args={[0.07, 0.18, 4]} /></mesh>)}</group>)}
        </group>
      </group>
      {look.pet !== 'none' && <Pet kind={look.pet} />}
    </group>
  );
};

// [x, y, z, radius, scaleY] relative to the head center
type H = [number, number, number, number, number?];
const HAIR: Record<Look['hairStyle'], H[]> = {
  puffs: [[0, 0.42, -0.08, 0.5], [-0.42, 0.25, -0.05, 0.36], [0.42, 0.25, -0.05, 0.36], [0, 0.12, -0.42, 0.46], [-0.36, -0.08, -0.3, 0.32], [0.36, -0.08, -0.3, 0.32], [-0.48, -0.25, -0.05, 0.25], [0.48, -0.25, -0.05, 0.25], [-0.22, 0.5, 0.18, 0.26], [0.22, 0.5, 0.18, 0.26]],
  curls: [[0, 0.38, -0.05, 0.42], [-0.35, 0.3, 0.05, 0.25], [0.35, 0.3, 0.05, 0.25], [-0.15, 0.48, 0.25, 0.2], [0.15, 0.48, 0.25, 0.2], [0, 0.15, -0.4, 0.38], [-0.4, 0.05, -0.25, 0.24], [0.4, 0.05, -0.25, 0.24]],
  bob: [[0, 0.12, -0.06, 0.64, 0.95], [-0.42, -0.2, 0.02, 0.28, 1.3], [0.42, -0.2, 0.02, 0.28, 1.3], [0, 0.35, 0.28, 0.36, 0.45]],
  spiky: [[0, 0.3, -0.05, 0.56, 0.7], [-0.25, 0.62, 0.1, 0.16, 1.8], [0, 0.7, 0.05, 0.17, 1.9], [0.25, 0.62, 0.1, 0.16, 1.8], [0.12, 0.6, -0.25, 0.16, 1.7], [-0.12, 0.6, -0.25, 0.16, 1.7]],
  bun: [[0, 0.2, -0.06, 0.6, 0.85], [0, 0.72, -0.18, 0.28], [0, 0.4, 0.3, 0.33, 0.45]],
  buzz: [[0, 0.12, -0.04, 0.6, 0.92]],
};

const Pet: React.FC<{ kind: Look['pet'] }> = ({ kind }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!g.current) return;
    if (kind === 'robot' || kind === 'alien') { g.current.position.y = 1.9 + Math.sin(t * 2.2) * 0.12; g.current.rotation.y = Math.sin(t) * 0.4; }
    else { g.current.position.y = Math.abs(Math.sin(t * 3)) * 0.12; }
  });
  const c = {
    robot: soft('#e8e4ff', 0.25, { clearcoat: 1, metalness: 0.2 }),
    dino: soft('#3ee0b5', 0.5),
    cat: soft('#ffb35c', 0.7),
    alien: soft('#9dff6b', 0.4, { clearcoat: 1 }),
  }[kind as 'robot'];
  const glow = new THREE.MeshBasicMaterial({ color: kind === 'robot' ? '#46c2ff' : '#1a0f0a' });
  return (
    <group ref={g} position={[0.95, 0, 0.25]} scale={0.55}>
      {kind === 'robot' && (<>
        <mesh material={c}><sphereGeometry args={[0.5, 32, 24]} /></mesh>
        <mesh material={glow} position={[-0.16, 0.05, 0.45]} scale={[1, 1.4, 0.5]}><sphereGeometry args={[0.08, 12, 10]} /></mesh>
        <mesh material={glow} position={[0.16, 0.05, 0.45]} scale={[1, 1.4, 0.5]}><sphereGeometry args={[0.08, 12, 10]} /></mesh>
        <mesh material={c} position={[0, 0.6, 0]}><cylinderGeometry args={[0.02, 0.02, 0.25]} /></mesh>
        <mesh material={new THREE.MeshBasicMaterial({ color: '#ff5fa2' })} position={[0, 0.75, 0]}><sphereGeometry args={[0.08, 12, 10]} /></mesh>
      </>)}
      {kind === 'alien' && (<>
        <mesh material={c} scale={[1, 0.85, 1]}><sphereGeometry args={[0.5, 32, 24]} /></mesh>
        <mesh material={new THREE.MeshBasicMaterial({ color: '#1a0f0a' })} position={[0, 0.08, 0.44]} scale={[1, 1.3, 0.4]}><sphereGeometry args={[0.15, 14, 12]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={c} position={[s * 0.25, 0.6, 0]} rotation={[0, 0, -s * 0.4]}><capsuleGeometry args={[0.03, 0.3, 4, 8]} /></mesh>)}
      </>)}
      {kind === 'dino' && (<>
        <mesh material={c} position={[0, 0.55, 0]} scale={[1, 0.9, 1.3]}><sphereGeometry args={[0.45, 28, 20]} /></mesh>
        <mesh material={c} position={[0, 1.05, 0.35]}><sphereGeometry args={[0.32, 24, 18]} /></mesh>
        <mesh material={c} position={[0, 0.55, -0.6]} rotation={[-1.2, 0, 0]}><coneGeometry args={[0.2, 0.6, 16]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={glow} position={[s * 0.13, 1.12, 0.62]}><sphereGeometry args={[0.05, 10, 8]} /></mesh>)}
        {[0.9, 0.65, 0.35].map((z, i) => <mesh key={i} material={soft('#ffd23f', 0.4)} position={[0, 1.0 - i * 0.08, z - 0.6]}><coneGeometry args={[0.09, 0.2, 4]} /></mesh>)}
      </>)}
      {kind === 'cat' && (<>
        <mesh material={c} position={[0, 0.45, 0]} scale={[1, 0.85, 1.3]}><sphereGeometry args={[0.4, 28, 20]} /></mesh>
        <mesh material={c} position={[0, 0.95, 0.3]}><sphereGeometry args={[0.33, 24, 18]} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} material={c} position={[s * 0.18, 1.25, 0.28]}><coneGeometry args={[0.1, 0.2, 4]} /></mesh>)}
        {[-1, 1].map((s) => <mesh key={s} material={glow} position={[s * 0.12, 1.0, 0.6]}><sphereGeometry args={[0.045, 10, 8]} /></mesh>)}
        <mesh material={c} position={[0, 0.7, -0.55]} rotation={[-0.6, 0, 0]}><capsuleGeometry args={[0.06, 0.5, 4, 8]} /></mesh>
      </>)}
    </group>
  );
};
