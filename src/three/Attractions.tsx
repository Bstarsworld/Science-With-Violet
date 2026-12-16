// The big attractions you can see from town: the BattleBot Arena on the Moon and the Starland theme park
// on Ceres, plus the real probes and landers people have sent to other worlds.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const std = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...extra });
const glow = (color: string) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

/** the Tranquility BattleBot Arena: a round stadium with light towers and a giant robot on the roof */
export const ArenaBuilding: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const m = useMemo(() => ({ wall: std('#4a4f5c', { metalness: 0.4 }), trim: std('#ffd23f', { metalness: 0.3 }), bot: std('#ff5f5f', { metalness: 0.4, roughness: 0.35 }), metal: std('#aab2bd', { metalness: 0.8, roughness: 0.3 }), white: glow('#ffffff'), lamp: glow('#fff6d6'), blue: glow('#46c2ff'), red: glow('#ff5f5f'), glove: std('#ff3b3b') }), []);
  const robot = useRef<THREE.Group>(null), ring = useRef<THREE.Mesh>(null), arms = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (robot.current) robot.current.rotation.y = Math.sin(t * 0.4) * 0.8;
    if (arms.current) arms.current.children.forEach((c, k) => { c.position.z = 0.9 + Math.max(0, Math.sin(t * 3 + k * Math.PI)) * 0.8; });
    if (ring.current) ring.current.rotation.z = t * 0.6;
  });
  return (
    <group scale={s}>
      {/* two stepped walls make the stadium bowl */}
      <mesh material={m.wall} position={[0, 1.1, 0]}><cylinderGeometry args={[5.5, 5.8, 2.2, 40, 1, true]} /></mesh>
      <mesh material={m.wall} position={[0, 2.6, 0]}><cylinderGeometry args={[4.6, 5.5, 1, 40, 1, true]} /></mesh>
      <mesh material={m.trim} position={[0, 3.1, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[4.6, 0.12, 8, 48]} /></mesh>
      <mesh material={m.trim} position={[0, 2.2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[5.5, 0.14, 8, 48]} /></mesh>
      {/* a stripe of team lights around the outside */}
      {Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * Math.PI * 2; return <mesh key={k} material={k % 2 ? m.blue : m.red} position={[Math.cos(a) * 5.72, 1.4, Math.sin(a) * 5.72]} rotation={[0, -a + Math.PI / 2, 0]}><boxGeometry args={[1.2, 0.25, 0.06]} /></mesh>; })}
      {/* four gates, so there's always one facing you */}
      {[0, 1, 2, 3].map((k) => { const a = (k / 4) * Math.PI * 2 + Math.PI / 4; return (
        <group key={k} position={[Math.cos(a) * 5.9, 0, Math.sin(a) * 5.9]} rotation={[0, -a + Math.PI / 2, 0]}>
          {[-1, 1].map((x) => <mesh key={x} material={m.metal} position={[x * 0.9, 1.1, 0]}><boxGeometry args={[0.25, 2.2, 0.4]} /></mesh>)}
          <mesh material={m.trim} position={[0, 2.3, 0]}><boxGeometry args={[2.3, 0.35, 0.45]} /></mesh>
          <mesh position={[0, 1.0, 0.05]}><planeGeometry args={[1.6, 2]} /><meshBasicMaterial color="#120c2a" /></mesh>
        </group>); })}
      {/* light towers */}
      {[0, 1, 2, 3].map((k) => { const a = (k / 4) * Math.PI * 2; return (
        <group key={k} position={[Math.cos(a) * 6.6, 0, Math.sin(a) * 6.6]}>
          <mesh material={m.metal} position={[0, 3.2, 0]}><cylinderGeometry args={[0.08, 0.14, 6.4, 6]} /></mesh>
          <mesh material={m.lamp} position={[0, 6.5, 0]}><boxGeometry args={[0.9, 0.45, 0.3]} /></mesh>
        </group>); })}
      {/* the giant boxing robot on the roof */}
      <group ref={robot} position={[0, 3.2, 0]}>
        <mesh material={m.bot} position={[0, 1.4, 0]}><boxGeometry args={[2, 1.6, 1.6]} /></mesh>
        <mesh material={m.metal} position={[0, 2.6, 0]}><boxGeometry args={[1.3, 0.9, 1.1]} /></mesh>
        {[-1, 1].map((x) => <group key={x} position={[x * 0.32, 2.7, 0.56]}><mesh material={m.white}><sphereGeometry args={[0.2, 12, 10]} /></mesh><mesh position={[0, 0, 0.14]}><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color="#111" /></mesh></group>)}
        <mesh material={m.metal} position={[0, 3.3, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6, 6]} /></mesh>
        <mesh material={m.red} position={[0, 3.65, 0]}><sphereGeometry args={[0.14, 10, 8]} /></mesh>
        <group ref={arms} position={[0, 1.6, 0]}>{[-1, 1].map((x) => <group key={x} position={[x * 1.25, 0, 0.9]}><mesh material={m.glove}><sphereGeometry args={[0.45, 16, 12]} /></mesh></group>)}</group>
        {[-0.6, 0.6].map((x) => <mesh key={x} material={m.metal} position={[x, 0.3, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.4, 0.4, 0.4, 16]} /></mesh>)}
      </group>
      <mesh ref={ring} position={[0, 7.2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.6, 0.06, 6, 40]} /><meshBasicMaterial color="#46c2ff" toneMapped={false} transparent opacity={0.7} /></mesh>
    </group>
  );
};

