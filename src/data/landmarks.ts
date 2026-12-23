// Earth's famous landmarks you can walk into: each has three things to look at, a guide, and a question.
// Look at all three, answer the guide's question, and you get a stamp in your Landmark Passport.
import type { Look } from '../store/progress';

/** what each exhibit looks like (drawn in three/LandmarkRooms.tsx) */
export type ExhibitLook = 'telescope' | 'tesla' | 'pendulum' | 'rover' | 'voyager' | 'dish' | 'mammoth' | 'sabertooth' | 'microscope' | 'skyline' | 'skyscraper' | 'lightning' | 'trex' | 'whale' | 'meteorite'
  | 'bell' | 'clockface' | 'pennies' | 'meridian' | 'timeball' | 'seaclock' | 'lookdown' | 'triangles' | 'shaketable' | 'geoglobe' | 'robot' | 'sub' | 'solar' | 'baywater' | 'forest' | 'pyramid' | 'sunboat' | 'sphinx'
  | 'shells' | 'organ' | 'tiles' | 'coral' | 'clownfish' | 'turtle' | 'icecore' | 'penguin' | 'icecube' | 'torch' | 'skin' | 'crown' | 'suitcases' | 'ship' | 'registry' | 'archmodel' | 'capsule' | 'steel';
export type Exhibit = { look: ExhibitLook; name: string; emoji: string; fact: string };
export type LandmarkId = 'griffith' | 'jpl' | 'labrea' | 'empire' | 'amnh' | 'bigben' | 'greenwich' | 'tokyotower' | 'miraikan' | 'tomorrow' | 'giza' | 'opera' | 'reef' | 'station' | 'liberty' | 'ellis' | 'arch';
export type Landmark = {
  id: LandmarkId; name: string; emoji: string; where: string; at: string /* the city (or place) it's in */; wall: string; trim: string; floor: string; floorKind: 'tiles' | 'planks' | 'checker';
  guide: { name: string; look: Partial<Look>; hi: string }; exhibits: [Exhibit, Exhibit, Exhibit]; quiz: { q: string; a: string[]; right: number; fact: string };
};
export const STAMP_COINS = 10, ALL_STAMPS_COINS = 100;

const g = (name: string, skin: string, hair: string, hairStyle: Look['hairStyle'], shirt: string, build: 'girl' | 'boy', hi: string): Landmark['guide'] => ({ name, look: { name, skin, hair, hairStyle, shirt, build, top: 'tee' } as Partial<Look>, hi });

