// Rocket Race: pick a cup, race 5 rival pilots around a space track, win Science Coins and trophies.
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
import { useMmo, useFamily, joinRace, leaveRace, startRaceNow, raceState, raceFinish, invite, setRaceWith, getMmo, onTalk, switchTeam, setRaceMode, PHRASES, EMOTES, TEAMS, teamScore } from '../net/mmo';
import { OnlineChip, TalkBar, autoConnect, openOnline } from './Online';

const RaceScene = lazy(() => import('../three/Race'));
type Phase = 'intro' | 'count' | 'play' | 'end';
const ord = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

type Pick = CupId | 'online' | 'online-team';
export const RocketRace: React.FC<{ onExit: () => void; onGarage: () => void }> = ({ onExit, onGarage }) => {
  const [cup, setCup] = useState<Pick | null>(() => (getMmo().raceWith ? 'online' : null));
  const [team, setTeam] = useState(false); // offline: you + 2 robot teammates against 3 rivals
  const raceWith = useMmo().raceWith;
  useEffect(() => { if (raceWith) setCup('online'); }, [raceWith]);
  if (cup === 'online' || cup === 'online-team') return <OnlineRace team={cup === 'online-team'} onBack={() => setCup(null)} onExit={onExit} onGarage={onGarage} />;
  return cup ? <Race cup={cupById(cup)} team={team} onBack={() => setCup(null)} onExit={onExit} onGarage={onGarage} /> : <CupPicker onPick={setCup} team={team} setTeam={setTeam} onExit={onExit} onGarage={onGarage} />;
};

/** the team scoreboard at the end of a team race */
const TeamBoard: React.FC<{ pts: number[]; win: number; mine?: number }> = ({ pts, win, mine }) => (
  <div className="mt-3 grid grid-cols-2 gap-2">
    {TEAMS.map((tm, i) => (
      <div key={tm.name} className={`rounded-2xl p-2.5 text-white ${i === win ? 'ring-4 ring-sun' : 'opacity-80'}`} style={{ background: tm.color }}>
        <div className="font-display text-sm leading-tight">{tm.e} {tm.name}{i === mine ? ' (you)' : ''}</div>
        <div className="font-display text-3xl tabular-nums leading-none mt-1">{pts[i]}<span className="text-xs"> pts</span></div>
        {i === win && <div className="text-xs font-bold mt-0.5">🏆 Winners!</div>}
      </div>
    ))}
  </div>
);

