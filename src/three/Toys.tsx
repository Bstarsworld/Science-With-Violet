// Glossy toy-like science objects. Each one is a small group centered on the origin, about 1 unit tall.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

export const candy = (color: string, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, ...extra });
export const glass = (tint = '#d9f4ff') =>
  new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.04, transmission: 1, thickness: 0.35, ior: 1.4, clearcoat: 1, transparent: true, opacity: 1, attenuationColor: new THREE.Color(tint), attenuationDistance: 2 });
export const glow = (color: string, intensity = 2.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, toneMapped: false });

export const Atom: React.FC<{ color?: string }> = ({ color = '#ff5fa2' }) => {
  const r = useRef<THREE.Group>(null);
  const ring = useMemo(() => glow('#9fe8ff', 1.4), []);
  const e = useMemo(() => glow('#46c2ff', 3), []);
  const nucleus = useMemo(() => [candy(color), candy('#ffd23f')], [color]);
  useFrame((_, dt) => { if (r.current) r.current.children.forEach((c, i) => { if (i > 0) c.rotation.z += dt * (0.8 + i * 0.3); }); });
  return (
    <group ref={r}>
      <group>
        {[[0.12, 0.08, 0], [-0.1, 0.05, 0.08], [0, -0.1, -0.06], [0.04, 0.12, 0.1], [-0.06, -0.06, 0.12]].map((p, i) => (
          <mesh key={i} material={nucleus[i % 2]} position={p as any}><sphereGeometry args={[0.13, 20, 16]} /></mesh>
        ))}
      </group>
      {[0, Math.PI / 3, -Math.PI / 3].map((rx, i) => (
        <group key={i} rotation={[rx, rx * 0.6, 0]}>
          <mesh material={ring}><torusGeometry args={[0.5, 0.018, 8, 64]} /></mesh>
          <mesh material={e} position={[0.5, 0, 0]}><sphereGeometry args={[0.06, 12, 10]} /></mesh>
        </group>
      ))}
    </group>
  );
};

export const Flask: React.FC<{ liquid?: string; bubbles?: boolean }> = ({ liquid = '#3ee0b5', bubbles = true }) => {
  const m = useMemo(() => ({ glass: glass(), liquid: glow(liquid, 0.9), cork: candy('#c8875a', { clearcoat: 0.2, roughness: 0.6 }) }), [liquid]);
  const pts = useMemo(() => [new THREE.Vector2(0.001, -0.45), new THREE.Vector2(0.4, -0.42), new THREE.Vector2(0.42, -0.35), new THREE.Vector2(0.14, 0.15), new THREE.Vector2(0.12, 0.42), new THREE.Vector2(0.15, 0.45)], []);
  const lq = useMemo(() => [new THREE.Vector2(0.001, -0.42), new THREE.Vector2(0.37, -0.4), new THREE.Vector2(0.39, -0.34), new THREE.Vector2(0.22, -0.08), new THREE.Vector2(0.001, -0.08)], []);
  const b = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (b.current) b.current.children.forEach((c, i) => { const t = (clock.elapsedTime * 0.6 + i * 0.33) % 1; c.position.set(Math.sin(i * 2.1) * 0.08, 0.3 + t * 0.6, Math.cos(i * 1.7) * 0.05); c.scale.setScalar(1 - t); }); });
  return (
    <group>
      <mesh material={m.liquid}><latheGeometry args={[lq, 32]} /></mesh>
      <mesh material={m.glass}><latheGeometry args={[pts, 40]} /></mesh>
      <mesh material={m.cork} position={[0, 0.5, 0]}><cylinderGeometry args={[0.13, 0.11, 0.12, 20]} /></mesh>
      {bubbles && <group ref={b}>{[0, 1, 2].map((i) => <mesh key={i} material={m.liquid}><sphereGeometry args={[0.05, 10, 8]} /></mesh>)}</group>}
    </group>
  );
};

