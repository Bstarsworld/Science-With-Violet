// Violet's Milky Way: the real Sun, planets, moons, the International Space Station and satellites.
// Every number here comes from NASA (Planetary Fact Sheet, nssdc.gsfc.nasa.gov; science.nasa.gov; nasa.gov ISS facts).
// The map squeezes space so a flight takes seconds, but the facts kids read are the real ones.
import type { Look } from '../store/progress';

export type BodyKind = 'star' | 'planet' | 'moon' | 'dwarf' | 'station' | 'comet';
export type Surface = 'earth' | 'rock' | 'ice' | 'cloud' | 'station' | 'lava' | 'ocean';
export type Weather = 'none' | 'wind' | 'dust' | 'acid' | 'snow' | 'methane' | 'geysers' | 'volcano' | 'heat' | 'storm' | 'sparkle';
export type BuildingId = 'npc' | 'recycle' | 'mechanic' | 'shop' | 'realty' | 'garage' | 'home';

/** a step of a mission: grab things around town, go somewhere, ride, or answer a question */
export type Step =
  | { k: 'collect'; n: number; thing: string; emoji: string; say: string }
  | { k: 'visit'; b: BuildingId; say: string }
  | { k: 'ride'; secs: number; say: string }
  | { k: 'quiz'; q: string; a: string[]; right: number; fact: string }
  // Earth's big missions
  | { k: 'city'; id: string; say: string } // get to a city
  | { k: 'mark'; site: string; name: string; say: string } // walk up to a famous place outdoors
  | { k: 'stamp'; room: string; say: string } // go inside a landmark and earn its passport stamp
  | { k: 'circle'; place: string; say: string } // sail all the way around an island
  | { k: 'catch'; n: number; say: string } // catch crates of fish
  | { k: 'sell'; n: number; say: string } // sell crates of fish at a harbor
  | { k: 'oceans'; n: number; say: string }; // sail on different oceans
export type Quest = { id: string; title: string; intro: string; steps: Step[]; coins: number; prize?: string; done: string };

export type Gear = { id: string; name: string; emoji: string; what: string };
export type Vehicle = { id: string; name: string; emoji: string; model: 'bike' | 'rover' | 'blimp' | 'glider' | 'sled' | 'sub' | 'drone' | 'hopper' | 'board' | 'jetpack' | 'crawler' | 'sail' | 'car' | 'kart' | 'scooter' | 'monster' | 'boat' | 'balloon' | 'bobsled' | 'ufo' | 'mech' | 'plane' | 'sailboat' | 'rowboat' | 'jetski' | 'fishboat' | 'yacht'; price: number; speed: number; what: string; c?: string; c2?: string /* paint colors */ };
export type Land = {
  surface: Surface; weather: Weather; town: string; outpost?: boolean;
  palette: { ground: string; ground2: string; sky: string; fog: string; light: string; accent: string };
  gravity: number; // × Earth: how high you jump
  helmet?: boolean; // no air you can breathe: wear a bubble helmet
  hazard: { name: string; emoji: string; what: string };
  gear?: Gear; // earned in the survival mission (not needed at home on Earth)
  npc: { name: string; title: string; look: Look; hi: string };
  survival?: Quest; // the first job when you land: you can't leave the landing dome until it's done
  quests: Quest[]; // more missions after that
  vehicle: Vehicle;
};
export type Body = {
  id: string; name: string; kind: BodyKind; parent?: string; emoji: string;
  /** where it sits on the (squeezed) map: distance from its parent and angle in degrees */
  orbit: number; angle: number; size: number;
  color: string; color2: string; look: 'sun' | 'rock' | 'earth' | 'gas' | 'ice' | 'cloud' | 'station' | 'comet' | 'sat';
  rings?: string; spin?: number; tilt?: number;
  stats?: { fromSun?: string; day?: string; year?: string; gravity?: string; temp?: string; moons?: string; size?: string };
  facts: string[]; // shown on the planet card and when you fly past
  flyby: string; // the one-liner when you zoom past
  land?: Land;
};

const L = (l: Partial<Look> & Pick<Look, 'name' | 'skin' | 'hair' | 'hairStyle' | 'shirt'>): Look => ({ coat: '#ffffff', goggles: 'none', hat: 'none', pet: 'none', ...l });
const quiz = (q: string, a: string[], right: number, fact: string): Step => ({ k: 'quiz', q, a, right, fact });

