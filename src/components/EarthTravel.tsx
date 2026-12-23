// Getting around the big Earth: harbors (drive your own boat, ferries, new boats, selling fish), airports, the autopilot,
// the fishing net, the landmark guides, and the Explorer's Map with the Landmark Passport.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useProgress, spend, wallet, addStars } from '../store/progress';
import { useSpace, buyVehicle, learnFact } from '../store/space';
import { useFishing, crates, worth, sellFish, haul, groundNow } from '../store/fishing';
import { usePassport, stampRoom } from '../store/passport';
import { ridesFor, isBoat, type Ride } from '../data/vehicles';
import { GROUNDS, groundById, groundDir, FULL, HOLD } from '../data/fishing';
import { LANDMARKS, landmarkById, STAMP_COINS, ALL_STAMPS_COINS, type LandmarkId } from '../data/landmarks';
import { bodyById, type Quest } from '../data/universe';
import { CITIES, PLACES, PORTS, portById, airports, continentById, landSdf, biomeAt, dirAt } from '../data/earth';
import type { Trip } from '../three/Town';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast } from '../ui';
import { Modal } from './Universe';

export const FERRY_COST = 3, FLIGHT_COST = 5;
const Coin: React.FC<{ n: number }> = ({ n }) => <span className="whitespace-nowrap">{n ? `🪙 ${n}` : 'Free!'}</span>;
const broke = () => toast('Not enough Science Coins yet. Do missions, sell fish or open your daily gift!', '🪙');
const Tabs = <T extends string>({ tabs, tab, set }: { tabs: [T, string][]; tab: T; set: (t: T) => void }) => (
  <div className="flex flex-wrap gap-1.5 mb-3">{tabs.map(([t, l]) => <button key={t} className={`btn btn-sm ${tab === t ? 'btn-sun' : 'btn-white'}`} onClick={() => { set(t); soundFx.playPop?.(1.1); }}>{l}</button>)}</div>
);
export const earthBoats = () => ridesFor('earth').filter(isBoat);
const landRides = () => ridesFor('earth').filter((r) => !isBoat(r));

/** the places you can sail (or fly) to */
const stops = (kind: 'boat' | 'plane', from?: string) => kind === 'boat'
  ? PORTS.filter((x) => x.id !== from).map((x) => ({ id: x.id, emoji: x.emoji, name: x.name, where: x.id === 'violet' ? 'Home' : continentById(x.continent)?.name || '' }))
  : airports().filter((a) => a.id !== from).map((a) => { const c = portById(a.port); return { id: a.id, emoji: c?.emoji || '✈️', name: a.name, where: c ? `for ${c.name}` : '' }; });
const StopList: React.FC<{ kind: 'boat' | 'plane'; from?: string; cost: number; onGo: (t: { to: string; name: string }) => void }> = ({ kind, from, cost, onGo }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
    {stops(kind, from).map((x) => <button key={x.id} className="card-solid text-left px-3 py-2 hover:scale-[1.02] transition" onClick={() => { if (cost && !spend(cost)) return broke(); onGo({ to: x.id, name: x.name }); }}>
      <div className="font-display text-base">{x.emoji} {x.name}</div><div className="text-xs text-grape/70">{x.where}{cost ? ` · 🪙 ${cost}` : ' · free'}</div>
    </button>)}
  </div>
);
const RideCard: React.FC<{ r: Ride; go: string; onGo: () => void }> = ({ r, go, onGo }) => {
  const own = useSpace().vehicles.includes(r.id);
  return (
    <div className={`rounded-2xl p-3 ${own ? 'bg-mint/30' : 'bg-[#f1ebff]'}`}>
      <div className="flex items-center gap-2"><span className="text-3xl">{r.emoji}</span><div className="flex-1 min-w-0"><div className="font-display leading-tight">{r.name}</div><div className="text-[11px]">⚡ {r.speed}× walking{own ? ' · yours' : ''}</div></div></div>
      <p className="text-xs mt-1">{r.what}</p>
      {own || !r.price ? <button className="btn btn-sun btn-sm mt-2" onClick={() => { buyVehicle(r.id, 0); onGo(); }}>{go}</button>
        : <button className="btn btn-sky btn-sm mt-2" onClick={() => { if (!buyVehicle(r.id, r.price)) return broke(); soundFx.playFanfare?.(); toast(`The ${r.name} is yours! Tap “${go}”.`, r.emoji); }}>Buy · <Coin n={r.price} /></button>}
    </div>
  );
};
const MyCars: React.FC<{ onCar: (id: string) => void }> = ({ onCar }) => {
  const sp = useSpace(); const mine = landRides().filter((r) => sp.vehicles.includes(r.id) && r.model !== 'plane');
  return <div className="mt-4 border-t border-grape/10 pt-3"><div className="font-display">🚗 Need wheels here?</div><p className="text-xs text-grape/70">Any ride you own can be waiting for you, for free.</p>
    <div className="flex flex-wrap gap-1.5 mt-2">{mine.map((r) => <button key={r.id} className="btn btn-white btn-sm" onClick={() => onCar(r.id)}>{r.emoji} {r.name}</button>)}</div></div>;
};

