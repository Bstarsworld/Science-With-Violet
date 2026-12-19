// The Moon BattleBot Arena: robot parts (each with a real science fact), game modes and coin prizes.
// No three.js in here. The arena itself is three/Arena.tsx, the menus are components/ArenaView.tsx.

export type PartSlot = 'chassis' | 'weapon' | 'armor' | 'wheels' | 'top';
export type BotPart = { id: string; slot: PartSlot; name: string; emoji: string; price: number; fact: string; hp?: number; speed?: number; power?: number; turn?: number; weight?: number; reach?: number; spin?: number; attack?: number };

// how a robot is built (only ids, so it's tiny to save)
export type BotBuild = { name: number; chassis: string; weapon: string; armor: string; wheels: string; top: string; color: number };

export const BOT_COLORS = ['#ff5f5f', '#46c2ff', '#ffd23f', '#3ee0b5', '#b07cff', '#ff9ad0', '#ff7a3d', '#e8e4ff', '#2b2f3a', '#7bdc5a'];
export const BOT_NAMES = ['Crater Crusher', 'Moon Masher', 'Regolith Rex', 'Lunar Lugnut', 'Sir Spins-a-Lot', 'Tranquility Tank', 'Bolt Buddy', 'Gravity Grinder', 'Orbit Ox', 'Cosmic Clank', 'Dusty Dynamo', 'Tiny Titan', 'Captain Gears', 'Sparky Sprocket', 'Rover Rumble', 'Helium Hammer'];

