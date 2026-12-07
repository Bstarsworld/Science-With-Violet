// Violet's real episodes (YouTube playlist PLCRrqpkDfnJyzq5_RNT6uzPgd6rWoCGux).
// Experiments with steps get their own page at /experiments/<slug>/.

export const PLAYLIST_ID = 'PLCRrqpkDfnJyzq5_RNT6uzPgd6rWoCGux';
export const PLAYLIST_URL = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;
export const CHANNEL_URL = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;

export type Category = 'chemistry' | 'physics' | 'weather' | 'field-trip' | 'show';

export const CATEGORY_LABEL: Record<Category, { label: string; emoji: string; color: string }> = {
  chemistry: { label: 'Chemistry', emoji: '🧪', color: '#ff5fa2' },
  physics: { label: 'Physics', emoji: '🚀', color: '#46c2ff' },
  weather: { label: 'Weather & Water', emoji: '🌧️', color: '#3ee0b5' },
  'field-trip': { label: 'Field Trips', emoji: '🚗', color: '#ffb23f' },
  show: { label: 'The Show', emoji: '🎬', color: '#b07cff' },
};

export type Experiment = {
  slug: string;
  id: string; // YouTube id
  title: string; // short, kid-friendly
  ytTitle: string;
  date: string; // upload date, YYYY-MM-DD
  seconds: number;
  category: Category;
  emoji: string;
  hd: boolean; // has a maxres thumbnail
  short?: boolean; // vertical Short
  blurb: string;
  // the "try it at home" part (only for experiments we can describe accurately)
  time?: string;
  level?: 'Super easy' | 'Easy' | 'With a grown-up';
  ages?: string;
  materials?: string[];
  steps?: string[];
  why?: string;
  safety?: string;
  keywords?: string[];
};

