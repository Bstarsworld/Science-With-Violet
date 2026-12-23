// Science Island: make your scientist, then explore the island in story mode. The 3D loads after the page shows.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '../router';
import { useProgress, setProgress, addOnce, addStars, DEFAULT_LOOK, rankOf, getProgress, type Look } from '../store/progress';
const getProgressPhotos = () => getProgress().photos;
import { ZONES, itemId, TOTAL_ITEMS, isLocked, LOCKS, SKINS, HAIRS, COATS, SHIRTS, GOGGLES, HATS, PETS, EYES, PANTS, SHOES, HAT_COLORS, HAIR_GROUPS, HAIR_NAMES, BOY_HAIR, GIRL_HAIR, PRESETS, sillyName, type Zone } from '../data/island';
import { bySlug } from '../data/videos';
import type { Input, GameEvents } from '../three/Island';
import { soundFx } from '../utils/audio';
import { toast, RankBar, VioletFace } from '../ui';
import { CREATURES } from '../data/galaxy';
import { Journal, savePhoto } from '../components/Journal';
import { say } from '../utils/voice';
import { NPCS, npcById, npcStatus, currentFor } from '../data/missions';
import { useLabs } from '../store/labs';
import { openNpc, MissionsButton, NpcFace } from '../components/Missions';
import { TalkBar, autoConnect } from '../components/Online';
import { useMmo, enterWorld, leaveWorld, setLook as sendLook } from '../net/mmo';
import { useGameLock } from '../utils/fullscreen';

const IslandGame = lazy(() => import('../three/Island'));
const CreatorStage = lazy(() => import('../three/Island').then((m) => ({ default: m.CreatorStage })));

type Mode = 'creator' | 'game';

export default function Play() {
  const p = useProgress();
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<Mode>('creator');
  useEffect(() => { setMounted(true); if (p.look) setMode('game'); }, []);
  useGameLock(); // the game fills the screen: nothing to scroll or zoom while playing
  return (
    <>
      <section data-game className="relative h-[100svh] min-h-[620px] w-full overflow-hidden select-none" aria-label="Space Explorers 3D game">
        {!mounted ? <Loading /> : mode === 'creator'
          ? <Creator initial={p.look || { ...DEFAULT_LOOK, name: sillyName() }} onDone={(look) => { setProgress(() => ({ look })); sendLook(); setMode('game'); soundFx.playFanfare?.(); }} />
          : <Game onEdit={() => setMode('creator')} />}
      </section>
      <About />
    </>
  );
}

const Loading: React.FC = () => (
  <div className="absolute inset-0 grid place-items-center text-center bg-gradient-to-b from-[#2a1166] to-night">
    <div><div className="text-6xl animate-bounce">🏝️</div><div className="mt-3 font-display text-2xl text-white">Flying to Violet's Island…</div></div>
  </div>
);

