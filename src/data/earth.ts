// Earth: Violet Island at the top (where you land), the seven real continents around it with oceans in between,
// one big city on each (two in North America), and roads you can drive on. You cross the oceans by boat or plane.
// Plain data and plain math (no 3D engine): three/EarthCities.tsx draws it, Terrain.tsx flattens the ground
// under it, Town.tsx makes it solid, and the town screen shows the "Now entering…" notices and the shops.
// Positions are degrees on the town planet: polar 0 is Violet Town's landing pad, homes are at 40.

export type CityId = 'la' | 'nyc' | 'london' | 'tokyo' | 'rio' | 'cairo' | 'sydney' | 'antarctica';
export type ContinentId = 'na' | 'sa' | 'eu' | 'af' | 'as' | 'oc' | 'an';
export type BizKind = 'gas' | 'diner' | 'cinema';
export type CityLot = {
  k: 'tower' | 'shop' | BizKind | 'landmark';
  x: number; z: number; // where it stands: x along the main avenue, z toward Violet Town (north)
  w: number; d: number; h: number; // footprint and height
  c: string; c2?: string; // wall and trim colors
  face: 'n' | 's' | 'e' | 'w'; // which way the front door looks (toward the nearest road)
  name?: string; emoji?: string;
  look?: 'glass' | 'brick' | 'spire' | 'pagoda' | 'clock' | 'dome' | 'statue' | 'tokyotower' | 'wheel' | 'christ' | 'pyramid' | 'opera' | 'station';
};
export type Billboard = { x: number; z: number; face: 'n' | 's' | 'e' | 'w' };
export type City = {
  id: CityId; name: string; emoji: string; az: number; country: string;
  polar: number; r: number; // where it sits (degrees) and how far it reaches (world units)
  continent: ContinentId; harbor: 'n' | 's' | 'e' | 'w'; // which way the harbor pier points (toward the sea)
  streets?: boolean; // its own crossing streets (the northern cities sit on the Ring Road and a highway instead)
  hello: string; // what pops up when you drive in
  facts: string[]; // one shows each visit
  ground: string; trees: 'palm' | 'round' | 'blossom' | 'plane' | 'acacia' | 'gum' | 'none';
  lots: CityLot[];
};

export const TR_EARTH = 26; // the town planet's radius (same as three/Town TR)
export const CITY_POLAR = 100; // the northern cities sit on the Ring Road (North America and Eurasia)
export const BELT_POLAR = 47; // the Beltway goes all the way around Violet Town, just past the homes
export const HIGHWAYS = [0, 80, 155, 252]; // a highway (a long bridge over the Arctic sea) from the Beltway to each northern city
export const RING_ARCS: [number, number][] = [[0, 80], [155, 252]]; // the Ring Road: across North America, and across Europe and Asia (oceans in between)
export const ROAD_HALF = 1.3; // half a road's width (world units)
export const WATER_H = -0.14; // the sea's surface (height above the planet's ground level)
export const CITY_R = 11; // how far a big city reaches from its center (the southern ones are smaller)

// the same four quadrants in every city: [x, z] of each building lot (the roads run along x = 0 and z = 0)
const Q = (sx: number, sz: number) => [[4.6 * sx, 4.6 * sz], [8.3 * sx, 4.2 * sz], [4.2 * sx, 8.3 * sz]] as [number, number][];
// a door looks at the nearest road: the avenue (z = 0) or the cross street (x = 0)
const faceOf = (x: number, z: number): CityLot['face'] => (Math.abs(z) <= Math.abs(x) ? (z > 0 ? 's' : 'n') : x > 0 ? 'w' : 'e');
const lot = (x: number, z: number, o: Omit<CityLot, 'x' | 'z' | 'face'> & { face?: CityLot['face'] }): CityLot => ({ face: faceOf(x, z), ...o, x, z });
const tower = (x: number, z: number, h: number, c: string, look: CityLot['look'] = 'glass', c2?: string) => lot(x, z, { k: 'tower', w: 2.8, d: 2.8, h, c, c2, look });
const [NE, NW, SE, SW] = [Q(1, 1), Q(-1, 1), Q(1, -1), Q(-1, -1)];

