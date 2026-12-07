// Science Island: the story, the five zones, what to collect, and the quiz that wins each Power Crystal.
import type { Look } from '../store/progress';

export type ItemKind = 'geode' | 'fossil' | 'drop' | 'shard' | 'atom';
export type Zone = {
  id: string; name: string; emoji: string; color: string; ground: string;
  lat: number; lon: number;
  item: { kind: ItemKind; name: string; plural: string };
  items: [number, number][]; // [lat, lon] for each collectible
  intro: string;
  quiz: { q: string; answers: string[]; right: number; fact: string };
  video?: string; world?: string;
};

export const R = 16; // planet radius

export const ZONES: Zone[] = [
  {
    id: 'caves', name: 'Crystal Caves', emoji: '💎', color: '#b07cff', ground: '#8b6bd9', lat: 8, lon: 0,
    item: { kind: 'geode', name: 'geode', plural: 'geodes' },
    items: [[20, -14], [-4, 12], [14, 16], [-8, -10]],
    intro: 'The meteors shook loose my crystal samples! Find all 4 sparkly geodes hiding in the caves.',
    quiz: { q: 'Which one of these is a crystal?', answers: ['Salt', 'Wood', 'Cotton'], right: 0, fact: 'Salt, sugar and snowflakes are all crystals: their tiny pieces line up in a neat repeating pattern.' },
    video: 'magic-sand', world: 'mystery-quests',
  },
  {
    id: 'dino', name: 'Dino Dig', emoji: '🦖', color: '#ffb23f', ground: '#f2c47a', lat: 4, lon: 72,
    item: { kind: 'fossil', name: 'fossil', plural: 'fossils' },
    items: [[16, 62], [-8, 80], [12, 86]],
    intro: 'A meteor cracked open the dig site and 3 dinosaur fossils popped out. Can you dig them up?',
    quiz: { q: 'How do scientists know dinosaurs were real?', answers: ['Dragon stories', 'Fossils', 'Cartoons'], right: 1, fact: 'Fossils are bones, teeth and footprints that slowly turned to stone over millions of years.' },
    world: 'dino-digs',
  },
  {
    id: 'weather', name: 'Weather Peak', emoji: '⛈️', color: '#46c2ff', ground: '#cfe9ff', lat: 6, lon: 144,
    item: { kind: 'drop', name: 'raindrop', plural: 'raindrops' },
    items: [[18, 134], [-6, 152], [10, 158]],
    intro: 'My weather station lost its 3 magic raindrops in the storm. Catch them around the peak!',
    quiz: { q: 'What is a cloud made of?', answers: ['Cotton candy', 'Smoke', 'Tiny water droplets'], right: 2, fact: 'Clouds are billions of tiny water droplets. When they bump together and get heavy, they fall as rain!' },
    video: 'cloud-in-a-bottle',
  },
  {
    id: 'space', name: 'Rocket Ridge', emoji: '🚀', color: '#ff5fa2', ground: '#9aa6d6', lat: 8, lon: 216,
    item: { kind: 'shard', name: 'star shard', plural: 'star shards' },
    items: [[20, 206], [-6, 224], [12, 230]],
    intro: 'The meteor shower left 3 glowing star shards on Rocket Ridge. We need them to fuel my rocket!',
    quiz: { q: 'What pulls a rocket back down to the ground?', answers: ['Gravity', 'Wind', 'Magnets'], right: 0, fact: 'Gravity pulls everything toward Earth. Rockets need LOTS of push to fly up against it.' },
    video: 'diy-bottle-rocket', world: 'space-explorer',
  },
  {
    id: 'bubbles', name: 'Bubble Bay', emoji: '🫧', color: '#3ee0b5', ground: '#7fe8c9', lat: 4, lon: 288,
    item: { kind: 'atom', name: 'atom', plural: 'atoms' },
    items: [[16, 278], [-8, 296], [12, 302]],
    intro: 'Everything is made of atoms, and 3 of mine floated off into Bubble Bay. Grab them!',
    quiz: { q: 'Why are bubbles round?', answers: ['The wind squishes them', 'A ball shape holds the most air with the least skin', 'Bubbles like circles'], right: 1, fact: 'A sphere holds the most air with the smallest skin, so soap film pulls itself into a perfect ball.' },
    video: 'bouncing-bubbles',
  },
];

export const itemId = (z: Zone, i: number) => `${z.id}-${i}`;
export const TOTAL_ITEMS = ZONES.reduce((n, z) => n + z.items.length, 0);

// costume pieces you unlock by earning Science Stars or finishing the story
export type Unlock = { key: string; label: string; stars?: number; chapter?: number };
export const LOCKS: Record<string, Unlock> = {
  'pet:dino': { key: 'pet:dino', label: 'Dino buddy', stars: 10 },
  'hat:helmet': { key: 'hat:helmet', label: 'Space helmet', stars: 40 },
  'goggles:star': { key: 'goggles:star', label: 'Star goggles', stars: 90 },
  'pet:alien': { key: 'pet:alien', label: 'Alien buddy', stars: 160 },
  'hat:crown': { key: 'hat:crown', label: 'Science crown', chapter: 1 },
};
export const isLocked = (key: string, stars: number, chapter: number) => {
  const l = LOCKS[key]; if (!l) return false;
  if (l.stars !== undefined && stars < l.stars) return true;
  if (l.chapter !== undefined && chapter < l.chapter) return true;
  return false;
};

export const SKINS = ['#f6d3b3', '#e8b48c', '#d49b6a', '#b97a4c', '#8d5532', '#5e3620'];
export const HAIRS = ['#22130c', '#5a2e14', '#c7742e', '#f2c94c', '#ff5fa2', '#7c4dff'];
export const COATS = ['#ffffff', '#ffd23f', '#46c2ff', '#3ee0b5', '#ff9ad0', '#b07cff'];
export const SHIRTS = ['#ff5fa2', '#7c4dff', '#3ee0b5', '#ffd23f', '#46c2ff', '#ff7a3d'];
export const HAIR_STYLES: Look['hairStyle'][] = ['curlyback', 'puffs', 'curls', 'bob', 'spiky', 'bun', 'buzz'];
export const GOGGLES: Look['goggles'][] = ['none', 'round', 'lab', 'star'];
export const HATS: Look['hat'][] = ['none', 'beanie', 'cap', 'helmet', 'crown'];
export const PETS: Look['pet'][] = ['none', 'robot', 'cat', 'dino', 'alien'];

const A = ['Professor', 'Doctor', 'Captain', 'Agent', 'Super', 'Little', 'Chief'];
const B = ['Sparkle', 'Fizz', 'Comet', 'Bubbles', 'Gizmo', 'Nova', 'Pickle', 'Zap', 'Atom', 'Noodle', 'Pebble', 'Quasar'];
export const sillyName = () => `${A[Math.floor(Math.random() * A.length)]} ${B[Math.floor(Math.random() * B.length)]}`;

// a new golden star appears somewhere on the island every day
export function dailyStar(date = new Date()) {
  const key = date.toISOString().slice(0, 10);
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { id: `daily-${key}`, lat: -20 + (h % 50), lon: (h >> 8) % 360 };
}
