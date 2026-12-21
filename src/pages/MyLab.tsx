// My Lab: buy a lot on a planet with Science Coins, then build and decorate your own lab, block by block.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '../router';
import { useProgress, getProgress, spend, wallet, addOnce, addStars, DEFAULT_LOOK } from '../store/progress';
import { useLabs, getLabs, updateLab, addInv, takeInv, nextUid, setLabs, type Placed, type LabState } from '../store/labs';
import { PLOTS, plotById, ITEMS, itemById, BLOCK_COLORS, BLOCK_KINDS, WALLS, FLOORS, labResearch, STORY, MAX_STORIES, STORY_PRICE, floorOf, storiesOf, type Plot, type ItemCat } from '../data/labs';
import { bodyById } from '../data/universe';
import type { Cell, Ghost, LabProps } from '../three/LabBuilder';
import { soundFx } from '../utils/audio';
import { say } from '../utils/voice';
import { toast, VioletFace } from '../ui';
import { MissionsButton } from '../components/Missions';
import { TalkBar, autoConnect, openFriendLab, openOnline } from '../components/Online';
import { useMmo, useFamily, getFamily, getMmo, shareLab, unshareLab, goMyLab, leaveWorld, visitLab, invite, setHosting, labAllowed } from '../net/mmo';
import { useGameLock } from '../utils/fullscreen';

const LabBuilder = lazy(() => import('../three/LabBuilder'));
const today = () => new Date().toISOString().slice(0, 10);
const isBlock = (id: string) => id === 'block' || id === 'glass' || id === 'glow';
const dimsOf = (id: string, r: number) => { const it = itemById(id); const w = it?.w || 1, d = it?.d || 1; return r % 2 ? [d, w] : [w, d]; };

// what's under each floor square: how high you can build there, and whether something is in the way
function layout(lab: LabState, N: number, skip?: number, level = 0) {
  const top = Array.from({ length: N }, () => new Array(N).fill(level * STORY)); // (each floor starts at its own height)
  const blocked = Array.from({ length: N }, () => new Array(N).fill(false));
  for (const it of lab.items) {
    if (it.wall || it.u === skip || floorOf(it.y) !== level) continue;
    const info = itemById(it.id); const [w, d] = dimsOf(it.id, it.r);
    for (let x = it.x; x < it.x + w; x++) for (let z = it.z; z < it.z + d; z++) {
      if (x >= N || z >= N) continue;
      if (isBlock(it.id)) top[x][z] = Math.max(top[x][z], it.y + 1);
      else if (info?.flat) top[x][z] = Math.max(top[x][z], it.y);
      else if (info?.surface) top[x][z] = Math.max(top[x][z], it.y + info.surface);
      else blocked[x][z] = true;
    }
  }
  return { top, blocked };
}

export default function MyLab() {
  const p = useProgress();
  const [mounted, setMounted] = useState(false);
  const [plotId, setPlotId] = useState<string | null>(null);
  const [visitId, setVisitId] = useState<number | null>(null);
  const mmo = useMmo();
  // an invite or the friends list sent us to a friend's lab
  useEffect(() => { if (mmo.visit && mmo.visit.owner !== mmo.me?.id && mmo.visit.owner !== visitId) setVisitId(mmo.visit.owner); }, [mmo.visit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setMounted(true);
    const want = location.hash.slice(1);
    const v = /^visit-(\d+)$/.exec(want);
    if (v) { setVisitId(Number(v[1])); return; }
    const owned = getProgress().plots;
    if (want && owned.includes(want)) setPlotId(want);
    else if (owned.length && want !== 'realty') setPlotId(owned[0]);
  }, []);
  const plot = plotId ? plotById(plotId) : null;
  if (mounted && visitId) return <FriendLab id={visitId} onBack={() => { setVisitId(null); leaveWorld(); history.replaceState(null, '', p.plots[0] ? '#' + p.plots[0] : '#realty'); if (p.plots[0]) setPlotId(p.plots[0]); }} />;
  return (
    <>
      {mounted && plot && p.plots.includes(plot.id)
        ? <LabView plot={plot} onRealty={() => { setPlotId(null); history.replaceState(null, '', '#realty'); window.scrollTo(0, 0); }} onSwitch={(id) => { setPlotId(id); history.replaceState(null, '', '#' + id); }} />
        : <Realty onOpen={(id) => { setPlotId(id); history.replaceState(null, '', '#' + id); window.scrollTo(0, 0); }} />}
    </>
  );
}

