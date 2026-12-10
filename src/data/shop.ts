// Everything a scientist can earn or buy with Science Coins across the galaxy:
// space pets and their outfits, trinkets from every planet (they go in your labs), space junk, and daily rewards.
// Prices are set so a few missions buy something fun, and the coolest things take a while.
import type { LabItem } from './labs';

// ------------------------------------------------------------------ space pets (they follow you everywhere)
export type PetKind = 'robo' | 'comet' | 'blip' | 'bunny' | 'rocky' | 'jelly' | 'ringcat' | 'waterbear' | 'owl' | 'starfish';
export type Pet = { id: PetKind; name: string; emoji: string; price: number; where?: string; color: string; what: string };
export const PETS: Pet[] = [
  { id: 'robo', name: 'Robo Pup', emoji: '🤖', price: 0, color: '#e8e4ff', what: 'Your first buddy. Beeps when it finds something cool!' },
  { id: 'blip', name: 'Blip the Alien', emoji: '👽', price: 40, color: '#9dff6b', what: 'A tiny friendly alien with wiggly antennas.' },
  { id: 'bunny', name: 'Moon Bunny', emoji: '🐰', price: 60, where: 'moon', color: '#ffffff', what: 'Hops super high in low gravity. Only sold on the Moon!' },
  { id: 'rocky', name: 'Rocky the Rover Pup', emoji: '🐶', price: 80, where: 'mars', color: '#d8653a', what: 'A red, dusty pup on wheels. Only sold on Mars!' },
  { id: 'waterbear', name: 'Tardi the Water Bear', emoji: '🐻', price: 90, where: 'earth', color: '#ffb8d8', what: 'Based on real tardigrades, tiny animals that survived a trip to space!' },
  { id: 'jelly', name: 'Cloud Jelly', emoji: '🪼', price: 120, where: 'jupiter', color: '#ff9ad0', what: 'Floats in the clouds like a jellyfish. Only sold on Jupiter!' },
  { id: 'ringcat', name: 'Ring Kitty', emoji: '🐱', price: 140, where: 'saturn', color: '#ffd23f', what: 'A cat with its very own ring. Only sold on Saturn!' },
  { id: 'comet', name: 'Comet Pup', emoji: '☄️', price: 160, where: 'comet', color: '#bfe8ff', what: 'A floating comet with a sparkly tail. Only sold on Comet 67P!' },
  { id: 'owl', name: 'Nebula Owl', emoji: '🦉', price: 200, where: 'neptune', color: '#7c4dff', what: 'Wise and purple, with starry wings. Only sold on Neptune!' },
  { id: 'starfish', name: 'Star Sprite', emoji: '⭐', price: 300, where: 'pluto', color: '#ffd23f', what: 'A glowing little star. The rarest pet in the galaxy, sold only on Pluto!' },
];
export const petById = (id: string) => PETS.find((p) => p.id === id);

export type Outfit = { id: string; name: string; emoji: string; price: number; color: string; kind: 'hat' | 'helmet' | 'bow' | 'scarf' | 'cape' | 'crown' | 'shades' | 'antenna' | 'party' };
export const OUTFITS: Outfit[] = [
  { id: 'bow-pink', name: 'Pink Bow', emoji: '🎀', price: 10, color: '#ff5fa2', kind: 'bow' },
  { id: 'scarf-blue', name: 'Cozy Scarf', emoji: '🧣', price: 12, color: '#46c2ff', kind: 'scarf' },
  { id: 'party', name: 'Party Hat', emoji: '🥳', price: 15, color: '#ffd23f', kind: 'party' },
  { id: 'shades', name: 'Cool Shades', emoji: '🕶️', price: 18, color: '#22183a', kind: 'shades' },
  { id: 'antenna', name: 'Glow Antennas', emoji: '📡', price: 20, color: '#3ee0b5', kind: 'antenna' },
  { id: 'helmet', name: 'Pet Space Helmet', emoji: '🫧', price: 25, color: '#d9f4ff', kind: 'helmet' },
  { id: 'cape-red', name: 'Super Cape', emoji: '🦸', price: 30, color: '#ff5f5f', kind: 'cape' },
  { id: 'cap', name: 'Pilot Cap', emoji: '🧢', price: 15, color: '#7c4dff', kind: 'hat' },
  { id: 'crown', name: 'Galaxy Crown', emoji: '👑', price: 60, color: '#ffd23f', kind: 'crown' },
];
export const outfitById = (id: string) => OUTFITS.find((o) => o.id === id);