// ---------------- the scientist creator ----------------
const Creator: React.FC<{ initial: Look; onDone: (l: Look) => void }> = ({ initial, onDone }) => {
  const p = useProgress();
  const [look, setLook] = useState<Look>(initial);
  const [tab, setTab] = useState('body');
  const spin = useRef(0), bump = useRef(0);
  const drag = useRef<number | null>(null);
  const set = (patch: Partial<Look>) => { setLook((l) => ({ ...l, ...patch })); bump.current++; soundFx.playPop?.(1 + Math.random() * 0.4); };
  const locked = (k: string) => isLocked(k, p.stars, p.chapter);
  const randomize = () => {
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    const ok = <T extends string>(field: string, a: T[]) => pick(a.filter((v) => !locked(`${field}:${v}`)));
    const boy = (look.build || 'girl') === 'boy';
    set({ skin: pick(SKINS), hair: pick(HAIRS.slice(0, 12)), tips: Math.random() < 0.3 ? pick(HAIRS) : undefined, hairStyle: pick(boy ? BOY_HAIR : GIRL_HAIR), eyes: pick(EYES), coat: pick(COATS), shirt: pick(SHIRTS), pants: pick(PANTS), shoes: pick(SHOES), top: pick(['labcoat', 'labcoat', 'hoodie', 'tee'] as const), face: pick(['smile', 'grin', 'smirk'] as const), glasses: Math.random() < 0.2 ? pick(['round', 'square'] as const) : 'none', freckles: Math.random() < 0.2, goggles: ok('goggles', GOGGLES), hat: Math.random() < 0.6 ? 'none' : ok('hat', HATS.filter((h) => h !== 'hijab')), pet: ok('pet', PETS) });
    spin.current += Math.PI * 2;
  };
  const TABS = [
    { id: 'body', label: 'Me', emoji: '🙂' }, { id: 'face', label: 'Face', emoji: '👀' }, { id: 'hair', label: 'Hair', emoji: '💇' }, { id: 'outfit', label: 'Outfit', emoji: '👕' },
    { id: 'hat', label: 'Hats', emoji: '🧢' }, { id: 'goggles', label: 'Goggles', emoji: '🥽' }, { id: 'pet', label: 'Buddy', emoji: '🤖' },
  ];
  const Swatches = ({ list, value, field, none }: { list: string[]; value?: string; field: keyof Look; none?: string }) => (
    <div className="flex flex-wrap gap-2.5">
      {none && <button aria-label={none} onClick={() => set({ [field]: undefined } as Partial<Look>)} className={`h-11 px-3 rounded-full bg-white text-grape text-xs font-display transition ${!value ? 'ring-4 ring-sun' : 'ring-2 ring-[#e3d9ff]'}`}>{none}</button>}
      {list.map((c) => (
        <button key={c} aria-label={`${String(field)} ${c}`} onClick={() => set({ [field]: c } as Partial<Look>)} className={`w-11 h-11 rounded-full transition hover:scale-110 ${value === c ? 'ring-4 ring-sun scale-110' : 'ring-2 ring-white/70'}`} style={{ background: c, boxShadow: '0 4px 0 rgba(0,0,0,.25)' }} />
      ))}
    </div>
  );
  const Choices = <T extends string>({ list, value, field, names, cols = 3 }: { list: readonly T[]; value: T | undefined; field: keyof Look; names: Record<string, string>; cols?: number }) => (
    <div className={`grid gap-2 ${cols === 2 ? 'grid-cols-2' : cols === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>{list.map((v) => {
      const key = `${String(field)}:${v}`; const lk = locked(key); const l = LOCKS[key];
      return (
        <button key={v} disabled={lk} onClick={() => set({ [field]: v } as Partial<Look>)} className={`rounded-2xl px-2 py-2.5 font-display text-sm transition ${value === v ? 'bg-sun text-grape shadow-[0_4px_0_#c98a00]' : lk ? 'bg-[#ece6fb] text-grape/45' : 'bg-white text-grape shadow-[0_4px_0_#b9a3ff] hover:-translate-y-0.5'}`}>
          {names[v] || v}
          {lk && <div className="text-[11px] font-sans font-semibold mt-0.5">🔒 {l?.stars !== undefined ? `🪙 ${l.stars}` : 'Finish the story'}</div>}
        </button>
      );
    })}</div>
  );
  const Label = ({ children }: { children: React.ReactNode }) => <div className="text-sm font-semibold mt-1 mb-1.5">{children}</div>;
  const Toggle = ({ field, label }: { field: 'freckles' | 'earrings' | 'logo'; label: string }) => (
    <button onClick={() => set({ [field]: !look[field] } as Partial<Look>)} className={`rounded-2xl px-3 py-2 font-display text-sm ${look[field] ? 'bg-sun text-grape shadow-[0_4px_0_#c98a00]' : 'bg-white shadow-[0_4px_0_#b9a3ff]'}`}>{look[field] ? '✓ ' : ''}{label}</button>
  );
  const usePreset = (pr: (typeof PRESETS)[number]) => { const { label: _l, ...rest } = pr; setLook((l) => ({ name: l.name, ...rest } as Look)); bump.current++; spin.current += Math.PI * 2; soundFx.playPop?.(1.2); };
  return (
    <div className="absolute inset-0 bg-gradient-to-b from-[#3a1890] via-[#5b2bd0] to-[#2a1166]">
      <div className="absolute inset-0 opacity-40" style={{ background: 'radial-gradient(circle at 30% 45%, #ff9ad0 0%, transparent 45%), radial-gradient(circle at 75% 30%, #46c2ff 0%, transparent 40%)' }} />
      <div className="relative h-full max-w-6xl mx-auto px-4 pt-20 sm:pt-24 pb-4 flex flex-col lg:flex-row gap-4 lg:gap-8">
        {/* the 3D scientist */}
        <div className="relative flex-1 min-h-[34vh] lg:min-h-0 cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => { drag.current = e.clientX; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
          onPointerMove={(e) => { if (drag.current !== null) { spin.current += (e.clientX - drag.current) * 0.012; drag.current = e.clientX; } }}
          onPointerUp={() => { drag.current = null; }}>
          <div className="absolute inset-0"><Suspense fallback={null}><CreatorStage look={look} spin={spin} bump={bump} /></Suspense></div>
          <div className="absolute top-0 left-0">
            <div className="kicker">Join the science team</div>
            <div className="font-display text-3xl sm:text-5xl h-pop h-pop-sun leading-none mt-1">Make your scientist</div>
          </div>
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-white/60 text-xs whitespace-nowrap">Drag to spin around</div>
        </div>
        {/* the controls */}
        <div className="lg:w-[440px] card-solid !bg-white/95 text-grape p-4 sm:p-5 flex flex-col min-h-0 max-h-[52vh] lg:max-h-none">
          <label className="block">
            <span className="kicker !text-candy">Scientist name</span>
            <div className="mt-1 flex gap-2">
              <input value={look.name} maxLength={16} onChange={(e) => setLook({ ...look, name: e.target.value.replace(/[^\p{L}\p{N} .'-]/gu, '') })} className="flex-1 min-w-0 rounded-xl border-2 border-[#d9c9ff] px-3 py-2 font-display text-lg focus:outline-none focus:border-violet" />
              <button className="btn btn-sky btn-sm" onClick={() => set({ name: sillyName() })} title="Silly name">🎲</button>
            </div>
            <span className="text-[11px] text-grape/60">Use a fun nickname, not your real name.</span>
          </label>
          <div className="mt-3 flex flex-wrap gap-1.5">{TABS.map((t) => (
            <button key={t.id} onClick={() => { setTab(t.id); soundFx.playHover?.(); }} className={`shrink-0 rounded-xl px-2.5 py-1.5 text-sm font-display ${tab === t.id ? 'bg-violet text-white' : 'bg-[#f1ebff]'}`}>{t.emoji} {t.label}</button>
          ))}</div>
          <div className="mt-3 flex-1 min-h-0 overflow-y-auto pr-1 space-y-2">
            {tab === 'body' && (<>
              <div className="grid grid-cols-2 gap-2">
                {(['boy', 'girl'] as const).map((b) => (
                  <button key={b} onClick={() => set({ build: b, ...(b === 'boy' && GIRL_HAIR.includes(look.hairStyle) && !BOY_HAIR.includes(look.hairStyle) ? { hairStyle: 'fade' as const, earrings: false } : {}) })}
                    className={`rounded-2xl py-3 font-display text-lg ${(look.build || 'girl') === b ? 'bg-sun shadow-[0_4px_0_#c98a00]' : 'bg-white shadow-[0_4px_0_#b9a3ff]'}`}>{b === 'boy' ? '👦 Boy' : '👧 Girl'}</button>
                ))}
              </div>
              <Label>Skin</Label>
              <Swatches list={SKINS} value={look.skin} field="skin" />
              <Label>Quick start: tap one, then make it yours</Label>
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.filter((pr) => pr.build === (look.build || 'girl')).map((pr) => (
                  <button key={pr.label} onClick={() => usePreset(pr)} className="rounded-2xl bg-white shadow-[0_4px_0_#b9a3ff] px-2 py-2 font-display text-sm flex items-center gap-1.5 hover:-translate-y-0.5 transition">
                    <span className="relative w-6 h-6 shrink-0 rounded-full" style={{ background: pr.skin }}><span className="absolute -top-0.5 inset-x-0 h-3 rounded-t-full" style={{ background: pr.hat === 'hijab' ? pr.hatColor : pr.hair }} /></span>{pr.label}
                  </button>
                ))}
              </div>
            </>)}
            {tab === 'face' && (<>
              <Label>Smile</Label>
              <Choices list={['smile', 'grin', 'smirk'] as const} value={look.face || 'smile'} field="face" names={{ smile: '🙂 Smile', grin: '😁 Big grin', smirk: '😏 Smirk' }} />
              <Label>Eye color</Label>
              <Swatches list={EYES} value={look.eyes || EYES[0]} field="eyes" />
              <Label>Glasses</Label>
              <Choices list={['none', 'round', 'square'] as const} value={look.glasses || 'none'} field="glasses" names={{ none: 'None', round: '👓 Round', square: '🤓 Square' }} />
              <div className="flex flex-wrap gap-2 pt-1"><Toggle field="freckles" label="Freckles" /><Toggle field="earrings" label="Earrings" /></div>
            </>)}
            {tab === 'hair' && (<>
              {HAIR_GROUPS.map((g) => (<div key={g.name}><Label>{g.name}</Label><Choices list={g.styles} value={look.hairStyle} field="hairStyle" names={HAIR_NAMES} /></div>))}
              <Label>Hair color</Label>
              <Swatches list={HAIRS} value={look.hair} field="hair" />
              <Label>Tips and highlights</Label>
              <Swatches list={HAIRS} value={look.tips} field="tips" none="None" />
            </>)}
            {tab === 'outfit' && (<>
              <Choices list={['labcoat', 'hoodie', 'tee', 'jacket', 'dress', 'flightsuit', 'spacesuit'] as const} value={look.top || 'labcoat'} field="top" names={{ labcoat: '🥼 Lab coat', hoodie: '🧥 Hoodie', tee: '👕 T-shirt', jacket: '🧥 Pilot jacket', dress: '👗 Dress', flightsuit: '🧑‍✈️ Flight suit', spacesuit: '👩‍🚀 Spacesuit' }} />
              {look.top === 'spacesuit' && <p className="text-xs text-grape/70">Real spacewalk suits are white so they reflect the hot sunlight. On some missions, one astronaut’s suit gets colored stripes so everyone can tell who’s who!</p>}
              {look.top === 'flightsuit' && <p className="text-xs text-grape/70">Astronauts wear flight suits when they fly jets to train. NASA’s are blue, and the launch suits on the Space Shuttle were bright orange so rescuers could spot them in the ocean.</p>}
              {['labcoat', 'jacket', 'spacesuit', 'flightsuit', 'dress'].includes(look.top || 'labcoat') && (<><Label>{look.top === 'spacesuit' ? 'Suit stripes' : look.top === 'jacket' ? 'Jacket' : look.top === 'flightsuit' ? 'Patches' : look.top === 'dress' ? 'Belt' : 'Lab coat'}</Label><Swatches list={COATS} value={look.coat} field="coat" /></>)}
              {look.top !== 'spacesuit' && (<><Label>{(look.top || 'labcoat') === 'labcoat' || look.top === 'jacket' ? 'Shirt' : look.top === 'hoodie' ? 'Hoodie' : look.top === 'flightsuit' ? 'Flight suit' : look.top === 'dress' ? 'Dress' : 'T-shirt'}</Label>
              <Swatches list={SHIRTS} value={look.shirt} field="shirt" /></>)}
              {look.top !== 'spacesuit' && look.top !== 'flightsuit' && (<><Label>Pants</Label><Swatches list={PANTS} value={look.pants || PANTS[0]} field="pants" /></>)}
              {look.top !== 'spacesuit' && (<><Label>Sneakers</Label><Swatches list={SHOES} value={look.shoes || SHOES[0]} field="shoes" /></>)}
              <div className="pt-1"><Toggle field="logo" label="Science print" /></div>
            </>)}
            {tab === 'goggles' && <Choices list={GOGGLES} value={look.goggles} field="goggles" names={{ none: 'None', round: 'Round', lab: 'Lab', star: 'Star ⭐' }} />}
            {tab === 'hat' && (<>
              <Choices list={HATS} value={look.hat} field="hat" names={{ none: 'None', beanie: 'Beanie', cap: 'Cap', bucket: 'Bucket hat', headband: 'Headband', durag: 'Durag', hijab: 'Hijab', helmet: 'Space helmet', crown: 'Crown 👑', beret: 'Beret', bow: 'Big bow', flowers: 'Flower crown', tiara: 'Star tiara' }} />
              {!['none', 'helmet', 'crown'].includes(look.hat) && (<><Label>Color</Label><Swatches list={HAT_COLORS} value={look.hatColor} field="hatColor" /></>)}
            </>)}
            {tab === 'pet' && <Choices list={PETS} value={look.pet} field="pet" names={{ none: 'None', robot: 'Robot 🤖', cat: 'Cat 🐱', dino: 'Dino 🦕', alien: 'Alien 👽' }} />}
          </div>
          <div className="mt-3 flex gap-2">
            <button className="btn btn-white btn-sm" onClick={randomize}>🔀 Surprise me</button>
            <button className="btn btn-sun flex-1" onClick={() => onDone({ ...look, name: look.name.trim() || 'Explorer' })}>🚀 Start the adventure</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------- the game ----------------
const Game: React.FC<{ onEdit: () => void }> = ({ onEdit }) => {
  const p = useProgress();
  const look = p.look || DEFAULT_LOOK;
  const input = useRef<Input>({ x: 0, y: 0, jump: false });
  const hud = useRef<{ arrow: HTMLElement | null; dist: HTMLElement | null }>({ arrow: null, dist: null });
  const happy = useRef(0);
  const [near, setNear] = useState<string | null>(null);
  const [intro, setIntro] = useState(() => p.quests.length === 0 && p.chapter === 0 && p.found.length === 0 ? 0 : -1);
  const [finale, setFinale] = useState(false);
  const [quizWrong, setQuizWrong] = useState<number | null>(null);
  const [touch, setTouch] = useState(false);
  useEffect(() => { setTouch(window.matchMedia('(pointer: coarse)').matches); }, []);
  // Science Safari
  const [spot, setSpot] = useState<string | null>(null);
  const [photo, setPhoto] = useState<{ id: string; url: string; isNew: boolean } | null>(null);
  const [journal, setJournal] = useState(false);
  const [flash, setFlash] = useState(0);
  const snapRef = useRef<((url: string) => void) | null>(null);
  const lastSpot = useRef<{ id: string; t: number } | null>(null);
  const spotRef = useRef<string | null>(null); spotRef.current = spot;
  const snap = () => {
    const l = lastSpot.current;
    const id = spotRef.current || (l && performance.now() - l.t < 1500 ? l.id : null); // a little grace for creatures that zip out of frame
    if (!id) { toast('Point the camera at a science creature!', '📷'); soundFx.playDrip?.(); return; }
    soundFx.playZap?.(); setFlash((f) => f + 1); say('snap');
    snapRef.current = (url) => {
      const isNew = addOnce('photos', id);
      if (url) savePhoto(id, url);
      if (isNew) { addStars(3); soundFx.playFanfare?.(); const all = CREATURES.every((c) => c.id === id || getProgressPhotos().includes(c.id)); say(all ? 'journal-done' : 'new-creature', { delay: 1200 }); }
      setPhoto({ id, url, isNew });
    };
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === 'e' || e.key === 'E') && !(e.target instanceof HTMLInputElement)) snap(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    if (intro >= 0) return;
    say('island-hi', { polite: true });
    if (p.photos.length || sessionStorage.getItem('swv-safari-hint')) return;
    const t = setTimeout(() => { sessionStorage.setItem('swv-safari-hint', '1'); toast('New! Science Safari: snap photos of creatures 📷', '🐝'); say('safari-hint'); }, 9000);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro]);

  const ev = useMemo<GameEvents>(() => ({
    hud,
    onNear: (s) => { setNear(s); setQuizWrong(null); if (s) soundFx.playHover?.(); },
    onSpot: (id) => { setSpot(id); if (id) lastSpot.current = { id, t: performance.now() }; else if (lastSpot.current) lastSpot.current.t = performance.now(); },
    snap: snapRef,
    onCollect: (id) => {
      if (id.startsWith('daily-')) { if (addOnce('found', id)) { addStars(5); soundFx.playFanfare?.(); say('golden-star'); toast('Golden Star of the day! +5 Science Coins', '🌟'); } return; }
      if (!addOnce('found', id)) return;
      addStars(1); soundFx.playCollect?.();
      const z = ZONES.find((x) => id.startsWith(x.id + '-'))!;
      const got = z.items.filter((_, i) => p.found.includes(itemId(z, i)) || itemId(z, i) === id).length;
      const all = z.items.every((_, i) => [...p.found, id].includes(itemId(z, i)));
      say(all ? 'all-found' : 'found', { polite: !all });
      toast(all ? `All ${z.item.plural} found! Go to the ${z.name} pad ${z.emoji}` : `Found a ${z.item.name}! ${got}/${z.items.length}`, z.emoji);
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [p.found]);

  // online play: join a Science Island crowd while this page is open
  const mmo = useMmo();
  useEffect(() => { autoConnect(); enterWorld('island'); return () => leaveWorld(); }, []);
  const online = mmo.status === 'online' && mmo.world?.w === 'island';

  const labsState = useLabs();
  const npcMarks = useMemo(() => Object.fromEntries(NPCS.map((n) => [n.id, npcStatus(n.id, p, labsState)])), [p, labsState]);
  const done = ZONES.filter((z) => p.quests.includes(z.id)).length;
  const next = ZONES.find((z) => !p.quests.includes(z.id));
  const zone = ZONES.find((z) => z.id === near);
  const zoneFound = (z: Zone) => z.items.filter((_, i) => p.found.includes(itemId(z, i))).length;

  // finishing the story
  useEffect(() => {
    if (near === 'lab' && done === 5 && p.chapter < 1) {
      setProgress(() => ({ chapter: 1 })); addOnce('badges', 'chapter-1'); addOnce('unlocked', 'hat:crown'); addStars(25);
      happy.current++; soundFx.playFanfare?.(); setFinale(true); say('chapter-done');
    } else if (near === 'lab') { happy.current++; if (done < 5) say('lab-crystals', { polite: true }); }
  }, [near]);

  const answer = (z: Zone, i: number) => {
    if (i === z.quiz.right) {
      if (addOnce('quests', z.id)) { addStars(10); soundFx.playFanfare?.(); say('right'); toast(`Power Crystal ${done + 1}/5! +10 Science Coins`, '💎'); }
    } else { setQuizWrong(i); soundFx.playDrip?.(); say('wrong'); }
  };

  let panel: React.ReactNode = null;
  const npc = near?.startsWith('npc:') ? npcById(near.slice(4)) : null;
  if (npc) {
    const st = npcMarks[npc.id]; const m = currentFor(npc.id, p);
    panel = (
      <div className="card-solid text-grape p-4 sm:p-5 pop-in">
        <div className="flex gap-3 items-start"><NpcFace npc={npc} size={52} /><div className="min-w-0">
          <div className="font-display text-candy text-sm">{npc.emoji} {npc.name} · {npc.title}</div>
          <p className="text-[15px]">{st === 'new' ? npc.hi : st === 'ready' ? `You did it, ${look.name}! Come get your reward!` : st === 'working' && m ? `How is “${m.title}” going? ${m.goal}!` : `Thanks for all your help, ${look.name}! You’re a real scientist.`}</p>
          <button className="btn btn-sun btn-sm mt-2" onClick={() => openNpc(npc.id)}>{st === 'new' ? '📜 Get the mission' : st === 'ready' ? '🏅 Claim reward' : '💬 Talk'}</button>
        </div></div>
      </div>
    );
  } else if (near === 'lab' && !finale) {
    panel = <Bubble>{done < 5
      ? <p className="text-[15px]">Hi <b>{look.name}</b>! The lab has <b>{done}/5</b> Power Crystals. Follow the arrow to <b>{next?.emoji} {next?.name}</b>!</p>
      : <p className="text-[15px]">You saved my lab, <b>{look.name}</b>! 🎉 Chapter 2 is coming soon. Until then, find each day’s golden star and earn stars to unlock new costumes!</p>}</Bubble>;
  } else if (zone) {
    const f = zoneFound(zone); const qd = p.quests.includes(zone.id);
    const vid = zone.video ? bySlug(zone.video) : null;
    panel = (
      <Bubble who={`Violet · ${zone.emoji} ${zone.name}`}>
        {!qd && f < zone.items.length && <p className="text-[15px]">{zone.intro} <b>({f}/{zone.items.length} found)</b></p>}
        {!qd && f >= zone.items.length && (
          <div>
            <p className="font-display text-lg leading-tight">{zone.quiz.q}</p>
            <div className={`mt-2 grid gap-2 ${quizWrong !== null ? 'shake' : ''}`} key={quizWrong ?? 'q'}>
              {zone.quiz.answers.map((a, i) => <button key={a} onClick={() => answer(zone, i)} className={`text-left rounded-xl px-3 py-2 font-semibold transition ${quizWrong === i ? 'bg-[#ffe0e8] text-[#b0164e]' : 'bg-[#f1ebff] hover:bg-sun'}`}>{['🅰️', '🅱️', '©️'][i]} {a}</button>)}
            </div>
            {quizWrong !== null && <p className="mt-2 text-sm">Not quite! Think about it and try again. 💭</p>}
          </div>
        )}
        {qd && (
          <div>
            <p className="text-[15px]"><b>Power Crystal won!</b> {zone.quiz.fact}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {vid && <Link to={`/experiments/${vid.slug}/`} className="btn btn-sun btn-sm">▶ Watch: {vid.title}</Link>}
              {zone.world && <Link to={`/worlds/${zone.world}/`} className="btn btn-white btn-sm">🪐 Explore this world</Link>}
            </div>
          </div>
        )}
      </Bubble>
    );
  }

  return (
    <div className="absolute inset-0">
      <Suspense fallback={<Loading />}>
        <IslandGame look={look} input={input} found={p.found} quests={p.quests} ev={ev} paused={intro >= 0 || finale} violetHappy={happy} npcMarks={npcMarks} online={online} />
      </Suspense>

      {/* HUD: crystals and items */}
      <div className="absolute left-3 sm:left-5 top-20 sm:top-24 pointer-events-none">
        <div className="flex gap-1.5 bg-black/35 backdrop-blur rounded-2xl px-2.5 py-2">
          {ZONES.map((z) => { const on = p.quests.includes(z.id); return <span key={z.id} title={z.name} className="w-7 h-7 sm:w-8 sm:h-8 grid place-items-center rotate-45 rounded-md transition" style={{ background: on ? z.color : 'rgba(255,255,255,.12)', boxShadow: on ? `0 0 14px ${z.color}` : 'none' }}><span className="-rotate-45 text-sm">{on ? '💎' : ''}</span></span>; })}
        </div>
        <div className="mt-2 inline-block bg-black/35 backdrop-blur rounded-full px-3 py-1 text-xs sm:text-sm text-white">🔎 {p.found.filter((f) => !f.startsWith('daily-')).length}/{TOTAL_ITEMS} treasures · 📷 {p.photos.length}/{CREATURES.length} · {rankOf(p.stars).emoji} <span className="hidden sm:inline">{rankOf(p.stars).name}</span></div>
      </div>
      {/* objective + compass */}
      <div className="absolute left-1/2 -translate-x-1/2 top-[170px] sm:top-40 2xl:top-24 pointer-events-none">
        <div className="flex items-center gap-2.5 bg-white/95 text-grape rounded-full pl-2 pr-4 py-1.5 shadow-[0_5px_0_#b9a3ff]">
          <span className="w-9 h-9 rounded-full bg-violet grid place-items-center"><span ref={(el) => { hud.current.arrow = el; }} className="block text-white text-xl leading-none">⬆</span></span>
          <div className="leading-tight"><div className="text-[11px] font-semibold text-grape/60">{next ? 'Next stop' : 'Head home'}</div><div className="font-display text-sm sm:text-base whitespace-nowrap">{next ? `${next.emoji} ${next.name}` : '🏠 Violet’s Lab'}</div></div>
          <span ref={(el) => { hud.current.dist = el; }} className="text-xs font-semibold text-grape/60 w-10 text-right" />
        </div>
      </div>
      <div className="absolute right-3 sm:right-5 top-20 sm:top-24 flex flex-col sm:flex-row gap-2 items-end">
        <Link to="/galaxy/" className="btn btn-sky btn-sm" title="Space Explorers">🚀 <span className="hidden sm:inline">Space</span></Link>
        <button className="btn btn-sun btn-sm" onClick={() => { setJournal(true); soundFx.playWhoosh?.(); }} title="Field Journal">📔 <span className="hidden sm:inline">Journal</span></button>
        <MissionsButton />
        <button className="btn btn-white btn-sm" onClick={onEdit} title="My scientist">🧑‍🔬 <span className="hidden sm:inline">My scientist</span></button>
      </div>

      {/* online: preset phrases and emotes */}
      <TalkBar className={`absolute z-10 left-3 sm:left-5 ${touch ? 'bottom-[176px]' : 'bottom-16'}`} />

      {/* what Violet says */}
      {panel && <div className={`absolute left-1/2 -translate-x-1/2 ${touch ? 'bottom-[180px]' : 'bottom-8'} w-[min(94vw,520px)] z-10`}>{panel}</div>}

      {/* controls */}
      {touch ? (
        <>
          <Joystick input={input} />
          <button data-hold aria-label="Jump" className="absolute right-6 bottom-8 w-20 h-20 rounded-full bg-sun text-grape font-display text-lg shadow-[0_6px_0_#c98a00] active:translate-y-1 touch-none select-none" onPointerDown={() => { input.current.jump = true; }}>Jump</button>
        </>
      ) : (
        <div className="absolute left-5 bottom-5 text-white/70 text-sm bg-black/30 backdrop-blur rounded-xl px-3 py-2 pointer-events-none"><b className="text-white">W A S D</b> or <b className="text-white">arrows</b> to walk · <b className="text-white">Space</b> to jump</div>
      )}

      {/* Science Safari camera */}
      <button onClick={snap} aria-label={spot ? `Take a photo of the ${CREATURES.find((c) => c.id === spot)?.name}` : 'Safari camera'}
        className={`absolute z-10 ${touch ? 'right-7 bottom-[124px] w-[68px] h-[68px]' : 'right-5 bottom-5 h-16 px-5'} rounded-full font-display flex items-center justify-center gap-2 transition ${spot ? 'bg-candy text-white shadow-[0_6px_0_#a01e5c] scale-110 animate-pulse' : 'bg-white/85 text-grape shadow-[0_6px_0_#b9a3ff]'}`}>
        <span className="text-3xl leading-none">📷</span>
        {!touch && <span className="text-sm text-left leading-tight">{spot ? <>Snap the<br />{CREATURES.find((c) => c.id === spot)?.name}! <span className="opacity-70">(E)</span></> : <>Safari<br />camera</>}</span>}
      </button>
      {touch && spot && <div className="absolute right-3 bottom-[200px] z-10 bg-candy text-white font-display text-sm rounded-full px-3 py-1 pop-in">Snap the {CREATURES.find((c) => c.id === spot)?.name}!</div>}
      {flash > 0 && <div key={flash} className="absolute inset-0 z-30 bg-white pointer-events-none snap-flash" />}
      {photo && <PhotoCard photo={photo} onClose={() => setPhoto(null)} onJournal={() => { setPhoto(null); setJournal(true); }} />}
      {journal && <Journal onClose={() => setJournal(false)} />}

      {intro >= 0 && <Intro step={intro} name={look.name} onNext={() => { soundFx.playPop?.(1.2); setIntro(intro >= 2 ? -1 : intro + 1); }} />}
      {finale && <Finale name={look.name} onClose={() => setFinale(false)} onEdit={onEdit} />}
    </div>
  );
};

const PhotoCard: React.FC<{ photo: { id: string; url: string; isNew: boolean }; onClose: () => void; onJournal: () => void }> = ({ photo, onClose, onJournal }) => {
  const c = CREATURES.find((x) => x.id === photo.id)!;
  return (
    <div className="absolute inset-0 z-20 grid place-items-center p-4 bg-night/40" onClick={onClose}>
      <div className="w-[min(92vw,380px)] bg-white rounded-[10px] p-3 pb-4 text-grape shadow-[0_30px_60px_-20px_rgba(0,0,0,.8)] photo-drop" onClick={(e) => e.stopPropagation()}>
        <div className="aspect-[4/3] bg-black rounded overflow-hidden grid place-items-center">{photo.url ? <img src={photo.url} alt={`Your photo of the ${c.name}`} className="w-full h-full object-cover" /> : <span className="text-7xl">{c.emoji}</span>}</div>
        <div className="mt-3 font-display text-2xl leading-none">{c.emoji} {c.name} {c.rare && <span className="text-xs bg-sun rounded-full px-2 py-0.5 align-middle">RARE</span>}</div>
        {photo.isNew && <div className="mt-1 text-candy font-display text-sm">New for your Field Journal! +3 Science Coins</div>}
        <p className="mt-2 text-[15px] leading-snug">{c.fact}</p>
        <div className="mt-3 flex gap-2">
          <button className="btn btn-sun btn-sm flex-1" onClick={onClose}>Keep exploring</button>
          <button className="btn btn-white btn-sm" onClick={onJournal}>📔 Journal</button>
        </div>
      </div>
    </div>
  );
};

const Bubble: React.FC<{ children: React.ReactNode; who?: string }> = ({ children, who = 'Violet' }) => (
  <div className="card-solid text-grape p-4 sm:p-5 pop-in">
    <div className="flex gap-3 items-start"><VioletFace size={52} /><div className="min-w-0"><div className="font-display text-candy text-sm">{who}</div>{children}</div></div>
  </div>
);

const Joystick: React.FC<{ input: React.MutableRefObject<Input> }> = ({ input }) => {
  const knob = useRef<HTMLDivElement>(null); const base = useRef<HTMLDivElement>(null); const id = useRef<number | null>(null);
  const move = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId || !base.current) return;
    const r = base.current.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    input.current.x = Math.abs(dx) > 0.2 ? dx : 0; input.current.y = Math.abs(dy) > 0.15 ? -dy : 0;
    if (knob.current) knob.current.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`;
  };
  const end = () => { id.current = null; input.current.x = 0; input.current.y = 0; if (knob.current) knob.current.style.transform = ''; };
  return (
    <div ref={base} data-hold className="absolute left-6 bottom-8 w-32 h-32 rounded-full bg-white/20 backdrop-blur border-4 border-white/40 touch-none"
      onPointerDown={(e) => { id.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <div ref={knob} className="absolute left-1/2 top-1/2 -ml-8 -mt-8 w-16 h-16 rounded-full bg-white shadow-[0_5px_0_#b9a3ff] transition-transform duration-75" />
    </div>
  );
};

const STORY = [
  { emoji: '🌠', title: 'Last night…', text: 'A giant meteor shower zoomed over Violet’s Island. Whoosh! Whoosh! WHOOSH!' },
  { emoji: '💥', title: 'KA-THUNK!', text: 'The meteors knocked out the power in Violet’s lab and scattered her science treasures all over the planet.' },
  { emoji: '💎', title: 'Your mission', text: 'Find the treasures in all 5 zones, answer Violet’s science question in each one, and win 5 Power Crystals to turn the lab back on!' },
];
const Intro: React.FC<{ step: number; name: string; onNext: () => void }> = ({ step, name, onNext }) => {
  const s = STORY[step];
  return (
    <div className="absolute inset-0 z-20 bg-night/75 backdrop-blur-sm grid place-items-center p-4">
      <div key={step} className="card-solid text-grape w-full max-w-lg p-6 sm:p-8 text-center pop-in">
        <div className="kicker !text-candy">Chapter 1 · The Meteor Mix-up</div>
        <div className="text-7xl mt-3 bob">{s.emoji}</div>
        <div className="font-display text-3xl mt-3">{s.title}</div>
        <p className="mt-2 text-lg">{step === 2 ? <>Scientist <b>{name}</b>, {s.text.charAt(0).toLowerCase() + s.text.slice(1)}</> : s.text}</p>
        <div className="mt-5 flex justify-center gap-1.5">{STORY.map((_, i) => <span key={i} className={`w-2.5 h-2.5 rounded-full ${i === step ? 'bg-candy' : 'bg-[#e3d9ff]'}`} />)}</div>
        <button className="btn btn-sun btn-lg mt-5" onClick={onNext}>{step < 2 ? 'Next →' : '🚀 Let’s go!'}</button>
      </div>
    </div>
  );
};

const Finale: React.FC<{ name: string; onClose: () => void; onEdit: () => void }> = ({ name, onClose, onEdit }) => (
  <div className="absolute inset-0 z-20 bg-night/70 backdrop-blur-sm grid place-items-center p-4">
    <div className="card-solid text-grape w-full max-w-lg p-6 sm:p-8 text-center pop-in">
      <div className="text-7xl bob">🎉</div>
      <div className="font-display text-3xl sm:text-4xl mt-2">The lab is back on!</div>
      <p className="mt-2 text-lg">Amazing work, <b>{name}</b>! You won all 5 Power Crystals and saved Violet’s lab. <b>+25 Science Coins</b></p>
      <div className="mt-4 rounded-2xl bg-[#fff6d6] p-3 font-semibold">👑 You unlocked the <b>Science Crown</b>! Wear it in My Scientist.</div>
      <div className="mt-3 rounded-2xl bg-[#f1ebff] p-3 text-sm"><b>Chapter 2: The Comet Mystery</b> is coming soon. Come back every day to find a new ⭐ golden star hidden on the island!</div>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button className="btn btn-sun" onClick={() => { onClose(); onEdit(); }}>👑 Put on the crown</button>
        <button className="btn btn-white" onClick={onClose}>Keep exploring</button>
      </div>
    </div>
  </div>
);

// ---------------- the words (for parents, teachers and Google) ----------------
const About: React.FC = () => (
  <section className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-white">
    <div className="kicker">Free 3D science game for kids</div>
    <h1 className="mt-2 font-display text-3xl sm:text-5xl">Space Explorers: a science adventure game</h1>
    <p className="mt-4 text-lg text-white/80 max-w-3xl">Kids make their own scientist, then explore a tiny planet in story mode. A meteor shower knocked out the power in Violet’s lab, so players collect science treasures in five zones, answer a real science question in each one and win Power Crystals to turn the lab back on. It works on computers, tablets and phones, right in the browser.</p>
    <div className="mt-8"><RankBar /></div>
    <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {ZONES.map((z) => (
        <div key={z.id} className="card p-4">
          <div className="flex items-center gap-2"><span className="text-2xl">{z.emoji}</span><h2 className="font-display text-lg">{z.name}</h2></div>
          <p className="mt-2 text-sm text-white/75">Collect {z.items.length} {z.item.plural}, then answer: “{z.quiz.q}”</p>
        </div>
      ))}
      <div className="card p-4">
        <div className="flex items-center gap-2"><span className="text-2xl">📷</span><h2 className="font-display text-lg">Science Safari</h2></div>
        <p className="mt-2 text-sm text-white/75">Seven science creatures roam the island, from a glowing glow worm to a water bear. Snap their photo to fill your Field Journal with real science facts.</p>
      </div>
      <div className="card p-4">
        <div className="flex items-center gap-2"><span className="text-2xl">🌟</span><h2 className="font-display text-lg">Daily golden star</h2></div>
        <p className="mt-2 text-sm text-white/75">A new golden star hides somewhere on the island every day. Find it for 5 bonus Science Coins.</p>
      </div>
    </div>
    <div className="mt-10 grid md:grid-cols-2 gap-4">
      <div className="card p-5"><h2 className="font-display text-xl">🧑‍🔬 Make your scientist</h2><p className="mt-2 text-white/75">Pick skin, hair, lab coat, goggles, hats and a science buddy. Earn Science Coins to unlock the space helmet, star goggles, an alien buddy and the Science Crown.</p></div>
      <div className="card p-5"><h2 className="font-display text-xl">🛡️ Safe for kids</h2><p className="mt-2 text-white/75">No sign-up needed, no typed chat and no ads. Progress is saved on your own device. Online play with friends is optional: a grown-up turns it on, kids talk only with preset phrases, and nicknames come from word lists. <Link to="/online-safety/" className="text-sun underline">How online play works</Link>.</p></div>
    </div>
  </section>
);
