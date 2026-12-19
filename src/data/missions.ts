// Scientists around the galaxy who give you missions. Each mission checks your real progress, so it finishes itself.
import type { Look, Progress } from '../store/progress';
import type { Labs } from '../store/labs';
import { ROCKETS, CREATURES } from './galaxy';
import { plotById, labResearch } from './labs';

export type Npc = { id: string; name: string; title: string; emoji: string; lat: number; lon: number; hi: string; look: Look };
const L = (l: Partial<Look> & Pick<Look, 'name' | 'skin' | 'hair' | 'hairStyle' | 'shirt'>): Look => ({ coat: '#ffffff', goggles: 'none', hat: 'none', pet: 'none', ...l });

export const NPCS: Npc[] = [
  { id: 'quark', name: 'Dr. Quark', title: 'Chemist', emoji: '⚗️', lat: 36, lon: 34, hi: 'Bubbles, fizz and foam: chemistry is the best! Want to help me with an experiment?',
    look: L({ name: 'Dr. Quark', build: 'boy', skin: '#5e3620', hair: '#c9c4d9', hairStyle: 'minifro', shirt: '#3ee0b5', glasses: 'round', face: 'grin', goggles: 'lab' }) },
  { id: 'nova', name: 'Captain Nova', title: 'Astronaut', emoji: '🚀', lat: 34, lon: 250, hi: 'Ready for take-off, cadet? Space needs brave pilots like you!',
    look: L({ name: 'Captain Nova', build: 'girl', skin: '#efc39b', hair: '#0f0a08', hairStyle: 'ponytail', shirt: '#46c2ff', coat: '#e8e4ff', hat: 'helmet', face: 'grin' }) },
  { id: 'mia', name: 'Ranger Mia', title: 'Wildlife Scientist', emoji: '🦋', lat: 34, lon: 108, hi: 'Shh… did you hear that? There are amazing creatures hiding all over this island!',
    look: L({ name: 'Ranger Mia', build: 'girl', skin: '#c68a5a', hair: '#22130c', hairStyle: 'braids', tips: '#7a4a26', shirt: '#2f9e57', top: 'tee', hat: 'bucket', hatColor: '#c8a978', pants: '#c8a978', shoes: '#8d5532', earrings: true }) },
  { id: 'bo', name: 'Builder Bo', title: 'Engineer', emoji: '🏗️', lat: 34, lon: 322, hi: 'Every great scientist needs a great lab. Let’s build yours!',
    look: L({ name: 'Builder Bo', build: 'boy', skin: '#f6d3b3', hair: '#c7742e', hairStyle: 'curlytop', shirt: '#ff7a3d', top: 'hoodie', hat: 'cap', hatColor: '#ffd23f', freckles: true, eyes: '#3f6b3a', face: 'grin' }) },
  { id: 'pixel', name: 'Professor Pixel', title: 'Art & Weather Scientist', emoji: '🎨', lat: 38, lon: 178, hi: 'Did you know rainbows are made of sunlight and raindrops? Science is art!',
    look: L({ name: 'Professor Pixel', build: 'boy', skin: '#8d5532', hair: '#22130c', hairStyle: 'locs', tips: '#b07cff', shirt: '#ff5fa2', glasses: 'square', coat: '#ffd23f' }) },
];
export const npcById = (id: string) => NPCS.find((n) => n.id === id);

export type Mission = {
  id: string; npc: string; title: string; ask: string; goal: string; link?: string; linkLabel?: string;
  check: (p: Progress, labs: Labs) => [number, number]; stars: number; item?: string;
};
const rockets = (p: Progress) => ROCKETS.filter((r) => r.unlocked(p)).length;
const things = (s: Labs) => Object.values(s.labs).reduce((n, l) => n + l.items.length, 0);
const tower = (s: Labs) => Math.max(0, ...Object.values(s.labs).flatMap((l) => l.items.filter((i) => i.id === 'block' || i.id === 'glass' || i.id === 'glow').map((i) => i.y + 1)));
const bestLab = (p: Progress, s: Labs) => Math.max(0, ...p.plots.map((id) => { const pl = plotById(id); const l = s.labs[id]; return pl && l ? labResearch(l, pl) : 0; }));
const colored = (p: Progress) => p.badges.filter((b) => b.startsWith('color-')).length;