// ---------------------------------------------------------------- the harbor
export const HarborPanel: React.FC<{ from: string; onDrive: (boat: string) => void; onTrip: (t: Trip, boat?: string) => void; onCar: (id: string) => void; onSold: (n: number) => void; onRecycle: () => void; onClose: () => void; myBoat: Ride | null; afloat: boolean }> = ({ from, onDrive, onTrip, onCar, onSold, onRecycle, onClose, myBoat, afloat }) => {
  const p = useProgress(), port = portById(from), f = useFishing(), n = crates(f);
  const [tab, setTab] = useState<'boats' | 'ferry' | 'auto' | 'fish'>(n && afloat ? 'fish' : 'boats');
  return (
    <Modal title={`⚓ ${port?.name || ''} Harbor`} kicker={`You have 🪙 ${wallet(p)}`} onClose={onClose} wide>
      <Tabs tab={tab} set={setTab} tabs={[['boats', '🕹️ Drive a boat'], ['auto', '🧭 Autopilot'], ['ferry', '⛴️ Ferry'], ['fish', `🐟 Sell fish${n ? ` (${n})` : ''}`]]} />
      <div className="max-h-[56vh] overflow-y-auto pr-1">
        {tab === 'boats' && <>
          <p className="text-sm mb-2">Pick a boat and steer it yourself! All the oceans are connected, so you can sail anywhere, even all the way around the world. {afloat && 'Or step off here:'}</p>
          {afloat && <button className="btn btn-sun btn-sm mb-3" onClick={() => onDrive('')}>🚶 Tie up and step onto the pier</button>}
          <div className="grid sm:grid-cols-2 gap-2">{earthBoats().sort((a, b) => a.price - b.price).map((r) => <RideCard key={r.id} r={r} go="🕹️ Take it out!" onGo={() => onDrive(r.id)} />)}</div>
          <MyCars onCar={onCar} />
        </>}
        {tab === 'auto' && (myBoat ? <>
          <p className="text-sm mb-2">Your {myBoat.emoji} {myBoat.name} can steer itself. Pick a harbor. You can take the wheel any time!</p>
          <StopList kind="boat" from={from} cost={0} onGo={(t) => onTrip({ kind: 'boat', ...t, own: true }, myBoat.id)} />
        </> : <p className="text-sm">You need a boat first. The Little Motorboat is free: look under “Drive a boat”!</p>)}
        {tab === 'ferry' && <>
          <p className="text-sm mb-2">Sit back and enjoy the view! Ships carry most of the world’s goods, because oceans cover about 71% of Earth. A ticket costs 🪙 {FERRY_COST}.</p>
          <StopList kind="boat" from={from} cost={FERRY_COST} onGo={(t) => onTrip({ kind: 'boat', ...t, own: false })} />
        </>}
        {tab === 'fish' && <>
          {n > 0 ? <div className="rounded-2xl bg-[#e6fff6] p-3">
            <div className="font-display text-lg">Your catch: {n} crate{n === 1 ? '' : 's'}</div>
            <ul className="text-sm mt-1">{Object.entries(f.hold).filter(([, k]) => k > 0).map(([id, k]) => <li key={id}>🐟 {k} × {groundById(id)?.fish} · 🪙 {(groundById(id)?.coins || 1) * k}</li>)}</ul>
            <button className="btn btn-sun mt-2" onClick={() => { const r = sellFish(); if (!r.crates) return; soundFx.playFanfare?.(); toast(`${port?.name} gets fresh fish for dinner! +${r.coins} Science Coins`, '🐟'); onSold(r.crates); }}>Sell it all · 🪙 {worth(f)}</button>
          </div> : <p className="text-sm">No fish on board. Take a 🎣 Fishing Boat out to a fishing ground, catch some, and sell them here. The city needs dinner!</p>}
          <div className="font-display mt-3">🎣 Fishing grounds today</div>
          <GroundList />
          <p className="text-xs text-grape/70 mt-2">Fish need time to have babies. If a ground gets low, let it rest and sail to a different one.</p>
        </>}
      </div>
      <button className="btn btn-white btn-sm mt-3" onClick={onRecycle}>♻️ Recycle my trash here</button>
    </Modal>
  );
};
const Fishes: React.FC<{ id: string }> = ({ id }) => { const g = groundNow(id), n = Math.floor(g.fish + 1e-6); return <span className="tracking-tight" aria-label={`${n} of ${FULL} fish`}>{'🐟'.repeat(n)}<span className="opacity-20">{'🐟'.repeat(FULL - n)}</span></span>; };
const GroundList: React.FC = () => { useFishing(); return <div className="grid sm:grid-cols-2 gap-2 mt-1">{GROUNDS.map((g) => { const st = groundNow(g.id); return (
  <div key={g.id} className={`rounded-2xl px-3 py-2 text-sm ${st.closed ? 'bg-[#ffe3e3]' : 'bg-[#f1ebff]'}`}><b>{g.name}</b> <span className="text-xs">({g.sea})</span><div className="text-xs">{g.fish} · 🪙 {g.coins} a crate {st.closed && <b className="text-[#c8102e]">· 🚫 Closed, resting</b>}</div><div className="text-sm"><Fishes id={g.id} /></div></div>); })}</div>; };

