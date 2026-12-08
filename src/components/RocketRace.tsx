// Rocket Race: pick a cup, race 5 rival pilots around a space track, win Science Stars and trophies.
// The better your Garage parts, the faster the cups you can win.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useProgress, getProgress, setProgress, addStars, addOnce } from '../store/progress';
import { addInv } from '../store/labs';
import { CUPS, RIVALS, cupById, statsFor, powerRating, modsFor, flight, ratingForTop, type Cup, type CupId } from '../data/rocketParts';
import { rocketById } from '../data/galaxy';
import { itemById } from '../data/labs';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast, VioletFace } from '../ui';
import type { RaceInput, RaceTick, RaceResult, RacerDef, RaceEvents } from '../three/Race';

const RaceScene = lazy(() => import('../three/Race'));
type Phase = 'intro' | 'count' | 'play' | 'end';
const ord = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

export const RocketRace: React.FC<{ onExit: () => void; onGarage: () => void }> = ({ onExit, onGarage }) => {
  const [cup, setCup] = useState<CupId | null>(null);
  return cup ? <Race cup={cupById(cup)} onBack={() => setCup(null)} onExit={onExit} onGarage={onGarage} /> : <CupPicker onPick={setCup} onExit={onExit} onGarage={onGarage} />;
};

const CupPicker: React.FC<{ onPick: (c: CupId) => void; onExit: () => void; onGarage: () => void }> = ({ onPick, onExit, onGarage }) => {
  const p = useProgress();
  const spec = rocketById(p.rocket);
  const pr = powerRating(statsFor(spec, p.fit));
  useEffect(() => { say('race-intro'); }, []);
  return (
    <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-[#2a1166] via-[#1d0b4f] to-night text-white">
      <div className="max-w-4xl mx-auto px-4 pt-24 pb-10">
        <div className="flex items-start justify-between gap-3">
          <div><div className="kicker">Race your rocket</div><h2 className="font-display text-4xl sm:text-5xl h-pop h-pop-sun leading-none mt-1">🏁 Rocket Race</h2></div>
          <button className="btn btn-white btn-sm" onClick={onExit}>🌌 Galaxy</button>
        </div>
        <p className="mt-3 text-white/80 max-w-2xl">Fly through the boost rings, dodge the space rocks and beat 5 other pilots. The faster cups need a faster rocket: earn Science Stars with experiments and games, then upgrade in the Garage.</p>
        <div className="mt-4 inline-flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 px-4 py-2">
          <span className="text-sm">Your <b>{spec.name}</b></span>
          <span className="font-display text-2xl text-sun">PR {pr}</span>
          <button className="btn btn-sun btn-sm" onClick={onGarage}>🔧 Upgrade in the Garage</button>
        </div>
        <div className="mt-5 grid md:grid-cols-3 gap-3">
          {CUPS.map((c) => {
            const open = !c.needs || p.cups.includes(c.needs);
            const won = p.cups.includes(c.id);
            const lo = ratingForTop(c.rivalSpeed[0]), hi = ratingForTop(c.rivalSpeed[1]);
            const best = p.best[`race-${c.id}`];
            const ready = pr >= hi * 0.92 ? 'Ready to win!' : pr >= lo ? 'Close race' : 'Needs upgrades';
            return (
              <div key={c.id} className={`rounded-[24px] p-4 ${open ? 'bg-white text-grape shadow-[0_6px_0_#b9a3ff]' : 'bg-white/10 text-white/70'}`}>
                <div className="flex items-center gap-2"><span className="text-4xl">{c.emoji}</span><div><div className="font-display text-xl leading-tight">{c.name}</div><div className="text-xs font-semibold opacity-70">{c.laps} laps · rivals PR {lo}–{hi}</div></div></div>
                <p className="mt-2 text-sm">{c.blurb}</p>
                <div className="mt-2 text-xs font-semibold">🏆 1st place: ⭐ {c.prize[0]}{won ? '' : ` + ⭐ ${c.firstWin} first-win bonus + a trophy for your lab`}</div>
                {best !== undefined && <div className="text-xs mt-1 opacity-70">Best time: {fmt(best)}</div>}
                {open
                  ? <div className="mt-3 flex items-center gap-2"><button className="btn btn-sun btn-sm" onClick={() => { soundFx.playFanfare?.(); onPick(c.id); }}>{won ? '🔁 Race again' : '▶ Race'}</button><span className={`text-xs font-semibold ${pr >= hi * 0.92 ? 'text-[#1f9e6e]' : pr >= lo ? 'text-[#c98a00]' : 'text-candy'}`}>{ready}</span>{won && <span className="ml-auto text-xl">🏆</span>}</div>
                  : <div className="mt-3 text-sm font-semibold">🔒 Win the {cupById(c.needs!).name} first</div>}
              </div>
            );
          })}
        </div>
        <div className="mt-6 rounded-2xl bg-white/8 p-4 flex gap-3 items-start text-sm text-white/80">
          <VioletFace size={44} />
          <p><b className="text-white">Coming soon:</b> race your friends! When multiplayer opens, every pilot brings the rocket they built. The kid who did the most science and built the best rocket has the best chance to win.</p>
        </div>
      </div>
    </div>
  );
};

const Race: React.FC<{ cup: Cup; onBack: () => void; onExit: () => void; onGarage: () => void }> = ({ cup, onBack, onExit, onGarage }) => {
  const p = useProgress();
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [raceKey, setRaceKey] = useState(0);
  const [tick, setTick] = useState<RaceTick | null>(null);
  const [track, setTrack] = useState<{ x: number; z: number }[]>([]);
  const [result, setResult] = useState<(RaceResult & { stars: number; bonus: number; trophy?: string; bestTime: boolean }) | null>(null);
  const [lapFlash, setLapFlash] = useState<string | null>(null);
  const [touch, setTouch] = useState(false);
  const input = useRef<RaceInput>({ x: 0, y: 0, keys: {}, boost: false, pointer: false });
  const startAt = useRef(0);
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => { setTouch(window.matchMedia('(pointer: coarse)').matches); }, []);

  // the racers: you plus 5 computer pilots tuned to this cup
  const racers = useMemo<RacerDef[]>(() => {
    const q = getProgress();
    const spec = rocketById(q.rocket);
    const f = flight(statsFor(spec, q.fit));
    const you: RacerDef = { name: q.look?.name || 'You', you: true, spec, mods: modsFor(q.fit, q.paint, q.raceNo), color: '#ffffff', ...f };
    const rivals = RIVALS.map((r, i): RacerDef => {
      const top = cup.rivalSpeed[0] + ((cup.rivalSpeed[1] - cup.rivalSpeed[0]) * i) / (RIVALS.length - 1);
      return { name: r.name, spec: rocketById(r.rocket), mods: modsFor(r.fit[cup.id], undefined, 10 + i * 17), color: r.color, top, accel: 7 + i * 0.8 + (cup.id === 'galaxy' ? 4 : cup.id === 'star' ? 2 : 0), steer: 6, tank: 2.2, bump: 0.55 };
    });
    return [rivals[0], rivals[1], rivals[2], you, rivals[3], rivals[4]];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cup, raceKey]);

  // keyboard
  useEffect(() => {
    const dn = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); input.current.keys[k] = true; };
    const up = (e: KeyboardEvent) => { input.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);

  const start = () => {
    setResult(null); setTick(null); setCount(3); setPhase('count'); input.current.boost = false; input.current.pointer = false; input.current.x = 0; input.current.y = 0;
    say('ready-go'); soundFx.playPop?.(1);
  };
  useEffect(() => {
    if (phase !== 'count') return;
    if (count === 0) { startAt.current = performance.now(); setPhase('play'); soundFx.playFanfare?.(); return; }
    const t = setTimeout(() => { setCount(count - 1); soundFx.playPop?.(1 + (3 - count) * 0.2); }, 800);
    return () => clearTimeout(t);
  }, [phase, count]);

  const ev = useRef<RaceEvents>(null as unknown as RaceEvents);
  ev.current = {
    onTick: (t) => setTick(t),
    onTrack: (pts) => setTrack(pts),
    onRing: () => { soundFx.playCollect?.(); },
    onHit: () => {
      soundFx.playBoom?.(); say('ouch', { polite: true });
      const el = area.current; if (el) { el.classList.remove('cam-shake'); void el.offsetWidth; el.classList.add('cam-shake'); }
    },
    onLap: (lap) => { setLapFlash(lap === cup.laps ? 'FINAL LAP!' : `Lap ${lap}`); soundFx.playChime?.(1.2); setTimeout(() => setLapFlash(null), 1400); },
    onFinish: (r) => {
      const q = getProgress();
      let stars = cup.prize[r.place - 1] || 1, bonus = 0, trophy: string | undefined;
      if (r.place === 1 && !q.cups.includes(cup.id)) { bonus = cup.firstWin; trophy = cup.trophy; addOnce('cups', cup.id); addInv(cup.trophy); }
      const key = `race-${cup.id}`, prev = q.best[key];
      const bestTime = prev === undefined || r.time < prev;
      if (bestTime) setProgress((x) => ({ best: { ...x.best, [key]: Math.round(r.time * 100) / 100 } }));
      addStars(stars + bonus);
      setResult({ ...r, stars, bonus, trophy, bestTime });
      setPhase('end');
      if (r.place === 1) { soundFx.playFanfare?.(); say('race-win', { delay: 300 }); }
      else if (r.place <= 3) say('score-good', { delay: 300 });
      else say('race-lose', { delay: 300 });
      if (trophy) toast(`You won the ${cup.name}! A trophy is waiting in your lab.`, '🏆');
    },
  };
  const evProxy = useMemo<RaceEvents>(() => ({
    onTick: (t) => ev.current.onTick(t), onTrack: (x) => ev.current.onTrack(x), onRing: () => ev.current.onRing(), onHit: () => ev.current.onHit(), onLap: (l) => ev.current.onLap(l), onFinish: (r) => ev.current.onFinish(r),
  }), []);

  const move = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.buttons === 0 && phase !== 'play') return;
    const r = area.current!.getBoundingClientRect();
    input.current.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2.4 - 1.2));
    input.current.y = Math.max(-1, Math.min(1, -(((e.clientY - r.top) / r.height) * 2.4 - 1.2)));
    input.current.pointer = true;
  };
  const boost = (on: boolean) => (e: React.PointerEvent) => { e.stopPropagation(); input.current.boost = on; };
  const playing = phase === 'play';

  // minimap
  const map = useMemo(() => {
    if (!track.length) return null;
    const xs = track.map((t) => t.x), zs = track.map((t) => t.z);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const s = 100 / Math.max(maxX - minX, maxZ - minZ);
    const tx = (x: number) => 4 + (x - minX) * s, tz = (z: number) => 4 + (z - minZ) * s;
    return { tx, tz, w: (maxX - minX) * s + 8, h: (maxZ - minZ) * s + 8, d: track.map((t, i) => `${i ? 'L' : 'M'}${tx(t.x).toFixed(1)},${tz(t.z).toFixed(1)}`).join(' ') + 'Z' };
  }, [track]);

  return (
    <div ref={area} className="absolute inset-0 touch-none" onPointerMove={move} onPointerDown={move}>
      <Suspense fallback={<div className="absolute inset-0 grid place-items-center bg-night text-white font-display text-2xl">🏁 Building the race track…</div>}>
        <RaceScene racers={racers} laps={cup.laps} phase={phase} input={input} ev={evProxy} startAt={startAt} raceKey={raceKey} />
      </Suspense>

      {/* HUD */}
      {tick && phase !== 'intro' && (
        <div className="absolute left-3 sm:left-6 top-20 sm:top-24 pointer-events-none">
          <div className="bg-white/95 text-grape rounded-2xl px-4 py-2 shadow-[0_5px_0_#b9a3ff]">
            <div className="text-[11px] font-semibold text-grape/60">{cup.emoji} {cup.name}</div>
            <div className="font-display text-4xl leading-none tabular-nums">{ord(tick.place)}<span className="text-base text-grape/60"> / {racers.length}</span></div>
            <div className="text-sm font-display text-candy">Lap {Math.min(tick.lap, cup.laps)} / {cup.laps}</div>
          </div>
        </div>
      )}
      <div className="absolute right-3 sm:right-6 top-20 sm:top-24 flex flex-col items-end gap-2">
        <button className="btn btn-white btn-sm" onClick={() => { soundFx.playWhoosh?.(); onExit(); }}>🌌 Galaxy</button>
      </div>
      {map && tick && phase !== 'intro' && (
        <svg className="absolute left-3 sm:left-6 bottom-4 w-28 sm:w-36 h-auto pointer-events-none drop-shadow rounded-2xl bg-black/25" style={{ aspectRatio: `${map.w} / ${map.h}` }} viewBox={`0 0 ${map.w} ${map.h}`} aria-hidden>
          <path d={map.d} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={3} />
          {tick.dots.map((d, i) => <circle key={i} cx={map.tx(d.x)} cy={map.tz(d.z)} r={d.you ? 5 : 3.5} fill={d.you ? '#ffd23f' : d.color} stroke={d.you ? '#2b1a4a' : 'none'} strokeWidth={1.5} />)}
        </svg>
      )}
      {tick && playing && (
        <div className="absolute right-3 sm:right-6 bottom-4 flex items-end gap-3">
          <div className="pointer-events-none text-right text-white">
            <div className="font-display text-4xl sm:text-5xl leading-none tabular-nums drop-shadow">{tick.speed}<span className="text-sm"> km/h</span></div>
            <div className="mt-1 w-32 sm:w-40 h-3 rounded-full bg-black/40 overflow-hidden"><div className={`h-full rounded-full ${tick.boosting ? 'bg-gradient-to-r from-candy to-sun animate-pulse' : 'bg-gradient-to-r from-sky to-mint'}`} style={{ width: `${Math.round(tick.tank * 100)}%` }} /></div>
            <div className="text-[11px] font-semibold text-white/70 mt-0.5">TURBO {touch ? '' : '· hold Space'}</div>
          </div>
          <button onPointerDown={boost(true)} onPointerUp={boost(false)} onPointerLeave={boost(false)} onPointerCancel={boost(false)} className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full font-display text-lg text-grape shadow-[0_6px_0_#c98a00] select-none ${tick.tank > 0.05 ? 'bg-sun active:translate-y-1' : 'bg-white/40'}`}>💨<br />BOOST</button>
        </div>
      )}
      {lapFlash && <div className="absolute inset-x-0 top-1/3 text-center pointer-events-none"><span className="font-display text-5xl sm:text-7xl text-white h-pop h-pop-sun count-pop inline-block">{lapFlash}</span></div>}

      {phase === 'intro' && (
        <Card>
          <div className="text-6xl bob">{cup.emoji}</div>
          <div className="font-display text-3xl sm:text-4xl mt-2">{cup.name}</div>
          <p className="mt-2">{cup.laps} laps around the galaxy. Fly through <b className="text-[#c98a00]">gold boost rings</b> to fill your turbo, and dodge the space rocks!</p>
          <p className="mt-1 text-sm text-grape/60">{touch ? 'Slide your finger to steer · hold BOOST for turbo' : 'Steer with the mouse or arrow keys · hold Space for turbo'}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button className="btn btn-sun btn-lg" onClick={start}>▶ Start</button>
            <button className="btn btn-white" onClick={onBack}>Pick another cup</button>
          </div>
        </Card>
      )}
      {phase === 'count' && <div className="absolute inset-0 grid place-items-center pointer-events-none"><div key={count} className="font-display text-[clamp(90px,22vw,200px)] text-white h-pop h-pop-sun count-pop">{count || 'GO!'}</div></div>}
      {phase === 'end' && result && (
        <Card>
          <div className="text-6xl bob">{result.place === 1 ? '🏆' : result.place <= 3 ? '🥈' : '💪'}</div>
          <div className="font-display text-3xl sm:text-4xl mt-1">{result.place === 1 ? 'You won!' : `${ord(result.place)} place!`}</div>
          <div className="text-sm text-grape/60">{fmt(result.time)}{result.bestTime ? ' · new best time!' : ''}</div>
          <ol className="mt-3 text-left text-sm rounded-2xl bg-[#f6f2ff] p-3 space-y-0.5">
            {result.order.map((n, i) => <li key={n} className={`flex gap-2 ${i === result.place - 1 ? 'font-bold text-candy' : ''}`}><span className="w-8 tabular-nums">{ord(i + 1)}</span><span>{n}{i === result.place - 1 && n !== 'You' ? ' (you)' : ''}</span></li>)}
          </ol>
          <div className="mt-3 rounded-2xl bg-[#fff6d6] p-2.5 font-semibold">+{result.stars + result.bonus} Science Stars ⭐{result.bonus ? ` (with a ${result.bonus} first-win bonus!)` : ''}</div>
          {result.trophy && <div className="mt-2 rounded-2xl bg-[#e9fff6] p-2.5 font-semibold">🏆 {itemById(result.trophy)?.name} added to your lab!</div>}
          {result.place > 1 && <div className="mt-3 rounded-2xl bg-[#f1ebff] p-3 text-[14px] text-left flex gap-3 items-start"><VioletFace size={36} /><span>Want to go faster? Buy a bigger engine or boosters in the <b>Garage</b>. Every experiment you do earns stars for upgrades!</span></div>}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button className="btn btn-sun" onClick={() => { setRaceKey((k) => k + 1); setPhase('intro'); }}>🔁 Race again</button>
            <button className="btn btn-sky" onClick={onGarage}>🔧 Garage</button>
            <button className="btn btn-white" onClick={onBack}>🏁 Cups</button>
          </div>
        </Card>
      )}
    </div>
  );
};

const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="absolute inset-0 z-20 bg-night/45 backdrop-blur-[1px] grid place-items-center p-4 overflow-y-auto" onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()}>
    <div className="card-solid text-grape w-full max-w-md p-6 sm:p-7 text-center pop-in">{children}</div>
  </div>
);
