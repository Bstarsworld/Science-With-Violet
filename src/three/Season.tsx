// Earth follows the real seasons (by the kid's own clock, see data/holidays.ts):
// winter = falling snow and snow mounds, spring = blossoms, tulips, petals and butterflies,
// summer = sunflowers, berry bushes and butterflies, fall = leaf piles, mushrooms and falling leaves.
// The ground and tree colors change too (Terrain.tsx and Trees in Town.tsx). Holidays sit on top of this.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { candy } from './Toys';
import { OnGround, townPoint, buildingPoint, BUILDINGS, homePoint, carportPoint, holiPoint, telePoint } from './Town';
import { TR, town } from './planet';
import { terrainHeight, terrainSolids } from './Terrain';
import type { Season } from '../data/holidays';import { earthBusy } from '../data/earth';


const deg = Math.PI / 180;
const cache = new Map<string, THREE.Material>();
const mat = (c: string) => { let m = cache.get(c); if (!m) cache.set(c, (m = candy(c))); return m; };

type Kind = 'mound' | 'tulips' | 'blossomBush' | 'sunflower' | 'berryBush' | 'leaves' | 'mushroom';
type Look = { props: Kind[]; butterflies: number; fall?: { colors: string[]; size: number; speed: [number, number]; sway: number; count: number } };
const LOOK: Record<Season, Look> = {
  winter: { props: ['mound', 'mound'], butterflies: 0, fall: { colors: ['#ffffff'], size: 0.22, speed: [1.1, 2.2], sway: 0.5, count: 900 } },
  spring: { props: ['tulips', 'blossomBush', 'tulips'], butterflies: 7, fall: { colors: ['#ffb3d1', '#ffd6e8', '#ffffff'], size: 0.2, speed: [0.5, 1], sway: 1.2, count: 320 } },
  summer: { props: ['sunflower', 'berryBush', 'sunflower'], butterflies: 7 },
  fall: { props: ['leaves', 'mushroom', 'leaves'], butterflies: 0, fall: { colors: ['#ff8a2a', '#e8452c', '#ffc93c', '#c8652a'], size: 0.32, speed: [0.7, 1.3], sway: 1.6, count: 260 } },
};

/** places around town for the season's little things: not in the sea, a mountain, a shop, a home or the town square's big pieces */
function useSpots() {
  return useMemo(() => {
    const keep: THREE.Vector3[] = [];
    const avoid = [...BUILDINGS.map((b) => buildingPoint(b.az)), ...[0, 1, 2, 3, 4].flatMap((k) => [homePoint(k), carportPoint(k)]), holiPoint(), telePoint()].map((p) => new THREE.Vector3(...p).normalize());
    for (let i = 0; i < 60 && keep.length < 28; i++) {
      const polar = town(24 + ((i * 17.3) % 46)), az = i * 137.5 * deg;
      const n = new THREE.Vector3(...townPoint(polar, az)).normalize();
      if (terrainHeight(n) < -0.05) continue;
      if (earthBusy(n)) continue; // not on Earth's roads
      if (terrainSolids().some((x) => x.n.distanceTo(n) * TR < x.r + 1)) continue;
      if (avoid.some((a) => a.distanceTo(n) * TR < 5)) continue;
      if (keep.some((k) => k.distanceTo(n) * TR < 3)) continue;
      keep.push(n);
    }
    return keep.map((n) => n.clone().multiplyScalar(TR).toArray() as [number, number, number]);
  }, []);
}

export const SeasonDecor: React.FC<{ season: Season }> = ({ season }) => {
  const look = LOOK[season], spots = useSpots();
  return (
    <>
      {spots.map((p, i) => <OnGround key={`${season}${i}`} p={p} face={i * 1.3}><Thing kind={look.props[i % look.props.length]} seed={i} /></OnGround>)}
      {look.butterflies > 0 && <Butterflies spots={spots.slice(0, look.butterflies)} />}
      {look.fall && <Falling key={season} {...look.fall} />}
    </>
  );
};