// ---------------------------------------------------------------- the airport
export const AirportPanel: React.FC<{ from: string; onTrip: (t: Trip, plane?: string) => void; onFly: (id: string) => void; onCar: (id: string) => void; onClose: () => void }> = ({ from, onTrip, onFly, onCar, onClose }) => {
  const p = useProgress(), sp = useSpace(), a = airports().find((x) => x.id === from);
  const plane = landRides().find((r) => r.model === 'plane')!, own = sp.vehicles.includes(plane.id);
  const [tab, setTab] = useState<'fly' | 'mine'>('fly');
  return (
    <Modal title={`✈️ ${a?.name || 'Airport'}`} kicker={`You have 🪙 ${wallet(p)}`} onClose={onClose} wide>
      <Tabs tab={tab} set={setTab} tabs={[['fly', '🎫 Tickets'], ['mine', '🛩️ My own plane']]} />
      <div className="max-h-[56vh] overflow-y-auto pr-1">
        {tab === 'fly' && <><p className="text-sm mb-2">Planes fly about 10 km high, above most of the clouds and weather. A ticket costs 🪙 {FLIGHT_COST}. Where to?</p>
          <StopList kind="plane" from={from} cost={FLIGHT_COST} onGo={(t) => onTrip({ kind: 'plane', ...t, own: false })} /></>}
        {tab === 'mine' && <><div className="max-w-sm"><RideCard r={plane} go="🕹️ Fly it myself!" onGo={() => onFly(plane.id)} /></div>
          {own && <><p className="text-sm mt-3 mb-2">Or let the autopilot fly your {plane.name}, free:</p><StopList kind="plane" from={from} cost={0} onGo={(t) => onTrip({ kind: 'plane', ...t, own: true }, plane.id)} /></>}</>}
        <MyCars onCar={onCar} />
      </div>
    </Modal>
  );
};

