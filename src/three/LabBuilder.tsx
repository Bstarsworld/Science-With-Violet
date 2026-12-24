// My Lab: a 3D room on your own lot. Build mode places science gear, furniture and blocks; play mode lets you walk around and use everything.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { FastCanvas } from './FastCanvas';
import { Model, pattern } from './Furniture';
export { Model } from './Furniture';
import {useFrame, useThree, type ThreeEvent} from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer, Sparkles } from '@react-three/drei';
import { Player } from './RoomPlay';
import type { Look } from '../store/progress';
import type { LabState, Placed } from '../store/labs';
import { WALLS, FLOORS, STORY, floorOf, type Plot } from '../data/labs';
import { dims, worldPos, type Act } from '../utils/roomPlan';
import { ROCK, type Actor } from '../utils/actor';
import { LabGuests } from './LabGuests';
import { soundFx } from '../utils/audio';

export type Cell = { x: number; z: number; wall?: 'back' | 'left' };
export type Ghost = { id: string; x: number; z: number; y: number; r: number; c?: string; wall?: 'back' | 'left'; ok: boolean } | null;
export const WALL_H = 4.2;
const SUN = '#ffd23f';

const PlacedItem: React.FC<{ it: Placed; N: number; selected: boolean; off: boolean; actor: React.RefObject<Actor>; onClick: (e: ThreeEvent<MouseEvent>) => void; onMove: (e: ThreeEvent<PointerEvent>) => void; onDown?: (e: ThreeEvent<PointerEvent>) => void }> = ({ it, N, selected, off, actor, onClick, onMove, onDown }) => {
  const { p, rot } = worldPos(it, N);
  const [w, d] = dims(it.id, 0);
  const inner = useRef<THREE.Group>(null), moved = useRef(false), was = useRef(false);
  // it wiggles, bounces or takes off while someone plays with it
  useFrame(() => {
    const a = actor.current, o = inner.current; if (!o) return;
    const how = a?.act?.it.u === it.u && a.phase === 'do' ? a.act.play.item : undefined;
    if (!how) { if (moved.current) { moved.current = false; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); } return; }
    const t = a.t, on = Math.min(1, t * 3); moved.current = true;
    if (how === 'shake') { o.position.x = Math.sin(t * 34) * 0.018 * on; o.rotation.z = Math.sin(t * 27) * 0.02 * on; }
    else if (how === 'bounce') { const k = Math.abs(Math.sin(t * 6.6)); o.position.y = it.wall ? 0 : k * 0.12 * on; o.scale.set(1 + (1 - k) * 0.06, 1 - (1 - k) * 0.08, 1 + (1 - k) * 0.06); }
    else if (how === 'wobble') o.rotation.z = Math.sin(t * 6) * 0.09 * on;
    else if (how === 'rock') o.rotation.z = ROCK(t);
    else if (how === 'launch') { const k = Math.min(1, Math.max(0, (t - 1) / 3.2)); o.position.y = Math.sin(k * Math.PI) * 2.1; o.position.x = k > 0 && k < 1 ? Math.sin(t * 40) * 0.012 : 0; }
  });
  // lights: dark when they're switched off (same number of lamps in the room, so nothing has to be rebuilt)
  useEffect(() => {
    if (!off && !was.current) return; was.current = true;
    inner.current?.traverse((o) => {
      const L = o as THREE.PointLight, M = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (L.isPointLight) { L.userData.on ??= L.intensity; L.intensity = off ? 0 : L.userData.on; }
      if (M && !Array.isArray(M) && M.emissiveIntensity !== undefined) { M.userData.on ??= M.emissiveIntensity; M.emissiveIntensity = off ? 0 : M.userData.on; }
    });
  }, [off, it.c]);
  return (
    <group position={p} rotation={[0, rot, 0]} onClick={onClick} onPointerMove={onMove} onPointerDown={onDown}>
      <group ref={inner}><Model id={it.id} c={it.c} /></group>
      {selected && <mesh position={[0, it.wall ? 0 : 0.04, it.wall ? 0.1 : 0]} rotation={it.wall ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}><ringGeometry args={[Math.max(w, d) * 0.55, Math.max(w, d) * 0.64, 40]} /><meshBasicMaterial color={SUN} toneMapped={false} /></mesh>}
    </group>
  );
};

