// Everything a scientist can earn or buy with Science Coins across the galaxy:
// space pets and their outfits, trinkets from every planet (they go in your labs), space junk, and daily rewards.
// Prices are set so a few missions buy something fun, and the coolest things take a while.
import type { LabItem } from './labs';
import { oceanTrashById, type OceanTrash } from './ocean.ts';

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
// souvenirs from Earth's four cities (sold in their shops; planet 'city' keeps them out of the regular Earth shop)
export const CITY_SOUVENIRS: Record<string, ReturnType<typeof t>[]> = {
  la: [
    t({ id: 'sv-la-star', name: 'Walk of Fame Star', emoji: '⭐', price: 20, planet: 'city', rarity: 'common', research: 1, fact: 'Los Angeles has over 2,700 stars on the Hollywood Walk of Fame.' }),
    t({ id: 'sv-la-surf', name: 'Mini Surfboard', emoji: '🏄', price: 25, planet: 'city', rarity: 'common', research: 1, fact: 'Waves are made by wind blowing across the ocean, sometimes thousands of miles away.' }),
    t({ id: 'sv-la-scope', name: 'Griffith Telescope', emoji: '🔭', price: 60, planet: 'city', rarity: 'rare', research: 3, fact: 'More people have looked through the Griffith Observatory telescope than any other telescope on Earth.' }),
  ],
  nyc: [
    t({ id: 'sv-nyc-liberty', name: 'Mini Statue of Liberty', emoji: '🗽', price: 30, planet: 'city', rarity: 'common', research: 1, fact: 'The Statue of Liberty is copper. It turned green because copper reacts with air and water.' }),
    t({ id: 'sv-nyc-taxi', name: 'Toy Taxi', emoji: '🚕', price: 20, planet: 'city', rarity: 'common', research: 1, fact: 'New York City has around 13,000 yellow taxis.' }),
    t({ id: 'sv-nyc-apple', name: 'Big Apple', emoji: '🍎', price: 55, planet: 'city', rarity: 'rare', research: 3, fact: 'Apples float in water because they are about 25% air!' }),
  ],
  london: [
    t({ id: 'sv-ldn-bus', name: 'Red Double-Decker', emoji: '🚌', price: 25, planet: 'city', rarity: 'common', research: 1, fact: 'London’s red buses carry about 5 million passengers every day.' }),
    t({ id: 'sv-ldn-ben', name: 'Big Ben Clock', emoji: '🕰️', price: 50, planet: 'city', rarity: 'rare', research: 3, fact: 'Big Ben is really the name of the giant bell inside the clock tower. It weighs 13.7 tons!' }),
    t({ id: 'sv-ldn-tea', name: 'Royal Teacup', emoji: '🫖', price: 20, planet: 'city', rarity: 'common', research: 1, fact: 'Hot water dissolves tea faster because its molecules move faster.' }),
  ],
  tokyo: [
    t({ id: 'sv-tky-train', name: 'Bullet Train Model', emoji: '🚄', price: 45, planet: 'city', rarity: 'rare', research: 3, fact: 'Japan’s bullet trains go 320 km/h, and their pointy noses were inspired by a kingfisher’s beak.' }),
    t({ id: 'sv-tky-cat', name: 'Lucky Waving Cat', emoji: '🐱', price: 20, planet: 'city', rarity: 'common', research: 1, fact: 'Tokyo is the biggest city in the world, with about 37 million people around it.' }),
    t({ id: 'sv-tky-robot', name: 'Pocket Robot', emoji: '🤖', price: 70, planet: 'city', rarity: 'legendary', research: 4, fact: 'Japan has more industrial robots working in factories than almost any other country.' }),
  ],
  rio: [
    t({ id: 'sv-rio-christ', name: 'Mini Christ the Redeemer', emoji: '🗿', price: 30, planet: 'city', rarity: 'common', research: 1, fact: 'Christ the Redeemer is made of concrete covered in thousands of tiny soapstone tiles.' }),
    t({ id: 'sv-rio-toucan', name: 'Toucan Plush', emoji: '🦜', price: 25, planet: 'city', rarity: 'common', research: 1, fact: 'A toucan’s giant beak is light because it is full of air pockets. It even helps the bird cool off!' }),
    t({ id: 'sv-rio-leaf', name: 'Amazon Leaf Press', emoji: '🍃', price: 55, planet: 'city', rarity: 'rare', research: 3, fact: 'Scientists find new kinds of plants and animals in the Amazon almost every few days.' }),
  ],
  cairo: [
    t({ id: 'sv-cai-pyramid', name: 'Mini Pyramid', emoji: '🔺', price: 30, planet: 'city', rarity: 'common', research: 1, fact: 'The Great Pyramid is made of about 2.3 million stone blocks.' }),
    t({ id: 'sv-cai-scarab', name: 'Scarab Charm', emoji: '🪲', price: 20, planet: 'city', rarity: 'common', research: 1, fact: 'Scarab beetles roll balls of dung, and they use the Milky Way to steer in a straight line at night!' }),
    t({ id: 'sv-cai-papyrus', name: 'Papyrus Scroll', emoji: '📜', price: 55, planet: 'city', rarity: 'rare', research: 3, fact: 'Ancient Egyptians made paper from papyrus, a plant that grows along the Nile.' }),
  ],
  sydney: [
    t({ id: 'sv-syd-koala', name: 'Koala Plush', emoji: '🐨', price: 25, planet: 'city', rarity: 'common', research: 1, fact: 'Koalas sleep up to 20 hours a day, because eucalyptus leaves give them very little energy.' }),
    t({ id: 'sv-syd-boomerang', name: 'Boomerang', emoji: '🪃', price: 30, planet: 'city', rarity: 'common', research: 1, fact: 'A returning boomerang curves back because its spinning wings get more lift on one side.' }),
    t({ id: 'sv-syd-coral', name: 'Coral Model', emoji: '🪸', price: 60, planet: 'city', rarity: 'rare', research: 3, fact: 'Coral looks like a plant but it is made of tiny animals called polyps.' }),
  ],
  antarctica: [
    t({ id: 'sv-ant-penguin', name: 'Emperor Penguin Plush', emoji: '🐧', price: 30, planet: 'city', rarity: 'common', research: 1, fact: 'Emperor penguin dads keep their egg warm on their feet for about two months, all through the winter.' }),
    t({ id: 'sv-ant-core', name: 'Ice Core Sample', emoji: '🧊', price: 60, planet: 'city', rarity: 'rare', research: 3, fact: 'Ice cores from Antarctica hold tiny air bubbles from 800,000 years ago, so scientists can study old air!' }),
    t({ id: 'sv-ant-stamp', name: 'Penguin Post Stamp', emoji: '📮', price: 15, planet: 'city', rarity: 'common', research: 1, fact: 'Port Lockroy in Antarctica has a real post office. Its staff also count the penguins living right next door!' }),
  ],
};
// souvenirs from the space gas stations
export const SPACE_SOUVENIRS = [
  t({ id: 'sv-st-patch', name: 'Mission Patch', emoji: '🎖️', price: 15, planet: 'city', rarity: 'common', research: 1, fact: 'Every NASA mission has its own patch, designed by the crew.' }),
  t({ id: 'sv-st-globe', name: 'Galaxy Snow Globe', emoji: '🔮', price: 30, planet: 'city', rarity: 'common', research: 2, fact: 'The Milky Way has between 100 and 400 billion stars.' }),
  t({ id: 'sv-st-meteor', name: 'Real Meteorite Chip', emoji: '🪨', price: 60, planet: 'city', rarity: 'rare', research: 3, fact: 'About 50 tons of space dust and meteorites fall on Earth every day!' }),
  t({ id: 'sv-st-plush', name: 'Rocket Plushie', emoji: '🚀', price: 25, planet: 'city', rarity: 'common', research: 1, fact: 'Astronauts bring a small toy on launch day: when it starts floating, they know they’ve reached space!' }),
];
TRINKETS.push(...Object.values(CITY_SOUVENIRS).flat(), ...SPACE_SOUVENIRS);
export const trinketsOn = (planet: string) => TRINKETS.filter((x) => x.planet === planet);

