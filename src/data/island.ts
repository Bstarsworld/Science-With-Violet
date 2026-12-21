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

// costume pieces you unlock by earning Science Coins or finishing the story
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

// skin tones from very light to very deep, with warm, olive and golden undertones
export const SKINS = ['#fde3cf', '#f6d3b3', '#efc39b', '#e8b48c', '#dba37a', '#d49b6a', '#c68a5a', '#b97a4c', '#a86c48', '#99603d', '#8d5532', '#74452a', '#5e3620', '#4a2a19'];
export const HAIRS = ['#0f0a08', '#22130c', '#3b2416', '#5a2e14', '#7a4a26', '#a0662f', '#c7742e', '#b8442a', '#e0b55a', '#f2d27a', '#f3ead2', '#9a9aa6', '#ff5fa2', '#7c4dff', '#46c2ff', '#3ee0b5'];
export const EYES = ['#2a160b', '#4a2a12', '#6b4a1f', '#3f6b3a', '#2f6fb5', '#5f6b78'];
export const COATS = ['#ffffff', '#ffd23f', '#46c2ff', '#3ee0b5', '#ff9ad0', '#b07cff', '#22183a', '#ff7a3d'];
export const SHIRTS = ['#ff5fa2', '#7c4dff', '#3ee0b5', '#ffd23f', '#46c2ff', '#ff7a3d', '#ff4d4d', '#2f9e57', '#1f5fd6', '#22183a', '#ffffff', '#9a9aa6'];
export const PANTS = ['#3a2a78', '#22183a', '#2f4f8f', '#5a6b8f', '#6b7280', '#c8a978', '#2f9e57', '#ff5fa2'];
export const SHOES = ['#ffffff', '#22183a', '#ff4d4d', '#ff5fa2', '#46c2ff', '#ffd23f', '#3ee0b5', '#8d5532'];
export const HAT_COLORS = ['#ff5fa2', '#7c4dff', '#46c2ff', '#3ee0b5', '#ffd23f', '#ff7a3d', '#ff4d4d', '#22183a', '#ffffff', '#2f9e57'];
export const HAIR_GROUPS: { name: string; styles: Look['hairStyle'][] }[] = [
  { name: 'Short', styles: ['buzz', 'fade', 'waves', 'crop', 'swoop', 'fringe', 'spiky', 'mohawk', 'pixie', 'bald'] },
  { name: 'Curly & coily', styles: ['curlytop', 'minifro', 'afro', 'frohawk', 'twists', 'puffs', 'highpuff', 'curls', 'curlyback'] },
  { name: 'Braids & locs', styles: ['cornrows', 'braids', 'locs', 'bantu'] },
  { name: 'Long & tied', styles: ['long', 'wavylong', 'ponytail', 'sidepony', 'pigtails', 'spacebuns', 'topknot', 'bob', 'bun'] },
];
export const HAIR_NAMES: Record<Look['hairStyle'], string> = {
  buzz: 'Buzz cut', fade: 'Fade', waves: '360 waves', crop: 'Short & neat', swoop: 'Swoop', fringe: 'Bangs', spiky: 'Spiky', bald: 'Shaved',
  curlytop: 'Curly top', minifro: 'Short afro', afro: 'Big afro', frohawk: 'Frohawk', twists: 'Twists', puffs: 'Puffs', curls: 'Curls', curlyback: 'Curly halo',
  cornrows: 'Cornrows', braids: 'Box braids', locs: 'Locs', long: 'Long', ponytail: 'Ponytail', pigtails: 'Pigtails', bob: 'Bob', bun: 'Bun',
  mohawk: 'Mohawk', pixie: 'Pixie cut', highpuff: 'High puff', bantu: 'Bantu knots', wavylong: 'Long waves', sidepony: 'Side ponytail', spacebuns: 'Space buns', topknot: 'Top knot',
};
export const HAIR_STYLES: Look['hairStyle'][] = HAIR_GROUPS.flatMap((g) => g.styles);
export const BOY_HAIR: Look['hairStyle'][] = ['fade', 'waves', 'crop', 'swoop', 'fringe', 'spiky', 'buzz', 'curlytop', 'minifro', 'afro', 'frohawk', 'twists', 'cornrows', 'braids', 'locs', 'mohawk', 'topknot'];
export const GIRL_HAIR: Look['hairStyle'][] = ['puffs', 'curls', 'curlyback', 'afro', 'twists', 'braids', 'locs', 'long', 'ponytail', 'pigtails', 'bob', 'bun', 'cornrows', 'fringe', 'spacebuns', 'sidepony', 'highpuff', 'bantu', 'wavylong', 'pixie'];
export const GOGGLES: Look['goggles'][] = ['none', 'round', 'lab', 'star'];
export const HATS: Look['hat'][] = ['none', 'beanie', 'cap', 'bucket', 'beret', 'headband', 'bow', 'flowers', 'durag', 'hijab', 'helmet', 'tiara', 'crown'];
export const PETS: Look['pet'][] = ['none', 'robot', 'cat', 'dino', 'alien'];