// ---------------- Science Real Estate ----------------
const Realty: React.FC<{ onOpen: (id: string) => void }> = ({ onOpen }) => {
  const p = useProgress();
  const [buy, setBuy] = useState<Plot | null>(null);
  const w = wallet(p);
  const purchase = (pl: Plot) => {
    if (!spend(pl.price)) { toast(`You need ${pl.price - w} more Science Coins`, '🪙'); return; }
    addOnce('plots', pl.id);
    // every new lab comes with a starter kit
    const N = pl.size, mid = Math.floor(N / 2);
    const kit: Placed[] = [
      { u: nextUid(), id: 'table', x: mid - 1, z: 1, y: 0, r: 0 },
      { u: nextUid(), id: 'microscope', x: mid - 1, z: 1, y: 0.78, r: 0 },
      { u: nextUid(), id: 'plant', x: 0, z: 0, y: 0, r: 0 },
      { u: nextUid(), id: 'window', x: mid, z: 0, y: 0, r: 0, wall: 'back' },
    ];
    updateLab(pl.id, () => ({ wall: 'lilac', floor: 'wood', items: kit }));
    soundFx.playFanfare?.(); say('lab-buy');
    toast(`You own ${pl.name}! Time to build your lab.`, '🏡');
    setBuy(null); onOpen(pl.id);
  };
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-10 text-white">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="kicker">Science Real Estate</div>
          <h1 className="font-display text-4xl sm:text-6xl h-pop h-pop-sun leading-none mt-1">Build your own lab</h1>
          <p className="mt-3 text-white/80 max-w-2xl text-lg">Buy a lot on a planet with the Science Coins you earn, then build a lab that is all yours: science gear, furniture, building blocks and more.</p>
        </div>
        <div className="flex items-center gap-2">
          <MissionsButton />
          <div className="card px-4 py-2.5 text-center"><div className="font-display text-2xl tabular-nums">⭐ {w}</div><div className="text-[11px] text-white/70">Stars to spend</div></div>
        </div>
      </div>

      <FriendsLabs />
      {p.plots.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="text-white/70 font-semibold self-center mr-1">Your labs:</span>
          {p.plots.map((id) => { const pl = plotById(id)!; return <button key={id} className="btn btn-sun btn-sm" onClick={() => onOpen(id)}>{pl.emoji} {pl.name}</button>; })}
        </div>
      )}

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {PLOTS.map((pl) => {
          const own = p.plots.includes(pl.id);
          const planet = bodyById(pl.planet);
          return (
            <div key={pl.id} className="rounded-[26px] overflow-hidden bg-white text-grape shadow-[0_10px_0_#4b22b3,0_30px_60px_-25px_rgba(0,0,0,.8)] flex flex-col">
              <div className="relative h-36 grid place-items-center" style={{ background: `linear-gradient(180deg, ${pl.sky[0]}, ${pl.sky[1]})` }}>
                <div className="absolute bottom-0 inset-x-0 h-10" style={{ background: pl.ground, borderRadius: '50% 50% 0 0 / 30% 30% 0 0' }} />
                <div className="relative text-6xl drop-shadow-lg">{pl.emoji}</div>
                {own && <span className="absolute top-3 left-3 bg-mint text-grape font-display text-xs px-2.5 py-1 rounded-full">✓ Yours</span>}
                <span className="absolute top-3 right-3 bg-white/90 font-display text-xs px-2.5 py-1 rounded-full">{pl.size} × {pl.size} lab</span>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="text-xs font-display tracking-widest uppercase text-candy">{planet?.emoji} {planet?.name}</div>
                <h2 className="font-display text-2xl leading-tight mt-0.5">{pl.name}</h2>
                <p className="text-sm text-grape/75 mt-1 flex-1">{pl.blurb}</p>
                {pl.bonus > 0 && <p className="text-xs mt-2 font-semibold text-violet">🔬 +{pl.bonus} bonus discovery stars every day</p>}
                <div className="mt-3">
                  {own ? <button className="btn btn-mint w-full" onClick={() => onOpen(pl.id)}>🔨 Go to my lab</button>
                      : <button className={`btn w-full ${w >= pl.price ? 'btn-sun' : 'btn-white opacity-80'}`} onClick={() => (w >= pl.price ? setBuy(pl) : toast(`Earn ${pl.price - w} more Science Coins to buy this lot`, '🪙'))}>{w >= pl.price ? `🏡 Buy for 🪙 ${pl.price}` : `🪙 ${pl.price} · need ${pl.price - w} more`}</button>}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <section className="mt-14 grid md:grid-cols-[1.2fr_1fr] gap-6 items-start">
        <div>
          <h2 className="font-display text-3xl">How to earn Science Coins</h2>
          <div className="mt-4 grid sm:grid-cols-2 gap-3">
            {[
              ['🏝️', 'Space Explorers Story', 'Find crystals, answer quizzes and snap creatures', '/play/'],
              ['☄️', 'Planet challenges', 'Up to 8 stars every round of Meteor Dodge or Raindrop Rescue', '/galaxy/'],
              ['🧪', 'Potion Lab', 'Discover new reactions', '/lab/'],
              ['🎨', 'Coloring Book', '3 stars for every page you color', '/coloring/'],
              ['📜', 'Missions', 'Scientists around the galaxy have jobs for you', '/play/'],
              ['🔬', 'Your lab', 'Science gear makes discoveries (stars) every day', ''],
            ].map(([e, t, d, to]) => (
              <div key={t} className="card p-4"><div className="font-display text-lg">{e} {t}</div><p className="text-sm text-white/75 mt-1">{d}</p>{to && <Link to={to} className="text-sun text-sm underline mt-1 inline-block">Go</Link>}</div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-display text-2xl">🚪 Visiting friends’ labs</h2>
          <p className="mt-2 text-white/80">Coming soon: visit your friends’ labs, show off what you built and team up on experiments for bonus stars. Start building now so your lab is ready!</p>
          <p className="mt-3 text-xs text-white/60">Spending stars never lowers your rank. Your rank counts every star you have ever earned. Everything is saved on this device only.</p>
        </div>
      </section>

      {buy && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-night/70 backdrop-blur-sm p-4" onClick={() => setBuy(null)}>
          <div className="pop-in card-solid p-6 max-w-sm w-full text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-6xl">{buy.emoji}</div>
            <h2 className="font-display text-2xl mt-2">Buy {buy.name}?</h2>
            <p className="mt-2 text-grape/75">It costs <b>⭐ {buy.price}</b>. You will have ⭐ {w - buy.price} left. Your lab comes with a table, a microscope, a plant and a window.</p>
            <div className="mt-5 flex gap-2"><button className="btn btn-white flex-1" onClick={() => setBuy(null)}>Not yet</button><button className="btn btn-sun flex-1" onClick={() => purchase(buy)}>🏡 Buy it!</button></div>
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------- inside your lab ----------------
type Tab = ItemCat | 'styles' | 'mine';
const SHOP_TABS: ItemCat[] = ['science', 'furniture', 'bedroom', 'kitchen', 'garden', 'fun', 'decor', 'brand'];
const TABS: { id: Tab; label: string }[] = [
  { id: 'science', label: '🔬 Science' }, { id: 'furniture', label: '🛋️ Living' }, { id: 'bedroom', label: '🛏️ Bedroom' }, { id: 'kitchen', label: '🍳 Kitchen' },
  { id: 'garden', label: '🌷 Garden' }, { id: 'fun', label: '🕹️ Fun' }, { id: 'decor', label: '🖼️ Walls' },
  ...(ITEMS.some((i) => i.sponsor) ? [{ id: 'brand' as Tab, label: '⭐ Brands' }] : []), { id: 'blocks', label: '🧱 Blocks' }, { id: 'styles', label: '🎨 Paint' }, { id: 'mine', label: '📦 My stuff' },
];

const LabView: React.FC<{ plot: Plot; onRealty: () => void; onSwitch: (id: string) => void }> = ({ plot, onRealty, onSwitch }) => {
  useGameLock(); // the lab fills the screen: nothing to scroll or zoom while building
  const p = useProgress();
  const labs = useLabs();
  const lab = labs.labs[plot.id] || { wall: 'lilac', floor: 'wood', items: [] };
  const N = plot.size;
  const look = p.look || DEFAULT_LOOK;
  const [mode, setMode] = useState<'build' | 'explore'>('build');
  const [tab, setTab] = useState<Tab>('science');
  const [hand, setHand] = useState<string | null>(null); // the item you're about to place
  const [color, setColor] = useState(BLOCK_COLORS[6]);
  const [rot, setRot] = useState(0);
  const [hover, setHover] = useState<Cell | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [fact, setFact] = useState<{ name: string; text: string } | null>(null);
  const walkTarget = useRef<{ x: number; y: number; z: number } | null>(null);
  const hop = useRef(0);
  const w = wallet(p);
  // upstairs: which floor you're on, and how many your home has
  const stories = storiesOf(lab, labs.stories?.[plot.id] || 1);
  const [level, setLevel] = useState(0);
  const base = level * STORY;
  const goFloor = (k: number) => { setLevel(k); setHand(null); setSelected(null); soundFx.playWhoosh?.(); if (mode === 'explore') walkTarget.current = { x: 0.5, y: k * STORY, z: N / 2 - 1.5 }; };
  const addStory = () => {
    const price = STORY_PRICE[stories] || 0; if (stories >= MAX_STORIES) return;
    if (!spend(price)) { toast(`You need ${price - wallet(getProgress())} more Science Coins to build another floor`, '🪙'); return; }
    setLabs((L) => ({ stories: { ...(L.stories || {}), [plot.id]: stories + 1 } })); soundFx.playFanfare?.();
    toast(`You built floor ${stories + 1}! Head upstairs and decorate it.`, '🏠'); goFloor(stories);
  };
  const research = labResearch(lab, plot);
  const canCollect = research > 0 && lab.collected !== today();

  // the ghost of the thing in your hand
  const ghostAt = (hover: Cell | null): Ghost => {
    if (!hand || !hover || mode !== 'build') return null;
    const info = itemById(hand); const wallItem = !!info?.wall;
    if (wallItem) {
      if (!hover.wall) return null;
      const iw = info!.w; const x = Math.min(hover.x, N - iw);
      const clash = lab.items.some((it) => it.wall === hover.wall && floorOf(it.y) === level && it.x < x + iw && x < it.x + (itemById(it.id)?.w || 1));
      return { id: hand, x, z: 0, y: base, r: 0, wall: hover.wall, ok: !clash };
    }
    if (hover.wall) return null;
    const [iw, id] = dimsOf(hand, rot);
    const x = Math.min(hover.x, N - iw), z = Math.min(hover.z, N - id);
    const { top, blocked } = layout(lab, N, undefined, level);
    let y = base, flat = true, free = true; const first = top[x][z];
    for (let i = x; i < x + iw; i++) for (let k = z; k < z + id; k++) { y = Math.max(y, top[i][k]); if (top[i][k] !== first) flat = false; if (blocked[i][k]) free = false; }
    return { id: hand, x, z, y, r: rot, c: isBlock(hand) || hand === 'beanbag' || hand === 'rug' ? color : undefined, ok: free && flat && y - base < (level < stories - 1 ? 4 : 6) };
  };
  const ghost = useMemo(() => ghostAt(hover), [hand, hover, rot, lab, N, mode, color, level, stories]); // eslint-disable-line react-hooks/exhaustive-deps

  // place where you tapped (phones have no hover, so work it out from the tap itself)
  const place = (c: Cell | null) => {
    const ghost = ghostAt(c || hover);
    if (!ghost) return;
    if (!ghost.ok) { soundFx.playDrip?.(); toast(ghost.wall ? 'Something is already on the wall there' : 'That spot is taken or not flat', '🚧'); return; }
    const info = itemById(ghost.id);
    if (!isBlock(ghost.id)) {
      if (!takeInv(ghost.id)) {
        if (!info || info.reward) return;
        if (!spend(info.price)) { toast(`You need ${info.price - wallet(getProgress())} more Science Coins for the ${info.name}`, '🪙'); return; }
      }
    }
    const it: Placed = { u: nextUid(), id: ghost.id, x: ghost.x, z: ghost.z, y: ghost.y, r: ghost.r, ...(ghost.c ? { c: ghost.c } : {}), ...(ghost.wall ? { wall: ghost.wall } : {}) };
    updateLab(plot.id, (l) => ({ items: [...l.items, it] }));
    soundFx.playPop?.(isBlock(ghost.id) ? 1.4 : 1);
    if (!isBlock(ghost.id)) setHand(null); // blocks stay in your hand so you can keep building
  };
  // things sitting on top of this one?
  const holdsUp = (it: Placed) => {
    if (it.wall) return false;
    const info = itemById(it.id); const h = isBlock(it.id) ? 1 : info?.surface; if (!h) return false;
    const [iw, id] = dimsOf(it.id, it.r);
    return lab.items.some((o) => o.u !== it.u && !o.wall && floorOf(o.y) === floorOf(it.y) && o.y >= it.y + h - 0.01 && (() => { const [ow, od] = dimsOf(o.id, o.r); return o.x < it.x + iw && it.x < o.x + ow && o.z < it.z + id && it.z < o.z + od; })());
  };
  const remove = (it: Placed, toHand = false) => {
    if (holdsUp(it)) { toast('Take the things on top off first', '🧱'); return; }
    updateLab(plot.id, (l) => ({ items: l.items.filter((x) => x.u !== it.u) }));
    if (!isBlock(it.id)) addInv(it.id);
    setSelected(null); soundFx.playWhoosh?.();
    if (toHand) { setHand(it.id); setRot(it.r); if (it.c) setColor(it.c); }
  };
  const turn = (it: Placed) => {
    if (it.wall) return;
    const r = (it.r + 1) % 4; const [iw, id] = dimsOf(it.id, r);
    if (it.x + iw > N || it.z + id > N) { toast('No room to turn it here', '↪️'); return; }
    const { blocked } = layout({ ...lab, items: lab.items.filter((x) => x.u !== it.u) }, N, undefined, floorOf(it.y));
    for (let i = it.x; i < it.x + iw; i++) for (let k = it.z; k < it.z + id; k++) if (blocked[i][k]) { toast('Something is in the way', '↪️'); return; }
    updateLab(plot.id, (l) => ({ items: l.items.map((x) => (x.u === it.u ? { ...x, r } : x)) })); soundFx.playPop?.(1.2);
  };

  // Toca Boca style: press on anything and drag it somewhere new (let go where it can't fit and it hops back)
  const drag = useRef<{ it: Placed; x: number; y: number; on: boolean } | null>(null);
  const hoverRef = useRef(hover); hoverRef.current = hover;
  const ghostAtRef = useRef(ghostAt); ghostAtRef.current = ghostAt;
  const holdsUpRef = useRef(holdsUp); holdsUpRef.current = holdsUp;
  const grab = (it: Placed, e: PointerEvent) => { drag.current = { it, x: e.clientX, y: e.clientY, on: false }; };
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current; if (!d || d.on || Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
      if (holdsUpRef.current(d.it)) { drag.current = null; toast('Take the things on top off first', '🧱'); return; }
      d.on = true; // pick it up
      updateLab(plot.id, (l) => ({ items: l.items.filter((x) => x.u !== d.it.u) }));
      setHand(d.it.id); setRot(d.it.r); if (d.it.c) setColor(d.it.c); setSelected(null); soundFx.playPop?.(1.3);
    };
    const up = () => {
      const d = drag.current; drag.current = null; if (!d?.on) return;
      const g = ghostAtRef.current(hoverRef.current), ok = !!g && g.ok;
      const { wall: _w, ...rest } = d.it; void _w; // eslint-disable-line @typescript-eslint/no-unused-vars
      const back: Placed = ok ? { ...rest, x: g!.x, z: g!.z, y: g!.y, r: g!.r, ...(g!.wall ? { wall: g!.wall } : {}) } : d.it;
      updateLab(plot.id, (l) => ({ items: [...l.items, back] }));
      setHand(null); setSelected(back.u); soundFx.playPop?.(ok ? 1 : 0.7);
      if (!ok) toast('No room there, so it hopped back', '↩️');
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  }, [plot.id]);

  const onCell = (c: Cell) => {
    if (mode === 'explore') {
      if (c.wall) return;
      const { top, blocked } = layout(lab, N, undefined, level);
      if (blocked[c.x][c.z]) return;
      walkTarget.current = { x: -N / 2 + c.x + 0.5, y: top[c.x][c.z], z: -N / 2 + c.z + 0.5 };
      return;
    }
    if (hand) place(c); else setSelected(null);
  };
  const onItem = (it: Placed, c: Cell) => {
    if (mode === 'explore') {
      const info = itemById(it.id);
      if (it.id === 'trampoline') { hop.current++; soundFx.playBubble?.(); }
      else if (it.id === 'robot' || it.id === 'arcade') soundFx.playZap?.();
      else soundFx.playChime?.();
      if (info?.fact) setFact({ name: info.name, text: info.fact });
      return;
    }
    if (hand) { place(c); return; }
    setSelected(it.u); soundFx.playHover?.();
  };
  const collect = () => {
    if (!canCollect) return;
    updateLab(plot.id, () => ({ collected: today() }));
    addStars(research); soundFx.playFanfare?.(); say('lab-collect');
    toast(`Your lab made ${research} discoveries today! +${research} Science Coins`, '🔬');
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'r' || e.key === 'R') { if (hand) setRot((r) => (r + 1) % 4); else if (selected) { const it = lab.items.find((x) => x.u === selected); if (it) turn(it); } }
      if (e.key === 'Escape') { setHand(null); setSelected(null); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected) { const it = lab.items.find((x) => x.u === selected); if (it) remove(it); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  useEffect(() => { say('mylab-hi', { polite: true }); }, []);

  const sel = selected ? lab.items.find((x) => x.u === selected) : null;
  const selInfo = sel ? itemById(sel.id) : null;
  const pick = (id: string) => { setHand(hand === id ? null : id); setSelected(null); setRot(0); soundFx.playHover?.(); };
  const owned = Object.entries(labs.inv).filter(([, n]) => n > 0);
  const buyStyle = (kind: 'wall' | 'floor', s: { id: string; price: number }) => {
    const key = `${kind}:${s.id}`;
    if (s.price > 0 && !labs.styles.includes(key)) {
      if (!spend(s.price)) { toast(`You need ${s.price - w} more Science Coins`, '🪙'); return; }
      setLabs((L) => ({ styles: [...L.styles, key] }));
    }
    updateLab(plot.id, () => (kind === 'wall' ? { wall: s.id } : { floor: s.id })); soundFx.playPop?.(1.1);
  };

  // online: friends can stand in your shared lab with you
  const mmo = useMmo(), fam = useFamily();
  const shared = !!fam && mmo.sharedLabs.includes(plot.id);
  useEffect(() => { autoConnect(); }, []);
  useEffect(() => { if (shared && mmo.status === 'online') goMyLab(plot.id); return () => { if (shared) leaveWorld(); }; }, [shared, mmo.status, plot.id]);
  // homes are private: when I leave (or switch homes) the door closes and visiting friends head home
  useEffect(() => { const pid = plot.id; return () => { setHosting(null); waiting.clear(); if (getMmo().sharedLabs.includes(pid)) unshareLab(pid); }; }, [plot.id]);
  // invites wait until I'm standing in my open home, then go out to each friend's 📱
  const here = mmo.world?.w === 'lab' && mmo.world.key === `lab:${mmo.me?.id}:${plot.id}`;
  useEffect(() => { if (!here) return; for (const id of waiting) invite(id); waiting.clear(); }, [here]);
  useEffect(() => { if (!shared) return; const t = setTimeout(() => shareLab(plot.id, lab), 1500); return () => clearTimeout(t); }, [lab, shared]); // eslint-disable-line react-hooks/exhaustive-deps
  const sceneProps: LabProps = { plot, lab, look, mode, ghost, selected, onHover: setHover, onCell, onItem, walkTarget, hop, online: shared && mmo.world?.w === 'lab', level, stories, onItemDown: mode === 'build' && !hand ? grab : undefined };
  return (
    <>
      <section data-game className="relative h-[100svh] min-h-[640px] w-full overflow-hidden select-none" style={{ background: `linear-gradient(180deg, ${plot.sky[0]}, ${plot.sky[1]})` }} aria-label="Your 3D lab">
        <div className="absolute inset-0"><Suspense fallback={<div className="absolute inset-0 grid place-items-center font-display text-2xl text-white">Unlocking your lab…</div>}><LabBuilder {...sceneProps} /></Suspense></div>

        {/* top bar */}
        <div className="absolute top-[68px] sm:top-[80px] inset-x-0 px-3 sm:px-5 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <div className="bg-white/95 text-grape rounded-2xl px-3 py-2 shadow-[0_4px_0_rgba(0,0,0,.2)]">
              <div className="text-[10px] font-display tracking-widest uppercase text-candy">{look.name}’s lab</div>
              {p.plots.length > 1
                ? <select value={plot.id} onChange={(e) => onSwitch(e.target.value)} className="font-display text-lg bg-transparent outline-none">{p.plots.map((id) => <option key={id} value={id}>{plotById(id)!.emoji} {plotById(id)!.name}</option>)}</select>
                : <div className="font-display text-lg leading-tight">{plot.emoji} {plot.name}</div>}
            </div>
            <button className="btn btn-white btn-sm" onClick={onRealty} title="Buy land">🏡<span className="hidden sm:inline"> Buy land</span></button>
            <MissionsButton />
            <InviteButton plotId={plot.id} lab={lab} />
            <div className="flex bg-white/95 rounded-2xl p-1 shadow-[0_4px_0_rgba(0,0,0,.2)]">
              {(['build', 'explore'] as const).map((m) => (
                <button key={m} onClick={() => { setMode(m); setHand(null); setSelected(null); setFact(null); soundFx.playWhoosh?.(); }} className={`px-3 sm:px-4 py-1.5 rounded-xl font-display text-sm ${mode === m ? 'bg-violet text-white' : 'text-grape'}`}>{m === 'build' ? '🔨 Build' : '🚶 Explore'}</button>
              ))}
            </div>
            <FloorPicker level={level} stories={stories} onPick={goFloor} onAdd={stories < MAX_STORIES && mode === 'build' ? addStory : undefined} price={STORY_PRICE[stories]} />
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            {research > 0 && <button onClick={collect} disabled={!canCollect} className={`rounded-2xl px-3 py-2 font-display text-sm shadow-[0_4px_0_rgba(0,0,0,.2)] ${canCollect ? 'bg-mint text-grape animate-bounce' : 'bg-white/80 text-grape/60'}`}>🔬 {canCollect ? <>Collect {research}<span className="hidden sm:inline"> discoveries</span></> : <>Tomorrow<span className="hidden sm:inline">: more discoveries</span></>}</button>}
            <div className="bg-white/95 text-grape rounded-2xl px-3 py-2 font-display text-lg tabular-nums shadow-[0_4px_0_rgba(0,0,0,.2)]">⭐ {w}</div>
          </div>
        </div>


        {/* the selected thing */}
        {mode === 'build' && sel && selInfo && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[210px] sm:bottom-[200px] pop-in bg-white text-grape rounded-2xl p-2 flex items-center gap-2 shadow-[0_6px_0_rgba(0,0,0,.2)]">
            <span className="font-display px-2">{selInfo.emoji} {selInfo.name}</span>
            {!sel.wall && <button className="btn btn-sky btn-sm" onClick={() => turn(sel)}>↪️ Turn</button>}
            <button className="btn btn-sun btn-sm" onClick={() => remove(sel, true)}>✋ Move</button>
            <button className="btn btn-white btn-sm" onClick={() => remove(sel)}>{isBlock(sel.id) ? '🗑️ Remove' : '📦 Put away'}</button>
          </div>
        )}
        {mode === 'build' && !hand && !sel && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[210px] sm:bottom-[200px] bg-white/85 text-grape rounded-2xl px-3 py-1.5 text-xs font-semibold pointer-events-none">✋ Press and drag anything to move it · tap it to turn or put it away</div>
        )}
        {mode === 'build' && hand && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[210px] sm:bottom-[200px] bg-white/95 text-grape rounded-2xl px-3 py-2 flex items-center gap-2 text-sm shadow-[0_6px_0_rgba(0,0,0,.2)]">
            <span>Tap the {itemById(hand)?.wall ? 'wall' : 'floor'} to place {itemById(hand)?.name || 'a block'}</span>
            {!itemById(hand)?.wall && <button className="btn btn-sky btn-sm" onClick={() => setRot((r) => (r + 1) % 4)}>↪️ Turn</button>}
            <button className="btn btn-white btn-sm" onClick={() => setHand(null)}>✖</button>
          </div>
        )}

        {/* the catalog */}
        {mode === 'build' && (
          <div className="absolute inset-x-0 bottom-0 p-2 sm:p-3">
            <div className="max-w-5xl mx-auto bg-white/95 text-grape rounded-[22px] p-2.5 shadow-[0_8px_0_rgba(0,0,0,.2)]">
              <div className="flex gap-1.5 overflow-x-auto pb-1.5">
                {TABS.map((t) => <button key={t.id} onClick={() => { setTab(t.id); soundFx.playHover?.(); }} className={`shrink-0 rounded-xl px-3 py-1.5 text-sm font-display ${tab === t.id ? 'bg-violet text-white' : 'bg-[#f1ebff]'}`}>{t.label}</button>)}
              </div>
              <div className="flex gap-2 overflow-x-auto pt-1 pb-1 min-h-[96px]">
                {SHOP_TABS.includes(tab as ItemCat) && ITEMS.filter((i) => i.cat === tab && (!i.reward || (labs.inv[i.id] || 0) > 0)).map((i) => {
                  const have = labs.inv[i.id] || 0;
                  return (
                    <button key={i.id} onClick={() => pick(i.id)} className={`shrink-0 w-[92px] rounded-2xl p-2 text-center transition ${hand === i.id ? 'bg-sun shadow-[0_4px_0_#c98a00]' : 'bg-[#f6f2ff] hover:bg-[#ece4ff]'}`}>
                      <div className="text-3xl leading-none">{i.emoji}</div>
                      <div className="text-[11px] font-display leading-tight mt-1 h-7 grid place-items-center">{i.name}</div>
                      <div className="text-[11px] font-semibold">{have ? `📦 ${have}` : i.reward ? '🏅 Reward' : `🪙 ${i.price}`}</div>
                      {i.research ? <div className="text-[10px] text-violet font-semibold">🔬 +{i.research}/day</div> : null}
                      {i.sponsor ? <div className="text-[10px] text-grape/70 font-semibold">Sponsored · {i.sponsor}</div> : null}
                    </button>
                  );
                })}
                {tab === 'blocks' && (<>
                  {BLOCK_KINDS.map((b) => <button key={b.id} onClick={() => pick(b.id)} className={`shrink-0 w-[84px] rounded-2xl p-2 text-center ${hand === b.id ? 'bg-sun shadow-[0_4px_0_#c98a00]' : 'bg-[#f6f2ff]'}`}><div className="text-3xl">{b.emoji}</div><div className="text-[11px] font-display mt-1">{b.name}</div><div className="text-[11px] font-semibold text-mint">Free</div></button>)}
                  <div className="shrink-0 grid grid-cols-6 gap-1.5 content-center px-1">
                    {BLOCK_COLORS.map((c) => <button key={c} aria-label={`Block color ${c}`} onClick={() => { setColor(c); if (!hand || !isBlock(hand)) setHand('block'); }} className={`w-8 h-8 rounded-lg ${color === c ? 'ring-4 ring-violet' : 'ring-2 ring-[#e3d9ff]'}`} style={{ background: c }} />)}
                  </div>
                  <p className="shrink-0 self-center text-xs text-grape/70 max-w-[180px]">Blocks are free! Stack them to build towers, tables and walls. Glow blocks light up.</p>
                </>)}
                {tab === 'styles' && (<>
                  <div className="shrink-0 self-center font-display text-sm px-1">Walls</div>
                  {WALLS.map((s) => { const own = s.price === 0 || labs.styles.includes(`wall:${s.id}`); return <button key={s.id} onClick={() => buyStyle('wall', s)} className={`shrink-0 w-16 rounded-2xl p-1.5 text-center ${lab.wall === s.id ? 'ring-4 ring-sun' : ''}`}><div className="h-10 rounded-xl" style={{ background: s.color }} /><div className="text-[10px] font-semibold mt-1">{own ? s.id : `🪙 ${s.price}`}</div></button>; })}
                  <div className="shrink-0 self-center font-display text-sm px-1 ml-2">Floor</div>
                  {FLOORS.map((s) => { const own = s.price === 0 || labs.styles.includes(`floor:${s.id}`); return <button key={s.id} onClick={() => buyStyle('floor', s)} className={`shrink-0 w-16 rounded-2xl p-1.5 text-center ${lab.floor === s.id ? 'ring-4 ring-sun' : ''}`}><div className="h-10 rounded-xl" style={{ background: s.color }} /><div className="text-[10px] font-semibold mt-1">{own ? s.id : `🪙 ${s.price}`}</div></button>; })}
                </>)}
                {tab === 'mine' && (owned.length ? owned.map(([id, n]) => { const i = itemById(id)!; return (
                  <button key={id} onClick={() => pick(id)} className={`shrink-0 w-[92px] rounded-2xl p-2 text-center ${hand === id ? 'bg-sun' : 'bg-[#f6f2ff]'}`}><div className="text-3xl">{i.emoji}</div><div className="text-[11px] font-display mt-1">{i.name}</div><div className="text-[11px] font-semibold">📦 {n}</div></button>
                ); }) : <p className="self-center text-sm text-grape/70 px-2">Things you put away go here. Place them again for free.</p>)}
              </div>
            </div>
          </div>
        )}

        <TalkBar className="absolute z-10 left-3 sm:left-5 bottom-24" />
        {mode === 'explore' && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(92vw,520px)]">
            {fact ? (
              <button onClick={() => setFact(null)} className="pop-in w-full text-left flex items-center gap-3 bg-white text-grape rounded-3xl px-4 py-3 shadow-[0_6px_0_#d9c9ff]">
                <VioletFace size={44} /><span><span className="block font-display text-[11px] tracking-widest text-candy uppercase">{fact.name}</span><span className="font-semibold leading-snug">{fact.text}</span></span>
              </button>
            ) : <div className="bg-white/90 text-grape rounded-2xl px-4 py-2 text-sm text-center">Tap the floor to walk. Tap your science gear to learn something cool!</div>}
          </div>
        )}
      </section>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-white">
        <h1 className="font-display text-3xl sm:text-4xl">Build your own science lab</h1>
        <p className="mt-3 text-white/80 text-lg">Every Science with Violet explorer can buy a lot on a planet and build a lab of their own. Place microscopes, telescopes, Tesla coils, fish tanks and robots, then decorate with posters, rugs, couches and free building blocks. Science gear makes discoveries every day that turn into Science Coins, so the more you build, the more you earn.</p>
        <p className="mt-3 text-white/60 text-sm">Your lab is saved on this device. If a grown-up turns on online play, you can invite your friends to visit your homes. Homes are private: friends can only come in when you invite them. There are no accounts, no free chat and no ads.</p>
      </section>
    </>
  );
};

// ---------------- the floors of a home ----------------
const FloorPicker: React.FC<{ level: number; stories: number; onPick: (k: number) => void; onAdd?: () => void; price?: number }> = ({ level, stories, onPick, onAdd, price }) => {
  if (stories < 2 && !onAdd) return null;
  return (
    <div className="flex items-center bg-white/95 rounded-2xl p-1 shadow-[0_4px_0_rgba(0,0,0,.2)] pointer-events-auto" role="group" aria-label="Floors">
      <span className="px-1.5 text-xs font-display text-grape/70">Floor</span>
      {Array.from({ length: stories }, (_, k) => (
        <button key={k} onClick={() => onPick(k)} aria-pressed={level === k} className={`min-w-9 px-2.5 py-1.5 rounded-xl font-display text-sm ${level === k ? 'bg-violet text-white' : 'text-grape'}`}>{k === 0 ? '1' : k === 1 ? '⬆ 2' : '⬆ 3'}</button>
      ))}
      {onAdd && <button onClick={onAdd} className="ml-1 px-2.5 py-1.5 rounded-xl bg-sun text-grape font-display text-xs whitespace-nowrap" title="Build another floor">➕ Floor · 🪙 {price}</button>}
    </div>
  );
};

// ---------------- online: homes are private; invite friends in, visit when a friend invites you ----------------
const waiting = new Set<number>(); // friends to invite as soon as my door is open
const InviteButton: React.FC<{ plotId: string; lab: LabState }> = ({ plotId, lab }) => {
  const mmo = useMmo(), fam = useFamily();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<number[]>([]);
  if (!fam || mmo.status !== 'online') return null;
  const on = mmo.sharedLabs.includes(plotId);
  const here = mmo.world?.w === 'lab' && mmo.world.key === `lab:${mmo.me?.id}:${plotId}`;
  const ask = (id: number, nick: string) => {
    setHosting(plotId);
    if (here) invite(id); else { waiting.add(id); if (!on) shareLab(plotId, lab); }
    setSent((s) => [...s, id]); soundFx.playChime?.(1.3);
    toast(`Invite sent to ${nick}'s 📱 phone!`, '💌');
  };
  const friends = [...mmo.friends].sort((x, y) => Number(y.on) - Number(x.on));
  return (
    <div className="relative pointer-events-auto">
      <button className={`btn btn-sm ${on ? 'btn-mint' : 'btn-sun'}`} onClick={() => setOpen((o) => !o)} aria-label="Invite friends to my home">💌 Invite<span className="hidden sm:inline"> friends</span></button>
      {open && (
        <div className="pop-in absolute right-0 top-12 z-30 w-[min(86vw,300px)] rounded-2xl bg-white text-grape p-3 shadow-[0_8px_0_#d9c9ff]">
          <div className="font-display text-lg leading-tight">💌 Invite a friend over</div>
          <p className="text-[11px] text-grape/60">Your home is private. Only friends you invite can come in, and only while you're home.</p>
          <div className="mt-2 flex flex-col gap-1.5 max-h-[40svh] overflow-y-auto">
            {friends.length === 0 && <div className="text-sm">Make some friends first! Tap another explorer and ask “Be friends?”</div>}
            {friends.map((f) => (
              <div key={f.id} className="flex items-center gap-2 rounded-xl bg-[#f6f2ff] px-2 py-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${f.on ? 'bg-mint' : 'bg-grape/25'}`} />
                <span className="flex-1 font-semibold text-sm">{f.nick}</span>
                {!f.on ? <span className="text-[11px] text-grape/50">offline</span>
                  : sent.includes(f.id) ? <span className="text-[12px] text-grape/60">Sent ✓</span>
                  : <button className="btn btn-sun btn-sm" onClick={() => ask(f.id, f.nick)}>Invite</button>}
              </div>
            ))}
          </div>
          {on && <button className="mt-2 text-xs underline" onClick={() => { unshareLab(plotId); setHosting(null); setSent([]); setOpen(false); toast('Door closed. Your home is private.', '🔒'); }}>🔒 Close my door</button>}
        </div>
      )}
    </div>
  );
};

const FriendsLabs: React.FC = () => {
  const mmo = useMmo(), fam = useFamily();
  useEffect(() => { autoConnect(); }, []);
  if (!fam) return null;
  const labs = mmo.friends.filter((f) => (f.lab || f.labs?.length) && labAllowed(f.id));
  return (
    <div className="mt-6 card p-4 flex flex-wrap items-center gap-2">
      <span className="font-display text-lg mr-1">🤝 Friends’ homes</span>
      {mmo.status !== 'online' ? <span className="text-white/70 text-sm">Go online to visit your friends’ homes.</span>
        : labs.length ? labs.map((f) => <button key={f.id} className="btn btn-sky btn-sm" onClick={() => openFriendLab(f.id)}>🏡 {f.nick}</button>)
        : <span className="text-white/70 text-sm">Homes are private. When a friend invites you over, it shows up in your 📱 phone.</span>}
      <button className="btn btn-white btn-sm ml-auto" onClick={() => openOnline('friends')}>🌍 Friends</button>
    </div>
  );
};

const FriendLab: React.FC<{ id: number; onBack: () => void }> = ({ id, onBack }) => {
  useGameLock();
  const mmo = useMmo(), p = useProgress();
  const look = p.look || DEFAULT_LOOK;
  const walkTarget = useRef<{ x: number; y: number; z: number } | null>(null);
  const hop = useRef(0);
  const [fact, setFact] = useState<{ name: string; text: string } | null>(null);
  const [level, setLevel] = useState(0);
  useEffect(() => { autoConnect(); }, []);
  const ok = labAllowed(id);
  useEffect(() => { if (ok && mmo.status === 'online' && (!mmo.visit || mmo.visit.owner !== id)) visitLab(id); }, [mmo.status, id, ok]); // eslint-disable-line react-hooks/exhaustive-deps
  const v = mmo.visit && mmo.visit.owner === id ? mmo.visit : null;
  const plot = v ? plotById(v.plot) : undefined;
  const lab = (v?.lab || { wall: 'lilac', floor: 'wood', items: [] }) as LabState;
  if (!v || !plot) return (
    <section className="relative h-[100svh] min-h-[560px] grid place-items-center text-center text-white bg-gradient-to-b from-[#2a1166] to-night">
      <div><div className="text-6xl bob">{ok ? '🏡' : '🔒'}</div><div className="font-display text-2xl mt-3">{!getFamily() ? 'Online play is off on this device.' : mmo.status !== 'online' ? 'Connecting to Planet Violet…' : !ok ? 'This home is private.' : 'Flying to your friend’s home…'}</div>
        {getFamily() && mmo.status === 'online' && !ok && <p className="mt-2 text-white/80">Ask your friend to invite you. Invites show up in your 📱 phone.</p>}
        <button className="btn btn-white mt-5" onClick={onBack}>← My labs</button></div>
    </section>
  );
  const N = plot.size;
  const stories = storiesOf(lab);
  const sceneProps: LabProps = {
    plot, lab, look, mode: 'explore', ghost: null, selected: null, onHover: () => {}, hop, walkTarget, online: mmo.world?.w === 'lab', level: Math.min(level, stories - 1), stories,
    onCell: (c) => { if (c.wall) return; const { top, blocked } = layout(lab, N, undefined, level); if (blocked[c.x]?.[c.z]) return; walkTarget.current = { x: -N / 2 + c.x + 0.5, y: top[c.x][c.z], z: -N / 2 + c.z + 0.5 }; },
    onItem: (it) => { const info = itemById(it.id); if (it.id === 'trampoline') { hop.current++; soundFx.playBubble?.(); } else soundFx.playChime?.(); if (info?.fact) setFact({ name: info.name, text: info.fact }); },
  };
  return (
    <section data-game className="relative h-[100svh] min-h-[640px] w-full overflow-hidden select-none" style={{ background: `linear-gradient(180deg, ${plot.sky[0]}, ${plot.sky[1]})` }} aria-label="A friend's 3D lab">
      <div className="absolute inset-0"><Suspense fallback={<div className="absolute inset-0 grid place-items-center font-display text-2xl text-white">Opening the door…</div>}><LabBuilder {...sceneProps} /></Suspense></div>
      <div className="absolute top-[68px] sm:top-[80px] inset-x-0 px-3 sm:px-5 flex flex-wrap items-start gap-2">
        <div className="bg-white/95 text-grape rounded-2xl px-3 py-2 shadow-[0_4px_0_rgba(0,0,0,.2)]">
          <div className="text-[10px] font-display tracking-widest uppercase text-candy">Visiting</div>
          <div className="font-display text-lg leading-tight">{v.nick}’s lab · {plot.emoji} {plot.name}</div>
        </div>
        <button className="btn btn-white btn-sm" onClick={onBack}>← My labs</button>
        <FloorPicker level={Math.min(level, stories - 1)} stories={stories} onPick={(k) => { setLevel(k); walkTarget.current = { x: 0.5, y: k * STORY, z: N / 2 - 1.5 }; soundFx.playWhoosh?.(); }} />
        {(v.plots?.length || 0) > 1 && <div className="flex flex-wrap gap-1.5">{v.plots!.map((pid) => { const pp = plotById(pid); return pp ? <button key={pid} className={`btn btn-sm ${pid === v.plot ? 'btn-sun' : 'btn-white'}`} onClick={() => visitLab(id, pid)}>{pp.emoji} {pp.name}</button> : null; })}</div>}
      </div>
      <TalkBar className="absolute z-10 left-3 sm:left-5 bottom-24" />
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(92vw,520px)]">
        {fact ? (
          <button onClick={() => setFact(null)} className="pop-in w-full text-left flex items-center gap-3 bg-white text-grape rounded-3xl px-4 py-3 shadow-[0_6px_0_#d9c9ff]">
            <VioletFace size={44} /><span><span className="block font-display text-[11px] tracking-widest text-candy uppercase">{fact.name}</span><span className="font-semibold leading-snug">{fact.text}</span></span>
          </button>
        ) : <div className="bg-white/90 text-grape rounded-2xl px-4 py-2 text-sm text-center">Tap the floor to walk around your friend’s lab. Tap their science gear to learn something!</div>}
      </div>
    </section>
  );
};
