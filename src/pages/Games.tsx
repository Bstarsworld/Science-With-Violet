import React, { useEffect, useState } from 'react';
import { Link } from '../router';
import { SectionHead, Tilt, toast } from '../ui';
import { soundFx } from '../utils/audio';
import { addOnce, addStars } from '../store/progress';
import { SpaceGravityGame } from '../components/games/SpaceGravityGame';
import { DinoDigGame } from '../components/games/DinoDigGame';
import { AnimalHabitatGame } from '../components/games/AnimalHabitatGame';
import { HumanBodyGame } from '../components/games/HumanBodyGame';
import { DensitySinkFloatGame } from '../components/games/DensitySinkFloatGame';
import { PotionLabGame } from '../components/games/PotionLabGame';

export const GAMES = [
  { id: 'density', title: 'Sink or Float?', sub: 'Physics · Density', emoji: '🛟', color: '#14b8a6', C: DensitySinkFloatGame, text: 'Guess which everyday objects float, then crack Archimedes’ mystery.' },
  { id: 'dino', title: 'Fossil Excavator', sub: 'Paleontology', emoji: '🦖', color: '#f59e0b', C: DinoDigGame, text: 'Brush away rock layers, dig up bones and build a dinosaur skeleton.' },
  { id: 'space', title: 'Gravity Hopper', sub: 'Space · Gravity', emoji: '🚀', color: '#9333ea', C: SpaceGravityGame, text: 'Jump on the Moon, Mars and Jupiter and put the planets in order.' },
  { id: 'body', title: 'Heart & Organs', sub: 'Human body', emoji: '❤️', color: '#0ea5e9', C: HumanBodyGame, text: 'Pump the heart, test your sprint speed and solve the organ puzzle.' },
  { id: 'animal', title: 'Animal Safari', sub: 'Life science', emoji: '🦒', color: '#22c55e', C: AnimalHabitatGame, text: 'Spot camouflaged animals and build healthy food chains.' },
  { id: 'mini-potions', title: 'Quick Potions', sub: 'Chemistry', emoji: '🧴', color: '#ff4b8b', C: PotionLabGame, text: 'A quick 2D potion mixer. For the full 3D lab, visit the Potion Lab!' },
];

export const GamesPage: React.FC = () => {
  const [sel, setSel] = useState('density');
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (GAMES.some((g) => g.id === h)) { setSel(h); setTimeout(() => document.getElementById('arcade')?.scrollIntoView({ behavior: 'smooth' }), 300); }
  }, []);
  const pick = (id: string) => {
    setSel(id); soundFx.playPop(1.15);
    window.history.replaceState(null, '', `#${id}`);
    if (addOnce('badges', `game-${id}`)) { addStars(2); toast('+2 Science Coins for trying a new game!'); }
  };
  const g = GAMES.find((x) => x.id === sel)!;
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32">
      <SectionHead as="h1" kicker="Violet's Arcade" title={<>Science <span className="h-pop-sun h-pop">games</span> for kids</>} text="Free science games for curious kids, from sinking and floating to dinosaur digs. Every game teaches real science." />

      <div className="mt-12 grid md:grid-cols-2 gap-6">
        <BigGame to="/galaxy/" emoji="🚀" kicker="3D space adventure" title="Space Explorers" text="Fly your rocket to real planets, take missions from Mission Control, find constellations and rank up to Space Legend!" grad="from-[#7c4dff] to-[#1f5fd6]" edge="#2a1770" />
        <BigGame to="/my-lab/" emoji="🏡" kicker="Build anything" title="Build Your Own Lab" text="Buy land on a planet with Science Coins, then build your lab with science gear, furniture and free blocks." grad="from-[#3ee0b5] to-[#7c4dff]" edge="#3a1f86" />
        <BigGame to="/coloring/" emoji="🎨" kicker="Coloring book" title="Science Coloring Pages" text="Color a rocket, a volcano, a dinosaur and more, then save your picture to print." grad="from-[#ffb23f] to-[#ff5fa2]" edge="#a3335f" />
        <BigGame to="/play/" emoji="🏝️" kicker="3D story mode" title="Space Explorers Story" text="Create your scientist, explore Violet's Island, collect treasures and restore Violet's lab." grad="from-[#1fb88e] to-[#2b4fd6]" edge="#0d4f7a" />
        <BigGame to="/lab/" emoji="⚗️" kicker="3D chemistry" title="The Potion Lab" text="Mix chemicals to discover 12 reactions. The wrong mix goes KABOOM!" grad="from-[#ff5fa2] to-[#6b2bd9]" edge="#4a1a8a" />
      </div>

      <div id="arcade" className="mt-20 scroll-mt-24">
        <h2 className="h-pop text-4xl sm:text-5xl">The Arcade</h2>
        <div className="mt-6 flex gap-3 overflow-x-auto no-scrollbar pb-3 -mx-4 px-4">
          {GAMES.map((x) => (
            <button key={x.id} onClick={() => pick(x.id)}
              className={`shrink-0 flex items-center gap-3 rounded-2xl pl-2 pr-4 py-2 transition-all ${sel === x.id ? 'bg-white text-grape scale-105 shadow-[0_5px_0_#c9b3ff]' : 'bg-white/10 text-white hover:bg-white/20'}`}>
              <span className="w-11 h-11 rounded-xl grid place-items-center text-2xl" style={{ background: x.color }}>{x.emoji}</span>
              <span className="text-left"><span className="block font-display text-sm">{x.title}</span><span className="block text-[11px] opacity-70 font-semibold">{x.sub}</span></span>
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-[34px] p-3 sm:p-4" style={{ background: `linear-gradient(160deg, ${g.color}, #3b1a8a)`, boxShadow: '0 12px 0 #2a1166, 0 40px 80px -30px rgba(0,0,0,.9)' }}>
          <div className="flex items-center gap-3 px-3 pt-2 pb-4">
            <span className="text-4xl">{g.emoji}</span>
            <div><h3 className="font-display text-2xl text-white">{g.title}</h3><p className="text-white/80 text-sm">{g.text}</p></div>
          </div>
          <div className="rounded-[26px] bg-white/95 text-purple-950 p-4 sm:p-6 min-h-[420px]">
            <g.C key={g.id} />
          </div>
        </div>
      </div>
    </div>
  );
};

const BigGame: React.FC<{ to: string; emoji: string; kicker: string; title: string; text: string; grad: string; edge: string }> = ({ to, emoji, kicker, title, text, grad, edge }) => (
  <Tilt>
    <Link to={to} className={`group block rounded-[32px] p-8 h-full bg-gradient-to-br ${grad} relative overflow-hidden`} style={{ boxShadow: `0 10px 0 ${edge}, 0 30px 60px -25px rgba(0,0,0,.8)` }}>
      <div className="absolute right-4 top-4 text-[100px] leading-none group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500">{emoji}</div>
      <div className="kicker !text-white/80">{kicker}</div>
      <h3 className="h-pop text-4xl mt-2 max-w-[60%]">{title}</h3>
      <p className="mt-3 text-white/90 text-lg max-w-[70%]">{text}</p>
      <span className="btn btn-white mt-6">Play now →</span>
    </Link>
  </Tilt>
);
