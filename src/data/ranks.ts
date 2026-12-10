// Space Explorer ranks: everyone starts as a Space Cadet. Missions earn Mission XP, and each new rank
// gives a badge everyone can see on your name tag, plus a reward (like ranking up in big games).
// The names follow a real astronaut's path: candidates train for about two years before they become
// astronauts, then fly as engineers, specialists and pilots before they command missions and stations.
import { SPACE_MISSIONS } from './spaceMissions';
import type { Space } from '../store/space';

export type Tier = 'bronze' | 'silver' | 'gold' | 'legend';
export type Reward = { kind: 'outfit' | 'pet' | 'blaster' | 'backpack' | 'coins' | 'trail'; id?: string; n?: number; label: string };
export type Rank = { n: number; name: string; xp: number; tier: Tier; chevrons: number; stars: number; emoji: string; what: string; reward: Reward | null };

export const RANKS: Rank[] = [
  { n: 0, name: 'Space Cadet', xp: 0, tier: 'bronze', chevrons: 1, stars: 0, emoji: '🔰', what: 'Every explorer starts here, at space camp.', reward: null },
  { n: 1, name: 'Cadet First Class', xp: 60, tier: 'bronze', chevrons: 2, stars: 0, emoji: '🔰', what: 'You passed your first flight tests!', reward: { kind: 'outfit', id: 'shades', label: '😎 Space Shades for your pet' } },
  { n: 2, name: 'Astronaut Candidate', xp: 150, tier: 'bronze', chevrons: 3, stars: 0, emoji: '🥉', what: 'NASA calls new trainees “Astronaut Candidates.” Real ones train for about two years!', reward: { kind: 'blaster', n: 1, label: '💥 Twin Blaster for your rocket' } },
  { n: 3, name: 'Astronaut', xp: 300, tier: 'silver', chevrons: 1, stars: 1, emoji: '🥈', what: 'You earned your astronaut wings! Real astronauts get a silver pin after training and a gold one after their first spaceflight.', reward: { kind: 'outfit', id: 'helmet', label: '🪖 Mini space helmet for your pet' } },
  { n: 4, name: 'Flight Engineer', xp: 500, tier: 'silver', chevrons: 2, stars: 1, emoji: '🥈', what: 'Flight engineers keep the spacecraft working and fix things in space.', reward: { kind: 'backpack', n: 1, label: '🎒 Bigger backpack (40 spaces)' } },
  { n: 5, name: 'Mission Specialist', xp: 750, tier: 'silver', chevrons: 3, stars: 1, emoji: '🥈', what: 'Mission specialists run the science experiments and go on spacewalks.', reward: { kind: 'pet', id: 'blip', label: '👽 Blip the alien pet' } },
  { n: 6, name: 'Pilot', xp: 1050, tier: 'gold', chevrons: 1, stars: 2, emoji: '🥇', what: 'Pilots fly the spacecraft and dock with space stations.', reward: { kind: 'blaster', n: 2, label: '💥 Mega Blaster for your rocket' } },
  { n: 7, name: 'Mission Commander', xp: 1400, tier: 'gold', chevrons: 2, stars: 2, emoji: '🥇', what: 'The commander is in charge of the whole crew and the mission.', reward: { kind: 'pet', id: 'comet', label: '☄️ Zip the comet pet' } },
  { n: 8, name: 'Station Commander', xp: 1800, tier: 'gold', chevrons: 3, stars: 2, emoji: '🥇', what: 'Station commanders lead everyone living on a space station for months.', reward: { kind: 'backpack', n: 2, label: '🎒 Giant backpack (80 spaces)' } },
  { n: 9, name: 'Chief Astronaut', xp: 2300, tier: 'legend', chevrons: 3, stars: 3, emoji: '🏆', what: 'The Chief of the Astronaut Office leads all the astronauts.', reward: { kind: 'outfit', id: 'crown', label: '👑 Royal crown for your pet + 200 coins' } },
  { n: 10, name: 'Space Legend', xp: 3000, tier: 'legend', chevrons: 3, stars: 4, emoji: '💎', what: 'You explored the whole solar system. Kids everywhere will know your name tag!', reward: { kind: 'pet', id: 'starfish', label: '⭐ Twinkle the star pet + a golden name tag' } },
];
export const TIER_COLORS: Record<Tier, [string, string, string]> = {
  bronze: ['#e2a06a', '#b0663a', '#7a3f1f'],
  silver: ['#f2f5fa', '#b7c1d1', '#6f7c92'],
  gold: ['#ffe680', '#ffc21f', '#b57e00'],
  legend: ['#d8f4ff', '#a98bff', '#ff5fa2'],
};

/** Mission XP comes from everything you've finished, so nothing ever gets lost */
export function xpOf(s: Space): number {
  let xp = 0;
  for (const id of s.gdone) xp += SPACE_MISSIONS.find((m) => m.id === id)?.xp || 0;
  xp += s.quests.length * 35; // planet missions from the town guides
  xp += Math.max(0, s.survived.length - 1) * 50; // survival missions (Earth doesn't have one)
  xp += Math.min(150, Math.floor(s.recycled / 5) * 5); // a little for cleaning up space
  xp += s.sky.length * 5;
  return xp;
}
export const rankFor = (xp: number) => { let r = RANKS[0]; for (const k of RANKS) if (xp >= k.xp) r = k; return r; };
export const nextRank = (r: Rank) => RANKS[r.n + 1] || null;
