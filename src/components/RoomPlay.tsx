// Playing in a home (yours or a friend's): tap the floor to walk, tap anything to use it. The box at the bottom says what's happening.
import React, { useEffect, useRef, useState } from 'react';
import type { LabState, Placed } from '../store/labs';
import { itemById } from '../data/labs';
import { VioletFace } from '../ui';
import { soundFx } from '../utils/audio';
import { newActor, order, type Actor } from '../utils/actor';
import { planUse, startSpot, walkTo, type Act } from '../utils/roomPlan';

type Card = { act: Act; started: boolean } | null;
/** where: changes when it's a different home (they start again by the front) */
export function useRoomPlay(lab: LabState, N: number, level: number, where: string) {
  const first = useRef<Actor | null>(null); first.current ??= newActor(startSpot(lab, N, level));
  const actor = first as React.RefObject<Actor>;
  const [card, setCard] = useState<Card>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const enter = (lv = level) => { Object.assign(actor.current, newActor(startSpot(lab, N, lv))); setCard(null); };
  useEffect(() => { enter(); return () => clearTimeout(timer.current); }, [where]); // eslint-disable-line react-hooks/exhaustive-deps
  const walk = (c: { x: number; z: number; wall?: string }) => {
    if (c.wall) return;
    const path = walkTo(lab, N, level, actor.current.foot, [c.x, c.z]); if (path) { order(actor.current, path); setCard(null); }
  };
  const use = (it: Placed, c?: { x: number; z: number; wall?: string }) => {
    const a = actor.current;
    if (a.act?.it.u === it.u && a.phase !== 'walk') { // already on it: stand up from a seat, otherwise let them finish
      if (a.act.play.stay && a.phase !== 'off') { order(a, []); setCard(null); } else soundFx.playPop(1.3);
      return;
    }
    const { path, act } = planUse(lab, N, level, a.foot, it, c && !c.wall ? c : undefined);
    order(a, path, act); clearTimeout(timer.current); setCard({ act, started: false }); soundFx.playPop(1.3);
  };
  const onStep = (act: Act, step: number) => {
    if (step === 0) { clearTimeout(timer.current); setCard({ act, started: true }); }
    if (step < 0) { clearTimeout(timer.current); timer.current = setTimeout(() => setCard((c) => (c?.act.n === act.n ? null : c)), 6000); }
  };
  return { actor, card, close: () => setCard(null), enter, walk, use, onStep };
}

export const PlayCard: React.FC<{ card: Card; onClose: () => void; hint: string }> = ({ card, onClose, hint }) => {
  const info = card && itemById(card.act.it.id), play = card?.act.play;
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(92vw,520px)]" aria-live="polite">
      {card && play ? (
        <button key={card.act.n} onClick={onClose} className="pop-in w-full text-left flex items-center gap-3 bg-white text-grape rounded-3xl px-4 py-3 shadow-[0_6px_0_#d9c9ff]">
          {card.started ? <VioletFace size={44} /> : <span className="text-4xl leading-none">{play.e}</span>}
          <span>
            <span className="block font-display text-[11px] tracking-widest text-candy uppercase">{info?.name}</span>
            <span className="block font-display text-lg leading-snug">{card.started ? play.say : `${play.do}!`}</span>
            {card.started && info?.fact && <span className="block text-sm leading-snug mt-0.5 text-grape/75"><b>Did you know?</b> {info.fact}</span>}
          </span>
        </button>
      ) : <div className="bg-white/90 text-grape rounded-2xl px-4 py-2 text-sm text-center font-semibold">{hint}</div>}
    </div>
  );
};
