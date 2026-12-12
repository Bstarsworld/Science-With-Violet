// A small display model of a real rocket, built from its stages. Heights are to scale with each other
// (Saturn V and Starship tower over little Electron and Black Arrow); they are a bit chunkier than the real
// thing so the thin ones still read as rockets.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { RealRocket } from '../data/realRockets';

export const displayHeight = (r: RealRocket) => 0.8 + r.height * 0.022;
const FAT = 1.35;

const Mat: React.FC<{ c: string; m?: number }> = ({ c, m = 0.15 }) => <meshStandardMaterial color={c} roughness={0.45} metalness={m} />;
const Tube: React.FC<{ y: number; h: number; r0: number; r1: number; c: string; x?: number; z?: number }> = ({ y, h, r0, r1, c, x = 0, z = 0 }) =>
  <mesh position={[x, y + h / 2, z]}><cylinderGeometry args={[r1, r0, h, 20]} /><Mat c={c} m={c === '#c9ced8' ? 0.7 : 0.15} /></mesh>;

const Nose: React.FC<{ y: number; h: number; r: number; kind: RealRocket['nose']['kind']; c: string; x?: number; z?: number }> = ({ y, h, r, kind, c, x = 0, z = 0 }) => {
  if (kind === 'fairing') return <group position={[x, y, z]}><mesh position={[0, h * 0.3, 0]}><cylinderGeometry args={[r, r, h * 0.6, 20]} /><Mat c={c} /></mesh><mesh position={[0, h * 0.6, 0]} scale={[1, (h * 0.4) / r, 1]}><sphereGeometry args={[r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c={c} /></mesh></group>;
  if (kind === 'ogive') return <mesh position={[x, y, z]} scale={[1, h / r, 1]}><sphereGeometry args={[r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c={c} m={c === '#c9ced8' ? 0.7 : 0.15} /></mesh>;
  if (kind === 'capsule') return <mesh position={[x, y + h / 2, z]}><cylinderGeometry args={[r * 0.3, r, h, 20]} /><Mat c={c} m={0.4} /></mesh>;
  return <mesh position={[x, y + h / 2, z]}><coneGeometry args={[r, h, 20]} /><Mat c={c} /></mesh>;
};

export const RealRocketModel: React.FC<{ r: RealRocket }> = ({ r }) => {
  const H = displayHeight(r);
  const s = H / r.height, k = s * FAT;
  const parts = useMemo(() => {
    if (r.shuttle) return null;
    let y = 0; const out: React.ReactNode[] = [];
    r.segs.forEach(([len, d, c, dTop], i) => { out.push(<Tube key={'s' + i} y={y} h={len * s} r0={(d / 2) * k} r1={((dTop ?? d) / 2) * k} c={c} />); y += len * s; });
    const last = r.segs[r.segs.length - 1]; const nr = ((r.nose.d ?? last[3] ?? last[1]) / 2) * k;
    out.push(<Nose key="n" y={y} h={r.nose.len * s} r={nr} kind={r.nose.kind} c={r.nose.c} />); y += r.nose.len * s;
    if (r.tower) { const th = H * 0.09; out.push(<mesh key="tw" position={[0, y + th / 2, 0]}><cylinderGeometry args={[0.012, 0.03, th, 6]} /><Mat c="#d84a3a" /></mesh>); }
    const coreR = (r.segs[0][1] / 2) * k;
    if (r.boosters) {
      const b = r.boosters, br = (b.d / 2) * k, bh = b.len * s;
      for (let i = 0; i < b.n; i++) {
        const a = (i / b.n) * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * (coreR + br * 0.92), z = Math.sin(a) * (coreR + br * 0.92);
        out.push(<Tube key={'b' + i} x={x} z={z} y={0} h={bh} r0={br} r1={b.taper ? br * 0.45 : br} c={b.c} />);
        out.push(<Nose key={'bn' + i} x={x} z={z} y={bh} h={b.taper ? bh * 0.08 : br * 2.2} r={b.taper ? br * 0.45 : br} kind="cone" c={b.tip || b.c} />);
      }
    }
    if (r.fins) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; out.push(<mesh key={'f' + i} position={[Math.cos(a) * coreR * 1.15, H * 0.04, Math.sin(a) * coreR * 1.15]} rotation={[0, -a, 0]}><boxGeometry args={[coreR * 0.7, H * 0.08, 0.012]} /><Mat c={r.fins} /></mesh>); }
    if (r.legs) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; out.push(<mesh key={'l' + i} position={[Math.cos(a) * coreR * 1.3, H * 0.04, Math.sin(a) * coreR * 1.3]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]}><boxGeometry args={[0.018, H * 0.12, 0.018]} /><Mat c="#3a3a44" /></mesh>); }
    if (r.grid) { const gy = (r.segs[0][0]) * s - H * 0.03; for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; out.push(<mesh key={'g' + i} position={[Math.cos(a) * coreR * 1.15, gy, Math.sin(a) * coreR * 1.15]} rotation={[0, -a, 0]}><boxGeometry args={[coreR * 0.35, coreR * 0.35, 0.01]} /><Mat c="#555560" /></mesh>); } }
    return out;
  }, [r, s, k, H]);

  if (r.shuttle) {
    // the orange tank, two white boosters and the orbiter on its back
    const tr = 4.2 * k, th = 47 * s, br = 1.85 * k, bh = 45.5 * s;
    return (
      <group>
        <Tube y={0} h={th * 0.9} r0={tr} r1={tr} c="#e8873a" /><Nose y={th * 0.9} h={th * 0.12} r={tr} kind="ogive" c="#e8873a" />
        {[-1, 1].map((sd) => <group key={sd}><Tube x={sd * (tr + br * 0.9)} y={0} h={bh * 0.9} r0={br} r1={br} c="#f4f4f2" /><Nose x={sd * (tr + br * 0.9)} y={bh * 0.9} h={bh * 0.1} r={br} kind="cone" c="#f4f4f2" /></group>)}
        <group position={[0, H * 0.08, tr + 1.6 * k]}>
          <mesh position={[0, th * 0.33, 0]}><capsuleGeometry args={[1.9 * k, th * 0.5, 6, 14]} /><Mat c="#f4f4f2" /></mesh>
          <mesh position={[0, th * 0.72, 0]}><coneGeometry args={[1.9 * k, th * 0.12, 14]} /><Mat c="#2a2a30" /></mesh>
          <mesh position={[0, th * 0.2, 0.3 * k]}><boxGeometry args={[11 * k, th * 0.34, 0.6 * k]} /><Mat c="#f4f4f2" /></mesh>
          <mesh position={[0, th * 0.12, 2.4 * k]}><boxGeometry args={[0.4 * k, th * 0.18, 3 * k]} /><Mat c="#f4f4f2" /></mesh>
        </group>
      </group>
    );
  }
  return <group>{parts}</group>;
};
