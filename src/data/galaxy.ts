// Violet's Galaxy: the planets you fly to, the rockets in the hangar and the creatures for Science Safari.
import { goldenStars, type Progress } from '../store/progress';

export type Planet = {
  id: string; name: string; emoji: string; color: string; accent: string;
  pos: [number, number, number]; size: number;
  blurb: string; stars: number; // Science Coins needed to fly there
  actions: { label: string; emoji: string; to?: string; challenge?: string; mission?: 'comet' | 'cloud' | 'rust' }[];
  soon?: boolean;
};

export const PLANETS: Planet[] = [
  {
    id: 'island', name: "Violet's Island", emoji: '🏝️', color: '#4fbf6a', accent: '#ff9ad0', pos: [-5.2, -0.6, 0], size: 1.5, stars: 0,
    blurb: 'Violet’s home planet. Play the story, find the daily golden star and photograph science creatures on Safari.',
    actions: [{ label: 'Story + Safari', emoji: '📖', to: '/play/' }],
  },
  {
    id: 'potion', name: 'Potion Moon', emoji: '🧪', color: '#b07cff', accent: '#3ee0b5', pos: [-1.6, 2.1, -1.5], size: 1.0, stars: 0,
    blurb: 'A bubbling moon with Violet’s Potion Lab on top. Mix potions, discover reactions, and watch out for KABOOM!',
    actions: [{ label: 'Enter the Potion Lab', emoji: '⚗️', to: '/lab/' }],
  },
  {
    id: 'crayon', name: 'Crayon Comet', emoji: '🖍️', color: '#ffd23f', accent: '#ff5fa2', pos: [-1.3, -2.6, 0.6], size: 0.8, stars: 0,
    blurb: 'A rainbow comet full of science coloring pages. Color them in and save them to your device.',
    actions: [{ label: 'Open the Coloring Book', emoji: '🎨', to: '/coloring/' }],
  },
  {
    id: 'comet', name: 'Comet Cove', emoji: '☄️', color: '#46c2ff', accent: '#e8f7ff', pos: [2.2, 1.2, -0.5], size: 1.15, stars: 15,
    blurb: 'An icy planet in the middle of a meteor shower. Fly through it, dodge the space rocks and grab the stars!',
    actions: [{ label: 'Team mission: Ice Core Drill', emoji: '🛰️', mission: 'comet' }, { label: 'Meteor Dodge challenge', emoji: '🚀', challenge: 'meteor' }],
  },
  {
    id: 'cloud', name: 'Cloud Kingdom', emoji: '☁️', color: '#9fd8ff', accent: '#ffffff', pos: [5.4, -1.3, 0.2], size: 1.25, stars: 35,
    blurb: 'A fluffy planet where it rains all day. Catch raindrops for the water cycle and dodge the lightning!',
    actions: [{ label: 'Team mission: Weather Station Fix', emoji: '🛰️', mission: 'cloud' }, { label: 'Raindrop Rescue challenge', emoji: '🌧️', challenge: 'rain' }],
  },
  {
    id: 'rust', name: 'Rusty Rock', emoji: '🪨', color: '#e0683a', accent: '#ffd2a6', pos: [3.1, -2.7, 0.7], size: 1.05, stars: 25,
    blurb: 'A dusty red planet a lot like Mars, where a little rover is waiting for rock samples. Bring your crew and land!',
    actions: [{ label: 'Team mission: Rover Rescue', emoji: '🛰️', mission: 'rust' }],
  },
  {
    id: 'mystery', name: 'Mystery Planet', emoji: '❓', color: '#5a4a8a', accent: '#ffd23f', pos: [6.6, 2.7, -2.5], size: 0.85, stars: 0, soon: true,
    blurb: 'Violet is still building this world. New planets land when new episodes come out. Come back soon!',
    actions: [],
  },
];

// ---------- rockets ----------
export type RocketSpec = {
  id: string; name: string; rare?: boolean;
  shape: 'classic' | 'bottle' | 'saucer' | 'chunky';
  body: string; nose: string; fins: string; stripe: string; flame: string;
  extra?: 'spikes' | 'sparkle' | 'stars' | 'rainbow';
  how: string; // how to unlock it
  unlocked: (p: Progress) => boolean;
  video?: string;
};

