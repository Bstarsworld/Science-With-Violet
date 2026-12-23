// The shops in Earth's cities (and the galaxy's space gas stations and Starland Park's snack stands):
// snacks (a fun little speed boost, never hunger), souvenirs for your home, today's movie, and the business itself,
// which you can buy like an investor so it pays you Science Coins every day.
import React, { useEffect, useRef, useState } from 'react';
import { useProgress, spend, wallet, addStars } from '../store/progress';
import { addInv, ownedCount } from '../store/labs';
import { learnFact, useSpace, refuel, repair } from '../store/space';
import { useBiz, owns, earned, buyBiz, collect, collectAll, today } from '../store/business';
import { boost } from '../store/boost';
import { allBiz, bizById, STATIONS, STANDS, payback, customers, KIND_WORD, HOLD_DAYS, type Biz } from '../data/business';
import { SNACKS, type Snack } from '../data/snacks';
import { CITY_SOUVENIRS, SPACE_SOUVENIRS, FUEL_COST, REPAIR_COST } from '../data/shop';
import { movieOf, TICKET, type Movie } from '../data/movies';
import { cityById, type City } from '../data/earth';
import { soundFx } from '../utils/audio';
import { toast } from '../ui';
import { Modal } from './Universe';

const Coin: React.FC<{ n: number }> = ({ n }) => <span className="whitespace-nowrap">🪙 {n}</span>;
const broke = () => toast('Not enough Science Coins yet. Do missions, recycle junk and open your daily gift!', '🪙');

/** eat a snack: a short zoom of speed and a food-science fact */
export function eat(x: Snack) {
  if (!spend(x.price)) return broke();
  boost(x.zoom, x.secs); learnFact(x.fact); soundFx.playChime?.(1.4);
  toast(`Yum! ${x.name}: you’ll zoom a little faster for ${x.secs} seconds. ${x.fact}`, x.emoji);
}

export const SnackList: React.FC<{ list: Snack[] }> = ({ list }) => {
  const p = useProgress();
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {list.map((x) => (
        <div key={x.id} className="rounded-2xl bg-white/70 p-2 text-center">
          <div className="text-3xl">{x.emoji}</div>
          <div className="font-semibold text-sm leading-tight">{x.name}</div>
          <div className="text-[11px] opacity-70">⚡ {Math.round((x.zoom - 1) * 100)}% faster · {x.secs}s</div>
          <button className="btn btn-sun btn-sm mt-1" disabled={wallet(p) < x.price} onClick={() => eat(x)}>Eat · <Coin n={x.price} /></button>
        </div>
      ))}
    </div>
  );
};

const SouvenirList: React.FC<{ city: City }> = ({ city }) => {
  const p = useProgress(); const list = CITY_SOUVENIRS[city.id] || [];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {list.map((x) => { const n = ownedCount(x.id); return (
        <div key={x.id} className="rounded-2xl bg-white/70 p-2 text-center">
          <div className="text-3xl">{x.emoji}</div>
          <div className="font-semibold text-sm leading-tight">{x.name}</div>
          <div className="text-[11px] opacity-70">{x.rarity === 'legendary' ? '🌟 Legendary' : x.rarity === 'rare' ? '💎 Rare' : 'Souvenir'}{n ? ` · you have ${n}` : ''}</div>
          <button className="btn btn-sun btn-sm mt-1" disabled={wallet(p) < x.price} onClick={() => { if (!spend(x.price)) return broke(); addInv(x.id); if (x.fact) learnFact(x.fact); soundFx.playFanfare?.(); toast(`${x.name} is in your home storage! ${x.fact}`, x.emoji); }}>Buy · <Coin n={x.price} /></button>
        </div>
      ); })}
    </div>
  );
};

