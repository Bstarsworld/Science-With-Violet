// The Potion Lab page: the 3D lab up top (loaded after the page shows), the science written out below for Google.
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from '../router';
import { INGREDIENTS, REACTIONS, findReaction, blend, type Reaction } from '../data/lab';
import type { Fx, Pour } from '../three/LabScene';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { addOnce, addStars, useProgress } from '../store/progress';
import { toast, Sticker, VioletFace } from '../ui';
import { useGameLock } from '../utils/fullscreen';

const LabScene = lazy(() => import('../three/LabScene'));
const MAX = 6;
const ing = (id: string) => INGREDIENTS.find((x) => x.id === id)!;

type Result =
  | { kind: 'win'; r: Reaction; first: boolean }
  | { kind: 'boom' }
  | { kind: 'fizzle'; hint: string };

export default function Lab() {
  useGameLock(); // the game fills the screen: nothing to scroll or zoom while playing
  const p = useProgress();
  const [mounted, setMounted] = useState(false);
  const [mix, setMix] = useState<string[]>([]);
  const [fx, setFx] = useState<Fx>(null);
  const [pour, setPour] = useState<Pour>(null);
  const [color, setColor] = useState('#bfe9ff');
  const [uv, setUv] = useState(false);
  const [slime, setSlime] = useState(false);
  const [bubbles, setBubbles] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [book, setBook] = useState(false);
  const [boom, setBoom] = useState(0);
  const [used, setUsed] = useState(false);
  const happy = useRef(0);
  const id = useRef(1);
  useEffect(() => { setMounted(true); say('lab-hi', { polite: true }); }, []);

  const empty = () => { setMix([]); setFx(null); setColor('#bfe9ff'); setSlime(false); setResult(null); setUsed(false); };

  const add = (iid: string) => {
    let next = used ? [] : mix;
    if (used) { setFx(null); setSlime(false); setResult(null); setUsed(false); }
    if (next.length >= MAX) { toast('The flask is full! Press MIX or Empty.', '🧪'); soundFx.playDrip?.(); return; }
    next = [...next, iid];
    setMix(next);
    setColor(blend(next));
    setPour({ id: id.current++, color: ing(iid).color });
    soundFx.playPour?.();
  };

  const doMix = () => {
    if (!mix.length) { toast('Add some ingredients first!', '👇'); return; }
    if (used) { toast('Press Empty to start a new potion!', '🫗'); return; }
    const r = findReaction(mix, uv);
    setUsed(true);
    if (r) {
      setFx({ id: id.current++, kind: r.fx, color: r.color });
      setTimeout(() => setColor(r.color), r.fx === 'pink' || r.fx === 'green' ? 250 : 500);
      if (r.fx === 'slime') setTimeout(() => setSlime(true), 700);
      if (r.fx === 'bubbles') setBubbles((b) => b + 1);
      const s = soundFx;
      if (r.fx === 'tower') { s.playFizz?.(4); s.playRumble?.(); }
      else if (r.fx === 'foam' || r.fx === 'fizz') s.playFizz?.(3);
      else if (r.fx === 'geyser') { s.playWhoosh?.(); s.playFizz?.(3); }
      else if (r.fx === 'rocket') s.playFizz?.(1.6);
      else if (r.fx === 'slime' || r.fx === 'lava' || r.fx === 'rain' || r.fx === 'bubbles') s.playBubble?.();
      else s.playChime?.(1.2);
      const first = addOnce('reactions', r.id);
      say(first ? 'lab-new' : 'lab-whoa', { delay: 700 });
      if (first) { addStars(5); setTimeout(() => { soundFx.playFanfare?.(); toast(`New reaction: ${r.name}! +5 Science Coins`, r.emoji); }, 900); }
      happy.current++;
      setResult({ kind: 'win', r, first });
      return;
    }
    if (mix.length >= 3) {
      setFx({ id: id.current++, kind: 'boom', color: '#ff7a2e' });
      setColor('#4a4458');
      setBoom((b) => b + 1);
      soundFx.playBoom?.(); say('kaboom', { delay: 900 });
      if (addOnce('badges', 'lab-safety')) { addStars(1); setTimeout(() => toast('Lab Safety badge! +1 Science Coin', '🥽'), 1800); }
      setResult({ kind: 'boom' });
      return;
    }
    setFx({ id: id.current++, kind: 'fizzle', color: '#bdb6d6' });
    soundFx.playDrip?.(); say('fizzle', { delay: 500 });
    let hint = 'Hmm, nothing happened. Real scientists try again! Check the Recipe Book for clues.';
    if (mix.includes('tonic') && !uv) hint = 'Tonic water looks plain… but what happens under a special light? Try the UV lamp! 🔦';
    else {
      const clue = REACTIONS.find((x) => !p.reactions.includes(x.id) && mix.some((m) => x.needs.includes(m))) || REACTIONS.find((x) => mix.some((m) => x.needs.includes(m)));
      if (clue) hint = `Close! Clue: ${clue.hint}`;
    }
    setResult({ kind: 'fizzle', hint });
  };

  const found = p.reactions.length;
  return (
    <>
      <section data-game className="relative h-[100svh] min-h-[600px] w-full overflow-hidden select-none" aria-label="3D Potion Lab game">
        {mounted ? (
          <Suspense fallback={<LabLoading />}>
            <div className="absolute inset-0"><LabScene level={mix.length ? Math.min(1, 0.22 + mix.length * 0.14) : 0} color={color} fx={fx} pour={pour} uv={uv} violetHappy={happy} slime={slime} bubbles={bubbles} /></div>
          </Suspense>
        ) : <LabLoading />}

        {/* title + counter */}
        <div className="absolute left-4 sm:left-6 top-20 sm:top-24 pointer-events-none">
          <h1 className="font-display text-3xl sm:text-5xl h-pop h-pop-pink leading-none">Potion Lab</h1>
          <div className="mt-2 inline-flex items-center gap-2 bg-black/35 backdrop-blur rounded-full px-3 py-1 text-sm text-white">⚗️ {found} / {REACTIONS.length} reactions found</div>
        </div>
        <div className="absolute right-4 sm:right-6 top-20 sm:top-24 flex flex-col sm:flex-row gap-2 items-end">
          <button className="btn btn-white btn-sm" onClick={() => { setBook(true); soundFx.playWhoosh?.(); }}>📖 Recipe Book</button>
          <button className={`btn btn-sm ${uv ? 'btn-violet' : 'btn-ghost'}`} aria-pressed={uv} onClick={() => { setUv(!uv); soundFx.playZap?.(); }}>🔦 UV lamp {uv ? 'ON' : 'off'}</button>
        </div>

        {/* result card */}
        {result && result.kind !== 'boom' && (
          <div key={fx?.id || 0} className={`absolute left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:right-6 top-36 sm:top-40 lg:top-44 w-[min(92vw,420px)] ${result.kind === 'win' ? 'card-late' : 'pop-in'}`}>
            {result.kind === 'win' && (
              <div className="card-solid p-5 text-grape">
                <div className="flex items-center gap-3"><span className="text-4xl">{result.r.emoji}</span><div><div className="kicker !text-candy">{result.first ? 'New discovery!' : 'You made it again'}</div><div className="font-display text-2xl leading-tight">{result.r.name}</div></div></div>
                <p className="mt-2 text-[15px] leading-snug">{result.r.text}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {result.r.video && <Link to={`/experiments/${result.r.video}/`} className="btn btn-sun btn-sm">▶ Watch Violet do it for real</Link>}
                  <button className="btn btn-white btn-sm" onClick={() => setResult(null)}>Keep mixing</button>
                </div>
              </div>
            )}
            {result.kind === 'fizzle' && (
              <div className="card-solid p-5 text-grape"><div className="font-display text-xl">🤔 Fizzle…</div><p className="mt-1 text-[15px]">{result.hint}</p></div>
            )}
          </div>
        )}

        {/* KABOOM */}
        {result?.kind === 'boom' && <Kaboom key={boom} />}
        {result?.kind === 'boom' && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[200px] sm:bottom-[190px] w-[min(92vw,500px)] boom-note">
            <div className="card-solid p-4 text-grape flex gap-3 items-start">
              <VioletFace size={52} />
              <p className="text-[15px] leading-snug"><b className="font-display">Violet:</b> Whoa, KABOOM! That’s why real scientists never mix random chemicals. Follow a recipe, wear goggles, and always ask a grown-up! Press <b>Empty</b> and try a real recipe.</p>
            </div>
          </div>
        )}

        {/* the tray */}
        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 bg-gradient-to-t from-night/95 via-night/80 to-transparent">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display text-white text-sm sm:text-base">In the flask:</span>
              <div className="flex gap-1 sm:gap-1.5 flex-1 min-w-[222px]">
                {Array.from({ length: MAX }).map((_, i) => (
                  <span key={i} className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl grid place-items-center text-lg sm:text-xl ${mix[i] ? 'bg-white shadow-[0_3px_0_#d9c9ff] pop-in' : 'border-2 border-dashed border-white/25'}`} title={mix[i] ? ing(mix[i]).name : ''}>{mix[i] ? ing(mix[i]).emoji : ''}</span>
                ))}
              </div>
              <button className="btn btn-ghost btn-sm ml-auto" onClick={() => { empty(); soundFx.playWhoosh?.(); }}>🫗 Empty</button>
              <button className="btn btn-sun" onClick={doMix}>✨ MIX!</button>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-2 pt-1 -mx-1 px-1">
              {INGREDIENTS.map((x) => (
                <button key={x.id} onClick={() => add(x.id)} title={x.note} className="shrink-0 w-[82px] sm:w-[92px] rounded-2xl bg-white/95 hover:bg-white text-grape px-2 pt-2 pb-1.5 text-center shadow-[0_5px_0_#b9a3ff] active:translate-y-1 active:shadow-[0_1px_0_#b9a3ff] transition">
                  <div className="h-8 grid place-items-center"><span className="text-2xl">{x.emoji}</span></div>
                  <div className="mt-1 h-1.5 rounded-full mx-auto w-10" style={{ background: x.color, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.12)' }} />
                  <div className="mt-1 text-[12px] leading-tight font-semibold">{x.name}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {book && <RecipeBook found={p.reactions} onClose={() => setBook(false)} />}
      </section>

      {/* the words (for parents, teachers and Google) */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-white">
        <div className="kicker">How the Potion Lab works</div>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl">A free chemistry game for kids</h2>
        <p className="mt-4 text-lg text-white/80 max-w-3xl">Pick real kitchen-science ingredients, pour them into Violet’s giant flask and press MIX. The right recipes make real reactions: foam towers, soda geysers, color-changing potions, slime and a glowing potion under UV light. The wrong mix goes KABOOM, which is exactly why real scientists follow recipes, wear goggles and work with a grown-up.</p>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {REACTIONS.map((r) => {
            const got = p.reactions.includes(r.id);
            return (
              <div key={r.id} className="card p-4">
                <div className="flex items-center gap-2"><span className="text-2xl">{r.emoji}</span><h3 className="font-display text-lg">{r.name}</h3>{got && <Sticker color="#3ee0b5" rotate={4} className="ml-auto !text-xs">Found</Sticker>}</div>
                <p className="mt-2 text-sm text-white/75">{r.text}</p>
                {r.video && <Link to={`/experiments/${r.video}/`} className="mt-3 inline-block text-sun font-semibold text-sm hover:underline">Watch the real experiment →</Link>}
              </div>
            );
          })}
        </div>
        <div className="mt-10 card p-5 flex gap-4 items-start">
          <span className="text-3xl">🥽</span>
          <p className="text-white/80"><b className="text-white">Real-life safety:</b> everything in the lab is a real ingredient kids use in home science, but some (like hydrogen peroxide) are grown-ups-only. Try the experiments at home with an adult, using the step-by-step guides in <Link to="/experiments/" className="text-sun underline">Try at Home</Link>.</p>
        </div>
      </section>
    </>
  );
}

const LabLoading: React.FC = () => (
  <div className="absolute inset-0 grid place-items-center text-center bg-gradient-to-b from-[#2a1166] to-night">
    <div><div className="text-6xl animate-bounce">⚗️</div><div className="mt-3 font-display text-2xl text-white">Opening the Potion Lab…</div></div>
  </div>
);

const Kaboom: React.FC = () => (
  <div className="absolute inset-0 pointer-events-none grid place-items-center overflow-hidden">
    <div className="absolute inset-0 kaboom-flash" />
    <div className="kaboom-word font-display text-[clamp(56px,13vw,170px)] whitespace-nowrap leading-none text-sun" style={{ WebkitTextStroke: '6px #3b1a8a', paintOrder: 'stroke fill', textShadow: '0 10px 0 #ff5f2e, 0 18px 40px rgba(0,0,0,.5)' }}>KA-BOOM!</div>
    <div className="absolute inset-0 kaboom-soot" />
  </div>
);

const RecipeBook: React.FC<{ found: string[]; onClose: () => void }> = ({ found, onClose }) => (
  <div className="absolute inset-0 z-30 bg-night/70 backdrop-blur-sm grid place-items-center p-4" onClick={onClose}>
    <div className="card-solid text-grape w-full max-w-2xl max-h-[80svh] overflow-y-auto p-5 sm:p-7 pop-in" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between gap-3">
        <div><div className="kicker !text-candy">Violet’s Recipe Book</div><div className="font-display text-2xl sm:text-3xl">{found.length} of {REACTIONS.length} discovered</div></div>
        <button className="btn btn-sun btn-sm" onClick={onClose}>Close</button>
      </div>
      <div className="mt-5 grid sm:grid-cols-2 gap-3">
        {REACTIONS.map((r) => {
          const got = found.includes(r.id);
          return (
            <div key={r.id} className={`rounded-2xl p-3 ${got ? 'bg-[#eafff7]' : 'bg-[#f3eeff]'}`}>
              <div className="flex items-center gap-2"><span className="text-2xl">{got ? r.emoji : '❔'}</span><span className="font-display text-lg">{got ? r.name : '???'}</span></div>
              <div className="mt-1 text-sm">{got ? r.needs.map((n) => `${ing(n).emoji} ${ing(n).name}`).join(' + ') + (r.uv ? ' + 🔦 UV' : '') : r.hint}</div>
            </div>
          );
        })}
      </div>
    </div>
  </div>
);
