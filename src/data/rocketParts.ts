// The Rocket Garage: parts you buy with Science Coins to make your rocket bigger, better and faster,
// plus the Rocket Race cups they help you win. Plain data only (no three.js here).
import { goldenStars, type Progress } from '../store/progress';
import type { RocketSpec } from './galaxy';

export type Stats = { speed: number; accel: number; handling: number; boost: number };
export type Slot = 'engine' | 'booster' | 'fins' | 'nose' | 'wings' | 'frame' | 'trail' | 'finish' | 'decal';

// how a rocket looks once its parts are bolted on (read by three/RocketModel)
export type Mods = {
  engines: 1 | 2 | 3; flame?: string; flameSize: number;
  boosters: 0 | 2 | 4; boosterGlow?: string;
  fins: 'stock' | 'swept' | 'big' | 'grid' | 'ring';
  nose: 'stock' | 'needle' | 'shark' | 'dome' | 'drill';
  wings: 'none' | 'glider' | 'jet' | 'butterfly' | 'dragon';
  frame: 0 | 1 | 2;
  trail: 'none' | 'smoke' | 'rainbow' | 'sparkle' | 'lightning' | 'comet';
  finish: 'gloss' | 'metal' | 'chrome' | 'glow';
  decal: 'none' | 'stripes' | 'flames' | 'bolt' | 'stars' | 'checker';
  colors?: { body?: string; nose?: string; fins?: string; stripe?: string };
  num?: number;
};
export const STOCK_MODS: Mods = { engines: 1, flameSize: 1, boosters: 0, fins: 'stock', nose: 'stock', wings: 'none', frame: 0, trail: 'smoke', finish: 'gloss', decal: 'none' };

export type Part = {
  id: string; slot: Slot; name: string; emoji: string; price: number;
  stats?: Partial<Stats>; look: Partial<Mods>;
  fact: string; // the real science behind it
  needs?: { earned?: number; cup?: CupId; golden?: number }; // extra lock on top of the price
  stock?: boolean; // everyone starts with it
};

export const SLOTS: { id: Slot; name: string; emoji: string; what: string }[] = [
  { id: 'engine', name: 'Engine', emoji: '🔥', what: 'Top speed + pickup' },
  { id: 'booster', name: 'Boosters', emoji: '💨', what: 'Turbo boost tank' },
  { id: 'fins', name: 'Fins', emoji: '🪁', what: 'Steering' },
  { id: 'nose', name: 'Nose', emoji: '🔺', what: 'Cuts through space' },
  { id: 'wings', name: 'Wings', emoji: '🪽', what: 'Steering + style' },
  { id: 'frame', name: 'Stages', emoji: '🧱', what: 'Make it BIGGER' },
  { id: 'trail', name: 'Trail', emoji: '🌈', what: 'Just for style' },
  { id: 'finish', name: 'Paint', emoji: '🎨', what: 'Colors + shine' },
  { id: 'decal', name: 'Decals', emoji: '⚡', what: 'Stickers + race number' },
];