const Thing: React.FC<{ kind: Kind; seed: number }> = ({ kind, seed }) => {
  switch (kind) {
    case 'mound': return <group>{[0, 1, 2].map((k) => <mesh key={k} material={mat('#f4f8ff')} position={[(k - 1) * 0.7, 0, (k % 2) * 0.4]} scale={[1, 0.45, 0.9]}><sphereGeometry args={[0.6 + (k % 2) * 0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>)}</group>;
    case 'tulips': return <group>{[0, 1, 2, 3, 4].map((k) => { const c = ['#ff4f6d', '#ffd23f', '#ff9ad0', '#b07cff', '#ff7a3d'][(seed + k) % 5]; return (
      <group key={k} position={[Math.cos(k * 1.26) * 0.45, 0, Math.sin(k * 1.26) * 0.45]}>
        <mesh material={mat('#2f9e57')} position={[0, 0.35, 0]}><cylinderGeometry args={[0.03, 0.03, 0.7, 6]} /></mesh>
        <mesh material={mat(c)} position={[0, 0.78, 0]}><cylinderGeometry args={[0.13, 0.07, 0.22, 8]} /></mesh>
      </group>); })}</group>;
    case 'blossomBush': return <group><mesh material={mat('#7bdc5a')} position={[0, 0.45, 0]}><sphereGeometry args={[0.6, 14, 10]} /></mesh>{[0, 1, 2, 3, 4, 5, 6].map((k) => <mesh key={k} material={mat(k % 2 ? '#ffb3d1' : '#ffffff')} position={[Math.cos(k * 0.9) * 0.48, 0.5 + Math.sin(k * 2.1) * 0.25, Math.sin(k * 0.9) * 0.48]}><sphereGeometry args={[0.1, 8, 6]} /></mesh>)}</group>;
    case 'sunflower': return <group>{[0, 1].map((k) => (
      <group key={k} position={[(k - 0.5) * 0.7, 0, 0]} scale={1 - k * 0.15}>
        <mesh material={mat('#3f9a3a')} position={[0, 0.9, 0]}><cylinderGeometry args={[0.05, 0.06, 1.8, 6]} /></mesh>
        <group position={[0, 1.85, 0.05]} rotation={[0.35, 0, 0]}>
          <mesh material={mat('#6b3f1f')} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.08, 14]} /></mesh>
          {Array.from({ length: 10 }, (_, j) => <mesh key={j} material={mat('#ffd23f')} position={[Math.cos(j * 0.628) * 0.32, Math.sin(j * 0.628) * 0.32, 0]} rotation={[0, 0, j * 0.628]} scale={[1.6, 0.6, 0.3]}><sphereGeometry args={[0.1, 8, 6]} /></mesh>)}
        </group>
      </group>))}</group>;
    case 'berryBush': return <group><mesh material={mat('#2f9e57')} position={[0, 0.45, 0]}><sphereGeometry args={[0.62, 14, 10]} /></mesh>{[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} material={mat('#e8202a')} position={[Math.cos(k * 1.05) * 0.52, 0.45 + Math.sin(k * 1.7) * 0.3, Math.sin(k * 1.05) * 0.52]}><sphereGeometry args={[0.07, 8, 6]} /></mesh>)}</group>;
    case 'leaves': return <group>{Array.from({ length: 9 }, (_, k) => <mesh key={k} material={mat(['#ff8a2a', '#e8452c', '#ffc93c', '#c8652a'][(seed + k) % 4])} position={[Math.cos(k * 2.4) * 0.45 * (k % 3) / 2, 0.08 + (k % 3) * 0.08, Math.sin(k * 2.4) * 0.45 * (k % 3) / 2]} scale={[1, 0.35, 1]}><sphereGeometry args={[0.38 - (k % 3) * 0.08, 10, 8]} /></mesh>)}</group>;
    case 'mushroom': return <group>{[0, 1, 2].map((k) => (
      <group key={k} position={[(k - 1) * 0.4, 0, (k % 2) * 0.3]} scale={1 - k * 0.2}>
        <mesh material={mat('#f3ead8')} position={[0, 0.2, 0]}><cylinderGeometry args={[0.07, 0.09, 0.4, 8]} /></mesh>
        <mesh material={mat('#e8202a')} position={[0, 0.4, 0]}><sphereGeometry args={[0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
        {[0, 1, 2].map((j) => <mesh key={j} material={mat('#ffffff')} position={[Math.cos(j * 2.1) * 0.14, 0.58, Math.sin(j * 2.1) * 0.14]}><sphereGeometry args={[0.04, 6, 4]} /></mesh>)}
      </group>))}</group>;
  }
  return null;
};

/** butterflies flutter in little loops over the flowers */
const Butterflies: React.FC<{ spots: [number, number, number][] }> = ({ spots }) => {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const wings = useMemo(() => ['#ff9ad0', '#ffd23f', '#46c2ff', '#b07cff', '#ff7a3d'].map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6 })), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const a = t * (0.6 + (i % 3) * 0.15) + i * 2;
      g.position.set(Math.cos(a) * 1.6, 1.3 + Math.sin(t * 1.7 + i) * 0.35, Math.sin(a) * 1.6);
      g.rotation.y = -a; // face the way it flies
      const flap = Math.sin(t * 14 + i) * 0.9;
      (g.children[0] as THREE.Object3D).rotation.z = flap; (g.children[1] as THREE.Object3D).rotation.z = -flap;
    });
  });
  return <>{spots.map((p, i) => (
    <OnGround key={i} p={p}>
      <group ref={(g) => { refs.current[i] = g; }} scale={0.7}>
        <group><mesh material={wings[i % wings.length]} position={[0.2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.22, 10]} /></mesh></group>
        <group><mesh material={wings[i % wings.length]} position={[-0.2, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.22, 10]} /></mesh></group>
        <mesh material={mat('#2a1a3a')}><capsuleGeometry args={[0.035, 0.22, 4, 6]} /></mesh>
      </group>
    </OnGround>))}</>;
};

