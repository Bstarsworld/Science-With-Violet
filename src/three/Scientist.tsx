// A chibi 3D scientist built from soft shapes. Used for Violet, the scientist creator and the player.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeElements } from '@react-three/fiber';
import type { Look } from '../store/progress';
import { HairModel, CLASSIC } from './Hair';
import { joints, type PoseState } from './poses';

// matched to the real Violet: warm brown skin, dark curls with golden-brown ends, royal blue shirt
export const VIOLET_LOOK: Look = {
  name: 'Violet', skin: '#a86c48', hair: '#2e1d0e', tips: '#8a6a3a', hairStyle: 'curlyback', coat: '#ffffff', shirt: '#2f5bd8',
  goggles: 'none', hat: 'none', pet: 'none', earrings: true, logo: true, face: 'smirk',
};

const soft = (color: string, rough = 0.55, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: rough, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff'), ...extra });

type Props = {
  look: Look;
  walk?: React.MutableRefObject<number>; // 0..1 walking speed, read every frame
  wave?: boolean;
  happy?: React.MutableRefObject<number>; // bump this to make them jump for joy
  sit?: boolean; // sitting with legs out (Violet on her planet)
  pose?: React.RefObject<PoseState>; // using something at home: sleeping, dancing, eating… (three/poses.ts)
  hand?: React.ReactNode; onBody?: React.ReactNode; onHead?: React.ReactNode; atFeet?: React.ReactNode; // things they hold or wear while doing it
  onClick?: (e: any) => void;
  onPointerOver?: (e: any) => void;
  onPointerOut?: (e: any) => void;
} & Omit<ThreeElements['group'], 'onClick' | 'onPointerOver' | 'onPointerOut'>;

export const Scientist: React.FC<Props> = ({ look, walk, wave, happy, sit, pose, hand, onBody, onHead, atFeet, ...group }) => {
  const m = useMemo(() => ({
    skin: soft(look.skin, 0.55, { sheen: 0.12 }),
    hair: soft(look.hair, 0.75, { sheen: 0.6, sheenRoughness: 0.45, sheenColor: new THREE.Color(look.tips || '#5a3a1a') }),
    brow: soft(look.hair, 0.8, { sheen: 0 }),
    stud: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, metalness: 0.3, clearcoat: 1, emissive: '#bfe9ff', emissiveIntensity: 0.5 }),
    coat: soft(look.coat, 0.6),
    shirt: soft(look.shirt, 0.5),
    pants: soft(look.pants || '#3a2a78', 0.7),
    shoe: soft(look.shoes || '#ffffff', 0.3, { clearcoat: 1, clearcoatRoughness: 0.15 }),
    sole: soft(!look.shoes ? (look.build === 'boy' ? '#46c2ff' : '#ff5fa2') : new THREE.Color(look.shoes).getHSL({ h: 0, s: 0, l: 0 }).l > 0.6 ? '#2b1a4a' : '#ffffff', 0.4),
    eye: new THREE.MeshPhysicalMaterial({ color: look.eyes || '#2a160b', roughness: 0.15, clearcoat: 1 }),
    lash: new THREE.MeshBasicMaterial({ color: '#1a0f0a' }),
    frame: soft('#2b1a4a', 0.3, { clearcoat: 1 }),
    freckle: new THREE.MeshBasicMaterial({ color: new THREE.Color(look.skin).multiplyScalar(0.62), transparent: true, opacity: 0.8, depthWrite: false }),
    tongue: new THREE.MeshBasicMaterial({ color: '#ff8aa8' }),
    white: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    cheek: new THREE.MeshBasicMaterial({ color: '#ff6b8f', transparent: true, opacity: look.face === 'smirk' ? 0.22 : 0.45, depthWrite: false }),
    mouth: new THREE.MeshBasicMaterial({ color: look.face === 'smirk' ? '#7a2a34' : '#a3194f' }),
    lens: new THREE.MeshPhysicalMaterial({ color: '#b6ecff', roughness: 0.05, transmission: 0.6, thickness: 0.2, transparent: true, opacity: 0.55, clearcoat: 1 }),
    rim: soft(look.goggles === 'star' ? '#ffd23f' : '#ff5fa2', 0.3, { clearcoat: 1 }),
    band: soft('#2a1166', 0.6),
    hat: soft(look.hat === 'crown' || look.hat === 'tiara' && !look.hatColor ? '#ffd23f' : look.hat === 'helmet' ? '#ffffff' : look.hatColor || (look.hat === 'cap' ? '#46c2ff' : look.hat === 'durag' ? '#22183a' : look.hat === 'hijab' ? '#b07cff' : '#ff5fa2'), look.hat === 'durag' ? 0.25 : 0.35, { clearcoat: look.hat === 'crown' ? 1 : look.hat === 'durag' ? 0.8 : 0.3, metalness: look.hat === 'crown' ? 0.6 : 0, side: look.hat === 'hijab' ? THREE.DoubleSide : THREE.FrontSide }),
    button: soft('#c9b3ff', 0.3, { clearcoat: 1 }),
    suit: soft('#f4f3ee', 0.75),
    suitGrey: soft('#9aa3ad', 0.6),
    stripe: soft(look.coat && look.coat.toLowerCase() !== '#ffffff' ? look.coat : '#e8453c', 0.6),
    gold: new THREE.MeshPhysicalMaterial({ color: '#ffcf5a', metalness: 0.9, roughness: 0.15, transparent: true, opacity: 0.35, depthWrite: false }),
    bubble: new THREE.MeshPhysicalMaterial({ color: '#dff6ff', roughness: 0.02, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false }),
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
  const petAt = useRef<THREE.Group>(null);
  const mix = useRef({ k: 0, now: null as number[] | null, want: [] as number[] });

  useFrame((_, dt) => {
    const t = (t0.current += dt);
    const s = walk ? walk.current : 0;
    phase.current += dt * (4 + s * 7);
    const sw = Math.sin(phase.current) * s;
    if (happy && happy.current !== lastHappy.current) { lastHappy.current = happy.current; jump.current = 1; }
    jump.current = Math.max(0, jump.current - dt * 1.6);
    const j = Math.sin(jump.current * Math.PI) * 0.6;
    if (body.current) {
      body.current.position.y = (sit ? -0.5 : 0) + Math.abs(Math.sin(phase.current)) * 0.08 * s + Math.sin(t * 2) * 0.02 * (1 - s) + j;
      body.current.rotation.z = Math.sin(phase.current) * 0.04 * s;
    }
    if (legL.current && legR.current) {
      if (sit) { legL.current.rotation.set(-1.2 + Math.sin(t * 2.2) * 0.16, 0, -0.12); legR.current.rotation.set(-1.2 + Math.sin(t * 2.2 + 1.8) * 0.16, 0, 0.12); }
      else { legL.current.rotation.x = sw * 0.7; legR.current.rotation.x = -sw * 0.7; }
    }
    if (armL.current) { armL.current.rotation.x = -sw * 0.8; armL.current.rotation.z = 0.12 + j * 1.5; }
    if (armR.current) {
      if (wave && s < 0.1) { armR.current.rotation.z = -2.3 + Math.sin(t * 7) * 0.35; armR.current.rotation.x = 0; }
      else { armR.current.rotation.x = sw * 0.8; armR.current.rotation.z = -0.12 - j * 1.5; }
    }
    if (head.current) { head.current.rotation.y = Math.sin(t * 0.7) * 0.12 * (1 - s); head.current.rotation.z = Math.sin(t * 1.3) * 0.04; }
    if (eyes.current) { const blink = (t % 3.6) < 0.12 ? 0.1 : 1; eyes.current.scale.y = blink; }
    // using something at home: blend from the usual standing and walking into the pose, and back again
    const P = pose?.current, M = mix.current;
    if (P && body.current && armL.current && armR.current && legL.current && legR.current && head.current && eyes.current) {
      M.k += (P.k - M.k) * Math.min(1, dt * 14); if (M.k < 0.004) { if (M.now) { M.now = null; body.current.position.z = 0; body.current.rotation.set(0, 0, body.current.rotation.z); armL.current.rotation.y = armR.current.rotation.y = 0; legL.current.rotation.z = legR.current.rotation.z = 0; head.current.rotation.x = 0; petAt.current?.position.set(0, 0, 0); } }
      else {
        if (P.k > 0) joints(P.id, P.t, M.want);
        if (!M.now) M.now = [...M.want];
        const N = M.now, q = Math.min(1, dt * 16), k = M.k; for (let i = 0; i < N.length; i++) N[i] = i === 4 && Math.abs(M.want[i]) > 3.2 ? M.want[i] : N[i] + (M.want[i] - N[i]) * q;
        if (P.k > 0 && Math.abs(M.want[4]) <= 3.2 && Math.abs(N[4]) > Math.PI) N[4] = Math.atan2(Math.sin(N[4]), Math.cos(N[4])); // finished twirling: no unwinding
        const mx = (a: number, b: number) => a + (b - a) * k, b = body.current, h = head.current;
        b.position.y = mx(b.position.y, N[1]); b.position.z = mx(0, N[2]); b.rotation.set(mx(0, N[3]), P.k > 0 ? N[4] : Math.atan2(Math.sin(N[4]), Math.cos(N[4])) * k, mx(b.rotation.z, N[5]));
        armL.current.rotation.set(mx(armL.current.rotation.x, N[6]), 0, mx(armL.current.rotation.z, -N[7])); armR.current.rotation.set(mx(armR.current.rotation.x, N[8]), 0, mx(armR.current.rotation.z, N[9]));
        legL.current.rotation.set(mx(legL.current.rotation.x, N[10]), 0, mx(0, -N[11])); legR.current.rotation.set(mx(legR.current.rotation.x, N[12]), 0, mx(0, N[13]));
        h.rotation.set(mx(0, N[14]), mx(h.rotation.y, N[15]), mx(h.rotation.z, N[16])); if (N[17] < 0.8 || N[17] > 1.05) eyes.current.scale.y = mx(eyes.current.scale.y, N[17]);
        // a pet with feet waits on the floor beside them
        if (petAt.current && (look.pet === 'cat' || look.pet === 'dino')) petAt.current.position.set(P.lift > 0.05 ? k * 0.8 : 0, -P.lift / 0.6, 0);
      }
    }
  });

  const classic = CLASSIC.includes(look.hairStyle);
  const hideHair = look.hat === 'hijab' || look.hat === 'durag';
  const hair = classic ? HAIR[look.hairStyle] || [] : [];
  const boy = look.build === 'boy';
  const top = look.top || 'labcoat';
  const coatLong = useMemo(() => boy ? new THREE.CylinderGeometry(0.43, 0.5, 0.95, 28, 1, false) : new THREE.CylinderGeometry(0.4, 0.58, 0.95, 28, 1, false), [boy]);
  const suitUp = top === 'spacesuit', oneP = suitUp || top === 'flightsuit';
  const torso = top === 'labcoat' ? m.coat : top === 'jacket' ? m.coat : suitUp ? m.suit : m.shirt;
  const legMat = suitUp ? m.suit : top === 'flightsuit' ? m.shirt : m.pants;

  return (
    <group ref={root} {...group}>
      <group ref={body}>
        {/* legs */}
        {[-1, 1].map((sx) => (
          <group key={sx} ref={sx < 0 ? legL : legR} position={[sx * 0.2, 0.62, 0]}>
            <mesh material={legMat} position={[0, -0.27, 0]} castShadow><capsuleGeometry args={[suitUp ? 0.16 : 0.13, 0.32, 6, 14]} /></mesh>
            {suitUp && <mesh material={m.stripe} position={[0, -0.18, 0]}><cylinderGeometry args={[0.165, 0.165, 0.05, 16]} /></mesh>}
            <mesh material={suitUp ? m.suit : m.shoe} position={[0, -0.56, 0.07]} scale={[1, 0.7, 1.35]} castShadow><sphereGeometry args={[0.17, 20, 16]} /></mesh>
            <mesh material={m.sole} position={[0, -0.63, 0.07]} scale={[1.02, 0.25, 1.38]}><sphereGeometry args={[0.17, 20, 10]} /></mesh>
          </group>
        ))}
        {/* lab coat + shirt, a hoodie, or a t-shirt */}
        <mesh geometry={coatLong} material={torso} position={[0, 1.02, 0]} castShadow />
        {top === 'labcoat' && (<>
          <mesh material={m.shirt} position={[0, 1.33, 0.33]} rotation={[0.25, 0, Math.PI]} scale={[1.15, 1.1, 0.45]}><coneGeometry args={[0.2, 0.4, 3]} /></mesh>
          {[-1, 1].map((sx) => <mesh key={'c' + sx} material={m.coat} position={[sx * 0.15, 1.47, 0.27]} rotation={[0.5, sx * 0.5, sx * 0.55]} scale={[1, 1, 0.3]}><coneGeometry args={[0.15, 0.3, 3]} /></mesh>)}
          {look.logo && <CoatLogo />}
          {[0.98, 0.78].map((y) => <mesh key={y} material={m.button} position={[0, y, 0.47]}><sphereGeometry args={[0.045, 12, 10]} /></mesh>)}
          <mesh material={m.coat} position={[0.27, 0.82, 0.44]} rotation={[0.25, 0.4, 0]} scale={[1, 0.8, 0.25]}><boxGeometry args={[0.2, 0.18, 0.1]} /></mesh>
          <mesh material={m.rim} position={[0.27, 0.93, 0.45]} rotation={[0.25, 0.4, 0]}><capsuleGeometry args={[0.015, 0.12, 4, 8]} /></mesh>
        </>)}
        {top === 'hoodie' && (<>
          <mesh material={m.shirt} position={[0, 1.5, -0.2]} rotation={[-1.25, 0, 0]} scale={[1, 1, 0.7]}><torusGeometry args={[0.3, 0.13, 12, 28]} /></mesh>
          {[-1, 1].map((sx) => <mesh key={'s' + sx} material={m.white} position={[sx * 0.1, 1.28, 0.4]} rotation={[0.2, 0, 0]}><capsuleGeometry args={[0.018, 0.18, 4, 8]} /></mesh>)}
          <mesh material={m.shirt} position={[0, 0.82, 0.45]} rotation={[0.18, 0, 0]} scale={[1, 0.6, 0.2]}><boxGeometry args={[0.46, 0.26, 0.12]} /></mesh>
          {look.logo && <CoatLogo />}
        </>)}
        {top === 'spacesuit' && (<>
          {/* a spacewalk suit: life-support backpack, chest controls, neck ring and a clear bubble helmet */}
          <mesh material={m.suit} position={[0, 1.1, -0.48]}><boxGeometry args={[0.78, 0.9, 0.32]} /></mesh>
          <mesh material={m.suitGrey} position={[0, 1.42, -0.5]}><boxGeometry args={[0.62, 0.12, 0.3]} /></mesh>
          <mesh material={m.suitGrey} position={[0, 1.0, 0.47]} rotation={[0.18, 0, 0]}><boxGeometry args={[0.36, 0.2, 0.12]} /></mesh>
          {[[-0.1, '#ff5f5f'], [0, '#ffd23f'], [0.1, '#3ee0b5']].map(([x, c]) => <mesh key={x as number} position={[x as number, 1.02, 0.54]} rotation={[0.18, 0, 0]}><sphereGeometry args={[0.03, 8, 6]} /><meshBasicMaterial color={c as string} toneMapped={false} /></mesh>)}
          <mesh material={m.suitGrey} position={[0, 1.52, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.34, 0.06, 10, 28]} /></mesh>
          <mesh material={m.stripe} position={[0.3, 1.25, 0.36]} rotation={[0.2, 0.5, 0]}><boxGeometry args={[0.16, 0.1, 0.02]} /></mesh>
        </>)}
        {top === 'flightsuit' && (<>
          <mesh material={m.white} position={[0, 1.1, 0.475]} rotation={[0.16, 0, 0]}><boxGeometry args={[0.03, 0.62, 0.02]} /></mesh>
          {[-1, 1].map((sx) => <mesh key={'p' + sx} material={m.coat} position={[sx * 0.24, 1.25, 0.4]} rotation={[0.2, sx * 0.45, 0]}><circleGeometry args={[0.08, 18]} /></mesh>)}
          {look.logo && <CoatLogo />}
        </>)}
        {top === 'jacket' && (<>
          <mesh material={m.shirt} position={[0, 1.08, 0.43]} rotation={[0.15, 0, 0]} scale={[1, 1, 0.3]}><boxGeometry args={[0.32, 0.7, 0.12]} /></mesh>
          <mesh material={m.shirt} position={[0, 0.56, 0]}><cylinderGeometry args={[0.47, 0.5, 0.08, 24]} /></mesh>
          <mesh material={m.shirt} position={[0, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.06, 8, 24]} /></mesh>
          <mesh material={m.stripe} position={[-0.27, 1.2, 0.38]} rotation={[0.2, -0.5, 0]}><circleGeometry args={[0.08, 6]} /></mesh>
        </>)}
        {top === 'dress' && (<>
          <mesh material={m.shirt} position={[0, 0.66, 0]}><cylinderGeometry args={[0.46, 0.68, 0.42, 28, 1, true]} /></mesh>
          <mesh material={m.coat} position={[0, 0.88, 0]}><cylinderGeometry args={[0.47, 0.47, 0.06, 28]} /></mesh>
          {look.logo && <CoatLogo />}
        </>)}
        {top === 'tee' && (<>
          <mesh material={m.skin} position={[0, 1.47, 0.22]} rotation={[0.35, 0, 0]} scale={[1, 0.5, 0.45]}><sphereGeometry args={[0.16, 16, 12]} /></mesh>
          {look.logo && <CoatLogo />}
        </>)}
        {/* arms */}
        {[-1, 1].map((sx) => (
          <group key={sx} ref={sx < 0 ? armL : armR} position={[sx * 0.46, 1.38, 0]}>
            {top === 'tee'
              ? (<><mesh material={m.shirt} position={[sx * 0.03, -0.12, 0]} castShadow><capsuleGeometry args={[0.135, 0.1, 6, 14]} /></mesh><mesh material={m.skin} position={[sx * 0.045, -0.33, 0]}><capsuleGeometry args={[0.1, 0.3, 6, 14]} /></mesh></>)
              : top === 'dress'
              ? <mesh material={m.skin} position={[sx * 0.04, -0.27, 0]} castShadow><capsuleGeometry args={[0.1, 0.36, 6, 14]} /></mesh>
              : <mesh material={top === 'hoodie' || top === 'flightsuit' ? m.shirt : suitUp ? m.suit : m.coat} position={[sx * 0.04, -0.27, 0]} castShadow><capsuleGeometry args={[suitUp ? 0.15 : 0.12, 0.36, 6, 14]} /></mesh>}
            {suitUp && <mesh material={m.stripe} position={[sx * 0.04, -0.15, 0]}><cylinderGeometry args={[0.155, 0.155, 0.05, 16]} /></mesh>}
            <mesh material={suitUp ? m.suitGrey : m.skin} position={[sx * 0.05, -0.56, 0]}><sphereGeometry args={[suitUp ? 0.14 : 0.12, 16, 14]} /></mesh>
            {sx > 0 && hand && <group position={[0.05, -0.68, 0.06]} rotation={[Math.PI / 2, 0, 0]}>{hand}</group>}
          </group>
        ))}
        {onBody}
        {/* head */}
        <group ref={head} position={[0, 1.95, 0]}>
          {onHead}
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
          {look.build === 'girl' && [-1, 1].map((sx) => (
            <group key={'l' + sx} position={[sx * 0.2, 0.02, 0.5]}>
              {[0, 1].map((k) => <mesh key={k} material={m.lash} position={[sx * (0.075 + k * 0.03), 0.105 - k * 0.025, 0.045]} rotation={[0, 0, sx * (-0.7 - k * 0.5)]}><capsuleGeometry args={[0.012, 0.05, 3, 6]} /></mesh>)}
            </group>
          ))}
          {[-1, 1].map((sx) => <mesh key={sx} material={m.cheek} position={[sx * 0.33, -0.15, 0.47]} rotation={[0, sx * 0.55, 0]}><circleGeometry args={[0.085, 20]} /></mesh>)}
          {look.freckles && [-1, 1].flatMap((sx) => [[0.25, -0.08], [0.32, -0.05], [0.29, -0.12], [0.37, -0.1], [0.22, -0.13]].map(([x, y], i) => (
            <mesh key={`f${sx}${i}`} material={m.freckle} position={[sx * x, y, Math.sqrt(Math.max(0, 0.34 - x * x - y * y)) + 0.003]} rotation={[0, sx * Math.asin(x / 0.58), 0]}><circleGeometry args={[0.014, 8]} /></mesh>
          )))}
          {look.face === 'grin'
            ? (<group position={[0, -0.2, 0.535]}><mesh material={m.mouth} rotation={[0, 0, Math.PI]} scale={[1, 0.8, 0.3]}><circleGeometry args={[0.1, 24, 0, Math.PI]} /></mesh><mesh material={m.white} position={[0, -0.012, 0.002]} rotation={[0, 0, Math.PI]} scale={[0.85, 0.22, 1]}><circleGeometry args={[0.1, 24, 0, Math.PI]} /></mesh><mesh material={m.tongue} position={[0, -0.06, 0.003]} scale={[1, 0.5, 1]}><circleGeometry args={[0.045, 16]} /></mesh></group>)
            : look.face === 'smirk'
            ? <mesh material={m.mouth} position={[0.03, -0.21, 0.535]} rotation={[0, 0.05, Math.PI + 0.22]}><torusGeometry args={[0.075, 0.022, 8, 20, Math.PI * 0.8]} /></mesh>
            : <mesh material={m.mouth} position={[0, -0.2, 0.53]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.09, 0.022, 8, 20, Math.PI]} /></mesh>}
          {/* eyebrows: one raised for Violet's famous "really?" look */}
          {[-1, 1].map((sx) => { const up = look.face === 'smirk' && sx < 0; return (
            <mesh key={'b' + sx} material={m.brow} position={[sx * 0.2, up ? 0.215 : 0.175, 0.525]} rotation={[0, sx * 0.3, Math.PI / 2 + (up ? 0.22 : -sx * 0.12)]}><capsuleGeometry args={[boy ? 0.03 : 0.024, 0.11, 4, 8]} /></mesh>
          ); })}
          {look.glasses && look.glasses !== 'none' && (
            <group position={[0, 0.02, 0.56]}>
              {[-1, 1].map((sx) => look.glasses === 'round'
                ? <mesh key={sx} material={m.frame} position={[sx * 0.2, 0, 0]}><torusGeometry args={[0.13, 0.022, 10, 28]} /></mesh>
                : <group key={sx} position={[sx * 0.2, 0, 0]}>{[[0, 0.11, 0.3, 0.035], [0, -0.1, 0.3, 0.03], [0.14, 0, 0.03, 0.24], [-0.14, 0, 0.03, 0.24]].map(([x, y, w, h], i) => <mesh key={i} material={m.frame} position={[x, y, 0]}><boxGeometry args={[w, h, 0.035]} /></mesh>)}</group>)}
              <mesh material={m.frame} position={[0, 0.02, 0.005]}><boxGeometry args={[0.1, 0.025, 0.03]} /></mesh>
              {[-1, 1].map((sx) => <mesh key={'a' + sx} material={m.frame} position={[sx * 0.4, 0.02, -0.28]} rotation={[0, sx * 1.1, 0]}><boxGeometry args={[0.03, 0.025, 0.5]} /></mesh>)}
            </group>
          )}
          {look.earrings && [-1, 1].map((sx) => <mesh key={'e' + sx} material={m.stud} position={[sx * 0.61, -0.13, 0.04]}><icosahedronGeometry args={[0.035, 0]} /></mesh>)}
          <mesh material={m.skin} position={[0, -0.07, 0.58]}><sphereGeometry args={[0.045, 12, 10]} /></mesh>
          {/* hair */}
          {!hideHair && look.hairStyle === 'curlyback' && <CurlyHalo hair={look.hair} tips={look.tips || look.hair} mat={m.hair} />}
          {!hideHair && !classic && <HairModel style={look.hairStyle} color={look.hair} tips={look.tips} skin={look.skin} base={m.hair} />}
          {!hideHair && hair.map(([x, y, z, r, sy = 1], i) => (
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
          {look.hat === 'durag' && (<group>
            <mesh material={m.hat} rotation={[-0.45, 0, 0]}><sphereGeometry args={[0.625, 40, 20, 0, Math.PI * 2, 0, 1.5]} /></mesh>
            <mesh material={m.hat} position={[0, 0.02, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.628, 0.014, 6, 40, Math.PI]} /></mesh>
            {[-1, 1].map((sx) => <mesh key={sx} material={m.hat} position={[sx * 0.07, -0.3, -0.62]} rotation={[0.25, 0, sx * 0.08]} scale={[1, 1, 0.25]}><boxGeometry args={[0.12, 0.5, 0.1]} /></mesh>)}
          </group>)}
          {look.hat === 'hijab' && (<group>
            <mesh material={m.hat}><sphereGeometry args={[0.645, 40, 20, 0, Math.PI * 2, 0, 0.98]} /></mesh>
            <mesh material={m.hat}><sphereGeometry args={[0.645, 40, 24, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0.94, 1.75]} /></mesh>
            <mesh material={m.hat} position={[0, -0.62, -0.02]}><cylinderGeometry args={[0.5, 0.66, 0.36, 32, 1, true]} /></mesh>
            <mesh material={m.hat} position={[0, -0.48, 0.05]} scale={[1, 0.5, 1]}><sphereGeometry args={[0.52, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
          </group>)}
          {look.hat === 'headband' && <mesh material={m.hat} position={[0, 0.3, -0.02]} rotation={[Math.PI / 2 - 0.42, 0, 0]}><torusGeometry args={[0.6, 0.055, 10, 40]} /></mesh>}
          {look.hat === 'bucket' && (<group position={[0, 0.36, -0.03]} rotation={[-0.12, 0, 0]}>
            <mesh material={m.hat}><cylinderGeometry args={[0.5, 0.63, 0.42, 32]} /></mesh>
            <mesh material={m.hat} position={[0, -0.2, 0]}><cylinderGeometry args={[0.66, 0.92, 0.1, 32]} /></mesh>
          </group>)}
          {look.hat === 'beret' && (<group position={[0.04, 0.5, -0.02]} rotation={[0.12, 0, 0.3]}><mesh material={m.hat} scale={[1.05, 0.45, 1.05]}><sphereGeometry args={[0.64, 28, 14]} /></mesh><mesh material={m.hat} position={[0, 0.3, 0]}><cylinderGeometry args={[0.035, 0.035, 0.14, 8]} /></mesh></group>)}
          {look.hat === 'bow' && (<group position={[0.26, 0.74, 0.2]} rotation={[0.25, 0, -0.35]}>{[-1, 1].map((s) => <mesh key={s} material={m.hat} position={[s * 0.23, 0, 0]} rotation={[0, 0, s * Math.PI / 2]} scale={[1, 1, 0.45]}><coneGeometry args={[0.21, 0.42, 4]} /></mesh>)}<mesh material={m.hat}><sphereGeometry args={[0.1, 12, 10]} /></mesh></group>)}
          {look.hat === 'flowers' && (<group position={[0, 0.3, -0.02]} rotation={[Math.PI / 2 - 0.42, 0, 0]}>{Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2; return <mesh key={k} material={k % 3 === 0 ? m.white : m.hat} position={[Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0]}><icosahedronGeometry args={[0.09, 0]} /></mesh>; })}<mesh material={m.hat}><torusGeometry args={[0.6, 0.025, 6, 40]} /></mesh></group>)}
          {look.hat === 'tiara' && (<group position={[0, 0.5, 0.3]} rotation={[-0.3, 0, 0]}><mesh material={m.hat}><torusGeometry args={[0.46, 0.04, 8, 30, Math.PI]} /></mesh><mesh material={m.hat} position={[0, 0.6, 0]}><octahedronGeometry args={[0.15, 0]} /></mesh>{[-1, 1].map((s) => <mesh key={s} material={m.hat} position={[s * 0.3, 0.44, 0]}><octahedronGeometry args={[0.1, 0]} /></mesh>)}</group>)}
          {look.hat === 'crown' && (<group position={[0, 0.5, 0]}><mesh material={m.hat}><cylinderGeometry args={[0.34, 0.34, 0.18, 6, 1, true]} /></mesh>{[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} material={m.hat} position={[Math.cos(k * 1.047) * 0.34, 0.16, Math.sin(k * 1.047) * 0.34]}><coneGeometry args={[0.07, 0.18, 4]} /></mesh>)}</group>)}
          {suitUp && (<group position={[0, 0.06, 0.02]}>
            <mesh material={m.bubble}><sphereGeometry args={[0.98, 32, 24]} /></mesh>
            <mesh material={m.gold} position={[0, 0.3, 0.12]} rotation={[-0.5, 0, 0]}><sphereGeometry args={[0.99, 28, 12, -1.2, 2.4, 0.55, 0.55]} /></mesh>
            {[-1, 1].map((sx) => <mesh key={sx} material={m.suitGrey} position={[sx * 0.72, 0.42, 0.45]}><cylinderGeometry args={[0.07, 0.07, 0.12, 10]} /></mesh>)}
          </group>)}
        </group>
      </group>
      {atFeet}
      {look.pet !== 'none' && <group ref={petAt}><Pet kind={look.pet} /></group>}
    </group>
  );
};

// [x, y, z, radius, scaleY] relative to the head center
type H = [number, number, number, number, number?];
const HAIR: Partial<Record<Look['hairStyle'], H[]>> = {
  curlyback: [],
  puffs: [[0, 0.42, -0.08, 0.5], [-0.42, 0.25, -0.05, 0.36], [0.42, 0.25, -0.05, 0.36], [0, 0.12, -0.42, 0.46], [-0.36, -0.08, -0.3, 0.32], [0.36, -0.08, -0.3, 0.32], [-0.48, -0.25, -0.05, 0.25], [0.48, -0.25, -0.05, 0.25], [-0.22, 0.5, 0.18, 0.26], [0.22, 0.5, 0.18, 0.26]],
  curls: [[0, 0.38, -0.05, 0.42], [-0.35, 0.3, 0.05, 0.25], [0.35, 0.3, 0.05, 0.25], [-0.15, 0.48, 0.25, 0.2], [0.15, 0.48, 0.25, 0.2], [0, 0.15, -0.4, 0.38], [-0.4, 0.05, -0.25, 0.24], [0.4, 0.05, -0.25, 0.24]],
  bob: [[0, 0.12, -0.06, 0.64, 0.95], [-0.42, -0.2, 0.02, 0.28, 1.3], [0.42, -0.2, 0.02, 0.28, 1.3], [0, 0.35, 0.28, 0.36, 0.45]],
  spiky: [[0, 0.3, -0.05, 0.56, 0.7], [-0.25, 0.62, 0.1, 0.16, 1.8], [0, 0.7, 0.05, 0.17, 1.9], [0.25, 0.62, 0.1, 0.16, 1.8], [0.12, 0.6, -0.25, 0.16, 1.7], [-0.12, 0.6, -0.25, 0.16, 1.7]],
  bun: [[0, 0.2, -0.06, 0.6, 0.85], [0, 0.72, -0.18, 0.28], [0, 0.4, 0.3, 0.33, 0.45]],
  buzz: [[0, 0.12, -0.04, 0.6, 0.92]],
};

// Violet's hair: smoothed back on top, a halo of springy curls around the sides and back, ears peeking through.
function seeded(n: number) { let x = n; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }
const CURLS = (() => {
  const rnd = seeded(11); const out: { p: [number, number, number]; r: number; k: number; rot: [number, number, number] }[] = [];
  for (let i = 0; i < 400 && out.length < 190; i++) {
    const a = (rnd() * 2 - 1) * 1.85; // around the head, 0 = back
    const y = 0.32 - rnd() * 0.85;
    if (Math.abs(a) > 1.35 && y > -0.32 && y < 0.06) continue; // leave the ears showing
    if (Math.abs(a) > 1.6 && y < -0.32) continue;
    const flare = 0.58 + (0.32 - y) * 0.16 + rnd() * 0.1 + (Math.abs(a) > 1 ? 0.07 : 0);
    out.push({ p: [Math.sin(a) * flare, y, -Math.cos(a) * flare - 0.04], r: 0.075 + rnd() * 0.06, k: rnd(), rot: [rnd() * 6, rnd() * 6, rnd() * 6] });
  }
  // a fluffy ridge of curls at the crown, behind the smooth top
  for (let i = 0; i < 26; i++) { const a = (rnd() * 2 - 1) * 1.3; const fl = 0.5 + rnd() * 0.08; out.push({ p: [Math.sin(a) * fl, 0.4 + rnd() * 0.12, -Math.cos(a) * fl - 0.12], r: 0.08 + rnd() * 0.05, k: rnd() * 0.5, rot: [rnd() * 6, rnd() * 6, rnd() * 6] }); }
  return out;
})();
const CurlyHalo: React.FC<{ hair: string; tips: string; mat: THREE.Material }> = ({ hair, tips, mat }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const curlMat = useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: 0.8, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(tips) }), [tips]);
  React.useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), c = new THREE.Color(), base = new THREE.Color(hair), tip = new THREE.Color(tips);
    CURLS.forEach((cu, i) => {
      sc.setScalar(cu.r * 1.05); q.setFromEuler(new THREE.Euler(...cu.rot)); m4.compose(new THREE.Vector3(...cu.p), q, sc); im.setMatrixAt(i, m4);
      c.copy(base).lerp(tip, Math.min(0.85, cu.k * cu.k * 0.7 + Math.max(0, -cu.p[1] - 0.1) * 0.5)); im.setColorAt(i, c);
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, [hair, tips]);
  return (
    <group>
      {/* smooth top, combed back from the forehead */}
      <mesh material={mat} position={[0, 0.1, -0.09]} scale={[1.02, 0.98, 1.02]} castShadow><sphereGeometry args={[0.6, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.5]} /></mesh>
      <mesh material={mat} position={[0, 0.1, -0.09]} scale={[1.02, 1.1, 1.02]}><sphereGeometry args={[0.6, 40, 20, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.22]} /></mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, CURLS.length]} material={curlMat} castShadow>
        <torusGeometry args={[0.75, 0.42, 8, 14]} />
      </instancedMesh>
    </group>
  );
};

