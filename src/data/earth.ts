// Earth's cities: four real cities around the little planet, joined by roads you can drive on.
// Plain data and plain math (no 3D engine): three/EarthCities.tsx draws it, Terrain.tsx flattens the ground
// under it, Town.tsx makes it solid, and the town screen shows the "Now entering…" notices and the shops.
// Positions are degrees on the town planet: polar 0 is Violet Town's landing pad, homes are at 40.

export type CityId = 'la' | 'nyc' | 'london' | 'tokyo';
export type BizKind = 'gas' | 'diner' | 'cinema';
export type CityLot = {
  k: 'tower' | 'shop' | BizKind | 'landmark';
  x: number; z: number; // where it stands: x along the main avenue, z toward Violet Town (north)
  w: number; d: number; h: number; // footprint and height
  c: string; c2?: string; // wall and trim colors
  face: 'n' | 's' | 'e' | 'w'; // which way the front door looks (toward the nearest road)
  name?: string; emoji?: string;
  look?: 'glass' | 'brick' | 'spire' | 'pagoda' | 'clock' | 'dome' | 'statue' | 'tokyotower' | 'wheel';
};
export type Billboard = { x: number; z: number; face: 'n' | 's' | 'e' | 'w' };
export type City = {
  id: CityId; name: string; emoji: string; az: number; country: string;
  hello: string; // what pops up when you drive in
  facts: string[]; // one shows each visit
  ground: string; trees: 'palm' | 'round' | 'blossom' | 'plane';
  lots: CityLot[];
};

export const TR_EARTH = 26; // the town planet's radius (same as three/Town TR)
export const CITY_POLAR = 110; // the cities sit on the far side of the planet, along the Ring Road
export const BELT_POLAR = 47; // the Beltway goes all the way around Violet Town, just past the homes
export const HIGHWAYS = [0, 90, 180, 270]; // one highway from the Beltway to each city
export const ROAD_HALF = 1.3; // half a road's width (world units)
export const CITY_R = 11; // how far a city reaches from its center

// the same four quadrants in every city: [x, z] of each building lot (the roads run along x = 0 and z = 0)
const Q = (sx: number, sz: number) => [[4.6 * sx, 4.6 * sz], [8.3 * sx, 4.2 * sz], [4.2 * sx, 8.3 * sz]] as [number, number][];
// a door looks at the nearest road: the avenue (z = 0) or the cross street (x = 0)
const faceOf = (x: number, z: number): CityLot['face'] => (Math.abs(z) <= Math.abs(x) ? (z > 0 ? 's' : 'n') : x > 0 ? 'w' : 'e');
const lot = (x: number, z: number, o: Omit<CityLot, 'x' | 'z' | 'face'> & { face?: CityLot['face'] }): CityLot => ({ face: faceOf(x, z), ...o, x, z });
const tower = (x: number, z: number, h: number, c: string, look: CityLot['look'] = 'glass', c2?: string) => lot(x, z, { k: 'tower', w: 2.8, d: 2.8, h, c, c2, look });
const [NE, NW, SE, SW] = [Q(1, 1), Q(-1, 1), Q(1, -1), Q(-1, -1)];

