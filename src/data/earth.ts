// Earth: Violet Island at the top (where you land), the seven real continents around it with oceans in between,
// a big city on each (two in North America: Los Angeles on its west coast, New York City on its east coast, with a
// Route 66 style highway in between), islands to find, and roads you can drive on. You cross the oceans by boat or plane.
// Plain data and plain math (no 3D engine): three/EarthCities.tsx draws it, Terrain.tsx flattens the ground
// under it, Town.tsx makes it solid, and the town screen shows the "Now entering…" notices and the shops.
// Places are written as (latitude, longitude) in degrees, like a real map: north and east are positive. The longitudes
// are stretched so there's room for the oceans and the long drive across America.

export type CityId = 'la' | 'nyc' | 'london' | 'tokyo' | 'rio' | 'cairo' | 'sydney' | 'antarctica';
export type ContinentId = 'na' | 'sa' | 'eu' | 'af' | 'as' | 'oc' | 'an';
export type BizKind = 'gas' | 'diner' | 'cinema';
export type Face = 'n' | 's' | 'e' | 'w';
export type CityLot = {
  k: 'tower' | 'shop' | BizKind | 'landmark' | 'park';
  x: number; z: number; // where it stands: x east, z north (world units from the city's middle)
  w: number; d: number; h: number; // footprint and height
  c: string; c2?: string; // wall and trim colors
  face: Face; // which way the front door looks (toward the nearest street)
  name?: string; emoji?: string;
  room?: string; // a landmark you can walk into (its id in landmarks.ts)
  look?: 'glass' | 'brick' | 'spire' | 'pagoda' | 'clock' | 'dome' | 'statue' | 'tokyotower' | 'wheel' | 'christ' | 'pyramid' | 'opera' | 'station'
    | 'jpl' | 'tarpits' | 'museum' | 'empire' | 'greenwich' | 'globe' | 'tomorrow' | 'aquarium' | 'arch' | 'immigration';
};
export type Billboard = { x: number; z: number; face: Face };
/** somewhere with buildings that isn't a whole city (Liberty Island, Ellis Island, the Gateway Arch) */
export type Place = { id: string; name: string; emoji: string; polar: number; az: number; lots: CityLot[] };
export type City = Place & {
  id: CityId; country: string;
  r: number; // how far it reaches (world units)
  ring: number; // its ring street runs this far from the middle (0 = just two crossing streets)
  continent: ContinentId; harbor: Face; // which way the harbor pier points (toward the sea)
  hello: string; // what pops up when you drive in
  facts: string[]; // one shows each visit
  ground: string; trees: 'palm' | 'round' | 'blossom' | 'plane' | 'acacia' | 'gum' | 'none';
};

export const TR_EARTH = 145; // Earth's radius (the other worlds are 26: see planet.ts)
const TOWN = 26 / TR_EARTH; // Violet Town keeps its real size on the bigger planet, so its angles shrink by this much
export const BELT_POLAR = 47 * TOWN; // the Beltway goes all the way around Violet Town, just past the homes
export const ROAD_HALF = 1.6; // half a road's width (world units)
export const WATER_H = -0.14; // the sea's surface (height above the planet's ground level)

/** a spot from its latitude and longitude (degrees from the top of the planet, and degrees around it) */
export const geo = (lat: number, lon: number) => ({ polar: 90 - lat, az: ((-lon % 360) + 360) % 360 });

// ---- laying out a city: buildings stand in blocks between the streets, with room to walk all the way around them
type Street = { axis: 'x' | 'z'; at: number; from: number; to: number }; // 'x' runs east-west (at z = at), 'z' runs north-south
const streetsFor = (r: number, ring: number): Street[] => [
  { axis: 'x', at: 0, from: -r, to: r }, { axis: 'z', at: 0, from: -r, to: r },
  ...(ring ? [ring, -ring].flatMap((g): Street[] => [{ axis: 'x', at: g, from: -ring, to: ring }, { axis: 'z', at: g, from: -ring, to: ring }]) : []),
];
export const cityStreets = (c: { r: number; ring: number }) => streetsFor(c.r, c.ring);
const nearestStreet = (x: number, z: number, r: number, ring: number): Face => {
  let best = 1e9, face: Face = 's';
  for (const t of streetsFor(r, ring)) {
    const along = t.axis === 'x' ? x : z, off = (t.axis === 'x' ? z : x) - t.at; if (along < t.from - 1 || along > t.to + 1) continue;
    if (Math.abs(off) < best - 0.01) { best = Math.abs(off); face = t.axis === 'x' ? (off > 0 ? 's' : 'n') : off > 0 ? 'w' : 'e'; }
  }
  return face;
};
const BIG = { r: 25, ring: 16 }, SMALL = { r: 15, ring: 0 }, BASE = { r: 9, ring: 0 };
type Slot = 'a' | 'b' | 'c' | 'd' | 'e' | 'f';
const SPOT_BIG: Record<Slot, [number, number]> = { a: [5, 5], b: [11, 5], c: [5, 11], d: [11, 11], e: [20.8, 6.5], f: [6.5, 20.8] };
const SPOT_SMALL: Partial<Record<Slot, [number, number]>> = { a: [4.8, 4.8], b: [10.8, 4.8], c: [4.8, 10.8] };
const SPOT_BASE: Partial<Record<Slot, [number, number]>> = { a: [4.2, 4.2] };
const QUAD = { NE: [1, 1], NW: [-1, 1], SE: [1, -1], SW: [-1, -1] } as const;
type LotIn = Omit<CityLot, 'x' | 'z' | 'face'>;
/** a city's lots: the ones you name (by corner + slot, like 'NEa'), and little and big towers in every other slot */
function layout(size: { r: number; ring: number }, spots: Partial<Record<Slot, [number, number]>>, named: Record<string, LotIn>, t: { lo: number; hi: number; colors: string[]; looks: CityLot['look'][]; skip?: string[] }): CityLot[] {
  const out: CityLot[] = []; let k = 0;
  for (const [q, [sx, sz]] of Object.entries(QUAD)) {
    if (named[q]) { out.push({ ...named[q], x: sx * 8, z: sz * 8, face: 's' }); continue; } // a park fills the whole block…
    for (const [slot, p] of Object.entries(spots)) place(q + slot, sx * p![0], sz * p![1]);
  }
  for (const [q, [sx, sz]] of Object.entries(QUAD)) if (named[q]) for (const slot of ['e', 'f'] as const) if (spots[slot]) place(q + slot, sx * spots[slot]![0], sz * spots[slot]![1]); // …but not the far side of the ring street
  return out;
  function place(key: string, x: number, z: number) {
    if (t.skip?.includes(key)) return;
    const face = nearestStreet(x, z, size.r, size.ring), i = k++;
    const l: LotIn = named[key] || { k: 'tower', w: 3, d: 3, h: Math.round((t.lo + ((i * 0.618) % 1) * (t.hi - t.lo)) * 10) / 10, c: t.colors[i % t.colors.length], c2: i % 3 ? '#ffffff' : undefined, look: t.looks[i % t.looks.length] };
    const back = l.k === 'gas' ? 1.3 : 0, [fx, fz] = FACE_V[face]; // (a gas station stands back, so its pumps aren't in the street)
    out.push({ ...l, x: x - fx * back, z: z - fz * back, face });
  }
}
const FACE_V: Record<Face, [number, number]> = { n: [0, 1], s: [0, -1], e: [1, 0], w: [-1, 0] };