/** out at sea (or in the sky) in your own craft: let it steer itself somewhere */
export const AutopilotPanel: React.FC<{ kind: 'boat' | 'plane'; ride: Ride; onTrip: (t: Trip) => void; onClose: () => void }> = ({ kind, ride, onTrip, onClose }) => (
  <Modal title="🧭 Autopilot" kicker={`${ride.emoji} ${ride.name}`} onClose={onClose}>
    <p className="text-sm mb-2">Where should we go? You can take over again any time.</p>
    <div className="max-h-[60vh] overflow-y-auto pr-1"><StopList kind={kind} cost={0} onGo={(t) => onTrip({ kind, ...t, own: true })} /></div>
  </Modal>
);

// ---------------------------------------------------------------- fishing
export const FishingHud: React.FC<{ ground: string; canFish: boolean; onCatch: () => void; onNet?: (down: boolean) => void }> = ({ ground, canFish, onCatch }) => {
  const f = useFishing(), g = groundById(ground)!; const [t, setT] = useState(0), timer = useRef(0), [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 3000); return () => { clearInterval(i); clearInterval(timer.current); }; }, []);
  useEffect(() => { clearInterval(timer.current); setT(0); }, [ground]);
  const st = groundNow(ground), n = crates(f);
  const pull = () => {
    const r = haul(ground);
    if (r.k === 'baby') { soundFx.playDrip?.(); toast('Those fish are still babies! You let them go so they can grow up and have babies of their own.', '🐠'); return; }
    if (r.k !== 'fish') return;
    soundFx.playCollect?.(); onCatch();
    if (r.shut) { toast(`Too few ${g.fish} left! ${g.name} is closed so they can rest.`, '🚫'); learnFact(g.story); say('wrong', { polite: true }); }
    else if (r.left < 5) toast(`A crate of ${g.fish}! But there aren’t many left here. Give them a rest and try another ground.`, '⚠️');
    else toast(`A crate of ${g.fish}! (${n + 1} of ${HOLD} on board)`, g.emoji);
  };
  const cast = () => {
    if (t) return; soundFx.playWhoosh?.(); const t0 = Date.now(); setT(0.01);
    timer.current = window.setInterval(() => { const k = (Date.now() - t0) / 2600; if (k >= 1) { clearInterval(timer.current); setT(0); pull(); } else setT(k); }, 80);
  };
  return (
    <div className="hud absolute left-1/2 -translate-x-1/2 bottom-40 sm:bottom-28 z-20 card-solid text-grape px-4 py-3 w-[min(92vw,360px)] text-center">
      <div className="font-display text-lg leading-tight">🎣 {g.name}</div>
      <div className="text-sm mt-0.5"><Fishes id={ground} /></div>
      {st.closed ? <p className="text-sm mt-1"><b className="text-[#c8102e]">🚫 Closed.</b> The {g.fish} need time to have babies. Try another fishing ground!<span className="block mt-1.5 text-xs text-left text-grape/80">📖 {g.story}</span></p>
        : !canFish ? <p className="text-sm mt-1">Lots of {g.fish} live here! You need a 🎣 <b>Fishing Boat</b> (sold at any harbor) to catch them.</p>
        : n >= HOLD ? <p className="text-sm mt-1"><b>Your boat is full!</b> Take the fish to any city’s harbor to sell them.</p>
        : <><button className="btn btn-sun mt-2 w-full relative overflow-hidden" onClick={cast} disabled={!!t}><span className="absolute inset-y-0 left-0 bg-mint/60" style={{ width: `${t * 100}%` }} /><span className="relative">{t ? '🌊 Pulling up the net…' : '🎣 Drop the net!'}</span></button>
          <div className="text-xs mt-1">On board: {n} of {HOLD} crates</div></>}
    </div>
  );
};