export const BOT_PARTS: BotPart[] = [
  // ---------------- chassis: the robot's body
  { id: 'c-wedge', slot: 'chassis', name: 'Wedge', emoji: '🔺', price: 0, hp: 100, speed: 1, turn: 1, weight: 1, fact: 'A wedge is a simple machine, like a ramp. A low wedge slides under the other robot and lifts it off its wheels.' },
  { id: 'c-box', slot: 'chassis', name: 'Box Tank', emoji: '🟫', price: 40, hp: 130, speed: 0.85, turn: 0.85, weight: 1.3, fact: 'A box shape is strong and roomy inside, which is why lots of satellites are shaped like boxes.' },
  { id: 'c-dome', slot: 'chassis', name: 'Dome Shell', emoji: '🐢', price: 70, hp: 120, speed: 0.95, turn: 1, weight: 1.15, fact: 'Domes spread a hit out over the whole shell, like a turtle shell or an egg. Space capsules use curved shapes for the same reason.' },
  { id: 'c-rover', slot: 'chassis', name: 'Moon Rover', emoji: '🚙', price: 90, hp: 105, speed: 1.15, turn: 1.1, weight: 0.95, fact: 'In 1970 the Soviet Lunokhod 1 became the first robot to drive on another world. People on Earth steered it by remote control.' },
  // ---------------- weapons
  { id: 'w-punch', slot: 'weapon', name: 'Boxing Arms', emoji: '🥊', price: 0, power: 22, reach: 1.9, fact: 'Every punch pushes back on the puncher too. That’s Newton’s third law: for every push there’s an equal push the other way.' },
  { id: 'w-flipper', slot: 'weapon', name: 'Flipper', emoji: '🛹', price: 35, power: 14, reach: 1.8, fact: 'Robot flippers are often powered by squeezed air. On the Moon, gravity is only about 1/6 of Earth’s, so a flipped robot flies way higher!' },
  { id: 'w-saw', slot: 'weapon', name: 'Buzz Saw', emoji: '🪚', price: 50, power: 26, reach: 1.7, fact: 'Sparks are tiny bits of metal that get so hot from rubbing (friction) that they glow.' },
  { id: 'w-hammer', slot: 'weapon', name: 'Hammer', emoji: '🔨', price: 70, power: 34, reach: 2.1, fact: 'A hammer turns a big swing into one huge hit. The longer the arm, the faster the head moves at the end.' },
  { id: 'w-drum', slot: 'weapon', name: 'Spinning Drum', emoji: '🥁', price: 100, power: 32, reach: 1.7, fact: 'A spinning drum stores energy like a flywheel. Some spacecraft spin flywheels (called reaction wheels) to turn without using fuel. The Hubble Space Telescope has them!' },
  { id: 'w-bar', slot: 'weapon', name: 'Spinner Bar', emoji: '➖', price: 140, power: 42, reach: 2.2, fact: 'Spinning things store energy. Spin it twice as fast and it stores four times the energy!' },
  // ---------------- armor
  { id: 'a-alu', slot: 'armor', name: 'Aluminum', emoji: '🥫', price: 0, hp: 0, speed: 1, fact: 'Aluminum is light and easy to shape. Lots of spacecraft and rocket parts are made of it.' },
  { id: 'a-carbon', slot: 'armor', name: 'Carbon Fiber', emoji: '🖤', price: 45, hp: 15, speed: 1.08, fact: 'Carbon fiber is made of tiny threads of carbon. For its weight it’s stronger than steel, and some rockets, like Rocket Lab’s Electron, are built from it.' },
  { id: 'a-steel', slot: 'armor', name: 'Stainless Steel', emoji: '🛡️', price: 60, hp: 40, speed: 0.88, fact: 'Steel is heavy but really tough and handles heat well. SpaceX builds its giant Starship rocket out of stainless steel.' },
  { id: 'a-titan', slot: 'armor', name: 'Titanium', emoji: '💎', price: 120, hp: 35, speed: 1.02, fact: 'Titanium is about as strong as steel but about 40% lighter. It’s used in jet engines and spacecraft.' },
  // ---------------- wheels
  { id: 'h-rubber', slot: 'wheels', name: 'Rubber Wheels', emoji: '⚫', price: 0, speed: 1, turn: 1, weight: 1, fact: 'Rubber grips the floor because of friction. Without friction, wheels would just spin in place!' },
  { id: 'h-mesh', slot: 'wheels', name: 'Moon Mesh Wheels', emoji: '🕸️', price: 40, speed: 1.12, turn: 1, weight: 0.95, fact: 'The Apollo moon buggy had wheels made of woven steel wire instead of air-filled tires, because rubber tires don’t hold up well in the airless cold and heat of the Moon.' },
  { id: 'h-tread', slot: 'wheels', name: 'Tank Treads', emoji: '🛞', price: 60, speed: 0.9, turn: 0.9, weight: 1.35, fact: 'Treads spread out the weight. NASA’s giant crawler carries huge rockets to the launch pad on treads!' },
  { id: 'h-mecanum', slot: 'wheels', name: 'Mecanum Wheels', emoji: '⚙️', price: 90, speed: 1.05, turn: 1.35, weight: 1, fact: 'Mecanum wheels have little rollers set at an angle, so a robot can slide sideways. A Swedish inventor named Bengt Ilon came up with them in 1973.' },
  // ---------------- spin tops (for the Spin Stadium)
  { id: 't-balance', slot: 'top', name: 'Balance Top', emoji: '🌀', price: 0, spin: 1, attack: 1, weight: 1, fact: 'A spinning top stays up because of the gyroscope effect: spinning things resist being tipped over.' },
  { id: 't-attack', slot: 'top', name: 'Attack Top', emoji: '⚡', price: 50, spin: 0.85, attack: 1.4, weight: 1, fact: 'Sharp edges hit harder because all the push lands on a small spot. That’s called pressure.' },
  { id: 't-defense', slot: 'top', name: 'Defense Top', emoji: '🛡️', price: 50, spin: 1, attack: 0.85, weight: 1.45, fact: 'Heavy things are hard to push around. Scientists call that inertia.' },
  { id: 't-stamina', slot: 'top', name: 'Stamina Top', emoji: '⏳', price: 80, spin: 1.35, attack: 0.8, weight: 0.95, fact: 'A tiny, smooth tip means less friction, so the top keeps spinning longer. Space telescopes use gyroscopes to sense which way they’re pointing.' },
];
export const botPart = (id: string) => BOT_PARTS.find((p) => p.id === id)!;
export const partsFor = (slot: PartSlot) => BOT_PARTS.filter((p) => p.slot === slot);
export const STARTER: BotBuild = { name: 0, chassis: 'c-wedge', weapon: 'w-punch', armor: 'a-alu', wheels: 'h-rubber', top: 't-balance', color: 0 };
export const FREE_PARTS = BOT_PARTS.filter((p) => p.price === 0).map((p) => p.id);
export const BAY_PRICE = [0, 60, 120, 200]; // robot bays: you can own up to 4 robots

// what a build adds up to
export function botStats(b: BotBuild) {
  const c = botPart(b.chassis), w = botPart(b.weapon), a = botPart(b.armor), h = botPart(b.wheels), t = botPart(b.top);
  return {
    hp: (c.hp || 100) + (a.hp || 0),
    speed: 7.5 * (c.speed || 1) * (a.speed || 1) * (h.speed || 1),
    turn: 2.8 * (c.turn || 1) * (h.turn || 1),
    weight: (c.weight || 1) * (h.weight || 1) * (1 + (a.hp || 0) / 120),
    power: w.power || 20, reach: w.reach || 1.8,
    spin: 100 * (t.spin || 1), attack: t.attack || 1, topWeight: t.weight || 1,
  };
}
// robots shared online are 3 small numbers: chassis, weapon and color (each 0-9)
export const CHASSIS_IDS = partsFor('chassis').map((p) => p.id), WEAPON_IDS = partsFor('weapon').map((p) => p.id);
export const botCode = (b: BotBuild) => Math.max(0, CHASSIS_IDS.indexOf(b.chassis)) * 100 + Math.max(0, WEAPON_IDS.indexOf(b.weapon)) * 10 + (b.color % 10);
export const fromCode = (n: number): BotBuild => ({ ...STARTER, chassis: CHASSIS_IDS[Math.floor(n / 100) % 10] || 'c-wedge', weapon: WEAPON_IDS[Math.floor(n / 10) % 10] || 'w-punch', color: Math.floor(n) % 10 });