export const CITIES: City[] = [
  {
    id: 'la', name: 'Los Angeles', emoji: '🌴', ...geo(22, -52), ...BIG, continent: 'na', harbor: 'w', country: 'USA',
    hello: 'Sunny Los Angeles, home of movies and the Mars rovers!',
    facts: [
      'NASA’s Jet Propulsion Laboratory, near Los Angeles, built the Mars rovers Curiosity and Perseverance.',
      'At Griffith Observatory in Los Angeles, millions of people have looked through a big telescope for free.',
      'Los Angeles gets about 284 sunny days a year!',
    ],
    ground: '#e9dcc0', trees: 'palm',
    lots: layout(BIG, SPOT_BIG, {
      NEa: { k: 'cinema', w: 3.4, d: 3, h: 2.8, c: '#ff5f7a', c2: '#ffd23f', name: 'Hollywood Cinema', emoji: '🎬' },
      NEb: { k: 'shop', w: 3, d: 2.6, h: 2, c: '#ffe08a', c2: '#ff7a3d', name: 'Surf Shop', emoji: '🏄' },
      NWa: { k: 'landmark', w: 3.8, d: 3.4, h: 3.2, c: '#f4f1e6', c2: '#3a4a5a', name: 'Griffith Observatory', emoji: '🔭', look: 'dome', room: 'griffith' },
      NWc: { k: 'diner', w: 3.2, d: 2.8, h: 2.1, c: '#46c2ff', c2: '#ff5fa2', name: 'Sunset Diner', emoji: '🍔' },
      NEf: { k: 'landmark', w: 4.2, d: 3.2, h: 2.6, c: '#e8edf6', c2: '#1f5fd6', name: 'Jet Propulsion Lab', emoji: '🛰️', look: 'jpl', room: 'jpl' },
      NWf: { k: 'landmark', w: 4, d: 3.2, h: 2.4, c: '#d8c9a0', c2: '#3a2a1a', name: 'La Brea Tar Pits', emoji: '🦣', look: 'tarpits', room: 'labrea' },
      SEa: { k: 'gas', w: 3, d: 2.6, h: 2, c: '#ffffff', c2: '#2f9e57', name: 'Pacific Gas & Go', emoji: '⛽' },
      SWb: { k: 'shop', w: 3, d: 2.6, h: 2, c: '#c9f7d0', c2: '#2f9e57', name: 'Taco Truck Plaza', emoji: '🌮' },
      SEd: { k: 'tower', w: 3, d: 3, h: 7.5, c: '#9fd8ff', c2: '#ffffff', look: 'spire' },
  },
      { lo: 3.2, hi: 8.5, colors: ['#bfe8ff', '#ffd6e8', '#9fd8ff', '#ffcf9e', '#7fc4ff', '#e8e4ff'], looks: ['glass', 'brick', 'glass', 'spire'] }),
  },
  {
    id: 'nyc', name: 'New York City', emoji: '🗽', ...geo(30, 52), ...BIG, continent: 'na', harbor: 's', country: 'USA',
    hello: 'The Big Apple! Skyscrapers as far as you can see.',
    facts: [
      'New York City has about 8 million people, more than any other city in the United States.',
      'The Statue of Liberty is green because its copper skin slowly reacted with the air and rain.',
      'The Empire State Building gets hit by lightning about 20 times a year. Its lightning rod keeps it safe!',
    ],
    ground: '#d9d9e3', trees: 'round',
    lots: layout(BIG, SPOT_BIG, {
      NW: { k: 'park', w: 11, d: 11, h: 0, c: '#5fc46a', name: 'Central Park', emoji: '🌳' },
      NEa: { k: 'landmark', w: 3.4, d: 3.4, h: 12.5, c: '#d8d2c4', c2: '#7c8aa6', name: 'Empire State Building', emoji: '🏙️', look: 'empire', room: 'empire' },
      NEb: { k: 'diner', w: 3, d: 2.6, h: 2.1, c: '#ff4d5a', c2: '#ffffff', name: 'Big Apple Pizza', emoji: '🍕' },
      NWf: { k: 'landmark', w: 4.4, d: 3.2, h: 2.8, c: '#e6dcc8', c2: '#7a4a3a', name: 'Museum of Natural History', emoji: '🦕', look: 'museum', room: 'amnh' },
      SWa: { k: 'cinema', w: 3.4, d: 3, h: 3, c: '#7c4dff', c2: '#ffd23f', name: 'Broadway Movie Palace', emoji: '🎭' },
      SEa: { k: 'gas', w: 3, d: 2.6, h: 2, c: '#ffffff', c2: '#1f5fd6', name: 'Empire Gas & Go', emoji: '⛽' },
      SWc: { k: 'shop', w: 3, d: 2.6, h: 2, c: '#ffe680', c2: '#222222', name: 'Taxi Stand', emoji: '🚕' },
  },
      { lo: 6, hi: 14, colors: ['#cfd8e8', '#a7c4e8', '#c98a6a', '#9fb8d8', '#b0b8c8', '#d8e2f0', '#e0c0a0'], looks: ['glass', 'brick', 'spire', 'glass', 'brick'] }),
  },
  {
    id: 'london', name: 'London', emoji: '🎡', ...geo(38, 104), ...BIG, continent: 'eu', harbor: 'w', country: 'UK',
    hello: 'Cheerio! Welcome to London, by the River Thames.',
    facts: [
      'Big Ben is really the name of the giant bell inside London’s clock tower. It weighs about 13.7 tonnes!',
      'Greenwich, in London, is where the Prime Meridian runs: the line of 0° longitude.',
      'London’s Underground opened in 1863. It was the world’s first underground railway!',
    ],
    ground: '#d8d2c6', trees: 'plane',
    lots: layout(BIG, SPOT_BIG, {
      SE: { k: 'park', w: 11, d: 11, h: 0, c: '#5fc46a', name: 'Hyde Park', emoji: '🌳' },
      NEa: { k: 'landmark', w: 2.8, d: 2.8, h: 8, c: '#d9b56a', c2: '#2f5a3a', name: 'Big Ben', emoji: '🕰️', look: 'clock', room: 'bigben' },
      NEc: { k: 'diner', w: 3.2, d: 2.8, h: 2.1, c: '#1f3a8a', c2: '#ffd23f', name: 'Fish & Chips Café', emoji: '🐟' },
      NWa: { k: 'cinema', w: 3.4, d: 3, h: 2.8, c: '#c8102e', c2: '#ffffff', name: 'West End Pictures', emoji: '🎬' },
      NWf: { k: 'landmark', w: 3.6, d: 3.2, h: 2.6, c: '#c98a6a', c2: '#ffffff', name: 'Royal Observatory Greenwich', emoji: '🧭', look: 'greenwich', room: 'greenwich' },
      SWa: { k: 'landmark', w: 3.4, d: 2, h: 6.6, c: '#ffffff', c2: '#46c2ff', name: 'London Eye', emoji: '🎡', look: 'wheel' },
      NEb: { k: 'gas', w: 3, d: 2.6, h: 2, c: '#ffffff', c2: '#c8102e', name: 'Thames Petrol', emoji: '⛽' },
      SWc: { k: 'shop', w: 2.8, d: 2.4, h: 1.9, c: '#c8102e', c2: '#ffd23f', name: 'Tea Shop', emoji: '🫖' },
  },
      { lo: 3.4, hi: 7.5, colors: ['#c9a27a', '#8fd0ff', '#e6d3b0', '#9ad0e8', '#b8a088', '#d0e4ff'], looks: ['brick', 'glass', 'brick', 'spire'] }),
  },
  {
    id: 'tokyo', name: 'Tokyo', emoji: '🗼', ...geo(32, 218), ...BIG, continent: 'as', harbor: 'e', country: 'Japan',
    hello: 'Konnichiwa! Welcome to Tokyo, the biggest city on Earth.',
    facts: [
      'Tokyo is the biggest city area in the world, with about 37 million people.',
      'Tokyo Tower is 333 meters tall. It’s painted orange and white so airplanes can see it.',
      'Japan’s bullet trains can go faster than 300 km/h!',
    ],
    ground: '#e4e0ec', trees: 'blossom',
    lots: layout(BIG, SPOT_BIG, {
      SW: { k: 'park', w: 11, d: 11, h: 0, c: '#7ccf6a', name: 'Ueno Park', emoji: '🌸' },
      SEa: { k: 'landmark', w: 3.4, d: 3.4, h: 10, c: '#ff5a1f', c2: '#ffffff', name: 'Tokyo Tower', emoji: '🗼', look: 'tokyotower', room: 'tokyotower' },
      NEb: { k: 'gas', w: 3, d: 2.6, h: 2, c: '#ffffff', c2: '#ff7a3d', name: 'Shinkansen Stop', emoji: '⛽' },
      NEc: { k: 'shop', w: 3, d: 2.6, h: 2.1, c: '#ffd6e8', c2: '#ff5fa2', name: 'Anime Arcade', emoji: '🕹️' },
      NWa: { k: 'diner', w: 3.2, d: 2.8, h: 2.1, c: '#fff1dc', c2: '#e8452c', name: 'Ramen Rocket', emoji: '🍜' },
      NWc: { k: 'landmark', w: 3.2, d: 3, h: 3.6, c: '#e8452c', c2: '#2a2a3a', name: 'Temple Gate', emoji: '⛩️', look: 'pagoda' },
      NEa: { k: 'cinema', w: 3.4, d: 3, h: 2.8, c: '#22183a', c2: '#3ee0b5', name: 'Shibuya Cinema', emoji: '🎬' },
      SEf: { k: 'landmark', w: 4, d: 3.2, h: 2.8, c: '#e8f4ff', c2: '#46c2ff', name: 'Miraikan Science Museum', emoji: '🤖', look: 'globe', room: 'miraikan' },
  },
      { lo: 4, hi: 11, colors: ['#b8c8ff', '#ffb3d1', '#a0e8ff', '#e8e4ff', '#c0d0ff', '#ffe8a0'], looks: ['glass', 'glass', 'spire', 'glass'] }),
  },
  // ---- the southern continents: smaller cities, reached by boat or plane
  {
    id: 'rio', name: 'Rio de Janeiro', emoji: '🦜', ...geo(-16, 36), ...SMALL, continent: 'sa', harbor: 'e', country: 'Brazil',
    hello: 'Olá! Welcome to Rio de Janeiro in South America, by the beaches and the rainforest.',
    facts: [
      'The Christ the Redeemer statue in Rio is 30 meters tall and stands on top of a mountain called Corcovado.',
      'Brazil holds most of the Amazon, the biggest rainforest on Earth.',
      'Rio’s Sugarloaf Mountain is one giant dome of granite rock that rises straight out of the sea.',
    ],
    ground: '#f1e3bd', trees: 'palm',
    lots: layout(SMALL, SPOT_SMALL, {
      NWa: { k: 'landmark', w: 2.8, d: 2.8, h: 4.6, c: '#f4f1e6', c2: '#7a8a6a', name: 'Christ the Redeemer', emoji: '🗿', look: 'christ' },
      NEa: { k: 'diner', w: 3, d: 2.6, h: 2, c: '#3ee0b5', c2: '#ffd23f', name: 'Açaí Beach Café', emoji: '🥥' },
      SEa: { k: 'gas', w: 3, d: 2.6, h: 2, c: '#ffffff', c2: '#2f9e57', name: 'Copacabana Gas', emoji: '⛽' },
      SWa: { k: 'cinema', w: 3.2, d: 2.8, h: 2.5, c: '#ffd23f', c2: '#2f9e57', name: 'Carnival Cinema', emoji: '🎭' },
      NWc: { k: 'landmark', w: 4, d: 3, h: 2.6, c: '#ffffff', c2: '#46c2ff', name: 'Museum of Tomorrow', emoji: '🌱', look: 'tomorrow', room: 'tomorrow' },
      SWc: { k: 'shop', w: 3, d: 2.6, h: 2, c: '#ff9a3d', c2: '#2f9e57', name: 'Beach Market', emoji: '🏖️' },
  },
      { lo: 2.6, hi: 5, colors: ['#ffd6a0', '#ffb3b3', '#c9f7d0', '#bfe8ff'], looks: ['brick', 'glass'] }),
  },
  {
    id: 'cairo', name: 'Cairo', emoji: '🐪', ...geo(3, 122), ...SMALL, continent: 'af', harbor: 'n', country: 'Egypt',
    hello: 'Ahlan! Welcome to Cairo in Africa, on the River Nile, next to the pyramids.',
    facts: [
      'The Great Pyramid of Giza was the tallest building in the world for about 3,800 years!',
      'The Nile, which flows through Cairo, is one of the longest rivers on Earth: about 6,650 km.',
      'Africa has 54 countries, more than any other continent.',
    ],
    ground: '#ecd9a6', trees: 'palm',
    lots: layout(SMALL, SPOT_SMALL, {
      SWa: { k: 'landmark', w: 3.4, d: 3.4, h: 3, c: '#e8c77a', c2: '#c9a24f', name: 'Pyramids of Giza', emoji: '🔺', look: 'pyramid', room: 'giza' },
      NEa: { k: 'diner', w: 3, d: 2.6, h: 2, c: '#ffffff', c2: '#c8102e', name: 'Koshari Corner', emoji: '🍲' },
      SEa: { k: 'gas', w: 3, d: 2.6, h: 2, c: '#ffffff', c2: '#1f5fd6', name: 'Nile Gas & Go', emoji: '⛽' },
      NWa: { k: 'cinema', w: 3.2, d: 2.8, h: 2.5, c: '#1f3a8a', c2: '#ffd23f', name: 'Pharaoh Pictures', emoji: '🎬' },
      NEc: { k: 'shop', w: 3, d: 2.6, h: 2, c: '#e8c77a', c2: '#c8102e', name: 'Spice Market', emoji: '🧿' },
  },
      { lo: 2.4, hi: 4.6, colors: ['#ecd9a6', '#e0c088', '#f4e6c0', '#d9b98a'], looks: ['brick', 'brick'] }),
  },
  {
    id: 'sydney', name: 'Sydney', emoji: '🐨', ...geo(-30, 233), ...SMALL, continent: 'oc', harbor: 'e', country: 'Australia',
    hello: 'G’day! Welcome to Sydney in Australia, by the harbour and the Opera House.',
    facts: [
      'The Sydney Opera House roof is covered with more than one million tiles.',
      'Australia is the only continent that is also one single country.',
      'The Great Barrier Reef, off Australia’s coast, is the biggest coral reef on Earth. Astronauts can see it from space!',
    ],
    ground: '#efe2c6', trees: 'gum',
    lots: layout(SMALL, SPOT_SMALL, {
      NEa: { k: 'landmark', w: 3.4, d: 3, h: 2.6, c: '#ffffff', c2: '#e8dcc0', name: 'Sydney Opera House', emoji: '🎶', look: 'opera', room: 'opera' },
      NWa: { k: 'diner', w: 3, d: 2.6, h: 2, c: '#ffd23f', c2: '#2f9e57', name: 'Aussie Pie Shop', emoji: '🥧' },
      SEa: { k: 'gas', w: 3, d: 2.6, h: 2, c: '#ffffff', c2: '#ff7a3d', name: 'Harbour Fuel', emoji: '⛽' },
      SWa: { k: 'cinema', w: 3.2, d: 2.8, h: 2.5, c: '#46c2ff', c2: '#ffffff', name: 'Bondi Cinema', emoji: '🎬' },
      SEc: { k: 'landmark', w: 3.8, d: 3, h: 2.4, c: '#46c2ff', c2: '#ffd23f', name: 'Reef Aquarium', emoji: '🐠', look: 'aquarium', room: 'reef' },
      SWc: { k: 'shop', w: 3, d: 2.6, h: 2, c: '#c8643a', c2: '#ffd23f', name: 'Outback Gifts', emoji: '🪃' },
  },
      { lo: 3, hi: 6.5, colors: ['#bfe8ff', '#e8e4ff', '#ffe0b0', '#c9f7d0'], looks: ['glass', 'brick'] }),
  },
  {
    id: 'antarctica', name: 'Antarctic Research Station', emoji: '🐧', ...geo(-80, 60), ...BASE, continent: 'an', harbor: 'n', country: 'Antarctica',
    hello: 'Brrr! Welcome to Antarctica. Nobody lives here for good: only scientists, and lots of penguins.',
    facts: [
      'No country owns Antarctica. Since 1959, countries have shared it for peace and science.',
      'The coldest temperature ever measured on Earth was −89.2 °C, at Vostok Station in Antarctica.',
      'Antarctica holds about 70% of all the fresh water on Earth, frozen as ice.',
    ],
    ground: '#eef6ff', trees: 'none',
    lots: layout(BASE, SPOT_BASE, {
      NWa: { k: 'landmark', w: 2.6, d: 2.4, h: 2, c: '#ff7a1a', c2: '#ffffff', name: 'Science Base', emoji: '🔬', look: 'station', room: 'station' },
      NEa: { k: 'diner', w: 2.6, d: 2.2, h: 1.9, c: '#e8452c', c2: '#ffffff', name: 'Station Mess Hall', emoji: '🍲' },
      SEa: { k: 'gas', w: 2.4, d: 2.2, h: 1.8, c: '#ffffff', c2: '#46c2ff', name: 'Ice Runway Fuel', emoji: '⛽' },
      SWa: { k: 'shop', w: 2.4, d: 2.2, h: 1.7, c: '#c8102e', c2: '#ffffff', name: 'Penguin Post Office', emoji: '📮' },
  },
      { lo: 2, hi: 3, colors: ['#ffffff'], looks: ['brick'] }),
  },
];
export const cityById = (id: string) => CITIES.find((c) => c.id === id);
/** New York's harbor islands, and the Gateway Arch out on the highway: landmarks with their own patch of land */
export const PLACES: Place[] = [
  { id: 'liberty', name: 'Liberty Island', emoji: '🗽', ...geo(4.5, 53), lots: [{ k: 'landmark', x: 0, z: 0, w: 4, d: 4, h: 8, c: '#5fc9a8', c2: '#9a8a6a', face: 'n', name: 'Statue of Liberty', emoji: '🗽', look: 'statue', room: 'liberty' }] },
  { id: 'ellis', name: 'Ellis Island', emoji: '🚢', ...geo(5.5, 42), lots: [{ k: 'landmark', x: 0, z: 0, w: 4.6, d: 3, h: 3.6, c: '#c9694a', c2: '#e8dcc0', face: 's', name: 'Ellis Island Museum', emoji: '🚢', look: 'immigration', room: 'ellis' }] },
  { id: 'arch', name: 'St. Louis', emoji: '🌉', polar: 0, az: 0, lots: [{ k: 'landmark', x: 0, z: 0, w: 5, d: 2.4, h: 7.5, c: '#dfe6f0', c2: '#9aa6b8', face: 'n', name: 'Gateway Arch', emoji: '🌉', look: 'arch', room: 'arch' }] }, // (stands beside the highway: placed below)
];
/** a city, or one of the other places with buildings */
export const placeById = (id: string): Place | undefined => CITIES.find((c) => c.id === id) || PLACES.find((c) => c.id === id);