export const CITIES: City[] = [
  {
    id: 'la', name: 'Los Angeles', emoji: '🌴', az: 0, polar: CITY_POLAR, r: CITY_R, continent: 'na', harbor: 's', country: 'USA',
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
    id: 'nyc', name: 'New York City', emoji: '🗽', az: 80, polar: CITY_POLAR, r: CITY_R, continent: 'na', harbor: 's', country: 'USA',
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
    id: 'london', name: 'London', emoji: '🎡', az: 155, polar: CITY_POLAR, r: CITY_R, continent: 'eu', harbor: 's', country: 'UK',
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
    id: 'tokyo', name: 'Tokyo', emoji: '🗼', az: 252, polar: CITY_POLAR, r: CITY_R, continent: 'as', harbor: 's', country: 'Japan',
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
  // ---- the southern continents: smaller cities, reached by boat or plane
  {
    id: 'rio', name: 'Rio de Janeiro', emoji: '🦜', az: 48, polar: 133, r: 5, continent: 'sa', harbor: 'e', streets: true, country: 'Brazil',
    hello: 'Olá! Welcome to Rio de Janeiro in South America, by the beaches and the rainforest.',
    facts: [
      'The Christ the Redeemer statue in Rio is 30 meters tall and stands on top of a mountain called Corcovado.',
      'Brazil holds most of the Amazon, the biggest rainforest on Earth.',
      'Rio’s Sugarloaf Mountain is one giant dome of granite rock that rises straight out of the sea.',
    ],
    ground: '#f1e3bd', trees: 'palm',
    lots: [
      lot(-3.2, 3.2, { k: 'landmark', w: 2.4, d: 2.4, h: 4.6, c: '#f4f1e6', c2: '#7a8a6a', name: 'Christ the Redeemer', emoji: '🗿', look: 'christ' }),
      lot(3.2, 3.2, { k: 'diner', w: 2.6, d: 2.2, h: 1.9, c: '#3ee0b5', c2: '#ffd23f', name: 'Açaí Beach Café', emoji: '🥥' }),
      lot(3.2, -3.2, { k: 'gas', w: 2.6, d: 2.2, h: 1.8, c: '#ffffff', c2: '#2f9e57', name: 'Copacabana Gas', emoji: '⛽' }),
      lot(-3.2, -3.2, { k: 'cinema', w: 2.8, d: 2.4, h: 2.3, c: '#ffd23f', c2: '#2f9e57', name: 'Carnival Cinema', emoji: '🎭' }),
    ],
  },
  {
    id: 'cairo', name: 'Cairo', emoji: '🐪', az: 195, polar: 131, r: 5, continent: 'af', harbor: 'e', streets: true, country: 'Egypt',
    hello: 'Ahlan! Welcome to Cairo in Africa, on the River Nile, next to the pyramids.',
    facts: [
      'The Great Pyramid of Giza was the tallest building in the world for about 3,800 years!',
      'The Nile, which flows through Cairo, is one of the longest rivers on Earth: about 6,650 km.',
      'Africa has 54 countries, more than any other continent.',
    ],
    ground: '#ecd9a6', trees: 'palm',
    lots: [
      lot(-3.2, 3.2, { k: 'landmark', w: 3.0, d: 3.0, h: 3.0, c: '#e8c77a', c2: '#c9a24f', name: 'Pyramids of Giza', emoji: '🔺', look: 'pyramid' }),
      lot(3.2, 3.2, { k: 'diner', w: 2.6, d: 2.2, h: 1.9, c: '#ffffff', c2: '#c8102e', name: 'Koshari Corner', emoji: '🍲' }),
      lot(3.2, -3.2, { k: 'gas', w: 2.6, d: 2.2, h: 1.8, c: '#ffffff', c2: '#1f5fd6', name: 'Nile Gas & Go', emoji: '⛽' }),
      lot(-3.2, -3.2, { k: 'cinema', w: 2.8, d: 2.4, h: 2.3, c: '#1f3a8a', c2: '#ffd23f', name: 'Pharaoh Pictures', emoji: '🎬' }),
    ],
  },
  {
    id: 'sydney', name: 'Sydney', emoji: '🐨', az: 313, polar: 135, r: 5, continent: 'oc', harbor: 'e', streets: true, country: 'Australia',
    hello: 'G’day! Welcome to Sydney in Australia, by the harbour and the Opera House.',
    facts: [
      'The Sydney Opera House roof is covered with more than one million tiles.',
      'Australia is the only continent that is also one single country.',
      'The Great Barrier Reef, off Australia’s coast, is the biggest coral reef on Earth. Astronauts can see it from space!',
    ],
    ground: '#efe2c6', trees: 'gum',
    lots: [
      lot(-3.2, 3.2, { k: 'landmark', w: 3.2, d: 2.6, h: 2.6, c: '#ffffff', c2: '#e8dcc0', name: 'Sydney Opera House', emoji: '🎶', look: 'opera' }),
      lot(3.2, 3.2, { k: 'diner', w: 2.6, d: 2.2, h: 1.9, c: '#ffd23f', c2: '#2f9e57', name: 'Aussie Pie Shop', emoji: '🥧' }),
      lot(3.2, -3.2, { k: 'gas', w: 2.6, d: 2.2, h: 1.8, c: '#ffffff', c2: '#ff7a3d', name: 'Harbour Fuel', emoji: '⛽' }),
      lot(-3.2, -3.2, { k: 'cinema', w: 2.8, d: 2.4, h: 2.3, c: '#46c2ff', c2: '#ffffff', name: 'Bondi Cinema', emoji: '🎬' }),
    ],
  },
  {
    id: 'antarctica', name: 'Antarctic Research Station', emoji: '🐧', az: 0, polar: 173.5, r: 3, continent: 'an', harbor: 'n', streets: true, country: 'Antarctica',
    hello: 'Brrr! Welcome to Antarctica. Nobody lives here for good: only scientists, and lots of penguins.',
    facts: [
      'No country owns Antarctica. Since 1959, countries have shared it for peace and science.',
      'The coldest temperature ever measured on Earth was −89.2 °C, at Vostok Station in Antarctica.',
      'Antarctica holds about 70% of all the fresh water on Earth, frozen as ice.',
    ],
    ground: '#eef6ff', trees: 'none',
    lots: [
      lot(-2.1, 2.1, { k: 'landmark', w: 2.0, d: 1.8, h: 2.0, c: '#ff7a1a', c2: '#ffffff', name: 'Science Base', emoji: '🔬', look: 'station' }),
      lot(2.1, 2.1, { k: 'diner', w: 1.9, d: 1.7, h: 1.7, c: '#e8452c', c2: '#ffffff', name: 'Station Mess Hall', emoji: '🍲' }),
      lot(2.1, -2.1, { k: 'gas', w: 1.9, d: 1.7, h: 1.7, c: '#ffffff', c2: '#46c2ff', name: 'Ice Runway Fuel', emoji: '⛽' }),
      lot(-2.1, -2.1, { k: 'shop', w: 1.9, d: 1.7, h: 1.6, c: '#c8102e', c2: '#ffffff', name: 'Penguin Post Office', emoji: '📮' }),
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
type Spot = { polar: number; az: number };
const D = Math.PI / 180;
export const dirAt = (polarDeg: number, azDeg: number): [number, number, number] => {
  const p = polarDeg * D, a = azDeg * D; return [Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)];
};
/** a city's local frame: center, east (along the avenue) and north (toward Violet Town) */
export function cityFrame(c: Spot) {
  const p = c.polar * D, a = c.az * D;
  const n = dirAt(c.polar, c.az);
  const e: [number, number, number] = [-Math.sin(a), 0, Math.cos(a)];
  const t: [number, number, number] = [-Math.cos(p) * Math.cos(a), Math.sin(p), -Math.cos(p) * Math.sin(a)];
  return { n, e, t };
}
/** a spot in a city (x east, z north, in world units) as a direction from the planet's center */
export function cityDir(c: Spot, x: number, z: number): [number, number, number] {
  const { n, e, t } = cityFrame(c), k = 1 / TR_EARTH;
  const v = [n[0] + (e[0] * x + t[0] * z) * k, n[1] + (e[1] * x + t[1] * z) * k, n[2] + (e[2] * x + t[2] * z) * k];
  const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l];
}
/** where a spot is in a city's own map (x east, z north, world units), or null when it's on the other side */
export function cityLocal(c: Spot, n: V3): { x: number; z: number } | null {
  const { n: c0, e, t } = cityFrame(c), l = Math.hypot(n.x, n.y, n.z) || 1, x = n.x / l, y = n.y / l, z = n.z / l;
  const along = x * c0[0] + y * c0[1] + z * c0[2]; if (along < 0.5) return null;
  return { x: ((x * e[0] + y * e[1] + z * e[2]) / along) * TR_EARTH, z: ((x * t[0] + y * t[1] + z * t[2]) / along) * TR_EARTH };
}
const polarOf = (n: V3) => Math.acos(Math.max(-1, Math.min(1, n.y / Math.hypot(n.x, n.y, n.z)))) / D;
const azOf = (n: V3) => { const a = Math.atan2(n.z, n.x) / D; return a < 0 ? a + 360 : a; };
const angBetween = (a: V3, b: [number, number, number]) => { const l = Math.hypot(a.x, a.y, a.z); return Math.acos(Math.max(-1, Math.min(1, (a.x * b[0] + a.y * b[1] + a.z * b[2]) / l))); };
const wrap = (a: number) => ((a % 360) + 360) % 360;
const inArc = (az: number, [from, to]: [number, number]) => wrap(az - from) <= wrap(to - from);
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ the continents (land) and the oceans
// Each landmass is a few round blobs (polar, az, radius in degrees). Everything else is ocean.
export type Continent = { id: ContinentId | 'home'; name: string; emoji: string; blobs: [number, number, number][]; hello: string };
export const CONTINENTS: Continent[] = [
  { id: 'home', name: 'Violet Island', emoji: '🏝️', blobs: [[0, 0, 53]], hello: 'Home sweet home: Violet Town!' },
  { id: 'na', name: 'North America', emoji: '🌎', blobs: [[100, 0, 27], [92, 40, 22], [100, 80, 27], [80, 40, 15], [116, 40, 2.6]], hello: 'North America: forests, deserts, the Rocky Mountains and the Grand Canyon.' },
  { id: 'sa', name: 'South America', emoji: '🌎', blobs: [[138, 40, 20], [148, 24, 7]], hello: 'South America: home of the Amazon rainforest and the Andes, the longest mountain range on land.' },
  { id: 'eu', name: 'Europe', emoji: '🌍', blobs: [[100, 155, 27], [95, 190, 20]], hello: 'Europe: a small continent with about 44 countries!' },
  { id: 'as', name: 'Asia', emoji: '🌏', blobs: [[100, 252, 27], [90, 222, 22], [110, 232, 12]], hello: 'Asia: the biggest continent, where more than half of all people live.' },
  { id: 'af', name: 'Africa', emoji: '🌍', blobs: [[138, 197, 20], [148, 212, 7]], hello: 'Africa: the Sahara desert, the Nile, and more kinds of big animals than anywhere else.' },
  { id: 'oc', name: 'Australia', emoji: '🦘', blobs: [[138, 305, 20], [148, 290, 7]], hello: 'Australia: kangaroos, koalas and the Great Barrier Reef.' },
  { id: 'an', name: 'Antarctica', emoji: '🐧', blobs: [[180, 0, 17.5]], hello: 'Antarctica: the coldest, windiest, iciest place on Earth.' },
];
const BLOBS = CONTINENTS.flatMap((c, ci) => c.blobs.map(([p, a, r]) => ({ ci, d: dirAt(p, a), r })));
/** how far a spot is inside land, in degrees (below 0 = out in the ocean) */
export function landSdf(n: V3): number { let best = -999; for (const b of BLOBS) { const v = b.r - angBetween(n, b.d) / D; if (v > best) best = v; } return best; }
/** which continent a spot is on (null out at sea) */
export function continentAt(n: V3): Continent | null {
  let best = 0, ci = -1; for (const b of BLOBS) { const v = b.r - angBetween(n, b.d) / D; if (v > best) { best = v; ci = b.ci; } }
  return ci < 0 ? null : CONTINENTS[ci];
}
export const continentById = (id: string) => CONTINENTS.find((c) => c.id === id);
/** what the ground is like here (deserts, ice, rainforest…); null = ordinary green land */
export function biomeAt(n: V3): 'ice' | 'desert' | 'outback' | 'jungle' | 'beach' | null {
  const s = landSdf(n); if (s < 1.2 && polarOf(n) > 54) return 'beach';
  const c = continentAt(n)?.id; if (c === 'an') return 'ice';
  const near = (p: number, a: number, r: number) => angBetween(n, dirAt(p, a)) / D < r;
  if (c === 'af' && near(126, 204, 10)) return 'desert'; // the Sahara
  if (c === 'sa' && (near(136, 24, 7) || near(146, 36, 6))) return 'jungle'; // the Amazon
  if (c === 'oc' && near(140, 296, 8)) return 'outback'; // Australia's red middle
  return null;
}
const ROAD_W = ROAD_HALF;
/** how far (world units) a spot is from the middle of the nearest road */
export function roadDist(n: V3): number {
  const pol = polarOf(n), az = azOf(n), sinP = Math.sin(pol * D);
  let d = Math.abs(pol - BELT_POLAR) * D * TR_EARTH; // the Beltway around Violet Town
  for (const arc of RING_ARCS) if (inArc(az, arc)) d = Math.min(d, Math.abs(pol - CITY_POLAR) * D * TR_EARTH); // the Ring Road
  if (pol > BELT_POLAR - 2 && pol < CITY_POLAR + 2) for (const h of HIGHWAYS) { // the highways (bridges over the Arctic sea)
    const da = ((az - h + 540) % 360) - 180; if (Math.abs(da) > 60) continue;
    d = Math.min(d, Math.asin(Math.min(1, sinP * Math.abs(Math.sin(da * D)))) * TR_EARTH);
  }
  for (const c of CITIES) { // each city's own streets, and the road down to its harbor
    const q = cityLocal(c, n); if (!q) continue;
    if (c.streets && Math.abs(q.x) < c.r + 0.5) d = Math.min(d, Math.abs(q.z));
    if (c.streets && Math.abs(q.z) < c.r + 0.5) d = Math.min(d, Math.abs(q.x));
  }
  for (const c of PORTS) { const q = cityLocal(c, n); if (!q) continue; const h = harborOf(c), [hx, hz] = h.out, along = q.x * hx + q.z * hz, side = Math.abs(q.x * hz - q.z * hx); if (along > 0 && along < h.coast) d = Math.min(d, side); }
  return d;
}
/** which city a spot is in (or null), and how far from its middle */
export function cityAt(n: V3, pad = 0): City | null {
  for (const c of CITIES) if (angBetween(n, dirAt(c.polar, c.az)) * TR_EARTH < c.r + pad) return c;
  return null;
}
/** how far a spot is outside the nearest city's edge (negative = inside a city) */
export const cityDist = (n: V3) => Math.min(...CITIES.map((c) => angBetween(n, dirAt(c.polar, c.az)) * TR_EARTH - c.r));
/** 0 where the ground must be flat and dry (roads, cities, harbors, airports), 1 out in the wild */
export function earthWild(n: V3): number {
  const a = sm(1, 3.5, airportDist(n)); if (!a) return 0;
  const c = sm(0.5, 3.5, cityDist(n)); if (!c) return 0;
  return a * c * sm(ROAD_W + 0.8, ROAD_W + 3.2, roadDist(n));
}
/** keep trees and decorations off the roads, out of the cities and out of the sea */
export const earthBusy = (n: V3, margin = 1.5) => roadDist(n) < ROAD_W + margin || cityDist(n) < margin || airportDist(n) < margin + 0.5 || landSdf(n) < 1.5 || homeDist(n) < 3.2 || siteDist(n) < 3;

// ------------------------------------------------------------------ harbors: a pier from each city out into the sea
const HDIR: Record<City['harbor'], [number, number]> = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] };
/** a place with a harbor: every city, plus Violet Town's own harbor at the edge of Violet Island */
export type Port = { id: string; name: string; emoji: string; polar: number; az: number; r: number; harbor: City['harbor']; continent: ContinentId | 'home' };
export const VIOLET_PORT: Port = { id: 'violet', name: 'Violet Town', emoji: '💜', polar: BELT_POLAR, az: 140, r: 0, harbor: 's', continent: 'home' };
export const PORTS: Port[] = [VIOLET_PORT, ...CITIES];
export const portById = (id: string) => PORTS.find((p) => p.id === id);
export type Harbor = { city: Port; coast: number; dock: [number, number, number]; quay: [number, number, number]; end: [number, number, number]; out: [number, number]; bin: [number, number, number] };
const harbors = new Map<string, Harbor>();
/** the harbor for a city: the road runs out to the coast, then a wooden pier sticks out into the water */
export function harborOf(c: Port): Harbor {
  let h = harbors.get(c.id); if (h) return h;
  const [hx, hz] = HDIR[c.harbor]; let coast = c.r;
  for (let k = Math.max(1, c.r); k < 40; k += 0.2) { const d = cityDir(c, hx * k, hz * k); if (landSdf({ x: d[0], y: d[1], z: d[2] }) < 0) { coast = k; break; } }
  h = { city: c, coast, out: [hx, hz],
    quay: cityDir(c, hx * (coast - 1.4), hz * (coast - 1.4)), dock: cityDir(c, hx * (coast + 1.6) + hz * 1.3, hz * (coast + 1.6) - hx * 1.3), end: cityDir(c, hx * (coast + 3), hz * (coast + 3)),
    bin: cityDir(c, hx * (coast - 1.6) - hz * 2.2, hz * (coast - 1.6) + hx * 2.2) };
  harbors.set(c.id, h); return h;
}
export const allHarbors = () => PORTS.map(harborOf);
export const PIER_H = 0.16, BRIDGE_H = 0.06; // how high the wooden piers and the highway bridges sit
/** a pier or a bridge to stand on out over the water (its height), or -9 where there is none */
export function deckAt(n: V3): number {
  if (landSdf(n) > 1.6) return -9;
  const pol = polarOf(n), az = azOf(n), sinP = Math.sin(pol * D);
  if (pol > BELT_POLAR - 2 && pol < CITY_POLAR + 2) for (const h of HIGHWAYS) {
    const da = ((az - h + 540) % 360) - 180; if (Math.abs(da) > 60) continue;
    if (Math.asin(Math.min(1, sinP * Math.abs(Math.sin(da * D)))) * TR_EARTH < ROAD_HALF + 0.15) return BRIDGE_H;
  }
  for (const c of PORTS) { const q = cityLocal(c, n); if (!q) continue; const h = harborOf(c), [hx, hz] = h.out, along = q.x * hx + q.z * hz, side = Math.abs(q.x * hz - q.z * hx); if (along > h.coast - 1.6 && along < h.coast + 3.2 && side < 0.7) return PIER_H; }
  return -9;
}

