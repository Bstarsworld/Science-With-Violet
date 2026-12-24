// What kids can DO with everything in their homes: sleep in the bed, bounce on the trampoline, raid the fridge...
// Each item gets a little show made of steps (a pose for a few seconds). The poses are in three/poses.ts, the drawing is in
// three/RoomPlay.tsx, and walking there is in utils/actor.ts. Anything not listed here still does something fun (see playFor).
// Nothing here is saved, costs coins or gives coins: it's just for play.
import { itemById, type LabItem } from './labs.ts';

export const POSES = ['stand', 'sleep', 'rest', 'sit', 'jump', 'dance', 'drum', 'keys', 'strum', 'eat', 'drink', 'blow', 'peer', 'reach', 'stir', 'scrub', 'read', 'write', 'point',
  'pour', 'hammer', 'hug', 'cheer', 'twirl', 'wave', 'shoot', 'juggle', 'zap', 'ouch', 'sniff', 'flamingo', 'float', 'surf', 'ride', 'slide', 'swim', 'pianist'] as const; // friends' screens get these by number: only add to the end
export type PoseId = (typeof POSES)[number];
export const HOLDS = ['apple', 'carrot', 'cookie', 'cake', 'smoothie', 'cup', 'cocoa', 'popcorn', 'gum', 'book', 'chalk', 'can', 'hammer', 'wrench', 'spoon', 'guitar', 'cone', 'balloon', 'board', 'balls', 'slime', 'flask', 'pencil', 'food'] as const;
export type Hold = (typeof HOLDS)[number];
export const FXS = ['zzz', 'notes', 'hearts', 'stars', 'yum', 'steam', 'drops', 'bubbles', 'germs', 'space', 'lava', 'bolts', 'petals', 'ideas', 'code', 'party', 'fish', 'birds', 'toys', 'butterflies', 'balls', 'hoop', 'ouch', 'smoke', 'frogs'] as const;
export type Fx = (typeof FXS)[number];
export type Beat = 'snore' | 'boing' | 'drum' | 'piano' | 'guitar' | 'dance' | 'munch' | 'splash' | 'type' | 'hammer' | 'water' | 'zap' | 'pop' | 'chime' | 'gulp' | 'rumble' | 'squeak';
export type Move = 'bounce' | 'slide' | 'rock' | 'ramp' | 'float' | 'sway' | 'hop';
export type Step = { pose: PoseId; s: number; hold?: Hold; fx?: Fx; beat?: Beat };
export type Spot = [number, number, number, number]; // x, y, z and which way they face, seen from the item (its front is +z)
export type Play = {
  e: string; do: string; // the button: 😴 Sleep
  say: string; // what the box at the bottom says
  on?: Spot[]; // they hop up here (the spot closest to the tap). Without it they stand in front of the item
  steps: Step[];
  stay?: boolean; // the last step goes on until they tap somewhere else
  move?: Move; // how the kid moves around during the steps
  item?: 'shake' | 'bounce' | 'wobble' | 'rock' | 'launch'; // how the item itself moves
  toggle?: boolean; // a light: on and off
  dress?: boolean; // new colors for their outfit until they leave the room
};