const CupPicker: React.FC<{ onPick: (c: Pick) => void; team: boolean; setTeam: (b: boolean) => void; onExit: () => void; onGarage: () => void }> = ({ onPick, team, setTeam, onExit, onGarage }) => {
  const fam = useFamily();
  const p = useProgress();
  const spec = rocketById(p.rocket);
  const pr = powerRating(statsFor(spec, p.fit));
  useEffect(() => { say('race-intro'); }, []);
  return (
    <div className="absolute inset-0 overflow-y-auto bg-gradient-to-b from-[#2a1166] via-[#1d0b4f] to-night text-white">
      <div className="max-w-4xl mx-auto px-4 pt-24 pb-10">
        <div className="flex items-start justify-between gap-3">
          <div><div className="kicker">Race your rocket</div><h2 className="font-display text-4xl sm:text-5xl h-pop h-pop-sun leading-none mt-1">🏁 Rocket Race</h2></div>
          <button className="btn btn-white btn-sm" onClick={onExit}>🚀 Back to space</button>
        </div>
        <p className="mt-3 text-white/80 max-w-2xl">Fly through the boost rings, dodge the space rocks and beat 5 other pilots. The faster cups need a faster rocket: earn Science Coins with experiments and games, then upgrade in the Garage.</p>
        <div className="mt-4 inline-flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 px-4 py-2">
          <span className="text-sm">Your <b>{spec.name}</b></span>
          <span className="font-display text-2xl text-sun">PR {pr}</span>
          <button className="btn btn-sun btn-sm" onClick={onGarage}>🔧 Upgrade in the Garage</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Race type">
          <button role="radio" aria-checked={!team} className={`btn btn-sm ${!team ? 'btn-sun' : 'btn-white'}`} onClick={() => setTeam(false)}>🏁 Everyone for themselves</button>
          <button role="radio" aria-checked={team} className={`btn btn-sm ${team ? 'btn-sun' : 'btn-white'}`} onClick={() => { setTeam(true); soundFx.playPop?.(1.2); }}>👥 Team race</button>
          {team && <span className="self-center text-sm text-white/85">You + 2 robot teammates on <b style={{ color: TEAMS[0].color }}>{TEAMS[0].e} Team Violet</b> vs 3 rivals on <b style={{ color: TEAMS[1].color }}>{TEAMS[1].e} Team Comet</b>. Every finish scores points for the team!</span>}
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
                <div className="mt-2 text-xs font-semibold">🏆 1st place: 🪙 {c.prize[0]}{won ? '' : ` + 🪙 ${c.firstWin} first-win bonus + a trophy for your lab`}</div>
                {best !== undefined && <div className="text-xs mt-1 opacity-70">Best time: {fmt(best)}</div>}
                {open
                  ? <div className="mt-3 flex items-center gap-2"><button className="btn btn-sun btn-sm" onClick={() => { soundFx.playFanfare?.(); onPick(c.id); }}>{won ? '🔁 Race again' : '▶ Race'}</button><span className={`text-xs font-semibold ${pr >= hi * 0.92 ? 'text-[#1f9e6e]' : pr >= lo ? 'text-[#c98a00]' : 'text-candy'}`}>{ready}</span>{won && <span className="ml-auto text-xl">🏆</span>}</div>
                  : <div className="mt-3 text-sm font-semibold">🔒 Win the {cupById(c.needs!).name} first</div>}
              </div>
            );
          })}
        </div>
        <div className="mt-6 rounded-[24px] bg-gradient-to-r from-[#7c4dff] to-[#ff5fa2] p-4 sm:p-5 flex flex-wrap gap-4 items-center">
          <span className="text-5xl">🌍</span>
          <div className="flex-1 min-w-[220px]">
            <div className="font-display text-2xl leading-tight">Race other kids online!</div>
            <p className="text-sm text-white/85">Every pilot brings the rocket they built. The kid who did the most science and built the best rocket has the best chance to win. Or team up with friends in a team race!</p>
          </div>
          {fam && fam.settings.races
            ? <div className="flex flex-wrap gap-2"><button className="btn btn-sun" onClick={() => { soundFx.playFanfare?.(); onPick('online'); }}>🏁 Race online</button><button className="btn btn-white" onClick={() => { soundFx.playFanfare?.(); onPick('online-team'); }}>👥 Team race online</button></div>
            : <button className="btn btn-white" onClick={() => openOnline('friends')}>{fam ? '👨‍👩‍👧 Ask a grown-up to allow races' : '👨‍👩‍👧 Ask a grown-up to turn on'}</button>}
        </div>
      </div>
    </div>
  );
};