export const CITIES: City[] = [
  {
    id: 'la', name: 'Los Angeles', emoji: '🌴', az: 0, country: 'USA',
    hello: 'Sunny Los Angeles, home of movies and the Mars rovers!',
    facts: [
      'NASA’s Jet Propulsion Laboratory, near Los Angeles, built the Mars rovers Curiosity and Perseverance.',
      'At Griffith Observatory in Los Angeles, millions of people have looked through a big telescope for free.',
      'Los Angeles gets about 284 sunny days a year!',
    ],
    ground: '#e9dcc0', trees: 'palm',
    lots: [
      lot(NE[0][0], NE[0][1], { k: 'cinema', w: 3.2, d: 2.8, h: 2.6, c: '#ff5f7a', c2: '#ffd23f', name: 'Hollywood Cinema', emoji: '🎬' }),
      lot(NE[1][0], NE[1][1], { k: 'shop', w: 2.6, d: 2.4, h: 1.8, c: '#ffe08a', c2: '#ff7a3d', name: 'Surf Shop', emoji: '🏄' }),
      tower(NE[2][0], NE[2][1], 5.5, '#bfe8ff'),
      lot(NW[0][0], NW[0][1], { k: 'landmark', w: 3.4, d: 3.4, h: 3.2, c: '#f4f1e6', c2: '#3a4a5a', name: 'Griffith Observatory', emoji: '🔭', look: 'dome' }),
      tower(NW[1][0], NW[1][1], 4.2, '#ffd6e8'),
      lot(NW[2][0], NW[2][1], { k: 'diner', w: 3.0, d: 2.6, h: 2.0, c: '#46c2ff', c2: '#ff5fa2', name: 'Sunset Diner', emoji: '🍔' }),
      lot(SE[0][0], SE[0][1], { k: 'gas', w: 2.8, d: 2.4, h: 1.9, c: '#ffffff', c2: '#2f9e57', name: 'Pacific Gas & Go', emoji: '⛽' }),
      tower(SE[1][0], SE[1][1], 6.5, '#9fd8ff', 'glass', '#ffffff'),
      tower(SE[2][0], SE[2][1], 3.6, '#ffcf9e', 'brick'),
      tower(SW[0][0], SW[0][1], 7.5, '#7fc4ff', 'spire'),
      lot(SW[1][0], SW[1][1], { k: 'shop', w: 2.6, d: 2.4, h: 1.8, c: '#c9f7d0', c2: '#2f9e57', name: 'Taco Truck Plaza', emoji: '🌮' }),
      tower(SW[2][0], SW[2][1], 4.8, '#e8e4ff'),
    ],
  },
  {
    id: 'nyc', name: 'New York City', emoji: '🗽', az: 90, country: 'USA',
    hello: 'The Big Apple! Skyscrapers as far as you can see.',
    facts: [
      'New York City has about 8 million people, more than any other city in the United States.',
      'The Statue of Liberty is green because its copper skin slowly reacted with the air and rain.',
      'The Empire State Building gets hit by lightning about 20 times a year. Its lightning rod keeps it safe!',
    ],
    ground: '#d9d9e3', trees: 'round',
    lots: [
      tower(NE[0][0], NE[0][1], 9, '#cfd8e8', 'spire', '#7c8aa6'),
      lot(NE[1][0], NE[1][1], { k: 'diner', w: 2.8, d: 2.4, h: 2.0, c: '#ff4d5a', c2: '#ffffff', name: 'Big Apple Pizza', emoji: '🍕' }),
      tower(NE[2][0], NE[2][1], 7, '#a7c4e8', 'glass'),
      tower(NW[0][0], NW[0][1], 6, '#c98a6a', 'brick', '#7a4a3a'),
      tower(NW[1][0], NW[1][1], 8, '#9fb8d8', 'glass'),
      lot(NW[2][0], NW[2][1], { k: 'cinema', w: 3.2, d: 2.8, h: 2.8, c: '#7c4dff', c2: '#ffd23f', name: 'Broadway Movie Palace', emoji: '🎭' }),
      lot(SE[0][0], SE[0][1], { k: 'gas', w: 2.8, d: 2.4, h: 1.9, c: '#ffffff', c2: '#1f5fd6', name: 'Empire Gas & Go', emoji: '⛽' }),
      tower(SE[1][0], SE[1][1], 6.5, '#b0b8c8', 'brick', '#5a6070'),
      tower(SE[2][0], SE[2][1], 10, '#d8e2f0', 'glass', '#ffffff'),
      lot(SW[0][0], SW[0][1], { k: 'landmark', w: 3.0, d: 3.0, h: 5.2, c: '#5fc9a8', c2: '#9a8a6a', name: 'Statue of Liberty', emoji: '🗽', look: 'statue' }),
      tower(SW[1][0], SW[1][1], 5.5, '#e0c0a0', 'brick'),
      lot(SW[2][0], SW[2][1], { k: 'shop', w: 2.6, d: 2.4, h: 1.8, c: '#ffe680', c2: '#222222', name: 'Taxi Stand', emoji: '🚕' }),
    ],
  },
  {
    id: 'london', name: 'London', emoji: '🎡', az: 180, country: 'UK',
    hello: 'Cheerio! Welcome to London, by the River Thames.',
    facts: [
      'Big Ben is really the name of the giant bell inside London’s clock tower. It weighs about 13.7 tonnes!',
      'Greenwich, in London, is where the Prime Meridian runs: the line of 0° longitude.',
      'London’s Underground opened in 1863. It was the world’s first underground railway!',
    ],
    ground: '#d8d2c6', trees: 'plane',
    lots: [
      lot(NE[0][0], NE[0][1], { k: 'landmark', w: 2.4, d: 2.4, h: 8, c: '#d9b56a', c2: '#2f5a3a', name: 'Big Ben', emoji: '🕰️', look: 'clock' }),
      tower(NE[1][0], NE[1][1], 4, '#c9a27a', 'brick', '#ffffff'),
      lot(NE[2][0], NE[2][1], { k: 'diner', w: 3.0, d: 2.6, h: 2.0, c: '#1f3a8a', c2: '#ffd23f', name: 'Fish & Chips Café', emoji: '🐟' }),
      lot(NW[0][0], NW[0][1], { k: 'cinema', w: 3.2, d: 2.8, h: 2.6, c: '#c8102e', c2: '#ffffff', name: 'West End Pictures', emoji: '🎬' }),
      tower(NW[1][0], NW[1][1], 6.5, '#8fd0ff', 'glass'),
      tower(NW[2][0], NW[2][1], 3.6, '#e6d3b0', 'brick'),
      tower(SE[0][0], SE[0][1], 7.5, '#9ad0e8', 'spire'),
      lot(SE[1][0], SE[1][1], { k: 'gas', w: 2.8, d: 2.4, h: 1.9, c: '#ffffff', c2: '#c8102e', name: 'Thames Petrol', emoji: '⛽' }),
      lot(SE[2][0], SE[2][1], { k: 'shop', w: 2.4, d: 2.2, h: 1.7, c: '#c8102e', c2: '#ffd23f', name: 'Tea Shop', emoji: '🫖' }),
      lot(SW[0][0], SW[0][1], { k: 'landmark', w: 3.4, d: 2.0, h: 6.6, c: '#ffffff', c2: '#46c2ff', name: 'London Eye', emoji: '🎡', look: 'wheel' }),
      tower(SW[1][0], SW[1][1], 4.5, '#b8a088', 'brick'),
      tower(SW[2][0], SW[2][1], 5, '#d0e4ff', 'glass'),
    ],
  },
  {
    id: 'tokyo', name: 'Tokyo', emoji: '🗼', az: 270, country: 'Japan',
    hello: 'Konnichiwa! Welcome to Tokyo, the biggest city on Earth.',
    facts: [
      'Tokyo is the biggest city area in the world, with about 37 million people.',
      'Tokyo Tower is 333 meters tall. It’s painted orange and white so airplanes can see it.',
      'Japan’s bullet trains can go faster than 300 km/h!',
    ],
    ground: '#e4e0ec', trees: 'blossom',
    lots: [
      tower(NE[0][0], NE[0][1], 8, '#b8c8ff', 'glass', '#ff5fa2'),
      lot(NE[1][0], NE[1][1], { k: 'gas', w: 2.8, d: 2.4, h: 1.9, c: '#ffffff', c2: '#ff7a3d', name: 'Shinkansen Stop', emoji: '⛽' }),
      lot(NE[2][0], NE[2][1], { k: 'shop', w: 2.6, d: 2.4, h: 1.9, c: '#ffd6e8', c2: '#ff5fa2', name: 'Anime Arcade', emoji: '🕹️' }),
      lot(NW[0][0], NW[0][1], { k: 'diner', w: 3.0, d: 2.6, h: 2.0, c: '#fff1dc', c2: '#e8452c', name: 'Ramen Rocket', emoji: '🍜' }),
      tower(NW[1][0], NW[1][1], 6.5, '#ffb3d1', 'glass'),
      lot(NW[2][0], NW[2][1], { k: 'landmark', w: 3.0, d: 3.0, h: 3.6, c: '#e8452c', c2: '#2a2a3a', name: 'Temple Gate', emoji: '⛩️', look: 'pagoda' }),
      lot(SE[0][0], SE[0][1], { k: 'landmark', w: 3.0, d: 3.0, h: 10, c: '#ff5a1f', c2: '#ffffff', name: 'Tokyo Tower', emoji: '🗼', look: 'tokyotower' }),
      tower(SE[1][0], SE[1][1], 7, '#a0e8ff', 'glass', '#3ee0b5'),
      tower(SE[2][0], SE[2][1], 5, '#e8e4ff', 'glass'),
      lot(SW[0][0], SW[0][1], { k: 'cinema', w: 3.2, d: 2.8, h: 2.6, c: '#22183a', c2: '#3ee0b5', name: 'Shibuya Cinema', emoji: '🎬' }),
      tower(SW[1][0], SW[1][1], 9, '#c0d0ff', 'spire'),
      tower(SW[2][0], SW[2][1], 4.2, '#ffe8a0', 'glass'),
    ],
  },
];
export const cityById = (id: string) => CITIES.find((c) => c.id === id);

