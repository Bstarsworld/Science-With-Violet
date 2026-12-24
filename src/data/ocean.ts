// Trash floating in Earth's oceans: scoop it up with a boat (or a low-flying plane) and recycle it for coins.
// Every piece is a real kind of ocean trash with a true fact (NOAA, Ocean Conservancy, The Ocean Cleanup).
// into: what a recycling center can really turn it into.
import { oceanTrashSpots } from './earth.ts';

export type OceanTrash = { id: string; name: string; emoji: string; kind: 'Ocean trash'; fact: string; into: string; coins: number; rare?: boolean; year?: string };
export const OCEAN_TRASH: readonly OceanTrash[] = [
  { id: 'o-bottle', name: 'Plastic Bottle', emoji: '🧴', kind: 'Ocean trash', fact: 'A plastic bottle can last about 450 years in the ocean. It never really goes away: it just breaks into tinier and tinier pieces.', into: 'fleece for a warm jacket', coins: 2 },
  { id: 'o-bag', name: 'Plastic Bag', emoji: '🛍️', kind: 'Ocean trash', fact: 'Sea turtles can mistake floating plastic bags for jellyfish, one of their favorite foods. Reusable bags help keep them safe.', into: 'a new reusable bag', coins: 2 },
  { id: 'o-can', name: 'Soda Can', emoji: '🥫', kind: 'Ocean trash', fact: 'Aluminum cans can be recycled again and again, forever. A recycled can can be back on the shelf in about 60 days!', into: 'a brand-new can', coins: 2 },
  { id: 'o-net', name: 'Ghost Net', emoji: '🕸️', kind: 'Ocean trash', fact: 'Lost fishing nets, called ghost nets, keep drifting and trapping sea animals. They are a big part of the Great Pacific Garbage Patch.', into: 'skateboards and sunglasses', coins: 4, rare: true },
  { id: 'o-straw', name: 'Plastic Straw', emoji: '🥤', kind: 'Ocean trash', fact: 'Straws are too small and light for most recycling machines, so the best thing is to skip them or use a reusable straw.', into: 'plastic lumber for park benches', coins: 1 },
  { id: 'o-cap', name: 'Bottle Cap', emoji: '🔴', kind: 'Ocean trash', fact: 'Bottle caps are one of the most common things volunteers pick up in beach cleanups every year.', into: 'paint buckets and flower pots', coins: 1 },
  { id: 'o-wrapper', name: 'Snack Wrapper', emoji: '🍬', kind: 'Ocean trash', fact: 'Food wrappers are one of the top things found on beaches around the world. Wind blows them from streets into rivers, and rivers carry them to the sea.', into: 'plastic parts for benches', coins: 1 },
  { id: 'o-tire', name: 'Old Tire', emoji: '🛞', kind: 'Ocean trash', fact: 'Tires wear down into tiny bits of rubber that wash into rivers and the sea.', into: 'soft playground ground', coins: 3 },
  { id: 'o-flipflop', name: 'Lost Flip-Flop', emoji: '🩴', kind: 'Ocean trash', fact: 'Thousands of lost flip-flops wash up on beaches in Kenya. Artists there turn them into colorful animal sculptures!', into: 'a rainbow animal sculpture', coins: 2 },
  { id: 'o-duck', name: 'Rubber Duck', emoji: '🦆', kind: 'Ocean trash', year: '1992', fact: 'In 1992 a ship lost about 28,000 bath toys in the Pacific. Scientists tracked where they washed up to learn how ocean currents move!', into: 'new bath toys', coins: 5, rare: true },
  { id: 'o-glass', name: 'Glass Bottle', emoji: '🍾', kind: 'Ocean trash', fact: 'Glass can be recycled forever without wearing out. Waves tumble broken glass into smooth “sea glass”.', into: 'new glass jars', coins: 2 },
  { id: 'o-micro', name: 'Microplastic Bits', emoji: '✨', kind: 'Ocean trash', fact: 'Pieces of plastic smaller than a grain of rice are called microplastics. They are found in every ocean, even inside Arctic ice.', into: 'clean water (filtered out for good)', coins: 1 },
];
export const oceanTrashById = (id: string) => OCEAN_TRASH.find((x) => x.id === id);
const COMMON = OCEAN_TRASH.filter((x) => !x.rare), RARE = OCEAN_TRASH.filter((x) => x.rare);
/** every floating piece: where it is and what it is (ghost nets drift into the Garbage Patch more) */
export function oceanTrash() {
  return oceanTrashSpots().map((s, i) => ({ i, d: s.d, patch: s.patch, item: (s.k % 9 === 0 || (s.patch && s.k % 4 === 0)) ? RARE[s.k % RARE.length] : COMMON[s.k % COMMON.length] }));
}