// ------------------------------------------------------------------ airports: one on every continent, with a runway and a road
// (placed by hand on each continent's open land, clear of the cities and the coast)
type AirportDef = { id: string; port: string; name: string; p: number; a: number; heading: number; half: number; small?: boolean };
const AIRPORT_DEFS: AirportDef[] = [
  { id: 'ap-home', port: 'violet', name: 'Violet Island Airport', p: 31.5, a: 210, heading: 90, half: 2.6 },
  { id: 'ap-na', port: 'la', name: 'North America Airport', p: 80, a: 38, heading: 0, half: 3.4 },
  { id: 'ap-sa', port: 'rio', name: 'South America Airport', p: 145, a: 18, heading: 345, half: 2.6 },
  { id: 'ap-eu', port: 'london', name: 'Europe Airport', p: 85, a: 192.5, heading: 90, half: 3.4 },
  { id: 'ap-as', port: 'tokyo', name: 'Asia Airport', p: 80, a: 215.5, heading: 45, half: 3.4 },
  { id: 'ap-af', port: 'cairo', name: 'Africa Airport', p: 153, a: 202.5, heading: 255, half: 2.6 },
  { id: 'ap-oc', port: 'sydney', name: 'Australia Airport', p: 140, a: 281.5, heading: 0, half: 2.6 },
  { id: 'ap-an', port: 'antarctica', name: 'Ice Runway', p: 169.5, a: 180, heading: 90, half: 2.0, small: true },
];
export type Airport = AirportDef & { n: [number, number, number]; e: [number, number, number]; t: [number, number, number]; gate: [number, number, number]; local: (n: V3) => { x: number; z: number } | null; at: (x: number, z: number) => [number, number, number] };
let apCache: Airport[] | null = null;
export function airports(): Airport[] {
  if (apCache) return apCache;
  apCache = AIRPORT_DEFS.map((d) => {
    const n = dirAt(d.p, d.a), pr = d.p * D, ar = d.a * D;
    const east = [-Math.sin(ar), 0, Math.cos(ar)], north = [-Math.cos(pr) * Math.cos(ar), Math.sin(pr), -Math.cos(pr) * Math.sin(ar)];
    const h = d.heading * D; // the runway points this way (0 = north, 90 = east)
    const e: [number, number, number] = [east[0] * Math.sin(h) + north[0] * Math.cos(h), east[1] * Math.sin(h) + north[1] * Math.cos(h), east[2] * Math.sin(h) + north[2] * Math.cos(h)];
    const t: [number, number, number] = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]]; // across the runway
    const at = (x: number, z: number): [number, number, number] => { const k = 1 / TR_EARTH, v = [n[0] + (e[0] * x + t[0] * z) * k, n[1] + (e[1] * x + t[1] * z) * k, n[2] + (e[2] * x + t[2] * z) * k], l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
    const local = (q: V3) => { const l = Math.hypot(q.x, q.y, q.z) || 1, x = q.x / l, y = q.y / l, z = q.z / l, al = x * n[0] + y * n[1] + z * n[2]; if (al < 0.6) return null; return { x: ((x * e[0] + y * e[1] + z * e[2]) / al) * TR_EARTH, z: ((x * t[0] + y * t[1] + z * t[2]) / al) * TR_EARTH }; };
    return { ...d, n, e, t, at, local, gate: at(0.9, d.small ? 0.7 : 1.3) }; // (the gate: between the runway and the terminal)
  });
  return apCache;
}
/** how far a spot is from the nearest airport's paved area */
export function airportDist(n: V3): number {
  let best = 99; for (const a of airports()) { const q = a.local(n); if (!q) continue; const top = a.small ? 1.6 : 3, dx = Math.max(0, Math.abs(q.x) - (a.half + 0.6)), dz = Math.max(0, Math.abs(q.z - (top - 1) / 2) - (top + 1) / 2); best = Math.min(best, Math.hypot(dx, dz)); }
  return best;
}

