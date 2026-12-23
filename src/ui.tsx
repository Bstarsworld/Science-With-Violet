import React, { useEffect, useRef, useState } from 'react';
import { useReadMode, setReadMode, readMode, readText } from './utils/readAloud';
import { Link, usePath } from './router';
import { useProgress, rankOf, nextRank, setProgress, wallet } from './store/progress';
import { soundFx, bgMusic } from './utils/audio';
import { type Experiment, thumb, embed, watchUrl, CATEGORY_LABEL, PLAYLIST_URL } from './data/videos';
import { Volume2, VolumeX, Menu, X, Play, ExternalLink, Maximize, Minimize } from 'lucide-react';
import { setFull, useFull } from './utils/fullscreen';

export const NAV = [
  { to: '/galaxy/', label: 'Space Explorers', emoji: '🚀', cls: 'btn-sun' },
  { to: '/play/', label: 'Island', emoji: '🏝️', cls: 'btn-mint' },
  { to: '/my-lab/', label: 'My Lab', emoji: '🏡', cls: 'btn-sun' },
  { to: '/lab/', label: 'Potions', emoji: '🧪', cls: '' },
  { to: '/games/', label: 'Games', emoji: '🎮', cls: 'btn-sky' },
  { to: '/videos/', label: 'Videos', emoji: '🎬', cls: 'btn-sky' },
];

export const Wordmark: React.FC<{ small?: boolean }> = ({ small }) => (
  <span className={`font-display leading-none select-none inline-flex items-baseline gap-1 ${small ? 'text-[19px]' : 'text-2xl'}`}>
    {'Science'.split('').map((c, i) => (
      <span key={i} className="bob" style={{ animationDelay: `${i * 0.12}s`, color: ['#ff5fa2', '#ffd23f', '#3ee0b5', '#46c2ff', '#b07cff', '#ff9a6b', '#ff5fa2'][i], textShadow: '0 3px 0 rgba(0,0,0,.25)' }}>{c}</span>
    ))}
    <span className="text-white/80 text-[.6em] mx-0.5">with</span>
    <span className="text-white" style={{ textShadow: '0 3px 0 #7c4dff' }}>Violet</span>
  </span>
);

export const StarBadge: React.FC = () => {
  const p = useProgress();
  const r = rankOf(p.stars);
  return (
    <Link to="/my-lab/" title={`${wallet(p)} Science Coins to spend · ${p.stars} earned · ${r.name}`} className="hidden sm:flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full pl-1.5 pr-3 py-1 transition-colors">
      <span className="w-7 h-7 rounded-full grid place-items-center bg-sun text-[15px] shadow-[0_2px_0_#c98a00]">🪙</span>
      <span className="font-display text-sm text-white tabular-nums">{wallet(p)}</span>
      <span className="text-[11px] text-white/70 font-semibold hidden lg:inline">{r.emoji} {r.name}</span>
    </Link>
  );
};

