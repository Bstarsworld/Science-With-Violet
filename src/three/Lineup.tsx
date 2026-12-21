// Dev-only page (/__lineup/) to check every hairstyle and outfit side by side.
import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Scientist } from './Scientist';
import { HAIR_STYLES, PRESETS, HATS } from '../data/island';
import type { Look } from '../store/progress';

export default function Lineup() {
  const q = new URLSearchParams(location.search);
  const mode = q.get('m') || 'hair';
  const yaw = Number(q.get('yaw') || 0.3);
  const looks: Look[] = mode === 'presets'
    ? PRESETS.map((p) => ({ ...p, name: p.label }))
    : mode === 'hats' ? HATS.map((h, i) => ({ ...PRESETS[i % PRESETS.length], name: h, hat: h }))
    : HAIR_STYLES.map((h, i) => ({ name: h, build: i % 2 ? 'girl' : 'boy', skin: ['#f6d3b3', '#8d5532', '#c68a5a', '#5e3620', '#efc39b', '#a86c48'][i % 6], hair: ['#22130c', '#3b2416', '#e0b55a', '#0f0a08'][i % 4], tips: '#c7742e', hairStyle: h, coat: '#ffffff', shirt: '#46c2ff', goggles: 'none', hat: 'none', pet: 'none' } as Look));
  const cols = 6;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 999, background: '#2a1166' }}>
      <Canvas dpr={1.5} camera={{ position: [0, 4.2 - (Math.ceil(looks.length / cols) - 1) * 1.7, 12 + Math.ceil(looks.length / cols) * 4.6], fov: 30 }}>
        <ambientLight intensity={0.7} />
        <hemisphereLight args={['#fff1ff', '#5a3bb0', 1]} />
        <directionalLight position={[3, 6, 8]} intensity={2} />
        <Environment resolution={64} frames={1}><Lightformer intensity={2} position={[0, 5, 5]} scale={[10, 4, 1]} /></Environment>
        {looks.map((l, i) => (
          <group key={i} position={[((i % cols) - (cols - 1) / 2) * 2.6, 4.2 - Math.floor(i / cols) * 3.4, 0]} rotation={[0, yaw, 0]}>
            <Scientist look={l} position={[0, -1.4, 0]} />
          </group>
        ))}
      </Canvas>
    </div>
  );
}