// fun science billboards along the roads (never ads: this is a kids' game)
export const BILLBOARD_SPOTS: Billboard[] = [{ x: 9.6, z: 1.9, face: 'w' }, { x: -9.6, z: -1.9, face: 'e' }];
export const BILLBOARDS: { emoji: string; text: string }[] = [
  { emoji: '☀️', text: 'Sunlight takes 8 minutes to reach Earth!' },
  { emoji: '🌕', text: 'The Moon moves 3.8 cm farther away every year.' },
  { emoji: '🪐', text: 'Saturn would float in a giant bathtub!' },
  { emoji: '🎢', text: 'Visit Starland Park on Ceres!' },
  { emoji: '🤖', text: 'BattleBots Arena: build a bot on Mars!' },
  { emoji: '🌊', text: 'Earth is the only planet with oceans on top.' },
  { emoji: '⚡', text: 'Lightning is 5 times hotter than the Sun’s surface!' },
  { emoji: '🛰️', text: 'The ISS circles Earth every 90 minutes.' },
  { emoji: '🐙', text: 'An octopus has three hearts!' },
  { emoji: '💧', text: 'Most of your body is water.' },
  { emoji: '🦕', text: 'Birds are living dinosaurs!' },
  { emoji: '🚀', text: 'Fly to every planet. Collect them all!' },
];
/** today's billboard for a spot (they change every day) */
export const billboardFor = (i: number, day: number) => BILLBOARDS[(day * 5 + i * 7) % BILLBOARDS.length];