/** Starland: a theme park on Ceres with a roller coaster, a Ferris wheel, a drop tower and a spinner */
export const ParkLand: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const wheel = useRef<THREE.Group>(null), drop = useRef<THREE.Mesh>(null), spin = useRef<THREE.Group>(null), car = useRef<THREE.Group>(null);
  const m = useMemo(() => ({ pink: std('#ff5fa2'), blue: std('#46c2ff'), yellow: std('#ffd23f'), white: std('#f4f3ee'), track: std('#7c4dff', { metalness: 0.4 }), metal: std('#c9ced6', { metalness: 0.7, roughness: 0.3 }), lamp: glow('#fff6d6') }), []);
  const curve = useMemo(() => new THREE.CatmullRomCurve3([[-4, 0.6, 2], [-2, 3, 3.5], [1, 0.8, 3.6], [3.5, 2.5, 2.2], [4.2, 4.6, 0], [3, 6, -1.4], [1.8, 4.4, -0.2], [3, 2.6, -1], [2, 0.8, -3], [-1, 2.8, -3.6], [-3.6, 1.2, -2.4], [-4.4, 0.8, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), true), []);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 160, 0.12, 6, true), [curve]);
  const posts = useMemo(() => curve.getSpacedPoints(24).slice(0, 24), [curve]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (wheel.current) wheel.current.rotation.z = t * 0.25;
    if (wheel.current) wheel.current.children.forEach((c) => { if (c.userData.gondola) c.rotation.z = -t * 0.25; });
    if (drop.current) { const k = (t * 0.12) % 1; drop.current.position.y = k < 0.6 ? 0.8 + (k / 0.6) * 6.4 : 7.2 - ((k - 0.6) / 0.4) ** 2 * 6.4; } // slow, floaty fall: Ceres has very weak gravity
    if (spin.current) spin.current.rotation.y = t * 1.4;
    if (car.current) { const u = (t * 0.06) % 1, p = curve.getPointAt(u), q = curve.getTangentAt(u); car.current.position.copy(p).add(new THREE.Vector3(0, 0.25, 0)); car.current.lookAt(p.clone().add(q)); }
  });
  return (
    <group scale={s}>
      {/* entrance arch */}
      <group position={[0, 0, 7]}>
        {[-1.6, 1.6].map((x) => <mesh key={x} material={m.pink} position={[x, 1.6, 0]}><cylinderGeometry args={[0.25, 0.3, 3.2, 10]} /></mesh>)}
        <mesh material={m.yellow} position={[0, 3.4, 0]} rotation={[0, 0, 0]}><torusGeometry args={[1.6, 0.22, 10, 24, Math.PI]} /></mesh>
        {[-1.6, 1.6].map((x) => <mesh key={x} material={m.lamp} position={[x, 3.4, 0]}><sphereGeometry args={[0.32, 12, 10]} /></mesh>)}
      </group>
      {/* roller coaster */}
      <mesh geometry={tube} material={m.track} position={[-2, 0, -1]} />
      {posts.map((p, k) => <mesh key={k} material={m.metal} position={[p.x - 2, p.y / 2, p.z - 1]}><cylinderGeometry args={[0.05, 0.05, p.y, 5]} /></mesh>)}
      <group position={[-2, 0, -1]}><group ref={car}><mesh material={m.pink}><boxGeometry args={[0.45, 0.35, 0.8]} /></mesh></group></group>
      {/* Ferris wheel */}
      <group position={[4.5, 0, 3]} rotation={[0, -0.6, 0]}>
        {[-0.5, 0.5].map((z) => <mesh key={z} material={m.white} position={[0, 2.2, z]} rotation={[0, 0, 0]}><cylinderGeometry args={[0.1, 0.12, 4.4, 6]} /></mesh>)}
        <group ref={wheel} position={[0, 4.2, 0]}>
          <mesh material={m.blue}><torusGeometry args={[3, 0.1, 8, 40]} /></mesh>
          {Array.from({ length: 8 }, (_, k) => <mesh key={k} material={m.white} rotation={[0, 0, (k / 8) * Math.PI * 2]}><boxGeometry args={[6, 0.06, 0.06]} /></mesh>)}
          {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return <group key={'g' + k} userData={{ gondola: true }} position={[Math.cos(a) * 3, Math.sin(a) * 3, 0]}><mesh material={[m.pink, m.yellow, m.blue][k % 3]} position={[0, -0.4, 0]}><boxGeometry args={[0.6, 0.5, 0.5]} /></mesh></group>; })}
        </group>
      </group>
      {/* drop tower */}
      <group position={[-5, 0, 3.5]}>
        <mesh material={m.white} position={[0, 4, 0]}><cylinderGeometry args={[0.25, 0.35, 8, 10]} /></mesh>
        <mesh ref={drop} material={m.yellow} position={[0, 1, 0]}><cylinderGeometry args={[0.8, 0.8, 0.4, 16]} /></mesh>
        <mesh material={m.lamp} position={[0, 8.2, 0]}><sphereGeometry args={[0.35, 12, 10]} /></mesh>
      </group>
      {/* orbit spinner */}
      <group position={[0, 0, 2]}>
        <mesh material={m.metal} position={[0, 1, 0]}><cylinderGeometry args={[0.2, 0.3, 2, 8]} /></mesh>
        <group ref={spin} position={[0, 2, 0]}>{Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2; return (
          <group key={k} rotation={[0, a, 0]}><mesh material={m.metal} position={[1.1, 0, 0]} rotation={[0, 0, -0.3]}><boxGeometry args={[2.2, 0.06, 0.06]} /></mesh><mesh material={[m.pink, m.blue, m.yellow][k % 3]} position={[2.2, -0.4, 0]}><sphereGeometry args={[0.38, 12, 10]} /></mesh></group>); })}</group>
      </group>
    </group>
  );
};