/** own the business: buy it once, then collect the coins it makes every day */
export const BizCard: React.FC<{ biz: Biz }> = ({ biz }) => {
  const p = useProgress(); useBiz();
  const mine = owns(biz.id), waiting = earned(biz.id), d = today();
  if (!mine) return (
    <div className="rounded-2xl bg-gradient-to-br from-[#fff6d6] to-[#ffe0f0] p-3">
      <div className="font-display text-lg">💼 Buy this {KIND_WORD[biz.kind]}!</div>
      <p className="text-sm leading-snug">Own <b>{biz.emoji} {biz.name}</b> and it pays you <b><Coin n={biz.perDay} /> every day</b>, like a real business owner. It pays for itself in about <b>{payback(biz)} days</b>, and after that it’s all profit!</p>
      <p className="text-[11px] opacity-70 mt-1">Come back to collect. It holds up to {HOLD_DAYS} days of coins for you.</p>
      <button className="btn btn-sun mt-2" disabled={wallet(p) < biz.price} onClick={() => { if (!buyBiz(biz)) return broke(); soundFx.playFanfare?.(); toast(`You own ${biz.name}! It starts earning tomorrow.`, '💼'); }}>Buy it · <Coin n={biz.price} /></button>
      {wallet(p) < biz.price && <div className="text-[11px] mt-1">You need {biz.price - wallet(p)} more coins. Save up!</div>}
    </div>
  );
  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#d9fff0] to-[#d9f0ff] p-3">
      <div className="font-display text-lg">💼 You own this {KIND_WORD[biz.kind]}!</div>
      <div className="text-sm">👥 {customers(biz, d)} customers today · earns <Coin n={biz.perDay} /> a day</div>
      {waiting ? <button className="btn btn-sun mt-2" onClick={() => { const n = collect(biz.id); soundFx.playFanfare?.(); toast(`You collected ${n} Science Coins from ${biz.name}!`, '💰'); }}>💰 Collect <Coin n={waiting} /></button>
        : <div className="text-sm mt-1 opacity-80">All collected! Come back tomorrow for more.</div>}
    </div>
  );
};

/** the movie: a few silly scenes of emoji actors, then a science fact */
export const MoviePlayer: React.FC<{ movie: Movie; onDone: () => void }> = ({ movie, onDone }) => {
  const [i, setI] = useState(-1); // -1 = the title card, scenes.length = the end
  useEffect(() => { soundFx.playFanfare?.(); const t = setInterval(() => setI((x) => Math.min(x + 1, movie.scenes.length)), 2600); return () => clearInterval(t); }, [movie]);
  useEffect(() => { if (i >= 0 && i < movie.scenes.length) soundFx.playPop?.(0.8 + i * 0.15); if (i === movie.scenes.length) { soundFx.playChime?.(1.2); learnFact(movie.fact); } }, [i, movie]);
  const sc = i >= 0 && i < movie.scenes.length ? movie.scenes[i] : null;
  return (
    <div className="fixed inset-0 z-[80] bg-black grid place-items-center p-3" onClick={() => i >= movie.scenes.length && onDone()}>
      <div className="relative w-full max-w-3xl aspect-video rounded-xl overflow-hidden border-[6px] border-[#2a1638] shadow-[0_0_60px_rgba(255,210,63,0.35)]">
        {i < 0 && <div className="absolute inset-0 bg-gradient-to-br from-[#1d0b4f] to-[#7c4dff] grid place-items-center text-center text-white p-4">
          <div><div className="text-7xl mv-grow">{movie.poster}</div><div className="font-display text-3xl sm:text-4xl mt-2">{movie.title}</div><div className="text-sm opacity-80 mt-1">A Science with Violet {movie.kind}</div></div></div>}
        {sc && <div key={i} className={`absolute inset-0 bg-gradient-to-br ${sc.bg} grid place-items-center text-center p-4`}>
          <div className={`text-7xl sm:text-8xl mv-${sc.anim}`}>{sc.cast}</div>
          <div className="absolute bottom-3 left-3 right-3 text-white font-display text-xl sm:text-2xl [text-shadow:0_2px_0_#000,0_0_8px_#000]">{sc.say}</div>
        </div>}
        {i >= movie.scenes.length && <div className="absolute inset-0 bg-gradient-to-br from-[#1d0b4f] to-[#2a1166] grid place-items-center text-center text-white p-5">
          <div><div className="font-display text-4xl">🎬 THE END</div><div className="mt-3 text-base sm:text-lg max-w-lg">🔬 Real science: {movie.fact}</div>
            <button className="btn btn-sun mt-4" onClick={onDone}>👏 Clap and leave</button></div></div>}
        <div className="absolute top-2 right-2"><button className="btn btn-white btn-sm" onClick={(e) => { e.stopPropagation(); onDone(); }}>✕</button></div>
      </div>
    </div>
  );
};

