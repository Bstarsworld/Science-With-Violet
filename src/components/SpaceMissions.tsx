// Space Explorer missions and ranks: the Mission Log (contacts with jobs, like phone calls in big
// open-world games), the tracker on screen, quizzes, the "mission complete" payout, and rank-ups
// with a badge and a reward.
import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { addStars } from '../store/progress';
import { useSpace, getSpace, setSpace, markMission, markSky } from '../store/space';
import { SPACE_MISSIONS, CONTACTS, missionById, type GStep, type SpaceMission, type ContactId } from '../data/spaceMissions';
import { RANKS, TIER_COLORS, rankFor, nextRank, xpOf, type Rank } from '../data/ranks';
import { skyById } from '../data/sky';
import { bodyById, SATS } from '../data/universe';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast } from '../ui';
import { setLook as sendLook } from '../net/mmo';
import { Modal } from './Universe';

// ---------------------------------------------------------------- a tiny store for the windows
type Ui = { log: boolean; done: SpaceMission | null; rankUp: Rank | null; quiz: boolean };
let ui: Ui = { log: false, done: null, rankUp: null, quiz: false };
const subs = new Set<() => void>();
const setUi = (p: Partial<Ui>) => { ui = { ...ui, ...p }; subs.forEach((l) => l()); };
const useUi = () => useSyncExternalStore((l) => { subs.add(l); return () => subs.delete(l); }, () => ui, () => ui);
export const openMissionLog = () => setUi({ log: true });

// ---------------------------------------------------------------- the mission engine
export const placeName = (id: string) => bodyById(id)?.name || SATS.find((s) => s.id === id)?.name || id;
export const currentStep = (): { m: SpaceMission; s: GStep; i: number; n: number } | null => {
  const g = getSpace().gm; if (!g) return null; const m = missionById(g.id); if (!m) return null;
  return { m, s: m.steps[g.i], i: g.i, n: g.n };
};
const stepSay = (s: GStep) => (s.k === 'quiz' ? `Question time: ${s.q}` : s.say);
export function startMission(id: string) {
  const m = missionById(id); if (!m) return;
  setSpace(() => ({ gm: { id, i: 0, n: 0 } })); setUi({ log: false });
  soundFx.playFanfare?.(); say('mission-new', { delay: 300 }); toast(`${CONTACTS[m.from].emoji} ${m.title}: ${stepSay(m.steps[0])}`, '📡');
  if (m.steps[0].k === 'quiz') setUi({ quiz: true });
}
export const quitMission = () => setSpace(() => ({ gm: null }));
function advance() {
  const c = currentStep(); if (!c) return;
  const i = c.i + 1;
  if (i >= c.m.steps.length) {
    const first = !getSpace().gdone.includes(c.m.id); // replays are for fun: no coins or XP the second time
    markMission(c.m.id); setSpace(() => ({ gm: null })); if (first) addStars(c.m.coins);
    setUi({ done: first ? c.m : { ...c.m, coins: 0, xp: 0 }, quiz: false }); soundFx.playFanfare?.(); say('mission-done', { delay: 300 });
    return;
  }
  setSpace(() => ({ gm: { id: c.m.id, i, n: 0 } }));
  const s = c.m.steps[i]; soundFx.playChime?.(1.15); toast(stepSay(s), '📡');
  setUi({ quiz: s.k === 'quiz' });
}
/** the game tells the mission what just happened; returns true if it moved the mission along */
export function missionEvent(e: { k: 'fly' | 'land' | 'scan'; id: string } | { k: 'junk' | 'blast' }): boolean {
  const c = currentStep(); if (!c || c.s.k !== e.k) return false;
  if (e.k === 'fly' && c.s.k === 'fly' && c.s.to !== e.id) return false;
  if (e.k === 'land' && c.s.k === 'land' && c.s.on !== e.id) return false;
  if (e.k === 'scan' && c.s.k === 'scan' && c.s.sky !== e.id) return false;
  if ((c.s.k === 'junk' || c.s.k === 'blast') && c.n + 1 < c.s.n) { setSpace((s) => ({ gm: s.gm ? { ...s.gm, n: s.gm.n + 1 } : null })); return true; }
  if (e.k === 'scan') markSky(e.id);
  advance(); return true;
}
/** where the mission wants you to go (for the autopilot, the map arrow and the minimap) */
export const missionTarget = (s: GStep | undefined | null) => (s?.k === 'fly' ? s.to : s?.k === 'land' ? s.on : null);

