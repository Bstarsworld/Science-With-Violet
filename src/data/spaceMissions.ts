// Space Explorer missions: short, real-science jobs you get from mission contacts (like calls in big
// open-world games). Each one can only be done by flying the rocket: fly to a place, land, scoop junk,
// blast asteroids, scan a constellation, and answer a question about what you saw. They pay Science
// Coins and Mission XP (for ranks). Planet towns have more missions from each planet's guide.
export type GStep =
  | { k: 'fly'; to: string; say: string } // a planet, moon, the ISS or a satellite
  | { k: 'land'; on: string; say: string }
  | { k: 'junk'; n: number; say: string }
  | { k: 'blast'; n: number; say: string }
  | { k: 'scan'; sky: string; say: string } // point the rocket at a constellation and hold
  | { k: 'quiz'; q: string; a: string[]; right: number; fact: string };
export type SpaceMission = { id: string; from: ContactId; title: string; intro: string; steps: GStep[]; coins: number; xp: number; after?: string; done: string };
export type ContactId = 'capcom' | 'nova' | 'rae' | 'jo' | 'tess';
export const CONTACTS: Record<ContactId, { name: string; title: string; emoji: string; color: string; hi: string }> = {
  capcom: { name: 'Cap Kim', title: 'Mission Control', emoji: '🎧', color: '#46c2ff', hi: 'Mission Control here! I’ve got your next big flight lined up, Explorer.' },
  nova: { name: 'Dr. Nova', title: 'Star Guide', emoji: '🔭', color: '#b07cff', hi: 'Look up! The sky is full of stories. Point your rocket at the stars and scan them with me.' },
  rae: { name: 'Commander Rae', title: 'Space Station Commander', emoji: '🛰️', color: '#ffd23f', hi: 'Commander Rae on the International Space Station. We need a sharp pilot for some satellite jobs.' },
  jo: { name: 'Junk Jo', title: 'Orbit Cleaner', emoji: '♻️', color: '#3ee0b5', hi: 'Space is getting messy out there! Help me clean it up and I’ll pay you in coins.' },
  tess: { name: 'Dr. Tess', title: 'Planet Scientist', emoji: '🪐', color: '#ff9ad0', hi: 'Every planet and moon is a mystery. Let’s go solve some!' },
};

