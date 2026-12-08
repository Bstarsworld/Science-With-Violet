// Violet's Galaxy: pick a rocket in the hangar, fly between planets, and play each planet's challenge.
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, navigate } from '../router';
import { useProgress, setProgress, addStars, DEFAULT_LOOK, rankOf, getProgress, wallet } from '../store/progress';
import { PLOTS } from '../data/labs';
import { MissionsButton } from '../components/Missions';
import { PLANETS, ROCKETS, CREATURES, rocketById, type Planet } from '../data/galaxy';
import { bySlug } from '../data/videos';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast, VioletFace, RankBar } from '../ui';
import { Journal } from '../components/Journal';
import { Garage, StatBars } from '../components/Garage';
import { RocketRace } from '../components/RocketRace';
import { modsFor, statsFor, PARTS, type Part } from '../data/rocketParts';
import type { ChallengeInput } from '../three/Challenges';

const GalaxyMap = lazy(() => import('../three/Galaxy'));
const HangarStage = lazy(() => import('../three/Galaxy').then((m) => ({ default: m.HangarStage })));
const MeteorDodge = lazy(() => import('../three/Challenges').then((m) => ({ default: m.MeteorDodge })));
const RaindropRescue = lazy(() => import('../three/Challenges').then((m) => ({ default: m.RaindropRescue })));

export const CHALLENGES = {
  meteor: {
    id: 'meteor', name: 'Meteor Dodge', planet: 'Comet Cove', emoji: '☄️', voice: 'meteor-intro',
    how: 'Fly your rocket through the meteor shower. Grab ⭐ stars and dodge the space rocks!',
    controls: { touch: 'Slide your finger to steer', mouse: 'Move the mouse or use the arrow keys to steer' },
    fact: 'Most meteors are smaller than a pebble! They glow because they zoom through the air so fast that they heat up. That’s a shooting star.',
    unit: 'stars',
  },
  rain: {
    id: 'rain', name: 'Raindrop Rescue', planet: 'Cloud Kingdom', emoji: '🌧️', voice: 'rain-intro',
    how: 'Catch 💧 raindrops in your bucket. Pink drops are worth 5! Stay away from ⚡ lightning.',
    controls: { touch: 'Slide your finger left and right', mouse: 'Move the mouse or use the arrow keys' },
    fact: 'Rain is part of the water cycle: the sun warms water so it rises as vapor, it cools into clouds, and when the droplets get heavy they fall as rain. Then it all starts again!',
    unit: 'drops',
  },
} as const;
type ChallengeId = keyof typeof CHALLENGES;
const SECONDS = 45;

export default function Galaxy() {
  const [mounted, setMounted] = useState(false);
  const [challenge, setChallenge] = useState<ChallengeId | 'race' | null>(null);
  const [garage, setGarage] = useState(false);
  useEffect(() => {
    setMounted(true);
    const h = window.location.hash.slice(1);
    if (h in CHALLENGES || h === 'race') setChallenge(h as ChallengeId | 'race');
    if (h === 'garage') setGarage(true);
  }, []);
  const openChallenge = (c: ChallengeId | 'race' | null) => { setChallenge(c); window.history.replaceState(null, '', c ? `#${c}` : window.location.pathname); };
  return (
    <>
      <section className="relative h-[100svh] min-h-[600px] w-full overflow-hidden select-none" aria-label="Violet's Galaxy map">
        {!mounted ? <Loading text="Warming up the rockets…" /> : challenge
          ? (challenge === 'race'
            ? <RocketRace onExit={() => openChallenge(null)} onGarage={() => { openChallenge(null); setGarage(true); }} />
            : <Challenge id={challenge} onExit={() => openChallenge(null)} />)
          : <Map onChallenge={openChallenge} garage={garage} setGarage={setGarage} />}
      </section>
      <About />
    </>
  );
}