// ---------------- the room ----------------
export type LabProps = {
  plot: Plot; lab: LabState; look: Look; mode: 'build' | 'explore'; ghost: Ghost; selected: number | null;
  onHover: (c: Cell | null) => void; onCell: (c: Cell) => void; onItem: (it: Placed, c: Cell) => void;
  actor: React.RefObject<Actor>; onStep: (act: Act, step: number) => void; // the kid in play mode, and what they just started doing (components/RoomPlay.tsx)
  online?: boolean; // friends can be in the lab with you
  level?: number; stories?: number; // which floor you're on, and how many the home has
  onItemDown?: (it: Placed, e: PointerEvent) => void; // pressed on something (to drag it)
};
export default function LabBuilder(props: LabProps) {
  const N = props.plot.size;
  return (
    <FastCanvas seeThrough loading="Unlocking your lab…" dpr={[1, 1.75]} camera={{ position: [N * 1.05, N * 1.15, N * 1.4], fov: 40, near: 0.1, far: 300 }} gl={{ antialias: true, alpha: true }}>
      <Room {...props} />
      <FitCamera N={N} />
      <LevelCam level={props.level || 0} />
      <FollowPlay actor={props.actor} on={props.mode === 'explore'} level={props.level || 0} />
      <OrbitControls target={[0, -0.9, 0]} enablePan={false} minPolarAngle={0.35} maxPolarAngle={1.28} minDistance={N * 0.6} maxDistance={N * 2.6} minAzimuthAngle={-0.35} maxAzimuthAngle={1.9} makeDefault />
    </FastCanvas>
  );
}

// going upstairs: the camera (and what it looks at) moves up with you
function LevelCam({ level }: { level: number }) {
  const { camera, controls } = useThree();
  const was = useRef(level);
  React.useEffect(() => {
    const dy = (level - was.current) * STORY; was.current = level; if (!dy) return;
    camera.position.y += dy;
    const c = controls as unknown as { target?: THREE.Vector3; update?: () => void } | null;
    if (c?.target) { c.target.y += dy; c.update?.(); }
  }, [level, camera, controls]);
  return null;
}

// while the kid plays with something, the camera glides over and closer so it's in the middle of the screen, then glides back
function FollowPlay({ actor, on, level }: { actor: React.RefObject<Actor>; on: boolean; level: number }) {
  const { camera, controls } = useThree();
  const at = useRef(new THREE.Vector3()), near = useRef(1), want = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const a = actor.current, c = controls as unknown as { target?: THREE.Vector3 } | null; if (!c?.target) return;
    const busy = on && !!a?.act && a.phase !== 'walk', high = a?.act?.play.move === 'bounce' || a?.act?.play.move === 'float' || a?.act?.play.move === 'hop', q = 1 - Math.exp(-dt * 2.6);
    const zoom = near.current + ((busy ? (high ? 0.85 : 0.66) : 1) - near.current) * q;
    if (Math.abs(zoom - near.current) > 1e-5) { camera.position.sub(c.target).multiplyScalar(zoom / near.current).add(c.target); near.current = zoom; }
    if (busy && a?.act) { const b = a.act.on || a.act.stand; want.set(b[0] * 0.85, Math.max(0, b[1] - level * STORY) * 0.5 + (high ? 2.1 : 1.1), b[2] * 0.85); } else want.set(0, 0, 0);
    if (at.current.distanceToSquared(want) < 1e-5) return;
    want.sub(at.current).multiplyScalar(q); at.current.add(want); camera.position.add(want); c.target.add(want);
  });
  return null;
}

// start far enough back that the whole room fits, closer on wide screens, further on phones
function FitCamera({ N }: { N: number }) {
  const { camera, size } = useThree();
  React.useLayoutEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect < 0.8 ? 2.1 : aspect < 1.2 ? 1.6 : 1.25;
    camera.position.set(N * 0.72 * k, N * 0.8 * k, N * 0.95 * k);
    camera.lookAt(0, -0.9, 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [N]);
  return null;
}

