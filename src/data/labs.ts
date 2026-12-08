import type { LabState } from '../store/labs';

// Science Real Estate: lots for sale on each planet, and everything you can put in your own lab.
// Kids spend Science Stars they earned in the games. Spending never lowers their rank.

export type Plot = {
  id: string; planet: string; name: string; emoji: string; price: number; size: number;
  blurb: string; bonus: number; // extra Science Stars the lab makes each day
  sky: [string, string]; ground: string; needs?: number; // stars earned before this planet opens
};

export const PLOTS: Plot[] = [
  { id: 'island-beach', planet: 'island', name: 'Beach Shack Lot', emoji: '🏖️', price: 20, size: 8, bonus: 0, sky: ['#7fd6ff', '#ffe2a8'], ground: '#ffe08a', blurb: 'A cozy starter lot by the sea on Science Island.' },
  { id: 'island-crystal', planet: 'island', name: 'Crystal Cave Lot', emoji: '💎', price: 60, size: 10, bonus: 1, sky: ['#5b2bd0', '#ff9ad0'], ground: '#b07cff', blurb: 'Glittering crystals next door. A bigger lab with room to grow.' },
  { id: 'potion-crater', planet: 'potion', name: 'Moon Crater Lot', emoji: '🌙', price: 90, size: 10, bonus: 2, sky: ['#120634', '#3a1890'], ground: '#c9c4d9', blurb: 'A lab inside a moon crater, right beside the Potion Lab.' },
  { id: 'crayon-rainbow', planet: 'crayon', name: 'Rainbow Ridge Lot', emoji: '🌈', price: 120, size: 11, bonus: 2, sky: ['#46c2ff', '#ff9ad0'], ground: '#7bdc5a', blurb: 'Rainbows every afternoon. The most colorful lot in the galaxy.' },
  { id: 'comet-ice', planet: 'comet', name: 'Ice Comet Lot', emoji: '☄️', price: 180, size: 12, bonus: 3, sky: ['#0b1d4d', '#46c2ff'], ground: '#dff4ff', needs: 15, blurb: 'Ride a comet through space. Huge lab, amazing views.' },
  { id: 'cloud-castle', planet: 'cloud', name: 'Sky Castle Lot', emoji: '🏰', price: 300, size: 14, bonus: 5, sky: ['#ffb8e0', '#fff4c2'], ground: '#ffffff', needs: 35, blurb: 'The biggest lab of all, floating on the clouds.' },
];
export const plotById = (id: string) => PLOTS.find((p) => p.id === id);

export type ItemCat = 'science' | 'furniture' | 'fun' | 'decor' | 'blocks';
export type LabItem = {
  id: string; name: string; emoji: string; cat: ItemCat; price: number;
  w: number; d: number; // footprint in floor squares
  research?: number; // Science Stars this makes each day
  wall?: boolean; // hangs on a wall
  flat?: boolean; // a rug: other things can sit on it
  stack?: boolean; // a block: you can build on top of it
  fact?: string; // what Violet says when you tap it
  reward?: string; // only given by a mission, never sold
  surface?: number; // a table: small things can sit on top at this height
};