const Loading: React.FC<{ text: string }> = ({ text }) => (
  <div className="absolute inset-0 grid place-items-center text-center bg-gradient-to-b from-[#2a1166] to-night">
    <div><div className="text-6xl animate-bounce">🚀</div><div className="mt-3 font-display text-2xl text-white">{text}</div></div>
  </div>
);

const isLocked = (p: Planet, stars: number) => !p.soon && stars < p.stars;

// ---------------- the map ----------------
const Map: React.FC<{ onChallenge: (c: ChallengeId | 'race') => void; garage: boolean; setGarage: (b: boolean) => void }> = ({ onChallenge, garage, setGarage }) => {
  const p = useProgress();
  const [at, setAt] = useState('island');
  const [target, setTarget] = useState<string | null>(null);
  const [card, setCard] = useState<{ id: string; kind: 'land' | 'locked' | 'soon' } | null>(null);
  const [hangar, setHangar] = useState(false);
  const [journal, setJournal] = useState(false);
  const [hello, setHello] = useState(true);
  const rocket = rocketById(p.rocket);
  const mods = modsFor(p.fit, p.paint, p.raceNo);
  useEffect(() => { if (garage) { setHangar(true); } }, [garage]);
  useEffect(() => { say('galaxy-hi'); const t = setTimeout(() => setHello(false), 7000); return () => clearTimeout(t); }, []);

  const pick = (id: string) => {
    if (target) return;
    const pl = PLANETS.find((x) => x.id === id)!;
    setHello(false);
    if (pl.soon) { setCard({ id, kind: 'soon' }); say('coming-soon'); soundFx.playChime?.(0.8); return; }
    if (isLocked(pl, p.stars)) { setCard({ id, kind: 'locked' }); say('locked'); soundFx.playDrip?.(); return; }
    if (id === at) { setCard({ id, kind: 'land' }); soundFx.playPop?.(1.1); return; }
    setCard(null); setTarget(id); soundFx.playWhoosh?.(); say('blastoff');
  };
  const arrive = (id: string) => { setAt(id); setTarget(null); setCard({ id, kind: 'land' }); soundFx.playChime?.(1); say('landing', { polite: true }); };
  const pl = card ? PLANETS.find((x) => x.id === card.id)! : null;

  return (
    <div className="absolute inset-0">
      <Suspense fallback={<Loading text="Warming up the rockets…" />}>
        <GalaxyMap rocket={rocket} mods={mods} at={at} target={target} locked={(x) => isLocked(x, p.stars) || !!x.soon} onPick={pick} onArrive={arrive} />
      </Suspense>

      {/* title + buttons */}
      <div className="absolute left-3 sm:left-6 top-20 sm:top-24 pointer-events-none">
        <div className="kicker">Pick a planet</div>
        <div className="font-display text-3xl sm:text-5xl h-pop h-pop-sun leading-none mt-1">Violet’s Galaxy</div>
        <div className="mt-2 inline-flex items-center gap-2 bg-black/35 backdrop-blur rounded-full px-3 py-1 text-xs sm:text-sm text-white">⭐ {wallet(p)} Science Stars · {rankOf(p.stars).emoji} {rankOf(p.stars).name}</div>
      </div>
      <div className="absolute right-3 sm:right-6 top-20 sm:top-24 flex flex-col sm:flex-row gap-2 items-end">
        <button className="btn btn-sun btn-sm" onClick={() => { soundFx.playFanfare?.(); onChallenge('race'); }}>🏁 Rocket Race</button>
        <button className="btn btn-white btn-sm" onClick={() => { setHangar(true); say('hangar-hi'); soundFx.playWhoosh?.(); }}>🚀 Hangar + Garage</button>
        <button className="btn btn-white btn-sm" onClick={() => { setJournal(true); soundFx.playWhoosh?.(); }}>📔 Field Journal</button>
        <MissionsButton />
      </div>

      {/* Violet's bubble */}
      {(hello || pl) && !target && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-4 sm:bottom-6 w-[min(94vw,540px)] z-30">
          <div className="card-solid text-grape p-4 sm:p-5 pop-in" key={card ? card.id + card.kind : 'hello'}>
            <div className="flex gap-3 items-start">
              <VioletFace size={52} />
              <div className="min-w-0 flex-1">
                {!pl && <><div className="font-display text-candy text-sm">Violet</div><p className="text-[15px]">Welcome to my galaxy! Tap a planet to fly there in your <b>{rocket.name}</b>. Earn Science Stars to unlock new worlds and rockets!</p></>}
                {pl && card?.kind === 'land' && (
                  <>
                    <div className="font-display text-candy text-sm">{pl.emoji} {pl.name}</div>
                    <p className="text-[15px]">{pl.blurb}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {pl.actions.map((a) => (
                        <button key={a.label} className="btn btn-sun btn-sm" onClick={() => { soundFx.playFanfare?.(); if (a.to) navigate(a.to); else if (a.challenge) onChallenge(a.challenge as ChallengeId); }}>{a.emoji} {a.label}</button>
                      ))}
                      {pl.actions.some((a) => a.challenge) && p.best[pl.actions.find((a) => a.challenge)!.challenge!] !== undefined && <span className="self-center text-sm text-grape/70">Best: {p.best[pl.actions.find((a) => a.challenge)!.challenge!]}</span>}
                      {PLOTS.some((x) => x.planet === pl.id) && (() => { const lots = PLOTS.filter((x) => x.planet === pl.id); const mine = lots.find((x) => p.plots.includes(x.id)); return <button className="btn btn-white btn-sm" onClick={() => navigate(mine ? `/my-lab/#${mine.id}` : '/my-lab/#realty')}>{mine ? `🏡 My ${mine.name}` : `🏡 ${lots.length} lot${lots.length > 1 ? 's' : ''} for sale`}</button>; })()}
                      {pl.id === 'comet' && <span className="self-center text-xs bg-[#f1ebff] rounded-full px-2.5 py-1">📖 Story chapter 2 coming soon</span>}
                    </div>
                  </>
                )}
                {pl && card?.kind === 'locked' && <><div className="font-display text-candy text-sm">🔒 {pl.name}</div><p className="text-[15px]">This planet unlocks at <b>⭐ {pl.stars} Science Stars</b>. You need <b>{pl.stars - p.stars} more</b>! Play Science Island, mix potions and find golden stars to earn them.</p></>}
                {pl && card?.kind === 'soon' && <><div className="font-display text-candy text-sm">❓ Mystery Planet</div><p className="text-[15px]">{pl.blurb}</p></>}
              </div>
              {pl && <button className="text-grape/50 hover:text-grape text-xl leading-none" onClick={() => setCard(null)} aria-label="Close">✕</button>}
            </div>
          </div>
        </div>
      )}

      {hangar && <Hangar startTab={garage ? 'garage' : 'rockets'} onClose={() => { setHangar(false); setGarage(false); }} onRace={() => { setHangar(false); setGarage(false); onChallenge('race'); }} />}
      {journal && <Journal onClose={() => setJournal(false)} />}
    </div>
  );
};