function Room({ plot, lab, look, mode, ghost, selected, onHover, onCell, onItem, actor, onStep, online, level = 0, stories = 1, onItemDown }: LabProps) {
  const N = plot.size;
  const wall = WALLS.find((w) => w.id === lab.wall) || WALLS[0];
  const floor = FLOORS.find((f) => f.id === lab.floor) || FLOORS[0];
  const floorTex = useMemo(() => pattern(floor.pattern, floor.color, N / 2), [floor, N]);
  const wallTex = useMemo(() => pattern(wall.pattern, wall.color, N / 2), [wall, N]);
  const clicky = (e: ThreeEvent<MouseEvent>) => e.delta < 8;
  const cellOf = (p: THREE.Vector3): Cell => ({ x: Math.min(N - 1, Math.max(0, Math.floor(p.x + N / 2))), z: Math.min(N - 1, Math.max(0, Math.floor(p.z + N / 2))) });
  const wallCell = (e: ThreeEvent<PointerEvent | MouseEvent>, side: 'back' | 'left'): Cell => ({ x: Math.max(0, Math.min(N - 1, Math.floor((side === 'back' ? e.point.x : e.point.z) + N / 2))), z: 0, wall: side });
  const ghostPos = ghost ? worldPos(ghost, N) : null;
  // dragging furniture: the camera holds still until you let go
  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null;
  React.useEffect(() => { const up = () => { if (controls) controls.enabled = true; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); return () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; }, [controls]);
  const [off, setOff] = useState<number[]>([]); // lights that are switched off
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 }), [wallTex]);
  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={['#fff4ff', '#6a4bd0', 0.9]} />
      <directionalLight position={[N * 0.6, N * 1.2, N * 0.8]} intensity={1.8} />
      <Environment resolution={64} frames={1}><Lightformer intensity={1.5} position={[0, 6, 6]} scale={[12, 6, 1]} /><Lightformer intensity={0.8} color="#ffc2e6" position={[-6, 3, 0]} rotation-y={Math.PI / 2} scale={[6, 4, 1]} /></Environment>

      {/* the lot: a chunk of the planet with the lab on it */}
      <mesh position={[0, -0.75, 0]}><cylinderGeometry args={[N * 0.8, N * 0.66, 1.3, 48]} /><meshStandardMaterial color={plot.ground} roughness={0.85} /></mesh>
      <mesh position={[0, -1.4 - N * 0.3, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[N * 0.66, N * 0.6, 48]} /><meshStandardMaterial color={new THREE.Color(plot.ground).multiplyScalar(0.72)} roughness={0.9} /></mesh>
      {/* floor */}
      <mesh position={[0, -0.1, 0]}><boxGeometry args={[N + 0.3, 0.2, N + 0.3]} /><meshStandardMaterial color="#ffffff" /></mesh>
      {Array.from({ length: Math.min(stories, level + 1) }, (_, k) => { const y0 = k * STORY, here = k === level, wh = k < level ? STORY : WALL_H; return (
        <group key={k} position={[0, y0, 0]}>
          {k > 0 && <mesh position={[0, -0.15, 0]}><boxGeometry args={[N + 0.5, 0.3, N + 0.5]} /><meshStandardMaterial color="#ffffff" /></mesh>}
          {k > 0 && <mesh position={[0, -0.32, N / 2 + 0.26]}><boxGeometry args={[N + 0.5, 0.06, 0.06]} /><meshStandardMaterial color="#7c4dff" /></mesh>}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}
            onPointerMove={here ? (e) => { e.stopPropagation(); onHover(cellOf(e.point)); } : undefined} onPointerLeave={here ? () => onHover(null) : undefined}
            onClick={here ? (e) => { if (!clicky(e)) return; e.stopPropagation(); onCell(cellOf(e.point)); } : undefined}>
            <planeGeometry args={[N, N]} /><meshStandardMaterial map={floorTex} roughness={0.7} />
          </mesh>
          {here && mode === 'build' && <gridHelper args={[N, N, '#ffffff', '#ffffff']} position={[0, 0.012, 0]} material-transparent material-opacity={0.25} />}
          {/* the two back walls */}
          <mesh material={wallMat} position={[0, wh / 2, -N / 2 - 0.1]} onPointerMove={here ? (e) => { e.stopPropagation(); onHover(wallCell(e, 'back')); } : undefined} onClick={here ? (e) => { if (!clicky(e)) return; e.stopPropagation(); onCell(wallCell(e, 'back')); } : undefined}>
            <boxGeometry args={[N + 0.3, wh, 0.2]} />
          </mesh>
          <mesh material={wallMat} position={[-N / 2 - 0.1, wh / 2, 0]} onPointerMove={here ? (e) => { e.stopPropagation(); onHover(wallCell(e, 'left')); } : undefined} onClick={here ? (e) => { if (!clicky(e)) return; e.stopPropagation(); onCell(wallCell(e, 'left')); } : undefined}>
            <boxGeometry args={[0.2, wh, N + 0.1]} />
          </mesh>
          <mesh position={[0, 0.12, -N / 2 + 0.02]}><boxGeometry args={[N, 0.24, 0.06]} /><meshStandardMaterial color="#ffffff" /></mesh>
          <mesh position={[-N / 2 + 0.02, 0.12, 0]}><boxGeometry args={[0.06, 0.24, N]} /><meshStandardMaterial color="#ffffff" /></mesh>
          {k === level && <>
            <mesh position={[0, WALL_H + 0.08, -N / 2 - 0.1]}><boxGeometry args={[N + 0.5, 0.18, 0.4]} /><meshStandardMaterial color="#7c4dff" /></mesh>
            <mesh position={[-N / 2 - 0.1, WALL_H + 0.08, 0]}><boxGeometry args={[0.4, 0.18, N + 0.5]} /><meshStandardMaterial color="#7c4dff" /></mesh>
          </>}
        </group>); })}
      {/* the staircase up the side of the house (2- and 3-floor homes) */}
      {stories > 1 && <Stairs N={N} to={Math.max(level, 1)} />}

      {/* everything in the lab */}
      {lab.items.filter((it) => floorOf(it.y) <= level).map((it) => (
        <PlacedItem key={it.u} it={it} N={N} selected={selected === it.u} off={off.includes(it.u)} actor={actor}
          onDown={onItemDown && floorOf(it.y) === level ? (e) => { e.stopPropagation(); if (controls) controls.enabled = false; onItemDown(it, e.nativeEvent); } : undefined}
          onMove={(e) => { if (mode !== 'build') return; e.stopPropagation(); onHover(it.wall ? { x: it.x, z: 0, wall: it.wall } : cellOf(e.point)); }}
          onClick={(e) => { if (!clicky(e)) return; e.stopPropagation(); onItem(it, it.wall ? { x: it.x, z: 0, wall: it.wall } : cellOf(e.point)); }} />
      ))}

      {/* what you're about to place */}
      {mode === 'build' && ghost && ghostPos && (
        <group position={ghostPos.p} rotation={[0, ghostPos.rot, 0]}>
          <Model id={ghost.id} c={ghost.c} />
          {!ghost.wall && (() => { const [w, d] = dims(ghost.id, 0); return <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshBasicMaterial color={ghost.ok ? '#3ee0b5' : '#ff4d4d'} transparent opacity={0.45} depthWrite={false} /></mesh>; })()}
          {ghost.wall && (() => { const [w] = dims(ghost.id, 0); return <mesh position={[0, 0, 0.12]}><planeGeometry args={[w, 1.2]} /><meshBasicMaterial color={ghost.ok ? '#3ee0b5' : '#ff4d4d'} transparent opacity={0.3} depthWrite={false} /></mesh>; })()}
        </group>
      )}

      {mode === 'explore' && <Player look={look} actor={actor} lab={lab} N={N} online={online} onStep={(act, step) => { if (act.play.toggle && step === 0) { soundFx.playPop(1.6); setOff((l) => (l.includes(act.it.u) ? l.filter((u) => u !== act.it.u) : [...l, act.it.u])); } onStep(act, step); }} />}
      {online && <LabGuests />}
      <Sparkles count={24} scale={[N, 3, N]} position={[0, 2, 0]} size={3} color="#ffffff" speed={0.3} opacity={0.5} />
    </>
  );
}