export const ITEMS: LabItem[] = [
  // science gear makes discoveries (Science Stars) every day
  { id: 'microscope', name: 'Microscope', emoji: '🔬', cat: 'science', price: 8, w: 1, d: 1, research: 1, fact: 'A microscope can make tiny things look 1,000 times bigger!' },
  { id: 'beakers', name: 'Bubbling Bench', emoji: '⚗️', cat: 'science', price: 12, w: 2, d: 1, research: 1, fact: 'Bubbles in a reaction are a gas being made. Fizz means science is happening!' },
  { id: 'volcano', name: 'Volcano Model', emoji: '🌋', cat: 'science', price: 10, w: 1, d: 1, research: 1, fact: 'Baking soda and vinegar make carbon dioxide gas. That is what makes the lava foam up!' },
  { id: 'telescope', name: 'Telescope', emoji: '🔭', cat: 'science', price: 15, w: 1, d: 1, research: 2, fact: 'Telescopes collect light so we can see planets and stars that are super far away.' },
  { id: 'computer', name: 'Science Computer', emoji: '💻', cat: 'science', price: 14, w: 2, d: 1, research: 1, fact: 'Scientists use computers to test ideas millions of times faster than by hand.' },
  { id: 'dna', name: 'DNA Model', emoji: '🧬', cat: 'science', price: 18, w: 1, d: 1, research: 2, fact: 'DNA is the instruction book inside every living thing. It is shaped like a twisty ladder!' },
  { id: 'geode', name: 'Glowing Geode', emoji: '💎', cat: 'science', price: 12, w: 1, d: 1, research: 1, fact: 'Geodes look like plain rocks outside, but they are hollow and full of crystals inside.' },
  { id: 'slime', name: 'Slime Vat', emoji: '🟢', cat: 'science', price: 14, w: 1, d: 1, research: 1, fact: 'Slime is a polymer: long chains of molecules tangled up like spaghetti.' },
  { id: 'tesla', name: 'Tesla Coil', emoji: '⚡', cat: 'science', price: 25, w: 1, d: 1, research: 2, fact: 'A Tesla coil makes electricity jump through the air as bright sparks!' },
  { id: 'robot', name: 'Robot Helper', emoji: '🤖', cat: 'science', price: 30, w: 1, d: 1, research: 3, fact: 'Robots follow instructions called code. You can learn to write code too!' },
  { id: 'rocketmodel', name: 'Rocket on a Pad', emoji: '🚀', cat: 'science', price: 20, w: 1, d: 1, research: 2, fact: 'Rockets push gas down really hard, and the gas pushes the rocket up!' },
  { id: 'globe', name: 'Spinning Globe', emoji: '🌍', cat: 'science', price: 6, w: 1, d: 1, research: 1, fact: 'About 71% of Earth is covered in water.' },
  { id: 'fishtank', name: 'Fish Tank', emoji: '🐠', cat: 'science', price: 16, w: 2, d: 1, research: 1, fact: 'Fish breathe with gills that pull oxygen out of the water.' },
  { id: 'plant', name: 'Lab Plant', emoji: '🪴', cat: 'science', price: 5, w: 1, d: 1, research: 1, fact: 'Plants make their own food from sunlight, water and air. That is called photosynthesis.' },
  // furniture
  { id: 'table', name: 'Lab Table', emoji: '🔲', cat: 'furniture', price: 3, w: 1, d: 1, surface: 0.78 },
  { id: 'desk', name: 'Desk', emoji: '🪑', cat: 'furniture', price: 6, w: 2, d: 1, surface: 0.78 },
  { id: 'stool', name: 'Lab Stool', emoji: '🪑', cat: 'furniture', price: 2, w: 1, d: 1 },
  { id: 'bookshelf', name: 'Bookshelf', emoji: '📚', cat: 'furniture', price: 8, w: 2, d: 1, fact: 'Every scientist reads a lot. Books are how we share what we find out!' },
  { id: 'couch', name: 'Comfy Couch', emoji: '🛋️', cat: 'furniture', price: 9, w: 2, d: 1 },
  { id: 'beanbag', name: 'Beanbag', emoji: '🫘', cat: 'furniture', price: 4, w: 1, d: 1 },
  { id: 'rug', name: 'Round Rug', emoji: '⭕', cat: 'furniture', price: 3, w: 2, d: 2, flat: true },
  { id: 'lamp', name: 'Floor Lamp', emoji: '💡', cat: 'furniture', price: 3, w: 1, d: 1 },
  { id: 'nappod', name: 'Nap Pod', emoji: '🛏️', cat: 'furniture', price: 10, w: 2, d: 1, fact: 'Sleep helps your brain save what you learned today!' },
  { id: 'tree', name: 'Potted Tree', emoji: '🌳', cat: 'furniture', price: 4, w: 1, d: 1 },
  // fun
  { id: 'trampoline', name: 'Trampoline', emoji: '🤸', cat: 'fun', price: 12, w: 2, d: 2, fact: 'Boing! A trampoline stores your energy in its springs and gives it right back.' },
  { id: 'arcade', name: 'Arcade Game', emoji: '🕹️', cat: 'fun', price: 20, w: 1, d: 1 },
  { id: 'lavalamp', name: 'Lava Lamp', emoji: '🫧', cat: 'fun', price: 4, w: 1, d: 1, fact: 'Warm wax gets lighter and floats up, cools down, then sinks again. Round and round!' },
  { id: 'discoball', name: 'Disco Ball', emoji: '🪩', cat: 'fun', price: 15, w: 1, d: 1, fact: 'Lots of tiny mirrors bounce light all over the room.' },
  { id: 'ballpit', name: 'Ball Pit', emoji: '🔴', cat: 'fun', price: 14, w: 2, d: 2 },
  // decor (walls)
  { id: 'chalkboard', name: 'Chalkboard', emoji: '📝', cat: 'decor', price: 6, w: 2, d: 1, wall: true },
  { id: 'poster-planets', name: 'Planets Poster', emoji: '🪐', cat: 'decor', price: 3, w: 1, d: 1, wall: true, fact: 'There are 8 planets in our solar system.' },
  { id: 'poster-violet', name: 'Violet Poster', emoji: '💜', cat: 'decor', price: 3, w: 1, d: 1, wall: true },
  { id: 'window', name: 'Window', emoji: '🪟', cat: 'decor', price: 5, w: 1, d: 1, wall: true },
  { id: 'neon', name: 'Neon LAB Sign', emoji: '✨', cat: 'decor', price: 8, w: 2, d: 1, wall: true },
  { id: 'trophies', name: 'Trophy Shelf', emoji: '🏆', cat: 'decor', price: 10, w: 2, d: 1, wall: true },
  // mission rewards (can't be bought)
  { id: 'golden-microscope', name: 'Golden Microscope', emoji: '🏅', cat: 'science', price: 0, w: 1, d: 1, research: 3, reward: 'Dr. Quark', fact: 'Only the best lab scientists get one of these!' },
  { id: 'meteorite', name: 'Real Meteorite', emoji: '☄️', cat: 'science', price: 0, w: 1, d: 1, research: 3, reward: 'Captain Nova', fact: 'Meteorites are space rocks that made it all the way to the ground.' },
  { id: 'butterfly-dome', name: 'Butterfly Dome', emoji: '🦋', cat: 'science', price: 0, w: 1, d: 1, research: 3, reward: 'Ranger Mia', fact: 'Butterflies taste with their feet!' },
  // Rocket Race trophies (win a cup for the first time)
  { id: 'trophy-rookie', name: 'Rookie Cup Trophy', emoji: '🥉', cat: 'fun', price: 0, w: 1, d: 1, reward: 'Rocket Race', fact: 'You won the Rookie Cup in the Rocket Race!' },
  { id: 'trophy-star', name: 'Star Cup Trophy', emoji: '🥈', cat: 'fun', price: 0, w: 1, d: 1, reward: 'Rocket Race', fact: 'You won the Star Cup. Only fast rockets can do that!' },
  { id: 'trophy-galaxy', name: 'Grand Prix Trophy', emoji: '🥇', cat: 'fun', price: 0, w: 1, d: 1, research: 2, reward: 'Rocket Race', fact: 'Galaxy Grand Prix champion! The fastest pilot in the galaxy.' },
];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id);

