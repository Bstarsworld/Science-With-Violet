// Friends visiting a home (or the friend whose home you're visiting): where they are and what they're playing with.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Scientist } from './Scientist';
import { useMmo, remotes, lerpRemote, rankOfLook, EMOTES } from '../net/mmo';
import { useTalk, Tag, Hit, Bubble, lookFor, emoteMotion } from './OnlinePlayers';
import { heldParts, FxCloud, type Show } from './PlayProps';
import type { PoseState } from './poses';
import { POSES, HOLDS, FXS } from '../data/play';

const LabKid: React.FC<{ id: number; nick: string; friend: boolean }> = ({ id, nick, friend }) => {
  const g = useRef<THREE.Group>(null), walk = useRef(0), happy = useRef(0);
  const t = useTalk(id);
  const tStart = useRef(0);
  useEffect(() => { if (t) { tStart.current = performance.now(); if (t.kind === 'emo') happy.current++; } }, [t]);
  const r0 = remotes.get(id);
  const look = useMemo(() => lookFor(r0?.look || null, nick), [r0?.look, nick]);
  const v = useMemo(() => [] as number[], []);
  // what they're playing with: a pose, a thing in their hand and little pictures, each a number from our own lists (data/play.ts)
  const [fun, setFun] = useState([0, 0, 0]);
  const pose = useRef<PoseState>({ id: 'stand', t: 0, k: 0, lift: 0 });
  const show = useRef<Show>({ pose: 'stand', t: 0, left: 1, pos: new THREE.Vector3(), yaw: 0, item: null });
  useFrame((_, dt) => {
    const o = g.current, r = remotes.get(id); if (!o || !r) return;
    const d = lerpRemote(r, v); if (!d || d.length < 5) { o.visible = false; return; }
    o.visible = true;
    o.rotation.set(0, d[3], 0);
    const bounce = emoteMotion(t, tStart.current, o, performance.now()) * 0.5;
    o.position.set(d[0], d[1] + bounce, d[2]);
    walk.current += (d[4] - walk.current) * 0.2;
    const f = [r.d?.[5] ?? 0, r.d?.[6] ?? 0, r.d?.[7] ?? 0], P = pose.current;
    if (f[0] !== fun[0] || f[1] !== fun[1] || f[2] !== fun[2]) { setFun(f); if (f[0] !== fun[0]) P.t = 0; show.current.t = 0; }
    P.t += dt; P.k = f[0] && POSES[f[0]] ? 1 : 0; if (P.k) P.id = POSES[f[0]];
    const sh = show.current; sh.t += dt; sh.pose = P.id; sh.pos.copy(o.position); sh.yaw = d[3];
  });
  const fx = FXS[fun[2] - 1], held = heldParts(HOLDS[fun[1] - 1], POSES[fun[0]] || 'stand');
  return (<>
    <group ref={g} visible={false}>
      <Scientist look={look} walk={walk} happy={happy} pose={pose} {...held} wave={t?.kind === 'emo' && EMOTES[t.i]?.id === 'wave'} scale={0.6} />
      <Hit id={id} g={g} h={2.2} />
      <Tag nick={nick} y={2.15} rank={rankOfLook(r0?.look)} id={id} friend={friend} />
      <Bubble t={t} y={2.75} />
    </group>
    {fx && fx !== 'hoop' && <FxCloud key={fx} fx={fx} show={show} />}
  </>);
};
export const LabGuests: React.FC = () => {
  const s = useMmo();
  if (s.world?.w !== 'lab') return null;
  return <>{s.roster.map((r) => <LabKid key={r.id} id={r.id} nick={r.nick} friend={s.friends.some((f) => f.id === r.id)} />)}</>;
};
