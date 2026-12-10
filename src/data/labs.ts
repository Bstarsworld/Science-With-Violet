import type { LabState } from '../store/labs';
import { TRINKETS } from './shop';

// Science Real Estate: homes and labs for sale on the real planets and moons, and everything you can put in them.
// Every scientist gets a free home lab on Earth. Kids spend Science Coins they earned. Spending never lowers their rank.

export type Plot = {
  id: string; planet: string; name: string; emoji: string; price: number; size: number;
  blurb: string; bonus: number; // extra Science Coins the lab makes each day
  sky: [string, string]; ground: string;
};

export const PLOTS: Plot[] = [
  // Earth: the free home base, plus a few fancier spots (ids from the old island lots are kept so saved labs stay put)
  { id: 'earth-home', planet: 'earth', name: 'Home Base Lab', emoji: '🏡', price: 0, size: 8, bonus: 0, sky: ['#7fd6ff', '#ffe2a8'], ground: '#7bdc5a', blurb: 'Your free starter lab in Violet Town. Every scientist gets one!' },
  { id: 'island-beach', planet: 'earth', name: 'Beach Lab', emoji: '🏖️', price: 30, size: 9, bonus: 1, sky: ['#7fd6ff', '#ffe2a8'], ground: '#ffe08a', blurb: 'A cozy lab by the ocean. About 71% of Earth is water!' },
  { id: 'crayon-rainbow', planet: 'earth', name: 'Rainbow Ridge Lab', emoji: '🌈', price: 70, size: 10, bonus: 1, sky: ['#46c2ff', '#ff9ad0'], ground: '#7bdc5a', blurb: 'Rainbows happen when sunlight bends through raindrops. You get lots up here!' },
  { id: 'island-crystal', planet: 'earth', name: 'Crystal Cave Lab', emoji: '💎', price: 110, size: 11, bonus: 2, sky: ['#5b2bd0', '#ff9ad0'], ground: '#b07cff', blurb: 'Glittering crystals next door. A big lab with room to grow.' },
  // Moon + ISS
  { id: 'potion-crater', planet: 'moon', name: 'Moon Crater Lab', emoji: '🌙', price: 90, size: 10, bonus: 2, sky: ['#02010a', '#1a1830'], ground: '#c9c4d9', blurb: 'A lab inside a Moon crater with Earth hanging in the sky.' },
  { id: 'moon-tranquility', planet: 'moon', name: 'Tranquility View', emoji: '🚩', price: 160, size: 12, bonus: 3, sky: ['#02010a', '#1a1830'], ground: '#d6d1c8', blurb: 'Right next to where Apollo 11 landed in 1969.' },
  { id: 'iss-module', planet: 'iss', name: 'Station Module', emoji: '🛰️', price: 180, size: 9, bonus: 3, sky: ['#030616', '#0b1d4d'], ground: '#dfe5ef', blurb: 'Your own room on the International Space Station. 16 sunrises a day!' },
  // inner planets
  { id: 'mercury-crater', planet: 'mercury', name: 'Shady Crater Lab', emoji: '🌑', price: 120, size: 10, bonus: 2, sky: ['#05030f', '#2a1d14'], ground: '#a89c90', blurb: 'In a crater near the pole, where it’s never too hot.' },
  { id: 'cloud-castle', planet: 'venus', name: 'Sky Castle', emoji: '🏰', price: 220, size: 13, bonus: 4, sky: ['#e8a33d', '#fff4c2'], ground: '#f6e3b0', blurb: 'A castle floating in the clouds of Venus, 50 km up.' },
  // Mars
  { id: 'mars-rim', planet: 'mars', name: 'Crater Rim Lab', emoji: '🔴', price: 100, size: 10, bonus: 2, sky: ['#d9a07a', '#ffe0c2'], ground: '#d8653a', blurb: 'A red-rock lab with a view of the rovers.' },
  { id: 'mars-olympus', planet: 'mars', name: 'Olympus Mons Lodge', emoji: '🌋', price: 300, size: 14, bonus: 5, sky: ['#c27a52', '#ffe0c2'], ground: '#a8432a', blurb: 'On the slopes of the biggest volcano in the solar system!' },
  // outer planets + moons
  { id: 'comet-ice', planet: 'comet', name: 'Comet Hideout', emoji: '☄️', price: 180, size: 12, bonus: 3, sky: ['#0b1d4d', '#46c2ff'], ground: '#dff4ff', blurb: 'Ride a comet through space. Huge lab, amazing views.' },
  { id: 'jupiter-sky', planet: 'jupiter', name: 'Red Spot Penthouse', emoji: '🟠', price: 260, size: 13, bonus: 4, sky: ['#7a4a2a', '#e8c49a'], ground: '#e8c49a', blurb: 'Floating above Jupiter’s clouds, looking right at the Great Red Spot.' },
  { id: 'europa-dock', planet: 'europa', name: 'Under-Ice Lab', emoji: '🧊', price: 240, size: 12, bonus: 4, sky: ['#0a1a3a', '#46c2ff'], ground: '#f2ece0', blurb: 'Half above the ice, half in the ocean below.' },
  { id: 'saturn-ringview', planet: 'saturn', name: 'Ring View Suite', emoji: '🪐', price: 320, size: 14, bonus: 5, sky: ['#2a2140', '#f2e2b8'], ground: '#f2e2b8', blurb: 'The best view of Saturn’s rings in the galaxy.' },
  { id: 'titan-shore', planet: 'titan', name: 'Methane Sea Cabin', emoji: '🏝️', price: 260, size: 12, bonus: 4, sky: ['#c98a3a', '#ffe0a0'], ground: '#c9944a', blurb: 'On the shore of a sea made of methane.' },
  { id: 'uranus-tilt', planet: 'uranus', name: 'Sideways Station', emoji: '🔵', price: 300, size: 13, bonus: 5, sky: ['#1a3a4a', '#c8f2f4'], ground: '#c8f2f4', blurb: 'A cozy heated station on the tipped-over planet.' },
  { id: 'neptune-gale', planet: 'neptune', name: 'Storm Tower', emoji: '🌪️', price: 360, size: 14, bonus: 6, sky: ['#0a1440', '#8aa6ff'], ground: '#8aa6ff', blurb: 'Built to stand up to 2,000 km/h winds!' },
  { id: 'pluto-heart', planet: 'pluto', name: 'Heart Glacier Igloo', emoji: '🤍', price: 400, size: 14, bonus: 6, sky: ['#05040f', '#2a2240'], ground: '#f4e6d4', blurb: 'The farthest lab in the galaxy, right on Pluto’s heart.' },
];
export const plotById = (id: string) => PLOTS.find((p) => p.id === id);

export type ItemCat = 'science' | 'furniture' | 'fun' | 'decor' | 'blocks' | 'trinket';
export type LabItem = {
  id: string; name: string; emoji: string; cat: ItemCat; price: number;
  w: number; d: number; // footprint in floor squares
  research?: number; // Science Coins this makes each day
  wall?: boolean; // hangs on a wall
  flat?: boolean; // a rug: other things can sit on it
  stack?: boolean; // a block: you can build on top of it
  fact?: string; // what Violet says when you tap it
  reward?: string; // only given by a mission, never sold
  surface?: number; // a table: small things can sit on top at this height
};

export const ITEMS: LabItem[] = [
  // science gear makes discoveries (Science Coins) every day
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
  // trinkets from every planet (bought at each planet's Trading Post)
  ...TRINKETS,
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

export const DAILY_CAP = 12; // the most Science Coins one lab can make in a day

export const labResearch = (lab: LabState, plot: Plot) => {
  const r = lab.items.reduce((n, it) => n + (itemById(it.id)?.research || 0), 0);
  return r > 0 ? Math.min(DAILY_CAP, r + plot.bonus) : 0;
};