export const TestTube: React.FC<{ liquid?: string }> = ({ liquid = '#ff5fa2' }) => {
  const m = useMemo(() => ({ glass: glass(), liquid: glow(liquid, 1) }), [liquid]);
  return (
    <group rotation={[0, 0, 0.3]}>
      <mesh material={m.glass}><capsuleGeometry args={[0.13, 0.8, 8, 20]} /></mesh>
      <mesh material={m.liquid} position={[0, -0.22, 0]}><capsuleGeometry args={[0.11, 0.35, 8, 20]} /></mesh>
      <mesh material={candy('#ffd23f')} position={[0, 0.52, 0]}><torusGeometry args={[0.14, 0.03, 8, 24]} /></mesh>
    </group>
  );
};

export const Rocket: React.FC<{ color?: string; flame?: boolean }> = ({ color = '#ffffff', flame = true }) => {
  const m = useMemo(() => ({ body: candy(color), red: candy('#ff5fa2'), win: glass('#8fdcff'), rim: candy('#ffd23f', { metalness: 0.3 }), fire: glow('#ffb23f', 4), fire2: glow('#ff5f2e', 3) }), [color]);
  const f = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (f.current) f.current.scale.y = 1 + Math.sin(clock.elapsedTime * 30) * 0.15; });
  return (
    <group>
      <mesh material={m.body}><capsuleGeometry args={[0.22, 0.55, 10, 24]} /></mesh>
      <mesh material={m.red} position={[0, 0.5, 0]}><coneGeometry args={[0.22, 0.32, 24]} /></mesh>
      <mesh material={m.rim} position={[0, 0.12, 0.2]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.09, 0.025, 10, 24]} /></mesh>
      <mesh material={m.win} position={[0, 0.12, 0.2]}><sphereGeometry args={[0.08, 16, 12]} /></mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} material={m.red} position={[Math.sin(i * 2.094) * 0.22, -0.32, Math.cos(i * 2.094) * 0.22]} rotation={[0, i * 2.094, 0]}>
          <boxGeometry args={[0.04, 0.3, 0.2]} />
        </mesh>
      ))}
      {flame && <group ref={f} position={[0, -0.5, 0]}><mesh material={m.fire} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.13, 0.35, 16]} /></mesh><mesh material={m.fire2} position={[0, -0.05, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.08, 0.25, 12]} /></mesh></group>}
    </group>
  );
};

export const DNA: React.FC = () => {
  const m = useMemo(() => [candy('#ff5fa2'), candy('#46c2ff'), candy('#ffd23f'), candy('#3ee0b5')], []);
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * 0.8; });
  return (
    <group ref={g}>
      {Array.from({ length: 10 }).map((_, i) => {
        const y = (i - 4.5) * 0.11, a = i * 0.62;
        return (
          <group key={i} position={[0, y, 0]} rotation={[0, a, 0]}>
            <mesh material={m[0]} position={[0.28, 0, 0]}><sphereGeometry args={[0.07, 14, 12]} /></mesh>
            <mesh material={m[1]} position={[-0.28, 0, 0]}><sphereGeometry args={[0.07, 14, 12]} /></mesh>
            <mesh material={m[2 + (i % 2)]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.56, 8]} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

export const Magnifier: React.FC = () => {
  const m = useMemo(() => ({ rim: candy('#ffd23f', { metalness: 0.2 }), lens: glass('#cfefff'), handle: candy('#7c4dff') }), []);
  return (
    <group rotation={[0, 0, -0.6]}>
      <mesh material={m.rim} position={[0, 0.2, 0]}><torusGeometry args={[0.3, 0.05, 14, 40]} /></mesh>
      <mesh material={m.lens} position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.28, 0.28, 0.04, 32]} /></mesh>
      <mesh material={m.handle} position={[0, -0.3, 0]}><capsuleGeometry args={[0.06, 0.4, 6, 12]} /></mesh>
    </group>
  );
};

export const Ringed: React.FC<{ color?: string; ring?: string }> = ({ color = '#ffb35c', ring = '#c9b3ff' }) => {
  const m = useMemo(() => ({ p: candy(color), r: candy(ring, { transparent: true, opacity: 0.85 }) }), [color, ring]);
  return (
    <group rotation={[0.4, 0, 0.3]}>
      <mesh material={m.p}><sphereGeometry args={[0.32, 32, 24]} /></mesh>
      <mesh material={m.r} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.15]}><torusGeometry args={[0.52, 0.08, 10, 48]} /></mesh>
    </group>
  );
};