// ------------------------------------------------------------------ the math (all on the unit sphere)
type V3 = { x: number; y: number; z: number };
const D = Math.PI / 180;
export const dirAt = (polarDeg: number, azDeg: number): [number, number, number] => {
  const p = polarDeg * D, a = azDeg * D; return [Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)];
};
/** a city's local frame: center, east (along the avenue) and north (toward Violet Town) */
export function cityFrame(c: City) {
  const p = CITY_POLAR * D, a = c.az * D;
  const n = dirAt(CITY_POLAR, c.az);
  const e: [number, number, number] = [-Math.sin(a), 0, Math.cos(a)];
  const t: [number, number, number] = [-Math.cos(p) * Math.cos(a), Math.sin(p), -Math.cos(p) * Math.sin(a)];
  return { n, e, t };
}
/** a spot in a city (x east, z north, in world units) as a direction from the planet's center */
export function cityDir(c: City, x: number, z: number): [number, number, number] {
  const { n, e, t } = cityFrame(c), k = 1 / TR_EARTH;
  const v = [n[0] + (e[0] * x + t[0] * z) * k, n[1] + (e[1] * x + t[1] * z) * k, n[2] + (e[2] * x + t[2] * z) * k];
  const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l];
}
const polarOf = (n: V3) => Math.acos(Math.max(-1, Math.min(1, n.y / Math.hypot(n.x, n.y, n.z)))) / D;
const azOf = (n: V3) => { const a = Math.atan2(n.z, n.x) / D; return a < 0 ? a + 360 : a; };
const angBetween = (a: V3, b: [number, number, number]) => { const l = Math.hypot(a.x, a.y, a.z); return Math.acos(Math.max(-1, Math.min(1, (a.x * b[0] + a.y * b[1] + a.z * b[2]) / l))); };
/** how far (world units) a spot is from the middle of the nearest road */
export function roadDist(n: V3): number {
  const pol = polarOf(n), az = azOf(n), sinP = Math.sin(pol * D);
  let d = Math.min(Math.abs(pol - BELT_POLAR), Math.abs(pol - CITY_POLAR)) * D * TR_EARTH;
  if (pol > BELT_POLAR - 2 && pol < CITY_POLAR + 2) for (const h of HIGHWAYS) {
    const da = ((az - h + 540) % 360) - 180; if (Math.abs(da) > 60) continue;
    d = Math.min(d, Math.asin(Math.min(1, sinP * Math.abs(Math.sin(da * D)))) * TR_EARTH);
  }
  // the short street south out of each city
  for (const c of CITIES) { const da = ((az - c.az + 540) % 360) - 180; if (Math.abs(da) < 30 && pol > CITY_POLAR && pol < CITY_POLAR + 23) d = Math.min(d, Math.asin(Math.min(1, sinP * Math.abs(Math.sin(da * D)))) * TR_EARTH); }
  return d;
}
/** which city a spot is in (or null), and how far from its middle */
export function cityAt(n: V3, pad = 0): City | null {
  for (const c of CITIES) if (angBetween(n, dirAt(CITY_POLAR, c.az)) * TR_EARTH < CITY_R + pad) return c;
  return null;
}
export const cityDist = (n: V3) => Math.min(...CITIES.map((c) => angBetween(n, dirAt(CITY_POLAR, c.az)) * TR_EARTH));
/** 0 where the ground must be flat and dry (roads and cities), 1 out in the wild */
export function earthWild(n: V3): number {
  const s = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  return s(ROAD_HALF + 0.8, ROAD_HALF + 3.2, roadDist(n)) * s(CITY_R + 0.5, CITY_R + 3.5, cityDist(n));
}
/** keep trees and decorations off the roads and out of the cities */
export const earthBusy = (n: V3, margin = 1.5) => roadDist(n) < ROAD_HALF + margin || cityDist(n) < CITY_R + margin;