export const EXPERIMENTS: Experiment[] = [
  {
    slug: 'elephant-toothpaste', id: 'EGuZN_bZKPM', title: 'Elephant Toothpaste', ytTitle: 'Lets Make Elephant Toothpaste! | Science With Violet',
    date: '2024-11-23', seconds: 325, category: 'chemistry', emoji: '🐘', hd: true,
    blurb: 'A giant tower of warm foam bursts out of the bottle. Big enough for an elephant to brush its teeth!',
    time: '15 minutes', level: 'With a grown-up', ages: '5+',
    materials: ['An empty plastic bottle', '1/2 cup of 3% hydrogen peroxide (from the pharmacy)', 'A big squirt of dish soap', 'Food coloring', '1 packet of dry yeast', '3 tablespoons of warm water', 'A tray or baking sheet', 'Safety goggles and gloves'],
    steps: ['Put the bottle on the tray and put on your goggles.', 'A grown-up pours the hydrogen peroxide into the bottle.', 'Add the dish soap and a few drops of food coloring, and swirl gently.', 'In a cup, mix the yeast with the warm water for about 30 seconds.', 'Pour the yeast mix into the bottle and step back. Foam time!'],
    why: 'Hydrogen peroxide slowly breaks apart into water and oxygen. Yeast is a catalyst: it makes that happen super fast. All that oxygen gets trapped in the soap and turns into a mountain of foam. Touch the bottle: it feels warm, because this reaction gives off heat (an exothermic reaction).',
    safety: 'Goggles on. A grown-up handles the hydrogen peroxide. The foam is soap and water, but don’t put it in your mouth.',
    keywords: ['elephant toothpaste experiment', 'elephant toothpaste for kids', 'yeast hydrogen peroxide experiment'],
  },
  {
    slug: 'mentos-and-soda', id: 'uGI5l-10rLQ', title: 'The Ultimate Mentos Challenge', ytTitle: 'THE ULTIMATE Mentos Challenge - Coca-Cola vs. Pepsi! "Science With Violet"',
    date: '2024-01-11', seconds: 197, category: 'physics', emoji: '🥤', hd: true,
    blurb: 'Coca-Cola versus Pepsi: which soda makes the tallest geyser when the Mentos drop in?',
    time: '10 minutes', level: 'Easy', ages: '5+',
    materials: ['Two 2-liter bottles of soda (diet soda is less sticky)', 'A roll of Mentos mints for each bottle', 'A tube or a rolled-up paper to drop the mints all at once', 'An outdoor space and a tape measure'],
    steps: ['Go outside and stand the bottles on flat ground.', 'Open one bottle and load the Mentos into your tube.', 'Drop all the mints in at once and step back fast!', 'Measure how high the geyser went, then try the other soda.', 'Make a prediction first: which one will win?'],
    why: 'Soda is full of carbon dioxide gas that wants to escape. A Mentos looks smooth, but its surface is covered in tiny pits. Each pit is a spot where bubbles can form, so millions of bubbles appear at once and push the soda up and out in a giant fountain.',
    safety: 'Do it outside and stand back. Never put Mentos and soda in your mouth at the same time.',
    keywords: ['mentos and coke experiment', 'mentos soda geyser', 'coke vs pepsi mentos'],
  },
  {
    slug: 'diy-bottle-rocket', id: 'RXf1jV_-XW0', title: 'DIY Bottle Rocket', ytTitle: 'DIY Bottle Rocket',
    date: '2026-03-20', seconds: 42, category: 'physics', emoji: '🚀', hd: true, short: true,
    blurb: 'A plastic bottle, a bicycle pump and a little water become a real rocket.',
    time: '30 minutes', level: 'With a grown-up', ages: '6+',
    materials: ['An empty 2-liter plastic bottle', 'A cork or rubber stopper that fits the bottle tightly', 'A bicycle pump with a ball-inflating needle', 'Water', 'Cardboard and tape for fins', 'A big open space outside'],
    steps: ['Tape three or four cardboard fins near the bottle’s opening (that end will point down).', 'Fill the bottle about one-third full of water.', 'A grown-up pushes the pump needle all the way through the cork, then pushes the cork tightly into the bottle.', 'Stand the rocket on its fins, pointing up, away from people.', 'Pump air in and stand back. When the pressure gets big enough, WHOOSH!'],
    why: 'Pumping squeezes more and more air into the bottle, building up pressure. When the cork pops, the air shoves the water down and out. Newton’s third law says every push has an equal push back, so the water goes down and the rocket goes up!',
    safety: 'Only outside, with a grown-up, and never point the rocket at anyone. Wear goggles.',
    keywords: ['diy bottle rocket', 'water bottle rocket for kids', 'bike pump rocket'],
  },
  {
    slug: 'how-to-make-slime', id: 'LYXpKJDECfc', title: 'How to Make Slime', ytTitle: 'How To Make Slime For Kids!',
    date: '2025-04-10', seconds: 300, category: 'chemistry', emoji: '🟢', hd: true,
    blurb: 'Stretchy, squishy, gooey slime, and the polymer science that makes it work.',
    time: '15 minutes', level: 'Easy', ages: '5+',
    materials: ['1/2 cup of clear or white school glue', '1/2 teaspoon of baking soda', '1 tablespoon of contact lens solution (it must contain boric acid)', 'Food coloring or glitter', 'A bowl and a spoon'],
    steps: ['Pour the glue into the bowl.', 'Stir in the baking soda and a few drops of color.', 'Add the contact lens solution and stir. Watch it start to clump!', 'When it pulls away from the bowl, knead it with your hands.', 'Too sticky? Add a few more drops of solution.'],
    why: 'Glue is made of long chain molecules called polymers that slide past each other. The boric acid in contact solution links those chains together, like tying spaghetti strands into a net. That net is your slime!',
    safety: 'Wash your hands after playing and keep slime away from your mouth and eyes.',
    keywords: ['how to make slime for kids', 'easy slime recipe', 'slime science'],
  },
  {
    slug: 'lava-lamp', id: 'm8aDGlZw_P4', title: 'Lava Lamp in a Jar', ytTitle: 'Lava Lamp Science Experiment for Kids',
    date: '2025-01-29', seconds: 156, category: 'chemistry', emoji: '🫧', hd: true,
    blurb: 'Colorful blobs float up and sink down, just like a real lava lamp. Only three ingredients!',
    time: '10 minutes', level: 'Super easy', ages: '4+',
    materials: ['A clear jar or tall glass', 'Vegetable oil', 'Water', 'Food coloring', 'A fizzing tablet (like Alka-Seltzer)'],
    steps: ['Fill the jar about one-quarter with water.', 'Pour in oil until the jar is almost full. Wait for it to settle on top.', 'Add a few drops of food coloring and watch them sink through the oil.', 'Break the fizzing tablet into pieces and drop one in.', 'Watch the lava blobs rise and fall! Add more pieces to keep it going.'],
    why: 'Oil is lighter (less dense) than water, so it floats on top, and the two never mix. The fizzing tablet makes carbon dioxide bubbles that carry blobs of colored water up through the oil. At the top the gas escapes, and the heavy water sinks back down.',
    safety: 'Fizzing tablets are medicine: a grown-up should keep them and never let little ones eat them.',
    keywords: ['lava lamp experiment for kids', 'homemade lava lamp', 'oil and water experiment'],
  },
  {
    slug: 'bouncing-bubbles', id: 'pVdilEj9d14', title: 'Bouncing Bubbles', ytTitle: 'Bouncing Bubbles! | Science with Violet',
    date: '2024-07-01', seconds: 138, category: 'chemistry', emoji: '🫧', hd: true,
    blurb: 'Bubbles that bounce off your hand instead of popping? Here’s the recipe.',
    time: '15 minutes + a night to rest', level: 'Easy', ages: '4+',
    materials: ['1 cup of water', '2 tablespoons of dish soap', '1 tablespoon of glycerin (or light corn syrup)', 'A bubble wand or straw', 'Cotton or wool gloves'],
    steps: ['Gently stir the water, dish soap and glycerin together. Try not to make foam.', 'Let the mix rest for a few hours, or overnight if you can.', 'Put on the gloves.', 'Blow a bubble and catch it on your gloved hand.', 'Bounce it gently, like a tiny ball!'],
    why: 'A bubble is a thin skin of soapy water. Glycerin makes that skin thicker and slows down how fast it dries out. Our skin has oils that pop bubbles, but soft gloves keep them away, so the bubble can bounce.',
    keywords: ['bouncing bubbles recipe', 'bubbles that bounce', 'glycerin bubbles'],
  },
  {
    slug: 'cloud-in-a-bottle', id: 'h4SofDP8j4s', title: 'Cloud in a Bottle', ytTitle: 'How to make a Cloud in a Bottle! | Science With Violet',
    date: '2024-11-10', seconds: 150, category: 'weather', emoji: '☁️', hd: true,
    blurb: 'Make a real cloud appear, and disappear, inside a plastic bottle.',
    time: '10 minutes', level: 'With a grown-up', ages: '6+',
    materials: ['A clear plastic bottle with a cap', 'A small splash of rubbing alcohol (a grown-up pours it)', 'Your hands, or a bike pump with a ball needle through the cap'],
    steps: ['A grown-up pours a small splash of rubbing alcohol into the bottle.', 'Close the cap and swirl it so the inside gets coated.', 'Squeeze the bottle really hard for a few seconds (or pump in some air).', 'Let go quickly (or pop the cap off). A cloud appears!', 'Squeeze again and watch the cloud disappear.'],
    why: 'Squeezing pushes the air molecules closer together and warms them up. When you let go, the air spreads out and cools down fast. The alcohol vapor can’t stay invisible in cool air, so it turns into tiny droplets: a cloud! Real clouds form the same way when air rises and cools.',
    safety: 'Rubbing alcohol is for grown-ups to handle. Keep it away from flames and don’t breathe it in.',
    keywords: ['cloud in a bottle experiment', 'how to make a cloud', 'weather experiment for kids'],
  },
  {
    slug: 'candle-under-water', id: 'qC5NzYn940w', title: 'Candle Under Water', ytTitle: 'Candle Under Water Experiment | Science With Violet',
    date: '2024-12-26', seconds: 121, category: 'physics', emoji: '🕯️', hd: true,
    blurb: 'Can a candle keep burning under water? Trap some air and find out!',
    time: '10 minutes', level: 'With a grown-up', ages: '6+',
    materials: ['A big bowl of water', 'A small tea light candle', 'A clear drinking glass', 'Matches or a lighter (grown-ups only)'],
    steps: ['Float the tea light on the water.', 'A grown-up lights the candle.', 'Turn the glass upside down over the candle.', 'Slowly push the glass straight down into the water.', 'Watch: the candle goes down too, and keeps burning in its bubble of air!'],
    why: 'The glass is full of air, and air takes up space. When you push the glass down, the water can’t get in because the air is in the way, so the candle stays dry in its air pocket. It burns until it uses up the oxygen in the glass.',
    safety: 'Fire! A grown-up lights and watches the candle the whole time.',
    keywords: ['candle under water experiment', 'air pressure experiment for kids'],
  },
  {
    slug: 'rainbow-rain', id: 'oewzSMshHqI', title: 'Rainbow Rain', ytTitle: 'Rainbow Rain Science Experiment | Science With Violet',
    date: '2024-12-25', seconds: 124, category: 'weather', emoji: '🌈', hd: true,
    blurb: 'Make a colorful storm in a jar with water, oil and food coloring.',
    time: '10 minutes', level: 'Super easy', ages: '3+',
    materials: ['A tall clear jar of water', 'A small cup with 2 tablespoons of oil', 'Several colors of food coloring', 'A fork'],
    steps: ['Fill the jar almost to the top with water.', 'Add a few drops of each food color into the small cup of oil.', 'Stir the oil gently with the fork to break the color into tiny drops.', 'Pour the oil onto the water in the jar.', 'Watch the colors rain down, one drop at a time!'],
    why: 'Food coloring mixes with water but not with oil, so the color drops sit inside the oil, which floats on top. One by one they sink through the oil, reach the water, and burst into colorful streaks, like rain falling from a cloud.',
    keywords: ['rainbow rain experiment', 'fireworks in a jar', 'oil and water rainbow'],
  },
  {
    slug: 'exploding-ninja-stars', id: 'A44qMpa_GD0', title: 'Exploding Ninja Stars', ytTitle: 'Make Exploding Ninja Stars With Popsicle Sticks',
    date: '2025-02-21', seconds: 79, category: 'physics', emoji: '⭐', hd: true,
    blurb: 'Weave popsicle sticks into a star, toss it, and BOOM, it bursts apart!',
    time: '10 minutes', level: 'Easy', ages: '6+',
    materials: ['4 jumbo popsicle sticks (craft sticks)', 'Markers to decorate'],
    steps: ['Decorate your sticks.', 'Cross two sticks into an X.', 'Weave the third stick over and under so it holds the X together.', 'Add the fourth stick to lock the star. You’ll feel the sticks bending and pushing.', 'Toss it onto the floor and watch it explode apart!'],
    why: 'When you weave the sticks, you bend them. A bent stick stores energy (potential energy), like a stretched spring. When the star lands, one stick slips, and all that stored energy is released at once as motion (kinetic energy). Pop!',
    safety: 'Throw it at the ground, never at people, and wear goggles if you like.',
    keywords: ['popsicle stick ninja star', 'exploding popsicle sticks', 'potential energy experiment'],
  },
  {
    slug: 'magic-sand', id: 'bL4PsUs_59A', title: 'Sand That Never Gets Wet', ytTitle: 'This Sand Never Gets Wet! | Science With Violet',
    date: '2025-10-27', seconds: 67, category: 'chemistry', emoji: '🏖️', hd: true, short: true,
    blurb: 'Pour it into water and pull it out completely dry. It’s Magic Sand!',
    time: '5 minutes', level: 'Super easy', ages: '4+',
    materials: ['Magic Sand (also sold as hydrophobic or space sand)', 'A clear cup of water', 'A spoon'],
    steps: ['Pour some Magic Sand into the water.', 'Look closely: it forms shiny tubes and blobs, with silver air around them.', 'Scoop it out with the spoon.', 'Touch it. It’s totally dry!'],
    why: 'Magic Sand is regular sand with a special coating that repels water. "Hydrophobic" means "scared of water." Water molecules stick to each other more than to the coating, so they pull away and the sand stays dry.',
    keywords: ['magic sand', 'hydrophobic sand experiment', 'sand that never gets wet'],
  },
  {
    slug: 'floating-egg', id: 'EBjxfgC9inc', title: 'The Floating Egg', ytTitle: 'Floating Egg',
    date: '', seconds: 59, category: 'physics', emoji: '🥚', hd: true, short: true,
    blurb: 'Make an egg sink, then make it float, using only water and salt.',
    time: '10 minutes', level: 'Super easy', ages: '4+',
    materials: ['2 tall glasses of water', 'An egg', 'Salt (about 6 tablespoons)', 'A spoon'],
    steps: ['Gently put the egg in plain water. It sinks!', 'In the second glass, stir in salt, one spoonful at a time, until it dissolves.', 'Gently put the egg in the salty water.', 'It floats! Try adding plain water slowly on top to make it hover in the middle.'],
    why: 'An egg is a little denser than plain water, so it sinks. Salt makes water heavier (denser) without making it bigger. Once the salty water is denser than the egg, it pushes up hard enough to make the egg float.',
    keywords: ['floating egg experiment', 'salt water egg', 'density experiment for kids'],
  },
  {
    slug: 'balloon-race', id: '6vcInPokjFU', title: 'Balloon Rocket Race', ytTitle: 'DIY Balloon Race #scienceexperiment',
    date: '', seconds: 57, category: 'physics', emoji: '🎈', hd: true, short: true,
    blurb: 'Race balloon rockets across the room on a string!',
    time: '15 minutes', level: 'Easy', ages: '4+',
    materials: ['Balloons', 'A long piece of string for each racer', 'Drinking straws', 'Tape'],
    steps: ['Thread a straw onto each string.', 'Tie the strings tight across the room, like racing lanes.', 'Blow up a balloon and pinch the end (don’t tie it).', 'Tape the balloon to the straw.', 'Ready, set, let go! Which balloon wins?'],
    why: 'Air rushes out of the back of the balloon, and the balloon is pushed forward: Newton’s third law again, just like a real rocket engine. Bigger balloons hold more air, so they push longer.',
    keywords: ['balloon rocket race', 'balloon rocket experiment', 'newtons third law for kids'],
  },
  {
    slug: 'golden-meteor-shower', id: 'IBUaaajjyno', title: 'Golden Meteor Shower', ytTitle: 'Golden Meteor Shower Experiment',
    date: '', seconds: 82, category: 'chemistry', emoji: '🌠', hd: false, short: true,
    blurb: 'A sparkling golden shower lights up Violet’s lab. Watch the episode!',
  },
  {
    slug: 'colorful-fountain', id: 'C7NMRaMq0OI', title: 'The Colorful Fountain', ytTitle: 'Colorful Fountain Experiment: "SCIENCE WITH VIOLET"',
    date: '2024-02-07', seconds: 613, category: 'chemistry', emoji: '⛲', hd: true,
    blurb: 'A full episode in the lab, exploring colors with a mesmerizing fountain of reactions.',
  },
  {
    slug: 'la-auto-show', id: 'HGDEQS5bz40', title: 'The LA Auto Show for Kids', ytTitle: 'The 2024 LA Auto Show for Kids: Science, Cars, and Fun! | Science With Violet',
    date: '2024-11-26', seconds: 142, category: 'field-trip', emoji: '🚗', hd: true,
    blurb: 'Violet explores the 2024 LA Auto Show and asks the experts big questions about electric cars.',
  },
  {
    slug: 'electrify-expo', id: 'esgfsp68SnU', title: 'Electrify Expo: Electric Cars', ytTitle: 'ELECTRIFY Electric Car Expo | Science With Violet',
    date: '2024-06-19', seconds: 62, category: 'field-trip', emoji: '⚡', hd: true,
    blurb: 'A field trip to the Electrify Expo to see how electric cars work and how fast they go.',
  },
  {
    slug: 'its-time-for-science', id: 'JJm0CvRy22o', title: 'It’s Time for Science!', ytTitle: 'Its Time For Science!',
    date: '2025-02-02', seconds: 4, category: 'show', emoji: '🔬', hd: true, short: true,
    blurb: 'The Science with Violet intro. Let’s go!',
  },
  {
    slug: 'violets-cool-science', id: '-NZR8D8Lcs8', title: 'Violet’s Cool Science', ytTitle: 'Violet\'s Cool Science for kids',
    date: '2025-01-27', seconds: 10, category: 'show', emoji: '😎', hd: true, short: true,
    blurb: 'A quick taste of the show.',
  },
];

export const thumb = (e: Pick<Experiment, 'id' | 'hd'>) => `https://i.ytimg.com/vi/${e.id}/${e.hd ? 'maxresdefault' : 'hqdefault'}.jpg`;
export const thumbSmall = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const embed = (id: string, autoplay = true) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${autoplay ? '&autoplay=1' : ''}`;
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}&list=${PLAYLIST_ID}`;
export const hasSteps = (e: Experiment) => !!e.steps?.length;
export const bySlug = (slug: string) => EXPERIMENTS.find((e) => e.slug === slug);
export const EPISODES = EXPERIMENTS.filter((e) => e.category !== 'show');
export const isoDuration = (s: number) => `PT${Math.floor(s / 60)}M${s % 60}S`;
