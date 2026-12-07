import React, { useState } from 'react';
import { Link } from '../router';
import { SectionHead, Tilt, VideoCard, VideoPlayer, Sticker } from '../ui';
import { SCIENCE_NODES } from '../data/scienceData';
import { bySlug, type Experiment } from '../data/videos';
import { soundFx } from '../utils/audio';

const LINKS: Record<string, { game: { to: string; label: string }; videos: string[] }> = {
  'fun-experiments': { game: { to: '/lab/', label: 'Play the Potion Lab' }, videos: ['elephant-toothpaste', 'how-to-make-slime', 'lava-lamp', 'bouncing-bubbles'] },
  'space-explorer': { game: { to: '/games/#space', label: 'Play Gravity Hopper' }, videos: ['diy-bottle-rocket', 'balloon-race', 'golden-meteor-shower'] },
  'dino-digs': { game: { to: '/games/#dino', label: 'Play Fossil Excavator' }, videos: [] },
  'animal-world': { game: { to: '/games/#animal', label: 'Play Animal Safari' }, videos: [] },
  'human-body': { game: { to: '/games/#body', label: 'Play Heart & Organs' }, videos: [] },
  'mystery-quests': { game: { to: '/games/#density', label: 'Play Sink or Float?' }, videos: ['floating-egg', 'candle-under-water', 'cloud-in-a-bottle', 'magic-sand'] },
};
const nice = (t: string) => t.charAt(0) + t.slice(1).toLowerCase();

export const WorldsPage: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32">
    <SectionHead as="h1" kicker="Explore" title={<>Science <span className="h-pop-sky h-pop">worlds</span></>} text="Six worlds to explore, each with big questions, amazing facts, an experiment to try at home and a game to play." />
    <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {SCIENCE_NODES.map((n) => (
        <Tilt key={n.id}>
          <Link to={`/worlds/${n.id}/`} onClick={() => soundFx.playWhoosh?.()} className="group block rounded-[32px] p-7 h-full relative overflow-hidden" style={{ background: `linear-gradient(160deg, ${n.color}, ${n.accentColor} 60%, #2a1166)`, boxShadow: `0 10px 0 rgba(0,0,0,.3), 0 30px 60px -25px ${n.color}` }}>
            <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/15 group-hover:scale-125 transition-transform duration-700" />
            <div className="text-7xl group-hover:scale-125 group-hover:-rotate-12 transition-transform duration-500 origin-bottom-left">{n.emoji}</div>
            <h2 className="font-display text-3xl text-white mt-5">{nice(n.title)}</h2>
            <p className="text-white/90 font-semibold mt-1">{n.subtitle}</p>
            <p className="text-white/80 mt-4 leading-relaxed">{n.bigQuestion}</p>
            <span className="btn btn-white btn-sm mt-6">Explore →</span>
          </Link>
        </Tilt>
      ))}
    </div>
  </div>
);