// ---------------------------------------------------------------- badge
export const RankBadge: React.FC<{ n: number; size?: number; className?: string }> = ({ n, size = 34, className = '' }) => {
  const r = RANKS[Math.max(0, Math.min(RANKS.length - 1, n))]; const [c1, c2, c3] = TIER_COLORS[r.tier]; const id = `rb${n}`;
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 40 46" className={className} aria-label={r.name} role="img">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient></defs>
      <path d="M20 2 L37 8 V22 C37 33 29 41 20 44 C11 41 3 33 3 22 V8 Z" fill={`url(#${id})`} stroke={c3} strokeWidth="2.5" />
      {Array.from({ length: r.chevrons }).map((_, i) => <path key={i} d={`M10 ${23 + i * 6} L20 ${17 + i * 6} L30 ${23 + i * 6}`} fill="none" stroke={c3} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />)}
      {Array.from({ length: r.stars }).map((_, i) => { const x = 20 + (i - (r.stars - 1) / 2) * 7.5; return <path key={i} transform={`translate(${x} 11) scale(0.33)`} d="M0 -10 L2.9 -3.1 L10 -3.1 L4.3 1.2 L6.2 8.1 L0 4 L-6.2 8.1 L-4.3 1.2 L-10 -3.1 L-2.9 -3.1 Z" fill="#ffffff" stroke={c3} strokeWidth="1.5" />; })}
      {r.tier === 'legend' && <circle cx="20" cy="40" r="2.2" fill="#ffffff" />}
    </svg>
  );
};
export function useRank() {
  const sp = useSpace();
  return useMemo(() => { const xp = xpOf(sp); const r = rankFor(xp); const nx = nextRank(r); return { xp, r, nx, pct: nx ? (xp - r.xp) / (nx.xp - r.xp) : 1 }; }, [sp]);
}
export const RankChip: React.FC<{ onClick?: () => void }> = ({ onClick }) => {
  const { r, nx, pct, xp } = useRank();
  return (
    <button className="pointer-events-auto flex items-center gap-2 bg-black/45 backdrop-blur rounded-2xl pl-1.5 pr-3 py-1 text-white text-left" onClick={onClick} title="Your Space Explorer rank">
      <RankBadge n={r.n} size={26} />
      <span className="leading-tight"><span className="block text-[12px] font-display">{r.name}</span>
        <span className="flex items-center gap-1 text-[10px] text-white/75"><span className="w-16 h-1.5 rounded-full bg-white/20 overflow-hidden inline-block"><span className="block h-full bg-sun" style={{ width: `${Math.round(pct * 100)}%` }} /></span>{nx ? `${xp}/${nx.xp} XP` : `${xp} XP`}</span></span>
    </button>
  );
};

