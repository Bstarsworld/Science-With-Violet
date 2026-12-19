// Missions from the scientists around the galaxy: a board you can open anywhere, and a chat when you meet one on the island.
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from '../router';
import { useProgress, getProgress, addOnce, addStars } from '../store/progress';
import { useLabs, getLabs, addInv } from '../store/labs';
import { NPCS, npcById, currentFor, npcStatus, isDone, MISSIONS, type Npc, type Mission } from '../data/missions';
import { itemById } from '../data/labs';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast } from '../ui';

// who's open: the whole board, one scientist, or nothing
type Open = { kind: 'board' } | { kind: 'npc'; id: string } | null;
let open: Open = null; const subs = new Set<() => void>();
const setOpen = (o: Open) => { open = o; subs.forEach((f) => f()); };
export const openMissions = () => { setOpen({ kind: 'board' }); soundFx.playPop?.(1.1); };
export const openNpc = (id: string) => { setOpen({ kind: 'npc', id }); soundFx.playChime?.(); };
const useOpen = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => open, () => null);

export const NpcFace: React.FC<{ npc: Npc; size?: number }> = ({ npc, size = 56 }) => {
  const l = npc.look;
  const top = l.hat === 'helmet' ? '#c4e9ff' : l.hat !== 'none' ? (l.hatColor || '#46c2ff') : l.hair;
  return (
    <span className="relative inline-block shrink-0 rounded-full overflow-hidden" style={{ width: size, height: size, background: l.skin, boxShadow: '0 4px 0 rgba(0,0,0,.2), inset 0 -6px 0 rgba(0,0,0,.08)' }} aria-hidden>
      <span className="absolute inset-x-0 top-0" style={{ height: size * 0.38, background: top, borderRadius: '0 0 45% 45%' }} />
      {[-1, 1].map((s) => <span key={s} className="absolute rounded-full" style={{ width: size * 0.12, height: size * 0.15, background: l.eyes || '#2a160b', top: size * 0.47, left: size / 2 + s * size * 0.15 - size * 0.06 }} />)}
      {l.glasses && l.glasses !== 'none' && [-1, 1].map((s) => <span key={'g' + s} className={`absolute border-2 border-[#2b1a4a] ${l.glasses === 'round' ? 'rounded-full' : 'rounded-md'}`} style={{ width: size * 0.26, height: size * 0.24, top: size * 0.42, left: size / 2 + s * size * 0.15 - size * 0.13 }} />)}
      <span className="absolute rounded-b-full" style={{ width: size * 0.22, height: size * 0.1, background: '#a3194f', top: size * 0.7, left: size * 0.39 }} />
    </span>
  );
};

const Bar: React.FC<{ m: Mission }> = ({ m }) => {
  const p = useProgress(); const s = useLabs();
  const [a, b] = m.check(p, s);
  return (
    <div className="mt-2">
      <div className="flex justify-between text-xs font-semibold"><span>{m.goal}</span><span className="tabular-nums">{Math.min(a, b)} / {b}</span></div>
      <div className="mt-1 h-2.5 rounded-full bg-[#ece4ff] overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-mint to-sky transition-all" style={{ width: `${Math.min(100, (a / b) * 100)}%` }} /></div>
    </div>
  );
};

function take(m: Mission) { if (addOnce('taken', m.id)) { soundFx.playChime?.(); say('mission-new'); toast(`New challenge: ${m.title}`, '📜'); } }
function claim(m: Mission) {
  if (!isDone(m, getProgress(), getLabs()) || !addOnce('missions', m.id)) return;
  addStars(m.stars); if (m.item) addInv(m.item);
  soundFx.playFanfare?.(); say('mission-done');
  toast(`Challenge complete! +${m.stars} Science Coins${m.item ? ` and a ${itemById(m.item)?.name} for your lab` : ''}`, '🏅');
}

const Reward: React.FC<{ m: Mission }> = ({ m }) => (
  <div className="text-xs font-semibold text-violet mt-1">Reward: ⭐ {m.stars}{m.item ? ` + ${itemById(m.item)?.emoji} ${itemById(m.item)?.name}` : ''}</div>
);

const Actions: React.FC<{ npc: Npc; close: () => void }> = ({ npc, close }) => {
  const p = useProgress(); const s = useLabs();
  const m = currentFor(npc.id, p); const st = npcStatus(npc.id, p, s);
  if (!m) return <div className="mt-3 rounded-2xl bg-[#e9fff6] px-3 py-2 text-sm font-semibold">✓ You finished all of {npc.name}’s missions. Thank you, scientist!</div>;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {st === 'new' && <button className="btn btn-sun btn-sm" onClick={() => take(m)}>📜 I’ll do it!</button>}
      {st === 'ready' && <button className="btn btn-mint btn-sm animate-bounce" onClick={() => claim(m)}>🏅 Claim reward</button>}
      {st === 'working' && m.link && <Link to={m.link} onClick={close} className="btn btn-sky btn-sm">{m.linkLabel || 'Go'} →</Link>}
    </div>
  );
};