export const SoundToggle: React.FC = () => {
  const p = useProgress();
  useEffect(() => { soundFx.enabled = p.sound; }, [p.sound]);
  return (
    <button
      onClick={() => { const on = !p.sound; setProgress(() => ({ sound: on })); soundFx.enabled = on; bgMusic.setEnabled(on); if (on) soundFx.playPop(1.2); }}
      className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 grid place-items-center text-white transition-colors"
      aria-label={p.sound ? 'Turn sound off' : 'Turn sound on'}>
      {p.sound ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
    </button>
  );
};

// the game corner: Online + full screen, pinned in the header on every game screen.
// Online.tsx registers its chip here (it imports from this file, so it can't be imported back).
let NavOnline: React.FC | null = null;
// (Family.tsx does the same for the player button)
let NavFamily: React.FC | null = null;
export const setNavFamily = (c: React.FC) => { NavFamily = c; };
export const setNavOnline = (c: React.FC) => { NavOnline = c; };
export const GAME_PATHS = ['/galaxy/', '/play/', '/my-lab/', '/lab/'];
export const isGamePath = (path: string) => GAME_PATHS.some((g) => path.startsWith(g));

/** "Read to me": tap any words to hear Violet read them; pop-up messages are read out loud */
export const ReadModeToggle: React.FC = () => {
  const on = useReadMode();
  return (
    <button onClick={() => { setReadMode(!on); if (!on) toast('Read to me is on! Tap any words and Violet will read them.', '📖'); }}
      className={`h-10 rounded-full border grid grid-flow-col place-items-center gap-1.5 px-2.5 sm:px-3 transition-colors ${on ? 'bg-sun text-grape border-sun' : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'}`}
      aria-pressed={on} aria-label="Read to me" title="Read to me: Violet reads the words for you" data-noread>
      <span className="text-lg leading-none">📖</span><span className="hidden xl:inline whitespace-nowrap text-sm font-display">Read to me</span>
    </button>
  );
};

export const FullscreenButton: React.FC = () => {
  const full = useFull();
  return (
    <button onClick={() => { setFull(!full); soundFx.playPop(full ? 0.9 : 1.2); }}
      className={`h-10 rounded-full border grid grid-flow-col place-items-center gap-1.5 px-2.5 sm:px-3 transition-colors ${full ? 'bg-sun text-grape border-sun' : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'}`}
      aria-label={full ? 'Leave full screen' : 'Full screen'} title={full ? 'Leave full screen' : 'Full screen'}>
      {full ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}<span className="hidden md:inline text-sm font-display">{full ? 'Exit' : 'Full screen'}</span>
    </button>
  );
};

export const Nav: React.FC = () => {
  const path = usePath();
  const game = isGamePath(path);
  useEffect(() => { if (!game) setFull(false); }, [game]);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const f = () => setScrolled(window.scrollY > 20); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => setOpen(false), [path]);
  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-night/75 backdrop-blur-xl shadow-[0_10px_30px_-15px_rgba(0,0,0,.6)]' : ''}`}>
      <nav className={`max-w-7xl mx-auto h-16 sm:h-[72px] flex items-center sm:gap-3 sm:px-6 ${game ? 'px-2 gap-1' : 'px-4 gap-3'}`}>
        <Link to="/" onClick={() => soundFx.playPop(1.3)} className="shrink-0 flex items-center gap-2" aria-label="Science with Violet home">
          <span className="w-10 h-10 rounded-2xl grid place-items-center text-xl bg-gradient-to-br from-candy to-violet shadow-[0_4px_0_#4b22b3] hover-wiggle">🔬</span>
          <span className={game ? 'hidden lg:inline' : ''}><Wordmark small /></span>
        </Link>
        <div className={`hidden items-center gap-2 ml-auto ${game ? '2xl:flex' : 'xl:flex'}`}>
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} onMouseEnter={() => soundFx.playHover?.()} onClick={() => soundFx.playPop(1.1)}
              className={`btn btn-sm ${path.startsWith(n.to) ? n.cls || '' : 'btn-ghost'}`}>
              <span>{n.emoji}</span>{n.label}
            </Link>
          ))}
        </div>
        <div className={`flex items-center sm:gap-2 ml-auto ${game ? 'gap-1 2xl:ml-2' : 'gap-2 xl:ml-2'}`}>
          {game && NavOnline && <NavOnline />}
          {NavFamily && <NavFamily />}
          <ReadModeToggle />
          {game && <NotifyBell />}
          {game && <FullscreenButton />}
          <StarBadge />
          <span className={game ? 'hidden sm:contents' : 'contents'}><SoundToggle /></span>
          <button onClick={() => { setOpen(!open); soundFx.playPop(1); }} className={`w-10 h-10 rounded-full bg-white/10 border border-white/20 grid place-items-center ${game ? '2xl:hidden' : 'xl:hidden'}`} aria-label="Menu">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div className={`px-4 pb-5 pt-1 grid grid-cols-2 gap-3 bg-night/95 backdrop-blur-xl ${game ? '2xl:hidden' : 'xl:hidden'}`}>
          {game && <div className="col-span-2 sm:hidden flex items-center justify-center gap-3 font-display"><SoundToggle /> Sound on or off</div>}
          {[...NAV, { to: '/experiments/', label: 'Experiments', emoji: '🔬', cls: 'btn-violet' }, { to: '/coloring/', label: 'Coloring', emoji: '🎨', cls: 'btn-sun' }, { to: '/worlds/', label: 'Worlds', emoji: '🪐', cls: 'btn-sky' }, { to: '/grown-ups/', label: 'Grown-ups', emoji: '👨‍👩‍👧', cls: 'btn-white' }].map((n) => (
            <Link key={n.to} to={n.to} className={`btn ${n.cls}`}><span>{n.emoji}</span>{n.label}</Link>
          ))}
        </div>
      )}
    </header>
  );
};