const q = (question: string, a: string[], fact: string, right = 0): GStep => ({ k: 'quiz', q: question, a, right, fact });
export const SPACE_MISSIONS: SpaceMission[] = [
  // ---------------- Mission Control: the big tour, one after another
  { id: 'c1', from: 'capcom', title: 'First Flight', intro: 'Your first real mission: fly to the Moon and land on it.', coins: 30, xp: 40, done: 'You landed on the Moon! Only 12 real people have ever done that.',
    steps: [{ k: 'fly', to: 'moon', say: 'Fly to the Moon. In real life it’s about 384,000 km away!' }, { k: 'land', on: 'moon', say: 'Land on the Moon.' },
      q('How many people have walked on the Moon?', ['12', '3', '100'], 'Twelve astronauts walked on the Moon between 1969 and 1972, on NASA’s Apollo missions.')] },
  { id: 'c2', from: 'capcom', after: 'c1', title: 'Station Stop', intro: 'The astronauts on the International Space Station need a visitor. Dock with the ISS.', coins: 30, xp: 40, done: 'Docked! The ISS has had people living on it every day since November 2000.',
    steps: [{ k: 'fly', to: 'iss', say: 'Fly to the International Space Station.' }, { k: 'land', on: 'iss', say: 'Dock at the station (press Land).' },
      q('How many times a day does the ISS go all the way around Earth?', ['About 16', 'Once', '365'], 'The ISS zooms around Earth about every 90 minutes, so the crew sees about 16 sunrises a day!')] },
  { id: 'c3', from: 'capcom', after: 'c2', title: 'To the Red Planet', intro: 'Time for a long trip. Fly all the way to Mars and land.', coins: 45, xp: 60, done: 'Welcome to Mars! Rovers like Perseverance are exploring it right now.',
    steps: [{ k: 'fly', to: 'mars', say: 'Fly to Mars.' }, q('Why is Mars red?', ['Its dust has rust in it', 'It’s really hot', 'It’s covered in red plants'], 'Mars dust has iron oxide in it. That’s rust, the same stuff on an old bike!'), { k: 'land', on: 'mars', say: 'Land on Mars.' }] },
  { id: 'c4', from: 'capcom', after: 'c3', title: 'Through the Belt', intro: 'Fly into the asteroid belt, clear a path with your blaster, and find Ceres.', coins: 50, xp: 60, done: 'You made it through the asteroid belt like a pro!',
    steps: [{ k: 'blast', n: 4, say: 'Blast 4 asteroids in the asteroid belt (past Mars).' }, { k: 'fly', to: 'ceres', say: 'Fly to Ceres.' },
      q('What is Ceres?', ['A dwarf planet', 'A star', 'A comet'], 'Ceres is the biggest thing in the asteroid belt, and the only dwarf planet between the Sun and Jupiter.')] },
  { id: 'c5', from: 'capcom', after: 'c4', title: 'King of the Planets', intro: 'Visit the biggest planet of all, then its icy moon Europa.', coins: 55, xp: 70, done: 'Jupiter is so big that all the other planets could fit inside it!',
    steps: [{ k: 'fly', to: 'jupiter', say: 'Fly to Jupiter.' }, q('Jupiter’s Great Red Spot is a…', ['Storm bigger than Earth', 'Volcano', 'Red ocean'], 'The Great Red Spot is a giant storm that has been swirling for hundreds of years. It’s wider than Earth!'), { k: 'fly', to: 'europa', say: 'Fly to Jupiter’s moon Europa.' }] },
  { id: 'c6', from: 'capcom', after: 'c5', title: 'Lord of the Rings', intro: 'Fly to Saturn, then land on its biggest moon, Titan.', coins: 60, xp: 80, done: 'Titan is the only moon with thick air. NASA is sending a drone helicopter called Dragonfly there!',
    steps: [{ k: 'fly', to: 'saturn', say: 'Fly to Saturn.' }, q('What are Saturn’s rings made of?', ['Chunks of ice and rock', 'Gold', 'Gas'], 'The rings are billions of pieces of ice and rock. Some are tiny like dust, some are as big as a house!'), { k: 'fly', to: 'titan', say: 'Fly to Titan.' }, { k: 'land', on: 'titan', say: 'Land on Titan.' }] },
  { id: 'c7', from: 'capcom', after: 'c6', title: 'The Ice Giants', intro: 'Two strange blue worlds are waiting at the edge of the solar system.', coins: 70, xp: 90, done: 'Only one spacecraft, Voyager 2, has ever visited Uranus and Neptune. Now you have too!',
    steps: [{ k: 'fly', to: 'uranus', say: 'Fly to Uranus.' }, q('What’s weird about how Uranus spins?', ['It spins on its side', 'It doesn’t spin', 'It spins super fast like a top'], 'Uranus is tipped over about 98 degrees, so it rolls around the Sun on its side!'),
      { k: 'fly', to: 'neptune', say: 'Fly to Neptune.' }, q('How fast can Neptune’s winds blow?', ['About 2,000 km/h', 'About 20 km/h', 'There’s no wind'], 'Neptune has the fastest winds in the solar system, faster than a jet plane!')] },
  { id: 'c8', from: 'capcom', after: 'c7', title: 'Edge of the Neighborhood', intro: 'The last stop: Pluto, then the farthest spacecraft ever, Voyager 1.', coins: 100, xp: 120, done: 'You flew farther than any mission before! Voyager 1 is still sending messages home.',
    steps: [{ k: 'fly', to: 'pluto', say: 'Fly to Pluto.' }, q('Pluto’s heart-shaped plain is made of…', ['Frozen nitrogen ice', 'Chocolate', 'Lava'], 'The heart is called Tombaugh Regio. Its left side is a huge glacier of frozen nitrogen.'),
      { k: 'fly', to: 'voyager', say: 'Find Voyager 1, way out past Pluto.' }, q('When did Voyager 1 launch?', ['1977', '2020', '1950'], 'Voyager 1 launched in 1977. It’s more than 24 billion km away, the farthest thing people ever made.')] },

  // ---------------- Dr. Nova: the stars (turn your rocket to face them, then hold still to scan)
  { id: 'n1', from: 'nova', title: 'Orion the Hunter', intro: 'Find the Hunter in the sky. Look for three stars in a row: his belt!', coins: 25, xp: 40, done: 'You found Orion! In winter you can see him from almost anywhere on Earth.',
    steps: [{ k: 'scan', sky: 'orion', say: 'Turn your rocket toward Orion and hold it there to scan.' }, q('What are the three stars in Orion’s Belt called?', ['Alnitak, Alnilam and Mintaka', 'Sun, Moon and Earth', 'Larry, Moe and Curly'], 'Alnitak, Alnilam and Mintaka. They’re hot blue stars, much bigger than our Sun.')] },
  { id: 'n2', from: 'nova', after: 'n1', title: 'Find the North Star', intro: 'Use the Big Dipper like an arrow to find Polaris.', coins: 30, xp: 45, done: 'Now you can always find north, just like sailors long ago!',
    steps: [{ k: 'scan', sky: 'dipper', say: 'Scan the Big Dipper.' }, { k: 'scan', sky: 'polaris', say: 'Follow the cup’s pointer stars to Polaris and scan it.' },
      q('Why is Polaris special?', ['It stays above Earth’s North Pole', 'It’s the brightest star', 'It’s the closest star'], 'Polaris isn’t the brightest star, but it barely moves all night because it sits almost right above the North Pole.')] },
  { id: 'n3', from: 'nova', after: 'n1', title: 'Seven Sisters', intro: 'There’s a tiny sparkly cluster near Orion. Scan it!', coins: 25, xp: 40, done: 'In Japan the Pleiades are called Subaru, like the car logo with stars on it!',
    steps: [{ k: 'scan', sky: 'pleiades', say: 'Scan the Pleiades star cluster.' }, q('The Pleiades is a…', ['Cluster of young stars', 'Planet', 'Comet'], 'It’s a family of young blue stars that were born together.')] },
  { id: 'n4', from: 'nova', after: 'n1', title: 'The Giant Red Star', intro: 'Look closer at Orion’s red shoulder: Betelgeuse.', coins: 30, xp: 45, done: 'One day Betelgeuse will explode as a supernova. It might even be bright in the daytime!',
    steps: [{ k: 'scan', sky: 'orion', say: 'Scan Orion again and find red Betelgeuse.' }, q('If Betelgeuse were where our Sun is, how far would it reach?', ['Past Mars', 'Only to Mercury', 'Not even to Earth'], 'Betelgeuse is a red supergiant, hundreds of times wider than our Sun. It would swallow Mercury, Venus, Earth and Mars!')] },
  { id: 'n5', from: 'nova', title: 'Brightest Star in the Night', intro: 'Find the brightest star in our night sky.', coins: 25, xp: 40, done: 'Sirius looks so bright because it’s big and also close to us.',
    steps: [{ k: 'scan', sky: 'sirius', say: 'Scan Sirius.' }, q('What is Sirius’s nickname?', ['The Dog Star', 'The Cat Star', 'The Fish Star'], 'Sirius is in Canis Major, the Big Dog. It’s about 8.6 light-years away.')] },
  { id: 'n6', from: 'nova', after: 'n2', title: 'Our Neighbor Galaxy', intro: 'There’s a whole other galaxy you can see with your eyes. Find it!', coins: 35, xp: 55, done: 'Andromeda and the Milky Way will crash together in about 4.5 billion years. Don’t worry, the stars are so far apart they’ll barely touch!',
    steps: [{ k: 'scan', sky: 'andromeda', say: 'Scan the Andromeda Galaxy.' }, q('How far away is the Andromeda Galaxy?', ['About 2.5 million light-years', 'About 10 km', 'As far as the Moon'], 'The light you see from Andromeda left it about 2.5 million years ago!')] },
  { id: 'n7', from: 'nova', title: 'The Southern Cross', intro: 'Kids in the southern half of Earth use this little cross to find south.', coins: 25, xp: 40, done: 'Great scan! It’s the smallest of all 88 constellations.',
    steps: [{ k: 'scan', sky: 'crux', say: 'Scan the Southern Cross.' }, q('The Southern Cross is on the flag of…', ['Australia', 'Canada', 'Japan'], 'It’s on the flags of Australia, New Zealand, Brazil, Samoa and Papua New Guinea.')] },
  { id: 'n8', from: 'nova', title: 'The Scorpion’s Heart', intro: 'Find the Scorpion and its glowing red heart.', coins: 30, xp: 45, done: 'In Greek stories, Orion and the Scorpion are on opposite sides of the sky so they never meet!',
    steps: [{ k: 'scan', sky: 'scorpius', say: 'Scan Scorpius.' }, q('What color is Antares, the Scorpion’s heart?', ['Red', 'Green', 'Purple'], 'Antares means “rival of Mars” because it’s red like Mars.')] },
  { id: 'n9', from: 'nova', after: 'n2', title: 'Queen of the Sky', intro: 'Find the queen’s throne: a big W of stars.', coins: 25, xp: 40, done: 'Cassiopeia circles the North Star all night long.',
    steps: [{ k: 'scan', sky: 'cassiopeia', say: 'Scan Cassiopeia.' }, q('Cassiopeia looks like which letter?', ['W', 'O', 'T'], 'It looks like a W, or an M when it’s upside down later in the night.')] },
  { id: 'n10', from: 'nova', after: 'n6', title: 'Heart of the Milky Way', intro: 'Our galaxy has a center. Point your rocket at it!', coins: 50, xp: 80, done: 'You found the center of the Milky Way! Our Sun is one of about 100 billion stars going around it.',
    steps: [{ k: 'scan', sky: 'galcenter', say: 'Scan the center of the Milky Way (near Scorpius).' }, q('What is at the very center of the Milky Way?', ['A supermassive black hole', 'A giant Sun', 'Nothing at all'], 'It’s called Sagittarius A*, about 4 million times heavier than our Sun.')] },

  // ---------------- Commander Rae: satellites and the space station
  { id: 'r1', from: 'rae', title: 'Hubble Check-Up', intro: 'The Hubble Space Telescope needs a quick look. Fly over to it.', coins: 25, xp: 40, done: 'Hubble has taken over a million pictures of space!',
    steps: [{ k: 'fly', to: 'hubble', say: 'Fly to the Hubble Space Telescope (near Earth).' }, q('When did Hubble start taking pictures?', ['1990', '2015', '1850'], 'Hubble launched in 1990. Astronauts visited it 5 times to fix and upgrade it.')] },
  { id: 'r2', from: 'rae', title: 'Eyes on Earth', intro: 'Check on the weather satellite and the GPS satellite.', coins: 30, xp: 45, done: 'Weather and GPS satellites help people every single day.',
    steps: [{ k: 'fly', to: 'weather', say: 'Fly to the weather satellite.' }, { k: 'fly', to: 'gps', say: 'Now fly to the GPS satellite.' },
      q('How many GPS satellites does a phone need to find where you are?', ['At least 4', 'Just 1', '100'], 'There are about 31 GPS satellites. Your phone listens to at least 4 of them to work out where it is.')] },
  { id: 'r3', from: 'rae', after: 'r1', title: 'The Golden Mirror', intro: 'The James Webb Space Telescope is far from Earth. Go find it!', coins: 35, xp: 50, done: 'Webb sees light from the very first galaxies!',
    steps: [{ k: 'fly', to: 'jwst', say: 'Fly to the James Webb Space Telescope.' }, q('Webb’s giant mirror is covered in…', ['A thin layer of gold', 'Chocolate', 'Glitter'], 'Gold reflects infrared light really well. Webb uses infrared to see things hidden behind dust.')] },
  { id: 'r4', from: 'rae', title: 'Why Do Astronauts Float?', intro: 'Come aboard the station. I’ll teach you a secret about floating.', coins: 30, xp: 45, done: 'Now you know the secret: the ISS is always falling around Earth!',
    steps: [{ k: 'fly', to: 'iss', say: 'Fly to the ISS.' }, { k: 'land', on: 'iss', say: 'Dock with the ISS.' }, q('Why do astronauts float on the ISS?', ['They’re falling around Earth all the time', 'There’s no gravity in space', 'Magnets'], 'Gravity up there is still about 90% as strong as on Earth! The station and the crew fall around Earth together, so they float.')] },
  { id: 'r5', from: 'rae', after: 'r4', title: 'Back to the Moon', intro: 'NASA plans to build a base near the Moon’s south pole. Go scout it!', coins: 35, xp: 50, done: 'Great scouting! There’s ice hiding in dark craters near the Moon’s south pole.',
    steps: [{ k: 'fly', to: 'moon', say: 'Fly to the Moon.' }, q('What is NASA’s program to send astronauts back to the Moon?', ['Artemis', 'Moonwalk', 'Apollo 99'], 'Artemis is named after Apollo’s twin sister in Greek stories.'), { k: 'land', on: 'moon', say: 'Land on the Moon.' }] },

  // ---------------- Junk Jo: cleaning up space
  { id: 'j1', from: 'jo', title: 'Orbit Clean-Up', intro: 'Scoop up space junk near Earth, then bring it home.', coins: 25, xp: 40, done: 'Nice! Recycle your backpack at any Recycling Center for even more coins.',
    steps: [{ k: 'junk', n: 5, say: 'Scoop up 5 pieces of space junk (fly through it near Earth).' }, { k: 'land', on: 'earth', say: 'Land on Earth.' },
      q('About how many pieces of space junk are tracked around Earth?', ['Tens of thousands', 'About 10', 'Just 1'], 'People track tens of thousands of pieces so satellites and the ISS can dodge them.')] },
  { id: 'j2', from: 'jo', title: 'Rock Hounds', intro: 'Blast some asteroids and bring me the space rocks.', coins: 30, xp: 45, done: 'Asteroids are leftovers from when the planets formed, 4.6 billion years ago!',
    steps: [{ k: 'blast', n: 6, say: 'Blast 6 asteroids in the asteroid belt.' }, { k: 'fly', to: 'ceres', say: 'Bring the rocks to Ceres.' }] },
  { id: 'j3', from: 'jo', after: 'j1', title: 'The Big Haul', intro: 'A broken satellite fell apart. Scoop up a lot of junk!', coins: 40, xp: 50, done: 'That orbit is much safer now. Thank you, Explorer!',
    steps: [{ k: 'junk', n: 12, say: 'Scoop up 12 pieces of space junk.' }, q('Why is space junk a problem?', ['It moves super fast and can hit satellites', 'It smells bad', 'It blocks the Sun'], 'Junk zooms around Earth at about 28,000 km/h. Even a paint chip can crack a window!')] },
  { id: 'j4', from: 'jo', title: 'Comet Catcher', intro: 'Catch up with Comet 67P and land on it.', coins: 40, xp: 55, done: 'In 2014 a robot named Philae landed on this exact comet!',
    steps: [{ k: 'fly', to: 'comet', say: 'Fly to Comet 67P.' }, q('Which way does a comet’s tail point?', ['Away from the Sun', 'Toward the Sun', 'Straight down'], 'Sunlight and the solar wind push the comet’s gas and dust away, so the tail always points away from the Sun.'), { k: 'land', on: 'comet', say: 'Land on the comet.' }] },

  // ---------------- Dr. Tess: planets and moons
  { id: 't1', from: 'tess', title: 'The Hottest Planet', intro: 'Venus is not closest to the Sun, but it’s the hottest. Find out why!', coins: 30, xp: 45, done: 'Venus is hot enough to melt lead!',
    steps: [{ k: 'fly', to: 'venus', say: 'Fly to Venus.' }, q('Why is Venus hotter than Mercury?', ['Its thick air traps the heat', 'It’s bigger', 'It has more volcanoes'], 'Venus has super thick carbon dioxide air that traps heat like a blanket. It’s about 465 °C!')] },
  { id: 't2', from: 'tess', title: 'Speedy Mercury', intro: 'Mercury is the fastest planet. Race over there!', coins: 30, xp: 45, done: 'Mercury zips around the Sun at about 170,000 km/h!',
    steps: [{ k: 'fly', to: 'mercury', say: 'Fly to Mercury.' }, q('How long is a year on Mercury?', ['88 Earth days', '365 days', '10 years'], 'Mercury goes around the Sun in just 88 days, so you’d have a birthday every 3 months!')] },
  { id: 't3', from: 'tess', title: 'Volcano Moon', intro: 'One of Jupiter’s moons is covered in volcanoes. Go see!', coins: 35, xp: 50, done: 'Jupiter’s strong gravity squeezes Io and heats up its insides, like squishing a stress ball.',
    steps: [{ k: 'fly', to: 'io', say: 'Fly to Io.' }, q('About how many active volcanoes does Io have?', ['About 400', '4', 'None'], 'Io is the most volcanic place in the whole solar system.')] },
  { id: 't4', from: 'tess', title: 'Ocean Hunters', intro: 'Two icy moons may have oceans under their ice. Visit both!', coins: 45, xp: 60, done: 'Water oceans are one of the best places to look for life beyond Earth!',
    steps: [{ k: 'fly', to: 'europa', say: 'Fly to Europa.' }, { k: 'fly', to: 'enceladus', say: 'Now fly to Saturn’s moon Enceladus.' },
      q('What do scientists think is under Europa’s ice?', ['A salty ocean', 'Lava', 'Nothing'], 'Europa might have twice as much water as all of Earth’s oceans! NASA’s Europa Clipper is on its way there.')] },
  { id: 't5', from: 'tess', title: 'The Biggest Moon', intro: 'Find the biggest moon in the whole solar system.', coins: 35, xp: 50, done: 'Ganymede even has its own magnetic field, the only moon that does!',
    steps: [{ k: 'fly', to: 'ganymede', say: 'Fly to Ganymede.' }, q('Ganymede is even bigger than which planet?', ['Mercury', 'Earth', 'Jupiter'], 'Ganymede is wider than the planet Mercury!')] },
  { id: 't6', from: 'tess', after: 't5', title: 'The Backwards Moon', intro: 'Neptune has a moon that goes around the wrong way!', coins: 40, xp: 55, done: 'Triton might be a captured dwarf planet from the Kuiper Belt!',
    steps: [{ k: 'fly', to: 'triton', say: 'Fly to Triton.' }, q('How does Triton go around Neptune?', ['Backwards, opposite to Neptune’s spin', 'The same way as Neptune spins', 'It doesn’t move'], 'Triton is the only big moon that orbits backwards. It also has geysers that shoot nitrogen into the sky!')] },
  { id: 't7', from: 'tess', title: 'Moons of Mars', intro: 'Mars has two tiny moons shaped like potatoes. Visit Phobos!', coins: 35, xp: 50, done: 'Phobos and Deimos might be captured asteroids.',
    steps: [{ k: 'fly', to: 'phobos', say: 'Fly to Phobos.' }, q('What is slowly happening to Phobos?', ['It’s getting closer to Mars', 'It’s flying away', 'It’s getting bigger'], 'Phobos moves about 2 meters closer to Mars every 100 years. In about 50 million years it will break apart into a ring!')] },
  { id: 't8', from: 'tess', after: 't4', title: 'Lakes of Titan', intro: 'Titan has lakes and rain, but not made of water!', coins: 45, xp: 60, done: 'Titan is the only other place we know with liquid lakes on its surface.',
    steps: [{ k: 'fly', to: 'titan', say: 'Fly to Titan.' }, q('What are Titan’s lakes filled with?', ['Liquid methane', 'Water', 'Juice'], 'It’s so cold on Titan (about −179 °C) that methane, a gas on Earth, rains down and fills lakes.'), { k: 'land', on: 'titan', say: 'Land on Titan.' }] },
];
export const missionById = (id: string) => SPACE_MISSIONS.find((m) => m.id === id);
