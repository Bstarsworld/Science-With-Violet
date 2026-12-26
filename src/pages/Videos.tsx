import React, { useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Link } from '../router';
import { SectionHead, VideoCard, VideoPlayer, Tilt, Sticker, toast } from '../ui';
import { ReadButton } from '../components/ReadAloud';
import { EXPERIMENTS, EPISODES, CATEGORY_LABEL, type Category, type Experiment, bySlug, thumb, embed, watchUrl, PLAYLIST_URL, hasSteps } from '../data/videos';
import { soundFx, bgMusic } from '../utils/audio';
import { addOnce, addStars } from '../store/progress';
import { Check, ExternalLink, Play } from 'lucide-react';

export const VideosPage: React.FC = () => {
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [video, setVideo] = useState<Experiment | null>(null);
  const list = useMemo(() => EXPERIMENTS.filter((e) => cat === 'all' || e.category === cat), [cat]);
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHead as="h1" kicker="Violet TV" title={<>Science <span className="h-pop-pink h-pop">videos</span> for kids</>} text="Every episode of Science with Violet: big reactions, home experiments and science field trips." />
        <a href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer" className="btn" style={{ ['--c' as any]: '#ff3b3b', ['--e' as any]: '#a90f0f' }}><Play className="w-4 h-4 fill-current" /> Subscribe on YouTube</a>
      </div>
      <div className="mt-10 flex gap-2 flex-wrap">
        {(['all', ...Object.keys(CATEGORY_LABEL)] as (Category | 'all')[]).map((c) => {
          const l = c === 'all' ? { label: 'Everything', emoji: '✨', color: '#ffffff' } : CATEGORY_LABEL[c];
          const on = cat === c;
          return (
            <button key={c} onClick={() => { setCat(c); soundFx.playPop(1.1); }} className={`px-4 py-2 rounded-full font-display text-sm transition-all ${on ? 'scale-105 text-grape' : 'bg-white/10 text-white hover:bg-white/20'}`} style={on ? { background: l.color, boxShadow: '0 4px 0 rgba(0,0,0,.25)' } : undefined}>
              {l.emoji} {l.label}
            </button>
          );
        })}
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((e) => <VideoCard key={e.id} e={e} onPlay={setVideo} />)}
      </div>
      <VideoPlayer e={video} onClose={() => setVideo(null)} />
    </div>
  );
};