export const Footer: React.FC = () => (
  <footer className="relative mt-24 pt-16 pb-10 px-4 sm:px-6 bg-gradient-to-b from-transparent to-black/30">
    <div className="max-w-7xl mx-auto grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
      <div>
        <Wordmark />
        <p className="mt-4 text-white/70 max-w-sm leading-relaxed">A science show and a whole science world for curious kids. Real experiments with Violet, games to play and a story to explore.</p>
        <a href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer" className="btn btn-sm mt-5" style={{ ['--c' as any]: '#ff3b3b', ['--e' as any]: '#a90f0f' }}>
          <Play className="w-4 h-4 fill-current" /> Watch on YouTube
        </a>
      </div>
      <FooterCol title="Play" links={[['/galaxy/', 'Space Explorers'], ['/play/', 'Space Explorers Story'], ['/lab/', 'Potion Lab'], ['/my-lab/', 'Build Your Lab'], ['/coloring/', 'Coloring Book'], ['/games/', 'Science Games'], ['/worlds/', 'Science Worlds']]} />
      <FooterCol title="Learn" links={[['/videos/', 'All Videos'], ['/experiments/', 'Experiments at Home'], ['/experiments/elephant-toothpaste/', 'Elephant Toothpaste'], ['/experiments/how-to-make-slime/', 'How to Make Slime']]} />
      <FooterCol title="Grown-ups" links={[['/grown-ups/', 'Resources & Kits'], ['/grown-ups/#visit', 'Science Places to Visit'], ['/online-safety/', 'Online Play Safety'], ['/privacy/', 'Privacy Policy'], ['/terms/', 'Terms & Rules'], ['/about/', 'About the Show']]} />
    </div>
    <div className="max-w-7xl mx-auto mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row gap-3 justify-between text-sm text-white/50">
      <span>© {new Date().getFullYear()} Science with Violet · Produced by <a className="underline hover:text-white" href="https://intrepidmediagiant.com" target="_blank" rel="noopener">Intrepid Media Giant</a></span>
      <a className="hover:text-white" href="mailto:info@intrepidmediagiant.com">info@intrepidmediagiant.com</a>
    </div>
  </footer>
);
const FooterCol: React.FC<{ title: string; links: [string, string][] }> = ({ title, links }) => (
  <div>
    <div className="kicker mb-4">{title}</div>
    <ul className="space-y-2.5">{links.map(([to, l]) => <li key={to}><Link to={to} className="text-white/75 hover:text-white font-medium">{l}</Link></li>)}</ul>
  </div>
);

export const SectionHead: React.FC<{ kicker: string; title: React.ReactNode; text?: React.ReactNode; tone?: '' | 'sun' | 'pink' | 'mint' | 'sky'; center?: boolean; as?: 'h1' | 'h2' }> = ({ kicker, title, text, tone = '', center, as = 'h2' }) => {
  const H = as;
  return (
    <div className={center ? 'text-center mx-auto max-w-3xl' : 'max-w-3xl'}>
      <div className="kicker">{kicker}</div>
      <H className={`h-pop ${tone ? 'h-pop-' + tone : ''} mt-3 ${as === 'h1' ? 'text-5xl sm:text-6xl md:text-7xl' : 'text-4xl sm:text-5xl md:text-6xl'}`}>{title}</H>
      {text && <p className="mt-5 text-lg sm:text-xl text-white/75 leading-relaxed">{text}</p>}
    </div>
  );
};