// ------------------------------------------------------------------ space junk you scoop up while flying (recycle it for coins)
// Every piece is a real kind of junk, and many are real, famous pieces (facts checked against NASA, ESA and Britannica).
// kind: what sort of junk it is. into: what the Recycling Center turns it into. rare: shows up less often.
export type JunkKind = 'Dead satellite' | 'Rocket part' | 'Lost by an astronaut' | 'Tiny bits' | 'Crash pieces';
export const JUNK: readonly { id: string; name: string; emoji: string; kind: JunkKind; year?: string; fact: string; into: string; coins: number; rare?: boolean }[] = [
  { id: 'bolt', name: 'Lost Bolt', emoji: '🔩', kind: 'Rocket part', fact: 'Bolts, springs and clamps that hold rocket parts together fly off when the parts separate. They stay in orbit for years.', into: 'new bolts for a space station', coins: 2 },
  { id: 'panel', name: 'Broken Solar Panel', emoji: '🔲', kind: 'Dead satellite', fact: 'Solar panels turn sunlight into electricity for satellites. When a satellite breaks, its panels keep going around Earth with it.', into: 'fresh solar cells', coins: 3 },
  { id: 'stage', name: 'Old Rocket Stage', emoji: '🧯', kind: 'Rocket part', fact: 'After the upper part of a rocket pushes a satellite into orbit, it is often left up there, empty. Some are as big as a school bus!', into: 'metal for a new rocket', coins: 4 },
  { id: 'paint', name: 'Paint Fleck', emoji: '🎨', kind: 'Tiny bits', fact: 'In 1983 a paint fleck smaller than a grain of salt chipped a Space Shuttle window. Space Shuttle windows had to be replaced many times because of tiny hits like that.', into: 'recycled paint', coins: 1 },
  { id: 'antenna', name: 'Bent Antenna', emoji: '📡', kind: 'Dead satellite', fact: 'Antennas send messages between satellites and Earth. Broken ones can snap off and become junk.', into: 'wire for a radio telescope', coins: 2 },
  { id: 'vanguard', name: 'Vanguard 1', emoji: '🛰️', kind: 'Dead satellite', year: '1958', fact: 'Vanguard 1 was launched in 1958 and is the oldest human-made object still going around Earth. It stopped talking in 1964 but it is still up there!', into: 'a museum display (it’s famous!)', coins: 15, rare: true },
  { id: 'glove', name: 'Ed White’s Glove', emoji: '🧤', kind: 'Lost by an astronaut', year: '1965', fact: 'On the first American spacewalk in 1965, a spare glove floated out of the Gemini 4 capsule. It went around Earth for about a month before burning up in the air.', into: 'a lesson: always tie your gear down!', coins: 10, rare: true },
  { id: 'camera', name: 'Michael Collins’s Camera', emoji: '📷', kind: 'Lost by an astronaut', year: '1966', fact: 'During a spacewalk on Gemini 10 in 1966, astronaut Michael Collins lost his camera. Three years later he flew to the Moon on Apollo 11!', into: 'parts for a new space camera', coins: 10, rare: true },
  { id: 'spatula', name: 'Space Spatula', emoji: '🥄', kind: 'Lost by an astronaut', year: '2006', fact: 'In 2006 astronaut Piers Sellers was using a spatula to spread repair goo on the Space Shuttle when it floated away. Yes, a real spatula!', into: 'a spatula for the space station kitchen', coins: 8, rare: true },
  { id: 'toolbag', name: 'Lost Tool Bag', emoji: '👜', kind: 'Lost by an astronaut', year: '2008', fact: 'In 2008 a tool bag slipped away during a spacewalk at the space station. It was so shiny that people on Earth could see it with binoculars! Another tool bag floated off in 2023.', into: 'new tools for spacewalks', coins: 8, rare: true },
  { id: 'fengyun', name: 'Fengyun-1C Piece', emoji: '💥', kind: 'Crash pieces', year: '2007', fact: 'In 2007 a weather satellite called Fengyun-1C was blown up on purpose in a missile test. It broke into more than 3,000 tracked pieces, the worst junk cloud ever made.', into: 'aluminum for new satellites', coins: 3 },
  { id: 'iridium', name: 'Iridium 33 Piece', emoji: '💫', kind: 'Crash pieces', year: '2009', fact: 'In 2009 two satellites, Iridium 33 and Kosmos 2251, crashed into each other. It was the first time two whole satellites crashed by accident, and it made about 2,000 pieces of junk.', into: 'metal for new satellites', coins: 3 },
  { id: 'envisat', name: 'Envisat Chip', emoji: '🌍', kind: 'Dead satellite', year: '2012', fact: 'Envisat was a giant satellite as heavy as a big truck that watched Earth’s weather and oceans. It stopped working in 2012 and will stay in orbit for about 150 years!', into: 'parts for a new Earth-watching satellite', coins: 5 },
  { id: 'needles', name: 'West Ford Needles', emoji: '🪡', kind: 'Tiny bits', year: '1963', fact: 'In 1963 scientists put about 480 million tiny copper needles in orbit to test bouncing radio signals off them. A few clumps of needles are still up there!', into: 'copper wire', coins: 2 },
  { id: 'droplet', name: 'Frozen Coolant Drop', emoji: '💧', kind: 'Tiny bits', fact: 'Some old Soviet satellites leaked drops of liquid metal coolant called NaK. The drops froze into little metal balls that still go around Earth.', into: 'nothing! It’s too dangerous, so it is stored safely', coins: 2 },
  { id: 'slag', name: 'Rocket Motor Slag', emoji: '🪨', kind: 'Rocket part', fact: 'Solid rocket motors spit out tiny bits of burned aluminum called slag. There are lots of these specks around Earth.', into: 'aluminum powder', coins: 1 },
  { id: 'shield', name: 'Floating Thermal Shield', emoji: '🧣', kind: 'Lost by an astronaut', year: '2017', fact: 'In 2017 a cloth shield that keeps parts of the space station warm floated away during a spacewalk. The astronauts made a new one out of spare parts!', into: 'new space blankets', coins: 6, rare: true },
  { id: 'cubesat', name: 'Dead CubeSat', emoji: '🧊', kind: 'Dead satellite', fact: 'CubeSats are tiny satellites about the size of a loaf of bread. Students and schools build them! Low ones fall back and burn up after a few years.', into: 'a new CubeSat for a school', coins: 3 },
];
export type JunkId = string;
/** a piece of space junk, or a piece of ocean trash (ids starting with o-) */
export const junkById = (id: string): ((typeof JUNK)[number] | OceanTrash) | undefined => JUNK.find((j) => j.id === id) ?? oceanTrashById(id);
/** which piece you scooped: rare famous pieces show up about 1 in 6 times */
export function pickJunk(i: number) { const r = ((i * 2654435761) >>> 0) % 1000 / 1000; const pool = JUNK.filter((j) => (r < 0.17) === !!j.rare); return pool[(Math.floor(r * 7919) + i) % pool.length]; }
export const JUNK_FACTS = {
  tracked: 'Radar on Earth tracks more than 40,000 pieces of space junk. Scientists think there are over a million pieces bigger than a marble, and many millions of tiny ones.',
  speed: 'Junk near Earth zooms at about 28,000 km/h, ten times faster than a bullet.',
  kessler: 'In 1978 a NASA scientist named Donald Kessler warned that crashes could make more junk, which makes more crashes. It’s called the Kessler syndrome.',
  cleanup: 'In 2018 a test satellite called RemoveDEBRIS caught pretend junk with a net and a harpoon. In 2024 a Japanese spacecraft flew right up to an old rocket stage to get ready to clean it up.',
  fall: 'Most junk slowly falls and burns up in the air like a shooting star. Up high it can stay for hundreds of years.',
};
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