export type ShopKind = 'gas' | 'diner' | 'cinema';
/** what the staff at a city shop sell you (talk to them, or walk up to the counter) */
export const CityShopPanel: React.FC<{ kind: ShopKind; cityId: string; title?: string; onClose: () => void }> = ({ kind, cityId, title, onClose }) => {
  const p = useProgress(); const city = cityById(cityId); const biz = bizById(`${cityId}-${kind}`);
  const [tab, setTab] = useState<'snacks' | 'souvenirs' | 'movie' | 'own'>(kind === 'cinema' ? 'movie' : 'snacks');
  const [watch, setWatch] = useState<Movie | null>(null);
  const mv = movieOf();
  const tabs: [typeof tab, string][] = [...(kind === 'cinema' ? [['movie', '🎬 Today’s movie'] as [typeof tab, string]] : []), ['snacks', kind === 'cinema' ? '🍿 Snack bar' : '🍔 Snacks'], ...(city && kind !== 'diner' ? [['souvenirs', '🎁 Souvenirs'] as [typeof tab, string]] : []), ...(biz ? [['own', owns(biz.id) ? '💼 My business' : '💼 Buy it'] as [typeof tab, string]] : [])];
  return (
    <>
      <Modal title={title || 'Shop'} kicker={city ? `${city.emoji} ${city.name}` : undefined} onClose={onClose} wide>
        <div className="flex flex-wrap gap-1.5 mb-3">{tabs.map(([id, l]) => <button key={id} className={`btn btn-sm ${tab === id ? 'btn-sun' : 'btn-white'}`} onClick={() => setTab(id)}>{l}</button>)}</div>
        {tab === 'movie' && (
          <div className="rounded-2xl bg-[#22183a] text-white p-4 text-center">
            <div className="text-6xl">{mv.poster}</div>
            <div className="font-display text-2xl mt-1">{mv.title}</div>
            <div className="text-sm opacity-80">A short {mv.kind.toLowerCase()} · a new movie every day!</div>
            <button className="btn btn-sun btn-lg mt-3" disabled={wallet(p) < TICKET} onClick={() => { if (!spend(TICKET)) return broke(); setWatch(mv); }}>🎟️ Watch it · <Coin n={TICKET} /></button>
          </div>
        )}
        {tab === 'snacks' && <SnackList list={SNACKS[kind]} />}
        {tab === 'souvenirs' && city && <SouvenirList city={city} />}
        {tab === 'own' && biz && <BizCard biz={biz} />}
        <p className="text-[11px] opacity-70 mt-3">🪙 You have {wallet(p)} Science Coins. Snacks are treats: you never get hungry in space!</p>
      </Modal>
      {watch && <MoviePlayer movie={watch} onDone={() => setWatch(null)} />}
    </>
  );
};

/** the gift shops in each city (Surf Shop, Tea Shop, Taxi Stand, Anime Arcade…) */
export const SouvenirPanel: React.FC<{ cityId: string; title: string; onClose: () => void }> = ({ cityId, title, onClose }) => {
  const city = cityById(cityId); if (!city) return null;
  return <Modal title={title} kicker={`${city.emoji} ${city.name} souvenirs`} onClose={onClose}><SouvenirList city={city} /><p className="text-[11px] opacity-70 mt-3">Souvenirs go in your home storage. Put them on a shelf in your house!</p></Modal>;
};

/** every business you own, and the coins waiting at each (in the Real Estate office) */
export const MyBusinesses: React.FC = () => {
  useBiz(); const mine = allBiz().filter((b) => owns(b.id)); const total = mine.reduce((n, b) => n + earned(b.id), 0);
  return (
    <div className="rounded-2xl bg-white/70 p-3">
      <div className="font-display text-lg">💼 My businesses</div>
      {!mine.length ? <p className="text-sm">You don’t own a business yet. Gas stations, restaurants and movie theaters in Earth’s cities are for sale, and so are space gas stations and snack stands. They pay you coins every day!</p> : <>
        <ul className="text-sm my-1">{mine.map((b) => <li key={b.id}>{b.emoji} {b.name} <span className="opacity-60">· {b.where}</span> · <Coin n={b.perDay} />/day{earned(b.id) ? <b> · {earned(b.id)} waiting</b> : ''}</li>)}</ul>
        {total > 0 && <button className="btn btn-sun btn-sm" onClick={() => { const n = collectAll(); soundFx.playFanfare?.(); toast(`You collected ${n} Science Coins from your businesses!`, '💰'); }}>💰 Collect all · <Coin n={total} /></button>}
      </>}
    </div>
  );
};

