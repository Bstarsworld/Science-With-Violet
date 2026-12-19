import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, navigate } from '../router';
import { SectionHead, VideoCard, VideoPlayer, Tilt, Sticker, RankBar, VioletFace } from '../ui';
import { EXPERIMENTS, bySlug, type Experiment, thumb } from '../data/videos';
import { SCIENCE_NODES } from '../data/scienceData';
import { soundFx, bgMusic } from '../utils/audio';
import { say } from '../utils/voice';
import { GAMES } from './Games';
import type { Portal } from '../three/HeroScene';

const HeroScene = lazy(() => import('../three/HeroScene'));

const FACTS = [
  'Hi, I’m Violet! Click a moon to explore, or pop the floating science toys!',
  'Did you know? Honey never spoils. Scientists found 3,000-year-old honey that was still good to eat!',
  'A day on Venus is longer than a whole year on Venus!',
  'Octopuses have three hearts and blue blood. So cool!',
  'Lightning is five times hotter than the surface of the Sun!',
  'Bananas are a little bit radioactive. (Don’t worry, they’re totally safe!)',
  'Your bones are stronger than steel, for their weight!',
  'There are more stars in the universe than grains of sand on every beach on Earth.',
  'A teaspoon of a neutron star would weigh about as much as a mountain!',
];

