// Businesses kids can buy, like real investors: each one costs Science Coins once, then pays a little every
// day (like a dividend). They teach that money can work for you, and that a business pays itself back over time.
// Earth's cities have a gas station, a diner and a movie theater each; space gas stations float in the galaxy;
// Starland Park on Ceres has snack stands.
import { CITIES, bizId } from './earth';

export type BizKind = 'gas' | 'diner' | 'cinema' | 'space-gas' | 'stand';
export type Biz = { id: string; name: string; emoji: string; kind: BizKind; where: string; price: number; perDay: number };
const RATE: Record<BizKind, { price: number; perDay: number }> = {
  gas: { price: 250, perDay: 12 }, diner: { price: 400, perDay: 20 }, cinema: { price: 600, perDay: 30 },
  'space-gas': { price: 500, perDay: 25 }, stand: { price: 150, perDay: 8 },
};
const make = (id: string, name: string, emoji: string, kind: BizKind, where: string): Biz => ({ id, name, emoji, kind, where, ...RATE[kind] });
const cityBiz = CITIES.flatMap((c) => c.lots.filter((l) => l.k === 'gas' || l.k === 'diner' || l.k === 'cinema')
  .map((l) => make(bizId(c.id, l.k as 'gas'), l.name!, l.emoji!, l.k as BizKind, `${c.name}, Earth`)));
const extra: Biz[] = [];
/** space gas stations and park stands add themselves here */
export function addBiz(list: Biz[]) { for (const b of list) if (!extra.some((x) => x.id === b.id)) extra.push(b); }
export const allBiz = () => [...cityBiz, ...extra];
export const bizById = (id: string) => allBiz().find((b) => b.id === id);
export const bizOf = (id: string, name: string, emoji: string, kind: BizKind, where: string) => make(id, name, emoji, kind, where);
export const KIND_WORD: Record<BizKind, string> = { gas: 'gas station', diner: 'restaurant', cinema: 'movie theater', 'space-gas': 'space gas station', stand: 'snack stand' };
/** how many days until a business has paid back what it cost */
export const payback = (b: Biz) => Math.ceil(b.price / b.perDay);
/** a pretend number of customers today (the same all day), just for fun */
export const customers = (b: Biz, day: number) => 20 + ((day * 37 + b.id.length * 53 + b.price) % 60);
/** how many days of earnings a business holds before you need to come collect */
export const HOLD_DAYS = 7;

// ------------------------------------------------ space gas stations, halfway between planets
export type Station = { id: string; name: string; emoji: string; x: number; z: number; color: string; fact: string };
export const STATIONS: Station[] = [
  { id: 'st-orbit', name: 'Red Planet Fuel Stop', emoji: '⛽', x: 63, z: -108, color: '#ff7a3d', fact: 'Real rockets can’t stop for gas in space (yet!). Scientists are working on fuel depots in orbit.' },
  { id: 'st-belt', name: 'Asteroid Belt Gas & Go', emoji: '☄️', x: 163, z: -11, color: '#ffd23f', fact: 'Some asteroids have water ice. One day, astronauts might turn it into rocket fuel!' },
  { id: 'st-giants', name: 'Giant Planets Pit Stop', emoji: '🪐', x: 96, z: 240, color: '#46c2ff', fact: 'Jupiter and Saturn are mostly hydrogen, the same stuff some rockets burn as fuel.' },
  { id: 'st-ice', name: 'Ice Giants Rest Stop', emoji: '🧊', x: -404, z: 64, color: '#7bf0ff', fact: 'Spacecraft this far from the Sun use nuclear batteries, because sunlight is too weak for solar panels.' },
  { id: 'st-edge', name: 'Last Stop Before Pluto', emoji: '🌌', x: -346, z: -300, color: '#b07cff', fact: 'New Horizons flew 9 years to reach Pluto. It never stopped for gas: it coasted most of the way!' },
];
addBiz(STATIONS.map((s) => bizOf(s.id, s.name, s.emoji, 'space-gas', 'Outer space')));

// ------------------------------------------------ Starland Park's snack stands (Ceres)
export const STANDS = [
  { id: 'park-cotton', name: 'Cotton Candy Cart', emoji: '🍭' },
  { id: 'park-icecream', name: 'Galaxy Ice Cream Stand', emoji: '🍦' },
  { id: 'park-corndog', name: 'Rocket Corn Dogs', emoji: '🌭' },
];
addBiz(STANDS.map((s) => bizOf(s.id, s.name, s.emoji, 'stand', 'Starland Park, Ceres')));