/** "Now entering Los Angeles!" */
export const CityBanner: React.FC<{ city: City; onDone: () => void }> = ({ city, onDone }) => {
  const done = useRef(onDone); done.current = onDone; // (the screen redraws often: that mustn't restart the clock)
  useEffect(() => { const t = setTimeout(() => done.current(), 4200); return () => clearTimeout(t); }, [city]);
  return (
    <div className="hud fixed left-1/2 -translate-x-1/2 top-24 sm:top-28 z-30 pointer-events-none pop-in">
      <div className="rounded-3xl bg-gradient-to-r from-[#1d0b4f] via-[#7c4dff] to-[#1d0b4f] text-white text-center px-6 py-3 shadow-[0_8px_0_rgba(0,0,0,0.25)] border-4 border-white/70">
        <div className="text-xs font-bold tracking-widest opacity-80">NOW ENTERING</div>
        <div className="font-display text-3xl sm:text-4xl leading-tight">{city.emoji} {city.name}</div>
        <div className="text-sm opacity-90">{city.hello}</div>
      </div>
    </div>
  );
};

/** the first time you drive into each city: a welcome bonus */
const VISITED = 'swv-cities-v1';
export function visitCity(id: string): boolean {
  try { const v: string[] = JSON.parse(localStorage.getItem(VISITED) || '[]'); if (v.includes(id)) return false; localStorage.setItem(VISITED, JSON.stringify([...v, id])); } catch { return false; }
  addStars(10); return true;
}

export const LANDMARK_FACTS: Record<string, string> = {
  dome: 'Griffith Observatory has a giant telescope anyone can look through for free, and a planetarium that shows the night sky.',
  statue: 'The Statue of Liberty is 93 meters tall with her base, and her torch is lit by LED lights at night.',
  clock: 'Big Ben’s clock is so accurate that a stack of old pennies on the pendulum adjusts it. Each penny changes it by 0.4 seconds a day!',
  wheel: 'The London Eye is 135 meters tall. One full turn takes about 30 minutes, slow enough to step on while it moves.',
  tokyotower: 'Tokyo Tower is 333 meters tall, painted orange and white so airplanes can see it. It was inspired by the Eiffel Tower.',
  pagoda: 'A torii gate marks the entrance to a Shinto shrine in Japan. Many are painted bright vermilion red.',
  christ: 'Christ the Redeemer was finished in 1931. Its outstretched arms are 28 meters wide, and lightning hits it a few times every year!',
  pyramid: 'The Great Pyramid of Giza was built about 4,500 years ago. For about 3,800 years it was the tallest thing people had ever built.',
  opera: 'The Sydney Opera House roofs look like sails. They are covered with more than a million shiny tiles that clean themselves in the rain.',
  station: 'Scientists at Antarctic stations study ice, weather, penguins and even space. In winter the Sun doesn’t rise for months!',
};