// ---------------------------------------------------------------- inside a landmark
export const LandmarkPanel: React.FC<{ id: LandmarkId; missions: Quest[]; busy: boolean; onStart: (q: Quest) => void; onStamp: (id: LandmarkId) => void; onClose: () => void }> = ({ id, missions, busy, onStart, onStamp, onClose }) => {
  const l = landmarkById(id)!, pass = usePassport(), seen = pass.seen[id] || [], got = pass.stamps.includes(id);
  const [wrong, setWrong] = useState<number[]>([]), [right, setRight] = useState(false);
  const order = useMemo(() => { const o = [0, 1, 2], s = id.charCodeAt(0) + id.length * 7; return s % 3 === 0 ? [o[1], o[0], o[2]] : s % 3 === 1 ? [o[2], o[1], o[0]] : [o[0], o[2], o[1]]; }, [id]);
  const answer = (i: number) => {
    if (i !== l.quiz.right) { setWrong([...wrong, i]); soundFx.playDrip?.(); say('wrong', { polite: true }); return; }
    setRight(true); soundFx.playFanfare?.(); say('right'); learnFact(l.quiz.fact);
    if (stampRoom(id)) {
      addStars(STAMP_COINS); toast(`${l.name} stamp for your Landmark Passport! +${STAMP_COINS} Science Coins`, l.emoji);
      if (pass.stamps.length + 1 === LANDMARKS.length) { addStars(ALL_STAMPS_COINS); setTimeout(() => toast(`Every stamp in the world! +${ALL_STAMPS_COINS} Science Coins`, '🏆'), 1500); }
    }
    onStamp(id);
  };
  return (
    <Modal title={l.guide.name} kicker={`${l.emoji} ${l.name} · ${l.where}`} onClose={onClose}>
      <p className="text-lg">“{l.guide.hi}”</p>
      {(got || right) && <div className="mt-3 rounded-2xl bg-[#e6fff6] p-3"><b>🛂 You have this stamp!</b>{right && <div className="text-sm mt-1">✅ {l.quiz.fact}</div>}</div>}
      {!got && !right && <>
        <div className="mt-3 font-semibold">To get your passport stamp, look at all three things in this room:</div>
        <ul className="mt-1 space-y-1">{l.exhibits.map((e, i) => <li key={e.name} className={`rounded-xl px-3 py-1.5 text-sm ${seen.includes(i) ? 'bg-[#e6fff6]' : 'bg-[#f1ebff]'}`}>{seen.includes(i) ? '✅' : '👀'} {e.emoji} {e.name}</li>)}</ul>
        {seen.length >= 3 && <div className="mt-3"><div className="font-display text-xl">{l.quiz.q}</div>
          <div className="grid gap-2 mt-2">{order.map((i) => <button key={i} disabled={wrong.includes(i)} className={`rounded-2xl px-4 py-3 text-left font-semibold ${wrong.includes(i) ? 'bg-[#eee] line-through opacity-50' : 'bg-[#f1ebff] hover:bg-sun'}`} onClick={() => answer(i)}>{l.quiz.a[i]}</button>)}</div>
          {wrong.length > 0 && <p className="mt-2 text-sm">Not quite! Try another one.</p>}</div>}
      </>}
      {missions.length > 0 && <div className="mt-4"><div className="font-display">📋 Missions that come here</div>{missions.map((q) => <div key={q.id} className="mt-1 rounded-2xl bg-[#fff6d6] p-3"><b>{q.title}</b><p className="text-sm">{q.intro}</p><button className="btn btn-sun btn-sm mt-1" disabled={busy} onClick={() => onStart(q)}>{busy ? 'Finish your mission first' : `Start · 🪙 ${q.coins}`}</button></div>)}</div>}
      <button className="btn btn-sun mt-4 w-full" onClick={onClose}>{got || right ? 'Thanks!' : 'I’ll look around!'}</button>
    </Modal>
  );
};

