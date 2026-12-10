// Shared by the game server and the website. Plain data only, no imports, so both sides can use it.
// Everything kids can "say" online lives in these lists. There is no free typing anywhere.

export const PROTOCOL = 3;
// Bump this when what we collect or how online play works changes. Every family is asked again.
export const CONSENT_VERSION = 1;

// Nicknames are built from two lists, plus a number. Kids never type a name online.
export const NICK_A = [
  'Cosmic', 'Bouncy', 'Zippy', 'Sparkly', 'Mighty', 'Clever', 'Giggly', 'Brave', 'Speedy', 'Fizzy',
  'Glowing', 'Curious', 'Super', 'Jolly', 'Lucky', 'Turbo', 'Stellar', 'Bubbly', 'Dazzling', 'Sunny',
  'Starry', 'Electric', 'Magnetic', 'Atomic', 'Frosty', 'Happy', 'Wobbly', 'Swift', 'Shiny', 'Daring',
  'Cheery', 'Snappy', 'Breezy', 'Nifty', 'Groovy', 'Twinkly', 'Peppy', 'Plucky', 'Zesty', 'Galactic',
] as const;
export const NICK_N = [
  'Otter', 'Comet', 'Panda', 'Robot', 'Rocket', 'Dino', 'Fox', 'Penguin', 'Koala', 'Narwhal',
  'Owl', 'Tiger', 'Dolphin', 'Falcon', 'Gecko', 'Llama', 'Meteor', 'Nebula', 'Quasar', 'Turtle',
  'Unicorn', 'Yeti', 'Beetle', 'Firefly', 'Jellyfish', 'Octopus', 'Axolotl', 'Hedgehog', 'Platypus', 'Squid',
  'Raccoon', 'Bunny', 'Puffin', 'Lynx', 'Moose', 'Walrus', 'Seal', 'Hawk', 'Badger', 'Lemur',
] as const;
export const nickOf = (a: number, n: number, num: number) => `${NICK_A[a]} ${NICK_N[n]} ${num}`;

// The only words kids can send each other.
export const PHRASES = [
  { e: '👋', t: 'Hi!' }, { e: '😊', t: 'Want to be friends?' }, { e: '🏃', t: 'Follow me!' }, { e: '👀', t: 'Over here!' },
  { e: '🧪', t: 'Let’s do science!' }, { e: '🔎', t: 'Let’s find treasures!' }, { e: '🏁', t: 'Race you!' }, { e: '🤩', t: 'Cool scientist!' },
  { e: '🚀', t: 'Awesome rocket!' }, { e: '🏡', t: 'Come see my lab!' }, { e: '💡', t: 'I found something!' }, { e: '🙏', t: 'Thank you!' },
  { e: '👍', t: 'Good job!' }, { e: '🤝', t: 'Good game!' }, { e: '⏳', t: 'Wait for me!' }, { e: '❓', t: 'Need help?' },
  { e: '😂', t: 'Ha ha!' }, { e: '👋', t: 'Bye! See you!' },
] as const;
export const EMOTES = [
  { id: 'wave', e: '👋', t: 'Wave' }, { id: 'dance', e: '🕺', t: 'Dance' }, { id: 'jump', e: '🦘', t: 'Jump' }, { id: 'cheer', e: '🎉', t: 'Cheer' },
  { id: 'five', e: '🙌', t: 'High five' }, { id: 'think', e: '🤔', t: 'Hmm' }, { id: 'wow', e: '😮', t: 'Wow' }, { id: 'heart', e: '💖', t: 'Heart' },
] as const;
export const REPORT_REASONS = [
  'Being mean with phrases or emotes',
  'Following me after I asked them to stop',
  'Spamming',
  'Cheating in a race',
  'Something else that felt wrong',
] as const;

// Worlds kids can travel to. A new walkable planet only needs a new id here and a scene on the site.
export const WORLDS = {
  island: { name: 'Science Island', emoji: '🏝️', cap: 24 },
  lab: { name: 'a friend’s lab', emoji: '🏡', cap: 8 },
  mission: { name: 'a team mission', emoji: '🛰️', cap: 4 },
  planet: { name: 'a planet town', emoji: '🪐', cap: 16 },
} as const;

