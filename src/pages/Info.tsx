import React from 'react';
import { Link } from '../router';
import { SectionHead, Tilt, Sticker, VioletFace } from '../ui';
import { LEARN, SHOP, VISIT_LA, VISIT_USA, type Resource } from '../data/resources';
import { PLAYLIST_URL, EPISODES } from '../data/videos';
import { ExternalLink, ShieldCheck, Mail, Play } from 'lucide-react';

const ResourceGrid: React.FC<{ items: Resource[]; cols?: string }> = ({ items, cols = 'sm:grid-cols-2 lg:grid-cols-3' }) => (
  <div className={`mt-8 grid gap-5 ${cols}`}>
    {items.map((r) => (
      <Tilt key={r.url} max={6}>
        <a href={r.url} target="_blank" rel="noopener noreferrer" className="card flex gap-4 p-5 h-full group hover:bg-white/15 transition-colors">
          <span className="w-14 h-14 shrink-0 rounded-2xl bg-white/90 grid place-items-center text-3xl shadow-[0_4px_0_rgba(0,0,0,.2)] group-hover:scale-110 group-hover:-rotate-6 transition-transform">{r.emoji}</span>
          <span className="min-w-0">
            <span className="font-display text-lg text-white flex items-center gap-1.5">{r.name} <ExternalLink className="w-3.5 h-3.5 opacity-50 shrink-0" /></span>
            {r.tag && <span className="text-[11px] font-bold uppercase tracking-wider text-sun">{r.tag}</span>}
            <span className="block text-white/70 text-[15px] mt-1 leading-relaxed">{r.text}</span>
          </span>
        </a>
      </Tilt>
    ))}
  </div>
);

export const GrownUpsPage: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32">
    <SectionHead as="h1" kicker="For parents & teachers" title={<>Science resources for <span className="h-pop-sun h-pop">grown-ups</span></>} text="Our favorite places to learn science, buy science kits and see science up close, plus how Science with Violet keeps kids safe." />

    <div className="mt-12 grid md:grid-cols-3 gap-5">
      <div className="card p-6"><ShieldCheck className="w-9 h-9 text-mint" /><h2 className="font-display text-xl mt-3">Safe by design</h2><p className="text-white/70 mt-2">No ads, no typed chat, and no account needed. Game progress is saved on your own device. If you’d like it on every device, a parent can sign in to a free family account, and we never ask for a child&apos;s name, age or email. Optional online play is turned on by a grown-up and uses preset phrases only. <Link to="/online-safety/" className="underline">How online play works</Link> · <Link to="/privacy/" className="underline">Privacy</Link></p></div>
      <div className="card p-6"><span className="text-4xl">🎬</span><h2 className="font-display text-xl mt-3">Real experiments</h2><p className="text-white/70 mt-2">Every one of our {EPISODES.length} episodes is filmed for real, with Violet doing the science herself.</p></div>
      <div className="card p-6"><span className="text-4xl">📚</span><h2 className="font-display text-xl mt-3">Made for K–5</h2><p className="text-white/70 mt-2">Experiments, facts and games are written for kindergarten through fifth grade and line up with the science taught in school.</p></div>
    </div>

    <section className="mt-20"><h2 className="h-pop text-4xl">🌐 Learn online</h2><p className="text-white/70 mt-2">Free, trusted science websites for kids from NASA, NOAA, the Smithsonian and more.</p><ResourceGrid items={LEARN} /></section>
    <section className="mt-20"><h2 className="h-pop text-4xl">🛒 Where to buy science kits</h2><p className="text-white/70 mt-2">The best shops for science kits, lab gear and experiment supplies.</p><ResourceGrid items={SHOP} cols="sm:grid-cols-2 lg:grid-cols-4" /></section>
    <section id="visit" className="mt-20 scroll-mt-24"><h2 className="h-pop text-4xl">📍 Science places in Los Angeles</h2><p className="text-white/70 mt-2">Violet&apos;s hometown is full of amazing science. Many of these are free!</p><ResourceGrid items={VISIT_LA} cols="sm:grid-cols-2 lg:grid-cols-4" /></section>
    <section className="mt-20"><h2 className="h-pop text-4xl">🇺🇸 Science road trips across the USA</h2><ResourceGrid items={VISIT_USA} /></section>

    <section className="mt-20 card p-8 sm:p-10 grid md:grid-cols-[1fr_auto] gap-6 items-center">
      <div><h2 className="font-display text-3xl">Brands, schools & partnerships</h2><p className="text-white/70 mt-2 text-lg">Want Violet to visit your event, review your science kit or work together? Get in touch.</p></div>
      <a href="mailto:info@intrepidmediagiant.com?subject=Science%20with%20Violet" className="btn btn-white btn-lg"><Mail className="w-5 h-5" /> info@intrepidmediagiant.com</a>
    </section>
  </div>
);

export const AboutPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32">
    <div className="flex mb-6"><VioletFace size={140} className="bob ring-4" /></div>
    <SectionHead as="h1" kicker="About the show" title={<>Hi, I&apos;m <span className="h-pop-pink h-pop">Violet!</span></>} text="I'm a young scientist from Los Angeles, and I love finding out why things happen. On my show, I do real experiments, go on science field trips, and ask the experts big questions." />
    <div className="mt-12 grid md:grid-cols-3 gap-5">
      {[['🧪', 'Real experiments', 'Foam towers, soda geysers, slime, clouds in a bottle and rockets. Everything you see really happened.'], ['🚗', 'Field trips', 'From the LA Auto Show to the Electrify Expo, Violet takes science out into the real world.'], ['🌍', 'A whole science world', 'Games, a potion lab, a story to explore and experiments to try at home, all on this site.']].map(([e, t, d]) => (
        <div key={t} className="card p-6"><span className="text-5xl">{e}</span><h2 className="font-display text-xl mt-3">{t}</h2><p className="text-white/70 mt-2">{d}</p></div>
      ))}
    </div>
    <div className="mt-12 card p-8 text-center">
      <p className="text-xl text-white/85 leading-relaxed">Science with Violet is produced in Los Angeles by <a href="https://intrepidmediagiant.com" target="_blank" rel="noopener" className="underline font-semibold">Intrepid Media Giant</a>, a production company that builds shows from the ground up.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer" className="btn" style={{ ['--c' as any]: '#ff3b3b', ['--e' as any]: '#a90f0f' }}><Play className="w-4 h-4 fill-current" /> Watch on YouTube</a>
        <a href="mailto:info@intrepidmediagiant.com?subject=Hi%20Violet!" className="btn btn-white"><Mail className="w-4 h-4" /> Write to the lab</a>
      </div>
    </div>
  </div>
);

export const NotFound: React.FC = () => (
  <div className="min-h-[70vh] grid place-items-center text-center px-4 pt-24">
    <div>
      <div className="text-8xl floaty">🛸</div>
      <h1 className="h-pop text-5xl mt-6">Lost in space!</h1>
      <p className="mt-4 text-white/75 text-lg">This page floated away into a black hole.</p>
      <Link to="/" className="btn btn-sun btn-lg mt-8">🪐 Back to Planet Violet</Link>
      <div className="mt-6"><Sticker color="#c9b3ff">Fun fact: black holes don&apos;t suck things in. Things fall in, like falling down a very deep hill!</Sticker></div>
    </div>
  </div>
);
