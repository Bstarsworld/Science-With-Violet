// Fishing on Earth: six real fishing grounds, the fish that live there, and what really happened when people took too many.
// Fish come back by having babies, so a ground with plenty of fish fills up fast and an almost-empty one takes ages.
import { GROUND_AT, GROUND_R, dirAt } from './earth';

export type Ground = { id: string; name: string; fish: string; emoji: string; coins: number /* for each crate you sell */; sea: string; story: string };
export const GROUNDS: Ground[] = [
  { id: 'banks', name: 'The Grand Banks', fish: 'cod', emoji: '🐟', coins: 3, sea: 'North Atlantic, near Canada', story: 'The Grand Banks once had so many cod that sailors said you could catch them in a basket. Boats took too many, and in 1992 Canada had to stop the fishing. About 30,000 people lost their jobs, and the cod took decades to start coming back.' },
  { id: 'northsea', name: 'The North Sea', fish: 'herring', emoji: '🐟', coins: 2, sea: 'between Great Britain and Norway', story: 'In the 1970s there were hardly any herring left in the North Sea. Countries agreed to stop fishing for them for about four years, and the herring came back. Resting a fishing ground really works!' },
  { id: 'humboldt', name: 'The Humboldt Current', fish: 'anchovies', emoji: '🐟', coins: 2, sea: 'off Peru and Chile', story: 'Cold water full of food rises up here and feeds giant schools of anchovies. In the early 1970s, too much fishing and a warm El Niño year made them crash. Now Peru closes the fishing when there are too many baby fish.' },
  { id: 'benguela', name: 'The Benguela Current', fish: 'sardines', emoji: '🐟', coins: 2, sea: 'off southwest Africa', story: 'Boats caught so many sardines off Namibia that they almost disappeared, and jellyfish took over part of the sea. African penguins eat sardines too, so they went hungry.' },
  { id: 'kuroshio', name: 'The Kuroshio Current', fish: 'bluefin tuna', emoji: '🐟', coins: 4, sea: 'the Pacific, off Japan', story: 'Pacific bluefin tuna can grow longer than a car is wide and swim across the whole ocean! They were badly overfished. Countries agreed to catch fewer, especially young ones, and the tuna came back faster than scientists expected.' },
  { id: 'bering', name: 'The Bering Sea', fish: 'pollock', emoji: '🐟', coins: 3, sea: 'between Alaska and Russia', story: 'Every year scientists count the pollock here and set a limit on how many can be caught. That is one reason there are still plenty of them. Pollock is what many fish sticks are made of!' },
];
export const groundById = (id: string) => GROUNDS.find((g) => g.id === id);
export const groundDir = (id: string) => dirAt(...GROUND_AT[id]);
export { GROUND_R };

export const FULL = 10; // a healthy ground: this many crates of fish
export const LOW = 5; // under half: they come back slowly
export const CLOSED = 2; // almost none left: closed until they recover
export const HOLD = 5; // crates your boat can carry
const FAST = 60, SLOW = 180; // seconds for one more crate's worth of fish to grow up
/** how many fish there are after some seconds of rest */
export function regrow(stock: number, secs: number): number {
  let s = Math.max(0, stock), t = Math.max(0, secs);
  while (t > 0 && s < FULL) { const rate = s < LOW ? SLOW : FAST, to = s < LOW ? LOW : FULL, need = (to - s) * rate; if (t < need) { s += t / rate; t = 0; } else { s = to; t -= need; } }
  return Math.min(FULL, s);
}