// a card that tilts toward the mouse like a shiny trading card
export const Tilt: React.FC<{ className?: string; children: React.ReactNode; max?: number; style?: React.CSSProperties }> = ({ className = '', children, max = 10, style }) => {
  const r = useRef<HTMLDivElement>(null);
  const [s, setS] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, on: false });
  return (
    <div ref={r} className={className} style={{ perspective: 900, ...style }}
      onPointerMove={(e) => { const b = r.current!.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; setS({ rx: (0.5 - y) * max, ry: (x - 0.5) * max, gx: x * 100, gy: y * 100, on: true }); }}
      onPointerLeave={() => setS({ rx: 0, ry: 0, gx: 50, gy: 50, on: false })}>
      <div className="relative h-full transition-transform duration-200 ease-out will-change-transform" style={{ transform: `rotateX(${s.rx}deg) rotateY(${s.ry}deg) ${s.on ? 'translateZ(10px) scale(1.02)' : ''}`, transformStyle: 'preserve-3d' }}>
        {children}
        <div className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300" style={{ opacity: s.on ? 1 : 0, background: `radial-gradient(circle at ${s.gx}% ${s.gy}%, rgba(255,255,255,.35), transparent 50%)`, mixBlendMode: 'overlay' }} />
      </div>
    </div>
  );
};

export const VideoCard: React.FC<{ e: Experiment; onPlay: (e: Experiment) => void; big?: boolean; showLink?: boolean }> = ({ e, onPlay, big, showLink = true }) => {
  const cat = CATEGORY_LABEL[e.category];
  return (
    <Tilt className="h-full" max={8}>
      <article className="card h-full flex flex-col group" style={{ borderRadius: 26 }}>
        <button onClick={() => { soundFx.playPop(1.1); onPlay(e); }} className="relative block aspect-video overflow-hidden text-left" aria-label={`Play ${e.title}`}>
          <img src={thumb(e)} alt={`Violet doing the ${e.title} experiment`} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
          <div className="absolute inset-0 bg-gradient-to-t from-night/80 via-transparent to-transparent" />
          <span className="absolute top-3 left-3 text-[11px] font-display px-2.5 py-1 rounded-full text-white" style={{ background: cat.color, boxShadow: '0 3px 0 rgba(0,0,0,.25)' }}>{cat.emoji} {cat.label}</span>
          <span className="absolute inset-0 grid place-items-center">
            <span className="w-16 h-16 rounded-full bg-white/95 grid place-items-center shadow-[0_6px_0_rgba(0,0,0,.25)] scale-90 group-hover:scale-110 transition-transform duration-300">
              <Play className="w-7 h-7 text-candy fill-current translate-x-0.5" />
            </span>
          </span>
          <span className="absolute bottom-3 right-3 text-xs font-bold bg-black/60 px-2 py-0.5 rounded-md">{Math.floor(e.seconds / 60)}:{String(e.seconds % 60).padStart(2, '0')}</span>
        </button>
        <div className="p-5 flex flex-col flex-1">
          <h3 className={`font-display ${big ? 'text-2xl' : 'text-xl'} text-white flex items-center gap-2`}><span>{e.emoji}</span>{e.title}</h3>
          <p className="mt-2 text-white/70 text-[15px] leading-relaxed flex-1">{e.blurb}</p>
          {showLink && e.category !== 'show' && (
            <Link to={`/experiments/${e.slug}/`} className="mt-4 self-start text-sm font-display text-sun hover:text-white transition-colors">
              {e.steps ? 'Try it at home →' : 'See the episode →'}
            </Link>
          )}
        </div>
      </article>
    </Tilt>
  );
};