export const Magnet: React.FC = () => {
  const m = useMemo(() => ({ red: candy('#ff4d6d'), tip: candy('#e8e8f5', { metalness: 0.5 }) }), []);
  return (
    <group rotation={[0, 0, Math.PI]}>
      <mesh material={m.red} position={[0, 0.05, 0]}><torusGeometry args={[0.25, 0.1, 14, 32, Math.PI]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} material={m.tip} position={[s * 0.25, -0.08, 0]}><cylinderGeometry args={[0.1, 0.1, 0.2, 20]} /></mesh>)}
    </group>
  );
};

export const Star: React.FC<{ color?: string }> = ({ color = '#ffd23f' }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.2 : 0.45, a = (i / 10) * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4 });
    g.center();
    return g;
  }, []);
  const mat = useMemo(() => candy(color, { emissive: color, emissiveIntensity: 0.35 }), [color]);
  return <mesh geometry={geo} material={mat} />;
};

export const Gear: React.FC<{ color?: string }> = ({ color = '#46c2ff' }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); const n = 10;
    for (let i = 0; i < n * 2; i++) { const r = i % 2 ? 0.34 : 0.45; const a0 = (i / (n * 2)) * Math.PI * 2, a1 = ((i + 1) / (n * 2)) * Math.PI * 2; if (i === 0) s.moveTo(Math.cos(a0) * r, Math.sin(a0) * r); else s.lineTo(Math.cos(a0) * r, Math.sin(a0) * r); s.lineTo(Math.cos(a1) * r, Math.sin(a1) * r); }
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.13, 0, Math.PI * 2, true); s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3 }); g.center(); return g;
  }, []);
  const mat = useMemo(() => candy(color), [color]);
  const r = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (r.current) r.current.rotation.z += dt * 0.7; });
  return <mesh ref={r} geometry={geo} material={mat} />;
};

export const Bone: React.FC = () => {
  const mat = useMemo(() => candy('#fff3dc', { roughness: 0.5, clearcoat: 0.3 }), []);
  return (
    <group rotation={[0, 0, 0.7]}>
      <mesh material={mat}><capsuleGeometry args={[0.08, 0.6, 6, 12]} /></mesh>
      {[[-0.08, 0.4], [0.08, 0.4], [-0.08, -0.4], [0.08, -0.4]].map(([x, y], i) => <mesh key={i} material={mat} position={[x, y, 0]}><sphereGeometry args={[0.12, 16, 12]} /></mesh>)}
    </group>
  );
};

export const Crystal: React.FC<{ color?: string }> = ({ color = '#b07cff' }) => {
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({ color, roughness: 0.05, transmission: 0.7, thickness: 0.6, ior: 1.6, iridescence: 1, clearcoat: 1, emissive: color, emissiveIntensity: 0.25 }), [color]);
  return (
    <group>
      <mesh material={mat} scale={[1, 1.6, 1]}><octahedronGeometry args={[0.3, 0]} /></mesh>
      <mesh material={mat} position={[0.22, -0.18, 0.05]} rotation={[0, 0, -0.5]} scale={[0.6, 1, 0.6]}><octahedronGeometry args={[0.25, 0]} /></mesh>
      <mesh material={mat} position={[-0.2, -0.2, -0.05]} rotation={[0, 0, 0.5]} scale={[0.5, 0.9, 0.5]}><octahedronGeometry args={[0.25, 0]} /></mesh>
    </group>
  );
};

export const Heart: React.FC = () => {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(0, -0.35); s.bezierCurveTo(-0.6, 0.05, -0.3, 0.5, 0, 0.22); s.bezierCurveTo(0.3, 0.5, 0.6, 0.05, 0, -0.35);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 5 }); g.center(); return g;
  }, []);
  const mat = useMemo(() => candy('#ff4d7d'), []);
  return <mesh geometry={geo} material={mat} />;
};

export const TOYS = { Atom, Flask, TestTube, Rocket, DNA, Magnifier, Ringed, Magnet, Star, Gear, Bone, Crystal, Heart };