export const WorldPage: React.FC<{ id: string }> = ({ id }) => {
  const n = SCIENCE_NODES.find((x) => x.id === id);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [video, setVideo] = useState<Experiment | null>(null);
  if (!n) return <div className="pt-40 text-center font-display text-3xl">World not found. <Link to="/worlds/" className="underline">See all worlds</Link></div>;
  const l = LINKS[n.id];
  const vids = l.videos.map((s) => bySlug(s)!).filter(Boolean);
  const ex = n.homeExperiment;
  return (
    <div className="pt-24">
      <section className="relative overflow-hidden" style={{ background: `radial-gradient(80% 90% at 70% 0%, ${n.color}aa, transparent 70%)` }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 grid md:grid-cols-[1.4fr_1fr] gap-10 items-center">
          <div>
            <nav className="text-sm text-white/60 font-semibold"><Link to="/worlds/" className="hover:text-white">Worlds</Link> <span className="mx-1">›</span> <span className="text-white/90">{nice(n.title)}</span></nav>
            <h1 className="h-pop text-5xl sm:text-7xl mt-4">{nice(n.title)}</h1>
            <p className="font-display text-2xl text-sun mt-3">{n.subtitle}</p>
            <p className="mt-5 text-xl text-white/85 leading-relaxed">{n.description}</p>
            <div className="mt-6"><Sticker color="#ffffff" rotate={-2}>{n.gradeTarget}</Sticker></div>
          </div>
          <div className="text-[180px] sm:text-[220px] leading-none text-center floaty select-none" onClick={() => soundFx.playBubble?.()}>{n.emoji}</div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="card p-6 sm:p-8 text-center">
          <div className="kicker">The big question</div>
          <p className="font-display text-2xl sm:text-3xl mt-3 text-white">{n.bigQuestion}</p>
        </div>

        <h2 className="h-pop text-4xl mt-20">Amazing facts</h2>
        <p className="text-white/70 mt-2 font-semibold">Tap a card to flip it!</p>
        <div className="mt-8 grid sm:grid-cols-2 gap-5">
          {n.awesomeFacts.map((f, i) => {
            const on = flipped.includes(i);
            return (
              <button key={i} onClick={() => { setFlipped(on ? flipped.filter((x) => x !== i) : [...flipped, i]); soundFx.playPop(on ? 0.9 : 1.3); }} className="text-left [perspective:1000px] min-h-[190px]">
                <div className="relative w-full h-full min-h-[190px] transition-transform duration-500 [transform-style:preserve-3d]" style={{ transform: on ? 'rotateY(180deg)' : 'none' }}>
                  <div className="absolute inset-0 card-solid rounded-[26px] p-6 flex items-center gap-4 [backface-visibility:hidden]">
                    <span className="text-6xl">{f.emoji}</span>
                    <span><span className="font-display text-xl block">{f.headline}</span>{f.gradeBadge && <span className="text-xs font-bold text-grape/60">{f.gradeBadge}</span>}</span>
                  </div>
                  <div className="absolute inset-0 rounded-[26px] p-6 grid place-items-center [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ background: n.color }}>
                    <p className="text-white font-semibold text-[17px] leading-relaxed">{f.detail}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <h2 className="h-pop text-4xl mt-20">Words scientists use</h2>
        <div className="mt-6 flex flex-wrap gap-3">{n.coreConcepts.map((c, i) => <Sticker key={c} color={['#ffd23f', '#3ee0b5', '#46c2ff', '#ff9a6b', '#c9b3ff'][i % 5]} rotate={(i % 2 ? 2 : -2)}>{c}</Sticker>)}</div>

        <section className="mt-20 rounded-[34px] p-6 sm:p-10 bg-cream text-grape shadow-[0_12px_0_#d9c9ff]">
          <div className="kicker !text-candy">Try it at home</div>
          <h2 className="font-display text-4xl mt-2">{ex.title}</h2>
          <p className="mt-2 text-lg font-semibold text-grape/70">{ex.subtitle}</p>
          <div className="mt-4 flex gap-2 flex-wrap"><Sticker color="#c9b3ff">⏱ {ex.timeEstimate}</Sticker><Sticker color="#3ee0b5" rotate={3}>{ex.difficulty}</Sticker></div>
          <div className="mt-8 grid md:grid-cols-[1fr_1.4fr] gap-8">
            <div><h3 className="font-display text-2xl">🧺 Materials</h3><ul className="mt-3 space-y-2 font-semibold list-disc pl-5">{ex.materials.map((m) => <li key={m}>{m}</li>)}</ul></div>
            <div><h3 className="font-display text-2xl">🧪 Steps</h3><ol className="mt-3 space-y-3">{ex.steps.map((s, i) => <li key={i} className="flex gap-3"><span className="w-8 h-8 shrink-0 rounded-xl bg-violet text-white grid place-items-center font-display">{i + 1}</span><span className="font-semibold pt-1">{s}</span></li>)}</ol></div>
          </div>
          <div className="mt-8 rounded-2xl bg-lilac/30 p-5"><span className="font-display">🧠 Why it works: </span><span className="font-semibold">{ex.scienceWhy}</span></div>
        </section>

        <div className="mt-16 flex flex-wrap gap-4 justify-center">
          <Link to={l.game.to} className="btn btn-sun btn-lg">🎮 {l.game.label}</Link>
          <Link to="/play/" className="btn btn-mint btn-lg">🏝️ Explore Science Island</Link>
        </div>

        {vids.length > 0 && (
          <section className="mt-20">
            <h2 className="h-pop text-4xl">Watch Violet</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{vids.map((e) => <VideoCard key={e.id} e={e} onPlay={setVideo} />)}</div>
          </section>
        )}
      </div>
      <VideoPlayer e={video} onClose={() => setVideo(null)} />
    </div>
  );
};
