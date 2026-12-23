// What the ground and sky really look like on each world you can land on, drawn in the game's cartoon style.
// Plain data (no 3D engine): three/Terrain.tsx draws it, and the town screen shows the facts.
// polar/az are degrees on the little town planet: polar 0 is the landing pad, the shops are at 19,
// homes at 40, so big landmarks sit at 58+ where they poke up over the horizon.

export type Pattern =
  | 'grass' | 'regolith' | 'rust' | 'sulfur' | 'cracks' | 'grooves' | 'cantaloupe' | 'polygons'
  | 'tiger' | 'dunes' | 'clouds' | 'deck' | 'comet';
import { SITE_AT, spotNear } from './earth';

/** a spot on Earth's map (earth.ts keeps them all in one place), or a few steps east and north of it */
const at = (k: string, x = 0, z = 0) => { const [polar, az] = SITE_AT[k]; return x || z ? spotNear({ polar, az }, x, z) : { polar, az }; };
export type MarkKind =
  | 'mountain' | 'shield' | 'mesa' | 'plume' | 'lavalake' | 'apollo' | 'philae' | 'huygens' | 'rover'
  | 'devil' | 'balloon' | 'blocks' | 'icecone' | 'scarp' | 'lobe' | 'geyser' | 'lake' | 'storm' | 'saltspot'
  | 'cliff' | 'tree' | 'pebbles' | 'rim' | 'arena' | 'park' | 'lander'
  | 'fact'; // (an Earth science spot: drawn by EarthCities, not the terrain)
export type Mark = { kind: MarkKind; polar: number; az: number; size: number; color?: string; color2?: string; name?: string; fact?: string; solid?: number; shape?: 'legs' | 'panels' | 'sphere' | 'capsule' | 'orbiter' | 'rover' | 'vega';
  look?: 'amazon' | 'sahara' | 'volcano' | 'ice' | 'pangaea' | 'layers' | 'reef' | 'patch' | 'arctic' | 'trench'
    | 'farm' | 'bean' | 'whale' | 'cadillac' | 'petrified' | 'wigwam' | 'crater' | 'canyon' | 'stonehenge' | 'eiffel' | 'greatwall' | 'taj' | 'safari' | 'hawaii' | 'galapagos' | 'iceland' | 'madagascar'; // what an Earth science spot looks like
  emoji?: string };
export type SkyThing = { id?: string; color?: string; color2?: string; name?: string; size: number; az: number; el: number; rings?: boolean };
export type SurfaceSpec = {
  pattern: Pattern;
  ground: [string, string, string]; // main, dark, light
  accent?: string; accent2?: string; // lines, spots, patches
  rough: number; // how bumpy
  craters?: number; // how many real (dented) craters
  shine?: number; // 0 = dusty, 1 = icy/glossy
  rocks?: { n: number; colors: string[]; size: [number, number] };
  sky: {
    top: string; horizon: string;
    sun: number; // how big the Sun looks (1 = from Earth); 0 = hidden by clouds
    hazy?: boolean; stars: boolean; fog?: [string, number, number];
    bodies?: SkyThing[];
    rings?: { color: string; tilt: number; inner: number; outer: number; opacity: number };
    extras?: ('aurora' | 'lightning' | 'streaks' | 'haze' | 'clouds')[];
  };
  marks: Mark[];
  title: string; // "On the ground" card title
  facts: string[];
};

const ROCK = ['#8d8a86', '#6e6a66', '#a29e98'];