// ------------------------------------------------------------------ ship systems: upgrades the Rocket Mechanic installs (they change how the rocket flies in space)
export type ShipUpId = 'magnet' | 'shield' | 'tank' | 'sail' | 'thrust';
export const SHIP_UPS: { id: ShipUpId; name: string; emoji: string; prices: number[]; what: (lvl: number) => string; fact: string }[] = [
  { id: 'magnet', name: 'Junk Magnet', emoji: '🧲', prices: [40, 100, 200], what: (l) => `Scoops junk from ${[1, 1.6, 2.2, 2.8][l]}× farther away`, fact: 'Engineers are testing magnets, nets and harpoons to grab junk. In 2018 a test satellite called RemoveDEBRIS caught pretend junk with a net!' },
  { id: 'shield', name: 'Whipple Shield', emoji: '🛡️', prices: [50, 120, 220], what: (l) => `Space rocks do ${[100, 78, 56, 34][l]}% damage`, fact: 'The space station is covered in Whipple shields: thin layers with gaps between them. A speeding bit of junk smashes on the first layer and spreads out before it reaches the next. Astronomer Fred Whipple came up with it in the 1940s.' },
  { id: 'tank', name: 'Bigger Fuel Tank', emoji: '🛢️', prices: [35, 90, 180], what: (l) => `Uses ${[100, 80, 60, 40][l]}% as much fuel`, fact: 'Most of a rocket is fuel tank. The Saturn V that went to the Moon was about 85% fuel by weight when it launched!' },
  { id: 'sail', name: 'Solar Sail', emoji: '⛵', prices: [60, 140, 260], what: (l) => (l ? `Sunlight refills ${l * 3}% fuel a minute` : 'Sunlight slowly refills your fuel'), fact: 'Sunlight gives a tiny push. In 2010 Japan’s IKAROS spacecraft opened a sail thinner than a hair and sailed between the planets on sunlight!' },
  { id: 'thrust', name: 'Gravity Assist Computer', emoji: '🪐', prices: [70, 160, 300], what: (l) => `Top speed +${l * 10}%`, fact: 'Spacecraft steal speed from planets by flying close by. Voyager 2 used Jupiter, Saturn, Uranus and Neptune to fling itself across the solar system.' },
];
/** how strong an upgrade is right now (0 = not bought) */
export const upLvl = (ups: Partial<Record<string, number>> | undefined, id: ShipUpId) => Math.min(3, ups?.[id] || 0);