// building blocks are free: build towers, tables, walls, anything you like
export const BLOCK_COLORS = ['#ffffff', '#ff5f5f', '#ff9a6b', '#ffd23f', '#7bdc5a', '#3ee0b5', '#46c2ff', '#1f5fd6', '#7c4dff', '#ff5fa2', '#c8875a', '#22183a'];
export const BLOCK_KINDS = [
  { id: 'block', name: 'Block', emoji: '🟪' },
  { id: 'glass', name: 'Glass', emoji: '🧊' },
  { id: 'glow', name: 'Glow block', emoji: '💡' },
];

export const WALLS = [
  { id: 'lilac', color: '#d9c9ff', price: 0 }, { id: 'mint', color: '#bff3e3', price: 0 }, { id: 'sky', color: '#c4e9ff', price: 0 },
  { id: 'peach', color: '#ffd9c2', price: 0 }, { id: 'lemon', color: '#fff1a8', price: 0 }, { id: 'bubblegum', color: '#ffc6e4', price: 0 },
  { id: 'night', color: '#2a1166', price: 4 }, { id: 'stars', color: '#1b1048', price: 8, pattern: 'stars' }, { id: 'stripes', color: '#ffd6ec', price: 6, pattern: 'stripes' },
];
export const FLOORS = [
  { id: 'wood', color: '#d9a26b', price: 0, pattern: 'planks' }, { id: 'tile', color: '#ffffff', price: 0, pattern: 'tiles' },
  { id: 'checker', color: '#22183a', price: 4, pattern: 'checker' }, { id: 'grass', color: '#7bdc5a', price: 4 },
  { id: 'candy', color: '#ff9ad0', price: 6, pattern: 'checker' }, { id: 'space', color: '#120634', price: 10, pattern: 'stars' },
];

export const DAILY_CAP = 12; // the most Science Stars one lab can make in a day

export const labResearch = (lab: LabState, plot: Plot) => {
  const r = lab.items.reduce((n, it) => n + (itemById(it.id)?.research || 0), 0);
  return r > 0 ? Math.min(DAILY_CAP, r + plot.bonus) : 0;
};
