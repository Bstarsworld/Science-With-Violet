// Violet's Milky Way: fly your rocket between the real planets, land, and explore.
// This file is the flying part (HUD, minimap, solar system map, teleport) and the shared windows
// (backpack, pets, daily gift). Landing hands off to the planet towns in TownView.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useProgress, wallet, rankOf } from '../store/progress';
import { useSpace, getSpace, setSpace, stash, bump, useFuel, useFuelRaw, travelTo, learnFact, bagCount, bagSize, dailyReady, dailyNext, claimDaily, pickPet, wearOutfit } from '../store/space';
import { BODIES, SATS, ZONES, bodyById, mapPos, N_JUNK, type Body } from '../data/universe';
import { HALLEY, halleyAt, halleyNow, halleyPath } from '../data/halley';
import { ReadButton } from './ReadAloud';
import { stopReading } from '../utils/readAloud';
import { JUNK, pickJunk, ROCK, PETS, OUTFITS, BLASTER, petById } from '../data/shop';
import { rocketById } from '../data/galaxy';
import { modsFor } from '../data/rocketParts';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast, notify } from '../ui';
import { Joystick, HoldButton } from './Joystick';
import { MissionOverlay, openMissionLog, missionEvent, missionTarget, startMission, RankChip } from './SpaceMissions';
import { missionById } from '../data/spaceMissions';
import { skyById } from '../data/sky';
import { TownView, FriendsButton } from './TownView';
import { StationPanel } from './CityShops';
import { STATIONS } from '../data/business';
import { useTeleport, getTeleport, takeTeleport, friendsByPlanet, teleportTo, whereIs } from '../net/social';
import { useMmo, enterPlanet, getFamily } from '../net/mmo';
import type { Nav, SpaceEvents, SpaceInput, Film } from '../three/Space';

const SpaceScene = lazy(() => import('../three/Space'));
export const coarse = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

export type UniverseProps = { onChallenge: (c: 'meteor' | 'rain' | 'race') => void; onMission: (m: 'comet' | 'cloud' | 'rust') => void; onHangar: () => void; onJournal: () => void };

/** film mode for trailers and commercials: /galaxy/?film=1&cam=side&wing=5&at=earth&to=mars&hud=0 (or &land=mars&bots=6&tcam=orbit) */
export type FilmCfg = { cam: Film['cam']; wing: number; hud: boolean; at?: string; to?: string; land?: string; bots: number; tcam: string; fire: boolean; ride: boolean; mission?: string };
export const FILM: FilmCfg | null = (() => {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search); if (!q.has('film')) return null;
  return { cam: (q.get('cam') || 'chase') as Film['cam'], wing: Number(q.get('wing') || 0), hud: q.get('hud') === '1', at: q.get('at') || undefined, to: q.get('to') || undefined, land: q.get('land') || undefined, bots: Number(q.get('bots') || 0), tcam: q.get('tcam') || 'orbit', fire: q.get('fire') === '1', ride: q.get('ride') === '1', mission: q.get('mission') || undefined };
})();