export const PARTS: Part[] = [
  // engines: top speed and pickup
  { id: 'e-puff', slot: 'engine', name: 'Puff Engine', emoji: '💨', price: 0, stock: true, look: {}, fact: 'Rockets work by pushing gas out the back. The gas goes one way, the rocket goes the other. That is Newton’s third law!' },
  { id: 'e-fizz', slot: 'engine', name: 'Fizz Engine', emoji: '🫧', price: 15, stats: { speed: 8, accel: 10 }, look: { flame: '#9fe8ff' }, fact: 'Baking soda + vinegar make carbon dioxide gas. Trap enough of it and it can launch a bottle rocket!' },
  { id: 'e-twin', slot: 'engine', name: 'Twin Turbo', emoji: '🔥', price: 35, stats: { speed: 16, accel: 16 }, look: { engines: 2, flameSize: 1.1 }, fact: 'Two engines push twice as much gas, so the rocket speeds up faster.' },
  { id: 'e-ion', slot: 'engine', name: 'Ion Drive', emoji: '🔵', price: 70, stats: { speed: 24, accel: 12 }, look: { flame: '#5fd0ff', flameSize: 1.25 }, fact: 'Real ion engines shoot out tiny charged particles. The push is gentle, but it never stops. NASA’s Dawn spacecraft used one!' },
  { id: 'e-plasma', slot: 'engine', name: 'Plasma Triple', emoji: '🟣', price: 120, stats: { speed: 34, accel: 22 }, look: { engines: 3, flame: '#ff5fff', flameSize: 1.3 }, needs: { earned: 80 }, fact: 'Plasma is the fourth state of matter: gas so hot its atoms come apart. Lightning and the Sun are made of plasma!' },
  { id: 'e-nerva', slot: 'engine', name: 'Nuclear Thermal', emoji: '⚛️', price: 160, stats: { speed: 40, accel: 20 }, look: { flame: '#7af0ff', flameSize: 1.45 }, needs: { earned: 100 }, fact: 'In the 1960s NASA tested NERVA, a rocket engine heated by a nuclear reactor, on the ground in Nevada. It could go about twice as far on the same fuel!' },
  { id: 'e-star', slot: 'engine', name: 'Star Core', emoji: '🌟', price: 200, stats: { speed: 46, accel: 30 }, look: { engines: 3, flame: '#fff27a', flameSize: 1.55 }, needs: { cup: 'star' }, fact: 'Stars make light by squeezing tiny atoms together. That is called fusion, and it powers the Sun.' },

  // boosters: the turbo tank
  { id: 'b-none', slot: 'booster', name: 'No Boosters', emoji: '⭕', price: 0, stock: true, look: {}, fact: 'Every rocket has a little turbo. Boosters make the tank bigger.' },
  { id: 'b-soda', slot: 'booster', name: 'Soda Pop Boosters', emoji: '🥤', price: 12, stats: { boost: 12 }, look: { boosters: 2 }, fact: 'Shake a soda and the gas wants out! Boosters store extra push for when you need it.' },
  { id: 'b-twin', slot: 'booster', name: 'Twin Rocket Pods', emoji: '🚀', price: 40, stats: { boost: 24, accel: 6 }, look: { boosters: 2, boosterGlow: '#46c2ff' }, fact: 'The Space Shuttle had two big side boosters that dropped off after two minutes.' },
  { id: 'b-quad', slot: 'booster', name: 'Quad Boosters', emoji: '✳️', price: 80, stats: { boost: 36, accel: 10 }, look: { boosters: 4, boosterGlow: '#3ee0b5' }, fact: 'Big rockets use lots of boosters together. SpaceX’s Falcon Heavy straps three rocket cores side by side!' },
  { id: 'b-srb', slot: 'booster', name: 'Giant Solid Boosters', emoji: '🧨', price: 110, stats: { boost: 42, accel: 12 }, look: { boosters: 2, boosterGlow: '#ffb23f' }, fact: 'NASA’s SLS Moon rocket has two solid boosters, each taller than a 15-story building. Once they light, they can’t be turned off!' },
  { id: 'b-hyper', slot: 'booster', name: 'Hyper Nitro Pods', emoji: '💥', price: 150, stats: { boost: 50, accel: 14 }, look: { boosters: 4, boosterGlow: '#ff5fa2' }, needs: { earned: 120 }, fact: 'More fuel means a longer burn. Engineers balance fuel with weight, because fuel is heavy!' },

  // fins: steering
  { id: 'f-stock', slot: 'fins', name: 'Classic Fins', emoji: '🔻', price: 0, stock: true, look: {}, fact: 'Fins keep a rocket flying straight, like the feathers on an arrow.' },
  { id: 'f-swept', slot: 'fins', name: 'Swept Fins', emoji: '📐', price: 12, stats: { handling: 10, speed: 3 }, look: { fins: 'swept' }, fact: 'Fins that lean back slice through the air with less drag.' },
  { id: 'f-big', slot: 'fins', name: 'Big Fins', emoji: '🦈', price: 30, stats: { handling: 18 }, look: { fins: 'big' }, fact: 'Bigger fins grab more air, so the rocket turns better.' },
  { id: 'f-grid', slot: 'fins', name: 'Grid Fins', emoji: '#️⃣', price: 60, stats: { handling: 28 }, look: { fins: 'grid' }, fact: 'Real Falcon 9 boosters use waffle-shaped grid fins to steer themselves back down and land!' },
  { id: 'f-ring', slot: 'fins', name: 'Ring Fin', emoji: '⭕', price: 100, stats: { handling: 38, speed: 4 }, look: { fins: 'ring' }, needs: { earned: 100 }, fact: 'A ring around the fins makes them stronger and steadier. Some real missiles and drones use them.' },

  // noses: cutting through space
  { id: 'n-stock', slot: 'nose', name: 'Classic Nose', emoji: '🔺', price: 0, stock: true, look: {}, fact: 'A pointy nose helps a rocket push through the air.' },
  { id: 'n-needle', slot: 'nose', name: 'Needle Nose', emoji: '📍', price: 18, stats: { speed: 8 }, look: { nose: 'needle' }, fact: 'Long, skinny shapes make less drag. That is why fast jets have pointy noses.' },
  { id: 'n-shark', slot: 'nose', name: 'Shark Nose', emoji: '🦈', price: 35, stats: { speed: 10, handling: 6 }, look: { nose: 'shark' }, fact: 'Sharks are streamlined. Their shape lets water slide past them, just like air slides past a rocket.' },
  { id: 'n-dome', slot: 'nose', name: 'Heat Shield', emoji: '🛡️', price: 45, stats: { handling: 10, boost: 6 }, look: { nose: 'dome' }, fact: 'Coming back to Earth, air rubs the capsule so hard it glows hot. A heat shield keeps the astronauts safe.' },
  { id: 'n-drill', slot: 'nose', name: 'Drill Nose', emoji: '🌀', price: 75, stats: { speed: 14, handling: 6 }, look: { nose: 'drill' }, fact: 'Spinning things stay steady, like a top or a football thrown with a spiral. That is called gyroscopic stability.' },

  // wings
  { id: 'w-none', slot: 'wings', name: 'No Wings', emoji: '⭕', price: 0, stock: true, look: {}, fact: 'Most rockets have no wings, because in space there is no air to push on.' },
  { id: 'w-glider', slot: 'wings', name: 'Glider Wings', emoji: '🪁', price: 25, stats: { handling: 12 }, look: { wings: 'glider' }, fact: 'Wings make lift: air moving over the curved top pushes the wing up.' },
  { id: 'w-jet', slot: 'wings', name: 'Jet Wings', emoji: '✈️', price: 60, stats: { speed: 10, handling: 10 }, look: { wings: 'jet' }, fact: 'Fast jets have swept-back wings so they can fly faster than the speed of sound.' },
  { id: 'w-butterfly', slot: 'wings', name: 'Butterfly Wings', emoji: '🦋', price: 90, stats: { handling: 16, boost: 8 }, look: { wings: 'butterfly' }, fact: 'Butterfly wings are covered in thousands of tiny scales. The colors come from how they bounce light!' },
  { id: 'w-dragon', slot: 'wings', name: 'Dragon Wings', emoji: '🐉', price: 160, stats: { speed: 14, handling: 16, boost: 8 }, look: { wings: 'dragon' }, needs: { cup: 'star' }, fact: 'Bats fly with skin stretched between long finger bones. Dragon wings are built the same way!' },

  // stages: bigger rocket
  { id: 'fr-stock', slot: 'frame', name: 'One Stage', emoji: '1️⃣', price: 0, stock: true, look: {}, fact: 'A stage is a section of rocket with its own fuel and engine.' },
  { id: 'fr-two', slot: 'frame', name: 'Second Stage', emoji: '2️⃣', price: 50, stats: { boost: 10, speed: 6 }, look: { frame: 1 }, fact: 'Rockets drop empty stages to get lighter and go faster. The Saturn V moon rocket had three stages!' },
  { id: 'fr-mega', slot: 'frame', name: 'Mega Stage', emoji: '🏙️', price: 130, stats: { boost: 18, speed: 10 }, look: { frame: 2 }, needs: { earned: 90 }, fact: 'The biggest rockets are taller than a 30-story building. More fuel takes you farther!' },

  // trails: style only
  { id: 't-smoke', slot: 'trail', name: 'Puffy Smoke', emoji: '☁️', price: 0, stock: true, look: { trail: 'smoke' }, fact: 'The white trail behind real rockets is mostly water vapor turning into a cloud.' },
  { id: 't-rainbow', slot: 'trail', name: 'Rainbow Trail', emoji: '🌈', price: 15, look: { trail: 'rainbow' }, fact: 'White light is all the colors mixed together. A prism splits it into a rainbow.' },
  { id: 't-sparkle', slot: 'trail', name: 'Star Sparkles', emoji: '✨', price: 20, look: { trail: 'sparkle' }, fact: 'Stars twinkle because their light wiggles as it passes through our air.' },
  { id: 't-lightning', slot: 'trail', name: 'Lightning Trail', emoji: '⚡', price: 30, look: { trail: 'lightning' }, fact: 'A lightning bolt is five times hotter than the surface of the Sun!' },
  { id: 't-comet', slot: 'trail', name: 'Comet Tail', emoji: '☄️', price: 45, look: { trail: 'comet' }, fact: 'A comet’s tail always points away from the Sun, because sunlight and solar wind push it.' },
  { id: 't-gold', slot: 'trail', name: 'Golden Glitter', emoji: '🏆', price: 0, look: { trail: 'sparkle', flame: '#ffd23f' }, needs: { cup: 'galaxy' }, fact: 'Only Galaxy Grand Prix champions fly with golden glitter.' },

  // paint finish
  { id: 'p-gloss', slot: 'finish', name: 'Candy Gloss', emoji: '🍬', price: 0, stock: true, look: { finish: 'gloss' }, fact: 'Shiny paint reflects light like a mirror. Matte paint scatters it.' },
  { id: 'p-metal', slot: 'finish', name: 'Metallic', emoji: '🔩', price: 15, look: { finish: 'metal' }, fact: 'Metal flake paint has tiny bits of metal that sparkle in the light.' },
  { id: 'p-chrome', slot: 'finish', name: 'Mirror Chrome', emoji: '🪞', price: 35, look: { finish: 'chrome' }, fact: 'Spacecraft are often wrapped in shiny foil to bounce away the Sun’s heat.' },
  { id: 'p-glow', slot: 'finish', name: 'Neon Glow', emoji: '💡', price: 50, look: { finish: 'glow' }, fact: 'Glow-in-the-dark paint soaks up light energy and lets it out slowly.' },

  // decals
  { id: 'd-none', slot: 'decal', name: 'Clean', emoji: '⬜', price: 0, stock: true, look: { decal: 'none' }, fact: 'Real rockets are often plain white. White paint keeps the fuel inside cool.' },
  { id: 'd-stripes', slot: 'decal', name: 'Racing Stripes', emoji: '🏁', price: 8, look: { decal: 'stripes' }, fact: 'Racing stripes started on race cars so fans could tell them apart.' },
  { id: 'd-flames', slot: 'decal', name: 'Hot Flames', emoji: '🔥', price: 12, look: { decal: 'flames' }, fact: 'The hottest part of a flame is blue, not orange!' },
  { id: 'd-bolt', slot: 'decal', name: 'Lightning Bolt', emoji: '⚡', price: 12, look: { decal: 'bolt' }, fact: 'Lightning is a giant spark of static electricity jumping between clouds and the ground.' },
  { id: 'd-stars', slot: 'decal', name: 'Star Field', emoji: '⭐', price: 12, look: { decal: 'stars' }, fact: 'There are more stars in space than grains of sand on all of Earth’s beaches.' },
  { id: 'd-checker', slot: 'decal', name: 'Checker Flag', emoji: '🏁', price: 15, look: { decal: 'checker' }, fact: 'The checkered flag means you finished the race!' },
];
export const partById = (id?: string) => PARTS.find((x) => x.id === id);
export const stockFor = (slot: Slot) => PARTS.find((x) => x.slot === slot && x.stock)!;