// the print on Violet's lab coat: a blue microscope and three test tubes
let logoTex: THREE.CanvasTexture | null = null;
function coatLogo() {
  if (logoTex) return logoTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d')!;
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.fillStyle = '#2346c8'; g.strokeStyle = '#2346c8'; g.lineWidth = 12;
  g.beginPath(); g.moveTo(40, 40); g.lineTo(80, 110); g.stroke(); // tube
  g.beginPath(); g.arc(55, 120, 26, 0, Math.PI * 2); g.lineWidth = 9; g.stroke(); // lens
  g.fillRect(30, 150, 80, 16); g.fillRect(88, 70, 14, 85); // base and arm
  g.beginPath(); g.ellipse(46, 34, 16, 10, -0.9, 0, Math.PI * 2); g.fill();
  const tubes = ['#e8343c', '#f2c11c', '#34b35a'];
  tubes.forEach((col, i) => {
    const x = 140 + i * 34;
    g.fillStyle = col; g.fillRect(x - 9, 80, 18, 50);
    g.strokeStyle = '#1b1b2a'; g.lineWidth = 5; g.strokeRect(x - 10, 46, 20, 86);
    g.beginPath(); g.arc(x + 4, 30 - i * 4, 6, 0, Math.PI * 2); g.stroke();
  });
  g.fillStyle = '#1b1b2a'; g.fillRect(122, 132, 110, 10); g.fillRect(122, 162, 110, 8);
  logoTex = new THREE.CanvasTexture(c); logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = 4;
  return logoTex;
}
const CoatLogo: React.FC = () => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: coatLogo(), transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }), []);
  return <mesh material={mat} position={[-0.2, 1.17, 0.422]} rotation={[-0.19, -0.45, 0]}><planeGeometry args={[0.26, 0.195]} /></mesh>;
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