export const Universe: React.FC<UniverseProps> = (props) => {
  const sp = useSpace();
  const [landed, setLanded] = useState<string | null>(FILM?.land || getTeleport()?.planet || (import.meta.env.DEV ? new URLSearchParams(location.search).get('devland') : null) || null); // dev only: ?devland=mars
  // teleporting (from a Teleport Center, the map, or a friend's "go to" button): land right in that town
  const tele = useTeleport();
  useEffect(() => {
    if (!tele || FILM) return;
    travelTo(tele.planet);
    if (landed === tele.planet) { const to = takeTeleport(tele.planet); if (to !== undefined && getFamily()) enterPlanet(tele.planet, to); return; }
    setLanded(tele.planet); soundFx.playChime?.(1.2);
  }, [tele?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const [gift, setGift] = useState(false);
  const [scan, setScan] = useState(0);
  useEffect(() => { if (!FILM && dailyReady(getSpace())) setTimeout(() => setGift(true), 1200); }, []);
  useEffect(() => { if (!FILM) return; document.body.classList.add(FILM.hud ? 'film-hud' : 'film-clean'); window.scrollTo(0, 0); if (FILM.mission) startMission(FILM.mission); }, []);
  return (
    <div className="absolute inset-0" data-film={FILM ? (FILM.hud ? 'hud' : 'clean') : undefined}>
      {landed
        ? <TownView key={landed} body={bodyById(landed)!} onTakeOff={() => { setLanded(null); soundFx.playWhoosh?.(); say('blastoff'); }} {...props} />
        : <SpaceView start={FILM?.at || sp.at} setScan={setScan} onLand={(id) => { travelTo(id); missionEvent({ k: 'land', id }); setLanded(id); soundFx.playChime?.(1); say('landing', { polite: true }); }} {...props} />}
      <div className="hud"><MissionOverlay scan={scan} /></div>
      {gift && <DailyGift onClose={() => setGift(false)} />}
    </div>
  );
};

// ================================================================ flying
const SpaceView: React.FC<UniverseProps & { start: string; onLand: (id: string) => void; setScan: (n: number) => void }> = ({ start, onLand, setScan, onChallenge, onHangar, onJournal }) => {
  const p = useProgress();
  const sp = useSpace();
  const [dest, setDest] = useState<string | null>(FILM?.to || null);
  const [auto, setAuto] = useState(!!FILM?.to);
  const [near, setNear] = useState<string | null>(start);
  const [sat, setSat] = useState<string | null>(null);
  const [zone, setZone] = useState<string | null>(null);
  const [gas, setGas] = useState<string | null>(null), [docked, setDocked] = useState<string | null>(null);
  const gasOff = useRef(0);
  useEffect(() => () => clearTimeout(gasOff.current), []);
  const [map, setMap] = useState(false);
  const [panel, setPanel] = useState<null | 'bag' | 'pets'>(null);
  const [warp, setWarp] = useState<{ to: string; n: number } | null>(null);
  const [touch] = useState(coarse);
  const input = useRef<SpaceInput>({ x: 0, y: 0, keys: {}, fire: false, boost: false });
  const nav = useRef<Nav>({ x: 0, z: 0, h: 0, speed: 0, junk: new Float32Array(0), junkOn: new Uint8Array(0), rocks: new Float32Array(0), rocksOn: new Uint8Array(0), comet: [0, 0] });
  const fuelUsed = useRef(0), fullAt = useRef(0), cometAt = useRef(-1e9), shake = useRef<HTMLDivElement>(null);
  const spec = rocketById(p.rocket), mods = modsFor(p.fit, p.paint, p.raceNo);
  const blaster = BLASTER[Math.min(sp.blaster, BLASTER.length - 1)];
  const noFuel = sp.fuel <= 0;

  useEffect(() => {
    const dn = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault(); input.current.keys[k] = true; if (k === 'm') setMap((m) => !m); };
    const up = (e: KeyboardEvent) => { input.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);
  // save fuel use a couple of times a second (not every frame)
  useEffect(() => { const t = setInterval(() => { if (fuelUsed.current > 0.2) { useFuel(fuelUsed.current); fuelUsed.current = 0; } const sail = Math.min(3, getSpace().ups?.sail || 0); if (sail && getSpace().fuel < 100) useFuelRaw(-sail * 0.025); }, 500); return () => clearInterval(t); }, []);
  useEffect(() => { if (noFuel) toast('Out of fuel! Your rocket is crawling. Land anywhere and visit the Rocket Mechanic.', '⛽'); }, [noFuel]);
  useEffect(() => { if (sp.hull <= 0) { toast('Your rocket got too banged up! A tow ship pulled you to Earth. The mechanic fixed it for free.', '🛠️'); setSpace(() => ({ hull: 60 })); setWarp({ to: 'earth', n: Date.now() }); } }, [sp.hull]);

  // the mission waypoint: the autopilot heads there (GTA-style), and scans point you at a constellation
  const mStep = sp.gm ? missionById(sp.gm.id)?.steps[sp.gm.i] : null;
  const mTo = FILM ? null : missionTarget(mStep);
  const skyT = mStep?.k === 'scan' ? skyById(mStep.sky) : null;
  useEffect(() => { if (mTo) { setDest(mTo); setAuto(true); if (near === mTo) missionEvent({ k: 'fly', id: mTo }); } }, [mTo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (skyT) { setDest(null); setAuto(true); } }, [skyT?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const scanT = useRef(0);
  useEffect(() => {
    if (!skyT) { scanT.current = 0; setScan(0); return; }
    const iv = setInterval(() => {
      let d = (skyT.az * Math.PI) / 180 - nav.current.h; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
      scanT.current = d < 0.26 ? scanT.current + 0.1 : Math.max(0, scanT.current - 0.05);
      setScan(Math.min(1, scanT.current / 2));
      if (scanT.current >= 2) { scanT.current = 0; setScan(0); soundFx.playFanfare?.(); toast(`${skyT.emoji} ${skyT.name}! ${skyT.fact}`, '📡'); missionEvent({ k: 'scan', id: skyT.id }); }
    }, 100);
    return () => clearInterval(iv);
  }, [skyT, setScan]);

  const ev = useMemo<SpaceEvents>(() => ({
    onNear: (id) => { setNear(id); if (id) { const b = bodyById(id)!; learnFact(b.flyby); missionEvent({ k: 'fly', id }); } },
    onSat: (id) => { setSat(id); if (id) { const s = SATS.find((x) => x.id === id)!; learnFact(s.fact); soundFx.playChime?.(1.2); missionEvent({ k: 'fly', id }); } },
    onZone: (id) => { setZone(id); if (id) { const z = ZONES.find((x) => x.id === id)!; learnFact(z.fact); } },
    onJunk: (i) => {
      const j = pickJunk(i), isNew = !getSpace().junkLog.includes(j.id);
      if (!stash(j.id)) { if (performance.now() - fullAt.current > 6000) { fullAt.current = performance.now(); toast('Your backpack is full! Recycle it at any Recycling Center.', '🎒'); } return false; }
      soundFx.playCollect?.(); missionEvent({ k: 'junk' }); learnFact(j.fact);
      if (isNew) { if (j.rare) soundFx.playFanfare?.(); toast(`${isNew ? 'NEW! ' : ''}${j.emoji} ${j.name}${j.year ? ` (${j.year})` : ''}: ${j.fact}`, j.rare ? '⭐' : '♻️'); }
      else toast(`${j.emoji} ${j.name} · ${j.kind}`, '♻️');
      return true;
    },
    onRock: () => { soundFx.playPop?.(0.8); missionEvent({ k: 'blast' }); if (!stash('rock')) return; if (learnFact(ROCK.fact)) toast(`${ROCK.emoji} Space rock! ${ROCK.fact}`, '💥'); },
    onHit: (what) => {
      soundFx.playBoom?.(); bump(what === 'sun' ? 6 : 8);
      const el = shake.current; if (el) { el.classList.remove('cam-shake'); void el.offsetWidth; el.classList.add('cam-shake'); }
      if (what === 'sun') toast('Too hot! The Sun is about 5,500 °C on the outside. Turn around!', '☀️');
    },
    onComet: () => {
      soundFx.playChime?.(1.5); missionEvent({ k: 'fly', id: 'halley' });
      if (performance.now() - cometAt.current < 20000) return; cometAt.current = performance.now();
      const f = HALLEY.facts.find((x) => learnFact(x)) || HALLEY.facts[Math.floor(Math.random() * HALLEY.facts.length)];
      toast(f, HALLEY.emoji);
    },
    onFuel: (u) => { fuelUsed.current += u; },
    onStation: (id) => { // (the button stays a few seconds after you zoom past, so you can still pull in)
      clearTimeout(gasOff.current);
      if (id) { setGas(id); soundFx.playChime?.(1.3); } else gasOff.current = window.setTimeout(() => setGas(null), 6000);
    },
  }), []);

  const nb = near ? bodyById(near) : null;
  // the card for what you're flying past stays small so kids can see where they're going; ℹ️ opens the facts,
  // and each place's fact also goes into the 🔔 messages to read later
  const [more, setMore] = useState(false);
  useEffect(() => { setMore(false); if (nb) notify(`${nb.name}: ${nb.facts[0]}`, nb.emoji); }, [nb?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const db = dest ? bodyById(dest) : null;
  const ds = dest ? SATS.find((s) => s.id === dest) : null;
  const visited = (id: string) => sp.visited.includes(id);
  const go = (id: string, how: 'fly' | 'warp') => {
    setMap(false); setDest(id);
    if (how === 'warp') { setWarp({ to: id, n: Date.now() }); soundFx.playWhoosh?.(); toast(`Teleported to ${bodyById(id)?.name}!`, '✨'); }
    else { setAuto(true); soundFx.playWhoosh?.(); say('blastoff'); }
  };
  useEffect(() => { if (dest && near === dest) { setAuto(false); soundFx.playChime?.(1); } }, [near, dest]);
  const zoneInfo = zone ? ZONES.find((z) => z.id === zone) : null;
  const satInfo = sat ? SATS.find((s) => s.id === sat) : null;

  return (
    <div ref={shake} className="absolute inset-0 select-none">
      <Suspense fallback={<div className="absolute inset-0 grid place-items-center bg-night text-white font-display text-2xl">🚀 Opening the Milky Way…</div>}>
        <SpaceScene start={start} dest={dest} auto={auto} input={input} ev={ev} nav={nav} spec={spec} mods={mods} pet={sp.pet} petWear={sp.pet ? sp.wear[sp.pet] : null} blaster={blaster} noFuel={noFuel} warp={warp} paused={map || !!panel} aim={skyT ? skyT.az : null} skyHi={skyT?.id || null} skyKnown={sp.sky} film={FILM ? { cam: FILM.cam, wing: FILM.wing, fire: FILM.fire } : null} />
      </Suspense>

      {/* top left: coins, rocket health, fuel, backpack */}
      <div className="hud absolute left-3 sm:left-5 top-20 sm:top-24 z-20 flex flex-col gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5 flex-wrap"><RankChip onClick={openMissionLog} /><div className="pointer-events-auto inline-flex items-center gap-1.5 bg-black/45 backdrop-blur rounded-full px-3 py-1.5 text-sm text-white font-semibold">🪙 {wallet(p)}</div></div>
        <Bars fuel={sp.fuel} hull={sp.hull} />
        <button className="pointer-events-auto self-start bg-black/45 backdrop-blur rounded-full px-3 py-1 text-sm text-white font-semibold" onClick={() => setPanel('bag')}>🎒 {bagCount(sp)}/{bagSize(sp)}</button>
      </div>

      {/* top right: hangar, race, pets, missions */}
      <div className="hud absolute right-3 sm:right-5 top-20 sm:top-24 z-20 flex flex-col lg:flex-row gap-2 items-end">
        <button className="btn btn-sun btn-sm relative" onClick={openMissionLog}>📡 Missions{!sp.gm && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-candy animate-pulse" />}</button>
        <button className="btn btn-white btn-sm" onClick={() => setMap(true)}>🗺️ Where to?</button>
        <FriendsButton />
        <button className="btn btn-white btn-sm" onClick={() => setPanel('pets')}>🐾 Pets</button>
        <button className="btn btn-white btn-sm" onClick={onHangar}>🚀 Hangar</button>
        <button className="btn btn-white btn-sm" onClick={() => onChallenge('race')}>🏁 Race</button>
        <button className="btn btn-white btn-sm hidden sm:inline-flex" onClick={onJournal}>📔 Journal</button>
      </div>

      {/* where you're headed */}
      {dest && (db || ds) && (
        <div className="hud absolute left-3 sm:left-5 lg:left-1/2 lg:-translate-x-1/2 top-[236px] lg:top-[176px] z-20 w-[clamp(220px,calc(100vw-170px),420px)] lg:w-[min(92vw,420px)]">
          <div className="bg-black/45 backdrop-blur rounded-2xl px-4 py-2 text-white text-center">
            <div className="text-xs text-white/70">Heading to</div>
            <div className="font-display text-xl leading-tight">{db ? `${db.emoji} ${db.name}` : `${ds!.emoji} ${ds!.name}`}</div>
            {db?.stats?.fromSun && <div className="text-xs text-white/70">Really {db.stats.fromSun} from the Sun</div>}
            <div className="mt-1 flex justify-center gap-2">
              <button className={`btn btn-sm ${auto ? 'btn-sun' : 'btn-white'}`} onClick={() => setAuto(!auto)}>{auto ? '🤖 Autopilot on' : '🕹️ I’m flying'}</button>
              <button className="btn btn-white btn-sm" onClick={() => { setDest(null); setAuto(false); }}>✕</button>
            </div>
          </div>
        </div>
      )}

      {/* what you're flying past */}
      {(nb || satInfo || zoneInfo) && !map && !panel && (
        <div className={`hud absolute left-3 sm:left-5 lg:left-1/2 lg:-translate-x-1/2 ${dest && (db || ds) ? 'top-[350px] lg:top-[290px]' : 'top-[236px] lg:top-[176px]'} z-20 w-[clamp(220px,calc(100vw-170px),${more ? 520 : 380}px)] lg:w-[min(92vw,${more ? 520 : 400}px)]`}>
          <div className={`card-solid text-grape pop-in ${more ? 'p-3 sm:p-4' : 'px-3 py-2 opacity-95'}`} key={nb?.id || satInfo?.id || zoneInfo?.id}>
            {nb ? (
              <div className={`flex gap-2.5 ${more ? 'items-start' : 'items-center'}`}>
                <div className={more ? 'text-4xl' : 'text-2xl'}>{nb.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className={`font-display leading-tight ${more ? 'text-xl' : 'text-base'}`}>{nb.name}
                    <button className="ml-2 align-middle text-[11px] font-sans bg-[#f1ebff] rounded-full px-2 py-0.5" onClick={() => setMore((m) => !m)} aria-expanded={more}>{more ? '✕ Less' : 'ℹ️ Facts'}</button></div>
                  {more && <p className="text-[14px] mt-0.5">{nb.facts[(sp.visited.length + nb.id.length) % nb.facts.length]}</p>}
                  {more && nb.stats && <div className="mt-1.5 flex flex-wrap gap-1 text-[11px]">{Object.entries(nb.stats).slice(0, 4).map(([k, v]) => <span key={k} className="bg-[#f1ebff] rounded-full px-2 py-0.5"><b>{STAT[k]}</b> {v}</span>)}</div>}
                </div>
                {nb.land
                  ? <button className="btn btn-sun shrink-0 animate-pulse" onClick={() => onLand(nb.id)}>🛬 Land</button>
                  : nb.id === 'ceres' ? null : <span className="text-xs bg-[#f1ebff] rounded-full px-2 py-1 shrink-0">{nb.kind === 'star' ? 'Too hot to land!' : 'Fly past only'}</span>}
              </div>
            ) : satInfo ? (
              <div className="flex gap-2.5 items-center"><div className="text-2xl">{satInfo.emoji}</div><div><div className="font-display text-base leading-tight">{satInfo.name}</div><p className="text-[13px] line-clamp-2">{satInfo.fact}</p></div></div>
            ) : (
              <div className="flex gap-3 items-center"><div className="text-4xl">{zoneInfo!.id === 'junk' ? '♻️' : zoneInfo!.id === 'belt' ? '☄️' : '🧊'}</div><div><div className="font-display text-base leading-tight">{zoneInfo!.name}</div><p className="text-[13px] line-clamp-2">{zoneInfo!.fact}</p>
                {zoneInfo!.id === 'belt' && <button className="btn btn-sun btn-sm mt-2" onClick={() => onChallenge('meteor')}>☄️ Play Meteor Dodge</button>}</div></div>
            )}
          </div>
        </div>
      )}

      {gas && !docked && !map && !panel && (
        <div className="hud absolute left-1/2 -translate-x-1/2 bottom-40 sm:bottom-28 z-20">
          <button className="btn btn-sun btn-lg animate-pulse whitespace-nowrap" onClick={() => { setDocked(gas); setAuto(false); soundFx.playWhoosh?.(); }}>⛽ Pull in at {STATIONS.find((g) => g.id === gas)?.name}</button>
        </div>
      )}
      {docked && <StationPanel id={docked} onClose={() => setDocked(null)} />}
      <div className="hud"><Minimap nav={nav} dest={dest} aim={skyT ? skyT.az : null} /></div>

      {/* controls */}
      {touch && <Joystick input={input} className="hud left-4 bottom-5" />}
      <div className="hud absolute right-3 sm:right-6 bottom-5 z-20 flex gap-2 items-end">
        <HoldButton label="Boost" emoji="⚡" color="bg-sky" onHold={(on) => { input.current.boost = on; }} />
        <HoldButton label={blaster.name.split(' ')[0]} emoji="💥" onHold={(on) => { input.current.fire = on; }} />
      </div>
      {!touch && <div className="hud absolute left-4 bottom-4 z-10 text-xs text-white/70 pointer-events-none leading-relaxed">⬆️⬇️⬅️➡️ / WASD fly · Shift boost<br />Space blast · M map</div>}

      {map && <SystemMap at={nav.current} dest={dest} visited={visited} onPick={go} onClose={() => setMap(false)} />}
      {panel === 'bag' && <BackpackPanel onClose={() => setPanel(null)} />}
      {panel === 'pets' && <PetsPanel onClose={() => setPanel(null)} />}
    </div>
  );
};
const STAT: Record<string, string> = { fromSun: '☀️', day: '🕐 Day:', year: '🗓️ Year:', gravity: '🪶 Gravity:', temp: '🌡️', moons: '🌙 Moons:', size: '📏' };

const Bars: React.FC<{ fuel: number; hull: number }> = ({ fuel, hull }) => (
  <div className="bg-black/45 backdrop-blur rounded-2xl px-3 py-1.5 text-white text-[11px] font-semibold w-44">
    <div className="flex items-center gap-1.5">⛽<div className="flex-1 h-2 rounded-full bg-white/20 overflow-hidden"><div className={`h-full ${fuel < 25 ? 'bg-[#ff5f5f]' : 'bg-sun'}`} style={{ width: `${fuel}%` }} /></div></div>
    <div className="flex items-center gap-1.5 mt-1">🛡️<div className="flex-1 h-2 rounded-full bg-white/20 overflow-hidden"><div className={`h-full ${hull < 30 ? 'bg-[#ff5f5f]' : 'bg-mint'}`} style={{ width: `${hull}%`, background: hull >= 30 ? '#3ee0b5' : undefined }} /></div></div>
  </div>
);

// ---------------------------------------------------------------- the round minimap (it turns with your rocket, like in big games)
const RANGE = 110;
const Minimap: React.FC<{ nav: React.MutableRefObject<Nav>; dest: string | null; aim: number | null }> = ({ nav, dest, aim }) => {
  const aimRef = useRef(aim); aimRef.current = aim;
  const cv = useRef<HTMLCanvasElement>(null);
  const pts = useMemo(() => BODIES.map((b) => ({ b, p: mapPos(b) })), []);
  const sats = useMemo(() => SATS.map((s) => ({ s, p: mapPos({ orbit: s.orbit, angle: s.angle, parent: s.parent }) })), []);
  const destRef = useRef(dest); destRef.current = dest;
  useEffect(() => {
    let raf = 0, last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 80) return; last = t;
      const c = cv.current; if (!c) return; const ctx = c.getContext('2d')!; const S = c.width, cx = S / 2, k = (S / 2 - 8) / RANGE;
      const n = nav.current, fx = Math.sin(n.h), fz = Math.cos(n.h);
      const toScreen = (wx: number, wz: number) => { const dx = wx - n.x, dz = wz - n.z; return [cx + (dx * -fz + dz * fx) * k, cx - (dx * fx + dz * fz) * k] as const; };
      ctx.clearRect(0, 0, S, S);
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cx, S / 2 - 2, 0, Math.PI * 2); ctx.clip();
      const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, S / 2); g.addColorStop(0, 'rgba(42,17,102,0.85)'); g.addColorStop(1, 'rgba(10,4,30,0.92)'); ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; [0.33, 0.66].forEach((r) => { ctx.beginPath(); ctx.arc(cx, cx, (S / 2) * r, 0, Math.PI * 2); ctx.stroke(); });
      // planet paths
      ctx.strokeStyle = 'rgba(138,124,255,0.35)';
      for (const { b } of pts) if (!b.parent && b.orbit > 0) { const [sx, sy] = toScreen(0, 0); ctx.beginPath(); ctx.arc(sx, sy, b.orbit * k, 0, Math.PI * 2); ctx.stroke(); }
      // junk and asteroids nearby
      ctx.fillStyle = '#c9c4d9';
      for (let i = 0; i < N_JUNK && n.junk.length; i++) { if (!n.junkOn[i]) continue; const [sx, sy] = toScreen(n.junk[i * 2], n.junk[i * 2 + 1]); if (Math.hypot(sx - cx, sy - cx) < S / 2) ctx.fillRect(sx - 1, sy - 1, 2, 2); }
      ctx.fillStyle = '#a08a70';
      for (let i = 0; i < n.rocks.length / 2; i++) { if (!n.rocksOn[i]) continue; const [sx, sy] = toScreen(n.rocks[i * 2], n.rocks[i * 2 + 1]); if (Math.hypot(sx - cx, sy - cx) < S / 2) ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3); }
      for (const { s, p } of sats) { const [sx, sy] = toScreen(p[0], p[1]); ctx.fillStyle = '#ffe680'; ctx.fillRect(sx - 2, sy - 2, 4, 4); void s; }
      // space gas stations
      ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const g of STATIONS) { const [sx, sy] = toScreen(g.x, g.z); if (Math.hypot(sx - cx, sy - cx) < S / 2 - 6) ctx.fillText('⛽', sx, sy); }
      { // Halley's Comet
        const [hx, hz] = n.comet, [sx, sy] = toScreen(hx, hz);
        if (Math.hypot(sx - cx, sy - cx) < S / 2 - 6) {
          const [tx, ty] = toScreen(hx * 1.06, hz * 1.06); // tail away from the Sun
          ctx.strokeStyle = 'rgba(127,232,255,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (tx - sx) * 4, sy + (ty - sy) * 4); ctx.stroke();
          ctx.fillStyle = '#bff4ff'; ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.font = 'bold 10px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Halley', sx, sy - 7);
        }
      }
      // planets and moons
      ctx.font = 'bold 10px Fredoka, sans-serif'; ctx.textAlign = 'center';
      for (const { b, p } of pts) {
        const [sx, sy] = toScreen(p[0], p[1]); if (Math.hypot(sx - cx, sy - cx) > S / 2 + 20) continue;
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(sx, sy, Math.max(2.5, b.size * k), 0, Math.PI * 2); ctx.fill();
        if (b.kind === 'planet' || b.kind === 'star' || b.id === destRef.current) { ctx.fillStyle = '#ffffff'; ctx.fillText(b.name.replace('The ', ''), sx, sy - Math.max(4, b.size * k) - 3); }
      }
      // where you're going: a marker, or an arrow on the edge when it's far
      if (aimRef.current !== null) { // point to the constellation you're scanning
        const rel = n.h - (aimRef.current * Math.PI) / 180, r = S / 2 - 12, ax = cx + Math.sin(rel) * r, ay = cx - Math.cos(rel) * r;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(ay - cx, ax - cx)); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-7, -8); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      const d = destRef.current;
      if (d) {
        const p = pts.find((x) => x.b.id === d)?.p || sats.find((x) => x.s.id === d)?.p;
        if (p) {
          const [sx, sy] = toScreen(p[0], p[1]); const dd = Math.hypot(sx - cx, sy - cx);
          ctx.fillStyle = '#ffd23f';
          if (dd < S / 2 - 10) { ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd23f'; ctx.stroke(); }
          else { const a = Math.atan2(sy - cx, sx - cx), r = S / 2 - 10; ctx.save(); ctx.translate(cx + Math.cos(a) * r, cx + Math.sin(a) * r); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.restore(); }
        }
      }
      ctx.restore();
      // you
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(cx, cx - 8); ctx.lineTo(cx - 6, cx + 6); ctx.lineTo(cx, cx + 3); ctx.lineTo(cx + 6, cx + 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cx, S / 2 - 2, 0, Math.PI * 2); ctx.stroke();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [nav, pts, sats]);
  return (
    <div className="absolute left-1/2 -translate-x-1/2 bottom-3 z-20 pointer-events-none">
      <canvas ref={cv} width={170} height={170} className="w-[150px] h-[150px] sm:w-[170px] sm:h-[170px] drop-shadow-[0_6px_16px_rgba(0,0,0,0.5)]" />
    </div>
  );
};

// ---------------------------------------------------------------- the solar system map: tap where you want to go
const SystemMap: React.FC<{ at: Nav; dest: string | null; visited: (id: string) => boolean; onPick: (id: string, how: 'fly' | 'warp') => void; onClose: () => void }> = ({ at, dest, visited, onPick, onClose }) => {
  const [sel, setSel] = useState<string | null>(dest);
  const [zoom, setZoom] = useState<'all' | 'inner'>('inner');
  const R = zoom === 'inner' ? 230 : 620, V = 520;
  const s = (V / 2 - 20) / R;
  const b = sel ? bodyById(sel) : null; const sat = sel ? SATS.find((x) => x.id === sel) : null;
  const places = BODIES.filter((x) => x.kind !== 'star');
  const mmo = useMmo(); const by = friendsByPlanet(mmo.friends);
  const friendsHere = sel ? by[sel] || [] : [];
  return (
    <div className="fixed inset-0 z-[70] bg-night/85 backdrop-blur-sm grid place-items-center p-2 sm:p-5" onClick={onClose}>
      <div className="w-full max-w-5xl max-h-[96svh] overflow-y-auto rounded-[28px] p-3 sm:p-5 pop-in text-white bg-gradient-to-b from-[#2a1166] to-[#0d0530] ring-4 ring-white/15" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <div><div className="kicker">Tap a world</div><h2 className="font-display text-2xl sm:text-3xl leading-none">🗺️ Violet’s Milky Way</h2></div>
          <div className="flex gap-2">
            <button className={`btn btn-sm ${zoom === 'inner' ? 'btn-sun' : 'btn-white'}`} onClick={() => setZoom('inner')}>Near the Sun</button>
            <button className={`btn btn-sm ${zoom === 'all' ? 'btn-sun' : 'btn-white'}`} onClick={() => setZoom('all')}>Everything</button>
            <button className="btn btn-white btn-sm" onClick={onClose}>✕</button>
          </div>
        </div>
        {Object.keys(by).length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#ff5fa2]/20 ring-1 ring-[#ff9ad0]/60 px-3 py-2">
            <span className="font-display text-base mr-1">🤝 Your friends:</span>
            {Object.entries(by).flatMap(([id, fs]) => fs.map((f) => (
              <button key={f.id} className="rounded-full bg-white/15 hover:bg-sun hover:text-grape px-3 py-1 text-sm font-semibold" onClick={() => { onClose(); teleportTo(id, f.id); }}>
                ✨ {f.nick} · {bodyById(id)?.emoji} {bodyById(id)?.name.replace('The ', '')}
              </button>)))}
          </div>
        )}
        <div className="mt-3 grid md:grid-cols-[1.4fr_1fr] gap-4">
          <svg viewBox={`${-V / 2} ${-V / 2} ${V} ${V}`} className="w-full aspect-square rounded-3xl bg-[#07031a]">
            {BODIES.filter((x) => !x.parent && x.orbit > 0).map((x) => <circle key={x.id} r={x.orbit * s} fill="none" stroke="#8a7cff" strokeOpacity={0.3} />)}
            <circle r={(ZONES[1].inner + ZONES[1].outer) / 2 * s} fill="none" stroke="#a08a70" strokeOpacity={0.35} strokeWidth={(ZONES[1].outer - ZONES[1].inner) * s} strokeDasharray="2 4" />
            <circle r={12 * s + 6} fill="#ffd23f" />
            <polygon points={halleyPath(90).map(([x, z]) => `${x * s},${z * s}`).join(' ')} fill="none" stroke="#7fe8ff" strokeOpacity={0.35} strokeDasharray="3 5" />
            {(() => { const [hx, , hz] = halleyAt(halleyNow()); const d = Math.hypot(hx, hz) || 1; return Math.hypot(hx, hz) > R + 10 ? null : (
              <g transform={`translate(${hx * s} ${hz * s})`} style={{ pointerEvents: 'none' }}>
                <line x1={0} y1={0} x2={(hx / d) * 22} y2={(hz / d) * 22} stroke="#7fe8ff" strokeWidth={4} strokeLinecap="round" strokeOpacity={0.6} />
                <circle r={4} fill="#bff4ff" />
                <text y={-8} textAnchor="middle" fontSize={11} fill="#bff4ff" fontWeight={700}>☄️ Halley</text>
              </g>); })()}
            {places.map((x) => {
              const [px, pz] = mapPos(x); if (Math.hypot(px, pz) > R + 10) return null;
              const small = x.kind === 'moon' || x.kind === 'station';
              return (
                <g key={x.id} transform={`translate(${px * s} ${pz * s})`} onClick={() => setSel(x.id)} className="cursor-pointer">
                  <circle r={small ? (zoom === 'inner' ? 4 : 2.5) : Math.max(4, Math.min(14, x.size * 1.3))} fill={x.color} stroke={sel === x.id ? '#ffd23f' : '#ffffff'} strokeWidth={sel === x.id ? 3 : visited(x.id) ? 1.5 : 0} />
                  {(!small || sel === x.id) && <text y={-(small ? 7 : Math.max(6, Math.min(16, x.size * 1.3)) + 3)} textAnchor="middle" fontSize={small ? 9 : 12} fill="#ffffff" fontWeight={700} style={{ pointerEvents: 'none' }}>{x.name.replace('The ', '')}</text>}
                  <circle r={small ? 10 : 18} fill="transparent" />
                  {by[x.id] && <g transform={`translate(${small ? 7 : 12} ${small ? 4 : 8})`} style={{ pointerEvents: 'none' }}>
                    <circle r={11} fill="#ff5fa2" stroke="#ffffff" strokeWidth={2} />
                    <text y={4.5} textAnchor="middle" fontSize={13} fill="#ffffff" fontWeight={800}>{by[x.id].length}</text>
                    <text x={14} y={5} fontSize={14}>🤝</text>
                  </g>}
                </g>
              );
            })}
            <g transform={`translate(${at.x * s} ${at.z * s}) rotate(${(-at.h * 180) / Math.PI + 180})`}><path d="M0 -9 L6 7 L0 4 L-6 7 Z" fill="#ffffff" /></g>
          </svg>
          <div className="rounded-3xl bg-white/10 p-4">
            {!b && !sat && <p className="text-white/80">Tap a planet, moon or the space station on the map. The first time, you have to fly there. After that, you can teleport!</p>}
            {b && (
              <>
                <div className="text-4xl">{b.emoji}</div>
                <div className="font-display text-2xl">{b.name}</div>
                <div className="text-sm text-white/70 capitalize">{b.kind === 'dwarf' ? 'Dwarf planet' : b.kind === 'station' ? 'Space station' : b.kind}{b.parent ? ` of ${bodyById(b.parent)?.name.replace('The ', '')}` : ''}</div>
                <ul className="mt-2 space-y-1 text-[14px] list-disc pl-5">{b.facts.slice(0, 3).map((f) => <li key={f}>{f}</li>)}</ul>
                {b.land ? <div className="mt-2 text-sm">🏙️ Town: <b>{b.land.town}</b> · {b.land.hazard.emoji} {b.land.hazard.name}</div> : <div className="mt-2 text-sm text-white/70">You can fly past, but not land here.</div>}
                {friendsHere.length > 0 && <div className="mt-3 grid gap-1.5">{friendsHere.map((f) => (
                  <button key={f.id} className="btn btn-sun btn-sm justify-start" onClick={() => { onClose(); teleportTo(f.at!, f.id); }}>✨ Teleport to {f.nick} <span className="opacity-70 text-xs">{whereIs(f).emoji}</span></button>))}</div>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn btn-sun" onClick={() => onPick(b.id, 'fly')}>🚀 Fly there</button>
                  {visited(b.id) ? <button className="btn btn-sky" onClick={() => onPick(b.id, 'warp')}>✨ Teleport</button> : <span className="text-xs text-white/70 self-center">✨ Teleport opens after your first visit</span>}
                </div>
              </>
            )}
            {sat && (
              <>
                <div className="text-4xl">{sat.emoji}</div>
                <div className="font-display text-2xl">{sat.name}</div>
                <p className="mt-2 text-[14px]">{sat.fact}</p>
                <button className="btn btn-sun mt-3" onClick={() => onPick(sat.id, 'fly')}>🚀 Fly there</button>
              </>
            )}
            <div className="mt-4 border-t border-white/15 pt-3">
              <div className="text-xs text-white/60 mb-1.5">Satellites and far-away things</div>
              <div className="flex flex-wrap gap-1.5">{SATS.map((x) => <button key={x.id} className={`text-xs rounded-full px-2.5 py-1 ${sel === x.id ? 'bg-sun text-grape' : 'bg-white/10'}`} onClick={() => setSel(x.id)}>{x.emoji} {x.name}</button>)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- shared windows
export const Modal: React.FC<{ title: string; kicker?: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, kicker, onClose, children, wide }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => () => stopReading(), []);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] bg-night/80 backdrop-blur-sm grid place-items-center p-3" onClick={onClose}>
      <div ref={box} className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[92svh] overflow-y-auto card-solid text-grape p-5 sm:p-6 pop-in`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>{kicker && <div className="kicker !text-candy">{kicker}</div>}<h2 className="font-display text-2xl sm:text-3xl leading-tight">{title}</h2></div>
          <div className="flex gap-2 shrink-0"><ReadButton box={box} /><button className="btn btn-white btn-sm" onClick={onClose} aria-label="Close">✕</button></div>
        </div>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
};

export const BackpackPanel: React.FC<{ onClose: () => void; footer?: React.ReactNode }> = ({ onClose, footer }) => {
  const sp = useSpace();
  const items = Object.entries(sp.bag).filter(([, n]) => n > 0);
  const info = (id: string) => id === 'rock' ? ROCK : JUNK.find((j) => j.id === id) || { name: id, emoji: '📦', fact: '' };
  return (
    <Modal title="🎒 Backpack" kicker={`${bagCount(sp)} of ${bagSize(sp)} spaces used`} onClose={onClose}>
      {!items.length && <p>Your backpack is empty. Fly through the space junk around Earth to scoop it up, or blast asteroids in the asteroid belt for space rocks!</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{items.map(([id, n]) => { const x = info(id); return <div key={id} className="rounded-2xl bg-[#f1ebff] p-3 text-center"><div className="text-3xl">{x.emoji}</div><div className="font-display text-sm leading-tight mt-1">{x.name}</div><div className="text-xs">× {n}</div></div>; })}</div>
      <div className="mt-3 rounded-2xl bg-[#fff6d6] p-3 text-sm">♻️ Take it to a <b>Recycling Center</b> on any planet to turn it into Science Coins. You’ve recycled <b>{sp.recycled}</b> pieces so far!</div>
      {sp.gear.length > 0 && <div className="mt-3 text-sm"><b>Your survival gear:</b> {sp.gear.map((g) => BODIES.find((b) => b.land?.gear?.id === g)?.land?.gear).filter(Boolean).map((g) => `${g!.emoji} ${g!.name}`).join(' · ')}</div>}
      {footer}
    </Modal>
  );
};

export const PetsPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const sp = useSpace();
  const [view, setView] = useState(sp.pet || 'robo');
  const pet = petById(view)!;
  return (
    <Modal title="🐾 Space Pets" kicker="They follow you all over the galaxy" onClose={onClose} wide>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {PETS.map((x) => { const own = sp.pets.includes(x.id); return (
          <button key={x.id} onClick={() => setView(x.id)} className={`rounded-2xl p-2 text-center ${view === x.id ? 'bg-sun' : 'bg-[#f1ebff]'} ${own ? '' : 'opacity-60'}`}>
            <div className="text-3xl">{x.emoji}</div><div className="font-display text-xs leading-tight mt-1">{x.name}</div>
            <div className="text-[10px]">{sp.pet === x.id ? '⭐ With you' : own ? 'Yours' : x.where ? `Sold on ${bodyById(x.where)?.name.replace('The ', '')}` : `🪙 ${x.price}`}</div>
          </button>
        ); })}
      </div>
      <div className="mt-3 rounded-2xl bg-[#f1ebff] p-3">
        <div className="font-display text-lg">{pet.emoji} {pet.name}</div>
        <p className="text-sm">{pet.what}</p>
        {sp.pets.includes(pet.id) ? (
          <>
            <div className="mt-2 flex gap-2 flex-wrap">
              {sp.pet === pet.id ? <button className="btn btn-white btn-sm" onClick={() => pickPet(null)}>🏠 Leave at home</button> : <button className="btn btn-sun btn-sm" onClick={() => { pickPet(pet.id); soundFx.playChime?.(1.2); }}>⭐ Take this pet</button>}
            </div>
            <div className="mt-3 text-sm font-semibold">Outfits {sp.outfits.length ? '' : '(buy them at any Trading Post)'}</div>
            <div className="mt-1 flex gap-1.5 flex-wrap">
              <button className={`text-sm rounded-full px-3 py-1 ${!sp.wear[pet.id] ? 'bg-candy text-white' : 'bg-white'}`} onClick={() => wearOutfit(pet.id, null)}>None</button>
              {OUTFITS.filter((o) => sp.outfits.includes(o.id)).map((o) => <button key={o.id} className={`text-sm rounded-full px-3 py-1 ${sp.wear[pet.id] === o.id ? 'bg-candy text-white' : 'bg-white'}`} onClick={() => wearOutfit(pet.id, o.id)}>{o.emoji} {o.name}</button>)}
            </div>
          </>
        ) : <p className="mt-2 text-sm font-semibold">{pet.where ? `Fly to ${bodyById(pet.where)?.name} and visit the Trading Post to adopt for 🪙 ${pet.price}.` : `Adopt at any Trading Post for 🪙 ${pet.price}.`}</p>}
      </div>
    </Modal>
  );
};

const DailyGift: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const sp = useSpace();
  const next = dailyNext(sp);
  const [got, setGot] = useState(0);
  return (
    <Modal title={got ? `+${got} Science Coins!` : 'Your daily science gift!'} kicker={`Gift ${next.day} of 7`} onClose={onClose}>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {[10, 10, 15, 15, 20, 25, 50].map((c, i) => <div key={i} className={`rounded-xl py-2 text-xs font-display ${i < next.day - 1 || (got && i === next.day - 1) ? 'bg-mint text-white' : i === next.day - 1 ? 'bg-sun' : 'bg-[#f1ebff]'}`} style={i < next.day - 1 || (got && i === next.day - 1) ? { background: '#3ee0b5' } : undefined}>{i === 6 ? '🎁' : '🪙'}<br />{c}</div>)}
      </div>
      <p className="mt-3 text-sm">Come back each day for a new gift. Day 7 is the big one! Missing a day is okay: you just pick up where you left off.</p>
      {got ? <button className="btn btn-sun mt-4 w-full" onClick={onClose}>🚀 Let’s explore!</button>
        : <button className="btn btn-sun btn-lg mt-4 w-full" onClick={() => { const c = claimDaily(); setGot(c); soundFx.playFanfare?.(); }}>🎁 Open it</button>}
    </Modal>
  );
};
