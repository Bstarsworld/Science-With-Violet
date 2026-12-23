// Space Explorers with Violet: pick a rocket in the hangar, fly between planets, and play each planet's challenge.
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from '../router';
import { useProgress, setProgress, addStars, DEFAULT_LOOK, getProgress, wallet } from '../store/progress';
import { Universe } from '../components/Universe';
import { useTeleport } from '../net/social';
import { LANDABLE } from '../data/universe';
import { ROCKETS, CREATURES, rocketById } from '../data/galaxy';
import { bySlug } from '../data/videos';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast, VioletFace, RankBar } from '../ui';
import { Journal } from '../components/Journal';
import { Garage, StatBars } from '../components/Garage';
import { RocketRace } from '../components/RocketRace';
import { useMmo, setRaceWith, setMissionWith, isMissionId, type MissionId } from '../net/mmo';
import { Expedition } from '../components/Expedition';
import { modsFor, statsFor, PARTS, type Part } from '../data/rocketParts';
import type { ChallengeInput } from '../three/Challenges';
import { useGameLock } from '../utils/fullscreen';

const HangarStage = lazy(() => import('../three/Galaxy').then((m) => ({ default: m.HangarStage })));
const MeteorDodge = lazy(() => import('../three/Challenges').then((m) => ({ default: m.MeteorDodge })));
const RaindropRescue = lazy(() => import('../three/Challenges').then((m) => ({ default: m.RaindropRescue })));