// ---------------- the Rocket Hangar ----------------
const Hangar: React.FC<{ onClose: () => void; onRace: () => void; startTab: 'rockets' | 'garage' }> = ({ onClose, onRace, startTab }) => {
  const p = useProgress();
  const [tab, setTab] = useState<'rockets' | 'garage'>(startTab);
  const [view, setView] = useState(p.rocket);
  const [tryPart, setTryPart] = useState<Part | null>(null);
  const launch = useRef(0);
  const spec = rocketById(tab === 'garage' ? p.rocket : view);
  const fit = tryPart ? { ...p.fit, [tryPart.slot]: tryPart.id } : p.fit;
  const mods = modsFor(fit, p.paint, p.raceNo);
  const open = spec.unlocked(p);
  const vid = spec.video ? bySlug(spec.video) : null;
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] bg-night/85 backdrop-blur-sm grid place-items-center p-3 sm:p-6" onClick={onClose}>
      <div className="w-full max-w-4xl max-h-[94svh] overflow-y-auto rounded-[28px] p-4 sm:p-6 pop-in text-white bg-gradient-to-b from-[#3a1890] to-[#1d0b4f] ring-4 ring-white/15" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div><div className="kicker">{tab === 'garage' ? 'Make it bigger, better, faster' : 'Pick your ride'}</div><h2 className="font-display text-3xl sm:text-4xl leading-none mt-1">{tab === 'garage' ? '🔧 Rocket Garage' : '🚀 Rocket Hangar'}</h2></div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex rounded-full bg-white/10 px-3 py-1 text-sm">⭐ {wallet(p)}</span>
            <button className="btn btn-white btn-sm" onClick={onClose} aria-label="Close hangar">✕</button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={`btn btn-sm ${tab === 'rockets' ? 'btn-sun' : 'btn-white'}`} onClick={() => { setTab('rockets'); setTryPart(null); soundFx.playPop?.(1.1); }}>🚀 Rockets</button>
          <button className={`btn btn-sm ${tab === 'garage' ? 'btn-sun' : 'btn-white'}`} onClick={() => { setTab('garage'); soundFx.playPop?.(1.1); say('garage-hi'); }}>🔧 Garage</button>
          <button className="btn btn-sm btn-sky" onClick={onRace}>🏁 Race it!</button>
        </div>
        <div className="mt-4 grid md:grid-cols-[1fr_1.15fr] gap-4">
          <div className="rounded-3xl bg-gradient-to-b from-white/10 to-transparent pb-4">
            <div className="relative h-[210px] sm:h-[260px] md:h-[290px]"><div className="absolute inset-0"><Suspense fallback={null}><HangarStage spec={spec} launch={launch} mods={mods} /></Suspense></div></div>
            <div className="px-3 text-center">
              <div className="font-display text-2xl">{spec.name} {spec.rare && <span className="text-xs bg-sun text-grape rounded-full px-2 py-0.5 align-middle">RARE</span>}</div>
              <div className="text-sm text-white/70">{open ? (p.rocket === spec.id ? 'Your rocket ✓' : spec.how) : `🔒 ${spec.how}`}</div>
              <div className="mt-2 flex justify-center gap-2 flex-wrap">
                {open && p.rocket !== spec.id && <button className="btn btn-sun btn-sm" onClick={() => { setProgress(() => ({ rocket: spec.id })); launch.current++; soundFx.playFanfare?.(); say('rocket-pick'); toast(`${spec.name} is ready to fly!`, '🚀'); }}>Fly this rocket</button>}
                {open && p.rocket === spec.id && <button className="btn btn-white btn-sm" onClick={() => { launch.current++; soundFx.playWhoosh?.(); }}>🔥 Test the engine</button>}
                {vid && <Link to={`/experiments/${vid.slug}/`} className="btn btn-sky btn-sm">▶ Watch Violet build one</Link>}
              </div>
              {tab === 'rockets' && <div className="mt-3 text-left rounded-2xl bg-black/20 p-3"><StatBars now={statsFor(spec, p.fit)} compact /></div>}
            </div>
          </div>
          {tab === 'garage' ? <Garage tryPart={tryPart} setTryPart={setTryPart} onLaunch={() => { launch.current++; }} /> : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 content-start">
            {ROCKETS.map((r) => {
              const ok = r.unlocked(p);
              return (
                <button key={r.id} onClick={() => { setView(r.id); soundFx.playPop?.(1.1); }} className={`rounded-2xl p-2.5 text-left transition ${view === r.id ? 'bg-sun text-grape shadow-[0_4px_0_#c98a00]' : 'bg-white/10 hover:bg-white/20'} ${r.rare && view !== r.id ? 'ring-2 ring-sun/60' : ''}`}>
                  <div className="flex gap-1 h-6 items-end">{[r.body, r.nose, r.fins].map((c, i) => <span key={i} className="w-4 rounded-t-full" style={{ background: c, height: 10 + i * 6, opacity: ok ? 1 : 0.35 }} />)}</div>
                  <div className="mt-1 font-display text-[13px] leading-tight">{ok ? '' : '🔒 '}{r.name}</div>
                  <div className={`text-[11px] leading-snug ${view === r.id ? 'text-grape/70' : 'text-white/60'}`}>{r.rare ? '✨ Rare · ' : ''}{p.rocket === r.id ? 'Flying now' : ok ? 'Unlocked' : r.how}</div>
                </button>
              );
            })}
          </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ---------------- a planet challenge ----------------
type Phase = 'intro' | 'count' | 'play' | 'end';
const Challenge: React.FC<{ id: ChallengeId; onExit: () => void }> = ({ id, onExit }) => {
  const c = CHALLENGES[id];
  const p = useProgress();
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [result, setResult] = useState<{ score: number; best: boolean; stars: number } | null>(null);
  const ended = useRef(false);
  const [touch, setTouch] = useState(false);
  const input = useRef<ChallengeInput>({ x: 0, y: 0, keys: {} });
  const startAt = useRef(0);
  const scoreRef = useRef(0);
  const timeBar = useRef<HTMLDivElement>(null);
  const timeText = useRef<HTMLSpanElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const prevBest = useRef(p.best[id] || 0);
  useEffect(() => { setTouch(window.matchMedia('(pointer: coarse)').matches); }, []);

  // keyboard
  useEffect(() => {
    const dn = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); input.current.keys[k] = true; };
    const up = (e: KeyboardEvent) => { input.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);

  const start = () => {
    setScore(0); scoreRef.current = 0; setHearts(3); setResult(null); setCount(3); setPhase('count'); ended.current = false;
    prevBest.current = getBest();
    say('ready-go'); soundFx.playPop?.(1);
  };
  const getBest = () => getProgress().best[id] || 0;
  // 3, 2, 1, GO
  useEffect(() => {
    if (phase !== 'count') return;
    if (count === 0) { startAt.current = performance.now(); setPhase('play'); soundFx.playFanfare?.(); return; }
    const t = setTimeout(() => { setCount(count - 1); soundFx.playPop?.(1 + (3 - count) * 0.2); }, 750);
    return () => clearTimeout(t);
  }, [phase, count]);
  // the clock
  useEffect(() => {
    if (phase !== 'play') return;
    let raf = 0;
    const tick = () => {
      const left = Math.max(0, SECONDS - (performance.now() - startAt.current) / 1000);
      if (timeBar.current) timeBar.current.style.width = `${(left / SECONDS) * 100}%`;
      if (timeText.current) timeText.current.textContent = `${Math.ceil(left)}s`;
      if (left <= 0) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const finish = () => {
    if (ended.current) return; ended.current = true;
    const s = scoreRef.current;
    const best = s > prevBest.current;
    const stars = Math.min(8, Math.floor(s / 5));
    setProgress((q) => ({ best: { ...q.best, [id]: Math.max(q.best[id] || 0, s) } }));
    if (stars) addStars(stars);
    setResult({ score: s, best, stars });
    setPhase('end');
    if (best && s >= 10) { soundFx.playFanfare?.(); say('score-best', { delay: 300 }); }
    else if (s >= 20) say('score-good', { delay: 300 });
    else say('try-again', { delay: 300 });
  };
  const ev = useRef({
    onCatch: (n: number) => { scoreRef.current += n; setScore(scoreRef.current); if (n > 1) soundFx.playFanfare?.(); else soundFx.playCollect?.(); },
    onHit: () => {
      soundFx.playBoom?.(); say('ouch', { polite: true });
      const el = area.current; if (el) { el.classList.remove('cam-shake'); void el.offsetWidth; el.classList.add('cam-shake'); }
      setHearts((h) => { const n = h - 1; if (n <= 0) setTimeout(finish, 350); return n; });
    },
  });
  const move = (e: React.PointerEvent) => {
    const r = area.current!.getBoundingClientRect();
    input.current.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    input.current.y = Math.max(-1, Math.min(1, -(((e.clientY - r.top) / r.height) * 2 - 1) * 1.15 + 0.1));
  };
  const running = phase === 'play';
  const look = p.look || DEFAULT_LOOK;

  return (
    <div ref={area} className="absolute inset-0 touch-none" onPointerMove={move} onPointerDown={move}>
      <Suspense fallback={<Loading text={`Flying to ${c.planet}…`} />}>
        {id === 'meteor'
          ? <MeteorDodge spec={rocketById(p.rocket)} input={input} running={running} ev={ev.current} startAt={startAt} />
          : <RaindropRescue look={look} input={input} running={running} ev={ev.current} startAt={startAt} />}
      </Suspense>

      {/* HUD */}
      <div className="absolute left-3 sm:left-6 top-20 sm:top-24 flex flex-col gap-2 pointer-events-none">
        <div className="bg-white/95 text-grape rounded-2xl px-4 py-2 shadow-[0_5px_0_#b9a3ff]"><div className="text-[11px] font-semibold text-grape/60">{c.emoji} {c.name}</div><div className="font-display text-3xl leading-none tabular-nums">{score} <span className="text-base text-grape/60">{c.unit}</span></div></div>
        <div className="text-2xl tracking-widest">{[0, 1, 2].map((i) => <span key={i} className={i < hearts ? '' : 'grayscale opacity-30'}>❤️</span>)}</div>
      </div>
      <div className="absolute right-3 sm:right-6 top-20 sm:top-24 flex flex-col items-end gap-2">
        <button className="btn btn-white btn-sm" onClick={() => { soundFx.playWhoosh?.(); onExit(); }}>🌌 Galaxy</button>
        {running && <div className="w-36 sm:w-48 bg-black/35 rounded-full h-4 overflow-hidden relative"><div ref={timeBar} className="h-full bg-gradient-to-r from-sun to-candy rounded-full" style={{ width: '100%' }} /><span ref={timeText} className="absolute inset-0 grid place-items-center text-[11px] font-bold text-white" /></div>}
      </div>

      {phase === 'intro' && (
        <Overlay>
          <div className="kicker !text-candy">{c.planet} challenge</div>
          <div className="text-6xl mt-2 bob">{c.emoji}</div>
          <div className="font-display text-3xl sm:text-4xl mt-2">{c.name}</div>
          <p className="mt-2 text-lg">{c.how}</p>
          <p className="mt-1 text-sm text-grape/60">{touch ? c.controls.touch : c.controls.mouse} · 45 seconds · 3 hearts</p>
          {p.best[id] !== undefined && <p className="mt-2 font-display text-candy">Your best: {p.best[id]}</p>}
          <button className="btn btn-sun btn-lg mt-5" onClick={() => { say(c.voice); setTimeout(start, 50); }}>▶ Start</button>
        </Overlay>
      )}
      {phase === 'count' && <div className="absolute inset-0 grid place-items-center pointer-events-none"><div key={count} className="font-display text-[clamp(90px,22vw,200px)] text-white h-pop h-pop-sun count-pop">{count || 'GO!'}</div></div>}
      {phase === 'end' && result && (
        <Overlay>
          <div className="text-6xl bob">{result.best ? '🏆' : result.score >= 20 ? '🌟' : '💪'}</div>
          <div className="font-display text-3xl sm:text-4xl mt-2">{result.best ? 'New high score!' : result.score >= 20 ? 'Great run!' : 'Nice try!'}</div>
          <div className="mt-2 font-display text-5xl text-candy tabular-nums">{result.score} <span className="text-xl text-grape/60">{c.unit}</span></div>
          <p className="text-sm text-grape/60">Best: {Math.max(result.score, prevBest.current)}</p>
          {result.stars > 0 && <div className="mt-3 rounded-2xl bg-[#fff6d6] p-2.5 font-semibold">+{result.stars} Science Stars ⭐</div>}
          <div className="mt-3 rounded-2xl bg-[#f1ebff] p-3 text-[15px] text-left flex gap-3 items-start"><VioletFace size={40} /><span><b>Science fact:</b> {c.fact}</span></div>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button className="btn btn-sun" onClick={start}>🔁 Play again</button>
            <button className="btn btn-white" onClick={onExit}>🌌 Back to the galaxy</button>
          </div>
        </Overlay>
      )}
    </div>
  );
};

const Overlay: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="absolute inset-0 z-20 bg-night/55 backdrop-blur-[2px] grid place-items-center p-4" onPointerDown={(e) => e.stopPropagation()}>
    <div className="card-solid text-grape w-full max-w-md p-6 sm:p-7 text-center pop-in">{children}</div>
  </div>
);

// ---------------- the words (for parents, teachers and Google) ----------------
const About: React.FC = () => (
  <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-white">
    <div className="kicker">Free science space game for kids</div>
    <h1 className="mt-2 font-display text-3xl sm:text-5xl">Violet’s Galaxy: fly your rocket from planet to planet</h1>
    <p className="mt-4 text-lg text-white/80 max-w-3xl">Violet’s Galaxy is the map of the whole Science with Violet world. Kids pick a rocket in the Rocket Hangar, upgrade it in the Rocket Garage, race it in the Rocket Race, fly between planets and play a science challenge on each one. Science Stars earned anywhere on the site unlock new planets, new rockets and rare rockets. New planets arrive with new episodes.</p>
    <div className="mt-8"><RankBar /></div>
    <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {PLANETS.filter((x) => !x.soon).map((x) => (
        <div key={x.id} className="card p-4">
          <div className="flex items-center gap-2"><span className="text-2xl">{x.emoji}</span><h3 className="font-display text-lg">{x.name}</h3></div>
          <p className="mt-2 text-sm text-white/75">{x.blurb}{x.stars ? ` Unlocks at ${x.stars} Science Stars.` : ''}</p>
        </div>
      ))}
    </div>
    <div className="mt-10 grid md:grid-cols-2 gap-4">
      <div className="card p-5"><h3 className="font-display text-xl">🚀 The Rocket Hangar</h3><p className="mt-2 text-white/75">{ROCKETS.length} rockets to collect, from the Star Explorer to a Bottle Rocket like the one Violet builds on the show. Rare rockets like the Rainbow Rocket and Golden Galaxy unlock by finding daily golden stars, and the Safari Saucer unlocks when you photograph all {CREATURES.length} Science Safari creatures.</p></div>
      <div className="card p-5"><h3 className="font-display text-xl">🔧 The Rocket Garage</h3><p className="mt-2 text-white/75">Kids spend the Science Stars they earn on {PARTS.filter((x) => !x.stock).length} rocket parts: bigger engines, side boosters, grid fins, wings, extra stages, trails, paint and decals with their own race number. Every part comes with the real science behind it, like why the Saturn V dropped its stages and how Falcon 9 boosters steer with grid fins.</p></div>
      <div className="card p-5"><h3 className="font-display text-xl">🏁 The Rocket Race</h3><p className="mt-2 text-white/75">Race five rival pilots around a space track in three cups: the Rookie Cup, the Star Cup and the Galaxy Grand Prix. Faster cups need an upgraded rocket, so kids who do more experiments build faster rockets. Winning a cup puts a trophy in their own lab.</p></div>
      <div className="card p-5"><h3 className="font-display text-xl">☄️ Planet challenges</h3><p className="mt-2 text-white/75"><b>Meteor Dodge</b> teaches what shooting stars really are, and <b>Raindrop Rescue</b> teaches the water cycle. Each round is 45 seconds, works with a mouse, keyboard or finger, and ends with a real science fact.</p></div>
      <div className="card p-5 md:col-span-2"><h3 className="font-display text-xl">🛡️ Safe for kids</h3><p className="mt-2 text-white/75">No sign-up, no chat and no ads. Scores, rockets and photos are saved only on your own device. <Link to="/grown-ups/" className="text-sun underline">More for grown-ups</Link>.</p></div>
    </div>
  </section>
);