// ------------------------------------------------------------------ trinkets: real science souvenirs from each world (they go in your labs)
type T = Omit<LabItem, 'cat' | 'w' | 'd'> & { planet: string; rarity: 'common' | 'rare' | 'legendary' };
const t = (x: T): LabItem & { planet: string; rarity: T['rarity'] } => ({ ...x, cat: 'trinket', w: 1, d: 1 });
export const TRINKETS = [
  // Earth
  t({ id: 'tr-fossil', name: 'Ammonite Fossil', emoji: '🐚', price: 15, planet: 'earth', rarity: 'common', research: 1, fact: 'Ammonites swam in Earth’s oceans for over 300 million years. Their shells turned into stone fossils.' }),
  t({ id: 'tr-globe', name: 'Glow Earth Globe', emoji: '🌍', price: 25, planet: 'earth', rarity: 'common', research: 1, fact: 'Earth is the only planet we know of with life.' }),
  t({ id: 'tr-balloon', name: 'Weather Balloon', emoji: '🎈', price: 35, planet: 'earth', rarity: 'rare', research: 2, fact: 'Weather balloons are launched twice a day from hundreds of places around the world.' }),
  // Moon
  t({ id: 'tr-moonrock', name: 'Moon Rock', emoji: '🪨', price: 30, planet: 'moon', rarity: 'common', research: 2, fact: 'Apollo astronauts brought 382 kg of Moon rocks back to Earth.' }),
  t({ id: 'tr-bootprint', name: 'Boot Print Cast', emoji: '👣', price: 45, planet: 'moon', rarity: 'rare', research: 2, fact: 'With no wind on the Moon, astronaut footprints stay put.' }),
  t({ id: 'tr-lander', name: 'Apollo Lander Model', emoji: '🚀', price: 90, planet: 'moon', rarity: 'legendary', research: 4, fact: 'Apollo 11 landed on the Moon on July 20, 1969.' }),
  // ISS
  t({ id: 'tr-spacefood', name: 'Space Food Pouch', emoji: '🥫', price: 20, planet: 'iss', rarity: 'common', research: 1, fact: 'Astronauts drink from pouches with straws, because floating drinks would make a mess!' }),
  t({ id: 'tr-cupola', name: 'Cupola Window', emoji: '🪟', price: 70, planet: 'iss', rarity: 'rare', research: 3, wall: true, fact: 'The Cupola is the ISS’s big window, where astronauts take pictures of Earth.' }),
  // Mercury
  t({ id: 'tr-messenger', name: 'MESSENGER Model', emoji: '🛰️', price: 60, planet: 'mercury', rarity: 'rare', research: 3, fact: 'MESSENGER orbited Mercury from 2011 to 2015 and found ice at its poles.' }),
  t({ id: 'tr-hotplate', name: 'Sun-Baked Rock', emoji: '🔥', price: 25, planet: 'mercury', rarity: 'common', research: 1, fact: 'Mercury’s daytime ground gets to about 430 °C.' }),
  // Venus
  t({ id: 'tr-cloudglobe', name: 'Cloud City Snow Globe', emoji: '🔮', price: 35, planet: 'venus', rarity: 'common', research: 1, fact: '50 km above Venus, the air is almost like Earth’s.' }),
  t({ id: 'tr-magellan', name: 'Magellan Radar Map', emoji: '🗺️', price: 65, planet: 'venus', rarity: 'rare', research: 3, wall: true, fact: 'The Magellan spacecraft used radar to see through Venus’s clouds and map its surface.' }),
  // Mars
  t({ id: 'tr-blueberry', name: 'Mars Blueberry Jar', emoji: '🫐', price: 30, planet: 'mars', rarity: 'common', research: 2, fact: '“Blueberries” are tiny round stones of hematite found by the Opportunity rover.' }),
  t({ id: 'tr-ingenuity', name: 'Ingenuity Helicopter', emoji: '🚁', price: 80, planet: 'mars', rarity: 'rare', research: 3, fact: 'Ingenuity made the first powered flight on another planet in 2021.' }),
  t({ id: 'tr-olympus', name: 'Olympus Mons Model', emoji: '🌋', price: 140, planet: 'mars', rarity: 'legendary', research: 5, fact: 'Olympus Mons is about 22 km tall, the biggest volcano in the solar system.' }),
  // Phobos, Ceres, comet
  t({ id: 'tr-potato', name: 'Phobos Potato Rock', emoji: '🥔', price: 25, planet: 'phobos', rarity: 'common', research: 1, fact: 'Phobos is lumpy like a potato because it’s too small for gravity to pull it round.' }),
  t({ id: 'tr-salt', name: 'Ceres Salt Crystal', emoji: '🧂', price: 30, planet: 'ceres', rarity: 'common', research: 2, fact: 'Dawn found bright salt in Occator Crater on Ceres.' }),
  t({ id: 'tr-philae', name: 'Philae Lander Model', emoji: '🛰️', price: 75, planet: 'comet', rarity: 'rare', research: 3, fact: 'Philae was the first spacecraft to land on a comet, in 2014.' }),
  // Jupiter + moons
  t({ id: 'tr-redspot', name: 'Great Red Spot Lamp', emoji: '🔴', price: 60, planet: 'jupiter', rarity: 'rare', research: 3, fact: 'The Great Red Spot is a storm bigger than Earth.' }),
  t({ id: 'tr-juno', name: 'Juno Spacecraft Model', emoji: '🛰️', price: 110, planet: 'jupiter', rarity: 'legendary', research: 4, fact: 'Juno has three giant solar panels and has studied Jupiter since 2016.' }),
  t({ id: 'tr-sulfur', name: 'Io Sulfur Crystal', emoji: '💛', price: 35, planet: 'io', rarity: 'common', research: 2, fact: 'Io’s volcanoes spray sulfur that paints it yellow.' }),
  t({ id: 'tr-icecore', name: 'Europa Ice Core', emoji: '🧊', price: 45, planet: 'europa', rarity: 'rare', research: 2, fact: 'Europa’s ice covers an ocean with more water than all of Earth’s oceans.' }),
  t({ id: 'tr-clipper', name: 'Europa Clipper Model', emoji: '🛰️', price: 120, planet: 'europa', rarity: 'legendary', research: 4, fact: 'Europa Clipper launched in 2024 and arrives in 2030.' }),
  t({ id: 'tr-magnet', name: 'Ganymede Magnet', emoji: '🧲', price: 30, planet: 'ganymede', rarity: 'common', research: 2, fact: 'Ganymede is the only moon with its own magnetic field.' }),
  // Saturn + moons
  t({ id: 'tr-ringice', name: 'Ring Ice Chunk', emoji: '🧊', price: 35, planet: 'saturn', rarity: 'common', research: 2, fact: 'Saturn’s rings are mostly ice.' }),
  t({ id: 'tr-cassini', name: 'Cassini Model', emoji: '🛰️', price: 120, planet: 'saturn', rarity: 'legendary', research: 4, fact: 'Cassini studied Saturn for 13 years before diving into it in 2017.' }),
  t({ id: 'tr-methane', name: 'Methane Raindrop Lamp', emoji: '💧', price: 50, planet: 'titan', rarity: 'rare', research: 3, fact: 'On Titan it rains methane.' }),
  t({ id: 'tr-dragonfly', name: 'Dragonfly Drone Model', emoji: '🚁', price: 130, planet: 'titan', rarity: 'legendary', research: 4, fact: 'Dragonfly is a NASA drone that will fly on Titan.' }),
  t({ id: 'tr-geyser', name: 'Geyser Snowflake', emoji: '❄️', price: 40, planet: 'enceladus', rarity: 'rare', research: 2, fact: 'Enceladus’s geysers feed one of Saturn’s rings!' }),
  // Uranus, Neptune, Triton
  t({ id: 'tr-tiltglobe', name: 'Tipped-Over Globe', emoji: '🔵', price: 45, planet: 'uranus', rarity: 'common', research: 2, fact: 'Uranus is tilted about 98 degrees.' }),
  t({ id: 'tr-voyager2', name: 'Voyager 2 Model', emoji: '📡', price: 120, planet: 'uranus', rarity: 'legendary', research: 4, fact: 'Voyager 2 is the only spacecraft to visit Uranus and Neptune.' }),
  t({ id: 'tr-stormjar', name: 'Storm in a Jar', emoji: '🌪️', price: 55, planet: 'neptune', rarity: 'rare', research: 3, fact: 'Neptune’s winds blow about 2,000 km/h.' }),
  t({ id: 'tr-goldenrecord', name: 'Golden Record', emoji: '📀', price: 200, planet: 'neptune', rarity: 'legendary', research: 6, wall: true, fact: 'The Voyagers carry a Golden Record with sounds and pictures of Earth, for anyone who might find it.' }),
  t({ id: 'tr-nitrofrost', name: 'Nitrogen Frost', emoji: '❄️', price: 35, planet: 'triton', rarity: 'common', research: 2, fact: 'Triton’s geysers shoot nitrogen gas into the sky.' }),
  // Pluto
  t({ id: 'tr-heart', name: 'Pluto Heart Plush', emoji: '🤍', price: 50, planet: 'pluto', rarity: 'rare', research: 2, fact: 'Pluto’s heart is a giant glacier of nitrogen ice.' }),
  t({ id: 'tr-newhorizons', name: 'New Horizons Model', emoji: '🛰️', price: 150, planet: 'pluto', rarity: 'legendary', research: 5, fact: 'New Horizons flew past Pluto in 2015, more than 5 billion km from home.' }),
];
export const trinketsOn = (planet: string) => TRINKETS.filter((x) => x.planet === planet);

