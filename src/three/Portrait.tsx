// Dev-only page (/__violet/) to look at Violet up close and export her portrait for the speech bubbles.
import React from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Scientist, VIOLET_LOOK } from './Scientist';

export default function Portrait() {
  const face = typeof window !== 'undefined' && window.location.search.includes('face');
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 999, background: face ? 'transparent' : '#2a1166' }}>
      <Canvas dpr={2} gl={{ alpha: true, preserveDrawingBuffer: true }} camera={face ? { position: [0, 1.95, 4.9], fov: 30 } : { position: [0, 1.5, 7], fov: 35 }} onCreated={({ camera }) => camera.lookAt(0, face ? 1.8 : 1.2, 0)}>
        <ambientLight intensity={0.6} />
        <hemisphereLight args={['#fff1ff', '#5a3bb0', 1]} />
        <directionalLight position={[3, 6, 5]} intensity={2} />
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={2} position={[0, 5, 5]} scale={[10, 4, 1]} />
          <Lightformer intensity={1.2} color="#ffc2e6" position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} />
        </Environment>
        <group rotation={[0, face ? 0.18 : 0.35, 0]}><Scientist look={VIOLET_LOOK} /></group>
        {!face && <group position={[2.6, 0, 0]} rotation={[0, -0.6, 0]}><Scientist look={VIOLET_LOOK} sit /></group>}
        {!face && <group position={[-2.6, 0, 0]} rotation={[0, Math.PI + 0.4, 0]}><Scientist look={VIOLET_LOOK} /></group>}
      </Canvas>
    </div>
  );
}