export const MISSIONS: Mission[] = [
  { id: 'quark-1', npc: 'quark', title: 'Fizz Finder', ask: 'Go to the Potion Lab and mix ingredients until you discover 3 different reactions.', goal: 'Discover 3 reactions', link: '/lab/', linkLabel: 'Go to the Potion Lab', check: (p) => [p.reactions.length, 3], stars: 5 },
  { id: 'quark-2', npc: 'quark', title: 'Potion Pro', ask: 'You’re a natural! Now discover 8 reactions and I’ll give you my Golden Microscope.', goal: 'Discover 8 reactions', link: '/lab/', linkLabel: 'Go to the Potion Lab', check: (p) => [p.reactions.length, 8], stars: 10, item: 'golden-microscope' },
  { id: 'nova-1', npc: 'nova', title: 'Meteor Rookie', ask: 'Fly to the asteroid belt and score 15 points in Meteor Dodge. Watch out for the big rocks!', goal: 'Score 15 in Meteor Dodge', link: '/galaxy/#meteor', linkLabel: 'Play Meteor Dodge', check: (p) => [Math.min(15, p.best.meteor || 0), 15], stars: 5 },
  { id: 'nova-2', npc: 'nova', title: 'New Ride', ask: 'Every pilot needs a cool rocket. Unlock 3 rockets in the Rocket Hangar.', goal: 'Unlock 3 rockets', link: '/galaxy/', linkLabel: 'Open the Galaxy', check: (p) => [Math.min(3, rockets(p)), 3], stars: 8 },
  { id: 'nova-3', npc: 'nova', title: 'Ace Pilot', ask: 'Only the best pilots score 30 in Meteor Dodge. Do it and this real meteorite is yours!', goal: 'Score 30 in Meteor Dodge', link: '/galaxy/#meteor', linkLabel: 'Play Meteor Dodge', check: (p) => [Math.min(30, p.best.meteor || 0), 30], stars: 12, item: 'meteorite' },
  { id: 'nova-4', npc: 'nova', title: 'Garage Day', ask: 'A good pilot keeps their rocket in shape. Buy 2 parts in the Rocket Garage to make yours faster.', goal: 'Buy 2 rocket parts', link: '/galaxy/#garage', linkLabel: 'Open the Garage', check: (p) => [Math.min(2, (p.parts || []).length), 2], stars: 6 },
  { id: 'nova-5', npc: 'nova', title: 'Race Day', ask: 'Think you’re fast? Win the Rookie Cup in the Rocket Race and I’ll know you’re ready for the big leagues.', goal: 'Win the Rookie Cup', link: '/galaxy/#race', linkLabel: 'Go race', check: (p) => [(p.cups || []).includes('rookie') ? 1 : 0, 1], stars: 10 },
  { id: 'mia-1', npc: 'mia', title: 'Say Cheese', ask: 'Use your camera to photograph 2 creatures on Violet’s Island. Get close and press 📷!', goal: 'Photograph 2 creatures', link: '/play/', linkLabel: 'Play Space Explorers', check: (p) => [Math.min(2, p.photos.length), 2], stars: 5 },
  { id: 'mia-2', npc: 'mia', title: 'Field Guide', ask: 'Fill your Field Journal! Photograph 5 different creatures.', goal: 'Photograph 5 creatures', link: '/play/', linkLabel: 'Play Space Explorers', check: (p) => [Math.min(5, p.photos.length), 5], stars: 10 },
  { id: 'mia-3', npc: 'mia', title: 'The Golden Axolotl', ask: 'Legends say a golden axolotl lives at the very bottom of the island. Find it and snap a photo!', goal: 'Photograph the golden axolotl', link: '/play/', linkLabel: 'Play Space Explorers', check: (p) => [p.photos.includes('axolotl') ? 1 : 0, 1], stars: 12, item: 'butterfly-dome' },
  { id: 'bo-1', npc: 'bo', title: 'Home Base', ask: 'Earn 20 Science Coins, then buy your first home on another world. Your Earth home is free, so this is your second one!', goal: 'Buy a home', link: '/my-lab/#realty', linkLabel: 'Science Real Estate', check: (p) => [Math.min(1, p.plots.filter((x) => x !== 'earth-home').length), 1], stars: 5 },
  { id: 'bo-2', npc: 'bo', title: 'Get Building', ask: 'A lab needs stuff! Put 15 things in your lab. Blocks count too, and they’re free!', goal: 'Have 15 things in your lab', link: '/my-lab/', linkLabel: 'Go to my lab', check: (_p, s) => [Math.min(15, things(s)), 15], stars: 6 },
  { id: 'bo-3', npc: 'bo', title: 'Sky High', ask: 'Engineers love tall towers. Stack blocks 5 high in your lab!', goal: 'Build a tower 5 blocks tall', link: '/my-lab/', linkLabel: 'Go to my lab', check: (_p, s) => [Math.min(5, tower(s)), 5], stars: 8 },
  { id: 'bo-4', npc: 'bo', title: 'Super Lab', ask: 'Add science gear until your lab makes 6 discoveries a day.', goal: 'Lab makes 6 discoveries a day', link: '/my-lab/', linkLabel: 'Go to my lab', check: (p, s) => [Math.min(6, bestLab(p, s)), 6], stars: 10 },
  { id: 'pixel-1', npc: 'pixel', title: 'Color Splash', ask: 'Science is colorful! Color 2 pages in Violet’s Coloring Book.', goal: 'Color 2 pages', link: '/coloring/', linkLabel: 'Open the Coloring Book', check: (p) => [Math.min(2, colored(p)), 2], stars: 5 },
  { id: 'pixel-2', npc: 'pixel', title: 'Storm Chaser', ask: 'Land on Earth and score 20 in Raindrop Rescue. Dodge the lightning!', goal: 'Score 20 in Raindrop Rescue', link: '/galaxy/#rain', linkLabel: 'Play Raindrop Rescue', check: (p) => [Math.min(20, p.best.rain || 0), 20], stars: 8 },
  { id: 'pixel-3', npc: 'pixel', title: 'Masterpiece', ask: 'Color all 6 coloring pages to make a science art gallery!', goal: 'Color all 6 pages', link: '/coloring/', linkLabel: 'Open the Coloring Book', check: (p) => [Math.min(6, colored(p)), 6], stars: 12 },
];
export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);
// the mission this scientist is on right now (or null when you finished all of theirs)
export const currentFor = (npc: string, p: Progress) => MISSIONS.find((m) => m.npc === npc && !p.missions.includes(m.id)) || null;
export const isDone = (m: Mission, p: Progress, s: Labs) => { const [a, b] = m.check(p, s); return a >= b; };
export type NpcStatus = 'new' | 'ready' | 'working' | 'finished';
export function npcStatus(npc: string, p: Progress, s: Labs): NpcStatus {
  const m = currentFor(npc, p); if (!m) return 'finished';
  if (!(p.taken || []).includes(m.id)) return 'new';
  return isDone(m, p, s) ? 'ready' : 'working';
}
export const CREATURE_COUNT = CREATURES.length;