// ---------------------------------------------------------------- the on-screen tracker + windows (one place, above flying and towns)
export const MissionOverlay: React.FC<{ scan?: number }> = ({ scan = 0 }) => {
  const sp = useSpace(); const u = useUi();
  const c = sp.gm ? missionById(sp.gm.id) : null; const s = c && sp.gm ? c.steps[sp.gm.i] : null;
  // rank-ups: celebrate once and hand out the reward (works for any XP: missions, planet guides, recycling)
  const { r } = useRank();
  useEffect(() => {
    if (r.n <= sp.rankSeen) return;
    const ups = RANKS.filter((k) => k.n > sp.rankSeen && k.n <= r.n);
    for (const k of ups) giveReward(k);
    setSpace(() => ({ rankSeen: r.n })); setUi({ rankUp: r }); soundFx.playFanfare?.(); say('rank-up', { delay: 3800 });
    sendLook(); // friends online see the new badge
  }, [r.n, sp.rankSeen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s?.k === 'quiz' && !ui.quiz) setUi({ quiz: true }); }, [s]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {c && s && sp.gm && (
        <div className="absolute left-3 sm:left-5 bottom-[160px] sm:bottom-[176px] z-20 w-[min(76vw,300px)] card-solid text-grape px-3 py-2 text-sm pointer-events-auto">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: CONTACTS[c.from].color }}><span>{CONTACTS[c.from].emoji}</span><span className="text-candy">{CONTACTS[c.from].name}</span><span className="text-grape/50">· {c.title} · {sp.gm.i + 1}/{c.steps.length}</span></div>
          <div className="font-semibold leading-snug">{s.k === 'quiz' ? '❓ Answer the question!' : s.say}</div>
          {(s.k === 'junk' || s.k === 'blast') && <div className="mt-1 h-2 rounded-full bg-[#f1ebff] overflow-hidden"><div className="h-full bg-candy" style={{ width: `${(sp.gm.n / s.n) * 100}%` }} /></div>}
          {(s.k === 'junk' || s.k === 'blast') && <div className="text-xs mt-0.5">{sp.gm.n}/{s.n} {s.k === 'junk' ? '🛰️ junk' : '☄️ asteroids'}</div>}
          {s.k === 'scan' && <div className="mt-1"><div className="h-2 rounded-full bg-[#f1ebff] overflow-hidden"><div className="h-full bg-sky transition-[width]" style={{ width: `${scan * 100}%`, background: '#46c2ff' }} /></div><div className="text-xs mt-0.5">{scan > 0 ? '📡 Scanning… hold steady!' : `Turn toward the ${skyById(s.sky)?.emoji} yellow arrow`}</div></div>}
          {s.k === 'quiz' && !u.quiz && <button className="btn btn-sun btn-sm mt-1" onClick={() => setUi({ quiz: true })}>❓ Answer</button>}
        </div>
      )}
      {u.log && <MissionLog onClose={() => setUi({ log: false })} />}
      {u.quiz && s?.k === 'quiz' && c && <Quiz key={`${c.id}-${sp.gm?.i}`} step={s} seed={c.id} onDone={() => { setUi({ quiz: false }); advance(); }} onClose={() => setUi({ quiz: false })} />}
      {u.done && <Done m={u.done} onClose={() => setUi({ done: null })} />}
      {u.rankUp && !u.done && <RankUp r={u.rankUp} onClose={() => setUi({ rankUp: null })} />}
    </>
  );
};