// fun science billboards along the roads (never ads: this is a kids' game)
export const BILLBOARD_SPOTS: Billboard[] = [{ x: 14, z: 2.6, face: 'w' }, { x: -14, z: -2.6, face: 'e' }, { x: 2.6, z: -14, face: 'n' }];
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
/** a place's local frame: center, east and north (toward Violet Town, at the top of the planet) */
export function cityFrame(c: Spot) {
  const p = c.polar * D, a = c.az * D;
  const n = dirAt(c.polar, c.az);
  const e: [number, number, number] = [Math.sin(a), 0, -Math.cos(a)]; // (on your right when you look north)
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
/** a spot a few steps east (x) and north (z) of another one */
export function spotNear(c: Spot, x: number, z: number): Spot { const d = cityDir(c, x, z), v = { x: d[0], y: d[1], z: d[2] }; return { polar: polarOf(v), az: azOf(v) }; }
const polarOf = (n: V3) => Math.acos(Math.max(-1, Math.min(1, n.y / Math.hypot(n.x, n.y, n.z)))) / D;
const azOf = (n: V3) => { const a = Math.atan2(n.z, n.x) / D; return a < 0 ? a + 360 : a; };
const angBetween = (a: V3, b: [number, number, number]) => { const l = Math.hypot(a.x, a.y, a.z); return Math.acos(Math.max(-1, Math.min(1, (a.x * b[0] + a.y * b[1] + a.z * b[2]) / l))); };
const wrap = (a: number) => ((a % 360) + 360) % 360;
const latLon = (n: V3) => ({ lat: 90 - polarOf(n), lon: wrap(-azOf(n)) }); // (longitude 0–360, going east)
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ the continents (land) and the oceans
// Each landmass is a few round blobs (latitude, longitude, radius in degrees) with a wavy coast. Everything else is ocean.
export type Continent = { id: ContinentId | 'home'; name: string; emoji: string; blobs: [number, number, number][]; hello: string };
export const CONTINENTS: Continent[] = [
  { id: 'home', name: 'Violet Island', emoji: '🏝️', blobs: [[90, 0, 53 * TOWN]], hello: 'Home sweet home: Violet Town!' },
  { id: 'na', name: 'North America', emoji: '🌎', blobs: [[22, -50, 15], [33, -42, 14], [30, -24, 15], [26, -6, 15], [29, 12, 15], [30, 30, 14], [31, 50, 14.5], [44, 48, 12], [46, -34, 12], [50, -10, 12], [48, 16, 12], [48, 32, 11], [13, 22, 4.5], [10, -30, 8], [3, -20, 5], [-2, -10, 3.6]], hello: 'North America: forests, deserts, the Rocky Mountains and the Grand Canyon.' },
  { id: 'sa', name: 'South America', emoji: '🌎', blobs: [[-10, 16, 12], [-16, 34, 12], [-26, 22, 11], [-38, 16, 8], [-48, 12, 5]], hello: 'South America: home of the Amazon rainforest and the Andes, the longest mountain range on land.' },
  { id: 'eu', name: 'Europe', emoji: '🌍', blobs: [[38, 104, 14], [40, 124, 13], [42, 142, 11], [52, 118, 9]], hello: 'Europe: a small continent with about 44 countries!' },
  { id: 'as', name: 'Asia', emoji: '🌏', blobs: [[40, 158, 13], [43, 176, 16], [38, 196, 15], [33, 218, 15], [48, 212, 11], [17, 172, 9], [25, 176, 9], [16, 198, 9], [25, 197, 10], [6, 204, 5]], hello: 'Asia: the biggest continent, where more than half of all people live.' },
  { id: 'af', name: 'Africa', emoji: '🌍', blobs: [[2, 112, 13], [3, 124, 13], [-6, 132, 11], [-16, 122, 11], [-26, 126, 9], [6, 140, 6]], hello: 'Africa: the Sahara desert, the Nile, and more kinds of big animals than anywhere else.' },
  { id: 'oc', name: 'Australia', emoji: '🦘', blobs: [[-28, 212, 12], [-30, 230, 13], [-20, 220, 10]], hello: 'Australia: kangaroos, koalas and the Great Barrier Reef.' },
  { id: 'an', name: 'Antarctica', emoji: '🐧', blobs: [[-90, 0, 15]], hello: 'Antarctica: the coldest, windiest, iciest place on Earth.' },
];
/** little islands to find by boat (each belongs to a continent, for the "Welcome to…" notice) */
export const ISLANDS: { id: string; name: string; emoji: string; lat: number; lon: number; r: number; of: ContinentId }[] = [
  { id: 'liberty', name: 'Liberty Island', emoji: '🗽', lat: 4.5, lon: 53, r: 3.3, of: 'na' },
  { id: 'ellis', name: 'Ellis Island', emoji: '🚢', lat: 5.5, lon: 42, r: 3.1, of: 'na' },
  { id: 'hawaii', name: 'Hawaii', emoji: '🌺', lat: 14, lon: 258, r: 3.6, of: 'na' },
  { id: 'galapagos', name: 'Galápagos Islands', emoji: '🐢', lat: -14, lon: -10, r: 3, of: 'sa' },
  { id: 'iceland', name: 'Iceland', emoji: '♨️', lat: 58, lon: 80, r: 3.6, of: 'eu' },
  { id: 'madagascar', name: 'Madagascar', emoji: '🐒', lat: -24, lon: 152, r: 4.4, of: 'af' },
];
const blob = (ci: number, lat: number, lon: number, r: number, wavy: boolean) => { const g = geo(lat, lon); return { ci, d: dirAt(g.polar, g.az), r, wavy, far: Math.cos(Math.min(179, r + 9) * D) }; };
const BLOBS = [
  ...CONTINENTS.flatMap((c, ci) => c.blobs.map(([la, lo, r]) => blob(ci, la, lo, r, c.id !== 'home'))),
  ...ISLANDS.map((i) => blob(CONTINENTS.findIndex((c) => c.id === i.of), i.lat, i.lon, i.r, false)),
];
const K = TR_EARTH / 26; // (coast distances are counted in the size of one degree on a small planet: about 0.45 world units)
/** bays and headlands along the big coasts (calm near the cities, so their harbors and streets stay put) */
const waves = (x: number, y: number, z: number) => 3.4 * Math.sin(x * 11 + y * 7 + 1) + 2.6 * Math.sin(z * 17 - y * 9 + 2) + 1.8 * Math.sin(x * 29 + z * 23);
function land(n: V3): { v: number; ci: number } {
  const l = Math.hypot(n.x, n.y, n.z) || 1, x = n.x / l, y = n.y / l, z = n.z / l;
  let best = -99, ci = -1, w = NaN;
  for (const b of BLOBS) {
    const dot = x * b.d[0] + y * b.d[1] + z * b.d[2]; if (dot < b.far) continue; // (nowhere near it)
    let v = (b.r - Math.acos(Math.min(1, dot)) / D) * K;
    if (v < best - 9) continue;
    if (b.wavy && v < 30) { if (Number.isNaN(w)) w = waves(x, y, z) * sm(3, 22, cityDist(n)); v += w; }
    if (v > best) { best = v; ci = b.ci; }
  }
  return { v: best, ci };
}
/** how far a spot is inside land (below 0 = out in the ocean); one step is about 0.45 world units */
export const landSdf = (n: V3): number => land(n).v;
/** which continent a spot is on (null out at sea) */
export function continentAt(n: V3): Continent | null { const { v, ci } = land(n); return v > 0 ? CONTINENTS[ci] : null; }
export const continentById = (id: string) => CONTINENTS.find((c) => c.id === id);
/** a little island you're standing on, if any */
export const islandAt = (n: V3) => ISLANDS.find((i) => { const g = geo(i.lat, i.lon); return angBetween(n, dirAt(g.polar, g.az)) / D < i.r + 0.5; }) || null;
const nearGeo = (n: V3, lat: number, lon: number, deg: number) => { const g = geo(lat, lon); return angBetween(n, dirAt(g.polar, g.az)) / D < deg; };
/** what the ground is like here (deserts, ice, rainforest…); null = ordinary green land */
export function biomeAt(n: V3): 'ice' | 'desert' | 'outback' | 'jungle' | 'beach' | 'plains' | 'canyon' | null {
  const s = landSdf(n); if (s < 1.2 && polarOf(n) > 54 * TOWN - 0.4) return 'beach';
  const c = continentAt(n)?.id; if (c === 'an') return 'ice';
  if (c === 'na' && nearGeo(n, 24, -30, 14)) return 'canyon'; // the red deserts of Arizona and New Mexico
  if (c === 'na' && nearGeo(n, 27, 4, 15)) return 'plains'; // the golden farm fields of the Great Plains
  if (c === 'af' && nearGeo(n, 6, 114, 13)) return 'desert'; // the Sahara
  if (c === 'as' && nearGeo(n, 44, 190, 7)) return 'desert'; // the Gobi
  if (c === 'sa' && (nearGeo(n, -8, 12, 10) || nearGeo(n, -14, 24, 7))) return 'jungle'; // the Amazon
  if (c === 'oc' && nearGeo(n, -27, 214, 11)) return 'outback'; // Australia's red middle
  return null;
}

// ------------------------------------------------------------------ the roads
export type RoadLine = { id: string; pts: [number, number, number][]; closed: boolean; kind: 'belt' | 'highway' | 'street' | 'spur' };
const toDir = (lat: number, lon: number) => { const g = geo(lat, lon); return dirAt(g.polar, g.az); };
const unit = (v: number[]): [number, number, number] => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const gap = (a: [number, number, number], b: [number, number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * TR_EARTH;
/** a smooth road through a list of spots, with a point about every half step */
function curve(stops: [number, number, number][]): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, b, c, d] = [stops[Math.max(0, i - 1)], stops[i], stops[i + 1], stops[Math.min(stops.length - 1, i + 2)]], N = Math.max(2, Math.ceil(gap(b, c) / 0.6));
    for (let k = 0; k < N; k++) { const t = k / N, t2 = t * t, t3 = t2 * t; out.push(unit([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)))); }
  }
  out.push(stops[stops.length - 1]); return out;
}
const byId = (id: CityId) => CITIES.find((c) => c.id === id)!;
const street = (c: Spot, x0: number, z0: number, x1: number, z1: number) => { const N = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.6)); return Array.from({ length: N + 1 }, (_, i) => cityDir(c, x0 + ((x1 - x0) * i) / N, z0 + ((z1 - z0) * i) / N)); };
/** America's cross-country drive. No single road goes all the way in real life: from New York you take the interstate
 *  through Pennsylvania to Chicago, then Route 66 from Chicago to Los Angeles (about 4,500 km in all). */
