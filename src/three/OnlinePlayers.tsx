// Other kids in your world: their scientist, a name tag with their word-list nickname, and a bubble
// when they use a preset phrase or emote. Positions come from the game server about 10 times a second.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Scientist } from './Scientist';
import { DEFAULT_LOOK, type Look } from '../store/progress';
import { useMmo, remotes, lerpRemote, onTalk, myTalk, rankOfLook, PHRASES, EMOTES } from '../net/mmo';
import { RANKS } from '../data/ranks';
import { openPlayer } from '../net/social';
import { Hover, VehicleModel, seatY, sits } from './Vehicles';
import { rideFromCode } from '../data/vehicles';
import type { ThreeEvent } from '@react-three/fiber';

const R = 16; // Violet's Island's radius (matches data/island.ts)

function useTalk(id: number | 'me') {
  const [t, setT] = useState<{ kind: 'say' | 'emo'; i: number; n: number } | null>(null);
  const me = useMmo().me;
  useEffect(() => onTalk((who, kind, i) => {
    if (id === 'me' ? who !== me?.id : who !== id) return;
    setT((o) => ({ kind, i, n: (o?.n || 0) + 1 }));
  }), [id, me]);
  useEffect(() => { if (!t) return; const h = setTimeout(() => setT(null), t.kind === 'say' ? 4500 : 2600); return () => clearTimeout(h); }, [t]);
  return t;
}

export const Bubble: React.FC<{ t: { kind: 'say' | 'emo'; i: number; n: number } | null; y: number }> = ({ t, y }) => t ? (
  <Html position={[0, y, 0]} center zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
    <div key={t.n} className="pop-in whitespace-nowrap rounded-2xl bg-white px-3 py-1.5 font-display text-[15px] text-grape shadow-[0_4px_0_#b9a3ff]">
      {t.kind === 'say' ? <>{PHRASES[t.i]?.e} {PHRASES[t.i]?.t}</> : <span className="text-3xl leading-none">{EMOTES[t.i]?.e}</span>}
    </div>
  </Html>
) : null;