export const CHALLENGES = {
  meteor: {
    id: 'meteor', name: 'Meteor Dodge', planet: 'the Asteroid Belt', emoji: '☄️', voice: 'meteor-intro',
    how: 'Fly your rocket through the meteor shower. Grab ⭐ stars and dodge the space rocks!',
    controls: { touch: 'Slide your finger to steer', mouse: 'Move the mouse or use the arrow keys to steer' },
    fact: 'Most meteors are smaller than a pebble! They glow because they zoom through the air so fast that they heat up. That’s a shooting star.',
    unit: 'stars',
  },
  rain: {
    id: 'rain', name: 'Raindrop Rescue', planet: 'Earth', emoji: '🌧️', voice: 'rain-intro',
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
  const [mission, setMission] = useState<MissionId | 'with' | null>(null);
  useEffect(() => {
    setMounted(true);
    const h = window.location.hash.slice(1);
    if (h in CHALLENGES || h === 'race') setChallenge(h as ChallengeId | 'race');
    if (h === 'garage') setGarage(true);
    const rw = /^race-with-(\d+)$/.exec(h); if (rw) { setRaceWith(Number(rw[1])); setChallenge('race'); }
    const mm = /^mission-(\w+)$/.exec(h); if (mm && isMissionId(mm[1])) setMission(mm[1]);
    const mw = /^mission-with-(\d+)$/.exec(h); if (mw) { setMissionWith(Number(mw[1])); setMission('with'); }
  }, []);
  // a friend invited us to their team mission
  const missionWith = useMmo().missionWith;
  useEffect(() => { if (missionWith) { setChallenge(null); setMission('with'); } }, [missionWith]);
  const openMission = (m: MissionId | null) => { setMission(m); window.history.replaceState(null, '', m ? `#mission-${m}` : window.location.pathname); };
  // a friend invited us to their race
  const raceWith = useMmo().raceWith;
  useEffect(() => { if (raceWith) setChallenge('race'); }, [raceWith]);
  // teleporting to a planet or a friend: leave the race, mission or hangar and land there
  const tele = useTeleport();
  useEffect(() => { if (!tele) return; setChallenge(null); setMission(null); setGarage(false); window.history.replaceState(null, '', window.location.pathname); }, [tele?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  useGameLock(); // the game fills the screen: nothing to scroll or zoom while playing
  const openChallenge = (c: ChallengeId | 'race' | null) => { setChallenge(c); window.history.replaceState(null, '', c ? `#${c}` : window.location.pathname); };
  return (
    <>
      <section data-game className="relative h-[100svh] min-h-[600px] w-full overflow-hidden select-none" aria-label="Violet's Milky Way">
        {!mounted ? <Loading text="Warming up the rockets…" /> : mission
          ? <Expedition key={mission === 'with' ? `with-${missionWith}` : mission} id={mission === 'with' ? null : mission} withId={mission === 'with' ? missionWith : null} onExit={() => openMission(null)} />
          : challenge
          ? (challenge === 'race'
            ? <RocketRace onExit={() => openChallenge(null)} onGarage={() => { openChallenge(null); setGarage(true); }} />
            : <Challenge id={challenge} onExit={() => openChallenge(null)} />)
          : <Map onChallenge={openChallenge} onMission={openMission} garage={garage} setGarage={setGarage} />}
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

// ---------------- the Milky Way (fly, land, explore) ----------------
const Map: React.FC<{ onChallenge: (c: ChallengeId | 'race') => void; onMission: (m: MissionId) => void; garage: boolean; setGarage: (b: boolean) => void }> = ({ onChallenge, onMission, garage, setGarage }) => {
  const [hangar, setHangar] = useState(false);
  const [journal, setJournal] = useState(false);
  useEffect(() => { if (garage) setHangar(true); }, [garage]);
  useEffect(() => { say('galaxy-hi'); }, []);
  return (
    <div className="absolute inset-0">
      <Universe onChallenge={onChallenge} onMission={onMission} onHangar={() => { setHangar(true); say('hangar-hi'); soundFx.playWhoosh?.(); }} onJournal={() => { setJournal(true); soundFx.playWhoosh?.(); }} />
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
            <span className="hidden sm:inline-flex rounded-full bg-white/10 px-3 py-1 text-sm">🪙 {wallet(p)}</span>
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
        <button className="btn btn-white btn-sm" onClick={() => { soundFx.playWhoosh?.(); onExit(); }}>🚀 Back to space</button>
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
          {result.stars > 0 && <div className="mt-3 rounded-2xl bg-[#fff6d6] p-2.5 font-semibold">+{result.stars} Science Coins 🪙</div>}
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
    <h1 className="mt-2 font-display text-3xl sm:text-5xl">Space Explorers with Violet</h1>
    <p className="mt-3 font-display text-xl text-sun">Become a Space Explorer and explore the real solar system.</p>
    <p className="mt-4 text-lg text-white/80 max-w-3xl">Kids fly their own rocket from Earth to the real planets, moons, the International Space Station and famous spacecraft like Hubble and Voyager. Every world uses real NASA facts. When you land somewhere new, the local guide gives you a survival mission that teaches what that world is really like, from Neptune’s 2,000 km/h winds to Europa’s hidden ocean. Finish it and you earn the gear to explore: Anchor Boots, a Diver Suit, a Thermo Suit and more.</p>
    <p className="mt-3 text-white/75 max-w-3xl">Every town has a Recycling Center (scoop up space junk on the way and recycle it), a Rocket Mechanic, a Trading Post with science trinkets, pets and pet outfits, a Real Estate office and a garage with a vehicle made for that world, like a Mars rover or a Titan dragonfly drone. Science Coins come from missions, races, recycling and a daily gift. Your first home lab on Earth is free.</p>
    <p className="mt-3 text-white/75 max-w-3xl">Missions come over the radio from five crew members: Cap Kim at Mission Control, Dr. Nova the star guide, Commander Rae on the space station, Junk Jo the orbit cleaner and Dr. Tess the planet scientist. There are 35 of them, and each one teaches something real: find Orion’s Belt and the North Star, catch up with Hubble and the James Webb Space Telescope, dive under Europa’s ice. Missions pay Science Coins and mission XP, and XP moves you up 11 real astronaut ranks, from Space Cadet to Space Legend, each with its own badge and prize.</p>
    <div className="mt-8"><RankBar /></div>
    <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {LANDABLE.map((x) => (
        <div key={x.id} className="card p-4">
          <div className="flex items-center gap-2"><span className="text-2xl">{x.emoji}</span><h3 className="font-display text-lg">{x.name}</h3></div>
          <p className="mt-2 text-sm text-white/75">{x.facts[0]}</p>
          {x.land && <p className="mt-1 text-xs text-white/60">{x.land.hazard.emoji} {x.land.hazard.name}{x.land.gear ? ` · earn the ${x.land.gear.name}` : ''} · ride the {x.land.vehicle.name}</p>}
        </div>
      ))}
    </div>
    <div className="mt-10 grid md:grid-cols-2 gap-4">
      <div className="card p-5"><h3 className="font-display text-xl">🚀 The Rocket Hangar</h3><p className="mt-2 text-white/75">{ROCKETS.length} rockets to collect, from the Star Explorer to a Bottle Rocket like the one Violet builds on the show. Rare rockets like the Rainbow Rocket and Golden Galaxy unlock by finding daily golden stars, and the Safari Saucer unlocks when you photograph all {CREATURES.length} Science Safari creatures.</p></div>
      <div className="card p-5"><h3 className="font-display text-xl">🔧 The Rocket Garage</h3><p className="mt-2 text-white/75">Kids spend the Science Coins they earn on {PARTS.filter((x) => !x.stock).length} rocket parts: bigger engines, side boosters, grid fins, wings, extra stages, trails, paint and decals with their own race number. Every part comes with the real science behind it.</p></div>
      <div className="card p-5"><h3 className="font-display text-xl">🏁 Races and team missions</h3><p className="mt-2 text-white/75">Race rival pilots in three cups, or team up with a robot crew or friends online for team missions on Earth, Mars and Comet 67P.</p></div>
      <div className="card p-5"><h3 className="font-display text-xl">☄️ Challenges</h3><p className="mt-2 text-white/75"><b>Meteor Dodge</b> in the asteroid belt teaches what shooting stars really are, and <b>Raindrop Rescue</b> on Earth teaches the water cycle.</p></div>
      <div className="card p-5 md:col-span-2"><h3 className="font-display text-xl">🛡️ Safe for kids</h3><p className="mt-2 text-white/75">No sign-up needed, no chat and no ads. No loot boxes, and missing a day never costs anything. Progress is saved on your own device. <Link to="/grown-ups/" className="text-sun underline">More for grown-ups</Link>.</p></div>
    </div>
  </section>
);