// ------------------------------------------------------------------ space junk you scoop up while flying (recycle it for coins)
export const JUNK = [
  { id: 'bolt', name: 'Lost Bolt', emoji: '🔩', fact: 'Astronauts have lost tools on spacewalks, like a tool bag in 2008!' },
  { id: 'panel', name: 'Broken Solar Panel', emoji: '🔲', fact: 'Old satellites stop working but keep going around Earth for years.' },
  { id: 'stage', name: 'Old Rocket Part', emoji: '🧯', fact: 'Some rocket parts are left in orbit after they push a satellite up.' },
  { id: 'paint', name: 'Paint Chip', emoji: '🎨', fact: 'Even a tiny paint chip going 28,000 km/h can dent a spacecraft window!' },
  { id: 'antenna', name: 'Bent Antenna', emoji: '📡', fact: 'Space agencies are testing nets, magnets and harpoons to clean up space junk.' },
] as const;
export type JunkId = (typeof JUNK)[number]['id'];
export const ROCK = { id: 'rock', name: 'Space Rock', emoji: '🪨', fact: 'Asteroids are rocky leftovers from when the planets formed, about 4.6 billion years ago.' };
export const JUNK_COINS = 2, ROCK_COINS = 1;

// ------------------------------------------------------------------ daily login gifts (a week of gifts, then it starts again; missing a day never takes anything away)
export const DAILY = [10, 10, 15, 15, 20, 25, 50];

// ------------------------------------------------------------------ rocket care
export const FUEL_COST = 3; // fill the tank at any Rocket Mechanic
export const REPAIR_COST = 5;
export const BACKPACK = [20, 40, 80]; // backpack sizes
export const BACKPACK_PRICE = [0, 40, 120];
export const BLASTER = [
  { name: 'Pea Blaster', price: 0, rate: 0.45, power: 1 },
  { name: 'Twin Blaster', price: 50, rate: 0.3, power: 1 },
  { name: 'Mega Blaster', price: 150, rate: 0.2, power: 2 },
];