export const SURF: Record<string, SurfaceSpec> = {
  // ------------------------------------------------------------ Mercury: dark grey, craters, long cliffs, a giant Sun
  mercury: {
    pattern: 'regolith', ground: ['#8e8a86', '#5d5955', '#b3aea8'], rough: 0.35, craters: 46,
    rocks: { n: 70, colors: ROCK, size: [0.25, 0.9] },
    sky: { top: '#000000', horizon: '#0a0806', sun: 2.6, stars: true },
    marks: [
      { kind: 'lander', polar: 50, az: 120, size: 1, shape: 'orbiter', name: 'MESSENGER', fact: 'MESSENGER was the first spacecraft to orbit Mercury. When it ran out of fuel in 2015, it crashed into Mercury and made a brand-new crater about 16 meters wide.', solid: 1.6 },
      { kind: 'scarp', polar: 64, az: 200, size: 1, name: 'Discovery Rupes', fact: 'This long cliff is a scarp. Mercury shrank as its inside cooled, and the ground wrinkled up like the skin of a drying apple!', solid: 0 },
      { kind: 'rim', polar: 70, az: 40, size: 1, color: '#6e6a66', name: 'A crater rim', fact: 'Space rocks hit Mercury so hard they pushed up rings of mountains around the craters.' },
    ],
    title: 'Grey rock and craters',
    facts: [
      'Mercury’s ground is dark grey rock covered in craters, a lot like our Moon.',
      'The Sun looks about 2 to 3 times bigger here than it does from Earth.',
      'Even though it’s so close to the Sun, there’s ice hiding in the shadows of craters near Mercury’s poles!',
    ],
  },
  // ------------------------------------------------------------ Venus: a city floating above yellow acid clouds
  venus: {
    pattern: 'clouds', ground: ['#f3dfa4', '#d9a95a', '#fff4d6'], accent: '#c98b3a', rough: 0, shine: 0.2,
    sky: { top: '#d98a2e', horizon: '#f7d58a', sun: 0, hazy: true, stars: false, fog: ['#f0c87a', 30, 110], extras: ['clouds'] },
    marks: [
      { kind: 'lander', polar: 36, az: 220, size: 1, shape: 'vega', name: 'Vega balloon', fact: 'In 1985 the Soviet Vega 1 and Vega 2 spacecraft dropped balloons into Venus’s clouds, about 54 km up. Each one floated and sent data for about 2 days: the first balloons on another planet!', solid: 1.6 },
      { kind: 'balloon', polar: 30, az: 150, size: 1, color: '#fff2c8', name: 'A lift balloon', fact: 'Breathable air is lighter than Venus air, so a balloon full of it floats here. That’s how a cloud city could stay up!' },
      { kind: 'balloon', polar: 30, az: 330, size: 1.2, color: '#ffe0a8' },
      { kind: 'balloon', polar: 31, az: 90, size: 0.9, color: '#fff6e0' },
    ],
    title: 'A city above the clouds',
    facts: [
      'Far below these clouds, Venus’s ground is flat volcanic rock about 465 °C, hot enough to melt lead.',
      'Up here, about 50 km high, it’s about as warm as Earth and the air pushes about as hard as Earth’s air.',
      'The yellow clouds are made of tiny drops of sulfuric acid, and they hide the Sun and the stars.',
      'Venus has more volcanoes than any other planet.',
    ],
  },
  // ------------------------------------------------------------ Earth: grass, trees, ocean, mountains, clouds
  earth: {
    pattern: 'grass', ground: ['#6fd06a', '#3fae5a', '#a8e27a'], accent: '#2f8de0', rough: 0.3, shine: 0.1,
    sky: { top: '#3f9cff', horizon: '#c9ecff', sun: 1, stars: false, extras: ['clouds'] },
    marks: [
      // the two real asteroid sample capsules, where they really landed: Utah (North America) and the Australian outback
      { kind: 'lander', ...at('osiris'), size: 1, shape: 'capsule', name: 'OSIRIS-REx capsule', fact: 'On September 24, 2023, NASA’s OSIRIS-REx dropped this capsule into the Utah desert. Inside were about 120 grams of rocks and dust from asteroid Bennu!', solid: 1.6 },
      { kind: 'lander', ...at('hayabusa'), size: 1, shape: 'capsule', name: 'Hayabusa2 capsule', fact: 'In December 2020, Japan’s Hayabusa2 dropped this capsule in the Australian desert. Inside were about 5 grams of dust and pebbles from asteroid Ryugu!', solid: 1.6 },
      { kind: 'mountain', ...at('rockies'), size: 1.15, color: '#7a8a9a', color2: '#ffffff', name: 'Rocky Mountains', fact: 'The Rockies stretch about 4,800 km across North America. They were pushed up when pieces of Earth’s crust, called plates, crashed together.', solid: 5.6 },
      { kind: 'mountain', ...at('rockies', 9, 5), size: 0.8, color: '#6f8090', color2: '#ffffff', solid: 3.9 }, { kind: 'mountain', ...at('rockies', -4, 11), size: 0.95, color: '#84929e', color2: '#ffffff', solid: 4.6 },
      { kind: 'mountain', ...at('everest'), size: 1.6, color: '#8a98a6', color2: '#ffffff', name: 'Mount Everest', fact: 'Mount Everest in the Himalayas, Asia, is the tallest mountain above the sea: 8,849 meters! India is still pushing into Asia, so it grows a few millimeters every year.', solid: 7.6 },
      { kind: 'mountain', ...at('everest', -14, 3), size: 1.05, color: '#7f8e9c', color2: '#ffffff', solid: 5 }, { kind: 'mountain', ...at('everest', 13, -2), size: 1.1, color: '#93a0ac', color2: '#ffffff', solid: 5.2 },
      // Earth science spots: how the planet works, and the damage people have done (and how kids can help)
      { kind: 'fact', look: 'amazon', emoji: '🌳', ...at('amazon'), size: 1, name: 'The Amazon Rainforest', fact: 'The Amazon is the biggest rainforest on Earth. Its trees soak up carbon dioxide and make rain. But lots of it has been cut down for farms and wood. Protecting forests and planting trees helps!', solid: 1.2 },
      { kind: 'fact', look: 'sahara', emoji: '🐪', ...at('sahara'), size: 1, name: 'The Sahara Desert', fact: 'The Sahara is the biggest hot desert on Earth, almost as big as the USA. About 6,000 years ago it was green, with lakes, grass and hippos!', solid: 1.2 },
      { kind: 'fact', look: 'volcano', emoji: '🌋', ...at('volcano'), size: 1, name: 'The Ring of Fire', fact: 'About 3 out of every 4 volcanoes on Earth are around the Pacific Ocean, in the Ring of Fire. That’s where Earth’s plates crash and slide past each other.', solid: 2.2 },
      { kind: 'fact', look: 'ice', emoji: '🧊', ...at('ice'), size: 1, name: 'Antarctica’s melting ice', fact: 'Antarctica’s ice is almost 5 km thick in places. As Earth gets warmer, some of it melts into the sea and the oceans rise. Saving energy helps keep the ice frozen.', solid: 1.4 },
      { kind: 'fact', look: 'pangaea', emoji: '🧩', ...at('pangaea'), size: 1, name: 'Pangaea', fact: 'Earth’s continents move about as fast as your fingernails grow! About 300 million years ago they were all stuck together in one giant supercontinent called Pangaea.', solid: 1.4 },
      { kind: 'fact', look: 'layers', emoji: '🌍', ...at('layers'), size: 1, name: 'Earth’s layers', fact: 'Earth has layers like a peach: a thin rocky crust, a hot gooey mantle, and a metal core about as hot as the surface of the Sun!', solid: 1.4 },
      { kind: 'fact', look: 'reef', emoji: '🪸', ...at('reef'), size: 1, name: 'The Great Barrier Reef', fact: 'Coral reefs are alive, built by tiny animals! When the ocean gets too warm, corals turn white (that’s called bleaching) and can die. Cleaner, cooler oceans help them grow back.', solid: 0.5 },
      { kind: 'fact', look: 'patch', emoji: '🗑️', ...at('patch'), size: 1, name: 'The Great Pacific Garbage Patch', fact: 'Ocean currents swirl floating trash into giant patches. The biggest one, in the Pacific, is about twice the size of Texas! Scoop up ocean trash with a boat and recycle it.', solid: 0.5 },
      { kind: 'fact', look: 'arctic', emoji: '🐻‍❄️', ...at('arctic'), size: 1, name: 'Arctic sea ice', fact: 'The ice floating on the Arctic Ocean is shrinking. In summer there is much less of it than 40 years ago. Polar bears need sea ice to hunt seals.', solid: 0.5 },
      { kind: 'fact', look: 'trench', emoji: '🌊', ...at('trench'), size: 1, name: 'The Mariana Trench', fact: 'The deepest place in the ocean is almost 11 km down. Even there, explorers have found a plastic bag! That’s how far our trash travels.', solid: 0.5 },
      // famous places along the highway from New York to Los Angeles, on the other continents, and on islands you can sail to
      { kind: 'fact', look: 'farm', emoji: '🐄', ...at('farm'), size: 1, name: 'Pennsylvania farm country', fact: 'Leaving New York, the drive west crosses the farms of Pennsylvania. The real trip from New York to Los Angeles is about 4,500 km (2,800 miles): around 41 hours of driving, so most families take 4 or 5 days!', solid: 4.2 },
      { kind: 'fact', look: 'bean', emoji: '🫘', ...at('bean'), size: 1, name: 'The Bean, Chicago', fact: 'Chicago’s shiny Cloud Gate is nicknamed The Bean. It’s made of 168 steel plates, polished until you can’t see where they join. Chicago is also where Route 66 begins!', solid: 2.6 },
      { kind: 'fact', look: 'whale', emoji: '🐳', ...at('whale'), size: 1, name: 'The Blue Whale of Catoosa', fact: 'In Oklahoma, Hugh Davis built this whale beside his pond in the early 1970s as an anniversary present for his wife Zelta, who collected whale figurines. Real blue whales are the biggest animals that ever lived!', solid: 3.6 },
      { kind: 'fact', look: 'cadillac', emoji: '🚗', ...at('cadillac'), size: 1, name: 'Cadillac Ranch, Texas', fact: 'Ten old Cadillac cars are buried nose-down in a field near Amarillo, Texas. Artists put them there in 1974, and visitors are allowed to paint them!', solid: 2 },
      { kind: 'fact', look: 'petrified', emoji: '🪨', ...at('petrified'), size: 1, name: 'Petrified Forest, Arizona', fact: 'These logs are over 200 million years old. Minerals slowly replaced the wood until the trees turned to stone. Dinosaurs walked here when the trees were alive!', solid: 2.8 },
      { kind: 'fact', look: 'wigwam', emoji: '⛺', ...at('wigwam'), size: 1, name: 'Wigwam Motel, Arizona', fact: 'On Route 66 in Holbrook, Arizona, you can sleep in a concrete room shaped like a teepee. It was built in 1950, when families started taking long road trips.', solid: 2 },
      { kind: 'fact', look: 'crater', emoji: '☄️', ...at('crater'), size: 1, name: 'Meteor Crater, Arizona', fact: 'About 50,000 years ago an iron space rock hit here and blasted a hole 1.2 km wide in just seconds. Apollo astronauts trained inside it before they went to the Moon!', solid: 5 },
      { kind: 'fact', look: 'canyon', emoji: '🏜️', ...at('canyon'), size: 1, name: 'The Grand Canyon', fact: 'The Colorado River carved the Grand Canyon over about 6 million years. The rocks at the bottom are almost 2 billion years old. It’s about 1.6 km deep!', solid: 4.6 },
      { kind: 'fact', look: 'stonehenge', emoji: '🪨', ...at('stonehenge'), size: 1, name: 'Stonehenge', fact: 'People raised these giant stones in England about 4,500 years ago, before anyone there used the wheel. On the longest day of the year, the Sun rises right in line with them.', solid: 4 },
      { kind: 'fact', look: 'eiffel', emoji: '🗼', ...at('eiffel'), size: 1, name: 'The Eiffel Tower', fact: 'The Eiffel Tower in Paris is 330 meters tall. On hot days its iron expands and it grows about 15 cm taller!', solid: 2.8 },
      { kind: 'fact', look: 'greatwall', emoji: '🧱', ...at('greatwall'), size: 1, name: 'The Great Wall of China', fact: 'All the walls together add up to more than 21,000 km, built over about 2,000 years. You can’t see it from the Moon with just your eyes: that’s a myth!', solid: 2 },
      { kind: 'fact', look: 'taj', emoji: '🕌', ...at('taj'), size: 1, name: 'The Taj Mahal', fact: 'An emperor in India built this white marble tomb for his wife Mumtaz Mahal. About 20,000 people worked on it for around 20 years.', solid: 3.8 },
      { kind: 'fact', look: 'safari', emoji: '🦒', ...at('safari'), size: 1, name: 'The African savanna', fact: 'A giraffe’s neck is as long as a grown-up is tall, but it has just 7 neck bones, the same number as you! Every zebra has its own pattern of stripes.', solid: 3.6 },
      { kind: 'fact', look: 'hawaii', emoji: '🌺', ...at('hawaii'), size: 1, name: 'Hawaii', fact: 'The Hawaiian Islands are the tops of giant volcanoes that rose up from the sea floor. Measured from its base under the ocean, Mauna Kea is taller than Mount Everest!', solid: 4 },
      { kind: 'fact', look: 'galapagos', emoji: '🐢', ...at('galapagos'), size: 1, name: 'The Galápagos Islands', fact: 'Giant tortoises here can live more than 100 years. Charles Darwin visited in 1835, and the islands’ animals helped him work out how living things change over time.', solid: 2.4 },
      { kind: 'fact', look: 'iceland', emoji: '♨️', ...at('iceland'), size: 1, name: 'Iceland’s geysers', fact: 'Hot rock underground heats the water until it shoots into the air. The word geyser comes from Geysir, a hot spring in Iceland. Most homes there are warmed by the Earth’s heat!', solid: 2.4 },
      { kind: 'fact', look: 'madagascar', emoji: '🐒', ...at('madagascar'), size: 1, name: 'Madagascar', fact: 'Lemurs live in the wild only on Madagascar and tiny islands nearby. Baobab trees store thousands of liters of water in their fat trunks.', solid: 3 },
    ],
    title: 'Home sweet home',
    facts: [
      'Earth is the only planet we know with oceans of liquid water and living things.',
      'About 71% of Earth is covered by oceans, and there are 7 continents: North America, South America, Europe, Asia, Africa, Australia and Antarctica.',
      'Earth’s air is mostly nitrogen and oxygen, and it keeps us warm and safe from space rocks.',
    ],
  },
  // ------------------------------------------------------------ the Moon: grey dust, craters, Apollo 11
  moon: {
    pattern: 'regolith', ground: ['#8f8c87', '#62605c', '#b8b4ae'], accent: '#4a4844', rough: 0.3, craters: 40,
    rocks: { n: 60, colors: ['#9a9893', '#7c7a76', '#b8b5b0'], size: [0.2, 0.8] },
    sky: { top: '#000000', horizon: '#05050a', sun: 1, stars: true, bodies: [{ id: 'earth', size: 13, az: 70, el: 32 }] },
    marks: [
      { kind: 'lander', polar: 40, az: 300, size: 1, shape: 'sphere', color: '#c9ced6', name: 'Luna 9', fact: 'On February 3, 1966, the Soviet Luna 9 became the first spacecraft to land gently on the Moon and send back pictures from the ground.', solid: 1.6 },
      { kind: 'lander', polar: 46, az: 200, size: 1, shape: 'rover', name: 'Lunokhod 1', fact: 'Lunokhod 1 landed in November 1970 and became the first robot rover to drive on another world. People on Earth steered it for about 10 km!', solid: 1.6 },
      { kind: 'lander', polar: 38, az: 20, size: 1, shape: 'legs', name: 'Surveyor 3', fact: 'Surveyor 3 landed in 1967. Two years later, Apollo 12 astronauts walked over to it and brought its camera back to Earth. That camera is now in a museum!', solid: 1.6 },
      { kind: 'arena', polar: 54, az: 70, size: 1, name: 'BattleBot Arena', fact: 'Welcome to the Tranquility BattleBot Arena! Build a robot and battle your friends. Moon gravity is only about 1/6 of Earth’s, so flipped robots float!', solid: 6.2 },
      { kind: 'apollo', polar: 27, az: 150, size: 1, name: 'Apollo 11 landing site', fact: 'On July 20, 1969, Neil Armstrong and Buzz Aldrin landed here in the Eagle. The bottom half of their lander is still standing on the Moon!', solid: 1.8 },
      { kind: 'rim', polar: 66, az: 230, size: 1, color: '#7a7773', name: 'A crater wall', fact: 'The Moon has no wind or rain, so craters and even footprints can last for millions of years.' },
    ],
    title: 'Grey moon dust',
    facts: [
      'The Moon is covered in grey dust called regolith, made by billions of years of space rocks smashing the ground.',
      'The dark, flat patches are old lava plains called maria, which means “seas.” Apollo 11 landed in the Sea of Tranquility.',
      'With no air, the sky is black even in the daytime, and Earth hangs in the sky.',
    ],
  },
  // ------------------------------------------------------------ the ISS: a spacewalk
  iss: {
    pattern: 'deck', ground: ['#dfe5ef', '#9aa7c0', '#ffffff'], rough: 0, shine: 0.6,
    sky: { top: '#000000', horizon: '#020414', sun: 1, stars: true, bodies: [{ id: 'earth', size: 90, az: -56, el: 30 }] },
    marks: [],
    title: 'Outside the space station',
    facts: [
      'The International Space Station flies about 400 km above Earth.',
      'It goes around Earth about every 90 minutes, so astronauts see about 16 sunrises every day!',
      'Astronauts on spacewalks clip on tethers so they don’t float away.',
    ],
  },
  // ------------------------------------------------------------ Mars: rusty dust, rocks, Olympus Mons, a rover, dust devils
  mars: {
    pattern: 'rust', ground: ['#c8643a', '#8e3d24', '#e2925e'], accent: '#5a3020', rough: 0.4, craters: 14,
    rocks: { n: 90, colors: ['#6a3a2a', '#4a2c22', '#8a4a32'], size: [0.2, 1] },
    sky: { top: '#c99a6e', horizon: '#e8c39a', sun: 0.65, stars: false, fog: ['#d9a77e', 40, 130],
      bodies: [{ color: '#7d6a5a', color2: '#5a4a3e', name: 'Phobos', size: 1.6, az: 120, el: 40 }, { color: '#9a8a7a', color2: '#6a5c50', name: 'Deimos', size: 0.7, az: 40, el: 55 }] },
    marks: [
      { kind: 'lander', polar: 40, az: 150, size: 1, shape: 'legs', name: 'Viking 1', fact: 'On July 20, 1976, NASA’s Viking 1 became the first spacecraft to land safely on Mars and do its job. It kept working for more than 6 years!', solid: 1.6 },
      { kind: 'lander', polar: 36, az: 280, size: 1, shape: 'rover', name: 'Sojourner', fact: 'Sojourner rolled off the Mars Pathfinder lander on July 4, 1997. It was the first rover ever on Mars, and it was about as big as a microwave oven!', solid: 1.6 },
      { kind: 'lander', polar: 56, az: 10, size: 1, shape: 'rover', name: 'Opportunity', fact: 'Opportunity landed in 2004 to explore for 90 days, but it kept going for almost 15 years and drove more than 45 km, longer than a marathon!', solid: 1.6 },
      { kind: 'lander', polar: 30, az: 20, size: 1, shape: 'panels', color: '#d8d2c2', name: 'Phoenix', fact: 'In 2008 the Phoenix lander touched down near Mars’s north pole. It dug into the dirt and found real water ice hiding just underneath!', solid: 1.6 },
      { kind: 'lander', polar: 48, az: 300, size: 1, shape: 'panels', color: '#d8d2c2', name: 'InSight', fact: 'InSight landed in 2018 with a super-sensitive seismometer. It felt more than 1,300 marsquakes before its mission ended in 2022.', solid: 1.6 },
      { kind: 'shield', polar: 70, az: 120, size: 1.3, color: '#a8553a', name: 'Olympus Mons', fact: 'Olympus Mons is the biggest volcano in the solar system, about 2.5 times as tall as Mount Everest and as wide as the state of Arizona!', solid: 11 },
      { kind: 'mesa', polar: 64, az: 230, size: 1, color: '#b05a36', name: 'A mesa', fact: 'Long ago, water and wind carved Mars’s rock into flat-topped hills called mesas.', solid: 4 },
      { kind: 'mesa', polar: 68, az: 260, size: 0.8, color: '#a24f30', solid: 3.5 },
      { kind: 'rover', polar: 52, az: 66, size: 1, name: 'A Mars rover', fact: 'Rovers like Curiosity and Perseverance drive around Mars, drilling rocks to look for signs of ancient water and life.', solid: 1.4 },
      { kind: 'devil', polar: 46, az: 200, size: 1, name: 'A dust devil', fact: 'Dust devils are spinning whirlwinds of dust. On Mars they can be several kilometers tall, much bigger than the ones on Earth.' },
      { kind: 'devil', polar: 58, az: 330, size: 1.3 },
    ],
    title: 'Rusty red dust',
    facts: [
      'Mars is red because its dust has lots of iron oxide, which is rust!',
      'The sky is butterscotch-colored in the daytime, but sunsets on Mars are blue.',
      'The Sun looks smaller here because Mars is farther away from it than Earth.',
      'Mars has two tiny moons, Phobos and Deimos. Can you spot them in the sky?',
    ],
  },
  // ------------------------------------------------------------ Phobos: a lumpy grooved moon with Mars filling the sky
  phobos: {
    pattern: 'grooves', ground: ['#7d6e62', '#544840', '#9a8a7c'], accent: '#4a3e36', rough: 0.55, craters: 18,
    rocks: { n: 50, colors: ['#6a5c50', '#544840', '#857668'], size: [0.2, 0.9] },
    sky: { top: '#000000', horizon: '#0a0604', sun: 0.65, stars: true, bodies: [{ id: 'mars', size: 52, az: 80, el: 24 }] },
    marks: [
      { kind: 'rim', polar: 68, az: 250, size: 1.2, color: '#6e6054', name: 'Stickney crater’s rim', fact: 'Stickney crater is about 9 km wide, almost half as wide as Phobos itself! The hit nearly broke Phobos apart.' },
    ],
    title: 'A lumpy, grooved little moon',
    facts: [
      'Phobos is a lumpy moon only about 22 km across, shaped a bit like a potato.',
      'Long grooves stretch across its ground, and they might come from Mars’s gravity tugging on it.',
      'Phobos is slowly spiraling in toward Mars. Mars fills the sky here!',
    ],
  },
  // ------------------------------------------------------------ Ceres: dark rock with bright salt spots and a lonely ice mountain
  ceres: {
    pattern: 'regolith', ground: ['#6f6c69', '#4a4846', '#8c8984'], accent: '#ffffff', rough: 0.35, craters: 30,
    rocks: { n: 45, colors: ['#5e5b58', '#4a4846', '#77736f'], size: [0.2, 0.8] },
    sky: { top: '#000000', horizon: '#050507', sun: 0.36, stars: true },
    marks: [
      { kind: 'park', polar: 56, az: 40, size: 1, name: 'Starland Park', fact: 'Welcome to Starland, the theme park in the asteroid belt! Ceres has very weak gravity (about 3% of Earth’s), so every ride here is extra floaty.', solid: 6.5 },
      { kind: 'saltspot', polar: 50, az: 138, size: 1, name: 'Occator crater’s bright spots', fact: 'These bright spots are salt! Salty water came up from inside Ceres, and when it dried out, the salt was left behind.' },
      { kind: 'icecone', polar: 68, az: 300, size: 1, color: '#9a9690', name: 'Ahuna Mons', fact: 'Ahuna Mons is an ice volcano about 4 km tall. Instead of lava, it oozed out muddy, salty ice.', solid: 6 },
    ],
    title: 'Dark rock and bright salt',
    facts: [
      'Ceres is the biggest thing in the asteroid belt, and it’s a dwarf planet.',
      'It’s dark grey, but it has bright white spots made of salt.',
      'Scientists think there may still be salty water deep under the ground.',
    ],
  },
  // ------------------------------------------------------------ Comet 67P: charcoal-dark dust, cliffs, jets, Philae
  comet: {
    pattern: 'comet', ground: ['#4a4744', '#2a2826', '#6a6560'], accent: '#e8f7ff', rough: 0.6, craters: 8,
    rocks: { n: 70, colors: ['#3a3836', '#55524e', '#2e2c2a'], size: [0.3, 1.4] },
    sky: { top: '#000000', horizon: '#03040a', sun: 0.4, stars: true },
    marks: [
      { kind: 'lobe', polar: 88, az: 90, size: 1, name: 'The comet’s other lobe', fact: 'Comet 67P has two big lumps joined by a neck, so it looks like a giant rubber duck!' },
      { kind: 'philae', polar: 34, az: 138, size: 1, name: 'The Philae lander', fact: 'In 2014, Europe’s Philae lander made the first landing ever on a comet. It bounced twice before it stopped!', solid: 1.2 },
      { kind: 'cliff', polar: 62, az: 220, size: 1, color: '#3e3b38', name: 'Dusty cliffs', fact: 'Comet cliffs crumble as the ice inside them warms up and turns into gas.', solid: 5 },
      { kind: 'geyser', polar: 58, az: 20, size: 1, color: '#e8f7ff', name: 'A gas jet', fact: 'When the comet gets closer to the Sun, ice turns straight into gas and shoots out in jets, carrying dust with it.' },
      { kind: 'geyser', polar: 66, az: 300, size: 0.8, color: '#e8f7ff' },
    ],
    title: 'Darker than charcoal',
    facts: [
      'Comet 67P is about as dark as charcoal because it’s covered in black dust.',
      'Underneath the dust it’s full of ice. Near the Sun, the ice turns into gas jets and makes the comet’s tail.',
      'Its gravity is so weak you weigh about as much as a paper clip here.',
    ],
  },
  // ------------------------------------------------------------ Jupiter: floating over striped clouds, the Great Red Spot, lightning
  jupiter: {
    pattern: 'clouds', ground: ['#e8c49a', '#b06a3a', '#fff2dc'], accent: '#c9462c', accent2: '#fff8ec', rough: 0, shine: 0.2,
    sky: { top: '#3a2a3a', horizon: '#c99a6a', sun: 0.19, stars: true, fog: ['#a8784e', 45, 140], extras: ['lightning'],
      bodies: [{ id: 'io', size: 2.2, az: 60, el: 38 }, { id: 'europa', size: 1.8, az: 110, el: 52 }] },
    marks: [
      { kind: 'storm', polar: 56, az: 120, size: 1.6, color: '#c9462c', color2: '#f0956a', name: 'The Great Red Spot', fact: 'The Great Red Spot is a storm bigger than Earth. People have watched it spin for more than 150 years!' },
      { kind: 'storm', polar: 55, az: 250, size: 0.6, color: '#fff8ec', color2: '#e8d8c0' },
      { kind: 'balloon', polar: 30, az: 150, size: 1.1, color: '#fff0dc' },
      { kind: 'balloon', polar: 31, az: 330, size: 1, color: '#ffe8c8' },
    ],
    title: 'No ground, just clouds',
    facts: [
      'Jupiter has no solid surface. It’s clouds and gas all the way down, so this city floats.',
      'The stripes are bands of clouds blowing in opposite directions around the planet.',
      'Jupiter has giant thunderstorms with flashes of lightning, like Earth’s storms but much bigger.',
    ],
  },
  // ------------------------------------------------------------ Io: sulfur, lava lakes, umbrella plumes, Jupiter huge in the sky
  io: {
    pattern: 'sulfur', ground: ['#e9d24a', '#c97a2a', '#fff6c8'], accent: '#2a1a12', accent2: '#e8562a', rough: 0.35, craters: 0,
    rocks: { n: 40, colors: ['#3a2a1e', '#5a3a22', '#c98a3a'], size: [0.2, 0.8] },
    sky: { top: '#000000', horizon: '#120806', sun: 0.19, stars: true, bodies: [{ id: 'jupiter', size: 46, az: 70, el: 26 }] },
    marks: [
      { kind: 'plume', polar: 66, az: 200, size: 1.4, color: '#fff2a8', name: 'A volcano plume', fact: 'Io’s volcanoes blast sulfur so high, up to 300 km or more, that it falls back down in a giant umbrella shape.' },
      { kind: 'plume', polar: 74, az: 320, size: 1, color: '#ffd8a0' },
      { kind: 'lavalake', polar: 50, az: 138, size: 1.2, name: 'A lava lake', fact: 'This lava lake is hotter than lava on Earth. Io has about 400 active volcanoes, more than anywhere else we know!' },
      { kind: 'lavalake', polar: 56, az: 282, size: 0.8 },
      { kind: 'cliff', polar: 68, az: 40, size: 1.4, color: '#b8913e', name: 'A tall mountain', fact: 'Some of Io’s mountains are taller than Mount Everest, pushed up by the pressure inside the moon.', solid: 6 },
    ],
    title: 'Volcanoes and sulfur',
    facts: [
      'Io is the most volcanic place in the solar system, with about 400 active volcanoes.',
      'The yellow, orange, red and white colors all come from sulfur.',
      'Jupiter looks almost 40 times wider in Io’s sky than our Moon looks from Earth!',
    ],
  },
  // ------------------------------------------------------------ Europa: smooth ice, red-brown cracks, ice blocks, Jupiter overhead
  europa: {
    pattern: 'cracks', ground: ['#f1eadc', '#d8c8b0', '#ffffff'], accent: '#a0583a', rough: 0.12, craters: 3, shine: 0.7,
    rocks: { n: 25, colors: ['#e8e0d0', '#d0c0a8', '#fff8ec'], size: [0.2, 0.7] },
    sky: { top: '#000000', horizon: '#04050c', sun: 0.19, stars: true, bodies: [{ id: 'jupiter', size: 30, az: 80, el: 30 }] },
    marks: [
      { kind: 'blocks', polar: 62, az: 200, size: 1, color: '#efe6d6', name: 'Chaos terrain', fact: 'These jumbled ice blocks are “chaos terrain.” The ice broke apart, slid around and froze again, maybe over warm water underneath.', solid: 5 },
      { kind: 'geyser', polar: 70, az: 320, size: 1.2, color: '#ffffff', name: 'A water plume', fact: 'Scientists think Europa may sometimes spray water from its ocean out through cracks in the ice.' },
    ],
    title: 'Smooth ice with red cracks',
    facts: [
      'Europa has one of the smoothest surfaces in the solar system, made of ice.',
      'The reddish-brown lines are cracks where salty stuff from below came up and got colored by Jupiter’s radiation.',
      'Under the ice is a salty ocean with maybe twice as much water as all of Earth’s oceans!',
    ],
  },
  // ------------------------------------------------------------ Ganymede: dark old ground and bright grooved ground, auroras
  ganymede: {
    pattern: 'grooves', ground: ['#8a7c6e', '#5a4e44', '#c8bfb2'], accent: '#d8d0c4', rough: 0.25, craters: 20,
    rocks: { n: 35, colors: ['#6a5e54', '#9a8e80', '#c8bfb2'], size: [0.2, 0.8] },
    sky: { top: '#000000', horizon: '#050410', sun: 0.19, stars: true, extras: ['aurora'], bodies: [{ id: 'jupiter', size: 18, az: 90, el: 28 }] },
    marks: [
      { kind: 'scarp', polar: 62, az: 210, size: 1, color: '#b0a698', name: 'Bright grooved ridges', fact: 'Ganymede’s lighter ground is covered in long ridges and grooves, made when its icy crust stretched and cracked.' },
    ],
    title: 'The biggest moon',
    facts: [
      'Ganymede is the biggest moon in the solar system, even bigger than the planet Mercury!',
      'It has dark, old ground full of craters and lighter ground full of long grooves.',
      'It’s the only moon with its own magnetic field, which makes glowing auroras.',
    ],
  },
  // ------------------------------------------------------------ Saturn: pale gold clouds, the rings across the sky
  saturn: {
    pattern: 'clouds', ground: ['#ecd7a2', '#c9a45e', '#fff4d8'], accent: '#b08a4a', rough: 0, shine: 0.2,
    sky: { top: '#141028', horizon: '#c8a878', sun: 0.1, stars: true, fog: ['#a08a6a', 45, 140],
      rings: { color: '#e8d8b0', tilt: 0.62, inner: 75, outer: 150, opacity: 0.85 },
      bodies: [{ id: 'titan', size: 2, az: 230, el: 30 }] },
    marks: [
      { kind: 'storm', polar: 54, az: 60, size: 0.8, color: '#fff6e0', color2: '#e8d4a8', name: 'A storm', fact: 'About once every 30 years, a giant white storm grows so big it wraps all the way around Saturn.' },
      { kind: 'balloon', polar: 30, az: 150, size: 1, color: '#fff4d8' },
      { kind: 'balloon', polar: 31, az: 330, size: 1.1, color: '#ffe8c0' },
    ],
    title: 'Pale gold clouds and giant rings',
    facts: [
      'Saturn has no solid surface. It’s mostly hydrogen and helium gas.',
      'Its rings are made of billions of pieces of ice and rock, from as small as dust to as big as a house.',
      'Saturn is so light for its size that it would float in a giant bathtub!',
    ],
  },
  // ------------------------------------------------------------ Titan: orange haze, dark dunes, methane lakes, ice pebbles, Huygens
  titan: {
    pattern: 'dunes', ground: ['#8a6a3a', '#4e3a20', '#b08a52'], accent: '#2a2014', rough: 0.25, craters: 0, shine: 0.3,
    rocks: { n: 70, colors: ['#d8c8a8', '#c0ae8a', '#e8dcc0'], size: [0.15, 0.5] },
    sky: { top: '#a8641e', horizon: '#e0a050', sun: 0, hazy: true, stars: false, fog: ['#c8883a', 18, 80] },
    marks: [
      { kind: 'lake', polar: 54, az: 138, size: 0.9, color: '#33291a', solid: 4.8, name: 'A methane lake', fact: 'This lake isn’t water. It’s liquid methane and ethane, which are gases on Earth but liquid on super cold Titan.' },
      { kind: 'lake', polar: 60, az: 282, size: 0.7, color: '#33291a', solid: 3.6 },
      { kind: 'huygens', polar: 30, az: 210, size: 1, name: 'The Huygens probe', fact: 'In 2005, Europe’s Huygens probe parachuted down through the haze and landed here. It’s the farthest landing ever made!', solid: 1.2 },
      { kind: 'pebbles', polar: 34, az: 260, size: 1, name: 'Ice pebbles', fact: 'Huygens saw round pebbles here. They’re made of ice that’s as hard as rock, rounded by flowing liquid long ago.' },
    ],
    title: 'Orange haze and methane lakes',
    facts: [
      'Titan is the only moon with thick air, and the haze is so thick you can’t see Saturn from the ground.',
      'Besides Earth, it’s the only place we know with rain, rivers and lakes on the surface. But they’re liquid methane, not water!',
      'Long dunes of dark grains cover big parts of Titan.',
    ],
  },
  // ------------------------------------------------------------ Enceladus: bright clean ice, tiger stripes, geysers, Saturn in the sky
  enceladus: {
    pattern: 'tiger', ground: ['#f4f8ff', '#cfe0f4', '#ffffff'], accent: '#5aa0e0', rough: 0.15, craters: 10, shine: 0.8,
    rocks: { n: 30, colors: ['#e8f0ff', '#d0e0f4', '#ffffff'], size: [0.2, 0.6] },
    sky: { top: '#000000', horizon: '#03060f', sun: 0.1, stars: true, bodies: [{ id: 'saturn', size: 26, az: 70, el: 22, rings: true }] },
    marks: [
      { kind: 'geyser', polar: 60, az: 180, size: 1.6, color: '#e8f7ff', name: 'A tiger-stripe geyser', fact: 'Geysers along the “tiger stripe” cracks shoot icy water into space, and that ice helps make one of Saturn’s rings!' },
      { kind: 'geyser', polar: 64, az: 210, size: 1.2, color: '#e8f7ff' },
      { kind: 'geyser', polar: 68, az: 160, size: 1.3, color: '#e8f7ff' },
    ],
    title: 'The shiniest ice',
    facts: [
      'Enceladus is covered in fresh, clean ice that reflects almost all the sunlight that hits it.',
      'Blue cracks called tiger stripes shoot out geysers of icy water.',
      'Under the ice is a salty ocean, one of the best places to look for life beyond Earth.',
    ],
  },
  // ------------------------------------------------------------ Uranus: pale blue-green haze, tipped-over rings
  uranus: {
    pattern: 'clouds', ground: ['#b4ecef', '#7ac8d4', '#e4fbfc'], accent: '#9ad8e0', rough: 0, shine: 0.3,
    sky: { top: '#0e2a3a', horizon: '#8ad4dc', sun: 0.05, stars: true, fog: ['#6ab4c0', 45, 140],
      rings: { color: '#3a4a5a', tilt: 1.45, inner: 90, outer: 110, opacity: 0.5 } },
    marks: [
      { kind: 'balloon', polar: 30, az: 150, size: 1, color: '#e8fcff' },
      { kind: 'balloon', polar: 31, az: 330, size: 1.1, color: '#d8f4ff' },
      { kind: 'storm', polar: 54, az: 100, size: 0.5, color: '#ffffff', color2: '#d8f8fa', name: 'A bright cloud', fact: 'Uranus looks plain, but telescopes see bright methane-ice clouds come and go.' },
    ],
    title: 'Blue-green and tipped over',
    facts: [
      'Uranus has no solid surface. It’s an “ice giant” made of water, ammonia and methane around a small rocky core.',
      'It looks blue-green because methane in its air soaks up red light.',
      'Uranus spins tipped on its side, so its thin, dark rings stand up and down!',
    ],
  },
  // ------------------------------------------------------------ Neptune: deep blue, racing white clouds, a dark storm
  neptune: {
    pattern: 'clouds', ground: ['#4a6ef0', '#2a3aa8', '#8aa6ff'], accent: '#1a2470', rough: 0, shine: 0.3,
    sky: { top: '#060c30', horizon: '#3a5ad0', sun: 0.03, stars: true, fog: ['#2a3a9a', 45, 140], extras: ['streaks'],
      bodies: [{ id: 'triton', size: 2, az: 230, el: 35 }] },
    marks: [
      { kind: 'storm', polar: 55, az: 140, size: 1.1, color: '#14185a', color2: '#2a3aa0', name: 'The Great Dark Spot', fact: 'Voyager 2 saw a giant dark storm here in 1989, about as wide as Earth. Neptune’s dark storms come and go.' },
      { kind: 'balloon', polar: 30, az: 150, size: 1, color: '#dfe8ff' },
      { kind: 'balloon', polar: 31, az: 330, size: 1.1, color: '#c8d8ff' },
    ],
    title: 'Deep blue and super windy',
    facts: [
      'Neptune has the fastest winds in the solar system, about 2,000 km/h. Watch the white clouds race by!',
      'It’s deep blue because of methane in its air.',
      'From Neptune, the Sun looks like a very bright star.',
    ],
  },
  // ------------------------------------------------------------ Triton: pink cantaloupe ground, dark nitrogen geysers, Neptune overhead
  triton: {
    pattern: 'cantaloupe', ground: ['#e8cfc8', '#b89a98', '#fff0ec'], accent: '#5a4a50', rough: 0.25, craters: 2, shine: 0.5,
    rocks: { n: 25, colors: ['#d8c0bc', '#b8a0a0', '#f4e4e0'], size: [0.2, 0.6] },
    sky: { top: '#000000', horizon: '#05060f', sun: 0.03, stars: true, bodies: [{ id: 'neptune', size: 30, az: 80, el: 28 }] },
    marks: [
      { kind: 'geyser', polar: 58, az: 200, size: 1.3, color: '#3a3238', name: 'A nitrogen geyser', fact: 'Triton’s geysers shoot dark dust about 8 km high. The wind blows it sideways, leaving long dark streaks on the ground.' },
      { kind: 'geyser', polar: 64, az: 300, size: 1, color: '#3a3238' },
    ],
    title: 'Cantaloupe ice',
    facts: [
      'Triton’s ground has bumps and dimples that make it look like the skin of a cantaloupe melon.',
      'It’s so cold, about −235 °C, that nitrogen gas freezes into ice.',
      'Triton goes around Neptune backwards, so it was probably captured from the Kuiper Belt long ago.',
    ],
  },
  // ------------------------------------------------------------ Pluto: the nitrogen-ice heart, ice mountains, blue haze, Charon
  pluto: {
    pattern: 'polygons', ground: ['#fbf3e8', '#d8c6ae', '#ffffff'], accent: '#c0a88a', accent2: '#7a3e24', rough: 0.15, craters: 6, shine: 0.5,
    rocks: { n: 30, colors: ['#e8dccc', '#9a6a4a', '#d8c8b4'], size: [0.2, 0.7] },
    sky: { top: '#000000', horizon: '#2a4aa0', sun: 0.025, stars: true, extras: ['haze'],
      bodies: [{ color: '#a8a4a0', color2: '#6a6662', name: 'Charon', size: 9, az: 100, el: 30 }] },
    marks: [
      { kind: 'mountain', polar: 64, az: 200, size: 1.1, color: '#d8ccbc', color2: '#ffffff', name: 'Water-ice mountains', fact: 'These mountains are made of water ice frozen as hard as rock, and they’re about as tall as the Rocky Mountains!', solid: 6 },
      { kind: 'mountain', polar: 68, az: 235, size: 0.8, color: '#cfc2b0', color2: '#ffffff', solid: 5 },
      { kind: 'mountain', polar: 70, az: 170, size: 0.7, color: '#c8b8a4', color2: '#ffffff', solid: 4 },
    ],
    title: 'Pluto’s icy heart',
    facts: [
      'You’re in Pluto’s giant heart, Sputnik Planitia: a plain of frozen nitrogen split into big shapes called cells that slowly churn like a lava lamp.',
      'The reddish-brown patches are made when sunlight changes the ice, a bit like a sunburn.',
      'Pluto has a thin blue haze, and its big moon Charon always stays in the same spot in the sky!',
    ],
  },
};

/** every real probe and lander you can find in the towns (for the Probe Logbook) */
export const PROBE_KINDS = ['lander', 'apollo', 'philae', 'huygens'];
export const PROBE_SITES = Object.entries(SURF).flatMap(([world, sp]) => sp.marks.filter((m) => PROBE_KINDS.includes(m.kind) && m.name).map((m) => ({ world, name: m.name!, fact: m.fact || '', capsule: m.shape === 'capsule' })));