// ---------------------------------------------------------------- the Explorer's Map
const MW = 360, MH = 180;
const LAND: Record<string, [number, number, number]> = { ice: [240, 246, 252], desert: [232, 200, 130], outback: [214, 130, 80], jungle: [46, 140, 70], beach: [236, 218, 170], plains: [200, 206, 110], canyon: [214, 128, 70] };
let mapUrl = '';
/** draw the whole Earth once, flat, like a map on a classroom wall */
function drawMap(): string {
  if (mapUrl) return mapUrl;
  const c = document.createElement('canvas'); c.width = MW; c.height = MH; const x = c.getContext('2d')!, im = x.createImageData(MW, MH);
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) {
    const d = dirAt(j + 0.5, azOfX(i + 0.5)), n = { x: d[0], y: d[1], z: d[2] }, s = landSdf(n), o = (j * MW + i) * 4;
    const col = s > 0 ? (biomeAt(n) && LAND[biomeAt(n)!]) || [110, 200, 104] : s > -4 ? [120, 210, 240] : [40, 130, 205];
    im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return (mapUrl = c.toDataURL());
}
// (the map's left edge is in the middle of the Pacific, so no continent is cut in half)
const CUT = 292, azOfX = (px: number) => (((-(px / MW) * 360 - CUT) % 360) + 720) % 360;
const xOfAz = (az: number) => ((((-az - CUT) % 360) + 720) % 360) / 360 * 100, yOfPolar = (p: number) => (p / 180) * 100;
const spotOf = (n: [number, number, number]) => { const l = Math.hypot(...n) || 1; return { polar: (Math.acos(Math.max(-1, Math.min(1, n[1] / l))) * 180) / Math.PI, az: ((Math.atan2(n[2], n[0]) * 180) / Math.PI + 360) % 360 }; };
const SHADOW = { textShadow: '0 0 3px #000, 0 0 3px #000' }, EDGE = 4;
/** a marker on the map. Near an edge it slides just far enough to stay whole; with a name, only the name slides sideways, so the picture stays on its city */
const Pin: React.FC<{ polar: number; az: number; children?: React.ReactNode; name?: string; below?: number; className?: string; title?: string }> = ({ polar, az, children, name, below = 0, className = '', title }) => {
  const pin = useRef<HTMLDivElement>(null), label = useRef<HTMLDivElement>(null);
  const fit = useRef(() => {});
  fit.current = () => {
    const el = pin.current, box = el?.parentElement; if (!el || !box) return;
    const slide = (at: number, size: number, room: number) => Math.max(0, EDGE + size / 2 - at) - Math.max(0, at + size / 2 - (room - EDGE));
    const moved = label.current ?? el, dx = slide((xOfAz(az) / 100) * box.clientWidth, moved.offsetWidth, box.clientWidth);
    if (label.current) label.current.style.left = `${dx}px`; else el.style.marginLeft = `${dx}px`;
    const y = (yOfPolar(polar) / 100) * box.clientHeight, at = below ? Math.max(y, EDGE + 12) + below : y; // 12: half of the pink dot
    el.style.marginTop = `${at - y + slide(at, el.offsetHeight, box.clientHeight)}px`;
  };
  useLayoutEffect(() => fit.current());
  useEffect(() => { const o = new ResizeObserver(() => fit.current()); if (pin.current) { o.observe(pin.current); o.observe(pin.current.parentElement!); } return () => o.disconnect(); }, []);
  return <div ref={pin} title={title} className={`absolute w-max -translate-x-1/2 -translate-y-1/2 leading-none ${className}`} style={{ left: `${xOfAz(az)}%`, top: `${yOfPolar(polar)}%` }}>{children}{name && <div ref={label} className="relative w-max mx-auto text-[9px] sm:text-[11px] font-bold text-white whitespace-nowrap" style={SHADOW}>{name}</div>}</div>;
};