const R = Math.PI / 2;
// the usual kinds
const nap = (spot: Spot, say: string, more: Partial<Play> = {}): Play => ({ e: '😴', do: 'Sleep', say, on: [spot], steps: [{ pose: 'sleep', s: 5, fx: 'zzz', beat: 'snore' }], ...more });
const seat = (y: number, z: number, xs: number[], say: string): Play => ({ e: '🪑', do: 'Sit down', say, on: xs.map((x) => [x, y - 0.33, z, 0] as Spot), steps: [{ pose: 'sit', s: 5 }], stay: true });
const snack = (say: string, hold: Hold, first?: Step, more: Partial<Play> = {}): Play => ({ e: '😋', do: 'Have a snack', say, steps: [first || { pose: 'reach', s: 0.8 }, { pose: 'eat', s: 3, hold, fx: 'yum', beat: 'munch' }], ...more });
const sip = (say: string, hold: Hold, more: Partial<Play> = {}): Play => ({ e: '🥤', do: 'Have a drink', say, steps: [{ pose: 'reach', s: 0.8 }, { pose: 'drink', s: 3, hold, fx: 'yum', beat: 'gulp' }], ...more });
const peek = (say: string, fx: Fx, s = 3.4): Play => ({ e: '👀', do: 'Look inside', say, steps: [{ pose: 'peer', s, fx, beat: 'chime' }, { pose: 'cheer', s: 1, fx: 'stars' }] });
const light = (say = 'Click! Tap it again to switch it back.'): Play => ({ e: '💡', do: 'Switch it', say, steps: [{ pose: 'reach', s: 0.9 }], toggle: true });
const water = (say: string): Play => ({ e: '💧', do: 'Water it', say, steps: [{ pose: 'pour', s: 3, hold: 'can', fx: 'drops', beat: 'water' }, { pose: 'cheer', s: 0.9, fx: 'petals' }], item: 'bounce' });
const party = (say: string, fx: Fx = 'notes'): Play => ({ e: '💃', do: 'Dance', say, steps: [{ pose: 'dance', s: 5, fx, beat: 'dance' }] });
const read = (say: string): Play => ({ e: '📖', do: 'Read a book', say, steps: [{ pose: 'reach', s: 0.8 }, { pose: 'read', s: 4.4, hold: 'book', fx: 'ideas' }] });
const admire = (e: string, what: string, say: string, fx: Fx = 'stars'): Play => ({ e, do: what, say, steps: [{ pose: 'point', s: 1.6, fx }, { pose: 'cheer', s: 1.2, fx, beat: 'chime' }] });
const outfit = (say: string): Play => ({ e: '👕', do: 'Dress up', say, steps: [{ pose: 'reach', s: 0.9 }, { pose: 'twirl', s: 1.8, fx: 'stars', beat: 'chime' }, { pose: 'cheer', s: 1 }], dress: true });
const study = (say: string, fx: Fx = 'stars'): Play => ({ e: '🔎', do: 'Study it', say, steps: [{ pose: 'peer', s: 2.2, fx, beat: 'chime' }, { pose: 'cheer', s: 1.2, fx }], item: 'wobble' });

