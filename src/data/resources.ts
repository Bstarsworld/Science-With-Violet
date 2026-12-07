// For grown-ups: trusted places to learn, shop and visit. Real links only.
export type Resource = { name: string; url: string; text: string; emoji: string; tag?: string };

export const LEARN: Resource[] = [
  { name: 'NASA Space Place', url: 'https://spaceplace.nasa.gov/', emoji: '🪐', tag: 'Space', text: 'NASA’s site for kids: games, crafts and answers about planets, the Sun and Earth.' },
  { name: 'NASA Kids’ Club', url: 'https://www.nasa.gov/learning-resources/nasa-kids-club/', emoji: '👩‍🚀', tag: 'Space', text: 'Missions, astronaut stories and activities for young explorers.' },
  { name: 'NOAA SciJinks', url: 'https://scijinks.gov/', emoji: '🌪️', tag: 'Weather', text: 'Weather and climate made simple, from the National Oceanic and Atmospheric Administration.' },
  { name: 'Smithsonian Science Education Center', url: 'https://ssec.si.edu/', emoji: '🏛️', tag: 'All science', text: 'Free games, lessons and activities from the Smithsonian.' },
  { name: 'National Geographic Kids', url: 'https://kids.nationalgeographic.com/', emoji: '🦁', tag: 'Animals & Earth', text: 'Animals, science, space and history, with amazing photos.' },
  { name: 'PBS KIDS Science Games', url: 'https://pbskids.org/games/science', emoji: '🎮', tag: 'Games', text: 'Free science games starring favorite PBS KIDS characters.' },
  { name: 'Exploratorium Science Snacks', url: 'https://www.exploratorium.edu/snacks', emoji: '🔭', tag: 'Experiments', text: 'Hands-on experiments you can build at home with everyday things.' },
  { name: 'Science Buddies', url: 'https://www.sciencebuddies.org/', emoji: '🧫', tag: 'Science fair', text: 'Thousands of science fair projects and step-by-step experiments by grade.' },
  { name: 'Ology by the American Museum of Natural History', url: 'https://www.amnh.org/explore/ology', emoji: '🦖', tag: 'Dinosaurs & more', text: 'Fossils, genetics, oceans and the universe, explained for kids.' },
  { name: 'USGS Youth & Education in Science', url: 'https://www.usgs.gov/youth-and-education-in-science', emoji: '🌋', tag: 'Earth', text: 'Volcanoes, earthquakes, water and maps from the U.S. Geological Survey.' },
  { name: 'Next Generation Science Standards', url: 'https://www.nextgenscience.org/', emoji: '📚', tag: 'For teachers', text: 'The national science standards most U.S. schools teach from.' },
  { name: 'National Science Teaching Association', url: 'https://www.nsta.org/', emoji: '🍎', tag: 'For teachers', text: 'Lesson ideas, journals and resources for science teachers.' },
];

export const SHOP: Resource[] = [
  { name: 'Steve Spangler Science', url: 'https://www.stevespanglerscience.com/', emoji: '💥', text: 'Famous for Mentos geysers and wow-factor kits for home and the classroom.' },
  { name: 'KiwiCo', url: 'https://www.kiwico.com/', emoji: '📦', text: 'Monthly hands-on STEM crates for every age, from toddlers to teens.' },
  { name: 'Thames & Kosmos', url: 'https://www.thamesandkosmos.com/', emoji: '🧪', text: 'Award-winning chemistry, physics and engineering kits.' },
  { name: 'MEL Science', url: 'https://melscience.com/', emoji: '⚗️', text: 'Real chemistry and physics experiment sets delivered to your door.' },
  { name: 'Home Science Tools', url: 'https://www.homesciencetools.com/', emoji: '🔬', text: 'Microscopes, lab gear, chemicals and kits for home learning.' },
  { name: 'Educational Innovations', url: 'https://www.teachersource.com/', emoji: '💡', text: 'Fun science supplies, including Magic Sand, polymers and more.' },
  { name: 'Learning Resources', url: 'https://www.learningresources.com/', emoji: '🧲', text: 'Hands-on STEM toys for little scientists.' },
  { name: 'Snap Circuits by Elenco', url: 'https://www.elenco.com/', emoji: '🔌', text: 'Build real electronic circuits by snapping parts together.' },
];

export const VISIT_LA: Resource[] = [
  { name: 'California Science Center', url: 'https://californiasciencecenter.org/', emoji: '🛰️', tag: 'Exposition Park', text: 'Home of Space Shuttle Endeavour, with free general admission.' },
  { name: 'Griffith Observatory', url: 'https://griffithobservatory.org/', emoji: '🔭', tag: 'Griffith Park', text: 'Free telescopes, exhibits and planetarium shows above the city.' },
  { name: 'Natural History Museum of Los Angeles County', url: 'https://nhm.org/', emoji: '🦕', tag: 'Exposition Park', text: 'Dinosaur Hall, gems, nature gardens and live insects.' },
  { name: 'La Brea Tar Pits', url: 'https://tarpits.org/', emoji: '🦣', tag: 'Miracle Mile', text: 'Real Ice Age fossils, still being dug up right in the middle of the city.' },
  { name: 'Kidspace Children’s Museum', url: 'https://kidspacemuseum.org/', emoji: '🌱', tag: 'Pasadena', text: 'Climbing, building and nature play for younger kids.' },
  { name: 'Discovery Cube Los Angeles', url: 'https://www.discoverycube.org/', emoji: '🧊', tag: 'Sylmar', text: 'Hands-on science exhibits about water, energy and the planet.' },
  { name: 'Aquarium of the Pacific', url: 'https://www.aquariumofpacific.org/', emoji: '🐠', tag: 'Long Beach', text: 'Sharks, sea otters and touch pools full of ocean life.' },
  { name: 'Columbia Memorial Space Center', url: 'https://www.columbiaspacescience.org/', emoji: '🚀', tag: 'Downey', text: 'A hands-on space learning center for kids and families.' },
];

export const VISIT_USA: Resource[] = [
  { name: 'Smithsonian National Air and Space Museum', url: 'https://airandspace.si.edu/', emoji: '✈️', tag: 'Washington, DC', text: 'Real rockets, planes and spacecraft, with free admission.' },
  { name: 'Exploratorium', url: 'https://www.exploratorium.edu/', emoji: '🌀', tag: 'San Francisco, CA', text: 'Hundreds of hands-on exhibits about how the world works.' },
  { name: 'Kennedy Space Center Visitor Complex', url: 'https://www.kennedyspacecenter.com/', emoji: '🚀', tag: 'Florida', text: 'See real rockets and maybe even a launch.' },
  { name: 'Space Center Houston', url: 'https://spacecenter.org/', emoji: '🌕', tag: 'Houston, TX', text: 'The home of NASA’s astronaut training and Mission Control.' },
  { name: 'Museum of Science, Boston', url: 'https://www.mos.org/', emoji: '⚡', tag: 'Boston, MA', text: 'Lightning shows, a planetarium and hundreds of exhibits.' },
  { name: 'The Franklin Institute', url: 'https://www.fi.edu/', emoji: '❤️', tag: 'Philadelphia, PA', text: 'Walk through a giant heart and explore electricity and space.' },
];