// offline team race: you, the 2nd and 5th rival vs the other three (the teams come out about even)
const MY_TEAM = new Set([1, 4]);
const Race: React.FC<{ cup: Cup; team: boolean; onBack: () => void; onExit: () => void; onGarage: () => void }> = ({ cup, team, onBack, onExit, onGarage }) => {
  const p = useProgress();
  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [raceKey, setRaceKey] = useState(0);
  const [tick, setTick] = useState<RaceTick | null>(null);
  const [track, setTrack] = useState<{ x: number; z: number }[]>([]);
  const [result, setResult] = useState<(RaceResult & { stars: number; bonus: number; trophy?: string; bestTime: boolean; teams?: { pts: number[]; win: number } }) | null>(null);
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
      const tm = MY_TEAM.has(i) ? 0 : 1;
      return { name: r.name, spec: rocketById(r.rocket), mods: modsFor(r.fit[cup.id], undefined, 10 + i * 17), color: team ? TEAMS[tm].color : r.color, top, accel: 7 + i * 0.8 + (cup.id === 'galaxy' ? 4 : cup.id === 'star' ? 2 : 0), steer: 6, tank: 2.2, bump: 0.55, tm: team ? tm : undefined };
    });
    return [rivals[0], rivals[1], rivals[2], { ...you, tm: team ? 0 : undefined }, rivals[3], rivals[4]];
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cup, raceKey, team]);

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
      let teams: { pts: number[]; win: number } | undefined;
      if (team) {
        teams = teamScore(r.order.map((n) => ({ tm: racers.find((x) => x.name === n)?.tm, time: 0 })));
        if (teams.win === 0) stars += 3; // team bonus
      }
      addStars(stars + bonus);
      setResult({ ...r, stars, bonus, trophy, bestTime, teams });
      setPhase('end');
      if (r.place === 1 || teams?.win === 0) { soundFx.playFanfare?.(); say('race-win', { delay: 300 }); }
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
            <div className="text-[11px] font-semibold text-grape/60">{cup.emoji} {cup.name}{team ? ` · ${TEAMS[0].e} Team race` : ''}</div>
            <div className="font-display text-4xl leading-none tabular-nums">{ord(tick.place)}<span className="text-base text-grape/60"> / {racers.length}</span></div>
            <div className="text-sm font-display text-candy">Lap {Math.min(tick.lap, cup.laps)} / {cup.laps}</div>
          </div>
        </div>
      )}
      <div className="absolute right-3 sm:right-6 top-20 sm:top-24 flex flex-col items-end gap-2">
        <button className="btn btn-white btn-sm" onClick={() => { soundFx.playWhoosh?.(); onExit(); }}>🚀 Back to space</button>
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
          {team && <p className="mt-2 text-sm">👥 <b style={{ color: TEAMS[0].color }}>Team Violet</b>: you, {racers.filter((x) => x.tm === 0 && !x.you).map((x) => x.name).join(' and ')}. Beat <b style={{ color: '#c98a00' }}>Team Comet</b> on points!</p>}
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
          <div className="font-display text-3xl sm:text-4xl mt-1">{result.teams ? (result.teams.win === 0 ? 'Team Violet wins!' : 'Team Comet wins!') : result.place === 1 ? 'You won!' : `${ord(result.place)} place!`}</div>
          <div className="text-sm text-grape/60">{result.teams ? `You came ${ord(result.place)} · ` : ''}{fmt(result.time)}{result.bestTime ? ' · new best time!' : ''}</div>
          {result.teams && <TeamBoard pts={result.teams.pts} win={result.teams.win} mine={0} />}
          <ol className="mt-3 text-left text-sm rounded-2xl bg-[#f6f2ff] p-3 space-y-0.5">
            {result.order.map((n, i) => { const tm = racers.find((x) => x.name === n)?.tm; return <li key={n} className={`flex gap-2 ${i === result.place - 1 ? 'font-bold text-candy' : ''}`}><span className="w-8 tabular-nums">{ord(i + 1)}</span>{tm !== undefined && <span className="w-3 h-3 mt-1 rounded-full shrink-0" style={{ background: TEAMS[tm].color }} />}<span>{n}{i === result.place - 1 && n !== 'You' ? ' (you)' : ''}</span>{result.teams && <span className="ml-auto tabular-nums text-grape/60">+{[10, 8, 6, 5, 4, 3][i]}</span>}</li>; })}
          </ol>
          <div className="mt-3 rounded-2xl bg-[#fff6d6] p-2.5 font-semibold">+{result.stars + result.bonus} Science Coins ⭐{result.bonus ? ` (with a ${result.bonus} first-win bonus!)` : ''}{result.teams?.win === 0 ? ' (with a 3-star team bonus!)' : ''}</div>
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

// ---------------- online: race other kids' rockets ----------------
const COLORS = ['#ffd23f', '#3ee0b5', '#46c2ff', '#ff9ad0', '#b07cff', '#ffb23f'];
const ONLINE_PRIZE = [8, 6, 5, 4, 3, 3];
const PAID_PER_DAY = 10; // stars from online races stop after this many races a day