export const ExperimentsPage: React.FC = () => {
  const withSteps = EXPERIMENTS.filter(hasSteps);
  const others = EPISODES.filter((e) => !hasSteps(e));
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32">
      <SectionHead as="h1" kicker="Try it at home" title={<>Easy science <span className="h-pop-mint h-pop">experiments</span> for kids</>} text="Pick an experiment, gather your materials, and follow Violet step by step. Always ask a grown-up first!" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {withSteps.map((e, i) => (
          <Tilt key={e.slug}>
            <Link to={`/experiments/${e.slug}/`} className="card-solid block rounded-[28px] overflow-hidden group h-full" style={{ transform: `rotate(${(i % 3 - 1) * 0.5}deg)` }}>
              <div className="aspect-video overflow-hidden relative">
                <img src={thumb(e)} alt={`${e.title} experiment`} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <span className="absolute top-3 right-3"><Sticker color={e.level === 'With a grown-up' ? '#ff9a6b' : '#3ee0b5'} rotate={4}>{e.level}</Sticker></span>
              </div>
              <div className="p-5">
                <h2 className="font-display text-2xl">{e.emoji} {e.title}</h2>
                <p className="mt-2 text-grape/75 font-medium">{e.blurb}</p>
                <div className="mt-4 flex gap-2 text-xs font-bold"><span className="px-2.5 py-1 rounded-full bg-lilac/40">⏱ {e.time}</span><span className="px-2.5 py-1 rounded-full bg-sun/50">Ages {e.ages}</span><span className="px-2.5 py-1 rounded-full bg-sky/30">{e.materials!.length} materials</span></div>
              </div>
            </Link>
          </Tilt>
        ))}
      </div>
      <h2 className="h-pop text-4xl mt-24">More episodes</h2>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {others.map((e) => (
          <Link key={e.slug} to={`/experiments/${e.slug}/`} className="card block overflow-hidden group">
            <div className="aspect-video overflow-hidden"><img src={thumb(e)} alt={e.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" /></div>
            <div className="p-4 font-display text-white">{e.emoji} {e.title}</div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export const ExperimentPage: React.FC<{ slug: string }> = ({ slug }) => {
  const e = bySlug(slug);
  const [playing, setPlaying] = useState(false);
  const [have, setHave] = useState<number[]>([]);
  const [done, setDone] = useState<number[]>([]);
  const needBox = useRef<HTMLElement>(null), stepBox = useRef<HTMLOListElement>(null);
  if (!e) return <div className="pt-40 text-center font-display text-3xl">Experiment not found. <Link className="underline" to="/experiments/">See all experiments</Link></div>;
  const cat = CATEGORY_LABEL[e.category];
  const toggle = (arr: number[], set: (a: number[]) => void, i: number, total: number, isSteps: boolean) => {
    const next = arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i];
    set(next); soundFx.playPop(next.length > arr.length ? 1.3 : 0.9);
    if (isSteps && next.length === total) {
      confetti({ particleCount: 140, spread: 100, origin: { y: 0.7 }, colors: ['#ff5fa2', '#ffd23f', '#3ee0b5', '#46c2ff', '#b07cff'] });
      soundFx.playFanfare?.();
      if (addOnce('badges', `exp-${e.slug}`)) { addStars(10); toast(`+10 Science Coins! You did the ${e.title}!`, '🏅'); }
    }
  };
  const related = EXPERIMENTS.filter((x) => x.slug !== e.slug && hasSteps(x) && (x.category === e.category)).slice(0, 3);
  const fill = related.length < 3 ? EXPERIMENTS.filter((x) => x.slug !== e.slug && hasSteps(x) && !related.includes(x)).slice(0, 3 - related.length) : [];
  return (
    <article className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32">
      <nav className="text-sm text-white/60 font-semibold"><Link to="/experiments/" className="hover:text-white">Experiments</Link> <span className="mx-1">›</span> <span className="text-white/90">{e.title}</span></nav>
      <div className="mt-4 flex flex-wrap gap-2">
        <Sticker color={cat.color} rotate={-3}><span className="text-white">{cat.emoji} {cat.label}</span></Sticker>
        {e.level && <Sticker color="#ffd23f" rotate={2}>{e.level}</Sticker>}
        {e.time && <Sticker color="#c9b3ff" rotate={-2}>⏱ {e.time}</Sticker>}
        {e.ages && <Sticker color="#3ee0b5" rotate={3}>Ages {e.ages}</Sticker>}
      </div>
      <h1 className="h-pop text-5xl sm:text-6xl md:text-7xl mt-6">{e.emoji} {e.title}{hasSteps(e) && <span className="block text-3xl sm:text-4xl mt-3 h-pop-sun h-pop">Experiment for kids</span>}</h1>
      <p className="mt-5 text-xl text-white/80 max-w-3xl">{e.blurb}</p>

      <div className={`mt-10 ${e.short ? 'max-w-sm mx-auto aspect-[9/16]' : 'aspect-video'} rounded-[32px] overflow-hidden ring-4 ring-white/20 shadow-[0_12px_0_#4b22b3,0_40px_80px_-30px_rgba(0,0,0,.9)] bg-black relative`}>
        {playing ? (
          <iframe className="w-full h-full" src={embed(e.id)} title={`${e.title} with Violet`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <button onClick={() => { setPlaying(true); bgMusic.pause(); soundFx.playPop(1.1); }} className="group absolute inset-0 w-full h-full" aria-label={`Play the ${e.title} video`}>
            <img src={thumb(e)} alt={`Violet doing the ${e.title} experiment`} className="w-full h-full object-cover" />
            <span className="absolute inset-0 grid place-items-center bg-night/20 group-hover:bg-night/0 transition-colors">
              <span className="w-24 h-24 rounded-full bg-white grid place-items-center shadow-[0_8px_0_rgba(0,0,0,.3)] group-hover:scale-110 transition-transform"><Play className="w-10 h-10 text-candy fill-current translate-x-1" /></span>
            </span>
          </button>
        )}
      </div>
      <div className="mt-3 text-center"><a href={watchUrl(e.id)} target="_blank" rel="noopener noreferrer" className="text-sm text-white/60 hover:text-white inline-flex items-center gap-1">Watch on YouTube <ExternalLink className="w-3.5 h-3.5" /></a></div>

      {hasSteps(e) && (
        <>
          <div className="mt-16 grid lg:grid-cols-[1fr_1.4fr] gap-8 items-start">
            <section ref={needBox} className="card-solid rounded-[30px] p-6 sm:p-8 lg:sticky lg:top-24">
              <div className="flex items-start justify-between gap-3"><h2 className="font-display text-3xl">🧺 What you need</h2><ReadButton box={needBox} /></div>
              <p className="text-grape/60 font-semibold text-sm mt-1">Tap each one when you have it!</p>
              <ul className="mt-5 space-y-2.5">
                {e.materials!.map((m, i) => (
                  <li key={i}>
                    <button onClick={() => toggle(have, setHave, i, e.materials!.length, false)} className={`w-full text-left flex items-start gap-3 rounded-2xl px-3 py-2.5 transition-all ${have.includes(i) ? 'bg-mint/30' : 'bg-lilac/20 hover:bg-lilac/35'}`}>
                      <span className={`mt-0.5 w-6 h-6 shrink-0 rounded-lg grid place-items-center border-2 ${have.includes(i) ? 'bg-mint border-mint text-white' : 'border-grape/30'}`}>{have.includes(i) && <Check className="w-4 h-4" strokeWidth={3} />}</span>
                      <span className={`font-semibold ${have.includes(i) ? 'line-through opacity-60' : ''}`}>{m}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {e.safety && <div className="mt-6 rounded-2xl bg-peach/25 p-4 text-sm font-semibold"><span className="font-display">⚠️ Safety first: </span><span data-read>{e.safety}</span></div>}
            </section>
            <section>
              <div className="flex items-center gap-4"><h2 className="h-pop text-4xl">Let&apos;s do it!</h2><ReadButton box={stepBox} /></div>
              <ol ref={stepBox} className="mt-6 space-y-4">
                {e.steps!.map((s, i) => {
                  const on = done.includes(i);
                  return (
                    <li key={i}>
                      <button onClick={() => toggle(done, setDone, i, e.steps!.length, true)} className={`w-full text-left flex gap-4 items-center rounded-[24px] p-4 sm:p-5 transition-all ${on ? 'bg-mint/25 ring-2 ring-mint' : 'card hover:scale-[1.01]'}`}>
                        <span className={`w-14 h-14 shrink-0 rounded-2xl grid place-items-center font-display text-2xl ${on ? 'bg-mint text-white' : 'bg-white text-grape'}`} style={{ boxShadow: '0 4px 0 rgba(0,0,0,.2)' }}>{on ? '✓' : i + 1}</span>
                        <span className="text-lg font-semibold text-white">{s}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="mt-4 text-white/60 text-sm font-semibold">Tap each step when you finish it. Finish them all to earn 10 Science Coins!</p>
              <div className="mt-10 rounded-[30px] p-6 sm:p-8 bg-gradient-to-br from-violet to-grape shadow-[0_10px_0_#2a1166]">
                <h2 className="font-display text-3xl text-sun">🧠 The science behind it</h2>
                <p className="mt-4 text-lg leading-relaxed text-white/95">{e.why}</p>
              </div>
            </section>
          </div>
        </>
      )}

      {[...related, ...fill].length > 0 && (
        <section className="mt-24">
          <h2 className="h-pop text-4xl">Try another one</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {[...related, ...fill].map((x) => (
              <Link key={x.slug} to={`/experiments/${x.slug}/`} className="card block overflow-hidden group">
                <div className="aspect-video overflow-hidden"><img src={thumb(x)} alt={x.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" /></div>
                <div className="p-4 font-display text-lg text-white">{x.emoji} {x.title}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
};