export const BODIES: Body[] = [
  // ------------------------------------------------------------------ the Sun
  {
    id: 'sun', name: 'The Sun', kind: 'star', emoji: '☀️', orbit: 0, angle: 0, size: 18, color: '#ffd23f', color2: '#ff7a3d', look: 'sun',
    stats: { size: 'About 1.3 million Earths could fit inside', temp: 'About 5,500 °C on the outside' },
    facts: [
      'The Sun is a star: a giant ball of hot gas that makes its own light.',
      'Sunlight takes about 8 minutes to reach Earth.',
      'NASA’s Parker Solar Probe has flown closer to the Sun than anything people ever built.',
    ],
    flyby: 'Too hot to land! The Sun is a star, and its light takes about 8 minutes to reach Earth.',
  },
  // ------------------------------------------------------------------ Mercury
  {
    id: 'mercury', name: 'Mercury', kind: 'planet', emoji: '🌑', orbit: 55, angle: 205, size: 2.4, color: '#b8a99a', color2: '#7d6f63', look: 'rock',
    stats: { fromSun: '58 million km', day: '176 Earth days (sunrise to sunrise)', year: '88 Earth days', gravity: '0.38 × Earth', temp: '430 °C day · −180 °C night', moons: '0' },
    facts: [
      'Mercury is the smallest planet and the closest one to the Sun.',
      'A year on Mercury is only 88 Earth days.',
      'There’s almost no air to hold heat, so days are 430 °C and nights are −180 °C!',
      'NASA’s MESSENGER spacecraft found ice hiding in craters at Mercury’s poles, where sunlight never reaches.',
    ],
    flyby: 'Mercury zooms around the Sun in just 88 days, the fastest planet of all!',
    land: {
      surface: 'rock', weather: 'heat', town: 'Crater Camp',
      palette: { ground: '#a89c90', ground2: '#6e635a', sky: '#05030f', fog: '#2a1d14', light: '#fff1d6', accent: '#ffb23f' },
      gravity: 0.38, helmet: true,
      hazard: { name: 'Blazing days, freezing nights', emoji: '🔥', what: 'With almost no air, the ground bakes in the day and freezes at night.' },
      gear: { id: 'thermo-suit', name: 'Thermo Suit', emoji: '🧯', what: 'Keeps you cool in the day and toasty at night.' },
      npc: { name: 'Dr. Sol Rivera', title: 'Sun Scientist', hi: 'Welcome to Crater Camp! We live in the shady craters near the pole, where it’s not too hot.',
        look: L({ name: 'Dr. Sol Rivera', build: 'girl', skin: '#b67a4e', hair: '#1a0f0a', hairStyle: 'bun', shirt: '#ffb23f', glasses: 'round', face: 'grin' }) },
      survival: {
        id: 'mercury-survive', title: 'Beat the Heat', intro: 'Mercury’s days are hot enough to melt lead! Help me get the camp ready so you can stay.',
        steps: [
          { k: 'collect', n: 3, thing: 'chunk of polar ice', emoji: '🧊', say: 'Grab 3 chunks of ice from the shady crater. It’s our drinking water!' },
          quiz('Why does Mercury get SO cold at night?', ['It has almost no air to hold the heat', 'The Sun turns off', 'It snows every night'], 0, 'Air works like a blanket. Mercury has almost none, so the heat escapes into space at night.'),
        ],
        coins: 20, done: 'You did it! Here’s your Thermo Suit. Now you can explore all of Mercury.',
      },
      quests: [
        { id: 'mercury-1', title: 'Speedy Planet', intro: 'Mercury is the fastest planet. Let’s learn its numbers!', steps: [
          quiz('How long is a year on Mercury?', ['88 Earth days', '365 Earth days', '10 years'], 0, 'Mercury is so close to the Sun that it goes all the way around in just 88 days.'),
          { k: 'ride', secs: 10, say: 'Take the Shadow Crawler for a spin around the crater.' },
        ], coins: 12, done: 'Zoom zoom! You know Mercury’s speedy secret.' },
      ],
      vehicle: { id: 'shadow-crawler', name: 'Shadow Crawler', emoji: '🐛', model: 'crawler', price: 35, speed: 2.0, what: 'Six big wheels that stay in the crater shadows, where it’s cooler.' },
    },
  },
  // ------------------------------------------------------------------ Venus
  {
    id: 'venus', name: 'Venus', kind: 'planet', emoji: '🟡', orbit: 85, angle: 150, size: 4.0, color: '#f2d28a', color2: '#d9a441', look: 'cloud',
    stats: { fromSun: '108 million km', day: '243 Earth days (it spins backwards!)', year: '225 Earth days', gravity: '0.91 × Earth', temp: '464 °C', moons: '0' },
    facts: [
      'Venus is the hottest planet, even hotter than Mercury!',
      'Its thick carbon dioxide air traps heat like a blanket. That’s called the greenhouse effect.',
      'Venus spins backwards, so the Sun rises in the west.',
      'A day on Venus is longer than its year!',
      'About 50 km up in the clouds, the air pressure and temperature are almost like Earth’s.',
    ],
    flyby: 'Venus is wrapped in thick clouds of sulfuric acid. It’s the hottest planet: 464 °C!',
    land: {
      surface: 'cloud', weather: 'acid', town: 'Sky Harbor',
      palette: { ground: '#f6e3b0', ground2: '#e2b763', sky: '#e8a33d', fog: '#f0c070', light: '#fff4d0', accent: '#ff7a3d' },
      gravity: 0.91, helmet: true,
      hazard: { name: 'Acid clouds', emoji: '☔', what: 'The ground is hot enough to melt lead, so this city floats in the clouds. But the clouds drizzle acid!' },
      gear: { id: 'acid-coat', name: 'Acid-Proof Raincoat', emoji: '🧥', what: 'A shiny coat that acid rain slides right off.' },
      npc: { name: 'Captain Aria Bloom', title: 'Cloud City Pilot', hi: 'Welcome to Sky Harbor, a city floating 50 km above Venus! Down there it’s 464 °C. Up here it’s comfy.',
        look: L({ name: 'Captain Aria Bloom', build: 'girl', skin: '#7a4a2a', hair: '#ff9ad0', hairStyle: 'puffs', shirt: '#ff7a3d', hat: 'cap', hatColor: '#ffd23f', face: 'grin' }) },
      survival: {
        id: 'venus-survive', title: 'Keep the City Floating', intro: 'Here’s a cool trick: Earth air is lighter than Venus air, so a balloon full of plain air floats here! Help me fill the city’s balloons.',
        steps: [
          { k: 'collect', n: 3, thing: 'air balloon', emoji: '🎈', say: 'Catch 3 runaway air balloons and bring them back.' },
          quiz('Why is Venus even hotter than Mercury?', ['Its thick air traps the heat', 'It has lava oceans', 'It’s closer to the Sun'], 0, 'Venus’s thick carbon dioxide air traps the Sun’s heat. Scientists call it the greenhouse effect.'),
        ],
        coins: 20, done: 'The city is floating high! Take this Acid-Proof Raincoat for exploring.',
      },
      quests: [
        { id: 'venus-1', title: 'Backwards Planet', intro: 'Venus does something no other big planet does.', steps: [
          quiz('Where does the Sun rise on Venus?', ['In the west', 'In the east', 'It never rises'], 0, 'Venus spins backwards compared to Earth, so the Sun rises in the west and sets in the east.'),
          { k: 'ride', secs: 10, say: 'Fly the Cloud Blimp around Sky Harbor.' },
        ], coins: 12, done: 'You’re a Venus expert now!' },
      ],
      vehicle: { id: 'cloud-blimp', name: 'Cloud Blimp', emoji: '🎈', model: 'blimp', price: 40, speed: 1.9, what: 'A little airship. Scientists really have planned airships to explore Venus’s clouds.' },
    },
  },
  // ------------------------------------------------------------------ Earth (home)
  {
    id: 'earth', name: 'Earth', kind: 'planet', emoji: '🌍', orbit: 120, angle: 90, size: 4.2, color: '#3e8ef0', color2: '#4fbf6a', look: 'earth', spin: 0.3,
    stats: { fromSun: '150 million km', day: '24 hours', year: '365 days', gravity: '1 × Earth', temp: '15 °C on average', moons: '1' },
    facts: [
      'Earth is the only planet we know of with life on it.',
      'About 71% of Earth is covered in water.',
      'Earth’s air is mostly nitrogen and oxygen, the oxygen we breathe.',
      'More than 40,000 pieces of space junk are tracked going around Earth.',
    ],
    flyby: 'Home sweet home! Earth is the only planet we know of with life.',
    land: {
      surface: 'earth', weather: 'none', town: 'Violet Town',
      palette: { ground: '#6fd06a', ground2: '#3fae5a', sky: '#7fd6ff', fog: '#bfe8ff', light: '#fff6e0', accent: '#ff5fa2' },
      gravity: 1,
      hazard: { name: 'None! It’s home', emoji: '🏡', what: 'Earth has air to breathe, water to drink and just the right temperature.' },
      npc: { name: 'Mayor Mo', title: 'Mayor of Violet Town', hi: 'Welcome home, scientist! Your first lab is right here in Violet Town, and it’s free.',
        look: L({ name: 'Mayor Mo', build: 'boy', skin: '#4a2a18', hair: '#e8e4f0', hairStyle: 'buzz', shirt: '#46c2ff', top: 'tee', glasses: 'square', face: 'smile' }) },
      quests: [
        { id: 'earth-1', title: 'Weather Watcher', intro: 'Every day, people launch weather balloons all over the world to see what the weather will do.', steps: [
          { k: 'collect', n: 4, thing: 'weather balloon', emoji: '🎈', say: 'Find 4 weather balloons that blew around town.' },
          quiz('What do weather balloons measure?', ['Wind, temperature and wetness of the air', 'How tall trees are', 'The ocean'], 0, 'Weather balloons carry little sensors high into the sky to measure wind, temperature and humidity.'),
        ], coins: 12, done: 'Great forecast, weather scientist!' },
        { id: 'earth-2', title: 'Clean Up Crew', intro: 'Space junk is old rocket parts and broken satellites. Bring some to the Recycling Center!', steps: [
          { k: 'visit', b: 'recycle', say: 'Visit the Recycling Center to see what happens to space junk.' },
          quiz('Why is space junk a problem?', ['It zooms so fast it can hit spacecraft', 'It smells bad', 'It makes noise'], 0, 'Junk near Earth can go about 28,000 km/h, so even a tiny chip of paint can dent a spacecraft window!'),
        ], coins: 10, done: 'Thanks for helping keep space clean!' },
        { id: 'earth-road', title: 'Coast to Coast Road Trip', intro: 'Drive all the way across America, from New York to Los Angeles, and stop at the sights along the way!', steps: [
          { k: 'city', id: 'nyc', say: 'Get to New York City. Fly from Violet Island Airport ✈️ or sail from the harbor ⚓.' },
          { k: 'mark', site: 'bean', name: 'The Bean, Chicago', say: 'Follow the highway west to The Bean in Chicago.' },
          { k: 'stamp', room: 'arch', say: 'Go inside the Gateway Arch in St. Louis and earn its stamp.' },
          { k: 'mark', site: 'whale', name: 'The Blue Whale of Catoosa', say: 'Find the Blue Whale beside the road in Oklahoma.' },
          { k: 'mark', site: 'cadillac', name: 'Cadillac Ranch, Texas', say: 'Find the painted cars at Cadillac Ranch in Texas.' },
          { k: 'mark', site: 'canyon', name: 'The Grand Canyon', say: 'See the Grand Canyon in Arizona.' },
          { k: 'city', id: 'la', say: 'Drive on to Los Angeles, on the Pacific coast!' },
          quiz('Where does the real Route 66 go?', ['From Chicago to the Los Angeles coast', 'From New York to London', 'All the way around the Moon'], 0, 'Route 66 opened in 1926 and ran about 3,900 km from Chicago to Santa Monica, beside Los Angeles. People call it the Mother Road.'),
        ], coins: 40, done: 'You drove from the Atlantic to the Pacific! In real life that’s about 4,500 km.' },
        { id: 'earth-liberty', title: 'Sail Around Lady Liberty', intro: 'The Statue of Liberty stands on her own island. Take a boat or a jet ski all the way around her!', steps: [
          { k: 'circle', place: 'liberty', say: 'Launch a boat at New York’s harbor and sail all the way around the Statue of Liberty.' },
          { k: 'stamp', room: 'liberty', say: 'Hop off on Liberty Island, go inside the statue and earn its stamp.' },
          { k: 'stamp', room: 'ellis', say: 'Ellis Island is right next door. Visit its museum and earn the stamp.' },
          quiz('Which island is the Statue of Liberty on?', ['Liberty Island', 'Ellis Island', 'Coney Island'], 0, 'She stands on Liberty Island. Ellis Island, right next door, is where more than 12 million people arrived to start new lives in America.'),
        ], coins: 30, done: 'What a view! Lady Liberty has welcomed ships since 1886.' },
        { id: 'earth-fish', title: 'Feed the City', intro: 'Cities need food from the sea. Catch some fish, but leave enough for tomorrow!', steps: [
          { k: 'catch', n: 3, say: 'Take a fishing boat to a fishing ground (look for the buoys 🎣 on the map) and catch 3 crates of fish.' },
          { k: 'sell', n: 3, say: 'Sell 3 crates at any city’s harbor.' },
          quiz('What is overfishing?', ['Catching fish faster than they can have babies', 'Fishing on a rainy day', 'Eating fish for breakfast'], 0, 'If too many fish are caught, there aren’t enough left to have babies, and the fish can disappear. Resting a fishing ground lets them come back.'),
        ], coins: 25, done: 'The city eats well, and there are still fish in the sea. That’s smart fishing!' },
        { id: 'earth-dino', title: 'Fossil Detective', intro: 'Two museums on two coasts hold clues to giant animals from long ago.', steps: [
          { k: 'stamp', room: 'amnh', say: 'Meet the T. rex at the Museum of Natural History in New York.' },
          { k: 'stamp', room: 'labrea', say: 'Now see the mammoths at the La Brea Tar Pits in Los Angeles.' },
          quiz('Did a T. rex ever meet a mammoth?', ['No, they lived millions of years apart', 'Yes, they were best friends', 'Yes, every winter'], 0, 'T. rex died out 66 million years ago. The mammoths at La Brea lived in the last 50,000 years or so. You live much closer in time to the mammoths than T. rex did!'),
        ], coins: 30, done: 'Case solved, fossil detective!' },
        { id: 'earth-towers', title: 'Tower Hunter', intro: 'Three famous towers, in three cities, on three continents. Go inside them all!', steps: [
          { k: 'stamp', room: 'empire', say: 'Go up the Empire State Building in New York.' },
          { k: 'stamp', room: 'bigben', say: 'Visit Big Ben in London.' },
          { k: 'stamp', room: 'tokyotower', say: 'Visit Tokyo Tower in Tokyo.' },
          quiz('Which of the three is the tallest?', ['The Empire State Building', 'Big Ben’s tower', 'Tokyo Tower'], 0, 'With its antenna the Empire State Building is 443 meters tall. Tokyo Tower is 333 meters, and Big Ben’s tower is 96.'),
        ], coins: 35, done: 'You’ve seen the world from the top!' },
        { id: 'earth-space', title: 'Calling Mars', intro: 'Los Angeles is where people talk to robots on Mars. Find out how!', steps: [
          { k: 'stamp', room: 'griffith', say: 'Look through the telescope at Griffith Observatory in Los Angeles.' },
          { k: 'stamp', room: 'jpl', say: 'Visit the Jet Propulsion Lab, where Mars rovers are built.' },
          quiz('How do we talk to a rover on Mars?', ['With radio waves and giant dish antennas', 'By shouting really loud', 'With a very long wire'], 0, 'Radio waves travel at the speed of light, and they still take between about 3 and 22 minutes to reach Mars!'),
        ], coins: 25, done: 'Message received, mission control!' },
        { id: 'earth-oceans', title: 'Around the World by Boat', intro: 'All the oceans join up, so a boat can sail right around the planet. Try it!', steps: [
          { k: 'oceans', n: 4, say: 'Sail a boat on 4 different oceans or seas.' },
          { k: 'stamp', room: 'reef', say: 'Visit the Reef Aquarium in Sydney and earn its stamp.' },
          quiz('Which ocean is the biggest?', ['The Pacific', 'The Arctic', 'The Atlantic'], 0, 'The Pacific Ocean is so big that all the land on Earth could fit inside it.'),
        ], coins: 40, done: 'You’re a real ocean explorer!' },
        { id: 'earth-islands', title: 'Island Hopper', intro: 'Some islands are the tops of volcanoes, and some have animals found nowhere else.', steps: [
          { k: 'mark', site: 'hawaii', name: 'Hawaii', say: 'Sail or fly to Hawaii, in the middle of the Pacific.' },
          { k: 'mark', site: 'galapagos', name: 'The Galápagos Islands', say: 'Find the giant tortoises of the Galápagos, off South America.' },
          { k: 'mark', site: 'iceland', name: 'Iceland’s geysers', say: 'See the geysers of Iceland, in the North Atlantic.' },
          quiz('How were these islands made?', ['Volcanoes under the sea built them up', 'People dug them', 'They fell from space'], 0, 'Hot melted rock came up from the sea floor, cooled and piled up until it poked out of the water.'),
        ], coins: 40, done: 'Three volcano islands in one trip!' },
        { id: 'earth-time', title: 'Time Traveler', intro: 'Visit three places that tell us about time, from today to hundreds of thousands of years ago.', steps: [
          { k: 'stamp', room: 'greenwich', say: 'Stand where the world’s time begins, at Greenwich in London.' },
          { k: 'stamp', room: 'giza', say: 'Go inside a 4,500-year-old pyramid in Cairo.' },
          { k: 'stamp', room: 'station', say: 'See ancient ice at the Science Base in Antarctica.' },
          quiz('How can ice tell us about long ago?', ['Tiny bubbles in it hold air from long ago', 'It has dates written on it', 'It tastes like history'], 0, 'Snow piles up every year and traps little bubbles of air. The oldest ice cores drilled so far hold air that is over 800,000 years old.'),
        ], coins: 40, done: 'You traveled 800,000 years without a time machine!' },
      ],
      vehicle: { id: 'e-bike', name: 'Electric Bike', emoji: '🚲', model: 'bike', price: 0, speed: 1.8, what: 'Runs on a battery, so it doesn’t make smoke. Free for every scientist!' },
    },
  },
  {
    id: 'moon', name: 'The Moon', kind: 'moon', parent: 'earth', emoji: '🌕', orbit: 12, angle: 30, size: 1.3, color: '#d9d4cc', color2: '#a39e96', look: 'rock',
    stats: { fromSun: '384,400 km from Earth', day: '29.5 Earth days', year: 'Goes around Earth in 27 days', gravity: '0.17 × Earth (one sixth!)', temp: '120 °C day · −170 °C night', size: 'About a quarter as wide as Earth' },
    facts: [
      '12 astronauts walked on the Moon between 1969 and 1972.',
      'There’s no wind on the Moon, so astronauts’ footprints are still there.',
      'The Moon always shows Earth the same side.',
      'You weigh about one sixth as much on the Moon. You could jump super high!',
    ],
    flyby: 'Our Moon! 12 astronauts have walked on it, and their footprints are still there.',
    land: {
      surface: 'rock', weather: 'sparkle', town: 'Tranquility Base',
      palette: { ground: '#d6d1c8', ground2: '#9a958e', sky: '#02010a', fog: '#1a1830', light: '#ffffff', accent: '#46c2ff' },
      gravity: 0.17, helmet: true,
      hazard: { name: 'No air at all', emoji: '🫧', what: 'There’s no air to breathe on the Moon, and the Sun’s light is super strong.' },
      gear: { id: 'moon-suit', name: 'Space Suit + Moon Boots', emoji: '🧑‍🚀', what: 'Your own air supply and boots for moon dust.' },
      npc: { name: 'Commander Neil Okafor', title: 'Moon Base Commander', hi: 'Welcome to Tranquility Base, named after where Apollo 11 landed in 1969!',
        look: L({ name: 'Commander Neil Okafor', build: 'boy', skin: '#5e3620', hair: '#1a0f0a', hairStyle: 'fade', shirt: '#ffffff', coat: '#e8e4ff', hat: 'helmet', face: 'smile' }) },
      survival: {
        id: 'moon-survive', title: 'One Small Step', intro: 'No air, no wind, and you can jump six times higher than on Earth! Let’s get you suited up.',
        steps: [
          { k: 'collect', n: 3, thing: 'Moon rock', emoji: '🪨', say: 'Pick up 3 Moon rocks. Apollo astronauts brought 382 kg of them home!' },
          quiz('Why do footprints stay on the Moon for so long?', ['There’s no wind or rain to wash them away', 'The Moon is sticky', 'Robots guard them'], 0, 'With no air, there’s no wind or rain, so footprints can stay for a very long time.'),
        ],
        coins: 20, done: 'Suit up! You can explore the whole Moon now. Try jumping!',
      },
      quests: [
        { id: 'moon-1', title: 'Moon Buggy', intro: 'Apollo 15, 16 and 17 brought a real car to the Moon: the Lunar Roving Vehicle!', steps: [
          { k: 'ride', secs: 12, say: 'Drive the Lunar Rover for a bit.' },
          quiz('How much would you weigh on the Moon?', ['About one sixth of your Earth weight', 'Twice as much', 'The same'], 0, 'The Moon’s gravity is about one sixth of Earth’s. A 30 kg kid would feel like 5 kg!'),
        ], coins: 12, done: 'You drove on the Moon. Just like the astronauts!' },
      ],
      vehicle: { id: 'lunar-rover', name: 'Lunar Rover', emoji: '🚙', model: 'rover', price: 30, speed: 2.1, what: 'Just like the real Lunar Roving Vehicle astronauts drove on Apollo 15, 16 and 17.' },
    },
  },
  {
    id: 'iss', name: 'International Space Station', kind: 'station', parent: 'earth', emoji: '🛰️', orbit: 7.5, angle: 200, size: 1.0, color: '#e8ecf4', color2: '#3a5aa8', look: 'station',
    stats: { fromSun: 'About 400 km above Earth', day: '16 sunrises every day!', year: 'Goes around Earth every 90 minutes', gravity: 'Everything floats', size: 'Almost as long as a football field (109 m)' },
    facts: [
      'The ISS goes around Earth 16 times a day, so astronauts see 16 sunrises every day!',
      'It zooms at about 8 km every second.',
      'People have lived on it non-stop since November 2000.',
      'Usually 7 astronauts live there. They sleep in sleeping bags strapped to the wall.',
    ],
    flyby: 'The International Space Station: astronauts there see 16 sunrises every day!',
    land: {
      surface: 'station', weather: 'sparkle', town: 'Space Station', outpost: true,
      palette: { ground: '#dfe5ef', ground2: '#9aa7c0', sky: '#030616', fog: '#0b1d4d', light: '#ffffff', accent: '#46c2ff' },
      gravity: 0.12, helmet: true,
      hazard: { name: 'Floating in space', emoji: '🌌', what: 'You’re outside the station on a spacewalk! Without a tether you could float away.' },
      gear: { id: 'tether', name: 'Spacewalk Tether', emoji: '🪢', what: 'A strong line that clips you to the station so you can’t float away.' },
      npc: { name: 'Astronaut Kim', title: 'Station Commander', hi: 'Welcome aboard the ISS! We’re 400 km above Earth, going about 8 km every second.',
        look: L({ name: 'Astronaut Kim', build: 'girl', skin: '#f0c9a0', hair: '#0f0a08', hairStyle: 'bob', shirt: '#1f5fd6', top: 'tee', face: 'smile' }) },
      survival: {
        id: 'iss-survive', title: 'First Spacewalk', intro: 'Everything floats up here! Let’s clip on your tether and catch the floating snacks.',
        steps: [
          { k: 'collect', n: 3, thing: 'floating snack', emoji: '🥫', say: 'Catch 3 snacks that floated out of the kitchen!' },
          quiz('How many sunrises do astronauts see every day?', ['16', '1', '100'], 0, 'The ISS goes around Earth every 90 minutes, so the crew sees 16 sunrises and 16 sunsets a day.'),
        ],
        coins: 20, done: 'Great spacewalk! Your tether keeps you safe out here.',
      },
      quests: [
        { id: 'iss-1', title: 'Jetpack Pilot', intro: 'In 1984, astronaut Bruce McCandless flew a jetpack in space with no tether at all!', steps: [
          { k: 'ride', secs: 10, say: 'Fly the Space Jetpack around the station.' },
        ], coins: 10, done: 'Smooth flying, astronaut!' },
      ],
      vehicle: { id: 'mmu', name: 'Space Jetpack', emoji: '🎒', model: 'jetpack', price: 45, speed: 2.0, what: 'Like the real Manned Maneuvering Unit, flown in space in 1984.' },
    },
  },
  // ------------------------------------------------------------------ Mars
  {
    id: 'mars', name: 'Mars', kind: 'planet', emoji: '🔴', orbit: 165, angle: 40, size: 3.0, color: '#d9653a', color2: '#9a3a22', look: 'rock',
    stats: { fromSun: '228 million km', day: '24 hours 40 minutes', year: '687 Earth days', gravity: '0.38 × Earth', temp: '−65 °C on average', moons: '2 (Phobos and Deimos)' },
    facts: [
      'Mars is red because its dust has rust in it (iron oxide).',
      'Olympus Mons on Mars is the biggest volcano in the solar system, about 22 km tall. That’s 2.5 times taller than Mount Everest!',
      'Dust storms on Mars can sometimes cover the whole planet.',
      'In 2021 the helicopter Ingenuity made the first powered flight on another planet.',
      'A day on Mars is just a little longer than a day on Earth.',
    ],
    flyby: 'Mars, the Red Planet! Its dust is red because it has rust in it.',
    land: {
      surface: 'rock', weather: 'dust', town: 'Red Rock City',
      palette: { ground: '#d8653a', ground2: '#a8432a', sky: '#d9a07a', fog: '#c27a52', light: '#ffe0c2', accent: '#ffd23f' },
      gravity: 0.38, helmet: true,
      hazard: { name: 'Thin air + dust storms', emoji: '🌪️', what: 'Mars air is very thin and mostly carbon dioxide. You can’t breathe it, and dust storms blow everywhere.' },
      gear: { id: 'oxygen-helmet', name: 'Oxygen Helmet', emoji: '🫧', what: 'A bubble helmet full of fresh air, with a dust filter.' },
      npc: { name: 'Dr. Ada Santos', title: 'Mars Geologist', hi: 'Welcome to Red Rock City! Careful: you can’t breathe Mars air. Let’s get you an oxygen helmet.',
        look: L({ name: 'Dr. Ada Santos', build: 'girl', skin: '#d29a6e', hair: '#5a2a12', hairStyle: 'curls', shirt: '#d8653a', goggles: 'lab', face: 'grin' }) },
      survival: {
        id: 'mars-survive', title: 'Air to Breathe', intro: 'In 2021, a machine called MOXIE on the Perseverance rover turned Mars air into oxygen! Ours needs water ice to run too.',
        steps: [
          { k: 'collect', n: 3, thing: 'chunk of ground ice', emoji: '🧊', say: 'Dig up 3 chunks of ice. Mars has frozen water under the ground!' },
          { k: 'visit', b: 'npc', say: 'Bring the ice back to Dr. Santos’s oxygen maker.' },
          quiz('Why is Mars red?', ['Its dust has rust in it', 'It’s really hot', 'It’s covered in ketchup'], 0, 'Mars dust is full of iron oxide, which is rust! That’s what makes it red.'),
        ],
        coins: 22, done: 'Your Oxygen Helmet is ready. Welcome to Mars, scientist!',
      },
      quests: [
        { id: 'mars-1', title: 'Rover Driver', intro: 'Rovers like Curiosity and Perseverance drive around Mars studying the rocks.', steps: [
          { k: 'ride', secs: 12, say: 'Drive the Mars Rover around Red Rock City.' },
          { k: 'collect', n: 4, thing: 'Mars blueberry', emoji: '🫐', say: 'Find 4 “Mars blueberries”, tiny round stones the Opportunity rover discovered!' },
        ], coins: 14, done: 'Great driving! Those blueberries are made of a mineral called hematite.' },
        { id: 'mars-2', title: 'Giant Volcano', intro: 'Mars has the biggest volcano in the whole solar system.', steps: [
          quiz('What’s the biggest volcano in the solar system?', ['Olympus Mons on Mars', 'Mount Everest', 'Mauna Loa in Hawaii'], 0, 'Olympus Mons is about 22 km tall, about 2.5 times taller than Mount Everest!'),
        ], coins: 8, done: 'Olympus Mons is ginormous!' },
      ],
      vehicle: { id: 'mars-rover', name: 'Mars Rover', emoji: '🚙', model: 'rover', price: 45, speed: 2.1, what: 'Six wheels and a camera mast, like Curiosity and Perseverance.' },
    },
  },
  {
    id: 'phobos', name: 'Phobos', kind: 'moon', parent: 'mars', emoji: '🥔', orbit: 5, angle: 60, size: 0.7, color: '#8a7a6a', color2: '#5a4c40', look: 'rock',
    stats: { size: 'About 22 km wide', year: 'Goes around Mars 3 times a day', gravity: 'Super tiny' },
    facts: ['Phobos is a lumpy moon shaped a bit like a potato.', 'It goes around Mars three times every Mars day.', 'Phobos is slowly getting closer to Mars. In millions of years it may break apart into a ring!'],
    flyby: 'Phobos, the potato-shaped moon of Mars, is slowly spiraling closer to Mars.',
    land: {
      surface: 'rock', weather: 'none', town: 'Potato Outpost', outpost: true,
      palette: { ground: '#8a7a6a', ground2: '#5a4c40', sky: '#04020a', fog: '#2a1d14', light: '#ffe8d0', accent: '#d9653a' },
      gravity: 0.06, helmet: true,
      hazard: { name: 'Almost no gravity', emoji: '🪶', what: 'Phobos is so small that one big jump could almost send you into space!' },
      gear: { id: 'grip-boots', name: 'Grip Boots', emoji: '🥾', what: 'Spiky boots that grab the ground so you don’t bounce away.' },
      npc: { name: 'Pilot Rami', title: 'Moon Hopper', hi: 'Easy does it! On Phobos one jump goes really, really high.',
        look: L({ name: 'Pilot Rami', build: 'boy', skin: '#c68a5a', hair: '#22130c', hairStyle: 'waves', shirt: '#7c4dff', top: 'hoodie', face: 'grin' }) },
      survival: { id: 'phobos-survive', title: 'Don’t Float Away', intro: 'Let’s test your Grip Boots.', steps: [
        { k: 'collect', n: 3, thing: 'Phobos pebble', emoji: '🪨', say: 'Hop over and grab 3 pebbles. Gently!' },
        quiz('What might happen to Phobos in millions of years?', ['It may break apart into a ring around Mars', 'It turns into a star', 'It flies to Earth'], 0, 'Phobos gets a tiny bit closer to Mars every year. Someday Mars’s pull may break it into a ring!'),
      ], coins: 15, done: 'You stuck the landing!' },
      quests: [],
      vehicle: { id: 'bounce-hopper', name: 'Bounce Hopper', emoji: '🦘', model: 'hopper', price: 30, speed: 2.2, what: 'Big springy legs made for tiny moons.' },
    },
  },
  {
    id: 'deimos', name: 'Deimos', kind: 'moon', parent: 'mars', emoji: '🪨', orbit: 7, angle: 220, size: 0.5, color: '#9a8a7a', color2: '#6a5c50', look: 'rock',
    stats: { size: 'About 12 km wide' },
    facts: ['Deimos is the smaller moon of Mars, only about 12 km wide.'],
    flyby: 'Deimos is the little moon of Mars, only about 12 km wide.',
  },
  // ------------------------------------------------------------------ asteroid belt + comet
  {
    id: 'ceres', name: 'Ceres', kind: 'dwarf', emoji: '🪨', orbit: 212, angle: 340, size: 1.2, color: '#9a9590', color2: '#6a6560', look: 'rock',
    stats: { fromSun: '414 million km', size: 'About 940 km wide', year: '4.6 Earth years' },
    facts: ['Ceres is the biggest thing in the asteroid belt. It’s a dwarf planet!', 'NASA’s Dawn spacecraft found bright spots of salt in a crater on Ceres.', 'Asteroids in the belt are usually very far apart. Spacecraft fly right through!'],
    flyby: 'Ceres is the biggest thing in the asteroid belt, a real dwarf planet.',
    land: {
      surface: 'rock', weather: 'sparkle', town: 'Belt Base', outpost: true,
      palette: { ground: '#8f8a84', ground2: '#5c5853', sky: '#03020a', fog: '#1d1a2a', light: '#ffffff', accent: '#ffffff' },
      gravity: 0.03, helmet: true,
      hazard: { name: 'Tiny gravity, no air', emoji: '🪶', what: 'Ceres has no air and only a tiny bit of gravity.' },
      gear: { id: 'tether-ceres', name: 'Asteroid Tether', emoji: '🪢', what: 'Clips you to the ground on tiny worlds.' },
      npc: { name: 'Miner Dot', title: 'Asteroid Scientist', hi: 'Welcome to Belt Base! The white spots you see are salt left behind by salty water.',
        look: L({ name: 'Miner Dot', build: 'girl', skin: '#e9b98f', hair: '#ffd23f', hairStyle: 'pigtails', shirt: '#ffb23f', top: 'hoodie', hat: 'helmet' }) },
      survival: { id: 'ceres-survive', title: 'Salt Detective', intro: 'Help me collect salt for my lab.', steps: [
        { k: 'collect', n: 3, thing: 'salt crystal', emoji: '🧂', say: 'Grab 3 bright salt crystals.' },
        quiz('What is Ceres?', ['A dwarf planet in the asteroid belt', 'A star', 'A comet'], 0, 'Ceres is the biggest object in the asteroid belt, big and round enough to be a dwarf planet.'),
      ], coins: 15, done: 'Salt-tastic!' },
      quests: [],
      vehicle: { id: 'asteroid-miner', name: 'Asteroid Miner', emoji: '⛏️', model: 'crawler', price: 35, speed: 2.0, what: 'A digger with grabby arms for rocky worlds.' },
    },
  },
  {
    id: 'comet', name: 'Comet 67P', kind: 'comet', emoji: '☄️', orbit: 245, angle: 115, size: 1.0, color: '#4a4550', color2: '#bfe8ff', look: 'comet',
    stats: { size: 'About 4 km long, shaped like a rubber duck!' },
    facts: ['In 2014 the Rosetta spacecraft landed a robot named Philae on Comet 67P.', 'Comets are like dirty snowballs: ice, dust and rock.', 'A comet’s tail always points away from the Sun.'],
    flyby: 'Comet 67P! Its tail always points away from the Sun.',
    land: {
      surface: 'ice', weather: 'geysers', town: 'Philae Point', outpost: true,
      palette: { ground: '#5a5560', ground2: '#2e2a33', sky: '#03020a', fog: '#1d3a7a', light: '#e8f7ff', accent: '#46c2ff' },
      gravity: 0.02, helmet: true,
      hazard: { name: 'Almost no gravity', emoji: '🪶', what: 'Comets are tiny, so you weigh almost nothing. Jets of gas shoot out as the ice warms up.' },
      gear: { id: 'harpoon-boots', name: 'Harpoon Boots', emoji: '⚓', what: 'Philae had harpoons and ice screws to hold on. These boots do the same!' },
      npc: { name: 'Professor Ros', title: 'Comet Hunter', hi: 'Welcome to Philae Point, named after the robot that landed here in 2014!',
        look: L({ name: 'Professor Ros', build: 'boy', skin: '#f6d3b3', hair: '#c9c4d9', hairStyle: 'crop', shirt: '#46c2ff', glasses: 'round', face: 'smile' }) },
      survival: { id: 'comet-survive', title: 'Hold On Tight', intro: 'Let’s anchor you down and grab some comet ice.', steps: [
        { k: 'collect', n: 3, thing: 'dusty ice chunk', emoji: '🧊', say: 'Grab 3 dusty ice chunks.' },
        quiz('Which way does a comet’s tail point?', ['Away from the Sun', 'Toward the Sun', 'Always down'], 0, 'Sunlight and the solar wind push the comet’s gas and dust away from the Sun.'),
      ], coins: 15, done: 'Anchored and awesome!' },
      quests: [],
      vehicle: { id: 'comet-sled', name: 'Comet Sled', emoji: '🛷', model: 'sled', price: 30, speed: 2.0, what: 'Glides over dusty comet ice.' },
    },
  },
  // ------------------------------------------------------------------ Jupiter + moons
  {
    id: 'jupiter', name: 'Jupiter', kind: 'planet', emoji: '🟠', orbit: 280, angle: 335, size: 11, color: '#d9a86c', color2: '#a86c3a', look: 'gas', spin: 0.6,
    stats: { fromSun: '778 million km', day: '10 hours (shortest day!)', year: '12 Earth years', gravity: '2.4 × Earth', temp: '−110 °C', moons: '95 known moons' },
    facts: [
      'Jupiter is the biggest planet. More than 1,300 Earths could fit inside!',
      'The Great Red Spot is a giant storm bigger than Earth.',
      'Jupiter has no solid ground. It’s a ball of hydrogen and helium gas.',
      'It has the shortest day of any planet: about 10 hours.',
      'NASA’s Juno spacecraft has been studying Jupiter since 2016.',
    ],
    flyby: 'Jupiter, the giant! More than 1,300 Earths could fit inside it.',
    land: {
      surface: 'cloud', weather: 'storm', town: 'Red Spot Skyport',
      palette: { ground: '#e8c49a', ground2: '#c0804a', sky: '#7a4a2a', fog: '#b0784a', light: '#fff0d8', accent: '#ff5f5f' },
      gravity: 2.4, helmet: true,
      hazard: { name: 'No ground + giant storms', emoji: '🌀', what: 'There’s no ground on Jupiter, just clouds all the way down. This city floats, and storms swirl everywhere.' },
      gear: { id: 'jetpack', name: 'Storm Jetpack', emoji: '🚀', what: 'Keeps you up if you slip off the platform.' },
      npc: { name: 'Captain Juno Park', title: 'Storm Chaser', hi: 'Welcome to Red Spot Skyport! We float high in Jupiter’s clouds. Look, the Great Red Spot!',
        look: L({ name: 'Captain Juno Park', build: 'boy', skin: '#e9c2a0', hair: '#0f0a08', hairStyle: 'spiky', shirt: '#ff5f5f', top: 'hoodie', goggles: 'star', face: 'grin' }) },
      survival: { id: 'jupiter-survive', title: 'Storm Probes', intro: 'In 1995 the Galileo probe dove into Jupiter’s clouds. Help me catch our weather probes!', steps: [
        { k: 'collect', n: 3, thing: 'weather probe', emoji: '📡', say: 'Catch 3 weather probes before the wind takes them.' },
        quiz('Why can’t you stand on Jupiter?', ['It’s made of gas, with no solid ground', 'It’s too slippery', 'It’s full of water'], 0, 'Jupiter is mostly hydrogen and helium gas. There’s no ground to stand on, just thicker and thicker clouds.'),
      ], coins: 22, done: 'Great catch! Your Storm Jetpack will keep you safe.' },
      quests: [
        { id: 'jupiter-1', title: 'The Great Red Spot', intro: 'Jupiter has a storm bigger than our whole planet.', steps: [
          quiz('How big is the Great Red Spot?', ['Bigger than Earth', 'The size of a city', 'As big as the Sun'], 0, 'The Great Red Spot is a storm wider than Earth. People have watched it for more than 150 years!'),
          { k: 'ride', secs: 12, say: 'Fly the Storm Glider through the clouds.' },
        ], coins: 14, done: 'You flew past a storm bigger than Earth!' },
      ],
      vehicle: { id: 'storm-glider', name: 'Storm Glider', emoji: '🪂', model: 'glider', price: 55, speed: 2.3, what: 'Rides the strong winds between Jupiter’s cloud bands.' },
    },
  },
  {
    id: 'io', name: 'Io', kind: 'moon', parent: 'jupiter', emoji: '🌋', orbit: 15, angle: 20, size: 1.1, color: '#f2d64a', color2: '#d98a2a', look: 'rock',
    stats: { size: '3,640 km wide', year: 'Goes around Jupiter in 1.8 days' },
    facts: ['Io is the most volcanic place in the solar system, with hundreds of volcanoes!', 'Sulfur from the volcanoes paints Io yellow, orange and red.'],
    flyby: 'Io has hundreds of volcanoes, more than anywhere else in the solar system!',
    land: {
      surface: 'lava', weather: 'volcano', town: 'Sulfur Springs', outpost: true,
      palette: { ground: '#f2d64a', ground2: '#d98a2a', sky: '#1a0a0a', fog: '#5a2a1a', light: '#fff0c0', accent: '#ff5f1f' },
      gravity: 0.18, helmet: true,
      hazard: { name: 'Volcanoes everywhere', emoji: '🌋', what: 'Volcanoes shoot sulfur high into the sky, and lava flows across the ground.' },
      gear: { id: 'heat-boots', name: 'Lava-Proof Boots', emoji: '🥾', what: 'Super thick soles for walking near hot lava.' },
      npc: { name: 'Volcanologist Vik', title: 'Volcano Scientist', hi: 'Welcome to Io! Hundreds of volcanoes, and I want to study ALL of them.',
        look: L({ name: 'Volcanologist Vik', build: 'boy', skin: '#8d5532', hair: '#22130c', hairStyle: 'locs', shirt: '#ff7a3d', goggles: 'lab', face: 'grin' }) },
      survival: { id: 'io-survive', title: 'Hot Stuff', intro: 'Watch your step!', steps: [
        { k: 'collect', n: 3, thing: 'sulfur crystal', emoji: '💛', say: 'Grab 3 yellow sulfur crystals.' },
        quiz('What makes Io yellow and orange?', ['Sulfur from its volcanoes', 'Paint', 'Sunflowers'], 0, 'Io’s volcanoes spray sulfur, which colors the ground yellow, orange and red.'),
      ], coins: 15, done: 'You’re a real volcano scientist!' },
      quests: [],
      vehicle: { id: 'lava-hover', name: 'Lava Hover', emoji: '🛸', model: 'board', price: 40, speed: 2.2, what: 'Floats over hot lava on a cushion of air.' },
    },
  },
  {
    id: 'europa', name: 'Europa', kind: 'moon', parent: 'jupiter', emoji: '🧊', orbit: 19, angle: 140, size: 1.0, color: '#e8dcc8', color2: '#b08a6a', look: 'ice',
    stats: { size: '3,120 km wide', year: 'Goes around Jupiter in 3.5 days' },
    facts: ['Under Europa’s ice is a huge salty ocean, with more water than all of Earth’s oceans!', 'NASA’s Europa Clipper launched in 2024 and will arrive in 2030 to study it.', 'Scientists think Europa’s ocean is one of the best places to look for life.'],
    flyby: 'Europa hides a giant ocean under its ice!',
    land: {
      surface: 'ocean', weather: 'snow', town: 'Ice Dock',
      palette: { ground: '#f2ece0', ground2: '#c89a74', sky: '#0a0612', fog: '#2a3a5a', light: '#ffffff', accent: '#46c2ff' },
      gravity: 0.13, helmet: true,
      hazard: { name: 'Ice over a deep ocean', emoji: '🌊', what: 'The ice cracks, and freezing salty water is underneath.' },
      gear: { id: 'diver-suit', name: 'Deep Diver Suit', emoji: '🤿', what: 'Keeps you warm and dry when you swim under the ice.' },
      npc: { name: 'Dr. Marina Cole', title: 'Ocean Explorer', hi: 'Welcome to Ice Dock! There’s an ocean under our feet, bigger than all of Earth’s oceans.',
        look: L({ name: 'Dr. Marina Cole', build: 'girl', skin: '#5e3620', hair: '#3ee0b5', hairStyle: 'twists', shirt: '#46c2ff', face: 'smile' }) },
      survival: { id: 'europa-survive', title: 'Under the Ice', intro: 'Let’s suit up and take water samples from the cracks.', steps: [
        { k: 'collect', n: 3, thing: 'ocean water sample', emoji: '🧪', say: 'Collect 3 water samples from the cracks in the ice.' },
        quiz('What’s under Europa’s ice?', ['A giant salty ocean', 'Lava', 'Nothing'], 0, 'Europa has an ocean under its ice with more water than all of Earth’s oceans put together!'),
      ], coins: 20, done: 'Diver Suit ready. Happy swimming!' },
      quests: [
        { id: 'europa-1', title: 'Clipper Is Coming', intro: 'A real spacecraft is on its way here right now.', steps: [
          quiz('Which NASA spacecraft is flying to Europa?', ['Europa Clipper', 'Apollo 11', 'Hubble'], 0, 'Europa Clipper launched in 2024 and arrives in 2030 to study Europa’s ice and ocean.'),
          { k: 'ride', secs: 12, say: 'Take the Ice Submarine for a spin.' },
        ], coins: 12, done: 'Clipper will be so proud!' },
      ],
      vehicle: { id: 'ice-sub', name: 'Ice Submarine', emoji: '🐳', model: 'sub', price: 50, speed: 2.0, what: 'Melts through the ice and cruises the ocean below.' },
    },
  },
  {
    id: 'ganymede', name: 'Ganymede', kind: 'moon', parent: 'jupiter', emoji: '🪐', orbit: 23, angle: 250, size: 1.3, color: '#a89a8a', color2: '#6a5e54', look: 'rock',
    stats: { size: '5,260 km wide, bigger than Mercury!', year: 'Goes around Jupiter in 7 days' },
    facts: ['Ganymede is the biggest moon in the solar system, even bigger than Mercury!', 'It’s the only moon with its own magnetic field.', 'The European spacecraft JUICE is on its way to study it.'],
    flyby: 'Ganymede is the biggest moon in the solar system, bigger than Mercury!',
    land: {
      surface: 'ice', weather: 'sparkle', town: 'Magnet Town', outpost: true,
      palette: { ground: '#b0a292', ground2: '#6a5e54', sky: '#05030f', fog: '#2a2440', light: '#ffffff', accent: '#3ee0b5' },
      gravity: 0.15, helmet: true,
      hazard: { name: 'Cold and no air', emoji: '❄️', what: 'Ganymede is icy and has almost no air. Its magnetic field makes glowing auroras!' },
      gear: { id: 'aurora-goggles', name: 'Aurora Goggles', emoji: '🥽', what: 'See the auroras without getting dazzled.' },
      npc: { name: 'Professor Max', title: 'Magnet Scientist', hi: 'Welcome to Magnet Town! Ganymede is the only moon with its own magnetic field.',
        look: L({ name: 'Professor Max', build: 'boy', skin: '#f0c9a0', hair: '#c7742e', hairStyle: 'swoop', shirt: '#3ee0b5', glasses: 'square' }) },
      survival: { id: 'ganymede-survive', title: 'Magnet Hunt', intro: 'Help me find my magnet sensors.', steps: [
        { k: 'collect', n: 3, thing: 'magnet sensor', emoji: '🧲', say: 'Find 3 magnet sensors.' },
        quiz('What’s special about Ganymede?', ['It’s the biggest moon and has its own magnetic field', 'It’s made of cheese', 'It’s the hottest moon'], 0, 'Ganymede is the largest moon in the solar system, and the only moon that makes its own magnetic field.'),
      ], coins: 15, done: 'Magnetic!' },
      quests: [],
      vehicle: { id: 'mag-board', name: 'Mag-Lev Board', emoji: '🛹', model: 'board', price: 40, speed: 2.2, what: 'A hoverboard that rides on magnets.' },
    },
  },
  {
    id: 'callisto', name: 'Callisto', kind: 'moon', parent: 'jupiter', emoji: '🌑', orbit: 28, angle: 320, size: 1.2, color: '#6a6058', color2: '#3a332e', look: 'rock',
    stats: { size: '4,820 km wide' },
    facts: ['Callisto is covered in craters. It’s one of the most cratered places in the solar system.'],
    flyby: 'Callisto is covered in craters from top to bottom!',
  },
  // ------------------------------------------------------------------ Saturn + moons
  {
    id: 'saturn', name: 'Saturn', kind: 'planet', emoji: '🪐', orbit: 355, angle: 260, size: 9.5, color: '#ecd39a', color2: '#c9a45e', look: 'gas', rings: '#e8d8b0', spin: 0.55, tilt: 0.45,
    stats: { fromSun: '1.4 billion km', day: '10.7 hours', year: '29 Earth years', gravity: '0.92 × Earth', temp: '−140 °C', moons: '274 known moons, the most of any planet!' },
    facts: [
      'Saturn’s rings are made of chunks of ice and rock, from tiny grains to pieces as big as a house.',
      'Saturn is so light for its size that it would float in a giant bathtub!',
      'Saturn has 274 known moons, more than any other planet.',
      'The Cassini spacecraft studied Saturn for 13 years.',
    ],
    flyby: 'Saturn’s rings are made of ice chunks, some as big as a house!',
    land: {
      surface: 'cloud', weather: 'sparkle', town: 'Ring View Station',
      palette: { ground: '#f2e2b8', ground2: '#c9a45e', sky: '#2a2140', fog: '#7a6a5a', light: '#fff6e0', accent: '#ffd23f' },
      gravity: 0.92, helmet: true,
      hazard: { name: 'No ground, super cold', emoji: '🥶', what: 'Like Jupiter, Saturn is a giant ball of gas. This station floats in the clouds with the rings overhead.' },
      gear: { id: 'ring-jetpack', name: 'Ring Jetpack', emoji: '🚀', what: 'A warm jetpack to hop between floating platforms.' },
      npc: { name: 'Dr. Cassie Ring', title: 'Ring Scientist', hi: 'Welcome to Ring View Station! Look up: those rings are made of billions of ice chunks.',
        look: L({ name: 'Dr. Cassie Ring', build: 'girl', skin: '#f6d3b3', hair: '#b07cff', hairStyle: 'long', shirt: '#ffd23f', face: 'smile', earrings: true }) },
      survival: { id: 'saturn-survive', title: 'Ring Collector', intro: 'Bits of ring ice drift down sometimes. Let’s collect a few to study!', steps: [
        { k: 'collect', n: 3, thing: 'ring ice chunk', emoji: '🧊', say: 'Catch 3 chunks of ring ice.' },
        quiz('What are Saturn’s rings made of?', ['Chunks of ice and rock', 'Gold', 'Rainbows'], 0, 'Saturn’s rings are mostly ice, with some rock. The pieces go from dust size up to house size!'),
      ], coins: 22, done: 'Here’s your Ring Jetpack. Enjoy the view!' },
      quests: [
        { id: 'saturn-1', title: 'Floating Planet', intro: 'Here’s a weird fact about Saturn.', steps: [
          quiz('What would happen if you put Saturn in a giant bathtub?', ['It would float', 'It would sink', 'It would explode'], 0, 'Saturn is less dense than water, so it would float! (You’d need a REALLY big tub.)'),
          { k: 'ride', secs: 12, say: 'Ride the Ring Skimmer.' },
        ], coins: 14, done: 'Splish splash, Saturn floats!' },
      ],
      vehicle: { id: 'ring-skimmer', name: 'Ring Skimmer', emoji: '🛸', model: 'glider', price: 60, speed: 2.4, what: 'A zippy hover-craft for skimming along the ring edges.' },
    },
  },
  {
    id: 'titan', name: 'Titan', kind: 'moon', parent: 'saturn', emoji: '🟠', orbit: 22, angle: 60, size: 1.4, color: '#d9a441', color2: '#a8743a', look: 'cloud',
    stats: { size: '5,150 km wide', year: 'Goes around Saturn in 16 days', temp: '−179 °C' },
    facts: ['Titan is the only moon with thick air. It’s even thicker than Earth’s!', 'It has lakes and rain, but they’re made of methane, not water.', 'In 2005 the Huygens probe landed on Titan.', 'NASA’s Dragonfly drone will fly to Titan (it launches in 2028).'],
    flyby: 'Titan has lakes and rain made of methane, and thick orange air!',
    land: {
      surface: 'ocean', weather: 'methane', town: 'Kraken Harbor',
      palette: { ground: '#c9944a', ground2: '#7a5a2a', sky: '#c98a3a', fog: '#b07a3a', light: '#ffe0a0', accent: '#3ee0b5' },
      gravity: 0.14, helmet: true,
      hazard: { name: 'Methane rain + freezing cold', emoji: '🌧️', what: 'It rains methane here, and it’s −179 °C. The air is thick, but there’s no oxygen to breathe.' },
      gear: { id: 'warm-suit', name: 'Super-Warm Suit', emoji: '🧤', what: 'A puffy heated suit with an oxygen mask.' },
      npc: { name: 'Pilot Dee Fly', title: 'Drone Pilot', hi: 'Welcome to Kraken Harbor, next to Titan’s biggest methane sea!',
        look: L({ name: 'Pilot Dee Fly', build: 'girl', skin: '#a86c48', hair: '#0f0a08', hairStyle: 'afro', shirt: '#3ee0b5', goggles: 'star', face: 'grin' }) },
      survival: { id: 'titan-survive', title: 'Methane Rain', intro: 'Let’s collect some methane raindrops to study!', steps: [
        { k: 'collect', n: 3, thing: 'methane raindrop', emoji: '💧', say: 'Catch 3 methane raindrops.' },
        quiz('What are Titan’s lakes made of?', ['Methane', 'Water', 'Lemonade'], 0, 'It’s so cold on Titan that methane, a gas on Earth, is a liquid. It fills lakes and falls as rain!'),
      ], coins: 20, done: 'Bundle up! Your Super-Warm Suit is ready.' },
      quests: [
        { id: 'titan-1', title: 'Dragonfly', intro: 'Thick air and low gravity make Titan perfect for flying.', steps: [
          { k: 'ride', secs: 12, say: 'Fly the Dragonfly Drone over the methane sea.' },
          quiz('Why is flying easy on Titan?', ['Thick air and low gravity', 'It has no air', 'Big winds'], 0, 'Titan’s air is thicker than Earth’s and its gravity is weak. That’s why NASA is sending a flying drone!'),
        ], coins: 14, done: 'Smooth flying, drone pilot!' },
      ],
      vehicle: { id: 'dragonfly', name: 'Dragonfly Drone', emoji: '🚁', model: 'drone', price: 60, speed: 2.3, what: 'Like NASA’s real Dragonfly, a flying robot for Titan.' },
    },
  },
  {
    id: 'enceladus', name: 'Enceladus', kind: 'moon', parent: 'saturn', emoji: '❄️', orbit: 15, angle: 200, size: 0.8, color: '#ffffff', color2: '#cfe9ff', look: 'ice',
    stats: { size: '500 km wide' },
    facts: ['Enceladus sprays giant geysers of water ice into space from an ocean under its surface.', 'It’s one of the whitest, shiniest things in the solar system.'],
    flyby: 'Enceladus shoots geysers of water ice into space!',
    land: {
      surface: 'ice', weather: 'geysers', town: 'Geyser Gardens', outpost: true,
      palette: { ground: '#ffffff', ground2: '#bfe0ff', sky: '#03030f', fog: '#2a3a6a', light: '#ffffff', accent: '#46c2ff' },
      gravity: 0.01, helmet: true,
      hazard: { name: 'Ice geysers', emoji: '⛲', what: 'Geysers shoot icy water into space, and gravity is super weak.' },
      gear: { id: 'geyser-goggles', name: 'Geyser Goggles', emoji: '🥽', what: 'Protect your eyes from the icy spray.' },
      npc: { name: 'Dr. Frost', title: 'Geyser Scientist', hi: 'Welcome to Geyser Gardens! These geysers come from a hidden ocean.',
        look: L({ name: 'Dr. Frost', build: 'boy', skin: '#f6d3b3', hair: '#ffffff', hairStyle: 'curlytop', shirt: '#46c2ff', glasses: 'round', face: 'grin' }) },
      survival: { id: 'enceladus-survive', title: 'Geyser Samples', intro: 'Catch the ice crystals from the geysers.', steps: [
        { k: 'collect', n: 3, thing: 'geyser crystal', emoji: '❄️', say: 'Grab 3 icy geyser crystals.' },
        quiz('Where do Enceladus’s geysers come from?', ['An ocean under the ice', 'Volcanoes of lava', 'A swimming pool'], 0, 'Enceladus has a salty ocean under its icy shell. Water sprays out through cracks near its south pole.'),
      ], coins: 15, done: 'Splashy science!' },
      quests: [],
      vehicle: { id: 'geyser-hopper', name: 'Geyser Hopper', emoji: '🦘', model: 'hopper', price: 35, speed: 2.2, what: 'Bounces from geyser to geyser.' },
    },
  },
  // ------------------------------------------------------------------ Uranus
  {
    id: 'uranus', name: 'Uranus', kind: 'planet', emoji: '🔵', orbit: 420, angle: 215, size: 6.4, color: '#9fe3e8', color2: '#6ac0cc', look: 'ice', rings: '#bfe8ff', spin: 0.4, tilt: 1.7,
    stats: { fromSun: '2.9 billion km', day: '17 hours', year: '84 Earth years', gravity: '0.89 × Earth', temp: '−195 °C', moons: '28' },
    facts: [
      'Uranus is tipped over on its side, so it rolls around the Sun like a ball!',
      'It has the coldest air of any planet.',
      'Methane gas makes Uranus blue-green.',
      'Each pole gets about 42 years of sunlight, then 42 years of darkness!',
      'Only one spacecraft has ever visited: Voyager 2, in 1986.',
    ],
    flyby: 'Uranus is tipped on its side and rolls around the Sun!',
    land: {
      surface: 'cloud', weather: 'snow', town: 'Tilt Town',
      palette: { ground: '#c8f2f4', ground2: '#7ac8d4', sky: '#1a3a4a', fog: '#5aa8b4', light: '#e8ffff', accent: '#7c4dff' },
      gravity: 0.89, helmet: true,
      hazard: { name: 'The coldest air', emoji: '🥶', what: 'Uranus has the coldest air of any planet, down to about −224 °C. There’s no solid ground either.' },
      gear: { id: 'polar-suit', name: 'Polar Puffer Suit', emoji: '🧥', what: 'The warmest suit in the galaxy.' },
      npc: { name: 'Explorer Willa', title: 'Ice Giant Expert', hi: 'Welcome to Tilt Town! Uranus spins on its side, so our seasons last 21 years each.',
        look: L({ name: 'Explorer Willa', build: 'girl', skin: '#e9b98f', hair: '#2b1a12', hairStyle: 'braids', shirt: '#7c4dff', hat: 'beanie', hatColor: '#3ee0b5' }) },
      survival: { id: 'uranus-survive', title: 'Warm Up', intro: 'Brrr! Help me gather heaters for the town.', steps: [
        { k: 'collect', n: 3, thing: 'heater battery', emoji: '🔋', say: 'Find 3 heater batteries.' },
        quiz('What’s weird about how Uranus spins?', ['It’s tipped on its side', 'It doesn’t spin', 'It spins upside down and backwards'], 0, 'Uranus is tilted about 98 degrees, so it rolls around the Sun on its side.'),
      ], coins: 22, done: 'Toasty! Your Polar Puffer Suit is ready.' },
      quests: [
        { id: 'uranus-1', title: 'Blue Planet Mystery', intro: 'Why is Uranus that pretty blue-green color?', steps: [
          quiz('What makes Uranus blue-green?', ['Methane gas in its air', 'Blue paint', 'Oceans'], 0, 'Methane in Uranus’s air soaks up red light, so the planet looks blue-green.'),
          { k: 'ride', secs: 12, say: 'Ride the Roll Pod around Tilt Town.' },
        ], coins: 14, done: 'Mystery solved!' },
      ],
      vehicle: { id: 'roll-pod', name: 'Roll Pod', emoji: '🔵', model: 'sled', price: 55, speed: 2.2, what: 'A round heated pod that rolls, just like Uranus!' },
    },
  },
  // ------------------------------------------------------------------ Neptune
  {
    id: 'neptune', name: 'Neptune', kind: 'planet', emoji: '🔵', orbit: 480, angle: 165, size: 6.2, color: '#4a6ef0', color2: '#2a3ab0', look: 'ice', spin: 0.45,
    stats: { fromSun: '4.5 billion km', day: '16 hours', year: '165 Earth years', gravity: '1.1 × Earth', temp: '−200 °C', moons: '16' },
    facts: [
      'Neptune has the fastest winds in the solar system, about 2,000 km/h. Faster than a jet plane!',
      'Neptune was found by doing math before anyone saw it in a telescope (1846).',
      'A year on Neptune lasts 165 Earth years.',
      'Voyager 2 is the only spacecraft that has visited Neptune (1989).',
    ],
    flyby: 'Neptune has the fastest winds in the solar system: about 2,000 km/h!',
    land: {
      surface: 'cloud', weather: 'wind', town: 'Gale Station',
      palette: { ground: '#8aa6ff', ground2: '#3a4ac0', sky: '#0a1440', fog: '#2a3a9a', light: '#dfe8ff', accent: '#ffd23f' },
      gravity: 1.1, helmet: true,
      hazard: { name: 'Super-fast winds', emoji: '💨', what: 'Winds here blow about 2,000 km/h. That would blow you right off the station!' },
      gear: { id: 'anchor-boots', name: 'Anchor Boots', emoji: '⚓', what: 'Heavy boots that lock to the floor so the wind can’t blow you away.' },
      npc: { name: 'Captain Gale', title: 'Wind Scientist', hi: 'Hold on to something! Welcome to Gale Station, the windiest place in the solar system!',
        look: L({ name: 'Captain Gale', build: 'boy', skin: '#c68a5a', hair: '#22130c', hairStyle: 'frohawk', shirt: '#1f5fd6', top: 'hoodie', goggles: 'round', face: 'grin' }) },
      survival: { id: 'neptune-survive', title: 'Don’t Blow Away', intro: 'The wind blew my anchor weights all over the station. Grab them before you blow away too!', steps: [
        { k: 'collect', n: 3, thing: 'anchor weight', emoji: '⚓', say: 'Collect 3 anchor weights.' },
        quiz('How fast can Neptune’s winds blow?', ['About 2,000 km/h', 'About 20 km/h', 'They don’t move'], 0, 'Neptune’s winds can reach about 2,000 km/h, faster than the speed of sound on Earth!'),
      ], coins: 22, done: 'Anchor Boots on! Now the wind can’t move you.' },
      quests: [
        { id: 'neptune-1', title: 'Math Planet', intro: 'Neptune was discovered in a surprising way.', steps: [
          quiz('How was Neptune discovered?', ['By math, before anyone saw it', 'By a dog', 'By landing on it'], 0, 'Astronomers saw Uranus wobbling and used math to predict another planet. They found Neptune in 1846 right where the math said!'),
          { k: 'ride', secs: 12, say: 'Ride the Wind Surfer. The wind does all the work!' },
        ], coins: 14, done: 'Math is a superpower!' },
      ],
      vehicle: { id: 'wind-surfer', name: 'Wind Surfer', emoji: '⛵', model: 'sail', price: 60, speed: 2.5, what: 'A sail board that uses Neptune’s crazy winds to zoom.' },
    },
  },
  {
    id: 'triton', name: 'Triton', kind: 'moon', parent: 'neptune', emoji: '🌐', orbit: 12, angle: 100, size: 1.0, color: '#f2d8d8', color2: '#c8a0a8', look: 'ice',
    stats: { size: '2,700 km wide', temp: 'About −235 °C' },
    facts: ['Triton goes around Neptune backwards, the only big moon that does!', 'Geysers on Triton shoot nitrogen gas and dust high into the sky.', 'Triton is one of the coldest places in the solar system.'],
    flyby: 'Triton orbits Neptune backwards, and it has nitrogen geysers!',
    land: {
      surface: 'ice', weather: 'geysers', town: 'Backwards Base', outpost: true,
      palette: { ground: '#f2d8d8', ground2: '#b09098', sky: '#04040f', fog: '#2a2a5a', light: '#ffffff', accent: '#ff9ad0' },
      gravity: 0.08, helmet: true,
      hazard: { name: 'Super cold', emoji: '🥶', what: 'Triton is about −235 °C, one of the coldest places we know.' },
      gear: { id: 'ice-cleats', name: 'Ice Cleats', emoji: '⛸️', what: 'Sharp spikes for frozen nitrogen.' },
      npc: { name: 'Skater Tia', title: 'Ice Explorer', hi: 'Welcome to Backwards Base! Triton goes around Neptune the wrong way.',
        look: L({ name: 'Skater Tia', build: 'girl', skin: '#f0c9a0', hair: '#ff9ad0', hairStyle: 'ponytail', shirt: '#ff5fa2', hat: 'beanie' }) },
      survival: { id: 'triton-survive', title: 'Frosty Samples', intro: 'Scoop some frost for my lab!', steps: [
        { k: 'collect', n: 3, thing: 'nitrogen frost', emoji: '❄️', say: 'Scoop 3 bits of pink nitrogen frost.' },
        quiz('What’s strange about Triton’s orbit?', ['It goes around Neptune backwards', 'It goes around the Sun', 'It stands still'], 0, 'Triton orbits opposite to the way Neptune spins. Scientists think Neptune captured it long ago!'),
      ], coins: 15, done: 'Frosty fantastic!' },
      quests: [],
      vehicle: { id: 'nitro-skates', name: 'Nitro Skates', emoji: '⛸️', model: 'board', price: 35, speed: 2.3, what: 'Skates for gliding on frozen nitrogen.' },
    },
  },
  // ------------------------------------------------------------------ Pluto
  {
    id: 'pluto', name: 'Pluto', kind: 'dwarf', emoji: '🤍', orbit: 540, angle: 115, size: 1.3, color: '#e8d6c0', color2: '#b08a6a', look: 'ice',
    stats: { fromSun: '5.9 billion km', day: '6.4 Earth days', year: '248 Earth years', gravity: '0.06 × Earth', temp: '−225 °C', moons: '5' },
    facts: [
      'Pluto is a dwarf planet with a giant heart-shaped glacier made of nitrogen ice!',
      'NASA’s New Horizons flew past Pluto in 2015 and sent back the first close-up pictures.',
      'A year on Pluto lasts 248 Earth years.',
      'Its biggest moon, Charon, is about half as wide as Pluto.',
    ],
    flyby: 'Pluto has a giant heart made of nitrogen ice!',
    land: {
      surface: 'ice', weather: 'snow', town: 'Heart Valley',
      palette: { ground: '#f4e6d4', ground2: '#b07a5a', sky: '#05040f', fog: '#2a2240', light: '#fff4e8', accent: '#ff9ad0' },
      gravity: 0.06, helmet: true,
      hazard: { name: 'Far, dark and freezing', emoji: '🌑', what: 'Pluto is so far away that the Sun looks like a bright star. It’s about −225 °C.' },
      gear: { id: 'heart-cleats', name: 'Glacier Cleats', emoji: '🥾', what: 'Grippy boots for the heart-shaped glacier.' },
      npc: { name: 'Clyde Tom', title: 'Dwarf Planet Expert', hi: 'Welcome to Heart Valley! You’re standing on Pluto’s giant heart-shaped glacier.',
        look: L({ name: 'Clyde Tom', build: 'boy', skin: '#e9c2a0', hair: '#5a2a12', hairStyle: 'fringe', shirt: '#ff9ad0', top: 'hoodie', glasses: 'round', face: 'smile' }) },
      survival: { id: 'pluto-survive', title: 'Heart of Ice', intro: 'Help me take samples from the heart!', steps: [
        { k: 'collect', n: 3, thing: 'heart ice sample', emoji: '🤍', say: 'Collect 3 samples of nitrogen ice from the heart.' },
        quiz('Which spacecraft flew past Pluto in 2015?', ['New Horizons', 'Apollo 11', 'The ISS'], 0, 'New Horizons zoomed past Pluto in 2015 and discovered its giant heart-shaped glacier.'),
      ], coins: 22, done: 'You love Pluto, and Pluto loves you back!' },
      quests: [
        { id: 'pluto-1', title: 'Dwarf Planet', intro: 'Is Pluto a planet?', steps: [
          quiz('What kind of world is Pluto?', ['A dwarf planet', 'A star', 'A comet'], 0, 'In 2006 scientists named Pluto a dwarf planet. It’s round, but it shares its path with lots of other icy worlds.'),
          { k: 'ride', secs: 12, say: 'Ride the Snowmobile across the heart.' },
        ], coins: 14, done: 'Pluto is still awesome!' },
      ],
      vehicle: { id: 'snowmobile', name: 'Glacier Snowmobile', emoji: '🛷', model: 'sled', price: 50, speed: 2.3, what: 'Zooms over nitrogen ice glaciers.' },
    },
  },
  {
    id: 'charon', name: 'Charon', kind: 'moon', parent: 'pluto', emoji: '⚪', orbit: 4.5, angle: 300, size: 0.7, color: '#b8b0a8', color2: '#7a6a60', look: 'rock',
    stats: { size: 'About 1,200 km wide' },
    facts: ['Charon is Pluto’s biggest moon, about half as wide as Pluto.'],
    flyby: 'Charon is so big compared to Pluto that they swing around each other!',
  },
];