// starter scientists to tap and then make your own
const base = { coat: '#ffffff', goggles: 'none', hat: 'none', pet: 'none', top: 'labcoat', logo: false } as const;
export const PRESETS: (Omit<Look, 'name'> & { label: string })[] = [
  { ...base, label: 'Waves', build: 'boy', skin: '#8d5532', hair: '#0f0a08', hairStyle: 'waves', shirt: '#46c2ff', face: 'grin', pet: 'robot' },
  { ...base, label: 'Braids', build: 'boy', skin: '#5e3620', hair: '#0f0a08', tips: '#e0b55a', hairStyle: 'cornrows', shirt: '#ff7a3d', top: 'hoodie', pants: '#22183a', shoes: '#ff4d4d' },
  { ...base, label: 'Swoop', build: 'boy', skin: '#f6d3b3', hair: '#e0b55a', hairStyle: 'swoop', shirt: '#3ee0b5', top: 'hoodie', eyes: '#2f6fb5', freckles: true },
  { ...base, label: 'Bangs', build: 'boy', skin: '#efc39b', hair: '#0f0a08', hairStyle: 'fringe', shirt: '#7c4dff', glasses: 'round', eyes: '#2a160b' },
  { ...base, label: 'Curly top', build: 'boy', skin: '#c68a5a', hair: '#3b2416', hairStyle: 'curlytop', shirt: '#ffd23f', top: 'tee', pants: '#2f4f8f', face: 'grin' },
  { ...base, label: 'Locs', build: 'boy', skin: '#74452a', hair: '#22130c', tips: '#c7742e', hairStyle: 'locs', shirt: '#2f9e57', pet: 'dino' },
  { ...base, label: 'Afro', build: 'girl', skin: '#99603d', hair: '#22130c', hairStyle: 'afro', shirt: '#ff5fa2', earrings: true, face: 'grin' },
  { ...base, label: 'Box braids', build: 'girl', skin: '#5e3620', hair: '#0f0a08', tips: '#7a4a26', hairStyle: 'braids', shirt: '#b07cff' as string, top: 'hoodie', earrings: true },
  { ...base, label: 'Ponytail', build: 'girl', skin: '#dba37a', hair: '#3b2416', hairStyle: 'ponytail', shirt: '#46c2ff', eyes: '#4a2a12' },
  { ...base, label: 'Hijab', build: 'girl', skin: '#c68a5a', hair: '#22130c', hairStyle: 'bun', hat: 'hijab', hatColor: '#7c4dff', shirt: '#ffd23f' },
  { ...base, label: 'Pigtails', build: 'girl', skin: '#fde3cf', hair: '#c7742e', hairStyle: 'pigtails', shirt: '#3ee0b5', eyes: '#3f6b3a', freckles: true, pet: 'cat' },
  { ...base, label: 'Puffs', build: 'girl', skin: '#8d5532', hair: '#22130c', hairStyle: 'puffs', shirt: '#ff5fa2', goggles: 'round', pet: 'robot' },
];

const A = ['Professor', 'Doctor', 'Captain', 'Agent', 'Super', 'Little', 'Chief'];
const B = ['Sparkle', 'Fizz', 'Comet', 'Bubbles', 'Gizmo', 'Nova', 'Pickle', 'Zap', 'Atom', 'Noodle', 'Pebble', 'Quasar'];
export const sillyName = () => `${A[Math.floor(Math.random() * A.length)]} ${B[Math.floor(Math.random() * B.length)]}`;

// a new golden star appears somewhere on the island every day
export function dailyStar(date = new Date()) {
  const key = date.toISOString().slice(0, 10);
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { id: `daily-${key}`, lat: -20 + (h % 50), lon: (h >> 8) % 360 };
}