export const PAINT = ['#ffffff', '#ff5fa2', '#ff5f5f', '#ff7a3d', '#ffb23f', '#ffd23f', '#7bdc5a', '#3ee0b5', '#46c2ff', '#1f5fd6', '#7c4dff', '#b07cff', '#2b1a4a', '#5a6b9a', '#c4e9ff', '#ff9ad0'];

// every rocket starts with its own stats; rare rockets are a little better
const BASE: Record<RocketSpec['shape'], Stats> = {
  classic: { speed: 30, accel: 30, handling: 35, boost: 20 },
  bottle: { speed: 26, accel: 40, handling: 32, boost: 16 },
  chunky: { speed: 34, accel: 26, handling: 26, boost: 30 },
  saucer: { speed: 28, accel: 30, handling: 48, boost: 20 },
};

// ---------------- the cups ----------------
export type CupId = 'rookie' | 'star' | 'galaxy';
export type Cup = { id: CupId; name: string; emoji: string; blurb: string; laps: number; rivalSpeed: [number, number]; prize: number[]; firstWin: number; trophy: string; needs?: CupId; color: string };
export const CUPS: Cup[] = [
  { id: 'rookie', name: 'Rookie Cup', emoji: '🥉', color: '#ff9b5a', blurb: 'Your first race! Any rocket can win this one.', laps: 2, rivalSpeed: [25, 30.5], prize: [6, 4, 3, 2, 1, 1], firstWin: 15, trophy: 'trophy-rookie' },
  { id: 'star', name: 'Star Cup', emoji: '🥈', color: '#c4d4ff', blurb: 'Faster rivals. You will want some upgrades from the Garage.', laps: 2, rivalSpeed: [32, 37.5], prize: [9, 6, 4, 2, 1, 1], firstWin: 25, trophy: 'trophy-star', needs: 'rookie' },
  { id: 'galaxy', name: 'Galaxy Grand Prix', emoji: '🥇', color: '#ffd23f', blurb: 'The fastest pilots in the galaxy. Only a fully upgraded rocket can win!', laps: 3, rivalSpeed: [39, 45], prize: [12, 8, 5, 3, 2, 1], firstWin: 40, trophy: 'trophy-galaxy', needs: 'star' },
];
export const cupById = (id: string) => CUPS.find((c) => c.id === id) || CUPS[0];