/** a real lander or probe (legs, body, dish, solar panels). shape picks the look. */
export const Lander: React.FC<{ shape: string; color?: string }> = ({ shape, color = '#e8e4dc' }) => {
  const m = useMemo(() => ({ body: std(color, { metalness: 0.3 }), gold: std('#d8a93a', { metalness: 0.8, roughness: 0.25 }), dark: std('#2b3a66', { metalness: 0.3, roughness: 0.3 }), metal: std('#aab2bd', { metalness: 0.7, roughness: 0.3 }) }), [color]);
  if (shape === 'sphere') return ( // Venera landers: a round, heavy ball built to survive Venus
    <group><mesh material={m.body} position={[0, 1.1, 0]}><sphereGeometry args={[0.9, 20, 14]} /></mesh><mesh material={m.metal} position={[0, 0.3, 0]}><cylinderGeometry args={[1.1, 1.2, 0.35, 20]} /></mesh><mesh material={m.metal} position={[0, 2.2, 0]}><cylinderGeometry args={[0.35, 0.35, 0.7, 12]} /></mesh><mesh material={m.body} position={[0, 2.7, 0]}><cylinderGeometry args={[0.8, 0.5, 0.15, 16]} /></mesh></group>);
  if (shape === 'vega') return ( // a Vega balloon floating in Venus's clouds, with its instrument gondola
    <group position={[0, 2.2, 0]}><mesh position={[0, 2.4, 0]}><sphereGeometry args={[1.3, 20, 14]} /><meshStandardMaterial color="#f4f1ea" roughness={0.35} /></mesh>
      <mesh material={m.metal} position={[0, 0.6, 0]}><cylinderGeometry args={[0.02, 0.02, 2.2, 4]} /></mesh>
      <mesh material={m.body} position={[0, -0.6, 0]}><cylinderGeometry args={[0.12, 0.12, 0.9, 8]} /></mesh>
      <mesh material={m.gold} position={[0, -0.1, 0]}><coneGeometry args={[0.3, 0.3, 8]} /></mesh></group>);
  if (shape === 'capsule') return ( // a sample-return capsule
    <group><mesh material={m.gold} position={[0, 0.45, 0]}><cylinderGeometry args={[0.55, 0.75, 0.5, 18]} /></mesh><mesh material={m.body} position={[0, 0.8, 0]}><sphereGeometry args={[0.55, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></group>);
  if (shape === 'orbiter') return ( // a spacecraft that settled down on the surface (NEAR Shoemaker on Eros)
    <group rotation={[0, 0, 0.35]}><mesh material={m.gold} position={[0, 0.9, 0]}><boxGeometry args={[1, 1, 1]} /></mesh>{[-1, 1].map((x) => <mesh key={x} material={m.dark} position={[x * 1.6, 0.9, 0]}><boxGeometry args={[2, 0.05, 0.9]} /></mesh>)}<mesh material={m.metal} position={[0, 1.6, 0]} rotation={[0.3, 0, 0]}><sphereGeometry args={[0.7, 16, 8, 0, Math.PI * 2, 0, 1]} /></mesh></group>);
  return ( // 'legs': a classic lander on three or four legs with a dish (Viking, Phoenix, InSight, Chang'e)
    <group>
      <mesh material={m.body} position={[0, 1.1, 0]}><cylinderGeometry args={[0.85, 0.85, 0.55, 6]} /></mesh>
      {[0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2; return <mesh key={k} material={m.metal} position={[Math.cos(a) * 0.95, 0.5, Math.sin(a) * 0.95]} rotation={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]}><cylinderGeometry args={[0.05, 0.05, 1.2, 6]} /></mesh>; })}
      {[0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2; return <mesh key={'f' + k} material={m.metal} position={[Math.cos(a) * 1.2, 0.05, Math.sin(a) * 1.2]}><cylinderGeometry args={[0.2, 0.2, 0.06, 10]} /></mesh>; })}
      <mesh material={m.metal} position={[0.3, 1.9, 0]} rotation={[0.5, 0, 0.3]}><sphereGeometry args={[0.55, 16, 8, 0, Math.PI * 2, 0, 1.0]} /></mesh>
      <mesh material={m.metal} position={[-0.4, 1.8, 0.2]}><cylinderGeometry args={[0.04, 0.04, 1.0, 6]} /></mesh>
      {shape === 'panels' && [-1, 1].map((x) => <mesh key={x} material={m.dark} position={[x * 1.7, 1.25, 0]} rotation={[0, 0, x * 0.12]}><cylinderGeometry args={[0.9, 0.9, 0.04, 10]} /></mesh>)}
    </group>
  );
};