export const LANDMARKS: Landmark[] = [
  { id: 'griffith', name: 'Griffith Observatory', emoji: '🔭', where: 'Los Angeles, USA', at: 'la', wall: '#1c2450', trim: '#ffd23f', floor: '#d9d4e8', floorKind: 'tiles',
    guide: g('Stella', '#c68642', '#2b1a12', 'curls', '#1f5fd6', 'girl', 'Welcome to the stars! Anyone can look through our telescope for free on clear nights.'),
    exhibits: [
      { look: 'telescope', name: 'The Zeiss Telescope', emoji: '🔭', fact: 'Millions of people have looked through this one telescope since 1935. On a clear night you can see the rings of Saturn!' },
      { look: 'pendulum', name: 'The Foucault Pendulum', emoji: '⏲️', fact: 'This heavy brass ball keeps swinging the same way while the Earth turns underneath it. As the hours go by, it knocks over pegs in a circle.' },
      { look: 'tesla', name: 'The Tesla Coil', emoji: '⚡', fact: 'A Tesla coil makes sparks like tiny lightning bolts. Nikola Tesla invented it in 1891, and early radios used the same idea.' },
    ], quiz: { q: 'What does the swinging pendulum show?', a: ['The Earth is spinning', 'The wind is blowing', 'It’s time for lunch'], right: 0, fact: 'The pendulum keeps swinging the same way. It’s the floor, and the whole Earth, that turns!' } },
  { id: 'jpl', name: 'Jet Propulsion Lab', emoji: '🛰️', where: 'near Los Angeles, USA', at: 'la', wall: '#e8edf6', trim: '#1f5fd6', floor: '#ffffff', floorKind: 'tiles',
    guide: g('Amir', '#a86b3c', '#111111', 'fade', '#ffffff', 'boy', 'This is where robots for exploring space get built. We’re talking to one on Mars right now!'),
    exhibits: [
      { look: 'rover', name: 'A Mars rover', emoji: '🤖', fact: 'The Mars rovers Curiosity and Perseverance were built here. Each one is about as big as a car, but drives slower than you walk.' },
      { look: 'voyager', name: 'Voyager', emoji: '🛰️', fact: 'The two Voyager spacecraft left Earth in 1977 and are still flying. Voyager 1 is the farthest thing people have ever made!' },
      { look: 'dish', name: 'The Deep Space Network', emoji: '📡', fact: 'Giant dish antennas in California, Spain and Australia listen for faint radio messages from spacecraft all over the solar system.' },
    ], quiz: { q: 'Why are the big dishes in three far-apart countries?', a: ['So one always faces the spacecraft as Earth turns', 'So they don’t get lonely', 'Because one country ran out of dishes'], right: 0, fact: 'As Earth spins, one dish turns away and another turns into view, so we can listen all day and all night.' } },
  { id: 'labrea', name: 'La Brea Tar Pits', emoji: '🦣', where: 'Los Angeles, USA', at: 'la', wall: '#e8dcc0', trim: '#7a4a1a', floor: '#c9a878', floorKind: 'planks',
    guide: g('Tess', '#ffdbac', '#b5532a', 'braids', '#7bdc5a', 'girl', 'Watch your step! Sticky asphalt has been bubbling up here for tens of thousands of years.'),
    exhibits: [
      { look: 'mammoth', name: 'Columbian mammoth', emoji: '🦣', fact: 'Columbian mammoths stood about 4 meters tall at the shoulder, bigger than elephants today. They got stuck in the sticky asphalt right here.' },
      { look: 'sabertooth', name: 'Saber-toothed cat', emoji: '🐯', fact: 'This cat’s top teeth were about 18 cm long! More than 2,000 of them have been found here. They came to eat trapped animals and got stuck too.' },
      { look: 'microscope', name: 'Tiny fossils', emoji: '🔬', fact: 'Seeds, beetles and bits of plants got stuck as well. Under a microscope, they tell scientists what the weather was like in the Ice Age.' },
    ], quiz: { q: 'How did so many animals end up in the tar pits?', a: ['They got stuck in sticky asphalt', 'They fell from the sky', 'They were buried in snow'], right: 0, fact: 'Asphalt is so sticky that just a few centimeters of it could trap a big animal by its feet.' } },
  { id: 'empire', name: 'Empire State Building', emoji: '🏙️', where: 'New York City, USA', at: 'nyc', wall: '#d8d2c4', trim: '#7c8aa6', floor: '#b8a888', floorKind: 'checker',
    guide: g('Frankie', '#8d5524', '#111111', 'afro', '#c8102e', 'boy', 'Going up! We have 102 floors, and it’s windy at the top.'),
    exhibits: [
      { look: 'skyline', name: 'The view from the top', emoji: '🌆', fact: 'On a clear day you can see about 130 km from the top, all the way into other states!' },
      { look: 'skyscraper', name: 'Built super fast', emoji: '🏗️', fact: 'It took only 410 days to build, finishing in 1931. It was the tallest building in the world for about 40 years.' },
      { look: 'lightning', name: 'The lightning catcher', emoji: '⚡', fact: 'Lightning hits this building about 20 times every year! A metal rod on top carries the electricity safely down to the ground.' },
    ], quiz: { q: 'What does a lightning rod do?', a: ['Carries the electricity safely into the ground', 'Makes the lights brighter', 'Scares the clouds away'], right: 0, fact: 'Electricity takes the easy path, so a metal rod keeps it away from the people inside.' } },
  { id: 'amnh', name: 'Museum of Natural History', emoji: '🦕', where: 'New York City, USA', at: 'nyc', wall: '#f0e6d2', trim: '#7a4a3a', floor: '#d8c4a0', floorKind: 'planks',
    guide: g('Rex', '#f1c27d', '#6b3e1f', 'spiky', '#2f9e57', 'boy', 'Yes, that’s really my name! Come and meet some very old bones.'),
    exhibits: [
      { look: 'trex', name: 'Tyrannosaurus rex', emoji: '🦖', fact: 'T. rex was about 12 meters long, with teeth as long as bananas. It lived until 66 million years ago.' },
      { look: 'whale', name: 'The blue whale', emoji: '🐋', fact: 'The museum’s whale model is about 29 meters long and hangs from the ceiling. A real blue whale’s heart weighs as much as a small motorcycle!' },
      { look: 'meteorite', name: 'The Willamette Meteorite', emoji: '☄️', fact: 'This giant space rock is made mostly of iron and weighs about 14 tonnes. It’s the biggest meteorite ever found in the United States.' },
    ], quiz: { q: 'What are most dinosaur fossils?', a: ['Bones that slowly turned to rock', 'Plastic toys', 'Frozen dinosaurs'], right: 0, fact: 'Minerals in the ground slowly fill in and replace the bone over a very, very long time.' } },
  { id: 'bigben', name: 'Big Ben', emoji: '🕰️', where: 'London, UK', at: 'london', wall: '#e8d6a8', trim: '#2f5a3a', floor: '#c8b890', floorKind: 'tiles',
    guide: g('Alfie', '#ffdbac', '#e8c35a', 'swoop', '#2f5a3a', 'boy', 'Mind your ears! The bell rings every single hour.'),
    exhibits: [
      { look: 'bell', name: 'The Great Bell', emoji: '🔔', fact: 'Big Ben is really the name of the bell, not the tower! It weighs almost 14 tonnes, more than two big elephants. The tower is called the Elizabeth Tower.' },
      { look: 'clockface', name: 'The clock face', emoji: '🕰️', fact: 'Each of the four clock faces is 7 meters wide. The minute hands are over 4 meters long, almost as long as a giraffe is tall!' },
      { look: 'pennies', name: 'The penny trick', emoji: '🪙', fact: 'Old pennies sit on top of the pendulum to keep the clock on time. Adding just one penny makes it gain 0.4 seconds a day.' },
    ], quiz: { q: 'What is Big Ben, really?', a: ['The giant bell inside the tower', 'A very tall man', 'A river boat'], right: 0, fact: 'The bell first rang in 1859. People love the name so much that they use it for the whole tower.' } },
  { id: 'greenwich', name: 'Royal Observatory Greenwich', emoji: '🧭', where: 'London, UK', at: 'london', wall: '#f4ece0', trim: '#a8452a', floor: '#e0d0b8', floorKind: 'planks',
    guide: g('Imani', '#5c3a21', '#111111', 'bun', '#46c2ff', 'girl', 'Put one foot on each side of the line. Now you’re in the east and the west at the same time!'),
    exhibits: [
      { look: 'meridian', name: 'The Prime Meridian', emoji: '📏', fact: 'This line is 0 degrees longitude. Maps all over the world measure how far east or west a place is starting from Greenwich.' },
      { look: 'timeball', name: 'The Time Ball', emoji: '🔴', fact: 'Since 1833, a big red ball on the roof has dropped at exactly 1 o’clock every day, so sailors on the river could set their clocks.' },
      { look: 'seaclock', name: 'John Harrison’s sea clock', emoji: '⏱️', fact: 'In the 1700s, sailors got lost because clocks didn’t work on rocking ships. John Harrison spent years building clocks that did, and it saved lives.' },
    ], quiz: { q: 'What do lines of longitude tell you?', a: ['How far east or west you are', 'How hungry you are', 'How deep the sea is'], right: 0, fact: 'Longitude is east and west. Latitude is north and south. Together they can name any spot on Earth!' } },
  { id: 'tokyotower', name: 'Tokyo Tower', emoji: '🗼', where: 'Tokyo, Japan', at: 'tokyo', wall: '#fff0e6', trim: '#ff5a1f', floor: '#ffffff', floorKind: 'checker',
    guide: g('Hana', '#ffdbac', '#111111', 'bob', '#ff5a1f', 'girl', 'Konnichiwa! That means hello. Are you brave enough to stand on the glass floor?'),
    exhibits: [
      { look: 'lookdown', name: 'The Look-Down Window', emoji: '👀', fact: 'Part of the floor is made of super-strong glass, about 145 meters up. You can look straight down at the street!' },
      { look: 'triangles', name: 'Triangles everywhere', emoji: '🔺', fact: 'The tower is made of thousands of steel triangles. A square can squish sideways, but a triangle keeps its shape, so it’s very strong.' },
      { look: 'shaketable', name: 'Earthquake tester', emoji: '🌐', fact: 'Japan has more than 1,000 earthquakes a year that people can feel. Engineers shake models on a table to learn how to build towers that bend but don’t break.' },
    ], quiz: { q: 'Which shape makes a tower strongest?', a: ['Triangles', 'Wobbly squares', 'Hearts'], right: 0, fact: 'Look for triangles in bridges, cranes and roofs. Engineers use them everywhere!' } },
  { id: 'miraikan', name: 'Miraikan Science Museum', emoji: '🤖', where: 'Tokyo, Japan', at: 'tokyo', wall: '#eaf6ff', trim: '#46c2ff', floor: '#f4f4fa', floorKind: 'tiles',
    guide: g('Ren', '#f1c27d', '#2b1a12', 'curlytop', '#b07cff', 'boy', 'Miraikan means “museum of the future”. Let’s see what’s coming next!'),
    exhibits: [
      { look: 'geoglobe', name: 'The Geo-Cosmos', emoji: '🌍', fact: 'This huge glowing globe is covered in more than 10,000 little screens. It shows clouds moving across the real Earth.' },
      { look: 'robot', name: 'ASIMO the robot', emoji: '🤖', fact: 'ASIMO could walk, run and climb stairs. It put on shows here for 20 years before it retired in 2022.' },
      { look: 'sub', name: 'Shinkai 6500', emoji: '🌊', fact: 'This Japanese submarine carries three people 6,500 meters down to the dark sea floor, where strange animals live around hot springs.' },
    ], quiz: { q: 'How does a robot know what’s around it?', a: ['It uses sensors', 'It asks its mom', 'It guesses'], right: 0, fact: 'Cameras are like eyes, microphones are like ears, and other sensors help a robot balance.' } },
  { id: 'tomorrow', name: 'Museum of Tomorrow', emoji: '🌱', where: 'Rio de Janeiro, Brazil', at: 'rio', wall: '#f4fff8', trim: '#2f9e57', floor: '#ffffff', floorKind: 'tiles',
    guide: g('Bia', '#c68642', '#3a2418', 'puffs', '#ffd23f', 'girl', 'Olá! This museum asks a big question: what kind of tomorrow do you want to make?'),
    exhibits: [
      { look: 'solar', name: 'The roof that follows the Sun', emoji: '☀️', fact: 'The museum’s roof has solar panels on giant wings. They slowly move during the day to catch as much sunlight as they can.' },
      { look: 'baywater', name: 'Cooled by the bay', emoji: '💧', fact: 'Cool water from Guanabara Bay helps keep the building from getting hot. It’s cleaned before it flows back, so it goes home cleaner than it came!' },
      { look: 'forest', name: 'The Atlantic Forest', emoji: '🌳', fact: 'A huge rainforest once covered Brazil’s coast. Only a small part is left, but people are planting new trees to join the pieces back together.' },
    ], quiz: { q: 'Why do the solar panels move during the day?', a: ['To keep facing the Sun', 'To dance', 'To dry off'], right: 0, fact: 'A panel facing the Sun catches the most light, just like a sunflower bud turning to follow it.' } },
  { id: 'giza', name: 'Pyramids of Giza', emoji: '🔺', where: 'Giza, beside Cairo, Egypt', at: 'cairo', wall: '#d9b56a', trim: '#8a5a1a', floor: '#c9a24f', floorKind: 'tiles',
    guide: g('Omar', '#a86b3c', '#111111', 'curls', '#1f5fd6', 'boy', 'You’re inside a wonder of the ancient world. It’s about 4,500 years old!'),
    exhibits: [
      { look: 'pyramid', name: 'Inside the Great Pyramid', emoji: '🔺', fact: 'It’s made of about 2.3 million stone blocks. Hidden passages lead up to a chamber for the pharaoh Khufu.' },
      { look: 'sunboat', name: 'Khufu’s ship', emoji: '⛵', fact: 'In 1954 a wooden ship over 40 meters long was found in pieces beside the pyramid. It took years to put the giant puzzle back together!' },
      { look: 'sphinx', name: 'The Great Sphinx', emoji: '🦁', fact: 'The Sphinx has a lion’s body and a person’s head. It’s 73 meters long and was carved out of the rock right where it sits.' },
    ], quiz: { q: 'Who was the Great Pyramid built for?', a: ['The pharaoh Khufu', 'A family of camels', 'Astronauts'], right: 0, fact: 'Thousands of workers built it as a tomb for their king. They were fed bread, fish and beef!' } },
  { id: 'opera', name: 'Sydney Opera House', emoji: '🎶', where: 'Sydney, Australia', at: 'sydney', wall: '#5a3422', trim: '#e8dcc0', floor: '#c89a64', floorKind: 'planks',
    guide: g('Matilda', '#8d5524', '#6b3e1f', 'ponytail', '#ff5fa2', 'girl', 'G’day! Clap once and listen to how the room answers.'),
    exhibits: [
      { look: 'shells', name: 'Shells from a ball', emoji: '⛵', fact: 'All the roof’s curved shells could be cut from one giant ball! That idea made them much easier to build.' },
      { look: 'organ', name: 'The Grand Organ', emoji: '🎹', fact: 'The concert hall’s organ has more than 10,000 pipes. Long pipes make low notes, and short pipes make high ones.' },
      { look: 'tiles', name: 'A million tiles', emoji: '✨', fact: 'More than a million shiny tiles cover the roof. They’re made in Sweden, and rain helps wash them clean.' },
    ], quiz: { q: 'What is sound?', a: ['Air shaking very fast', 'Tiny music bugs', 'A kind of light'], right: 0, fact: 'When something shakes, it shakes the air too. Those wiggles travel to your ears as sound.' } },
  { id: 'reef', name: 'Reef Aquarium', emoji: '🐠', where: 'Sydney, Australia', at: 'sydney', wall: '#0a4a7a', trim: '#7fe8ff', floor: '#bfe8ff', floorKind: 'tiles',
    guide: g('Kai', '#8d5524', '#e8c35a', 'locs', '#46c2ff', 'boy', 'Come and see who lives on the Great Barrier Reef!'),
    exhibits: [
      { look: 'coral', name: 'Living coral', emoji: '🪸', fact: 'Coral looks like a plant or a rock, but it’s made by thousands of tiny animals called polyps. The Great Barrier Reef is over 2,300 km long!' },
      { look: 'clownfish', name: 'Clownfish at home', emoji: '🐠', fact: 'Clownfish live inside stinging sea anemones. A slimy coat keeps them from getting stung, and the anemone keeps them safe.' },
      { look: 'turtle', name: 'Green sea turtle', emoji: '🐢', fact: 'Warm sand hatches more girl turtles, and cooler sand hatches more boys. As beaches warm up, almost all the babies in some places are girls.' },
    ], quiz: { q: 'What is coral?', a: ['Tiny animals living together', 'A kind of rock candy', 'Old seaweed'], right: 0, fact: 'Each polyp builds a little stone cup to live in. Over thousands of years, that makes a whole reef.' } },
  { id: 'station', name: 'Science Base', emoji: '🔬', where: 'Antarctica', at: 'antarctica', wall: '#ffe9d6', trim: '#ff7a1a', floor: '#e8f0f8', floorKind: 'tiles',
    guide: g('Freya', '#ffdbac', '#e8c35a', 'braids', '#ff7a1a', 'girl', 'Come in and warm up! In winter the Sun doesn’t rise here for months.'),
    exhibits: [
      { look: 'icecore', name: 'An ice core', emoji: '🧊', fact: 'Scientists drill long tubes of ice from deep down. Tiny bubbles inside are air from hundreds of thousands of years ago.' },
      { look: 'penguin', name: 'Emperor penguins', emoji: '🐧', fact: 'Emperor penguin dads hold an egg on their feet for about two months in the freezing dark, huddling together to stay warm.' },
      { look: 'icecube', name: 'The IceCube telescope', emoji: '✨', fact: 'More than 5,000 sensors are frozen deep in the ice at the South Pole. They catch flashes from neutrinos, ghostly bits from far out in space.' },
    ], quiz: { q: 'What do scientists find inside old ice?', a: ['Bubbles of ancient air', 'Lost socks', 'Tiny penguins'], right: 0, fact: 'By testing that air, they can tell how warm Earth was long before anyone had a thermometer.' } },
  { id: 'liberty', name: 'Statue of Liberty', emoji: '🗽', where: 'Liberty Island, New York', at: 'liberty', wall: '#d9efe6', trim: '#3a9a7a', floor: '#c9c0a8', floorKind: 'tiles',
    guide: g('Ranger Rosa', '#e0ac69', '#3a2418', 'bun', '#5a7a4a', 'girl', 'Welcome to Liberty Island! Lots of people mix it up with Ellis Island, but that’s the island next door.'),
    exhibits: [
      { look: 'torch', name: 'The first torch', emoji: '🔥', fact: 'The statue’s first torch had windows and got leaky, so in 1986 she was given a new one covered in real gold. The old torch is in the island’s museum.' },
      { look: 'skin', name: 'Copper skin', emoji: '🟢', fact: 'Her copper skin is only about as thick as two pennies. She started out shiny brown, and air and rain slowly turned her green!' },
      { look: 'crown', name: 'The crown', emoji: '👑', fact: 'She was a gift from the people of France, and came by ship in 350 pieces. Her crown has 7 rays and 25 windows.' },
    ], quiz: { q: 'Why is the Statue of Liberty green?', a: ['Her copper skin changed in the air and rain', 'She feels seasick', 'She was painted green'], right: 0, fact: 'The green layer is called a patina. It protects the copper underneath like a coat.' } },
  { id: 'ellis', name: 'Ellis Island Museum', emoji: '🚢', where: 'Ellis Island, New York', at: 'ellis', wall: '#f6ead8', trim: '#a8452a', floor: '#c9694a', floorKind: 'tiles',
    guide: g('Mr. Moretti', '#f1c27d', '#e8e4f0', 'swoop', '#7a4a3a', 'boy', 'My great-grandma came through this very hall, with one suitcase and a big dream.'),
    exhibits: [
      { look: 'ship', name: 'Across the ocean', emoji: '🚢', fact: 'From 1892 to 1954, more than 12 million people arrived here after a long trip by ship. The Statue of Liberty was one of the first things they saw.' },
      { look: 'suitcases', name: 'The baggage room', emoji: '🧳', fact: 'Families packed everything they owned into a few bags and trunks: clothes, photos, tools, and sometimes a favorite doll.' },
      { look: 'registry', name: 'The Great Hall', emoji: '📖', fact: 'On busy days about 5,000 people waited in this hall. The very first person was Annie Moore, a teenager from Ireland who came with her two little brothers.' },
    ], quiz: { q: 'What was Ellis Island for?', a: ['Welcoming people moving to America', 'Parking spaceships', 'Growing bananas'], right: 0, fact: 'It was the first stop for people starting new lives. Many Americans have a relative who came through here.' } },
  { id: 'arch', name: 'Gateway Arch', emoji: '🌉', where: 'St. Louis, USA', at: 'arch', wall: '#e6ecf4', trim: '#5a6a8a', floor: '#d0d6e2', floorKind: 'tiles',
    guide: g('June', '#5c3a21', '#2b1a12', 'twists', '#5a6a8a', 'girl', 'You’re in the middle of America, beside the mighty Mississippi River!'),
    exhibits: [
      { look: 'archmodel', name: 'Tall and wide', emoji: '🌉', fact: 'The Arch is 192 meters tall and exactly 192 meters wide. It’s the tallest arch in the world!' },
      { look: 'capsule', name: 'The tiny tram', emoji: '🥚', fact: 'You ride to the top in a little round pod with five seats. It tilts like a Ferris wheel to stay level as it climbs the curved leg.' },
      { look: 'steel', name: 'Stainless steel', emoji: '✨', fact: 'The outside is stainless steel, so it doesn’t rust. In strong wind the top is made to sway a little, and that keeps it from cracking.' },
    ], quiz: { q: 'How tall is the Arch compared with how wide it is?', a: ['Exactly the same', 'Ten times taller', 'It has no top'], right: 0, fact: 'It looks taller, but that’s a trick your eyes play. Both are 192 meters!' } },
];
export const landmarkById = (id: string) => LANDMARKS.find((l) => l.id === id);