const NpcCard: React.FC<{ npc: Npc; close: () => void; big?: boolean }> = ({ npc, close, big }) => {
  const p = useProgress(); const s = useLabs();
  const m = currentFor(npc.id, p); const st = npcStatus(npc.id, p, s);
  const done = MISSIONS.filter((x) => x.npc === npc.id && p.missions.includes(x.id)).length;
  const total = MISSIONS.filter((x) => x.npc === npc.id).length;
  return (
    <div className={`rounded-[22px] bg-white text-grape p-4 shadow-[0_6px_0_#d9c9ff] ${big ? '' : 'h-full'}`}>
      <div className="flex items-center gap-3">
        <NpcFace npc={npc} size={big ? 72 : 56} />
        <div className="min-w-0">
          <div className="font-display text-xl leading-tight">{npc.emoji} {npc.name}</div>
          <div className="text-xs text-grape/60 font-semibold">{npc.title} · {done}/{total} missions</div>
        </div>
        {st === 'new' && <span className="ml-auto shrink-0 w-8 h-8 grid place-items-center rounded-full bg-sun font-display text-lg animate-bounce">!</span>}
        {st === 'ready' && <span className="ml-auto shrink-0 w-8 h-8 grid place-items-center rounded-full bg-mint font-display text-lg animate-bounce">✓</span>}
      </div>
      {big && <p className="mt-3 text-[15px] italic text-grape/80">“{npc.hi}”</p>}
      {m && (
        <div className="mt-3 rounded-2xl bg-[#f6f2ff] p-3">
          <div className="font-display text-lg">{m.title}</div>
          <p className="text-sm mt-0.5">{m.ask}</p>
          {st !== 'new' && <Bar m={m} />}
          <Reward m={m} />
        </div>
      )}
      <Actions npc={npc} close={close} />
    </div>
  );
};

export const MissionHost: React.FC = () => {
  const o = useOpen();
  const p = useProgress(); const s = useLabs();
  // cheer when a mission you took is finished
  const told = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const id of p.taken || []) {
      if (p.missions.includes(id) || told.current.has(id)) continue;
      const m = MISSIONS.find((x) => x.id === id);
      if (m && isDone(m, p, s)) { told.current.add(id); toast(`Challenge done: ${m.title}! Claim your reward from ${npcById(m.npc)?.name}`, '🏅'); }
    }
  }, [p, s]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  if (!o) return null;
  const close = () => setOpen(null);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-night/75 backdrop-blur-sm p-3 sm:p-6" onClick={close}>
      <div className="pop-in w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-[28px] bg-gradient-to-b from-[#4b22b3] to-[#2a1166] p-4 sm:p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,.8)]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 text-white">
          <div><div className="kicker">Science team</div><div className="font-display text-3xl h-pop h-pop-sun leading-none mt-1">{o.kind === 'npc' ? 'Challenge time!' : 'Challenges'}</div></div>
          <button onClick={close} className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 font-display text-xl" aria-label="Close">✕</button>
        </div>
        {o.kind === 'npc' && npcById(o.id)
          ? <div className="mt-4"><NpcCard npc={npcById(o.id)!} close={close} big /><button className="mt-3 text-white/80 underline text-sm" onClick={() => setOpen({ kind: 'board' })}>See every challenge</button></div>
          : (<>
            <p className="mt-2 text-white/75 text-sm">Scientists from all over the galaxy need your help. Take a challenge, finish it anywhere on the site, then claim your reward. Meet them in person on Violet's Island in Space Explorers!</p>
            <div className="mt-4 grid sm:grid-cols-2 gap-3">{NPCS.map((n) => <NpcCard key={n.id} npc={n} close={close} />)}</div>
          </>)}
      </div>
    </div>
  );
};

export const MissionsButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const p = useProgress(); const s = useLabs();
  const [mounted, setMounted] = useState(false); useEffect(() => setMounted(true), []);
  const n = mounted ? NPCS.filter((x) => { const st = npcStatus(x.id, p, s); return st === 'new' || st === 'ready'; }).length : 0;
  return (
    <button onClick={openMissions} className={`relative btn btn-white btn-sm ${className}`}>
      📜 Challenges
      {n > 0 && <span className="absolute -top-2 -right-2 min-w-6 h-6 px-1.5 rounded-full bg-candy text-white text-xs font-display grid place-items-center shadow">{n}</span>}
    </button>
  );
};