export const VideoPlayer: React.FC<{ e: Experiment | null; onClose: () => void }> = ({ e, onClose }) => {
  useEffect(() => {
    if (!e) return;
    bgMusic.pause();
    const k = (ev: KeyboardEvent) => ev.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [e, onClose]);
  if (!e) return null;
  return (
    <div className="fixed inset-0 z-[80] bg-night/90 backdrop-blur-md grid place-items-center p-3 sm:p-6" onClick={onClose}>
      <div className="w-full max-w-5xl pop-in" onClick={(ev) => ev.stopPropagation()}>
        <div className="flex items-center justify-between mb-3 gap-3">
          <h3 className="font-display text-xl sm:text-3xl text-white truncate">{e.emoji} {e.title}</h3>
          <div className="flex gap-2 shrink-0">
            <a href={watchUrl(e.id)} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-ghost hidden sm:inline-flex">YouTube <ExternalLink className="w-4 h-4" /></a>
            <button onClick={onClose} className="btn btn-sm btn-white" aria-label="Close video"><X className="w-4 h-4" /></button>
          </div>
        </div>
        <div className={`${e.short ? 'aspect-[9/16] max-h-[78vh] mx-auto' : 'aspect-video'} w-full rounded-3xl overflow-hidden bg-black ring-4 ring-white/15 shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)]`}>
          <iframe className="w-full h-full" src={embed(e.id)} title={e.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      </div>
    </div>
  );
};

// a toast that pops up when you earn stars or badges. Every message also goes into the 🔔 notification center.
// In the games, messages don't pile up over the screen: one small note at a time, and the same message again
// soon after (like "Your backpack is full!") only goes into the center, so kids can still see where they're going.
type ToastMsg = { id: number; text: string; emoji: string };
type Note = ToastMsg & { at: number };
let pushToast: (t: Omit<ToastMsg, 'id'>) => void = () => {};
let notes: Note[] = [], unread = 0;
const noteSubs = new Set<() => void>();
const noteSnap = { notes, unread };
const emitNotes = () => { Object.assign(noteSnap, { notes, unread }); noteSubs.forEach((f) => f()); };
let noteVer = 0;
const useNotes = () => { const [, force] = useState(0); useEffect(() => { const f = () => force(++noteVer); noteSubs.add(f); return () => { noteSubs.delete(f); }; }, []); return noteSnap; };
/** put a message in the 🔔 center only, with no pop-up (for things you can read later, like planet facts) */
export const notify = (text: string, emoji = 'ℹ️') => {
  if (notes.some((n) => n.text === text)) return;
  notes = [{ id: Date.now() + Math.random(), text, emoji, at: Date.now() }, ...notes].slice(0, 40); unread++; emitNotes();
};
export const toast = (text: string, emoji = '⭐') => {
  const now = Date.now(), again = notes.find((n) => n.text === text && now - n.at < 20000);
  if (again) { again.at = now; notes = [again, ...notes.filter((n) => n !== again)]; } else { notes = [{ id: now + Math.random(), text, emoji, at: now }, ...notes].slice(0, 40); unread++; }
  emitNotes();
  if (!(again && typeof location !== 'undefined' && isGamePath(location.pathname))) pushToast({ text, emoji });
};
export const Toasts: React.FC = () => {
  const path = usePath(); const game = isGamePath(path);
  const [list, setList] = useState<ToastMsg[]>([]);
  const gameRef = useRef(game); gameRef.current = game;
  useEffect(() => {
    pushToast = (t) => {
      const id = Date.now() + Math.random(); if (readMode()) void readText(t.text);
      setList((l) => (gameRef.current ? [{ ...t, id }] : [...l, { ...t, id }]));
      setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), gameRef.current ? Math.min(3800, 2000 + t.text.length * 20) : Math.min(6500, 2600 + t.text.length * 35));
    };
  }, []);
  return (
    <div className={`toasts fixed z-[90] right-4 flex flex-col gap-2 items-end pointer-events-none ${game ? 'top-[68px] left-auto' : 'top-20 left-4 sm:left-auto'}`}>
      {list.map((t) => game ? (
        <div key={t.id} className="pop-in max-w-[300px] flex items-center gap-1.5 bg-white/90 text-grape font-display text-[13px] leading-snug px-3 py-1.5 rounded-xl shadow-[0_3px_0_#d9c9ff]">
          <span className="text-base">{t.emoji}</span><span className="toast-text line-clamp-2">{t.text}</span>
        </div>
      ) : (
        <div key={t.id} className="pop-in max-w-[480px] flex items-center gap-2 bg-white text-grape font-display px-4 py-2.5 rounded-2xl shadow-[0_6px_0_#d9c9ff,0_16px_30px_-10px_rgba(0,0,0,.5)]">
          <span className="text-xl">{t.emoji}</span><span className="toast-text">{t.text}</span>
        </div>
      ))}
    </div>
  );
};