function giveReward(k: Rank) {
  const w = k.reward; if (!w) return;
  if (w.kind === 'outfit' && w.id) setSpace((s) => ({ outfits: s.outfits.includes(w.id!) ? s.outfits : [...s.outfits, w.id!] }));
  if (w.kind === 'pet' && w.id) setSpace((s) => ({ pets: s.pets.includes(w.id as never) ? s.pets : [...s.pets, w.id as never] }));
  if (w.kind === 'blaster') setSpace((s) => ({ blaster: Math.max(s.blaster, w.n || 0) }));
  if (w.kind === 'backpack') setSpace((s) => ({ bagLvl: Math.max(s.bagLvl, w.n || 0) }));
  if (k.n === 9) addStars(200);
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const Quiz: React.FC<{ step: Extract<GStep, { k: 'quiz' }>; seed: string; onDone: () => void; onClose: () => void }> = ({ step, seed, onDone, onClose }) => {
  const [wrong, setWrong] = useState<number[]>([]); const [right, setRight] = useState(false);
  const order = useMemo(() => { const o = step.a.map((_, i) => i); let s = hash(seed + step.q); for (let i = o.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; }, [step, seed]);
  return (
    <Modal title={step.q} kicker="📡 Mission question" onClose={onClose}>
      <div className="grid gap-2">
        {order.map((i) => <button key={i} disabled={wrong.includes(i) || right} className={`rounded-2xl px-4 py-3 text-left font-semibold text-lg transition ${right && i === step.right ? 'bg-[#3ee0b5] text-white' : wrong.includes(i) ? 'bg-[#eee] line-through opacity-50' : 'bg-[#f1ebff] hover:bg-sun'}`}
          onClick={() => { if (i === step.right) { setRight(true); soundFx.playFanfare?.(); say('right'); } else { setWrong([...wrong, i]); soundFx.playDrip?.(); say('wrong', { polite: true }); } }}>{step.a[i]}</button>)}
      </div>
      {wrong.length > 0 && !right && <p className="mt-2 text-sm">Not quite! Try another one.</p>}
      {right && <><div className="mt-3 rounded-2xl bg-[#e6fff6] p-3">✅ <b>Yes!</b> {step.fact}</div><button className="btn btn-sun mt-3 w-full" onClick={onDone}>Next</button></>}
    </Modal>
  );
};

const Done: React.FC<{ m: SpaceMission; onClose: () => void }> = ({ m, onClose }) => {
  const { r, nx, xp } = useRank();
  return (
    <Modal title="Mission complete! 🎉" kicker={`${CONTACTS[m.from].emoji} ${CONTACTS[m.from].name} · ${m.title}`} onClose={onClose}>
      <p className="text-lg">{m.done}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-2xl bg-[#fff6d6] p-3"><div className="text-3xl">🪙</div><div className="font-display text-2xl">+{m.coins}</div><div className="text-xs">Science Coins</div></div>
        <div className="rounded-2xl bg-[#e8f7ff] p-3"><div className="text-3xl">⚡</div><div className="font-display text-2xl">+{m.xp}</div><div className="text-xs">Mission XP</div></div>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#f1ebff] p-3"><RankBadge n={r.n} size={36} /><div className="flex-1 text-sm"><b>{r.name}</b>{nx ? <> · {nx.xp - xp} XP to <b>{nx.name}</b></> : ' · the top rank!'}</div></div>
      <div className="mt-4 flex gap-2"><button className="btn btn-sun flex-1" onClick={() => { onClose(); setUi({ log: true }); }}>📡 Next mission</button><button className="btn btn-white" onClick={onClose}>Keep exploring</button></div>
    </Modal>
  );
};

const RankUp: React.FC<{ r: Rank; onClose: () => void }> = ({ r, onClose }) => (
  <Modal title={`You’re now a ${r.name}!`} kicker="⬆️ Rank up" onClose={onClose}>
    <div className="grid place-items-center py-2"><div className="pop-in"><RankBadge n={r.n} size={110} /></div></div>
    <p className="text-center">{r.what}</p>
    {r.reward && <div className="mt-3 rounded-2xl bg-[#fff6d6] p-3 text-center font-semibold">🎁 Reward: {r.reward.label}</div>}
    <p className="mt-2 text-center text-sm text-grape/70">Everyone online can see your new badge on your name tag.</p>
    <button className="btn btn-sun mt-4 w-full" onClick={onClose}>🚀 Awesome!</button>
  </Modal>
);

// ---------------------------------------------------------------- the Mission Log
const MissionLog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const sp = useSpace();
  const [tab, setTab] = useState<ContactId | 'ranks'>('capcom');
  const { r, xp } = useRank();
  const open = (m: SpaceMission) => !m.after || sp.gdone.includes(m.after);
  const list = tab === 'ranks' ? [] : SPACE_MISSIONS.filter((m) => m.from === tab);
  const left = (c: ContactId) => SPACE_MISSIONS.filter((m) => m.from === c && !sp.gdone.includes(m.id) && open(m)).length;
  return (
    <Modal title="📡 Mission Log" kicker={`${sp.gdone.length} of ${SPACE_MISSIONS.length} missions done · ${xp} XP`} onClose={onClose} wide>
      <div className="flex gap-1.5 flex-wrap">
        {(Object.keys(CONTACTS) as ContactId[]).map((c) => (
          <button key={c} onClick={() => setTab(c)} className={`relative rounded-2xl px-3 py-2 text-left ${tab === c ? 'bg-sun' : 'bg-[#f1ebff]'}`}>
            <span className="text-xl mr-1">{CONTACTS[c].emoji}</span><span className="font-display text-sm">{CONTACTS[c].name}</span>
            {left(c) > 0 && <span className="absolute -top-1.5 -right-1.5 bg-candy text-white text-[11px] font-bold rounded-full w-5 h-5 grid place-items-center">{left(c)}</span>}
          </button>
        ))}
        <button onClick={() => setTab('ranks')} className={`rounded-2xl px-3 py-2 flex items-center gap-1.5 ${tab === 'ranks' ? 'bg-sun' : 'bg-[#f1ebff]'}`}><RankBadge n={r.n} size={20} /><span className="font-display text-sm">Ranks</span></button>
      </div>
      {tab !== 'ranks' && (
        <>
          <div className="mt-3 flex gap-3 items-center rounded-2xl p-3 text-white" style={{ background: CONTACTS[tab].color }}>
            <div className="text-4xl">{CONTACTS[tab].emoji}</div>
            <div><div className="font-display text-lg leading-tight">{CONTACTS[tab].name} <span className="text-xs opacity-80">· {CONTACTS[tab].title}</span></div><div className="text-sm">“{CONTACTS[tab].hi}”</div></div>
          </div>
          <div className="mt-3 grid sm:grid-cols-2 gap-2">
            {list.map((m) => { const did = sp.gdone.includes(m.id), on = sp.gm?.id === m.id, ok = open(m); return (
              <div key={m.id} className={`rounded-2xl p-3 ${did ? 'bg-[#e6fff6]' : on ? 'bg-[#fff6d6] ring-2 ring-sun' : 'bg-[#f1ebff]'} ${ok ? '' : 'opacity-60'}`}>
                <div className="font-display leading-tight">{did ? '✅' : ok ? '📋' : '🔒'} {m.title}</div>
                <p className="text-sm mt-0.5">{ok ? m.intro : `Finish “${missionById(m.after!)?.title}” first.`}</p>
                <div className="mt-1 text-xs font-semibold">🪙 {m.coins} · ⚡ {m.xp} XP · {m.steps.length} steps</div>
                {ok && !did && (on ? <div className="mt-2 flex gap-2"><span className="text-sm font-semibold self-center">You’re on it!</span><button className="btn btn-white btn-sm" onClick={quitMission}>Quit</button></div>
                  : <button className="btn btn-sun btn-sm mt-2" onClick={() => startMission(m.id)}>{sp.gm ? 'Switch to this' : 'Start'}</button>)}
                {did && <button className="btn btn-white btn-sm mt-2" onClick={() => startMission(m.id)}>Play again (no coins)</button>}
              </div>
            ); })}
          </div>
          <p className="mt-3 text-xs text-grape/60">More missions: every planet’s guide in town has jobs for you too!</p>
        </>
      )}
      {tab === 'ranks' && (
        <div className="mt-3 grid gap-1.5">
          {RANKS.map((k) => { const got = xp >= k.xp; return (
            <div key={k.n} className={`flex items-center gap-3 rounded-2xl p-2.5 ${k.n === r.n ? 'bg-sun' : got ? 'bg-[#e6fff6]' : 'bg-[#f1ebff]'}`}>
              <RankBadge n={k.n} size={30} className={got ? '' : 'opacity-50 grayscale'} />
              <div className="flex-1 min-w-0"><div className="font-display leading-tight">{k.name} <span className="text-xs font-sans text-grape/60">{k.xp} XP</span></div><div className="text-xs">{k.reward ? `🎁 ${k.reward.label}` : k.what}</div></div>
              {got && <span>✅</span>}
            </div>
          ); })}
        </div>
      )}
    </Modal>
  );
};