export const ROUTE66: [number, number, number][] = (() => {
  const ny = byId('nyc'), la = byId('la');
  return curve([cityDir(ny, -ny.r, 0), cityDir(ny, -ny.r - 6, 0.6), toDir(34, 34), toDir(40, 24) /* Chicago */, toDir(30, 14) /* St. Louis */, toDir(24, 4) /* Tulsa */, toDir(19, -8) /* Amarillo */, toDir(25, -20) /* Holbrook */, toDir(28, -30) /* Flagstaff */, toDir(23, -36), cityDir(la, la.r + 6, 0.4), cityDir(la, la.r, 0)]);
})();
/** the long road across Europe and Asia, from London to Tokyo (with a ferry for the last bit in real life) */
const EURASIA: [number, number, number][] = (() => {
  const lo = byId('london'), to = byId('tokyo');
  return curve([cityDir(lo, lo.r, 0), cityDir(lo, lo.r + 6, 0), toDir(38, 128), toDir(42, 144), toDir(39, 160), toDir(37, 178), toDir(40, 194), cityDir(to, -to.r - 6, 0.5), cityDir(to, -to.r, 0)]);
})();
/** a spot beside the highway: how far along (0 = New York, 1 = Los Angeles) and how far off to the side (+ = north) */
export function beside66(k: number, side: number): Spot {
  const i = Math.max(1, Math.min(ROUTE66.length - 2, Math.round(k * (ROUTE66.length - 1)))), p = ROUTE66[i], a = ROUTE66[i - 1], b = ROUTE66[i + 1];
  const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], s = unit([p[1] * t[2] - p[2] * t[1], p[2] * t[0] - p[0] * t[2], p[0] * t[1] - p[1] * t[0]]); // (to the left as you drive west is south, so north is minus)
  const q = unit([0, 1, 2].map((j) => p[j] - (s[j] * side) / TR_EARTH)), v = { x: q[0], y: q[1], z: q[2] };
  return { polar: polarOf(v), az: azOf(v) };
}
Object.assign(PLACES.find((p) => p.id === 'arch')!, beside66(0.33, -7));
let roadsCache: RoadLine[] | null = null;
/** every road on Earth */
export function roads(): RoadLine[] {
  if (roadsCache) return roadsCache;
  roadsCache = [
    { id: 'belt', kind: 'belt', closed: true, pts: Array.from({ length: 240 }, (_, i) => dirAt(BELT_POLAR, i * 1.5)) },
    { id: 'route66', kind: 'highway', closed: false, pts: ROUTE66 },
    { id: 'eurasia', kind: 'highway', closed: false, pts: EURASIA },
    ...CITIES.flatMap((c) => cityStreets(c).map((t, i): RoadLine => ({ id: `${c.id}-${i}`, kind: 'street', closed: false, pts: t.axis === 'x' ? street(c, t.from, t.at, t.to, t.at) : street(c, t.at, t.from, t.at, t.to) }))),
    // the road down to each harbor, and out to each city's airport
    ...PORTS.map((c): RoadLine => { const h = harborOf(c); return { id: `${c.id}-harbor`, kind: 'spur', closed: false, pts: street(c, h.out[0] * c.r, h.out[1] * c.r, h.out[0] * (h.coast - 0.6), h.out[1] * (h.coast - 0.6)) }; }),
    ...airports().filter((a) => a.from).map((a): RoadLine => { const c = portById(a.port)!, end = a.at(0, a.small ? 3.4 : 8.6), q = cityLocal(c, { x: end[0], y: end[1], z: end[2] })!, [x, z] = a.from!; return { id: `${a.id}-road`, kind: 'spur', closed: false, pts: curve([cityDir(c, x, z), cityDir(c, x + (q.x - x) * 0.35 * (x ? 1 : 0.4), z + (q.z - z) * 0.35 * (z ? 1 : 0.4)), end]) }; }),
  ];
  return roadsCache;
}
const ROAD_W = ROAD_HALF, CELL = 8 / TR_EARTH; // (roads are looked up by which little cube of space you're in)
let roadCells: Map<number, number[]> | null = null, roadPts: [number, number, number][] = [];
const cellKey = (i: number, j: number, k: number) => (i + 40) * 10000 + (j + 40) * 100 + (k + 40);
function buildRoadCells() {
  const cells = new Map<number, number[]>(); roadPts = roads().flatMap((r) => r.pts); roadCells = cells;
  roadPts.forEach((p, id) => { const c = p.map((v) => Math.floor(v / CELL)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { const k = cellKey(c[0] + a, c[1] + b, c[2] + d), l = cells.get(k); if (l) l.push(id); else cells.set(k, [id]); } });
  return cells;
}
/** how far (world units) a spot is from the middle of the nearest road (99 when there's none close by) */
export function roadDist(n: V3): number {
  const cells = roadCells || buildRoadCells(), l = Math.hypot(n.x, n.y, n.z) || 1, x = n.x / l, y = n.y / l, z = n.z / l;
  const list = cells.get(cellKey(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))); if (!list) return 99;
  let best = 1; for (const id of list) { const p = roadPts[id], dx = p[0] - x, dy = p[1] - y, dz = p[2] - z, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
  return best >= 1 ? 99 : Math.sqrt(best) * TR_EARTH;
}
const cityMid = CITIES.map((c) => ({ c, d: dirAt(c.polar, c.az) }));
/** which city a spot is in (or null), and how far from its middle */
export function cityAt(n: V3, pad = 0): City | null {
  for (const { c, d } of cityMid) if (angBetween(n, d) * TR_EARTH < c.r + pad) return c;
  return null;
}
/** how far a spot is outside the nearest city's edge (negative = inside a city) */
export function cityDist(n: V3): number { let best = 999; for (const { c, d } of cityMid) { const v = angBetween(n, d) * TR_EARTH - c.r; if (v < best) best = v; } return best; }
/** 0 where the ground must be flat and dry (roads, cities, harbors, airports), 1 out in the wild */
export function earthWild(n: V3): number {
  const a = sm(1, 3.5, airportDist(n)); if (!a) return 0;
  const c = sm(0.5, 3.5, cityDist(n)); if (!c) return 0;
  return a * c * sm(ROAD_W + 0.8, ROAD_W + 3.2, roadDist(n)) * sm(2.5, 5, siteDist(n));
}
/** keep trees and decorations off the roads, out of the cities and out of the sea */
export const earthBusy = (n: V3, margin = 1.5) => roadDist(n) < ROAD_W + margin || cityDist(n) < margin || airportDist(n) < margin + 0.5 || landSdf(n) < 1.5 || homeDist(n) < 5 || siteDist(n) < 5;

// ------------------------------------------------------------------ harbors: a pier from each city out into the sea
/** a place with a harbor: every city, plus Violet Town's own harbor at the edge of Violet Island */
export type Port = { id: string; name: string; emoji: string; polar: number; az: number; r: number; harbor: City['harbor']; continent: ContinentId | 'home' };
export const VIOLET_PORT: Port = { id: 'violet', name: 'Violet Town', emoji: '💜', polar: BELT_POLAR, az: 140, r: 0, harbor: 's', continent: 'home' };
export const PORTS: Port[] = [VIOLET_PORT, ...CITIES];
export const portById = (id: string) => PORTS.find((p) => p.id === id);
export type Harbor = { city: Port; coast: number; dock: [number, number, number]; quay: [number, number, number]; end: [number, number, number]; out: [number, number]; bin: [number, number, number]; sea: [number, number, number] };
const harbors = new Map<string, Harbor>();
export const PIER_H = 0.16, PIER_L = 9, PIER_W = 1.5; // the wooden piers: how high, how far out, and half their width
/** the harbor for a city: the road runs out to the coast, then a wide wooden pier sticks out into the water */
export function harborOf(c: Port): Harbor {
  let h = harbors.get(c.id); if (h) return h;
  const [hx, hz] = FACE_V[c.harbor]; let coast = c.r;
  for (let k = Math.max(1, c.r); k < 90; k += 0.2) { const d = cityDir(c, hx * k, hz * k); if (landSdf({ x: d[0], y: d[1], z: d[2] }) < 0) { coast = k; break; } }
  const at = (along: number, side: number) => cityDir(c, hx * along + hz * side, hz * along - hx * side);
  h = { city: c, coast, out: [hx, hz], quay: at(coast - 1.4, 0), dock: at(coast + 6, 3.4), end: at(coast + PIER_L - 0.6, 0), bin: at(coast - 1.6, -3.4), sea: at(coast + 14, 3.4) };
  harbors.set(c.id, h); return h;
}
export const allHarbors = () => PORTS.map(harborOf);
/** a pier to stand on out over the water (its height), or -9 where there is none */
export function deckAt(n: V3): number {
  if (landSdf(n) > 1.6) return -9;
  for (const c of PORTS) { const q = cityLocal(c, n); if (!q) continue; const h = harborOf(c), [hx, hz] = h.out, along = q.x * hx + q.z * hz, side = Math.abs(q.x * hz - q.z * hx); if (along > h.coast - 1.6 && along < h.coast + PIER_L + 0.2 && side < PIER_W) return PIER_H; }
  return -9;
}

// ------------------------------------------------------------------ airports: one for every city, with a runway and a road
// (x east, z north of the city's middle; the road leaves the city's streets at "from"). Buildings are bigger where there's room.
type AirportDef = { id: string; port: string; name: string; x: number; z: number; heading: number; half: number; from?: [number, number]; small?: boolean };
const AIRPORT_DEFS: AirportDef[] = [
  { id: 'ap-home', port: 'violet', name: 'Violet Island Airport', x: 0, z: 0, heading: 90, half: 2.6, small: true }, // (placed below, by the Beltway)
  { id: 'ap-na', port: 'la', name: 'Los Angeles Airport', x: 6, z: 46, heading: 90, half: 9, from: [0, 25] },
  { id: 'ap-ny', port: 'nyc', name: 'New York Airport', x: -6, z: 46, heading: 90, half: 9, from: [0, 25] },
  { id: 'ap-eu', port: 'london', name: 'London Airport', x: 40, z: 30, heading: 90, half: 9, from: [0, 25] },
  { id: 'ap-as', port: 'tokyo', name: 'Tokyo Airport', x: -8, z: 46, heading: 90, half: 9, from: [0, 25] },
  { id: 'ap-sa', port: 'rio', name: 'Rio Airport', x: -34, z: -14, heading: 0, half: 8, from: [-15, 0] },
  { id: 'ap-af', port: 'cairo', name: 'Cairo Airport', x: -2, z: -36, heading: 270, half: 8, from: [0, -15] },
  { id: 'ap-oc', port: 'sydney', name: 'Sydney Airport', x: -36, z: 6, heading: 0, half: 8, from: [-15, 0] },
  { id: 'ap-an', port: 'antarctica', name: 'Ice Runway', x: -2, z: -19, heading: 270, half: 4, from: [0, -9], small: true },
];
export type Airport = AirportDef & { polar: number; az: number; k: number /* how big its buildings are */; n: [number, number, number]; e: [number, number, number]; t: [number, number, number]; gate: [number, number, number]; local: (n: V3) => { x: number; z: number } | null; at: (x: number, z: number) => [number, number, number] };
let apCache: Airport[] | null = null;
export function airports(): Airport[] {
  if (apCache) return apCache;
  apCache = AIRPORT_DEFS.map((d) => {
    const n = d.port === 'violet' ? dirAt(31.5 * TOWN, 210) : cityDir(portById(d.port)!, d.x, d.z), v = { x: n[0], y: n[1], z: n[2] }, spot = { polar: polarOf(v), az: azOf(v) }, { e: east, t: north } = cityFrame(spot);
    const h = d.heading * D; // the runway points this way (0 = north, 90 = east)
    const e: [number, number, number] = [east[0] * Math.sin(h) + north[0] * Math.cos(h), east[1] * Math.sin(h) + north[1] * Math.cos(h), east[2] * Math.sin(h) + north[2] * Math.cos(h)];
    const t: [number, number, number] = [-(n[1] * e[2] - n[2] * e[1]), -(n[2] * e[0] - n[0] * e[2]), -(n[0] * e[1] - n[1] * e[0])]; // across the runway, to its right: the terminal's side
    const at = (x: number, z: number): [number, number, number] => { const k = 1 / TR_EARTH; return unit([n[0] + (e[0] * x + t[0] * z) * k, n[1] + (e[1] * x + t[1] * z) * k, n[2] + (e[2] * x + t[2] * z) * k]); };
    const local = (q: V3) => { const l = Math.hypot(q.x, q.y, q.z) || 1, x = q.x / l, y = q.y / l, z = q.z / l, al = x * n[0] + y * n[1] + z * n[2]; if (al < 0.6) return null; return { x: ((x * e[0] + y * e[1] + z * e[2]) / al) * TR_EARTH, z: ((x * t[0] + y * t[1] + z * t[2]) / al) * TR_EARTH }; };
    return { ...d, ...spot, k: d.small ? 1 : 1.8, n, e, t, at, local, gate: at(0, d.small ? 2.6 : 6.6) }; // (the gate: the terminal's front doors)
  });
  return apCache;
}
/** how far a spot is from the nearest airport's paved area */
export function airportDist(n: V3): number {
  let best = 99; for (const a of airports()) { const q = a.local(n); if (!q) continue; const top = a.small ? 3 : 8, bot = a.small ? 1.4 : 2.4, dx = Math.max(0, Math.abs(q.x) - (a.half + 1)), dz = Math.max(0, q.z - top, -bot - q.z); best = Math.min(best, Math.hypot(dx, dz)); }
  return best;
}

// ------------------------------------------------------------------ homes you can buy out on the continents
// (labs.ts reads these spots; this file stays free of imports)
const spotOf = (lat: number, lon: number): [number, number] => { const g = geo(lat, lon); return [g.polar, g.az]; };
export const HOME_AT: Record<string, [number, number]> = {
  'na-redwood': spotOf(47, -34), 'na-canyon': spotOf(38, -38), 'sa-amazon': spotOf(-5, 18), 'sa-andes': spotOf(-34, 14), 'eu-alps': spotOf(33, 128), 'as-bamboo': spotOf(29, 196), 'as-himalaya': spotOf(44, 168),
  'af-savanna': spotOf(-20, 118), 'af-baobab': spotOf(-9, 136), 'oc-outback': spotOf(-34, 212), 'oc-reef': spotOf(-16, 221),
};
const HOMES = Object.values(HOME_AT).map(([p, a]) => dirAt(p, a));
export const homeDist = (n: V3) => { let b = 99; for (const h of HOMES) b = Math.min(b, angBetween(n, h) * TR_EARTH); return b; };

// ------------------------------------------------------------------ Earth science spots and famous places outdoors (their words are in surfaces.ts)
const s66 = (k: number, side: number): [number, number] => { const g = beside66(k, side); return [g.polar, g.az]; };
export const SITE_AT: Record<string, [number, number]> = {
  // along the highway, in the real order from New York to Los Angeles
  farm: s66(0.11, 7), bean: s66(0.21, 6), whale: s66(0.45, 7), cadillac: s66(0.555, -6.5), petrified: s66(0.655, 6.5), wigwam: s66(0.71, -7), crater: s66(0.775, 8.5), canyon: s66(0.845, 9),
  // the two real asteroid sample capsules, where they really landed (Utah and the Australian outback)
  osiris: spotOf(38, -28), hayabusa: spotOf(-24, 208),
  rockies: spotOf(36, -16), everest: spotOf(30, 174), amazon: spotOf(-10, 10), sahara: spotOf(6, 105), volcano: spotOf(6, 204), ice: spotOf(-83, 230),
  pangaea: [39 * TOWN, 130], layers: [39 * TOWN, 262], reef: spotOf(-12, 236), patch: spotOf(16, 280), arctic: spotOf(69, 120), trench: spotOf(14, 226),
  stonehenge: spotOf(53, 114), eiffel: spotOf(31.5, 121), greatwall: spotOf(45, 184), taj: spotOf(18, 172), safari: spotOf(-17, 128),
  hawaii: spotOf(14, 258), galapagos: spotOf(-14, -10), iceland: spotOf(58, 80), madagascar: spotOf(-24, 152),
};
const AT_SEA = ['reef', 'patch', 'arctic', 'trench'];
const SITES = Object.entries(SITE_AT).filter(([k]) => !AT_SEA.includes(k)).map(([, [p, a]]) => dirAt(p, a));
const siteDist = (n: V3) => { let b = 99; for (const s of SITES) b = Math.min(b, angBetween(n, s) * TR_EARTH); return b; };

// ------------------------------------------------------------------ fishing grounds: where the fish are (data/fishing.ts has the fish)
export const GROUND_AT: Record<string, [number, number]> = {
  banks: spotOf(26, 78), northsea: spotOf(49, 82), humboldt: spotOf(-28, -4), benguela: spotOf(-24, 104), kuroshio: spotOf(26, 246), bering: spotOf(42, 270),
};
export const GROUND_R = 9; // how far around its buoy you can fish (world units)

// ------------------------------------------------------------------ finding a way across the sea (for boats)
const GRID = 2; // degrees per square
let seaGrid: Uint8Array | null = null;
const NP = 180 / GRID, NA = 360 / GRID;
function sea() {
  if (seaGrid) return seaGrid;
  seaGrid = new Uint8Array(NP * NA);
  for (let i = 0; i < NP; i++) for (let j = 0; j < NA; j++) { const d = dirAt((i + 0.5) * GRID, (j + 0.5) * GRID); seaGrid[i * NA + j] = landSdf({ x: d[0], y: d[1], z: d[2] }) < -4 ? 1 : 0; }
  return seaGrid;
}
const cellOf = (n: V3): [number, number] => [Math.min(NP - 1, Math.floor(polarOf(n) / GRID)), Math.floor(azOf(n) / GRID) % NA];
/** a path over water from one spot to another (a list of directions), or null if there's no way */
export function seaPath(from: V3, to: V3): [number, number, number][] | null {
  const g = sea(), [si, sj] = cellOf(from), [ti, tj] = cellOf(to);
  const N = NP * NA, dist = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
  const key = (i: number, j: number) => i * NA + j, center = (k: number) => dirAt((Math.floor(k / NA) + 0.5) * GRID, ((k % NA) + 0.5) * GRID);
  const s = key(si, sj), t = key(ti, tj); dist[s] = 0;
  const tc = center(t), h = (k: number) => { const c = center(k); return Math.acos(Math.max(-1, Math.min(1, c[0] * tc[0] + c[1] * tc[1] + c[2] * tc[2]))); };
  // (the squares to try next, nearest first: a binary heap, because the sea is big)
  const heap: [number, number][] = [[0, s]];
  const push = (c: number, k: number) => { let i = heap.push([c, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
  while (heap.length) {
    const k = pop(); if (done[k]) continue; done[k] = 1; if (k === t) break;
    const i = Math.floor(k / NA), j = k % NA, ck = center(k);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue; const ni = i + di; if (ni < 0 || ni >= NP) continue; const nj = (j + dj + NA) % NA, nk = key(ni, nj);
      if (done[nk] || (!g[nk] && nk !== t)) continue;
      const cn = center(nk), w = Math.acos(Math.max(-1, Math.min(1, ck[0] * cn[0] + ck[1] * cn[1] + ck[2] * cn[2])));
      if (dist[k] + w < dist[nk]) { dist[nk] = dist[k] + w; prev[nk] = k; push(dist[nk] + h(nk), nk); }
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
export type CityDoor = { id: string; city: Place; lot: CityLot; i: number; door: [number, number, number]; out: [number, number, number]; ahead: [number, number, number]; center: [number, number, number] };
let doorsCache: CityDoor[] | null = null;
/** every building with a door on Earth: shops, the gas stations, diners and movie theaters, and landmarks.
 *  You come back out in the middle of the street in front (out), looking down it toward the crossing (ahead):
 *  looking straight across the street put you at the door of the shop on the other side. */
export function cityDoors(): CityDoor[] {
  if (doorsCache) return doorsCache;
  const door = (p: Place, lot: CityLot, i: number, streets: Street[]): CityDoor => {
    const [fx, fz] = FACE_V[lot.face], dd = lot.d / 2;
    const base = { id: `city:${p.id}:${i}`, city: p, lot, i, center: cityDir(p, lot.x, lot.z), door: cityDir(p, lot.x + fx * (dd + 0.5), lot.z + fz * (dd + 0.5)) };
    // the street its door looks at: the closest one on that side
    const [pos, along, sign, axis] = fz ? [lot.z, lot.x, fz, 'x'] : [lot.x, lot.z, fx, 'z'];
    const st = streets.filter((t) => t.axis === axis && (t.at - pos) * sign > 0).sort((a, b) => Math.abs(a.at - pos) - Math.abs(b.at - pos))[0];
    if (!st) { const k = dd + 3; return { ...base, out: cityDir(p, lot.x + fx * k, lot.z + fz * k), ahead: cityDir(p, lot.x + fx * (k + 4), lot.z + fz * (k + 4)) }; } // (no street, like on Liberty Island: a few steps out, looking away)
    const spot = (a: number) => (fz ? cityDir(p, a, st.at) : cityDir(p, st.at, a));
    return { ...base, out: spot(along), ahead: spot(0) };
  };
  doorsCache = [
    ...CITIES.flatMap((c) => c.lots.map((l, i) => ({ l, i })).filter(({ l }) => l.k !== 'tower' && l.k !== 'park').map(({ l, i }) => door(c, l, i, cityStreets(c)))),
    ...PLACES.flatMap((p) => p.lots.map((l, i) => door(p, l, i, []))),
  ];
  return doorsCache;
}
/** round "keep out" spots for every building (direction + radius in world units) */
export function cityBlocks(): { n: [number, number, number]; r: number; h: number }[] {
  return [...CITIES, ...PLACES].flatMap((city) => city.lots.filter((l) => l.k !== 'park').map((lot) => ({ n: cityDir(city, lot.x, lot.z), r: lot.look === 'wheel' ? 1.2 : Math.min(Math.max(lot.w, lot.d) * 0.55, Math.min(lot.w, lot.d) / 2 + 0.85), h: lot.h })));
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
  const { lat, lon } = latLon(n);
  if (lat > 60) return OCEANS.arctic;
  if (lat < -58) return OCEANS.southern;
  if (lon > 96 && lon < 152 && lat > 8 && lat < 36) return OCEANS.med;
  if (lon < 118 || lon > 352) { if (lon > 14 || lat < -10) return OCEANS.atlantic; }
  if (lon >= 118 && lon < 216 && lat < 26) return OCEANS.indian;
  if ((lon > 330 || lon <= 14) && lat > 4 && lat < 20) return OCEANS.atlantic; // (the Gulf of Mexico)
  return OCEANS.pacific;
}
/** where floating trash drifts (fixed spots, so everyone's ocean looks the same); lots more in the Great Pacific Garbage Patch */
const PATCH_AT = geo(16, 280);
export const PATCH: [number, number] = [PATCH_AT.polar, PATCH_AT.az];
let trashSpots: { d: [number, number, number]; patch: boolean; k: number }[] | null = null;
export function oceanTrashSpots() {
  if (trashSpots) return trashSpots;
  let s = 20240; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const out: { d: [number, number, number]; patch: boolean; k: number }[] = [];
  const docks = allHarbors().map((h) => h.dock);
  const ok = (d: [number, number, number]) => landSdf({ x: d[0], y: d[1], z: d[2] }) < -8 && docks.every((q) => Math.acos(Math.min(1, q[0] * d[0] + q[1] * d[1] + q[2] * d[2])) * TR_EARTH > 4);
  for (let tries = 0; out.length < 120 && tries < 6000; tries++) { const z = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - z * z), d: [number, number, number] = [q * Math.cos(a), z, q * Math.sin(a)]; if (ok(d)) out.push({ d, patch: false, k: Math.floor(r() * 1000) }); }
  for (let tries = 0, n = 0; n < 26 && tries < 3000; tries++) { const d = dirAt(PATCH[0] + (r() - 0.5) * 13, PATCH[1] + (r() - 0.5) * 14); if (ok(d)) { out.push({ d, patch: true, k: Math.floor(r() * 1000) }); n++; } }
  trashSpots = out; return out;
}