const OnlineRace: React.FC<{ team: boolean; onBack: () => void; onExit: () => void; onGarage: () => void }> = ({ team, onBack, onExit, onGarage }) => {
  const s = useMmo();
  const [phase, setPhase] = useState<'lobby' | 'count' | 'play' | 'wait' | 'end'>('lobby');
  const [count, setCount] = useState(3);
  const [tick, setTick] = useState<RaceTick | null>(null);
  const [stars, setStars] = useState(0);
  const [round, setRound] = useState(0);
  const [touch, setTouch] = useState(false);
  const input = useRef<RaceInput>({ x: 0, y: 0, keys: {}, boost: false, pointer: false });
  const startAt = useRef(0);
  const area = useRef<HTMLDivElement>(null);
  const joinedRound = useRef(-1);
  const withId = useRef(s.raceWith);
  useEffect(() => { setTouch(window.matchMedia('(pointer: coarse)').matches); autoConnect(); return () => { leaveRace(); setRaceWith(null); }; }, []);
  // join a race room once we're connected (again after "Race again")
  useEffect(() => {
    if (s.status !== 'online' || joinedRound.current === round) return;
    joinedRound.current = round;
    const q = getProgress();
    joinRace({ r: q.rocket, fit: q.fit, paint: q.paint, no: q.raceNo }, withId.current ?? undefined, team);
    withId.current = null; setRaceWith(null);
  }, [s.status, round]);
  // keyboard
  useEffect(() => {
    const dn = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); input.current.keys[k] = true; };
    const up = (e: KeyboardEvent) => { input.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);

  const go = s.go;
  const racers = useMemo<RacerDef[]>(() => {
    if (!go) return [];
    return go.racers.map((r, i): RacerDef => {
      const rk = (r.rocket || {}) as { r?: string; fit?: Record<string, string>; paint?: Record<string, string>; no?: number };
      const mine = r.id === getMmo().me?.id;
      const q = getProgress();
      const spec = rocketById(mine ? q.rocket : rk.r || 'classic');
      const fit = (mine ? q.fit : rk.fit) as Parameters<typeof statsFor>[1];
      return { name: mine ? 'You' : r.nick, you: mine || undefined, remote: mine ? undefined : i, spec, mods: modsFor(fit, (mine ? q.paint : rk.paint) as Parameters<typeof modsFor>[1], mine ? q.raceNo : rk.no), color: r.tm !== undefined ? TEAMS[r.tm].color : COLORS[i % COLORS.length], tm: r.tm, ...flight(statsFor(spec, fit)) };
    });
  }, [go?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // the race starts at the same moment for everyone
  useEffect(() => {
    if (!go) return;
    startAt.current = go.startAt; setPhase('count'); setTick(null); input.current.boost = false; input.current.pointer = false;
    say('ready-go'); soundFx.playPop?.(1);
    const t = setInterval(() => {
      const left = Math.ceil((go.startAt - performance.now()) / 1000);
      if (left <= 0) { clearInterval(t); setPhase('play'); soundFx.playFanfare?.(); } else setCount(Math.min(3, left));
    }, 100);
    return () => clearInterval(t);
  }, [go?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // the server says who won
  const end = s.end, me = s.me?.id;
  useEffect(() => {
    if (!end) return;
    setPhase('end');
    const place = end.order.findIndex((o) => o.id === me) + 1;
    if (place > 0) {
      const q = getProgress(), key = `online-${new Date().toISOString().slice(0, 10)}`, n = q.best[key] || 0;
      const mine = end.order.find((o) => o.id === me);
      const teamWon = !!end.teams && mine?.tm !== undefined && end.teams.win === mine.tm;
      const got = n < PAID_PER_DAY && mine?.time != null ? (ONLINE_PRIZE[place - 1] || 3) + (teamWon ? 2 : 0) : 0;
      setProgress((x) => ({ best: { ...x.best, [key]: n + 1 } }));
      if (got) addStars(got);
      setStars(got);
      if (place === 1 || teamWon) { soundFx.playFanfare?.(); say('race-win', { delay: 300 }); } else say(place <= 3 ? 'score-good' : 'race-lose', { delay: 300 });
    }
  }, [end]); // eslint-disable-line react-hooks/exhaustive-deps

  const ev = useRef<RaceEvents>(null as unknown as RaceEvents);
  ev.current = {
    onTick: (t) => setTick(t), onTrack: () => {}, onRing: () => soundFx.playCollect?.(),
    onHit: () => { soundFx.playBoom?.(); const el = area.current; if (el) { el.classList.remove('cam-shake'); void el.offsetWidth; el.classList.add('cam-shake'); } },
    onLap: (lap) => { if (lap === RACE_LAPS) toast('FINAL LAP!', '🏁'); soundFx.playChime?.(1.2); },
    onFinish: (r: RaceResult) => { raceFinish(r.time); setPhase('wait'); },
    onSelf: (d) => raceState(d),
  };
  const evProxy = useMemo<RaceEvents>(() => ({
    onTick: (t) => ev.current.onTick(t), onTrack: (x) => ev.current.onTrack(x), onRing: () => ev.current.onRing(), onHit: () => ev.current.onHit(), onLap: (l) => ev.current.onLap(l), onFinish: (r) => ev.current.onFinish(r), onSelf: (d) => ev.current.onSelf!(d),
  }), []);
  const move = (e: React.PointerEvent) => {
    if (phase !== 'play') return;
    const r = area.current!.getBoundingClientRect();
    input.current.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2.4 - 1.2));
    input.current.y = Math.max(-1, Math.min(1, -(((e.clientY - r.top) / r.height) * 2.4 - 1.2)));
    input.current.pointer = true;
  };
  const boost = (on: boolean) => (e: React.PointerEvent) => { e.stopPropagation(); input.current.boost = on; };
  const again = () => { setPhase('lobby'); setStars(0); setRound((n) => n + 1); };
  const lobby = s.lobby;
  const friendsOn = s.friends.filter((f) => f.on && !lobby?.members.some((m) => m.id === f.id));
  // phrases and emotes from the other racers
  const [feed, setFeed] = useState<{ k: number; text: string }[]>([]);
  useEffect(() => onTalk((id, kind, i) => {
    const m = getMmo(); const who = id === m.me?.id ? 'You' : m.go?.racers.find((r) => r.id === id)?.nick || m.lobby?.members.find((x) => x.id === id)?.nick || 'Someone';
    const text = `${who}: ${kind === 'say' ? `${PHRASES[i]?.e} ${PHRASES[i]?.t}` : EMOTES[i]?.e}`;
    const k = Date.now() + Math.random();
    setFeed((f) => [...f.slice(-3), { k, text }]);
    setTimeout(() => setFeed((f) => f.filter((x) => x.k !== k)), 5000);
  }), []);

  return (
    <div ref={area} className="absolute inset-0 touch-none bg-gradient-to-b from-[#2a1166] via-[#1d0b4f] to-night" onPointerMove={move} onPointerDown={move}>
      {go && racers.length > 0 && (
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-white font-display text-2xl">🏁 Building the race track…</div>}>
          <RaceScene racers={racers} laps={go.laps} phase={phase === 'count' ? 'count' : phase === 'end' ? 'end' : 'play'} input={input} ev={evProxy} startAt={startAt} raceKey={go.key} />
        </Suspense>
      )}
      <div className="absolute right-3 sm:right-6 top-20 sm:top-24 flex gap-2 z-30">
        <OnlineChip />
        <button className="btn btn-white btn-sm" onClick={() => { soundFx.playWhoosh?.(); onExit(); }}>🚀 Back to space</button>
      </div>

      {tick && (phase === 'play' || phase === 'wait') && (<>
        <div className="absolute left-3 sm:left-6 top-20 sm:top-24 pointer-events-none">
          <div className="bg-white/95 text-grape rounded-2xl px-4 py-2 shadow-[0_5px_0_#b9a3ff]">
            <div className="text-[11px] font-semibold text-grape/60">🌍 Online {go?.racers.some((r) => r.tm !== undefined) ? 'team race' : 'race'}</div>
            <div className="font-display text-4xl leading-none tabular-nums">{ord(tick.place)}<span className="text-base text-grape/60"> / {racers.length}</span></div>
            <div className="text-sm font-display text-candy">Lap {Math.min(tick.lap, tick.laps)} / {tick.laps}</div>
          </div>
        </div>
        {phase === 'play' && (
          <div className="absolute right-3 sm:right-6 bottom-4 flex items-end gap-3">
            <div className="pointer-events-none text-right text-white">
              <div className="font-display text-4xl sm:text-5xl leading-none tabular-nums drop-shadow">{tick.speed}<span className="text-sm"> km/h</span></div>
              <div className="mt-1 w-32 sm:w-40 h-3 rounded-full bg-black/40 overflow-hidden"><div className={`h-full rounded-full ${tick.boosting ? 'bg-gradient-to-r from-candy to-sun animate-pulse' : 'bg-gradient-to-r from-sky to-mint'}`} style={{ width: `${Math.round(tick.tank * 100)}%` }} /></div>
              <div className="text-[11px] font-semibold text-white/70 mt-0.5">TURBO {touch ? '' : '· hold Space'}</div>
            </div>
            <button onPointerDown={boost(true)} onPointerUp={boost(false)} onPointerLeave={boost(false)} onPointerCancel={boost(false)} className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full font-display text-lg text-grape shadow-[0_6px_0_#c98a00] select-none ${tick.tank > 0.05 ? 'bg-sun active:translate-y-1' : 'bg-white/40'}`}>💨<br />BOOST</button>
          </div>
        )}
      </>)}
      {phase === 'count' && <div className="absolute inset-0 grid place-items-center pointer-events-none"><div key={count} className="font-display text-[clamp(90px,22vw,200px)] text-white h-pop h-pop-sun count-pop">{count}</div></div>}
      {phase === 'wait' && <div className="absolute inset-x-0 top-1/3 text-center pointer-events-none"><span className="inline-block rounded-2xl bg-white/95 text-grape font-display text-2xl px-5 py-3 shadow-[0_5px_0_#b9a3ff]">🏁 Finished! Waiting for the others…</span></div>}

      {phase === 'lobby' && (
        <Card>
          <div className="text-6xl bob">🌍</div>
          <div className="font-display text-3xl mt-1">{lobby?.team || (!lobby && team) ? 'Online Team Race' : 'Online Rocket Race'}</div>
          {s.status !== 'online' ? <p className="mt-2">{s.msg || 'Connecting to Planet Violet…'}</p> : !lobby ? <p className="mt-2">Finding a race…</p> : (<>
            <p className="mt-1 text-sm text-grape/70">{RACE_LAPS} laps. Everyone flies the rocket they built in the Garage!</p>
            {lobby.team ? (
              <div className="mt-3 grid grid-cols-2 gap-2 text-left">
                {TEAMS.map((tm, k) => (
                  <div key={tm.name} className="rounded-2xl p-2.5 bg-[#f6f2ff]" style={{ boxShadow: `inset 0 0 0 3px ${tm.color}` }}>
                    <div className="font-display text-sm" style={{ color: k === 1 ? '#c98a00' : tm.color }}>{tm.e} {tm.name}</div>
                    {lobby.members.filter((m) => m.tm === k).map((m) => <div key={m.id} className={`text-sm py-0.5 ${m.id === me ? 'font-bold' : ''}`}>{m.nick}{m.id === me ? ' (you)' : ''}</div>)}
                    {!lobby.members.some((m) => m.tm === k) && <div className="text-sm py-0.5 text-grape/40">waiting for a pilot…</div>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 rounded-2xl bg-[#f6f2ff] p-3 text-left">
                {lobby.members.map((m, i) => <div key={m.id} className="flex items-center gap-2 py-0.5"><span className="w-3 h-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} /><span className={m.id === me ? 'font-bold' : ''}>{m.nick}{m.id === me ? ' (you)' : ''}</span></div>)}
                {Array.from({ length: Math.max(0, 2 - lobby.n) }).map((_, i) => <div key={i} className="py-0.5 text-grape/40">waiting for a racer…</div>)}
              </div>
            )}
            {lobby.team && <p className="mt-2 text-xs text-grape/70">Finish 1st for 10 points, 2nd for 8, 3rd for 6… The team with the most points wins!</p>}
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {lobby.team && lobby.n > 2 && <button className="btn btn-white btn-sm" onClick={() => { soundFx.playPop?.(1.1); switchTeam(); }}>🔄 Switch team</button>}
              {lobby.owner === me && <button className="btn btn-white btn-sm" onClick={() => setRaceMode(!lobby.team)}>{lobby.team ? '🏁 Make it everyone for themselves' : '👥 Make it a team race'}</button>}
            </div>
            <p className="mt-2 font-semibold">{lobby.startsIn !== null ? <Countdown ms={lobby.startsIn} at={lobby.at} /> : lobby.owner ? 'Invite friends, then start the race!' : 'Waiting for one more racer…'}</p>
            {lobby.owner === me && lobby.n >= 2 && <button className="btn btn-sun mt-2" onClick={startRaceNow}>▶ Start now</button>}
            {friendsOn.length > 0 && (
              <div className="mt-3 text-left">
                <div className="text-xs font-semibold text-grape/60 mb-1">Invite a friend</div>
                <div className="flex flex-wrap gap-1.5">{friendsOn.map((f) => <button key={f.id} className="btn btn-white btn-sm" onClick={() => invite(f.id)}>💌 {f.nick}</button>)}</div>
              </div>
            )}
          </>)}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button className="btn btn-white" onClick={() => { leaveRace(); onBack(); }}>← Cups</button>
            <button className="btn btn-sky" onClick={() => { leaveRace(); onGarage(); }}>🔧 Garage</button>
          </div>
        </Card>
      )}
      {phase === 'end' && end && (
        <Card>
          {(() => { const place = end.order.findIndex((o) => o.id === me) + 1; return (<>
            <div className="text-6xl bob">{place === 1 ? '🏆' : place <= 3 ? '🥈' : '💪'}</div>
            <div className="font-display text-3xl sm:text-4xl mt-1">{end.teams ? (end.teams.win >= 0 ? `${TEAMS[end.teams.win].name} wins!` : 'It’s a tie!') : place === 1 ? 'You won!' : place ? `${ord(place)} place!` : 'Race over!'}</div>
            {end.teams && <><div className="text-sm text-grape/60">{place ? `You came ${ord(place)}` : ''}</div><TeamBoard pts={end.teams.pts} win={end.teams.win} mine={end.order.find((o) => o.id === me)?.tm} /></>}
          </>); })()}
          <ol className="mt-3 text-left text-sm rounded-2xl bg-[#f6f2ff] p-3 space-y-0.5">
            {end.order.map((o, i) => <li key={o.id} className={`flex gap-2 ${o.id === me ? 'font-bold text-candy' : ''}`}><span className="w-8 tabular-nums">{ord(i + 1)}</span>{o.tm !== undefined && <span className="w-3 h-3 mt-1 rounded-full shrink-0" style={{ background: TEAMS[o.tm].color }} />}<span className="flex-1">{o.nick}{o.id === me ? ' (you)' : ''}</span><span className="tabular-nums text-grape/60">{o.time != null ? fmt(o.time) : 'didn’t finish'}</span></li>)}
          </ol>
          <div className="mt-3 rounded-2xl bg-[#fff6d6] p-2.5 font-semibold">{stars ? `+${stars} Science Coins ⭐` : 'Great racing! (Online race stars are done for today.)'}</div>
          <div className="mt-3 rounded-2xl bg-[#f1ebff] p-3 text-[14px] text-left flex gap-3 items-start"><VioletFace size={36} /><span>Every experiment you do earns stars for <b>Garage</b> upgrades. Better parts, faster rocket!</span></div>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button className="btn btn-sun" onClick={again}>🔁 Race again</button>
            <button className="btn btn-sky" onClick={onGarage}>🔧 Garage</button>
            <button className="btn btn-white" onClick={onBack}>🏁 Cups</button>
          </div>
        </Card>
      )}
      {(phase === 'lobby' || phase === 'wait' || phase === 'end') && <TalkBar className="absolute z-30 left-3 sm:left-5 bottom-4" />}
      {feed.length > 0 && <div className="absolute z-30 left-3 sm:left-6 top-48 flex flex-col gap-1 pointer-events-none">{feed.map((f) => <div key={f.k} className="pop-in rounded-full bg-white/95 text-grape px-3 py-1 text-sm font-semibold shadow">{f.text}</div>)}</div>}
    </div>
  );
};
const RACE_LAPS = 2;
const Countdown: React.FC<{ ms: number; at: number }> = ({ ms, at }) => {
  const [, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((n) => n + 1), 500); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.ceil((ms - (Date.now() - at)) / 1000));
  return <>The race starts in {left} s!</>;
};