// ------------------------------------------------------------------ homes you can buy out on the continents
// (the same spots as the 'at' of the Earth homes in labs.ts, kept here so this file stays free of imports)
export const CONTINENT_HOMES: [number, number][] = [[110, 38], [80, 27], [128, 22], [153, 51], [111, 189], [108, 216], [74, 232], [143, 172], [139, 222], [125, 291], [154, 302]];
export const homeDist = (n: V3) => Math.min(99, ...CONTINENT_HOMES.map(([p, a]) => angBetween(n, dirAt(p, a)) * TR_EARTH));
/** the Earth science spots on land (kept clear of trees) */
const SITES: [number, number][] = [[146, 38], [124, 211], [119, 231], [166, 90], [39, 130], [39, 262], [89, 27], [122, 301]];
const siteDist = (n: V3) => Math.min(99, ...SITES.map(([p, a]) => angBetween(n, dirAt(p, a)) * TR_EARTH));

// ------------------------------------------------------------------ finding a way across the sea (for boats)
const GRID = 2; // degrees per square
let seaGrid: Uint8Array | null = null;
const NP = 180 / GRID, NA = 360 / GRID;
function sea() {
  if (seaGrid) return seaGrid;
  seaGrid = new Uint8Array(NP * NA);
  for (let i = 0; i < NP; i++) for (let j = 0; j < NA; j++) { const d = dirAt((i + 0.5) * GRID, (j + 0.5) * GRID); seaGrid[i * NA + j] = landSdf({ x: d[0], y: d[1], z: d[2] }) < -1.2 ? 1 : 0; }
  return seaGrid;
}
const cellOf = (n: V3): [number, number] => [Math.min(NP - 1, Math.floor(polarOf(n) / GRID)), Math.floor(azOf(n) / GRID) % NA];
/** a path over water from one spot to another (a list of directions), or null if there's no way */
export function seaPath(from: V3, to: V3): [number, number, number][] | null {
  const g = sea(), [si, sj] = cellOf(from), [ti, tj] = cellOf(to);
  const N = NP * NA, dist = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const key = (i: number, j: number) => i * NA + j, center = (k: number) => dirAt((Math.floor(k / NA) + 0.5) * GRID, ((k % NA) + 0.5) * GRID);
  const s = key(si, sj), t = key(ti, tj); dist[s] = 0;
  const open: number[] = [s];
  const tc = center(t), h = (k: number) => { const c = center(k); return Math.acos(Math.max(-1, Math.min(1, c[0] * tc[0] + c[1] * tc[1] + c[2] * tc[2]))); };
  while (open.length) {
    let bi = 0; for (let q = 1; q < open.length; q++) if (dist[open[q]] + h(open[q]) < dist[open[bi]] + h(open[bi])) bi = q;
    const k = open[bi]; open.splice(bi, 1); if (done[k]) continue; done[k] = 1; if (k === t) break;
    const i = Math.floor(k / NA), j = k % NA, ck = center(k);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue; const ni = i + di; if (ni < 0 || ni >= NP) continue; const nj = (j + dj + NA) % NA, nk = key(ni, nj);
      if (done[nk] || (!g[nk] && nk !== t)) continue;
      const cn = center(nk), w = Math.acos(Math.max(-1, Math.min(1, ck[0] * cn[0] + ck[1] * cn[1] + ck[2] * cn[2])));
      if (dist[k] + w < dist[nk]) { dist[nk] = dist[k] + w; prev[nk] = k; open.push(nk); }
    }
  }
  if (!done[t]) return null;
  const out: [number, number, number][] = []; for (let k = t; k >= 0; k = prev[k]) out.unshift(center(k));
  const f = (v: V3): [number, number, number] => { const l = Math.hypot(v.x, v.y, v.z); return [v.x / l, v.y / l, v.z / l]; };
  out[0] = f(from); out[out.length - 1] = f(to);
  // smooth the zig-zags out a little
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < out.length - 1; i++) { const a = out[i - 1], b = out[i + 1], m = out[i]; const v = [m[0] * 0.5 + (a[0] + b[0]) * 0.25, m[1] * 0.5 + (a[1] + b[1]) * 0.25, m[2] * 0.5 + (a[2] + b[2]) * 0.25]; const l = Math.hypot(v[0], v[1], v[2]); out[i] = [v[0] / l, v[1] / l, v[2] / l]; }
  return out;
}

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