// ---------------- game modes
export type ModeId = 'duel' | 'tag' | 'ctf' | 'koth' | 'spin';
export type Mode = { id: ModeId; name: string; emoji: string; how: string; teams: boolean; need: number; fixed: boolean; bots: number; mates: number; respawn: boolean; goal: number };
export const MODES: Mode[] = [
  { id: 'duel', name: '1v1 Duel', emoji: '🥊', how: 'Two robots, one arena! The match starts as soon as a second player steps in. Knock out the other robot to win.', teams: false, need: 2, fixed: true, bots: 1, mates: 0, respawn: false, goal: 0 },
  { id: 'tag', name: 'Tag Team 2v2', emoji: '🤝', how: 'Starts when 4 players are in: two teams of two. The last team with a robot still rolling wins!', teams: true, need: 4, fixed: true, bots: 3, mates: 1, respawn: false, goal: 0 },
  { id: 'ctf', name: 'Capture the Flag', emoji: '🚩', how: 'Any number of players on two teams. Grab the other team’s flag and drive it back to your base. First team to 3 captures wins!', teams: true, need: 2, fixed: false, bots: 3, mates: 1, respawn: true, goal: 3 },
  { id: 'koth', name: 'King of the Crater', emoji: '👑', how: 'Everyone for themselves! Stay in the glowing crater in the middle to score a point every second. First to 30 wins.', teams: false, need: 2, fixed: false, bots: 3, mates: 0, respawn: true, goal: 30 },
  { id: 'spin', name: 'Spin Stadium', emoji: '🌀', how: 'Launch your spin top into the bowl! Bash the others and knock them out of the ring. The last top still spinning wins.', teams: false, need: 2, fixed: false, bots: 3, mates: 0, respawn: false, goal: 0 },
];
export const modeById = (id: string) => MODES.find((m) => m.id === id) || MODES[0];
export const MODE_IDS = MODES.map((m) => m.id);
export const MATCH_SECS = 180;
export const PRIZE = { solo: { win: 20, play: 5 }, online: { win: 30, play: 10 }, ko: 5, cap: 10 } as const;

// ---------------- what goes over the wire (the game server just passes along 7 numbers; the town uses 8, so they never mix)
// [ code, x, z, heading(+7·hop), hp, flags + 16·points + 500·team, robot ]
//   code = 700 + mode·10 + stage   (stage 0 = in the lobby, 1 = playing, 2 = in the arena menus, not waiting)
// ready is only sent in the lobby (stage 0); after a match (stage 2) the same bit means "I won", so every screen agrees
export const F = { attack: 1, carry: 2, ready: 4, out: 8, won: 4 } as const;
export const encode = (mode: number, stage: number, x: number, z: number, h: number, hop: number, hp: number, flags: number, pts: number, team: number, robot: number) =>
  [700 + mode * 10 + stage, x, z, h + 7 * Math.round(Math.max(0, Math.min(100, hop * 4))), Math.max(0, Math.round(hp)), flags + 16 * Math.min(30, pts) + 500 * team, robot];
export function decode(d: number[]) {
  if (d.length !== 7 || d[0] < 700 || d[0] >= 760) return null;
  const c = Math.round(d[0]) - 700, k = Math.round(d[3] / 7), packed = Math.round(d[5]);
  return { mode: Math.floor(c / 10), stage: c % 10, x: d[1], z: d[2], h: d[3] - 7 * k, hop: k / 4, hp: d[4], flags: packed % 16, pts: Math.floor((packed % 500) / 16), team: Math.floor(packed / 500), robot: Math.round(d[6]) };
}

// ---------------- arena facts (shown on the loading screen and in the guide)
export const ARENA_FACTS = [
  'The Moon’s gravity is about 1/6 of Earth’s. A robot that weighs 60 kg on Earth would weigh as much as 10 kg here!',
  'Moon dust (regolith) is sharp and sticky because there is no wind or water to wear it smooth. It scratched the Apollo astronauts’ suits.',
  'There is no air on the Moon, so no sound travels there. In a real moon arena the crowd would watch the fight in total silence!',
  'Robots on the space station: Canada’s robot arm, Canadarm2, catches cargo ships and moves astronauts around on spacewalks.',
  'NASA sent a humanoid robot called Robonaut 2 to the space station in 2011 to test robot helpers for astronauts.',
  'It takes radio signals about 1.3 seconds to reach the Moon, so driving a moon robot from Earth feels a little laggy.',
];