// the name tag is a button: tap it (or the scientist) to see their card, add them as a friend, or give a gift
const Tag: React.FC<{ nick: string; y: number; rank?: number; id?: number; friend?: boolean }> = ({ nick, y, rank = 0, id, friend }) => (
  <Html position={[0, y, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: id ? 'auto' : 'none' }}>
    <button type="button" tabIndex={-1} onClick={id ? (e) => { e.stopPropagation(); openPlayer(id); } : undefined}
      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold backdrop-blur ${friend ? 'ring-2 ring-[#7bf0c0] ' : ''}${rank >= 10 ? 'bg-gradient-to-r from-[#ffd23f] to-[#ff9ad0] text-grape' : 'bg-black/45 text-white'}`} title={RANKS[rank].name}>{friend ? '🤝 ' : ''}{RANKS[rank].emoji} {nick}</button>
  </Html>
);
// an invisible, kid-finger-sized shape around each scientist, so a tap lands even on a small screen
const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
const Hit: React.FC<{ id: number; g: React.RefObject<THREE.Group | null>; h: number }> = ({ id, g, h }) => (
  <mesh position={[0, h / 2, 0]} material={hitMat} onClick={(e: ThreeEvent<MouseEvent>) => { if (!g.current?.visible) return; e.stopPropagation(); openPlayer(id); }}>
    <cylinderGeometry args={[0.85, 0.85, h, 10]} />
  </mesh>
);

const lookFor = (look: Record<string, unknown> | null, nick: string): Look => ({ ...DEFAULT_LOOK, ...(look || {}), name: nick } as Look);

// emotes move the whole scientist: jump, spin, wiggle
function emoteMotion(t: { kind: 'say' | 'emo'; i: number } | null, start: number, g: THREE.Object3D, now: number) {
  if (!t || t.kind !== 'emo') return 0;
  const e = EMOTES[t.i]?.id, k = (now - start) / 1000;
  if (k > 2.4) return 0;
  if (e === 'dance') { g.rotateY(Math.sin(k * 9) * 0.6); return Math.abs(Math.sin(k * 9)) * 0.25; }
  if (e === 'jump' || e === 'cheer' || e === 'five') return Math.max(0, Math.sin(k * 7)) * 1.1;
  if (e === 'wow' || e === 'heart') return Math.max(0, Math.sin(k * 5)) * 0.4;
  return 0;
}

// ---------------- Science Island ----------------
const IslandKid: React.FC<{ id: number; nick: string; radius: number; friend: boolean }> = ({ id, nick, radius, friend }) => {
  const g = useRef<THREE.Group>(null), walk = useRef(0), happy = useRef(0);
  const { camera } = useThree();
  const t = useTalk(id);
  const tStart = useRef(0);
  useEffect(() => { if (t) { tStart.current = performance.now(); if (t.kind === 'emo') happy.current++; } }, [t]);
  const r0 = remotes.get(id);
  const look = useMemo(() => lookFor(r0?.look || null, nick), [r0?.look, nick]);
  const tmp = useMemo(() => ({ v: [] as number[], n: new THREE.Vector3(), f: new THREE.Vector3(), right: new THREE.Vector3(), m: new THREE.Matrix4(), c: new THREE.Vector3() }), []);
  // what they're riding: the last number they send is walking (0/1) plus 2 × their ride's code
  const [code, setCode] = useState(0);
  const codeRef = useRef(0);
  const ride = useMemo(() => rideFromCode(code), [code]);
  useFrame(() => {
    const o = g.current, r = remotes.get(id); if (!o || !r) return;
    const d = lerpRemote(r, tmp.v); if (!d || d.length < 8) { o.visible = false; return; }
    const raw = Math.max(0, Math.round(r.d?.[7] ?? 0)), c = Math.floor(raw / 2);
    if (c !== codeRef.current) { codeRef.current = c; setCode(c); }
    tmp.n.set(d[0], d[1], d[2]).normalize(); tmp.f.set(d[3], d[4], d[5]);
    tmp.f.addScaledVector(tmp.n, -tmp.f.dot(tmp.n)); if (tmp.f.lengthSq() < 1e-6) return; tmp.f.normalize();
    tmp.right.crossVectors(tmp.n, tmp.f).normalize();
    tmp.m.makeBasis(tmp.right, tmp.n, tmp.f); o.quaternion.setFromRotationMatrix(tmp.m);
    const bounce = emoteMotion(t, tStart.current, o, performance.now());
    o.position.copy(tmp.n).multiplyScalar(radius + Math.max(0, d[6]) + bounce);
    walk.current += ((raw % 2) - walk.current) * 0.2;
    // hide kids on the far side of the planet (cheaper, and their name tags won't show through it)
    tmp.c.copy(camera.position).normalize();
    o.visible = tmp.c.dot(tmp.n) > 0.15;
  });
  return (
    <group ref={g} visible={false}>
      <Hover v={ride} seed={id}>
        {ride && <VehicleModel v={ride} />}
        <group position={[0, seatY(ride), 0]}><Scientist look={look} walk={ride ? undefined : walk} sit={sits(ride)} happy={happy} wave={t?.kind === 'emo' && EMOTES[t.i]?.id === 'wave'} scale={0.72} /></group>
      </Hover>
      {!ride && <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.6, 24]} /><meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} /></mesh>}
      <Hit id={id} g={g} h={2.6 + seatY(ride)} />
      <Tag nick={nick} y={2.55 + seatY(ride) + (ride && ride.model === 'balloon' ? 2.6 : 0)} rank={rankOfLook(r0?.look)} id={id} friend={friend} />
      <Bubble t={t} y={3.25 + seatY(ride) + (ride && ride.model === 'balloon' ? 2.6 : 0)} />
    </group>
  );
};
/** other kids walking on a round world: Violet's Island, or a team mission planet */
export const IslandPlayers: React.FC<{ radius?: number; world?: 'island' | 'mission' | 'planet' }> = ({ radius = R, world = 'island' }) => {
  const s = useMmo();
  if (s.world?.w !== world) return null;
  return <>{s.roster.map((r) => <IslandKid key={r.id} id={r.id} nick={r.nick} radius={radius} friend={s.friends.some((f) => f.id === r.id)} />)}</>;
};

// my own bubble, so you see what you said
export const MyBubble: React.FC<{ y: number }> = ({ y }) => { const t = useTalk('me'); return <Bubble t={t} y={y} />; };
export { myTalk };

// ---------------- a friend's lab ----------------
const LabKid: React.FC<{ id: number; nick: string; friend: boolean }> = ({ id, nick, friend }) => {
  const g = useRef<THREE.Group>(null), walk = useRef(0), happy = useRef(0);
  const t = useTalk(id);
  const tStart = useRef(0);
  useEffect(() => { if (t) { tStart.current = performance.now(); if (t.kind === 'emo') happy.current++; } }, [t]);
  const r0 = remotes.get(id);
  const look = useMemo(() => lookFor(r0?.look || null, nick), [r0?.look, nick]);
  const v = useMemo(() => [] as number[], []);
  useFrame(() => {
    const o = g.current, r = remotes.get(id); if (!o || !r) return;
    const d = lerpRemote(r, v); if (!d || d.length < 5) { o.visible = false; return; }
    o.visible = true;
    o.rotation.set(0, d[3], 0);
    const bounce = emoteMotion(t, tStart.current, o, performance.now()) * 0.5;
    o.position.set(d[0], d[1] + bounce, d[2]);
    walk.current += (d[4] - walk.current) * 0.2;
  });
  return (
    <group ref={g} visible={false}>
      <Scientist look={look} walk={walk} happy={happy} wave={t?.kind === 'emo' && EMOTES[t.i]?.id === 'wave'} scale={0.6} />
      <Hit id={id} g={g} h={2.2} />
      <Tag nick={nick} y={2.15} rank={rankOfLook(r0?.look)} id={id} friend={friend} />
      <Bubble t={t} y={2.75} />
    </group>
  );
};
export const LabGuests: React.FC = () => {
  const s = useMmo();
  if (s.world?.w !== 'lab') return null;
  return <>{s.roster.map((r) => <LabKid key={r.id} id={r.id} nick={r.nick} friend={s.friends.some((f) => f.id === r.id)} />)}</>;
};
