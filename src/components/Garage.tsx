// The Rocket Garage: buy parts with Science Stars, bolt them on, paint your rocket and watch its stats climb.
import React, { useState } from 'react';
import { useProgress, setProgress, spend, addOnce, wallet } from '../store/progress';
import { SLOTS, PARTS, PAINT, ownsPart, fitted, partLocked, statsFor, powerRating, type Part, type Slot, type Stats } from '../data/rocketParts';
import { rocketById } from '../data/galaxy';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast } from '../ui';

const STAT_NAMES: { k: keyof Stats; name: string; emoji: string; color: string }[] = [
  { k: 'speed', name: 'Top speed', emoji: '⚡', color: 'from-[#ffb23f] to-[#ff5f5f]' },
  { k: 'accel', name: 'Pickup', emoji: '🚀', color: 'from-[#3ee0b5] to-[#46c2ff]' },
  { k: 'handling', name: 'Steering', emoji: '🎯', color: 'from-[#b07cff] to-[#ff5fa2]' },
  { k: 'boost', name: 'Turbo', emoji: '💨', color: 'from-[#ffd23f] to-[#ff9ad0]' },
];

export const StatBars: React.FC<{ now: Stats; next?: Stats; compact?: boolean }> = ({ now, next, compact }) => {
  const pr = powerRating(now), pr2 = next ? powerRating(next) : pr;
  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      <div className="flex items-baseline justify-between">
        <span className="font-display text-sm text-white/80">Power Rating</span>
        <span className="font-display text-2xl tabular-nums text-sun">{pr2}{pr2 !== pr && <span className={`ml-1 text-sm ${pr2 > pr ? 'text-mint' : 'text-candy'}`}>{pr2 > pr ? '▲' : '▼'}{Math.abs(pr2 - pr)}</span>}</span>
      </div>
      {STAT_NAMES.map((s) => {
        const a = now[s.k], b = next ? next[s.k] : a;
        return (
          <div key={s.k}>
            <div className="flex justify-between text-[11px] font-semibold text-white/75"><span>{s.emoji} {s.name}</span><span className="tabular-nums">{b}{b !== a && <span className={b > a ? 'text-mint' : 'text-candy'}> ({b > a ? '+' : ''}{b - a})</span>}</span></div>
            <div className="relative h-2.5 rounded-full bg-white/12 overflow-hidden">
              <div className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${s.color}`} style={{ width: `${Math.min(a, b)}%` }} />
              {b > a && <div className="absolute inset-y-0 rounded-r-full bg-mint animate-pulse" style={{ left: `${a}%`, width: `${b - a}%` }} />}
              {b < a && <div className="absolute inset-y-0 rounded-r-full bg-candy/70" style={{ left: `${b}%`, width: `${a - b}%` }} />}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const Garage: React.FC<{ tryPart: Part | null; setTryPart: (p: Part | null) => void; onLaunch: () => void }> = ({ tryPart, setTryPart, onLaunch }) => {
  const p = useProgress();
  const [slot, setSlot] = useState<Slot>('engine');
  const spec = rocketById(p.rocket);
  const now = statsFor(spec, p.fit);
  const next = tryPart ? statsFor(spec, p.fit, tryPart) : undefined;
  const cash = wallet(p);

  const equip = (part: Part) => {
    setProgress((q) => ({ fit: { ...q.fit, [part.slot]: part.id } }));
    setTryPart(null); onLaunch(); soundFx.playFanfare?.();
  };
  const buy = (part: Part) => {
    if (partLocked(p, part) || !spend(part.price)) { soundFx.playDrip?.(); toast(`You need ⭐ ${part.price - cash} more Science Stars`, '⭐'); return; }
    addOnce('parts', part.id); equip(part); say('part-buy');
    toast(`${part.name} bolted on! ${part.fact}`, part.emoji);
  };
  const parts = PARTS.filter((x) => x.slot === slot);

  return (
    <div className="flex flex-col gap-3 min-w-0">
      {/* slots */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {SLOTS.map((s) => (
          <button key={s.id} onClick={() => { setSlot(s.id); setTryPart(null); soundFx.playPop?.(1.2); }} className={`shrink-0 rounded-2xl px-3 py-1.5 text-left transition ${slot === s.id ? 'bg-sun text-grape shadow-[0_3px_0_#c98a00]' : 'bg-white/10 hover:bg-white/20'}`}>
            <div className="font-display text-[13px] leading-tight whitespace-nowrap">{s.emoji} {s.name}</div>
            <div className={`text-[10px] whitespace-nowrap ${slot === s.id ? 'text-grape/70' : 'text-white/55'}`}>{s.what}</div>
          </button>
        ))}
      </div>

      {/* parts */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {parts.map((part) => {
          const own = ownsPart(p, part.id), on = fitted(p, part.slot).id === part.id, lock = partLocked(p, part), sel = tryPart?.id === part.id;
          return (
            <button key={part.id} onClick={() => { setTryPart(on ? null : part); soundFx.playPop?.(1.1); }} className={`relative rounded-2xl p-2.5 text-left transition ${sel ? 'bg-white text-grape shadow-[0_4px_0_#b9a3ff]' : on ? 'bg-mint/25 ring-2 ring-mint' : 'bg-white/10 hover:bg-white/20'}`}>
              <div className="text-2xl leading-none">{part.emoji}</div>
              <div className="mt-1 font-display text-[13px] leading-tight">{lock && !own ? '🔒 ' : ''}{part.name}</div>
              <div className={`text-[11px] font-semibold ${sel ? 'text-grape/70' : 'text-white/65'}`}>
                {on ? '✓ Bolted on' : own ? 'Owned' : lock ? lock : part.price ? `⭐ ${part.price}` : 'Free'}
              </div>
              {part.stats && <div className={`mt-0.5 text-[10px] ${sel ? 'text-grape/60' : 'text-white/50'}`}>{Object.entries(part.stats).map(([k, v]) => `+${v} ${STAT_NAMES.find((s) => s.k === k)!.name.toLowerCase()}`).join(' · ')}</div>}
            </button>
          );
        })}
      </div>

      {/* the part you're trying on */}
      {tryPart && (() => {
        const own = ownsPart(p, tryPart.id), lock = partLocked(p, tryPart);
        return (
          <div className="rounded-2xl bg-white text-grape p-3 pop-in" key={tryPart.id}>
            <div className="flex items-start gap-3">
              <div className="text-3xl">{tryPart.emoji}</div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-lg leading-tight">{tryPart.name}</div>
                <p className="text-[13px] text-grape/80 mt-0.5"><b>Real science:</b> {tryPart.fact}</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-2 items-center">
              {own ? <button className="btn btn-mint btn-sm" onClick={() => equip(tryPart)}>🔧 Bolt it on</button>
                : lock ? <span className="text-sm font-semibold">🔒 {lock} to unlock</span>
                : <button className={`btn btn-sm ${cash >= tryPart.price ? 'btn-sun' : 'btn-white opacity-70'}`} onClick={() => buy(tryPart)}>Buy for ⭐ {tryPart.price}</button>}
              <button className="btn btn-white btn-sm" onClick={() => setTryPart(null)}>Cancel</button>
              {!own && !lock && cash < tryPart.price && <span className="text-xs text-grape/60">You have ⭐ {cash}. Win races and do experiments to earn more!</span>}
            </div>
          </div>
        );
      })()}

      {/* paint shop + race number */}
      {slot === 'finish' && (
        <div className="rounded-2xl bg-white/8 p-3 space-y-2">
          {(['body', 'nose', 'fins', 'stripe'] as const).map((part) => (
            <div key={part} className="flex items-center gap-2">
              <span className="w-14 text-xs font-semibold capitalize text-white/75">{part === 'stripe' ? 'Stripe' : part}</span>
              <div className="flex flex-wrap gap-1">
                {PAINT.map((c) => <button key={c} aria-label={`Paint ${part} ${c}`} onClick={() => { setProgress((q) => ({ paint: { ...q.paint, [part]: c } })); onLaunch(); soundFx.playPop?.(1.3); }} className={`w-6 h-6 rounded-full border-2 ${(p.paint?.[part] || (spec as unknown as Record<string, string>)[part]) === c ? 'border-sun scale-110' : 'border-white/30'}`} style={{ background: c }} />)}
              </div>
            </div>
          ))}
          <button className="text-xs underline text-white/70" onClick={() => setProgress(() => ({ paint: {} }))}>Back to the rocket’s own colors</button>
        </div>
      )}
      {slot === 'decal' && (
        <div className="rounded-2xl bg-white/8 p-3 flex items-center gap-3">
          <span className="text-sm font-semibold">🏁 Race number</span>
          <button className="btn btn-white btn-sm" onClick={() => setProgress((q) => ({ raceNo: Math.max(0, (q.raceNo || 0) - 1) }))}>−</button>
          <span className="font-display text-2xl w-10 text-center tabular-nums">{p.raceNo || '–'}</span>
          <button className="btn btn-white btn-sm" onClick={() => setProgress((q) => ({ raceNo: Math.min(99, (q.raceNo || 0) + 1) }))}>+</button>
          <span className="text-xs text-white/60">Free! It goes on both sides.</span>
        </div>
      )}

      <div className="rounded-2xl bg-black/20 p-3">
        <StatBars now={now} next={next} />
        <p className="mt-2 text-[11px] text-white/55">Your parts work on every rocket in the hangar. A higher Power Rating wins faster cups in the Rocket Race.</p>
      </div>
    </div>
  );
};