/** a space gas station between the planets: fill up, fix up, grab a snack and a souvenir, or buy the whole station */
export const StationPanel: React.FC<{ id: string; onClose: () => void }> = ({ id, onClose }) => {
  const p = useProgress(), sp = useSpace(); const g = STATIONS.find((s) => s.id === id); const biz = bizById(id);
  const [tab, setTab] = useState<'fuel' | 'snacks' | 'souvenirs' | 'own'>('fuel');
  useEffect(() => { if (g) learnFact(g.fact); }, [g]);
  if (!g) return null;
  const pay = (n: number, fn: () => void, msg: string, emoji: string) => { if (!spend(n)) return broke(); fn(); soundFx.playChime?.(1.1); toast(msg, emoji); };
  return (
    <Modal title={`${g.emoji} ${g.name}`} kicker="Space gas station" onClose={onClose} wide>
      <div className="flex flex-wrap gap-1.5 mb-3">{([['fuel', '⛽ Fuel + repairs'], ['snacks', '🍨 Space snacks'], ['souvenirs', '🎁 Souvenirs'], ['own', biz && owns(biz.id) ? '💼 My station' : '💼 Buy it']] as [typeof tab, string][]).map(([t, l]) => <button key={t} className={`btn btn-sm ${tab === t ? 'btn-sun' : 'btn-white'}`} onClick={() => setTab(t)}>{l}</button>)}</div>
      {tab === 'fuel' && (
        <div className="grid sm:grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white/70 p-3"><div className="font-display">⛽ Fuel tank: {Math.round(sp.fuel)}%</div>
            {sp.fuel >= 99 ? <div className="text-sm mt-1">Full! Ready to fly.</div> : <button className="btn btn-sun btn-sm mt-2" onClick={() => pay(FUEL_COST, refuel, 'Tank full! Zoom zoom.', '⛽')}>Fill it up · <Coin n={FUEL_COST} /></button>}</div>
          <div className="rounded-2xl bg-white/70 p-3"><div className="font-display">🛡️ Rocket health: {Math.round(sp.hull)}%</div>
            {sp.hull >= 99 ? <div className="text-sm mt-1">Good as new!</div> : <button className="btn btn-sun btn-sm mt-2" onClick={() => pay(REPAIR_COST, repair, 'Your rocket is fixed!', '🔧')}>Fix it · <Coin n={REPAIR_COST} /></button>}</div>
          <p className="text-xs sm:col-span-2 opacity-80">🔬 {g.fact}</p>
        </div>
      )}
      {tab === 'snacks' && <SnackList list={SNACKS.space} />}
      {tab === 'souvenirs' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SPACE_SOUVENIRS.map((x) => <div key={x.id} className="rounded-2xl bg-white/70 p-2 text-center"><div className="text-3xl">{x.emoji}</div><div className="font-semibold text-sm leading-tight">{x.name}</div>
            <button className="btn btn-sun btn-sm mt-1" disabled={wallet(p) < x.price} onClick={() => { if (!spend(x.price)) return broke(); addInv(x.id); if (x.fact) learnFact(x.fact); soundFx.playFanfare?.(); toast(`${x.name} is in your home storage! ${x.fact}`, x.emoji); }}>Buy · <Coin n={x.price} /></button></div>)}
        </div>
      )}
      {tab === 'own' && biz && <BizCard biz={biz} />}
      <p className="text-[11px] opacity-70 mt-3">🪙 You have {wallet(p)} Science Coins.</p>
    </Modal>
  );
};

/** Starland Park's snack stands: treats for you, and each stand is a little business you can buy */
export const StandPanel: React.FC<{ id: string; onClose: () => void; onSwitch?: (id: string) => void }> = ({ id, onClose, onSwitch }) => {
  const st = STANDS.find((s) => s.id === id) || STANDS[0]; const biz = bizById(st.id);
  const [tab, setTab] = useState<'snacks' | 'own'>('snacks');
  return (
    <Modal title={`${st.emoji} ${st.name}`} kicker="Starland Park snacks" onClose={onClose}>
      <div className="flex flex-wrap gap-1.5 mb-3">
        <button className={`btn btn-sm ${tab === 'snacks' ? 'btn-sun' : 'btn-white'}`} onClick={() => setTab('snacks')}>🍿 Snacks</button>
        {biz && <button className={`btn btn-sm ${tab === 'own' ? 'btn-sun' : 'btn-white'}`} onClick={() => setTab('own')}>{owns(biz.id) ? '💼 My stand' : '💼 Buy this stand'}</button>}
        {STANDS.filter((s) => s.id !== st.id).map((s) => <button key={s.id} className="btn btn-sm btn-white" onClick={() => onSwitch?.(s.id)}>{s.emoji}</button>)}
      </div>
      {tab === 'snacks' ? <SnackList list={SNACKS.park} /> : biz && <BizCard biz={biz} />}
    </Modal>
  );
};