export const ROCKETS: RocketSpec[] = [
  { id: 'classic', name: 'Star Explorer', shape: 'classic', body: '#ffffff', nose: '#ff5fa2', fins: '#ff5fa2', stripe: '#46c2ff', flame: '#ffb23f', how: 'Ready to fly!', unlocked: () => true },
  { id: 'bottle', name: 'Bottle Rocket', shape: 'bottle', body: '#bff3ff', nose: '#3ee0b5', fins: '#ffd23f', stripe: '#46c2ff', flame: '#9fe8ff', how: 'Ready to fly! Watch Violet build a real one.', unlocked: () => true, video: 'diy-bottle-rocket' },
  { id: 'bubblegum', name: 'Bubblegum Blaster', shape: 'chunky', body: '#ff9ad0', nose: '#ffffff', fins: '#b07cff', stripe: '#ffd23f', flame: '#ff5fa2', extra: 'stars', how: 'Earn 20 Science Coins', unlocked: (p) => p.stars >= 20 },
  { id: 'dino', name: 'Dino Zoomer', shape: 'classic', body: '#7bdc5a', nose: '#ffb23f', fins: '#2f9e57', stripe: '#ffd23f', flame: '#ffb23f', extra: 'spikes', how: 'Earn 50 Science Coins', unlocked: (p) => p.stars >= 50 },
  { id: 'crystal', name: 'Crystal Cruiser', shape: 'classic', body: '#c9b3ff', nose: '#7c4dff', fins: '#46c2ff', stripe: '#ffffff', flame: '#b07cff', extra: 'sparkle', how: "Finish Chapter 1 on Violet's Island", unlocked: (p) => p.chapter >= 1 },
  { id: 'comet', name: 'Comet Racer', shape: 'chunky', body: '#46c2ff', nose: '#ffffff', fins: '#1f5fd6', stripe: '#ffd23f', flame: '#7fe8ff', how: 'Score 25 in Meteor Dodge', unlocked: (p) => (p.best.meteor || 0) >= 25 },
  { id: 'storm', name: 'Storm Chaser', shape: 'classic', body: '#5a6b9a', nose: '#ffd23f', fins: '#ffd23f', stripe: '#9fd8ff', flame: '#fff27a', how: 'Score 30 in Raindrop Rescue', unlocked: (p) => (p.best.rain || 0) >= 30 },
  { id: 'rainbow', name: 'Rainbow Rocket', rare: true, shape: 'classic', body: '#ffffff', nose: '#ff5f5f', fins: '#46c2ff', stripe: '#ffd23f', flame: '#ff9ad0', extra: 'rainbow', how: 'Find 3 daily golden stars', unlocked: (p) => goldenStars(p) >= 3 },
  { id: 'saucer', name: 'Safari Saucer', rare: true, shape: 'saucer', body: '#e8ecff', nose: '#3ee0b5', fins: '#b07cff', stripe: '#ffd23f', flame: '#3ee0b5', how: 'Photograph every Safari creature', unlocked: (p) => CREATURES.every((c) => p.photos.includes(c.id)) },
  { id: 'golden', name: 'Golden Galaxy', rare: true, shape: 'chunky', body: '#ffd23f', nose: '#ffffff', fins: '#ffb23f', stripe: '#ffffff', flame: '#fff27a', extra: 'sparkle', how: 'Find 7 daily golden stars', unlocked: (p) => goldenStars(p) >= 7 },
];
export const rocketById = (id: string) => ROCKETS.find((r) => r.id === id) || ROCKETS[0];

// ---------- Science Safari creatures on Science Island ----------
export type Creature = {
  id: string; name: string; emoji: string; zone: string; where: string;
  lat: number; lon: number; roam: number; // how far it wanders (degrees)
  fact: string; rare?: boolean;
};
export const CREATURES: Creature[] = [
  { id: 'bee', name: 'Honey Bee', emoji: '🐝', zone: 'lab', where: 'buzzing by the flowers near Violet’s lab', lat: 70, lon: 120, roam: 6, fact: 'Honey bees do a “waggle dance” to tell their friends exactly where to find flowers!' },
  { id: 'glowworm', name: 'Glow Worm', emoji: '🐛', zone: 'caves', where: 'hiding in the Crystal Caves', lat: 14, lon: -2, roam: 4, fact: 'Glow worms make their own light, called bioluminescence. In dark caves they light up the ceiling like stars!' },
  { id: 'triceratops', name: 'Baby Triceratops', emoji: '🦕', zone: 'dino', where: 'stomping around Dino Dig', lat: -4, lon: 66, roam: 6, fact: 'Triceratops had three horns and a giant bony frill. It lived about 68 million years ago and ate only plants.' },
  { id: 'cloudpuff', name: 'Cloud Puff', emoji: '☁️', zone: 'weather', where: 'floating near Weather Peak', lat: 14, lon: 150, roam: 5, fact: 'A fluffy cloud can weigh as much as 100 elephants! It floats because the water drops are so tiny and spread out.' },
  { id: 'waterbear', name: 'Water Bear', emoji: '🐻', zone: 'space', where: 'chilling on Rocket Ridge', lat: -2, lon: 210, roam: 5, fact: 'Water bears (tardigrades) are tiny animals so tough they survived a trip to outer space!' },
  { id: 'jelly', name: 'Moon Jelly', emoji: '🪼', zone: 'bubbles', where: 'bobbing around Bubble Bay', lat: 14, lon: 292, roam: 4, fact: 'Jellyfish have no brain, no heart and no bones. They are about 95% water!' },
  { id: 'axolotl', name: 'Golden Axolotl', emoji: '✨', zone: 'secret', where: 'somewhere secret… try the bottom of the island!', lat: -62, lon: 200, roam: 8, rare: true, fact: 'Axolotls can regrow a lost leg, and even parts of their heart and brain. Scientists study them to learn how healing works!' },
];