export const ExplorerPanel: React.FC<{ where: React.MutableRefObject<[number, number, number]>; goal: [number, number, number] | null; act: string | null; onStart: (q: Quest) => void; onDrop: () => void; onClose: () => void }> = ({ where, goal, act, onStart, onDrop, onClose }) => {
  const [tab, setTab] = useState<'map' | 'missions' | 'passport' | 'fish'>('map'), [url, setUrl] = useState(mapUrl), [, tick] = useState(0);
  const pass = usePassport(), sp = useSpace(), quests = bodyById('earth')!.land!.quests;
  useEffect(() => { const t = setTimeout(() => setUrl(drawMap()), 30), i = setInterval(() => tick((x) => x + 1), 1000); return () => { clearTimeout(t); clearInterval(i); }; }, []);
  const me = spotOf(where.current), g = goal ? spotOf(goal) : null;
  return (
    <Modal title="🗺️ Explorer’s Map" kicker="Planet Earth" onClose={onClose} wide>
      <Tabs tab={tab} set={setTab} tabs={[['map', '🗺️ Map'], ['missions', '📋 Missions'], ['passport', `🛂 Passport ${pass.stamps.length}/${LANDMARKS.length}`], ['fish', '🎣 Fishing']]} />
      {tab === 'map' && <>
        <div className="relative w-full rounded-2xl overflow-hidden bg-[#2882cd] ring-2 ring-grape/20" style={{ aspectRatio: '2 / 1' }}>
          {url ? <img src={url} alt="Map of the Earth" className="absolute inset-0 w-full h-full" /> : <div className="absolute inset-0 grid place-items-center text-white font-display">Drawing the map…</div>}
          {GROUNDS.map((x) => <Pin key={x.id} {...spotOf(groundDir(x.id))} title={x.name} className="text-xs sm:text-sm">🎣</Pin>)}
          {CITIES.map((c) => <Pin key={c.id} polar={c.polar} az={c.az} className="text-center" name={c.name}><div className="text-base sm:text-xl">{c.emoji}</div></Pin>)}
          {PLACES.filter((x) => x.id === 'arch').map((x) => <Pin key={x.id} polar={x.polar} az={x.az} title={x.name} className="text-xs sm:text-sm">{x.emoji}</Pin>)}
          {/* when you are in Violet Town its name sits under the pink dot, not behind it */}
          <Pin polar={me.polar < 20 ? me.polar : 3} az={me.polar < 20 ? me.az : 112} below={me.polar < 20 ? 21 : 0} name="💜 Violet Town" />
          {g && <Pin polar={g.polar} az={g.az}><div className="text-2xl animate-bounce">🚩</div></Pin>}
          <Pin polar={me.polar} az={me.az}><div className="p-1"><div className="w-4 h-4 rounded-full bg-candy ring-4 ring-white shadow-lg animate-pulse" /></div></Pin>
        </div>
        <p className="text-sm mt-2">The pink dot is you{g ? ', and the 🚩 is your mission' : ''}. Every city has a harbor ⚓ and an airport ✈️. The highway from New York to Los Angeles crosses North America. The top of the map gets stretched wide, because Earth is round and a map is flat!</p>
      </>}
      {tab === 'missions' && <div className="grid sm:grid-cols-2 gap-2 max-h-[58vh] overflow-y-auto pr-1">{quests.map((q) => { const did = sp.quests.includes(q.id), on = act === q.id; return (
        <div key={q.id} className={`rounded-2xl p-3 ${on ? 'bg-[#fff6d6] ring-2 ring-sun' : did ? 'bg-[#e6fff6]' : 'bg-[#f1ebff]'}`}><div className="font-display">{did ? '✅' : on ? '⭐' : '📋'} {q.title}</div><p className="text-sm">{q.intro}</p>
          {on ? <button className="btn btn-white btn-sm mt-2" onClick={onDrop}>Stop this mission</button> : !did && <button className="btn btn-sun btn-sm mt-2" disabled={!!act} onClick={() => onStart(q)}>{act ? 'Finish your mission first' : `Start · 🪙 ${q.coins}`}</button>}</div>); })}</div>}
      {tab === 'passport' && <><p className="text-sm mb-2">Go inside a landmark, look at all three exhibits, then answer the guide’s question to get its stamp.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-[54vh] overflow-y-auto pr-1">{LANDMARKS.map((l) => { const got = pass.stamps.includes(l.id); return (
          <div key={l.id} className={`rounded-2xl p-2 text-center ${got ? 'bg-sun/30 ring-2 ring-sun' : 'bg-grape/5'}`}><div className={`text-3xl ${got ? '' : 'grayscale opacity-40'}`}>{l.emoji}</div><div className="text-sm font-semibold leading-tight">{l.name}</div><div className="text-[11px] text-grape/70">{l.where}</div></div>); })}</div></>}
      {tab === 'fish' && <div className="max-h-[58vh] overflow-y-auto pr-1"><p className="text-sm">Sail a Fishing Boat to a 🎣 on the map, drop the net, and sell the fish at any harbor. If you take too many from one place, it closes until the fish come back.</p><GroundList /></div>}
    </Modal>
  );
};
