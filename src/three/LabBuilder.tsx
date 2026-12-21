// My Lab: a 3D room on your own lot. Build mode places science gear, furniture and blocks; explore mode lets you walk around.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { FastCanvas } from './FastCanvas';
import { Model, pattern } from './Furniture';
export { Model } from './Furniture';
import {useFrame, useThree, type ThreeEvent} from '@react-three/fiber';
import { OrbitControls, Environment, Lightformer, Sparkles } from '@react-three/drei';
import { Scientist } from './Scientist';
import type { Look } from '../store/progress';
import type { LabState, Placed } from '../store/labs';
import { itemById, WALLS, FLOORS, STORY, floorOf, type Plot } from '../data/labs';
import { LabGuests, MyBubble } from './OnlinePlayers';
import { move as sendMove } from '../net/mmo';

export type Cell = { x: number; z: number; wall?: 'back' | 'left' };
export type Ghost = { id: string; x: number; z: number; y: number; r: number; c?: string; wall?: 'back' | 'left'; ok: boolean } | null;
export const WALL_Y = 2.3, WALL_H = 4.2;

// footprint after turning: odd turns swap width and depth
export const dims = (id: string, r: number) => { const it = itemById(id); const w = it?.w || 1, d = it?.d || 1; return r % 2 ? [d, w] : [w, d]; };

type V = [number, number, number];
const SUN = '#ffd23f';

// ---------------- where things go ----------------
export function worldPos(it: { id: string; x: number; z: number; y: number; r: number; wall?: 'back' | 'left' }, N: number): { p: V; rot: number } {
  const [w, d] = dims(it.id, it.wall ? 0 : it.r);
  if (it.wall === 'back') return { p: [-N / 2 + it.x + w / 2, WALL_Y + it.y, -N / 2 + 0.06], rot: 0 }; // (y is the floor it's on)
  if (it.wall === 'left') return { p: [-N / 2 + 0.06, WALL_Y + it.y, -N / 2 + it.x + w / 2], rot: Math.PI / 2 };
  return { p: [-N / 2 + it.x + w / 2, it.y, -N / 2 + it.z + d / 2], rot: (it.r * Math.PI) / 2 };
}

const PlacedItem: React.FC<{ it: Placed; N: number; selected: boolean; onClick: (e: ThreeEvent<MouseEvent>) => void; onMove: (e: ThreeEvent<PointerEvent>) => void; onDown?: (e: ThreeEvent<PointerEvent>) => void }> = ({ it, N, selected, onClick, onMove, onDown }) => {
  const { p, rot } = worldPos(it, N);
  const [w, d] = dims(it.id, 0);
  return (
    <group position={p} rotation={[0, rot, 0]} onClick={onClick} onPointerMove={onMove} onPointerDown={onDown}>
      <Model id={it.id} c={it.c} />
      {selected && <mesh position={[0, it.wall ? 0 : 0.04, it.wall ? 0.1 : 0]} rotation={it.wall ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}><ringGeometry args={[Math.max(w, d) * 0.55, Math.max(w, d) * 0.64, 40]} /><meshBasicMaterial color={SUN} toneMapped={false} /></mesh>}
    </group>
  );
};

// ---------------- the player in explore mode ----------------
const Walker: React.FC<{ look: Look; target: React.MutableRefObject<{ x: number; y: number; z: number } | null>; start: V; hop: React.MutableRefObject<number>; online?: boolean }> = ({ look, target, start, hop, online }) => {
  const g = useRef<THREE.Group>(null); const walk = useRef(0);
  useFrame((_, dt) => {
    const o = g.current; if (!o) return;
    const t = target.current;
    if (t) {
      const dx = t.x - o.position.x, dz = t.z - o.position.z, dist = Math.hypot(dx, dz);
      if (dist > 0.05) { const step = Math.min(dist, dt * 2.6); o.position.x += (dx / dist) * step; o.position.z += (dz / dist) * step; o.rotation.y = Math.atan2(dx, dz); walk.current = Math.min(1, walk.current + dt * 4); }
      else walk.current = Math.max(0, walk.current - dt * 4);
      o.position.y += (t.y - o.position.y) * Math.min(1, dt * 10);
    }
    if (online) sendMove([o.position.x, o.position.y, o.position.z, o.rotation.y, walk.current > 0.5 ? 1 : 0]);
  });
  return <group ref={g} position={start}><Scientist look={look} walk={walk} happy={hop} scale={0.6} />{online && <MyBubble y={2.75} />}</group>;
};

// ---------------- the room ----------------
export type LabProps = {
  plot: Plot; lab: LabState; look: Look; mode: 'build' | 'explore'; ghost: Ghost; selected: number | null;
  onHover: (c: Cell | null) => void; onCell: (c: Cell) => void; onItem: (it: Placed, c: Cell) => void;
  walkTarget: React.MutableRefObject<{ x: number; y: number; z: number } | null>; hop: React.MutableRefObject<number>;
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

function Room({ plot, lab, look, mode, ghost, selected, onHover, onCell, onItem, walkTarget, hop, online, level = 0, stories = 1, onItemDown }: LabProps) {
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
  const base = level * STORY;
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
        <PlacedItem key={it.u} it={it} N={N} selected={selected === it.u}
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

      {mode === 'explore' && <Walker look={look} target={walkTarget} start={[0.5, base, N / 2 - 1.5]} hop={hop} online={online} />}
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