// ------------------------------------------------------------------ satellites + far away things (fly past, can’t land)
export type Sat = { id: string; name: string; emoji: string; parent: string; orbit: number; angle: number; fact: string; model: 'hubble' | 'gps' | 'weather' | 'jwst' | 'voyager' };
export const SATS: Sat[] = [
  { id: 'hubble', name: 'Hubble Space Telescope', emoji: '🔭', parent: 'earth', orbit: 6, angle: 90, model: 'hubble', fact: 'Hubble has been taking pictures of space from above Earth’s air since 1990.' },
  { id: 'gps', name: 'GPS Satellite', emoji: '📍', parent: 'earth', orbit: 9, angle: 320, model: 'gps', fact: 'About 30 GPS satellites tell phones and cars exactly where they are.' },
  { id: 'weather', name: 'Weather Satellite', emoji: '🌦️', parent: 'earth', orbit: 10, angle: 140, model: 'weather', fact: 'Weather satellites watch clouds and storms from 36,000 km up, staying over the same spot on Earth.' },
  { id: 'jwst', name: 'James Webb Space Telescope', emoji: '✨', parent: 'earth', orbit: 22, angle: 270, model: 'jwst', fact: 'The James Webb Space Telescope floats 1.5 million km from Earth and sees the oldest galaxies with infrared light.' },
  { id: 'voyager', name: 'Voyager 1', emoji: '📀', parent: 'sun', orbit: 600, angle: 60, model: 'voyager', fact: 'Voyager 1 launched in 1977 and is now the farthest human-made object, out in interstellar space. It carries a Golden Record with sounds of Earth!' },
];