export const PLAYS: Record<string, Play> = {
  // beds and naps: five sleepy seconds of Z's, then up they hop
  'bed-single': nap([0.56, 0.53, 0, R], 'Shhh… sweet dreams!'),
  'bed-bunk': nap([0.56, 1.36, 0, R], 'The top bunk is the best bunk. Good night!'),
  nappod: nap([0.56, 0.54, 0, R], 'Power nap time!'),
  hammock: nap([0.72, 0.4, 0, R], 'Swinging and snoozing…', { e: '🏝️', do: 'Swing and nap', steps: [{ pose: 'rest', s: 5, fx: 'zzz', beat: 'snore' }], move: 'sway' }),
  // seats: stay as long as you like
  couch: seat(0.56, 0.12, [-0.4, 0.4], 'Ahhh, so comfy!'), 'sofa-cloud': seat(0.55, 0.14, [-0.4, 0.4], 'Like sitting on a cloud!'), armchair: seat(0.54, 0.14, [0], 'The comfiest chair in the galaxy.'),
  beanbag: seat(0.44, 0.08, [0], 'Squish!'), stool: seat(0.59, 0, [0], 'Ready for some science!'), chair: seat(0.5, 0.04, [0], 'Is it snack time yet?'),
  bench: seat(0.45, 0.08, [-0.45, 0.45], 'What a nice spot to rest.'), 'floor-cushions': seat(0.38, 0.02, [0], 'A whole pile of cushions!'),
  // fun
  trampoline: { e: '🤸', do: 'Bounce', say: 'Boing! Boing! BOING!', on: [[0, 0.41, 0, 0]], steps: [{ pose: 'jump', s: 5.4, fx: 'stars', beat: 'boing' }], move: 'bounce' },
  ballpit: { e: '🏊', do: 'Jump in', say: 'Splash! Balls everywhere!', on: [[0, -0.3, 0, 0]], steps: [{ pose: 'swim', s: 5, fx: 'balls', beat: 'pop' }] },
  slide: { e: '🛝', do: 'Slide down', say: 'Wheeeee!', on: [[-0.62, 0.46, 0, R]], steps: [{ pose: 'slide', s: 2.3, fx: 'stars' }], move: 'slide' },
  'rocking-rocket': { e: '🚀', do: 'Ride it', say: '3, 2, 1… giddy up, rocket!', on: [[0.05, 0.42, 0, -R]], steps: [{ pose: 'ride', s: 5, fx: 'smoke', beat: 'squeak' }], move: 'rock', item: 'rock' },
  'skate-ramp': { e: '🛹', do: 'Skate', say: 'Look at that trick!', on: [[-0.2, 0.09, 0, R]], steps: [{ pose: 'surf', s: 5.2, hold: 'board', fx: 'stars' }], move: 'ramp' },
  arcade: { e: '🕹️', do: 'Play a game', say: 'Pew pew! New high score!', steps: [{ pose: 'keys', s: 4, fx: 'code', beat: 'zap' }, { pose: 'cheer', s: 1.2, fx: 'party' }], item: 'shake' },
  'drum-kit': { e: '🥁', do: 'Rock out', say: 'Boom, tss, boom boom, tss!', on: [[0, 0, -0.32, 0]], steps: [{ pose: 'drum', s: 5, fx: 'notes', beat: 'drum' }], item: 'shake' },
  piano: { e: '🎹', do: 'Play a song', say: 'What a beautiful song!', on: [[0, 0, 0.64, Math.PI]], steps: [{ pose: 'pianist', s: 5, fx: 'notes', beat: 'piano' }] },
  guitar: { e: '🎸', do: 'Play a song', say: 'Rock star!', steps: [{ pose: 'strum', s: 5, hold: 'guitar', fx: 'notes', beat: 'guitar' }] },
  hoop: { e: '🏀', do: 'Shoot hoops', say: 'Nothing but net!', steps: [{ pose: 'shoot', s: 4.5, fx: 'hoop', beat: 'boing' }, { pose: 'cheer', s: 1.1, fx: 'stars' }] },
  balloons: { e: '🎈', do: 'Float up', say: 'Up, up and away!', steps: [{ pose: 'float', s: 5, hold: 'balloon' }], move: 'float' },
  cone: { e: '🚧', do: 'Wear it', say: 'Ta-da! It’s a party hat now.', steps: [{ pose: 'dance', s: 4.4, hold: 'cone', fx: 'party', beat: 'dance' }] },
  discoball: party('Everybody dance!'), 'party-lights': party('It’s a party!', 'party'), neon: party('LAB PARTY!'),
  lavalamp: light('Blub, blub. Tap it again to switch it back.'), lamp: light(), 'lamp-mushroom': light(), 'side-table': light(), nightstand: light(),
  'tv-stand': { ...party('Time for Science TV! This song is stuck in my head.'), e: '📺', do: 'Watch TV' }, 'tv-wall': { ...party('3, 2, 1… LIFTOFF!', 'space'), e: '📺', do: 'Watch TV' },
  // bedroom
  dresser: outfit('A new look! It lasts until you leave.'), wardrobe: outfit('A new look! It lasts until you leave.'),
  'toy-chest': { e: '🧸', do: 'Play with toys', say: 'So many toys! Watch me juggle.', steps: [{ pose: 'reach', s: 0.8, fx: 'toys' }, { pose: 'juggle', s: 4, hold: 'balls', beat: 'pop' }] },
  teddy: { e: '🤗', do: 'Big hug', say: 'Awww! Teddy loves hugs.', steps: [{ pose: 'hug', s: 3.4, fx: 'hearts', beat: 'squeak' }], item: 'wobble' },
  mirror: { e: '🪞', do: 'Strike a pose', say: 'Looking good, scientist!', steps: [{ pose: 'wave', s: 1.4 }, { pose: 'twirl', s: 1.6, fx: 'stars' }, { pose: 'flamingo', s: 1.4, fx: 'stars', beat: 'chime' }] },
  // kitchen
  fridge: snack('Ooh, what’s in the fridge? An apple!', 'apple', { pose: 'peer', s: 1.4 }),
  stove: { e: '🍳', do: 'Cook', say: 'Sizzle, sizzle… dinner is ready!', steps: [{ pose: 'stir', s: 3.2, hold: 'spoon', fx: 'steam', beat: 'water' }, { pose: 'eat', s: 2.4, hold: 'food', fx: 'yum', beat: 'munch' }] },
  counter: snack('A crunchy snack from the counter.', 'apple', { pose: 'stir', s: 1.8, beat: 'type' }), 'dining-table': snack('Dinner time! Yum.', 'food'), 'fruit-bowl': snack('Crunch! Fresh fruit.', 'apple'),
  sink: { e: '🧼', do: 'Wash hands', say: 'Scrub, scrub! Bye-bye, germs.', steps: [{ pose: 'scrub', s: 3.6, fx: 'bubbles', beat: 'water' }, { pose: 'cheer', s: 1, fx: 'stars' }] },
  cake: { e: '🎂', do: 'Make a wish', say: 'Make a wish… and blow!', steps: [{ pose: 'blow', s: 1.5 }, { pose: 'cheer', s: 1.3, fx: 'party', beat: 'chime' }, { pose: 'eat', s: 2.6, hold: 'cake', fx: 'yum', beat: 'munch' }] },
  blender: { ...sip('Whirrrr! One pink smoothie.', 'smoothie'), e: '🥤', do: 'Make a smoothie', steps: [{ pose: 'reach', s: 1.8, beat: 'rumble' }, { pose: 'drink', s: 3, hold: 'smoothie', fx: 'yum', beat: 'gulp' }], item: 'shake' },
  vending: snack('Clunk! Out pops a cookie.', 'cookie', { pose: 'point', s: 1.2, beat: 'type' }, { item: 'shake' }), gumball: { e: '🍬', do: 'Get a gumball', say: 'Chew, chew… look at that bubble!', steps: [{ pose: 'reach', s: 0.9, beat: 'type' }, { pose: 'blow', s: 3.6, hold: 'gum' }, { pose: 'cheer', s: 0.9, fx: 'stars', beat: 'pop' }] },
  'water-cooler': sip('Glug, glug. So fresh!', 'cup'), 'coffee-table': sip('Mmm, warm cocoa.', 'cocoa', { do: 'Drink cocoa' }),
  // living room and study
  bookshelf: read('Once upon a time, in a galaxy far away…'), 'shelf-cube': read('This one is about dinosaurs!'), 'shelf-wall': read('This one is about the stars!'),
  desk: { e: '✏️', do: 'Draw', say: 'I drew a rocket!', steps: [{ pose: 'write', s: 3.6, hold: 'pencil', fx: 'ideas' }, { pose: 'cheer', s: 1 }] },
  table: { e: '🥁', do: 'Tap a beat', say: 'Tappity tap! This table is a drum.', steps: [{ pose: 'drum', s: 3.6, fx: 'notes', beat: 'type' }] },
  rug: { e: '🌀', do: 'Twirl', say: 'Wheee, so dizzy!', on: [[0, 0.02, 0, 0]], steps: [{ pose: 'twirl', s: 1.8, fx: 'stars' }] },
  // science gear
  microscope: peek('Tiny wiggly things! They look huge in here.', 'germs'), 'golden-microscope': peek('Everything looks golden in here!', 'germs'), telescope: { ...peek('I can see planets and stars!', 'space', 3.6), e: '🔭', do: 'Look at the stars' },
  beakers: { e: '⚗️', do: 'Mix it', say: 'A little pink, a little blue… POOF!', steps: [{ pose: 'pour', s: 2.6, hold: 'flask', fx: 'bubbles', beat: 'gulp' }, { pose: 'ouch', s: 1, fx: 'smoke', beat: 'pop' }, { pose: 'cheer', s: 1, fx: 'stars' }] },
  volcano: { e: '🌋', do: 'Make it erupt', say: 'Stand back… it’s erupting!', steps: [{ pose: 'pour', s: 1.4, hold: 'flask' }, { pose: 'cheer', s: 3, fx: 'lava', beat: 'rumble' }], item: 'shake' },
  computer: { e: '💻', do: 'Type', say: 'Beep boop. Writing some code!', steps: [{ pose: 'keys', s: 4, fx: 'code', beat: 'type' }, { pose: 'cheer', s: 1, fx: 'ideas' }] },
  dna: study('Round and round the twisty ladder goes!'), geode: study('Sparkly!'), globe: { ...study('Around the world we go! Where will it stop?', 'space'), e: '🌍', do: 'Spin it' },
  slime: { e: '🟢', do: 'Squish slime', say: 'Eww… I love it! Streeeetch.', steps: [{ pose: 'reach', s: 0.8, beat: 'gulp' }, { pose: 'scrub', s: 3.6, hold: 'slime', fx: 'bubbles', beat: 'gulp' }] },
  tesla: { e: '⚡', do: 'Zap', say: 'Bzzzt! My hair is tingling.', steps: [{ pose: 'zap', s: 2.8, fx: 'bolts', beat: 'zap' }, { pose: 'cheer', s: 1, fx: 'stars' }], item: 'shake' },
  robot: { ...party('Beep boop! The robot has moves.'), e: '🤖', do: 'Dance together', item: 'bounce' },
  rocketmodel: { e: '🚀', do: 'Launch it', say: '3, 2, 1… BLAST OFF!', steps: [{ pose: 'point', s: 1, beat: 'type' }, { pose: 'cheer', s: 3.4, fx: 'smoke', beat: 'rumble' }], item: 'launch' },
  fishtank: { e: '🐠', do: 'Feed the fish', say: 'Here, fishy fishy!', steps: [{ pose: 'pour', s: 3.4, hold: 'popcorn', fx: 'fish', beat: 'gulp' }, { pose: 'wave', s: 1.2, fx: 'hearts' }] },
  'jelly-tank': { e: '🪼', do: 'Wiggle along', say: 'Wiggle like a jellyfish!', steps: [{ pose: 'swim', s: 3.6, fx: 'bubbles', beat: 'gulp' }] },
  toolchest: { e: '🔧', do: 'Fix something', say: 'Righty tighty, lefty loosey!', steps: [{ pose: 'reach', s: 0.7 }, { pose: 'stir', s: 3, hold: 'wrench', beat: 'squeak' }, { pose: 'cheer', s: 1, fx: 'stars' }] },
  workbench: { e: '🔨', do: 'Build something', say: 'Bang, bang, bang! All fixed.', steps: [{ pose: 'hammer', s: 3.4, hold: 'hammer', fx: 'stars', beat: 'hammer' }, { pose: 'cheer', s: 1 }] },
  meteorite: study('A rock from outer space!', 'space'), 'butterfly-dome': { ...study('Hello, little butterflies!', 'butterflies'), e: '🦋', do: 'Say hello' },
  // garden
  plant: water('Drink up, little plant!'), tree: water('Grow, tree, grow!'), 'plant-monstera': water('Those leaves are huge!'), 'hanging-plant': water('A drink for the plant up high.'), 'flower-bed': { e: '🌷', do: 'Smell the flowers', say: 'Mmm, they smell so good!', steps: [{ pose: 'sniff', s: 3, fx: 'petals' }, { pose: 'cheer', s: 0.9, fx: 'hearts' }] },
  'tree-blossom': { e: '🌸', do: 'Shake the petals', say: 'It’s raining petals!', steps: [{ pose: 'reach', s: 1.4, fx: 'petals' }, { pose: 'twirl', s: 1.8, fx: 'petals', beat: 'chime' }], item: 'shake' },
  'veggie-patch': snack('A carrot, fresh from the garden!', 'carrot', { pose: 'sniff', s: 1.4 }, { e: '🥕', do: 'Pick a carrot' }),
  cactus: { e: '🌵', do: 'Touch it', say: 'Ouch! Pointy. Cactus spines keep hungry animals away.', steps: [{ pose: 'reach', s: 0.9 }, { pose: 'ouch', s: 1.8, fx: 'ouch', beat: 'boing' }], item: 'wobble' },
  birdbath: { e: '🐦', do: 'Feed the birds', say: 'Tweet tweet! They like you.', steps: [{ pose: 'pour', s: 2.8, hold: 'popcorn', fx: 'birds', beat: 'chime' }, { pose: 'wave', s: 1.3, fx: 'hearts' }] },
  pond: { e: '🐸', do: 'Hop like a frog', say: 'Ribbit! Ribbit!', steps: [{ pose: 'jump', s: 3.6, fx: 'frogs', beat: 'boing' }], move: 'hop' },
  flamingo: { e: '🦩', do: 'Stand on one leg', say: 'How long can you balance?', steps: [{ pose: 'flamingo', s: 4, fx: 'hearts' }], item: 'wobble' },
  // on the walls
  chalkboard: { e: '📝', do: 'Write', say: 'E = mc²… I’m a genius!', steps: [{ pose: 'write', s: 3.6, hold: 'chalk', fx: 'ideas', beat: 'type' }, { pose: 'cheer', s: 1 }] },
  window: { e: '👋', do: 'Wave outside', say: 'Hello out there!', steps: [{ pose: 'wave', s: 2.6, fx: 'hearts' }] }, curtains: { e: '👋', do: 'Wave outside', say: 'What a lovely day!', steps: [{ pose: 'wave', s: 2.6, fx: 'hearts' }] },
  trophies: { e: '🏆', do: 'Celebrate', say: 'We are the champions!', steps: [{ pose: 'cheer', s: 3, fx: 'party', beat: 'chime' }] },
  clock: admire('🕐', 'Tell the time', 'Tick, tock!'), 'poster-planets': admire('🪐', 'Name the planets', 'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune!', 'space'),
  'frame-cat': admire('🐱', 'Say meow', 'Meow! What a pretty kitty.', 'hearts'), 'frame-ocean': admire('⛵', 'Look at it', 'I can almost hear the waves.', 'bubbles'),
  // little friends and treats from around the galaxy
  'tr-spacefood': snack('Space food! Squeeze and slurp.', 'food'), 'sv-nyc-apple': snack('A bite of the Big Apple!', 'apple'), 'sv-ldn-tea': sip('Tea time! Pinkies up.', 'cocoa'), 'sv-st-plush': { e: '🤗', do: 'Big hug', say: 'So soft!', steps: [{ pose: 'hug', s: 3.2, fx: 'hearts' }] },
};
Object.assign(PLAYS, {
  'rug-rect': PLAYS.rug, 'rug-star': PLAYS.rug, 'poster-violet': { ...PLAYS['poster-planets'], e: '💜', do: 'Say hi', say: 'Hi, Violet!', steps: [{ pose: 'wave', s: 2.4, fx: 'hearts' }] }, 'poster-rockets': { ...PLAYS['poster-planets'], e: '🚀', do: 'Pick a favorite', say: 'I want to fly that one!' },
  'trophy-rookie': PLAYS.trophies, 'trophy-star': PLAYS.trophies, 'trophy-galaxy': PLAYS.trophies,
  // blocks: climb up and stand on top (the height is worked out when they tap)
  block: { e: '🧗', do: 'Climb up', say: 'I’m on top of the world!', on: [[0, 1, 0, 0]], steps: [{ pose: 'cheer', s: 1.2, fx: 'stars' }, { pose: 'stand', s: 1 }], stay: true },
} satisfies Record<string, Play>);
PLAYS.glass = PLAYS.glow = PLAYS.block;

/** what an item does. New items that nobody has written a show for yet get a friendly one. */
export function playFor(id: string, info: LabItem | undefined = itemById(id)): Play {
  const p = PLAYS[id]; if (p) return p;
  if (/lamp|glow/i.test(info?.name || '')) return light();
  if (/telescope/i.test(info?.name || '')) return PLAYS.telescope;
  if (info?.wall) return admire(info.emoji, 'Look at it', `The ${info.name}. So cool!`);
  return study(`The ${info?.name || 'treasure'}. So cool!`, info?.cat === 'trinket' ? 'space' : 'stars');
}
export const playSecs = (p: Play) => p.steps.reduce((n, s) => n + s.s, 0);