// ---------------- reading a kid's garage ----------------
export const ownsPart = (p: Progress, id: string) => !!partById(id)?.stock || (p.parts || []).includes(id);
export const fitted = (p: Progress, slot: Slot) => partById(p.fit?.[slot]) || stockFor(slot);
export function partLocked(p: Progress, part: Part): string | null {
  const n = part.needs; if (!n) return null;
  if (n.earned && p.stars < n.earned) return `Earn ${n.earned} Science Coins`;
  if (n.cup && !(p.cups || []).includes(n.cup)) return `Win the ${cupById(n.cup).name}`;
  if (n.golden && goldenStars(p) < n.golden) return `Find ${n.golden} golden stars`;
  return null;
}

export function statsFor(spec: RocketSpec, fit: Partial<Record<Slot, string>> | undefined, swap?: Part): Stats {
  const s = { ...BASE[spec.shape] };
  if (spec.rare) (Object.keys(s) as (keyof Stats)[]).forEach((k) => { s[k] += 6; });
  for (const sl of SLOTS) {
    const part = swap && swap.slot === sl.id ? swap : partById(fit?.[sl.id]);
    if (part?.stats) (Object.keys(part.stats) as (keyof Stats)[]).forEach((k) => { s[k] += part.stats![k] || 0; });
  }
  (Object.keys(s) as (keyof Stats)[]).forEach((k) => { s[k] = Math.min(100, Math.round(s[k])); });
  return s;
}
// one number like a race game's "performance rating"
export const powerRating = (s: Stats) => Math.round(s.speed * 3 + s.accel * 2 + s.handling * 2 + s.boost * 2);