// ------------------------------------------------------------------ zones you fly through
export const ZONES = [
  { id: 'junk', name: 'Space junk around Earth', parent: 'earth', inner: 5, outer: 14, fact: 'More than 40,000 pieces of space junk are tracked around Earth. Collect some and recycle it!' },
  { id: 'belt', name: 'The asteroid belt', parent: 'sun', inner: 195, outer: 228, fact: 'The asteroid belt is between Mars and Jupiter. The real asteroids are very far apart, so we packed them closer for the game!' },
  { id: 'kuiper', name: 'The Kuiper Belt', parent: 'sun', inner: 505, outer: 580, fact: 'Past Neptune is the Kuiper Belt, a ring of icy worlds. Pluto lives here!' },
] as const;

export const bodyById = (id: string) => BODIES.find((b) => b.id === id);
export const LANDABLE = BODIES.filter((b) => b.land);
export const HOME = 'earth';

/** where a body sits on the map (flat: x, z). Moons circle their planet. */
export function mapPos(b: Pick<Body, 'orbit' | 'angle' | 'parent'>): [number, number] {
  const a = (b.angle * Math.PI) / 180;
  const here: [number, number] = [Math.cos(a) * b.orbit, -Math.sin(a) * b.orbit];
  if (!b.parent || b.parent === 'sun') return here;
  const p = bodyById(b.parent)!; const [px, pz] = mapPos(p);
  return [px + here[0], pz + here[1]];
}
/** how far to stop from a body when you land or arrive */
export const arriveDist = (b: Body) => b.size + (b.kind === 'station' ? 2.5 : 3.5);

/** how many bits of space junk and asteroids the flight has (shared with the minimap) */
export const N_JUNK = 120, N_ROCKS = 260;
