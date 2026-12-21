// Starland Park on Ceres: tap an empty spot to build a ride, tap a ride to ride it (the camera sits in the
// seat), and collect the coins your guests spend. A light park-tycoon game with a physics fact on every ride.
import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { useProgress, wallet, addStars } from '../store/progress';
import { usePark, buildRide, removeRide, collectPark, tickPark, parkIncome, parkGuests, markRode } from '../store/park';
import { RIDES, rideById, BANK_CAP, PARK_FACTS, type RideId } from '../data/park';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast } from '../ui';
import { StandPanel } from './CityShops';

const ParkScene = lazy(() => import('../three/Park'));

export const ParkView: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const park = usePark(), p = useProgress();
  const [picked, setPicked] = useState<number | null>(null);
  const [riding, setRiding] = useState<{ slot: number; at: number } | null>(null);
  const [stand, setStand] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const fact = useMemo(() => PARK_FACTS[Math.floor(Math.random() * PARK_FACTS.length)], []);
  useEffect(() => { tickPark(); const t = setInterval(() => { tickPark(); setTick((n) => n + 1); }, 3000); return () => clearInterval(t); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (riding) setRiding(null); else if (picked !== null) setPicked(null); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [riding, picked]);

  if (import.meta.env.DEV) (window as unknown as { __parkPick?: (k: number) => void }).__parkPick = setPicked; // dev only: lets the screenshot script pick a ride
  const sel = picked !== null ? park.slots[picked] : null, ride = sel ? rideById(sel)! : null;
  const rideIt = (slot: number, id: RideId) => {
    const r = rideById(id)!; setPicked(null); setRiding({ slot, at: Date.now() }); soundFx.playWhoosh?.();
    if (!park.rode.includes(id)) { markRode(id); addStars(3); toast(`First ride on the ${r.name}! +3 Science Coins`, r.emoji); }
    say(r.fact);
  };
  const build = (id: RideId) => {
    if (picked === null) return; const r = rideById(id)!;
    if (wallet(p) < r.price) { toast('Not enough Science Coins yet. Collect from your park or play games to earn more!', '🪙'); return; }
    if (buildRide(picked, id)) { soundFx.playFanfare?.(); toast(`You built the ${r.name}! More guests are coming.`, r.emoji); }
  };
  const bank = Math.floor(park.bank);

  return (
    <div className="fixed inset-0 z-[60] bg-[#05040e] text-white overflow-hidden">
      <Suspense fallback={<div className="absolute inset-0 grid place-items-center font-display text-xl">Opening Starland…</div>}>
        <ParkScene slots={park.slots} picked={picked} onPick={(k) => { setPicked(k); soundFx.playChime?.(1.2); }} riding={riding} guests={parkGuests(park)} onStand={(id) => { setPicked(null); setStand(id); soundFx.playPop?.(1.2); }} />
      </Suspense>

      {/* top bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-start gap-2 pointer-events-none">
        <div className="rounded-2xl bg-black/50 px-3 py-2 pointer-events-auto">
          <div className="text-xs font-bold tracking-widest text-candy uppercase">On Ceres</div>
          <div className="font-display text-xl leading-tight">🎢 Starland Park</div>
          <div className="text-xs text-white/80">👥 {parkGuests(park)} guests · 🪙 {parkIncome(park)} a minute</div>
        </div>
        <div className="flex-1" />
        <div className="rounded-2xl bg-black/50 px-3 py-2 font-display text-sm pointer-events-auto">🪙 {wallet(p)}</div>
        <button className="btn btn-sun btn-sm pointer-events-auto" disabled={bank < 1} onClick={() => { const n = collectPark(); if (n) { soundFx.playChime?.(1.5); toast(`Your guests paid ${n} Science Coins!`, '🪙'); } }}>💰 Collect {bank}{bank >= BANK_CAP ? ' (full!)' : ''}</button>
        <button className="btn btn-white btn-sm pointer-events-auto" onClick={() => setStand('park-cotton')}>🍭 Snacks</button>
        <button className="btn btn-white btn-sm pointer-events-auto" onClick={onExit}>🚪 Leave</button>
      </div>

      {stand && <StandPanel key={stand} id={stand} onClose={() => setStand(null)} onSwitch={setStand} />}
      {riding ? (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 w-[min(94vw,520px)] rounded-3xl bg-black/55 p-4 text-center">
          <div className="font-display text-lg">{rideById(park.slots[riding.slot]!)!.emoji} {rideById(park.slots[riding.slot]!)!.ride}</div>
          <p className="text-sm text-white/85 mt-1">🔬 {rideById(park.slots[riding.slot]!)!.fact}</p>
          <button className="btn btn-sun mt-3" onClick={() => setRiding(null)}>🛑 Get off</button>
        </div>
      ) : picked !== null ? (
        <div className="absolute bottom-0 left-0 right-0 z-10 max-h-[55vh] overflow-y-auto rounded-t-3xl bg-white text-grape p-4">
          <div className="max-w-3xl mx-auto">
            {ride ? (
              <>
                <div className="flex items-center gap-3"><span className="text-4xl">{ride.emoji}</span><div className="flex-1"><div className="font-display text-xl">{ride.name}</div><div className="text-sm">👥 {ride.guests} guests · 🪙 {ride.income} a minute</div></div><button className="btn btn-white btn-sm" onClick={() => setPicked(null)}>✖</button></div>
                <p className="mt-2 text-sm">🔬 {ride.fact}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className="btn btn-sun" onClick={() => rideIt(picked, ride.id)}>🎟️ Ride it!</button>
                  <button className="btn btn-white" onClick={() => { removeRide(picked); setPicked(null); toast(`Took down the ${ride.name}. You can build it again any time.`, '🧹'); }}>🧹 Take it down</button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2"><div className="font-display text-xl flex-1">🏗️ Build a ride here</div><button className="btn btn-white btn-sm" onClick={() => setPicked(null)}>✖</button></div>
                <div className="mt-2 grid sm:grid-cols-2 gap-2">{RIDES.map((r) => {
                  const built = park.slots.includes(r.id);
                  return (
                    <div key={r.id} className={`rounded-2xl p-3 ${built ? 'bg-grape/5 opacity-60' : 'bg-grape/10'}`}>
                      <div className="flex items-center gap-2"><span className="text-2xl">{r.emoji}</span><b className="flex-1">{r.name}</b>
                        {built ? <span className="text-xs">✅ In your park</span> : <button className="btn btn-sun btn-sm" onClick={() => build(r.id)}>{r.price ? `Build · 🪙 ${r.price}` : 'Build · free'}</button>}</div>
                      <div className="text-xs mt-1">👥 {r.guests} guests · 🪙 {r.income} a minute</div>
                    </div>);
                })}</div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(94vw,560px)] rounded-2xl bg-black/50 p-3 text-center text-sm pointer-events-none">
          👆 Tap a <b>➕</b> spot to build a ride, tap a ride to ride it, or tap a snack stand. Drag to look around.<br /><span className="text-white/75">🌑 {fact}</span>
        </div>
      )}
    </div>
  );
};
