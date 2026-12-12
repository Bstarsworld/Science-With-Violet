// Real rockets that flew to space, from all over the world. They stand as small scale models in the
// Vehicle Dealership showroom on each world (a different set on each world, so you collect them all).
// Shapes are simplified toy versions; the sizes are to scale with each other.
// seg: [length in meters, diameter at the bottom, color, diameter at the top (if it narrows)]
export type Seg = [number, number, string, number?];
export type RealRocket = {
  id: string; name: string; country: string; flag: string; year: string; height: number; // meters
  big: string; // the headline
  facts: string[];
  segs: Seg[]; // bottom to top
  nose: { len: number; kind: 'cone' | 'fairing' | 'capsule' | 'ogive'; c: string; d?: number };
  tower?: boolean; // the escape tower on top of a crew capsule
  boosters?: { n: number; len: number; d: number; c: string; taper?: boolean; tip?: string };
  fins?: string; legs?: boolean; grid?: boolean;
  shuttle?: boolean;
};

const W = '#f4f4f2', GREY = '#c9ccd2', STEEL = '#c9ced8', BLK = '#22222a', ORANGE = '#f08a3c', R7 = '#b9c2ad';

export const REAL_ROCKETS: RealRocket[] = [
  { id: 'r7', name: 'R-7 (Sputnik)', country: 'Soviet Union', flag: '🇷🇺', year: '1957', height: 29,
    big: 'Launched Sputnik 1, the very first satellite, on October 4, 1957.',
    facts: ['Sputnik was a shiny metal ball about the size of a beach ball. It beeped radio signals people could hear on Earth!', 'This launch started the Space Age.', 'Four boosters strapped around the middle look like the petals of a flower.'],
    segs: [[22, 2.95, R7], [4, 2.8, R7, 2.4]], nose: { len: 3, kind: 'cone', c: '#d8dccf' }, boosters: { n: 4, len: 19, d: 2.7, c: R7, taper: true } },
  { id: 'vostok', name: 'Vostok', country: 'Soviet Union', flag: '🇷🇺', year: '1961', height: 31,
    big: 'Carried Yuri Gagarin, the first person in space, on April 12, 1961.',
    facts: ['Gagarin flew all the way around Earth once. The trip took about 108 minutes.', 'Two years later, a Vostok rocket carried Valentina Tereshkova, the first woman in space (1963).'],
    segs: [[22, 2.95, R7], [3, 2.7, R7], [3, 2.6, '#a9b29c']], nose: { len: 4.5, kind: 'fairing', c: '#e6e9e0', d: 2.6 }, boosters: { n: 4, len: 19, d: 2.7, c: R7, taper: true } },
  { id: 'saturn-v', name: 'Saturn V', country: 'United States', flag: '🇺🇸', year: '1967', height: 111,
    big: 'Took astronauts to the Moon. Apollo 11 landed there in July 1969!',
    facts: ['It was as tall as a 36-story building.', '24 astronauts flew to the Moon on Saturn V rockets, and 12 of them walked on it.', 'Its first stage burned more than 12 tons of fuel every second.'],
    segs: [[42, 10.1, W], [25, 10.1, W], [3, 10.1, W, 6.6], [18, 6.6, W], [4, 3.9, '#c0c6d0']], nose: { len: 3.5, kind: 'capsule', c: '#d9dde6' }, tower: true, fins: BLK },
  { id: 'shuttle', name: 'Space Shuttle', country: 'United States', flag: '🇺🇸', year: '1981', height: 56,
    big: 'The first space plane that could fly again and again: 135 missions!',
    facts: ['It took off like a rocket and landed on a runway like a glider.', 'Shuttles helped build the International Space Station and launched the Hubble Space Telescope.', 'The big orange tank held the fuel, and it was the only part not reused.'],
    segs: [], nose: { len: 0, kind: 'cone', c: W }, shuttle: true },
  { id: 'soyuz', name: 'Soyuz', country: 'Russia', flag: '🇷🇺', year: '1966', height: 46,
    big: 'The most-launched rocket family ever. It still carries astronauts today!',
    facts: ['Soyuz is a great-grandchild of the rocket that launched Sputnik. You can see the same four boosters.', 'For years it was the only way to get astronauts to the International Space Station.'],
    segs: [[27, 2.95, R7], [7, 2.66, R7]], nose: { len: 8, kind: 'fairing', c: '#eef0ea', d: 3 }, tower: true, boosters: { n: 4, len: 19.6, d: 2.7, c: R7, taper: true } },
  { id: 'cz-2f', name: 'Long March 2F', country: 'China', flag: '🇨🇳', year: '2003', height: 62,
    big: 'Carried Yang Liwei, China’s first astronaut, into space in October 2003.',
    facts: ['That made China the third country to send a person into space on its own rocket.', 'It launches astronauts to China’s own space station, Tiangong.'],
    segs: [[28, 3.35, W], [14, 3.35, W]], nose: { len: 12, kind: 'fairing', c: W, d: 3.8 }, tower: true, boosters: { n: 4, len: 15.3, d: 2.25, c: W, tip: W } },
  { id: 'cz-5', name: 'Long March 5', country: 'China', flag: '🇨🇳', year: '2016', height: 57,
    big: 'China’s biggest rocket. It sent a rover to Mars and brought back Moon rocks!',
    facts: ['In 2020 it launched Tianwen-1, which landed the Zhurong rover on Mars.', 'Also in 2020 it launched Chang’e 5, which brought rocks from the Moon back to Earth.', 'The orange color is foam that keeps its super-cold fuel cold.'],
    segs: [[33, 5, ORANGE], [11, 5, ORANGE]], nose: { len: 13, kind: 'fairing', c: W, d: 5.2 }, boosters: { n: 4, len: 27, d: 3.35, c: ORANGE, tip: W } },
  { id: 'ariane-5', name: 'Ariane 5', country: 'Europe', flag: '🇪🇺', year: '1996', height: 52,
    big: 'Launched the James Webb Space Telescope on Christmas Day 2021.',
    facts: ['Ariane rockets are built by many European countries working together.', 'They launch from French Guiana in South America, close to the equator, where Earth’s spin gives rockets a free push.'],
    segs: [[30, 5.4, W], [5, 5.4, '#dfe2e8']], nose: { len: 14, kind: 'fairing', c: W, d: 5.4 }, boosters: { n: 2, len: 31, d: 3.05, c: '#e8e8e8', tip: '#e8e8e8' } },
  { id: 'h2a', name: 'H-IIA', country: 'Japan', flag: '🇯🇵', year: '2001', height: 53,
    big: 'Launched Japan’s SLIM lander, which touched down on the Moon in 2024.',
    facts: ['That made Japan the fifth country to land softly on the Moon.', 'It launches from Tanegashima, an island in southern Japan.'],
    segs: [[37, 4, W], [9, 4, W]], nose: { len: 12, kind: 'fairing', c: W, d: 4 }, boosters: { n: 2, len: 15, d: 2.5, c: W, tip: W } },
  { id: 'pslv', name: 'PSLV', country: 'India', flag: '🇮🇳', year: '1993', height: 44,
    big: 'Sent India’s Mars Orbiter to Mars. India got there on its very first try (2014)!',
    facts: ['The Mars Orbiter Mission cost less than many space movies.', 'It also launched Chandrayaan-1 in 2008, which helped find signs of water on the Moon.'],
    segs: [[20, 2.8, '#e9e4d8'], [13, 2.8, '#e9e4d8']], nose: { len: 8, kind: 'fairing', c: W, d: 3.2 }, boosters: { n: 6, len: 10, d: 1, c: '#e9e4d8', tip: '#e9e4d8' } },
  { id: 'lvm3', name: 'LVM3', country: 'India', flag: '🇮🇳', year: '2017', height: 43,
    big: 'Launched Chandrayaan-3, the first lander near the Moon’s south pole (2023).',
    facts: ['Chandrayaan-3 landed on August 23, 2023. India now celebrates that day as National Space Day.', 'Its two big side boosters burn solid fuel, like giant fireworks.'],
    segs: [[21, 4, '#ececec'], [13, 4, '#ececec']], nose: { len: 10, kind: 'fairing', c: W, d: 5 }, boosters: { n: 2, len: 25, d: 3.2, c: '#dedede', tip: '#dedede' } },
  { id: 'falcon-9', name: 'Falcon 9', country: 'United States', flag: '🇺🇸', year: '2010', height: 70,
    big: 'Its first stage flies back and lands itself, then flies again!',
    facts: ['Some Falcon 9 boosters have flown more than 20 times.', 'Reusing rockets makes going to space much cheaper.', 'It carries astronauts to the International Space Station in the Dragon capsule.'],
    segs: [[42, 3.7, W], [4, 3.7, BLK], [12, 3.7, W]], nose: { len: 13, kind: 'fairing', c: W, d: 5.2 }, legs: true, grid: true },
  { id: 'electron', name: 'Electron', country: 'New Zealand', flag: '🇳🇿', year: '2017', height: 18,
    big: 'A small black rocket that launches from New Zealand.',
    facts: ['Its engines are 3D-printed!', 'Battery-powered electric pumps push the fuel into its engines.', 'It carries small satellites, some no bigger than a shoebox.'],
    segs: [[12, 1.2, '#1b1b20'], [3, 1.2, '#1b1b20']], nose: { len: 3, kind: 'ogive', c: '#1b1b20' } },
  { id: 'nuri', name: 'Nuri', country: 'South Korea', flag: '🇰🇷', year: '2022', height: 47,
    big: 'The first rocket built by South Korea to reach orbit (June 2022).',
    facts: ['Nuri means “world” in Korean.', 'South Korean engineers designed and built its engines themselves.'],
    segs: [[22, 3.5, W], [12, 2.9, W], [5, 2.6, W]], nose: { len: 8, kind: 'fairing', c: W, d: 2.6 } },
  { id: 'diamant', name: 'Diamant', country: 'France', flag: '🇫🇷', year: '1965', height: 19,
    big: 'Made France the third country to launch its own satellite (1965).',
    facts: ['The satellite was named Astérix, after the comic book hero!', 'Only the Soviet Union and the United States had done it before.'],
    segs: [[10, 1.4, W], [5, 0.8, '#e2e2e2', 0.8], [2, 0.66, W]], nose: { len: 2, kind: 'cone', c: '#e2e2e2' }, fins: BLK },
  { id: 'black-arrow', name: 'Black Arrow', country: 'United Kingdom', flag: '🇬🇧', year: '1971', height: 13,
    big: 'Launched the Prospero satellite in 1971.',
    facts: ['It is still the only British satellite launched on a British rocket.', 'Prospero kept sending signals for many years after its launch.'],
    segs: [[7, 2, '#26262e'], [3, 1.37, '#26262e']], nose: { len: 3, kind: 'cone', c: '#e9e9ea' } },
  { id: 'starship', name: 'Starship', country: 'United States', flag: '🇺🇸', year: '2023', height: 121,
    big: 'The biggest and most powerful rocket ever flown.',
    facts: ['It is made of shiny stainless steel.', 'Its giant booster has been caught out of the air by the launch tower’s “chopstick” arms!', 'It is built to be fully reusable, and one day to carry people to the Moon and Mars.'],
    segs: [[71, 9, STEEL], [1, 9, '#9aa0ac'], [36, 9, STEEL]], nose: { len: 14, kind: 'ogive', c: STEEL }, grid: true },
  { id: 'sls', name: 'SLS', country: 'United States', flag: '🇺🇸', year: '2022', height: 98,
    big: 'Sent the Orion capsule around the Moon on Artemis I (2022).',
    facts: ['SLS stands for Space Launch System.', 'NASA built it to carry astronauts back to the Moon in the Artemis missions.', 'The orange core is the color of the foam that keeps its fuel cold, just like the Space Shuttle tank.'],
    segs: [[65, 8.4, ORANGE], [8, 8.4, W, 5], [6, 5, W], [5, 5, '#c9ccd2']], nose: { len: 3.5, kind: 'capsule', c: '#e0e3ea' }, tower: true, boosters: { n: 2, len: 54, d: 3.7, c: W, tip: W } },
];
export const realRocketById = (id: string) => REAL_ROCKETS.find((r) => r.id === id);

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** the display rockets at the dealership on this world: 9 of them, different on each world, always from many countries */
export function showroomFor(bodyId: string): RealRocket[] {
  let s = hash(bodyId) % 100000 + 17; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const pool = [...REAL_ROCKETS];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  // home (Earth) always has the classics
  if (bodyId === 'earth') for (const id of ['shuttle', 'vostok', 'r7', 'saturn-v']) { const k = pool.findIndex((x) => x.id === id); if (k > 0) pool.unshift(pool.splice(k, 1)[0]); }
  return pool.slice(0, 9).sort((a, b) => a.height - b.height);
}