// ------------------------------------------------------------------ doors and solid buildings
const FACE_V: Record<CityLot['face'], [number, number]> = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] };
export type CityDoor = { city: City; lot: CityLot; i: number; door: [number, number, number]; out: [number, number, number]; center: [number, number, number] };
let doorsCache: CityDoor[] | null = null;
/** every building with a door on Earth: shops, the gas stations, diners and movie theaters, and landmarks */
export function cityDoors(): CityDoor[] {
  if (doorsCache) return doorsCache;
  doorsCache = CITIES.flatMap((city) => city.lots.map((lot, i) => ({ lot, i })).filter(({ lot }) => lot.k !== 'tower').map(({ lot, i }) => {
    const [fx, fz] = FACE_V[lot.face], dd = lot.d / 2;
    return { city, lot, i, center: cityDir(city, lot.x, lot.z), door: cityDir(city, lot.x + fx * (dd + 0.5), lot.z + fz * (dd + 0.5)), out: cityDir(city, lot.x + fx * (dd + 2.6), lot.z + fz * (dd + 2.6)) };
  }));
  return doorsCache;
}
/** round "keep out" spots for every building (direction + radius in world units) */
export function cityBlocks(): { n: [number, number, number]; r: number; h: number }[] {
  return CITIES.flatMap((city) => city.lots.map((lot) => ({ n: cityDir(city, lot.x, lot.z), r: lot.look === 'wheel' ? 1.2 : Math.max(lot.w, lot.d) * 0.55, h: lot.h })));
}
/** the businesses you can buy on Earth (one gas station, diner and movie theater in each city) */
export const bizId = (city: CityId, k: BizKind) => `${city}-${k}`;