// ------------------------------------------------------------------ the oceans (and the sea between Europe and Africa)
export type Ocean = { id: string; name: string; fact: string };
export const OCEANS: Record<string, Ocean> = {
  arctic: { id: 'arctic', name: 'Arctic Ocean', fact: 'The Arctic is the smallest and shallowest ocean, and lots of it is frozen. Its ice is shrinking as Earth warms.' },
  atlantic: { id: 'atlantic', name: 'Atlantic Ocean', fact: 'An underwater mountain range runs down the middle of the Atlantic. The ocean gets a few centimeters wider every year!' },
  pacific: { id: 'pacific', name: 'Pacific Ocean', fact: 'The Pacific is the biggest and deepest ocean. It’s bigger than all the land on Earth put together!' },
  indian: { id: 'indian', name: 'Indian Ocean', fact: 'The Indian Ocean is the warmest ocean on Earth.' },
  southern: { id: 'southern', name: 'Southern Ocean', fact: 'The Southern Ocean circles Antarctica. The strongest ocean current on Earth flows all the way around it.' },
  med: { id: 'med', name: 'Mediterranean Sea', fact: 'The Mediterranean Sea is almost surrounded by land: Europe, Africa and Asia. Its name means “sea in the middle of the land”.' },
};
/** which ocean a spot is in (null on land) */
export function oceanAt(n: V3): Ocean | null {
  if (landSdf(n) > 0) return null;
  const pol = polarOf(n), az = azOf(n);
  if (pol < 76) return OCEANS.arctic;
  if (pol > 153) return OCEANS.southern;
  if (az > 150 && az < 215 && pol < 128) return OCEANS.med;
  if (az > 82 && az < 178) return OCEANS.atlantic;
  if (az >= 195 && az < 292 && pol > 106) return OCEANS.indian;
  return OCEANS.pacific;
}
/** where floating trash drifts (fixed spots, so everyone's ocean looks the same); lots more in the Great Pacific Garbage Patch */
export const PATCH: [number, number] = [100, 310];
let trashSpots: { d: [number, number, number]; patch: boolean; k: number }[] | null = null;
export function oceanTrashSpots() {
  if (trashSpots) return trashSpots;
  let s = 20240; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const out: { d: [number, number, number]; patch: boolean; k: number }[] = [];
  const docks = allHarbors().map((h) => h.dock);
  const ok = (d: [number, number, number]) => landSdf({ x: d[0], y: d[1], z: d[2] }) < -2.2 && docks.every((q) => Math.acos(Math.min(1, q[0] * d[0] + q[1] * d[1] + q[2] * d[2])) * TR_EARTH > 4);
  for (let tries = 0; out.length < 44 && tries < 4000; tries++) { const z = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - z * z), d: [number, number, number] = [q * Math.cos(a), z, q * Math.sin(a)]; if (ok(d)) out.push({ d, patch: false, k: Math.floor(r() * 1000) }); }
  for (let tries = 0, n = 0; n < 18 && tries < 2000; tries++) { const d = dirAt(PATCH[0] + (r() - 0.5) * 14, PATCH[1] + (r() - 0.5) * 16); if (ok(d)) { out.push({ d, patch: true, k: Math.floor(r() * 1000) }); n++; } }
  trashSpots = out; return out;
}
