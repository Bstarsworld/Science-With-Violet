// The holiday calendar for Violet Town (the town on Earth). Every day the game checks the kid's own clock and
// decorates Earth for whatever holiday is coming up, the same way every year: dates that move (Easter,
// Thanksgiving, Lunar New Year, Diwali) are worked out here. The 3D decorations live in three/Holiday.tsx.
import { useEffect, useState } from 'react';

export type HolidayId =
  | 'newyear' | 'lunar' | 'valentine' | 'pi' | 'shamrock' | 'easter' | 'earthday' | 'july4' | 'moon'
  | 'diwali' | 'halloween' | 'thanks' | 'xmas' | 'countdown';
export type Holiday = { id: HolidayId; emoji: string; title: string; note: string; year: number };

const DAY = 864e5;
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime(); // local midnight
/** Easter Sunday (the Gregorian "computus") */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return at(y, Math.floor(n / 31), (n % 31) + 1);
}
/** US Thanksgiving: the 4th Thursday of November */
const thanksgiving = (y: number) => { const first = new Date(y, 10, 1).getDay(); return at(y, 11, 1 + ((4 - first + 7) % 7) + 21); };
// these follow the moon, so they come from a table (add more years here as they come up)
const LUNAR: Record<number, [number, number]> = { 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11] };
const DIWALI: Record<number, [number, number]> = { 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2] };

/** [id, first day, last day] for one year; the first match wins, so short holidays go before long ones */
function calendar(y: number): [HolidayId, number, number][] {
  const e = easter(y), t = thanksgiving(y), lu = LUNAR[y], dw = DIWALI[y];
  const list: [HolidayId, number, number][] = [
    ['pi', at(y, 3, 14), at(y, 3, 14)],
    ['earthday', at(y, 4, 22), at(y, 4, 22)],
    ['moon', at(y, 7, 20), at(y, 7, 20)],
    ['newyear', at(y, 1, 1), at(y, 1, 7)],
    ['valentine', at(y, 2, 10), at(y, 2, 14)],
    ['shamrock', at(y, 3, 15), at(y, 3, 17)],
    ['easter', e - 6 * DAY, e],
    ['july4', at(y, 7, 1), at(y, 7, 4)],
    ['halloween', at(y, 10, 24), at(y, 10, 31)],
    ['thanks', t - 3 * DAY, t + DAY],
    ['xmas', at(y, 12, 1), at(y, 12, 25)],
    ['countdown', at(y, 12, 26), at(y, 12, 31)],
  ];
  if (lu) list.splice(3, 0, ['lunar', at(y, lu[0], lu[1]) - 2 * DAY, at(y, lu[0], lu[1]) + 2 * DAY]);
  if (dw) list.splice(3, 0, ['diwali', at(y, dw[0], dw[1]) - 2 * DAY, at(y, dw[0], dw[1]) + DAY]);
  return list;
}

const INFO: Record<HolidayId, (y: number) => Omit<Holiday, 'id' | 'year'>> = {
  newyear: (y) => ({ emoji: '🎆', title: `Happy New Year ${y}!`, note: 'Fireworks over Violet Town!' }),
  lunar: () => ({ emoji: '🏮', title: 'Happy Lunar New Year!', note: 'Red lanterns for luck and a happy new year.' }),
  valentine: () => ({ emoji: '💖', title: 'Happy Valentine’s Day!', note: 'Tell a friend they’re awesome!' }),
  pi: () => ({ emoji: '🥧', title: 'Happy Pi Day!', note: 'π = 3.14159… March 14 is 3/14!' }),
  shamrock: () => ({ emoji: '☘️', title: 'Happy St. Patrick’s Day!', note: 'Find the rainbow in Violet Town!' }),
  easter: () => ({ emoji: '🐣', title: 'Happy Easter!', note: 'Spring is here. Look for the giant eggs!' }),
  earthday: () => ({ emoji: '🌍', title: 'Happy Earth Day!', note: 'Our planet is the only one with life. Let’s take care of it!' }),
  july4: () => ({ emoji: '🎆', title: 'Happy 4th of July!', note: 'Fireworks over Violet Town!' }),
  moon: () => ({ emoji: '🌕', title: 'Happy Moon Landing Day!', note: 'Apollo 11 landed on the Moon on July 20, 1969.' }),
  diwali: () => ({ emoji: '🪔', title: 'Happy Diwali!', note: 'The festival of lights!' }),
  halloween: () => ({ emoji: '🎃', title: 'Happy Halloween!', note: 'Spooky, silly pumpkins all over town!' }),
  thanks: () => ({ emoji: '🦃', title: 'Happy Thanksgiving!', note: 'What are you thankful for today?' }),
  xmas: () => ({ emoji: '🎄', title: 'Merry Christmas!', note: 'Snow has fallen on Violet Town!' }),
  countdown: (y) => ({ emoji: '🎉', title: `Countdown to ${y + 1}!`, note: 'Get ready for the New Year!' }),
};

// dev only: ?holiday=xmas shows a holiday any day, and ?now=2026-12-31T23:59:45 pretends it's another time
const qs = import.meta.env.DEV && typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
const FORCE = (qs?.get('holiday') || null) as HolidayId | null;
const SHIFT = qs?.get('now') ? new Date(qs.get('now')!).getTime() - Date.now() : 0;
/** the time right now on the kid's device (local time, so midnight is their own midnight) */
export const nowMs = () => Date.now() + (Number.isFinite(SHIFT) ? SHIFT : 0);

export function holidayAt(ms: number): Holiday | null {
  const d = new Date(ms), y = d.getFullYear(), day = at(y, d.getMonth() + 1, d.getDate());
  if (FORCE && FORCE in INFO) return { id: FORCE, year: y, ...INFO[FORCE](y) };
  for (const [id, from, to] of calendar(y)) if (day >= from && day <= to) return { id, year: y, ...INFO[id](y) };
  return null;
}
/** midnight starting next year, for the countdown */
export const newYearAt = (ms: number) => new Date(new Date(ms).getFullYear() + 1, 0, 1).getTime();

/** today's holiday; switches by itself when the date changes (even at midnight on New Year's Eve) */
export function useHoliday(): Holiday | null {
  const [h, setH] = useState(() => holidayAt(nowMs()));
  useEffect(() => {
    const t = setInterval(() => setH((old) => { const n = holidayAt(nowMs()); return n?.id === old?.id && n?.year === old?.year ? old : n; }), 1000);
    return () => clearInterval(t);
  }, []);
  return h;
}
/** the season on the kid's clock (northern half of the world): winter Dec–Feb, spring Mar–May, summer Jun–Aug, fall Sep–Nov */
export type Season = 'winter' | 'spring' | 'summer' | 'fall';
const FORCE_SEASON = (qs?.get('season') || null) as Season | null; // dev only: ?season=fall
export const seasonAt = (ms: number): Season => {
  if (FORCE_SEASON) return FORCE_SEASON;
  const m = new Date(ms).getMonth();
  return m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'fall';
};
export function useSeason(): Season {
  const [v, setV] = useState(() => seasonAt(nowMs()));
  useEffect(() => { const t = setInterval(() => setV(seasonAt(nowMs())), 60000); return () => clearInterval(t); }, []);
  return v;
}
/** a clock that ticks every second (for the countdown) */
export function useNow(every = 1000) {
  const [t, setT] = useState(nowMs);
  useEffect(() => { const i = setInterval(() => setT(nowMs()), every); return () => clearInterval(i); }, [every]);
  return t;
}