export function modsFor(fit: Partial<Record<Slot, string>> | undefined, paint?: Progress['paint'], num?: number): Mods {
  const m: Mods = { ...STOCK_MODS };
  for (const sl of SLOTS) { const part = partById(fit?.[sl.id]); if (part) Object.assign(m, part.look); }
  if (paint && Object.values(paint).some(Boolean)) m.colors = { ...paint };
  if (num) m.num = num;
  return m;
}

// what the race uses: turns 0-100 stats into real flying numbers
export function flight(s: Stats) {
  return {
    top: 20 + s.speed * 0.3, // units a second, 29 stock to 50 maxed
    accel: 5 + s.accel * 0.22,
    steer: 3 + s.handling * 0.08,
    bump: 0.42 + s.handling * 0.0035, // how much speed you keep when you hit a space rock
    tank: 1.2 + s.boost * 0.042, // seconds of turbo
  };
}

// ---------------- rival racers (computer pilots for now; real friends when multiplayer arrives) ----------------
export type Rival = { name: string; rocket: string; color: string; fit: Record<CupId, Partial<Record<Slot, string>>> };
export const RIVALS: Rival[] = [
  { name: 'Zippy Zara', rocket: 'bubblegum', color: '#ff9ad0', fit: { rookie: {}, star: { engine: 'e-twin', booster: 'b-soda', trail: 't-rainbow' }, galaxy: { engine: 'e-plasma', booster: 'b-quad', wings: 'w-butterfly', trail: 't-rainbow', decal: 'd-stars' } } },
  { name: 'Robo Rex', rocket: 'dino', color: '#7bdc5a', fit: { rookie: { fins: 'f-swept' }, star: { engine: 'e-fizz', fins: 'f-big', nose: 'n-shark' }, galaxy: { engine: 'e-star', fins: 'f-grid', nose: 'n-shark', wings: 'w-dragon', frame: 'fr-two', trail: 't-lightning' } } },
  { name: 'Luna Loop', rocket: 'crystal', color: '#b07cff', fit: { rookie: {}, star: { engine: 'e-ion', wings: 'w-glider', trail: 't-sparkle' }, galaxy: { engine: 'e-ion', booster: 'b-hyper', wings: 'w-jet', fins: 'f-ring', trail: 't-sparkle', finish: 'p-chrome' } } },
  { name: 'Turbo Theo', rocket: 'comet', color: '#46c2ff', fit: { rookie: { nose: 'n-needle' }, star: { engine: 'e-twin', nose: 'n-needle', decal: 'd-stripes' }, galaxy: { engine: 'e-plasma', nose: 'n-drill', booster: 'b-twin', frame: 'fr-mega', decal: 'd-flames', trail: 't-comet' } } },
  { name: 'Nova Bot', rocket: 'storm', color: '#ffd23f', fit: { rookie: { booster: 'b-soda' }, star: { booster: 'b-twin', fins: 'f-swept', decal: 'd-bolt' }, galaxy: { engine: 'e-star', booster: 'b-quad', nose: 'n-needle', wings: 'w-jet', decal: 'd-bolt', trail: 't-lightning', finish: 'p-metal' } } },
];
// what a rival's top speed means as a power rating, so kids can compare
export const ratingForTop = (top: number) => Math.round(((top - 20) / 0.3) * 9 * 0.95);