/** extra things in the phone that need an answer (friend requests); the friends code fills this in */
type BellExtra = { count: () => number; Panel: React.FC<{ close: () => void }> };
let bellExtra: BellExtra | null = null;
export const setBellExtra = (x: BellExtra) => { bellExtra = x; emitNotes(); };
export const bumpBell = () => emitNotes();
/** 📱 your phone: friend requests to answer, and every message from the game, to read whenever you like (newest first) */
export const NotifyBell: React.FC = () => {
  const { notes: list, unread: unreadN } = useNotes();
  const waiting = bellExtra?.count() || 0, n = unreadN + waiting;
  const Extra = bellExtra?.Panel;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    unread = 0; emitNotes();
    const away = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('pointerdown', away); return () => window.removeEventListener('pointerdown', away);
  }, [open]);
  const ago = (at: number) => { const s = Math.round((Date.now() - at) / 1000); return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; };
  return (
    <div ref={box} className="relative" data-noread>
      <button onClick={() => setOpen((o) => !o)} aria-label={`Messages${n ? `: ${n} new` : ''}`} aria-expanded={open}
        className="relative h-10 w-10 rounded-full border bg-white/10 hover:bg-white/20 border-white/20 text-white grid place-items-center">
        <span className="text-lg leading-none">📱</span>
        {n > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-candy text-white text-[11px] font-bold grid place-items-center">{n > 9 ? '9+' : n}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-[95] w-[min(340px,calc(100vw-24px))] max-h-[60svh] overflow-y-auto rounded-2xl bg-white text-grape shadow-[0_8px_0_#d9c9ff,0_24px_50px_-12px_rgba(0,0,0,.6)] p-2">
          <div className="flex items-center justify-between px-2 py-1"><b className="font-display text-lg">📱 My Phone</b>
            {list.length > 0 && <button className="text-xs underline" onClick={() => { notes = []; emitNotes(); }}>Clear all</button>}</div>
          {Extra && <Extra close={() => setOpen(false)} />}
          {list.length === 0 ? <p className="px-2 py-3 text-sm text-grape/70">No messages yet. Your game news shows up here.</p>
            : list.map((m) => (
              <div key={m.id} className="flex gap-2 items-start px-2 py-2 border-t border-[#f1ebff] text-sm">
                <span className="text-lg leading-none">{m.emoji}</span><div className="flex-1"><div>{m.text}</div><div className="text-[11px] text-grape/50">{ago(m.at)}</div></div>
              </div>))}
        </div>
      )}
    </div>
  );
};

export const RankBar: React.FC = () => {
  const p = useProgress();
  const r = rankOf(p.stars); const n = nextRank(p.stars);
  const pct = n ? ((p.stars - r.at) / (n.at - r.at)) * 100 : 100;
  return (
    <div className="card p-4 flex items-center gap-4">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sun to-peach grid place-items-center text-3xl shadow-[0_4px_0_#c98a00]">{r.emoji}</div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline gap-2"><span className="font-display text-white">{r.name}</span><span className="text-sm text-white/70">🪙 {p.stars}{n ? ` / ${n.at}` : ''}</span></div>
        <div className="mt-2 h-3 rounded-full bg-black/30 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-sun via-candy to-violet transition-all duration-700" style={{ width: `${pct}%` }} /></div>
        {n && <div className="mt-1.5 text-xs text-white/60">Next rank: {n.emoji} {n.name}</div>}
      </div>
    </div>
  );
};

export const Sticker: React.FC<{ children: React.ReactNode; color?: string; rotate?: number; className?: string }> = ({ children, color = '#ffd23f', rotate = -6, className = '' }) => (
  <span className={`inline-flex items-center gap-1 font-display text-sm px-3 py-1.5 rounded-xl text-grape ${className}`} style={{ background: color, transform: `rotate(${rotate}deg)`, boxShadow: '0 4px 0 rgba(0,0,0,.2), 0 0 0 3px #fff' }}>{children}</span>
);

// Violet's cartoon portrait (rendered from her 3D character) for speech bubbles across the site
export const VioletFace: React.FC<{ size?: number; className?: string }> = ({ size = 44, className = '' }) => (
  <img src="/violet.png" alt="Violet" width={size} height={size} loading="lazy" decoding="async"
    className={`shrink-0 rounded-full bg-gradient-to-br from-sun via-peach to-candy shadow-[0_3px_0_rgba(0,0,0,.18)] ring-2 ring-white ${className}`} style={{ width: size, height: size }} />
);