/** snow, petals or leaves drifting down around wherever you are */
const Falling: React.FC<{ colors: string[]; size: number; speed: [number, number]; sway: number; count: number }> = ({ colors, size, speed, sway, count: N }) => {
  const R = 24, H = 18;
  const { camera } = useThree();
  const f = useMemo(() => {
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), geo = new THREE.BufferGeometry(), c = new THREE.Color();
    for (let i = 0; i < N; i++) { c.set(colors[i % colors.length]); col.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d')!;
    const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const m = new THREE.PointsMaterial({ size, map: new THREE.CanvasTexture(cv), vertexColors: true, transparent: true, alphaTest: 0.2, depthWrite: false, toneMapped: false });
    const sp = Float32Array.from({ length: N }, () => speed[0] + Math.random() * (speed[1] - speed[0])), ph = Float32Array.from({ length: N }, () => Math.random() * 6.283);
    return { pos, geo, m, sp, ph, ready: false, n: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), p: new THREE.Vector3(), d: new THREE.Vector3() };
  }, [N, colors, size, speed]);
  const drop = (i: number, high: boolean) => { // a new one somewhere above the ground near the camera
    const r = Math.sqrt(Math.random()) * R, t = Math.random() * 6.283, h = high ? H * (0.7 + Math.random() * 0.3) : Math.random() * H;
    f.p.copy(f.n).multiplyScalar(TR + h).addScaledVector(f.a, Math.cos(t) * r).addScaledVector(f.b, Math.sin(t) * r);
    f.pos[i * 3] = f.p.x; f.pos[i * 3 + 1] = f.p.y; f.pos[i * 3 + 2] = f.p.z;
  };
  useFrame((st, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), time = st.clock.elapsedTime;
    f.n.copy(camera.position).normalize();
    f.a.set(0, 1, 0); if (Math.abs(f.n.y) > 0.9) f.a.set(1, 0, 0); f.a.cross(f.n).normalize(); f.b.crossVectors(f.n, f.a);
    if (!f.ready) { for (let i = 0; i < N; i++) drop(i, false); f.ready = true; }
    for (let i = 0; i < N; i++) {
      f.p.set(f.pos[i * 3], f.pos[i * 3 + 1], f.pos[i * 3 + 2]);
      const len = f.p.length(); f.d.copy(f.p).divideScalar(len);
      // drift down toward the ground, swaying side to side
      f.p.addScaledVector(f.d, -f.sp[i] * dt).addScaledVector(f.a, Math.sin(time * 0.9 + f.ph[i]) * sway * dt).addScaledVector(f.b, Math.cos(time * 0.7 + f.ph[i]) * sway * 0.8 * dt);
      if (len < TR - 0.2) { drop(i, true); continue; } // landed: start again at the top
      if (f.d.distanceTo(f.n) * TR > R + 4) { drop(i, false); continue; } // left behind as you walk: move it near you
      f.pos[i * 3] = f.p.x; f.pos[i * 3 + 1] = f.p.y; f.pos[i * 3 + 2] = f.p.z;
    }
    (f.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });
  return <points geometry={f.geo} material={f.m} frustumCulled={false} />;
};