/** a zig-zag staircase on the outside of the house, from the ground up to the floor you're on */
const Stairs: React.FC<{ N: number; to: number }> = ({ N, to }) => {
  const steps = 10, rise = STORY / steps;
  return (
    <group position={[N / 2 + 0.75, 0, 0]}>
      {Array.from({ length: to }, (_, f) => Array.from({ length: steps }, (_, i) => {
        const dir = f % 2 ? -1 : 1, z = dir * (-N / 2 + 0.6 + (i * (N - 1.2)) / steps);
        return <mesh key={`${f}-${i}`} position={[0, f * STORY + (i + 1) * rise - 0.1, z]}><boxGeometry args={[1.1, 0.16, (N - 1.2) / steps + 0.02]} /><meshStandardMaterial color={i % 2 ? '#ffd23f' : '#ffe680'} /></mesh>;
      }))}
      {Array.from({ length: to }, (_, f) => <mesh key={'rail' + f} position={[0.55, f * STORY + STORY / 2 + 0.5, 0]} rotation={[(f % 2 ? 1 : -1) * Math.atan2(STORY, N - 1.2), 0, 0]}><boxGeometry args={[0.06, 0.06, Math.hypot(STORY, N - 1.2)]} /><meshStandardMaterial color="#7c4dff" /></mesh>)}
    </group>
  );
};