// ---- Team missions: a crew of up to 4 lands on a planet and does a real science job together.
// Spots are the same on every device and on the server (seeded), so the server can check each pickup.
export const MISSION_R = 12; // radius of the mission planets
export const MISSION = { grabR: 2.0, pairR: 2.4, homeR: 3.4, slack: 2.0 } as const;
export const EXPEDITIONS = {
  comet: {
    name: 'Ice Core Drill', planet: 'Comet Cove', emoji: '☄️', kind: 'grab', n: 10, seed: 11,
    thing: 'ice core', things: 'ice cores',
    job: 'Drill 10 ice cores out of the comet, then fly them home together!',
    fact: 'In 2014 a real spacecraft called Rosetta landed a robot named Philae on a comet. Comets are like dirty snowballs: ice, dust and rock left over from when the planets formed.',
  },
  cloud: {
    name: 'Weather Station Fix', planet: 'Cloud Kingdom', emoji: '🌦️', kind: 'pair', n: 5, seed: 23,
    thing: 'weather station', things: 'weather stations',
    job: 'The storm knocked out 5 weather stations. Each one needs TWO scientists on its pad at the same time to fix it!',
    fact: 'Real scientists launch weather balloons twice a day from hundreds of places around the world. Together they measure wind, temperature and rain so we know what the weather will do.',
  },
  rust: {
    name: 'Rover Rescue', planet: 'Rusty Rock', emoji: '🛰️', kind: 'grab', n: 8, seed: 37,
    thing: 'rock sample', things: 'rock samples',
    job: 'The rover needs 8 rock samples. Find the shiny rocks, then meet at the rocket to blast off!',
    fact: 'On Mars, the Perseverance rover drills rock samples and seals them in tubes the size of a marker. One day a mission will bring them back to Earth for scientists to study.',
  },
} as const;
export type MissionId = keyof typeof EXPEDITIONS;
export const isMissionId = (v: unknown): v is MissionId => typeof v === 'string' && v in EXPEDITIONS;
/** where each job is: points on the planet's surface, kept away from the rocket (at the top) and from each other */
export function missionSpots(id: MissionId): [number, number, number][] {
  const def = EXPEDITIONS[id];
  let s = def.seed * 9973 + 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const out: [number, number, number][] = [];
  for (let tries = 0; out.length < def.n && tries < 2000; tries++) {
    const lat = (-55 + rnd() * 110) * Math.PI / 180, lon = rnd() * Math.PI * 2;
    const p: [number, number, number] = [Math.cos(lat) * Math.cos(lon) * MISSION_R, Math.sin(lat) * MISSION_R, Math.cos(lat) * Math.sin(lon) * MISSION_R];
    if (p[1] > MISSION_R * 0.8) continue;
    if (out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < MISSION_R * 0.55)) continue;
    out.push(p);
  }
  return out;
}
export const ROCKET_SPOT: [number, number, number] = [0, MISSION_R, 0];
export type WorldId = keyof typeof WORLDS;
// the real planets, moons and the space station kids can land on (each has its own town crowds)
export const PLANET_IDS = ['mercury', 'venus', 'earth', 'moon', 'iss', 'mars', 'phobos', 'ceres', 'comet', 'jupiter', 'io', 'europa', 'ganymede', 'saturn', 'titan', 'enceladus', 'uranus', 'neptune', 'triton', 'pluto'] as const;
export const isPlanetId = (x: unknown): x is (typeof PLANET_IDS)[number] => typeof x === 'string' && (PLANET_IDS as readonly string[]).includes(x);
export const MAX_LABS = 24; // homes a kid can share with friends

export const RACE = { max: 6, min: 2, laps: 2, waitMs: 15000, countdownMs: 5000, trackLen: 665.7, maxSpeed: 85, finishGraceMs: 60000 } as const;

// Team races: two teams, points for where each pilot finishes, most points wins
export const TEAMS = [
  { name: 'Team Violet', e: '🟣', color: '#b07cff' },
  { name: 'Team Comet', e: '🟡', color: '#ffd23f' },
] as const;
export const TEAM_POINTS = [10, 8, 6, 5, 4, 3] as const;
/** points per team from the finishing order (pilots who didn't finish score 0); win = -1 for a tie */
export function teamScore(order: { tm?: number; time: number | null }[]): { pts: number[]; win: number } {
  const pts = TEAMS.map(() => 0);
  order.forEach((o, i) => { if (o.tm !== undefined && o.time !== null && pts[o.tm] !== undefined) pts[o.tm] += TEAM_POINTS[i] ?? 2; });
  const best = Math.max(...pts);
  const leaders = pts.flatMap((p, i) => (p === best ? [i] : []));
  // a tie goes to the team with the fastest pilot
  const win = leaders.length === 1 ? leaders[0] : (order.find((o) => o.time !== null && o.tm !== undefined && leaders.includes(o.tm))?.tm ?? -1);
  return { pts, win };
}

