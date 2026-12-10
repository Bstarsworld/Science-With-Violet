// Team missions on other planets: pick a robot crew or team up online, do a real science job together,
// then everybody meets back at the rocket to blast off. Rewards are Science Coins only (no real prizes).
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useProgress, setProgress, addStars, getProgress, DEFAULT_LOOK } from '../store/progress';
import { rocketById } from '../data/galaxy';
import { modsFor } from '../data/rocketParts';
import { NPCS } from '../data/missions';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast } from '../ui';
import {
  useMmo, goMission, missionGet, missionHome, leaveMission, setMissionWith, EXPEDITIONS, missionSpots, type MissionId,
} from '../net/mmo';
import { OnlineChip, TalkBar, autoConnect, openOnline, wantsOnline } from './Online';
import type { ExpEvents, ExpInput, ExpTick, CrewBot } from '../three/Expedition';

const ExpeditionScene = lazy(() => import('../three/Expedition'));

const BOTS: CrewBot[] = [
  { name: 'Robo Bolt', look: NPCS[0].look },
  { name: 'Robo Gizmo', look: NPCS[1 % NPCS.length].look },
];
const BOT_STARS = 8, ONLINE_STARS = 12, FIRST_TIME = 10;

type Mode = 'solo' | 'online';
export const Expedition: React.FC<{ id: MissionId | null; withId?: number | null; onExit: () => void }> = ({ id: wantId, withId, onExit }) => {
  const p = useProgress();
  const s = useMmo();
  const [mode, setMode] = useState<Mode | null>(withId ? 'online' : null);
  const [soloGot, setSoloGot] = useState<number[]>([]);
  const [soloDone, setSoloDone] = useState(false);
  const [tick, setTick] = useState<ExpTick | null>(null);
  const [reward, setReward] = useState<{ stars: number; first: boolean; secs: number } | null>(null);
  const [touch, setTouch] = useState(false);
  const input = useRef<ExpInput>({ x: 0, y: 0, keys: {} });
  const t0 = useRef(0);
  const [planet, setPlanet] = useState<MissionId | null>(wantId);
  const usedWith = useRef(false); // a friend's invite is used once; "play again" starts our own crew
  useEffect(() => { if (s.mission?.p) setPlanet(s.mission.p); }, [s.mission?.p]);

  // online: the planet comes from the crew we joined
  const id: MissionId | null = (mode === 'online' && s.mission?.p) || planet;
  const def = id ? EXPEDITIONS[id] : null;
  const total = id ? missionSpots(id).length : 0;
  const got = mode === 'online' ? (s.mission?.got ?? []) : soloGot;
  const done = mode === 'online' ? !!s.mission?.done : soloDone;
  const crewOnline = s.roster.length + 1;

  useEffect(() => { setTouch(window.matchMedia('(pointer: coarse)').matches); }, []);
  useEffect(() => {
    const dn = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); input.current.keys[k] = true; };
    const up = (e: KeyboardEvent) => { input.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);
  // leaving the mission screen takes you out of the crew
  useEffect(() => () => { leaveMission(); setMissionWith(null); }, []);

  // join (or start) the online crew once we're connected
  useEffect(() => {
    if (mode !== 'online') return;
    if (s.status === 'off') autoConnect();
    if (s.status === 'online' && !s.mission) { const w = withId && !usedWith.current ? withId : undefined; usedWith.current = true; goMission(w ? undefined : planet ?? undefined, w); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, s.status]);
  useEffect(() => { if (mode && (mode === 'solo' || s.mission)) { t0.current = performance.now(); say('ready-go'); } }, [mode, !!s.mission]);

  // a crewmate did a job
  const lastAt = useRef(0);
  useEffect(() => {
    const m = s.mission; if (!m || !def || m.at === lastAt.current) return; lastAt.current = m.at;
    if (m.by && m.by !== s.me?.id) { const who = s.roster.find((r) => r.id === m.by)?.nick || 'Your crewmate'; toast(`${who} fixed a ${def.thing}!`, def.emoji); soundFx.playCollect?.(); }
  }, [s.mission, def, s.me, s.roster]);

  // mission complete: stars for everyone
  useEffect(() => {
    if (!done || reward || !id) return;
    const key = `exp-${id}`, first = !getProgress().best[key];
    const stars = (mode === 'online' ? ONLINE_STARS : BOT_STARS) + (first ? FIRST_TIME : 0);
    setProgress((q) => ({ best: { ...q.best, [key]: (q.best[key] || 0) + 1 } }));
    addStars(stars);
    setReward({ stars, first, secs: Math.round((performance.now() - t0.current) / 1000) });
    soundFx.playFanfare?.(); say('score-best', { delay: 400 });
  }, [done, reward, id, mode]);

  const ev = useMemo<ExpEvents>(() => ({
    onGrab: (i, who) => {
      if (mode === 'online') { if (who === 'you') missionGet(i); return; }
      setSoloGot((g) => { if (g.includes(i)) return g; if (who === 'you') soundFx.playCollect?.(); else toast(`${who} found one!`, '🤖'); return [...g, i]; });
    },
    onPair: (i) => { if (mode === 'online') missionGet(i); else setSoloGot((g) => { if (g.includes(i)) return g; soundFx.playFanfare?.(); return [...g, i]; }); },
    onHome: () => { if (mode === 'online') missionHome(); else setSoloDone(true); },
    onTick: (t) => setTick((o) => (o && o.near === t.near && o.atRocket === t.atRocket && o.crewHome === t.crewHome && o.dist === t.dist ? o : t)),
  }), [mode]);

  const again = () => { setReward(null); setSoloGot([]); setSoloDone(false); if (mode === 'online') { leaveMission(); setMode(null); } else t0.current = performance.now(); };
  const exit = () => { soundFx.playWhoosh?.(); onExit(); };
  const look = p.look || DEFAULT_LOOK;
  const spec = rocketById(p.rocket);
  const mods = modsFor(p.fit, p.paint, p.raceNo);
  const bots = useMemo(() => (mode === 'solo' ? BOTS : []), [mode]);
  const allGot = got.length >= total;
  const ready = mode === 'solo' || (mode === 'online' && !!s.mission);

  return (
    <div className="absolute inset-0 touch-none bg-gradient-to-b from-[#2a1166] via-[#1d0b4f] to-night text-white">
      {ready && id && (
        <Suspense fallback={<div className="absolute inset-0 grid place-items-center font-display text-2xl">🚀 Landing…</div>}>
          <ExpeditionScene key={`${mode}-${id}`} id={id} look={look} spec={spec} mods={mods} got={got} done={done} active={!reward} online={mode === 'online'} input={input} ev={ev} bots={bots} />
        </Suspense>
      )}

      <div className="absolute right-3 sm:right-6 top-20 sm:top-24 flex gap-2 z-30">
        {mode === 'online' && <OnlineChip />}
        <button className="btn btn-white btn-sm" onClick={exit}>🚀 Back to space</button>
      </div>

      {/* pick your crew */}
      {!mode && def && (
        <div className="absolute inset-0 z-20 grid place-items-center p-4 bg-night/60 backdrop-blur-sm">
          <div className="card-solid text-grape w-full max-w-lg p-6 sm:p-7 text-center pop-in">
            <div className="kicker !text-candy">Team mission · {def.planet}</div>
            <div className="text-6xl mt-2 bob">{def.emoji}</div>
            <div className="font-display text-3xl mt-2">{def.name}</div>
            <p className="mt-2 text-lg">{def.job}</p>
            <div className="mt-3 rounded-2xl bg-[#f1ebff] p-3 text-sm text-left"><b>🔬 Real science:</b> {def.fact}</div>
            <div className="mt-5 grid sm:grid-cols-2 gap-2">
              <button className="btn btn-sun" onClick={() => { soundFx.playFanfare?.(); setMode('solo'); }}>🤖 Play with robot crew</button>
              <button className="btn btn-white" onClick={() => { soundFx.playFanfare?.(); if (wantsOnline()) setMode('online'); else openOnline('friends'); }}>🌍 Team up online</button>
            </div>
            <p className="mt-3 text-xs text-grape/60">Online crews are up to 4 scientists. You only see friends and nicknames, never real names.</p>
            {p.best[`exp-${id}`] ? <p className="mt-1 text-sm font-semibold">✅ Your crews finished this {p.best[`exp-${id}`]} time{p.best[`exp-${id}`] > 1 ? 's' : ''}</p> : null}
          </div>
        </div>
      )}

      {mode === 'online' && !s.mission && (
        <div className="absolute inset-0 z-20 grid place-items-center p-4">
          <div className="card-solid text-grape p-6 text-center max-w-sm pop-in">
            <div className="text-5xl bob">🛰️</div>
            <div className="font-display text-2xl mt-2">{s.status === 'stopped' ? 'Online time is done' : 'Finding your crew…'}</div>
            {s.msg && <p className="mt-2">{s.msg}</p>}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {planet && <button className="btn btn-sun btn-sm" onClick={() => { setMode('solo'); setMissionWith(null); }}>🤖 Play with robot crew instead</button>}
              <button className="btn btn-white btn-sm" onClick={exit}>🌌 Back to the galaxy</button>
            </div>
          </div>
        </div>
      )}

      {/* the mission HUD */}
      {ready && def && !reward && (
        <>
          <div className="absolute left-3 sm:left-6 top-20 sm:top-24 z-10 pointer-events-none">
            <div className="bg-white/95 text-grape rounded-2xl px-4 py-2 shadow-[0_5px_0_#b9a3ff] min-w-[180px]">
              <div className="text-[11px] font-semibold text-grape/60">{def.emoji} {def.name}{mode === 'online' ? ` · crew of ${crewOnline}` : ' · robot crew'}</div>
              <div className="font-display text-3xl leading-none tabular-nums">{got.length}<span className="text-base text-grape/60"> / {total} {def.things}</span></div>
              <div className="mt-1.5 h-2 rounded-full bg-[#e3d9ff] overflow-hidden"><div className="h-full bg-candy transition-all" style={{ width: `${(got.length / total) * 100}%` }} /></div>
            </div>
          </div>
          <div className="absolute left-1/2 -translate-x-1/2 bottom-6 sm:bottom-8 z-10 pointer-events-none w-[min(92vw,520px)] text-center">
            <div className="inline-block bg-night/70 backdrop-blur rounded-2xl px-4 py-2 text-[15px] font-semibold">
              {allGot
                ? (tick?.atRocket
                  ? (mode === 'solo' ? (tick.crewHome >= tick.crew ? '🚀 Blast off!' : `🚀 Waiting for the robots (${tick.crewHome}/${tick.crew})…`) : crewOnline > 1 ? '🚀 Waiting for your whole crew at the rocket…' : '🚀 Blast off!')
                  : '🎉 All done! Follow the yellow arrow back to the rocket together!')
                : def.kind === 'pair'
                  ? (tick?.near !== null && tick && tick.dist < 3 ? (mode === 'online' && crewOnline > 1 ? '👥 Stand on the pad with a crewmate!' : '👥 Wait for your robot buddy on the pad!') : `🟡 Follow the yellow arrow to a broken ${def.thing}`)
                  : `🟡 Follow the yellow arrow and walk into the glowing ${def.thing}s`}
            </div>
          </div>
          {touch && <Joystick input={input} />}
          {!touch && <div className="absolute right-4 bottom-4 z-10 text-xs text-white/70 pointer-events-none">⬆️⬇️⬅️➡️ or W A S D to walk</div>}
          {mode === 'online' && (
            <div className="absolute right-3 sm:right-6 top-36 sm:top-40 z-30">
              <button className="btn btn-white btn-sm" onClick={() => openOnline('friends')}>💌 Invite a friend</button>
            </div>
          )}
          {mode === 'online' && <TalkBar className="absolute z-30 left-3 sm:left-5 bottom-28 sm:bottom-4" />}
        </>
      )}

      {/* mission complete */}
      {reward && def && (
        <div className="absolute inset-0 z-20 grid place-items-center p-4 bg-night/60 backdrop-blur-sm">
          <div className="card-solid text-grape w-full max-w-lg p-6 sm:p-7 text-center pop-in">
            <div className="text-6xl bob">🎉</div>
            <div className="font-display text-3xl mt-2">Mission complete!</div>
            <p className="mt-2 text-lg">Your {mode === 'online' ? 'crew' : 'robot crew'} finished the <b>{def.name}</b> on {def.planet} in {reward.secs} seconds.</p>
            <div className="mt-3 rounded-2xl bg-[#fff6d6] p-3 font-semibold">⭐ +{reward.stars} Science Coins{reward.first ? ' (first-time bonus!)' : ''}</div>
            <div className="mt-3 rounded-2xl bg-[#f1ebff] p-3 text-sm text-left"><b>🔬 Remember:</b> {def.fact}</div>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button className="btn btn-sun" onClick={again}>🔁 Play again</button>
              <button className="btn btn-white" onClick={exit}>🌌 Back to the galaxy</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Joystick: React.FC<{ input: React.MutableRefObject<ExpInput> }> = ({ input }) => {
  const knob = useRef<HTMLDivElement>(null); const base = useRef<HTMLDivElement>(null); const pid = useRef<number | null>(null);
  const move = (e: React.PointerEvent) => {
    if (pid.current !== e.pointerId || !base.current) return;
    const r = base.current.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    input.current.x = Math.abs(dx) > 0.2 ? dx : 0; input.current.y = Math.abs(dy) > 0.15 ? -dy : 0;
    if (knob.current) knob.current.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`;
  };
  const end = () => { pid.current = null; input.current.x = 0; input.current.y = 0; if (knob.current) knob.current.style.transform = ''; };
  return (
    <div ref={base} className="absolute z-10 left-6 bottom-24 w-32 h-32 rounded-full bg-white/20 backdrop-blur border-4 border-white/40 touch-none"
      onPointerDown={(e) => { pid.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <div ref={knob} className="absolute left-1/2 top-1/2 -ml-8 -mt-8 w-16 h-16 rounded-full bg-white shadow-[0_5px_0_#b9a3ff] transition-transform duration-75" />
    </div>
  );
};