export default function Home() {
  const [fact, setFact] = useState(0);
  const [video, setVideo] = useState<Experiment | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); bgMusic.start(); }, []);
  const onGo = (p: Portal) => { soundFx.playWhoosh?.(); navigate(p.path); };
  const onViolet = () => { if (!say(Math.random() < 0.4 ? 'catchphrase' : 'hi-home')) soundFx.playFanfare?.(); setFact((f) => (f + 1) % FACTS.length || 1); };

  const featured = bySlug('elephant-toothpaste')!;
  const more = ['mentos-and-soda', 'how-to-make-slime', 'cloud-in-a-bottle', 'diy-bottle-rocket'].map((s) => bySlug(s)!);
  const atHome = EXPERIMENTS.filter((e) => e.steps).slice(0, 8);

  return (
    <>
      {/* HERO: Planet Violet */}
      <section className="relative h-[100svh] min-h-[640px] overflow-hidden">
        <div className="absolute inset-0">
          {ready && (
            <Suspense fallback={<HeroFallback />}>
              <HeroScene onGo={onGo} onViolet={onViolet} />
            </Suspense>
          )}
          {!ready && <HeroFallback />}
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-20 sm:top-24 text-center px-4">
          <div className="kicker">Welcome to Planet Violet</div>
          <h1 className="h-pop text-[2.4rem] leading-none sm:text-6xl md:text-[4.2rem] mt-2">
            Science is <span className="rainbow-text" style={{ textShadow: 'none', filter: 'drop-shadow(0 6px 0 #4b22b3)' }}>out of this world!</span>
          </h1>
          <p className="sr-only">Science with Violet: fun science experiments, science games and videos for kids. Explore Planet Violet, mix potions in the lab and create your own scientist.</p>
        </div>
        {/* Violet's speech bubble */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-28 sm:bottom-32 w-[min(92vw,520px)]">
          <button key={fact} onClick={onViolet} className="pop-in w-full text-left flex items-center gap-3 bg-white text-grape rounded-3xl px-4 py-3 shadow-[0_6px_0_#d9c9ff,0_20px_40px_-15px_rgba(0,0,0,.6)]">
            <VioletFace size={48} />
            <span><span className="block font-display text-[11px] tracking-widest text-candy uppercase">Violet says</span><span className="font-semibold leading-snug">{FACTS[fact]}</span></span>
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-6 sm:bottom-8 flex justify-center gap-3 px-4">
          <Link to="/galaxy/" onClick={() => soundFx.playFanfare?.()} className="btn btn-sun btn-lg">🚀 Play Space Explorers</Link>
          <button onClick={() => { soundFx.playPop(1.1); setVideo(featured); }} className="btn btn-lg hidden sm:inline-flex">▶ Watch Violet</button>
        </div>
      </section>

      {/* THE GAME: gameplay trailer + a big Play Now */}
      <SpaceExplorers />

      {/* NEW EPISODES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead kicker="Violet TV" title={<>Real experiments, <span className="h-pop-pink h-pop">real explosions</span></>} text="Violet does every experiment for real, in her lab and on field trips. Watch, then try it yourself!" />
          <Link to="/videos/" className="btn btn-sky">All {EXPERIMENTS.length} videos →</Link>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <FeaturedVideo e={featured} onPlay={setVideo} />
          <div className="grid grid-cols-2 gap-4">
            {more.map((e) => <MiniVideo key={e.id} e={e} onPlay={setVideo} />)}
          </div>
        </div>
      </section>

      {/* SCIENCE ISLAND */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-28">
        <Tilt max={4}>
          <div className="relative overflow-hidden rounded-[36px] p-8 sm:p-12 lg:p-16 bg-gradient-to-br from-[#1fb88e] via-[#169a9e] to-[#2b4fd6] shadow-[0_14px_0_#0d4f7a,0_40px_80px_-30px_rgba(0,0,0,.8)]">
            <div className="absolute -right-24 -top-24 w-[420px] h-[420px] rounded-full bg-white/10 blur-2xl" />
            <div className="absolute right-6 bottom-6 text-[160px] leading-none opacity-90 floaty select-none hidden md:block">🏝️</div>
            <div className="relative max-w-2xl">
              <Sticker color="#ffd23f">✨ New · Story mode</Sticker>
              <h2 className="h-pop text-5xl sm:text-6xl mt-5">Space Explorers needs <span className="h-pop-sun h-pop">you!</span></h2>
              <p className="mt-5 text-lg sm:text-xl text-white/90 leading-relaxed">
                A meteor shower knocked out the power in Violet&apos;s lab and scattered her science treasures across the island.
                Create your own scientist, explore five zones, collect treasures, finish quests and earn Science Coins to climb from
                <b> Curious Kid</b> all the way to <b>Cosmic Genius</b>.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/play/" className="btn btn-sun btn-lg">🧑‍🔬 Create my scientist</Link>
              </div>
              <div className="mt-8 max-w-md"><RankBar /></div>
            </div>
          </div>
        </Tilt>
      </section>

      {/* LAB + GAMES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-28">
        <SectionHead kicker="Play & learn" title={<>Games that make you <span className="h-pop-sun h-pop">think</span></>} text="Mix potions, dig for fossils, launch rockets and find out what sinks or floats. Every game teaches real science." />
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Tilt className="md:col-span-2 lg:col-span-1 lg:row-span-2">
            <Link to="/lab/" className="block h-full rounded-[30px] p-8 bg-gradient-to-br from-[#ff5fa2] via-[#c43dd6] to-[#6b2bd9] shadow-[0_10px_0_#4a1a8a,0_30px_60px_-25px_rgba(0,0,0,.8)] relative overflow-hidden group">
              <div className="text-[110px] leading-none group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500">⚗️</div>
              <div className="kicker !text-white/80 mt-6">3D game</div>
              <h3 className="h-pop text-4xl mt-2">The Potion Lab</h3>
              <p className="mt-3 text-white/90 text-lg">Mix chemicals and discover 12 reactions: fizz, foam, glow and color-changing magic. Mix the wrong ones and… <b>KABOOM!</b></p>
              <span className="btn btn-white mt-6">Enter the lab →</span>
            </Link>
          </Tilt>
          {GAMES.slice(0, 4).map((g) => (
            <Tilt key={g.id}>
              <Link to={`/games/#${g.id}`} className="card block p-6 h-full group">
                <div className="flex items-center gap-4">
                  <span className="w-16 h-16 rounded-2xl grid place-items-center text-4xl group-hover:scale-110 group-hover:-rotate-6 transition-transform" style={{ background: g.color, boxShadow: '0 5px 0 rgba(0,0,0,.25)' }}>{g.emoji}</span>
                  <div><h3 className="font-display text-xl text-white">{g.title}</h3><p className="text-white/65 text-sm mt-1">{g.sub}</p></div>
                </div>
              </Link>
            </Tilt>
          ))}
        </div>
      </section>

      {/* TRY AT HOME */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHead kicker="Try it at home" tone="" title={<>Easy experiments with <span className="h-pop-mint h-pop">kitchen stuff</span></>} text="Every experiment has a video, a materials list, simple steps and the science explained." />
          <Link to="/experiments/" className="btn btn-mint">All experiments →</Link>
        </div>
        <div className="mt-10 grid gap-5 grid-cols-2 lg:grid-cols-4">
          {atHome.map((e, i) => (
            <Tilt key={e.slug}>
              <Link to={`/experiments/${e.slug}/`} className="card-solid block rounded-[26px] overflow-hidden group h-full" style={{ transform: `rotate(${(i % 2 ? 1 : -1) * 0.6}deg)` }}>
                <div className="aspect-[4/3] overflow-hidden"><img src={thumb(e)} alt={e.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" /></div>
                <div className="p-4">
                  <div className="font-display text-lg leading-tight">{e.emoji} {e.title}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <span className="px-2 py-0.5 rounded-full bg-lilac/40">⏱ {e.time}</span>
                    <span className="px-2 py-0.5 rounded-full bg-mint/40">{e.level}</span>
                  </div>
                </div>
              </Link>
            </Tilt>
          ))}
        </div>
      </section>

      {/* WORLDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-28">
        <SectionHead center kicker="Explore" title={<>Six science <span className="h-pop-sky h-pop">worlds</span></>} text="Blast into space, dig up dinosaurs, meet animals and travel through the human body." />
        <div className="mt-12 grid grid-cols-2 md:grid-cols-3 gap-5">
          {SCIENCE_NODES.map((n) => (
            <Tilt key={n.id}>
              <Link to={`/worlds/${n.id}/`} className="block rounded-[30px] p-6 h-full relative overflow-hidden group" style={{ background: `linear-gradient(160deg, ${n.color}, ${n.accentColor})`, boxShadow: `0 8px 0 rgba(0,0,0,.25), 0 30px 50px -25px ${n.color}` }}>
                <div className="absolute -right-6 -bottom-6 w-36 h-36 rounded-full bg-white/15" />
                <div className="text-6xl sm:text-7xl group-hover:scale-125 group-hover:rotate-12 transition-transform duration-500 origin-bottom-left">{n.emoji}</div>
                <h3 className="font-display text-xl sm:text-2xl text-white mt-4 leading-tight">{n.title.charAt(0) + n.title.slice(1).toLowerCase()}</h3>
                <p className="text-white/85 text-sm mt-1 font-semibold">{n.subtitle}</p>
              </Link>
            </Tilt>
          ))}
        </div>
      </section>

      {/* GROWN-UPS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-28">
        <div className="card p-8 sm:p-12 grid md:grid-cols-[1fr_auto] gap-8 items-center">
          <div>
            <div className="kicker">For parents & teachers</div>
            <h2 className="font-display text-3xl sm:text-4xl mt-3">The best science resources, all in one place</h2>
            <p className="mt-4 text-white/75 text-lg max-w-2xl">Hand-picked science websites from NASA, NOAA and the Smithsonian, the best places to buy science kits, and science museums to visit in Los Angeles and across the USA.</p>
          </div>
          <Link to="/grown-ups/" className="btn btn-white btn-lg">For grown-ups →</Link>
        </div>
      </section>

      <VideoPlayer e={video} onClose={() => { setVideo(null); bgMusic.start(); }} />
    </>
  );
}

const HeroFallback = () => (
  <div className="absolute inset-0 grid place-items-center">
    <div className="w-[60vmin] h-[60vmin] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe1f3,#c9b3ff_45%,#7c4dff_80%)] shadow-[0_0_120px_rgba(201,179,255,.45)] floaty" />
  </div>
);

const FeaturedVideo: React.FC<{ e: Experiment; onPlay: (e: Experiment) => void }> = ({ e, onPlay }) => (
  <Tilt max={5}>
    <button onClick={() => { soundFx.playPop(1); onPlay(e); }} className="group relative block w-full aspect-video rounded-[32px] overflow-hidden text-left shadow-[0_12px_0_#4b22b3,0_40px_80px_-30px_rgba(0,0,0,.9)] ring-4 ring-white/20">
      <img src={thumb(e)} alt="Violet making elephant toothpaste" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
      <div className="absolute inset-0 bg-gradient-to-t from-night via-night/20 to-transparent" />
      <div className="absolute left-6 right-6 bottom-6 sm:left-8 sm:bottom-8">
        <Sticker color="#ff5fa2" rotate={-4}><span className="text-white">🔥 Fan favorite</span></Sticker>
        <h3 className="h-pop text-4xl sm:text-5xl mt-4">{e.emoji} {e.title}</h3>
        <p className="mt-2 text-white/85 text-lg max-w-xl">{e.blurb}</p>
      </div>
      <span className="absolute top-6 right-6 w-20 h-20 rounded-full bg-white grid place-items-center shadow-[0_6px_0_rgba(0,0,0,.25)] group-hover:scale-110 transition-transform">
        <span className="ml-1 w-0 h-0 border-y-[14px] border-y-transparent border-l-[22px] border-l-candy" />
      </span>
    </button>
  </Tilt>
);

const MiniVideo: React.FC<{ e: Experiment; onPlay: (e: Experiment) => void }> = ({ e, onPlay }) => (
  <Tilt>
    <button onClick={() => { soundFx.playPop(1.2); onPlay(e); }} className="group relative block w-full h-full min-h-[150px] rounded-[24px] overflow-hidden text-left ring-2 ring-white/15 shadow-[0_8px_0_rgba(0,0,0,.25)]">
      <img src={thumb(e)} alt={e.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
      <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-transparent to-transparent" />
      <div className="absolute left-3 right-3 bottom-3 font-display text-white text-base sm:text-lg leading-tight">{e.emoji} {e.title}</div>
    </button>
  </Tilt>
);

// ---------------- Space Explorers: the game, sold with real gameplay ----------------
const SE_FEATURES: [string, string, string][] = [
  ['🪐', 'Real planets', 'Land on Mars, the Moon, Titan, Europa and more'],
  ['📡', '35 missions', 'Mission Control calls you on the radio'],
  ['🎖️', '11 ranks', 'Space Cadet all the way to Space Legend'],
  ['✨', 'Find the stars', 'Orion’s Belt, the North Star, the Big Dipper'],
  ['🐾', 'Pets + homes', 'Pets with outfits, and a home on every world'],
  ['🧑‍🚀', 'Play with friends', 'Fly together, race and team up on missions'],
];
const LazyLoop: React.FC<{ src: string; poster: string; className?: string }> = ({ src, poster, className = '' }) => {
  const ref = React.useRef<HTMLVideoElement>(null); const [on, setOn] = useState(false);
  useEffect(() => {
    const v = ref.current; if (!v || typeof IntersectionObserver === 'undefined') { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); v.play?.().catch(() => {}); } else v.pause?.(); }, { rootMargin: '200px' });
    io.observe(v); return () => io.disconnect();
  }, []);
  return <video ref={ref} className={className} poster={poster} src={on ? src : undefined} muted loop playsInline autoPlay preload="none" aria-label="Space Explorers gameplay" />;
};
const SpaceExplorers: React.FC = () => (
  <section className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-20 sm:pt-24">
    <div className="text-center">
      <div className="kicker">New! The Science with Violet game</div>
      <h2 className="h-pop text-[2.3rem] sm:text-6xl leading-[0.95] mt-2">Become a <span className="rainbow-text" style={{ textShadow: 'none', filter: 'drop-shadow(0 6px 0 #4b22b3)' }}>Space Explorer</span> with Violet!</h2>
      <p className="mt-4 text-lg sm:text-xl text-white/80 max-w-2xl mx-auto">Fly your own rocket across the real solar system. Take missions from Mission Control, land on alien worlds, earn coins and rank up from Space Cadet to Space Legend.</p>
    </div>
    <Link to="/galaxy/" onClick={() => soundFx.playFanfare?.()} className="group relative mt-8 block rounded-[32px] overflow-hidden border-4 border-white/15 shadow-[0_30px_80px_-25px_rgba(124,77,255,.9)]" aria-label="Play Space Explorers now">
      <LazyLoop src="/video/space-explorers.mp4" poster="/video/space-explorers.jpg" className="w-full aspect-video object-cover bg-night" />
      <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="hidden sm:block text-left">
          <div className="font-display text-3xl text-white drop-shadow">Your rocket is ready, Explorer.</div>
          <div className="text-white/80 font-semibold">Free · no ads · no sign-up · works on iPad</div>
        </div>
        <span className="play-now btn btn-sun btn-lg !text-2xl sm:!text-3xl !px-10 sm:!px-14 !py-5 group-hover:scale-105 transition-transform">▶ PLAY NOW</span>
      </div>
    </Link>
    <div className="mt-8 grid grid-cols-2 lg:grid-cols-6 gap-3">
      {SE_FEATURES.map(([e, title, text]) => (
        <div key={title} className="card p-4 text-center">
          <div className="text-3xl">{e}</div>
          <div className="font-display text-lg mt-1 leading-tight">{title}</div>
          <div className="text-xs text-white/70 mt-1">{text}</div>
        </div>
      ))}
    </div>
  </section>
);