// Parent settings, chosen behind the grown-up check
export type Settings = { fo: boolean; races: boolean };

// ---- messages (short keys keep the bandwidth low) ----
export type FriendInfo = { id: number; nick: string; on: boolean; w?: WorldId; at?: string; lab?: boolean; labs?: string[]; race?: boolean };
export type PlayerInfo = { id: number; nick: string; look: Record<string, unknown> | null; d?: number[] };
export type RacerInfo = { id: number; nick: string; rocket: Record<string, unknown> | null; tm?: number };

export type ServerMsg =
  | { t: 'welcome'; id: number; tok?: string; nick: string; code: string; settings: Settings; friends: FriendInfo[]; reqs: { id: number; nick: string }[]; lab: boolean; labs?: string[]; note?: string }
  | { t: 'world'; w: WorldId; at?: string; key: string; owner?: number; crowd: number; others: PlayerInfo[] }
  | { t: 'join'; p: PlayerInfo }
  | { t: 'leave'; id: number }
  | { t: 'snap'; d: number[][] }
  | { t: 'look'; id: number; look: Record<string, unknown> }
  | { t: 'say'; id: number; i: number }
  | { t: 'emo'; id: number; i: number }
  | { t: 'friends'; friends: FriendInfo[]; reqs: { id: number; nick: string }[] }
  | { t: 'freq'; id: number; nick: string }
  | { t: 'inv'; id: number; nick: string; w: WorldId | 'race' }
  | { t: 'lab'; owner: number; nick: string; plot: string; lab: Record<string, unknown>; plots?: string[] }
  | { t: 'rlobby'; n: number; max: number; startsIn: number | null; owner?: number; team?: boolean; members: { id: number; nick: string; tm?: number }[] }
  | { t: 'rgo'; racers: RacerInfo[]; in: number; laps: number }
  | { t: 'rs'; d: number[][] }
  | { t: 'rleft'; id: number }
  | { t: 'rend'; order: { id: number; nick: string; time: number | null; tm?: number }[]; teams?: { pts: number[]; win: number } }
  | { t: 'mst'; p: MissionId; got: number[]; done: boolean; by?: number; i?: number } // team mission progress (by + i: who just did which job)
  | { t: 'ok'; what: string; info?: Record<string, unknown> }
  | { t: 'err'; code: string; msg: string }
  | { t: 'note'; msg: string }
  | { t: 'data'; data: Record<string, unknown> }
  | { t: 'pong'; c: number }
  | { t: 'bye'; why: string; msg: string };

export type ClientMsg =
  | { t: 'hi'; v: number; cv: number; tok?: string; pick?: [number, number]; settings: Settings; look?: unknown }
  | { t: 'look'; look: unknown }
  | { t: 'name'; pick: [number, number] }
  | { t: 'set'; settings: Settings }
  | { t: 'go'; w: WorldId; to?: number; at?: string } // at: which planet, for w 'planet'
  | { t: 'off' } // leave the current world
  | { t: 'm'; d: number[] }
  | { t: 'say'; i: number }
  | { t: 'emo'; i: number }
  | { t: 'fadd'; code: string }
  | { t: 'fok'; id: number }
  | { t: 'fno'; id: number }
  | { t: 'fdel'; id: number }
  | { t: 'inv'; id: number }
  | { t: 'block'; id: number }
  | { t: 'report'; id: number; why: number }
  | { t: 'lab'; plot: string; lab: unknown }
  | { t: 'unlab'; plot?: string } // no plot: make every lab private
  | { t: 'vlab'; id: number; plot?: string }
  | { t: 'rq'; rocket: unknown; with?: number; team?: boolean }
  | { t: 'rteam' } // switch to the other team (before the start)
  | { t: 'rmode'; team: boolean } // the race room's owner picks team race or everyone for themselves
  | { t: 'mgo'; p?: string; to?: number } // start or join a team mission (to: join a friend's crew)
  | { t: 'mget'; i: number } // I'm at job number i
  | { t: 'mhome' } // I'm at the rocket
  | { t: 'rstart' }
  | { t: 'rl' }
  | { t: 'rs'; d: number[] }
  | { t: 'rf'; time: number }
  | { t: 'export' }
  | { t: 'del' }
  | { t: 'ping'; c: number };
