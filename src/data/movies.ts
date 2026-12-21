// The movie theaters on Earth show one silly short movie a day (a new one every day), for 5 Science Coins.
// Each movie is a few scenes of emoji actors doing something goofy, with a science fact at the end.
export type Anim = 'bounce' | 'zoom' | 'spin' | 'slide' | 'wobble' | 'float' | 'shake' | 'grow' | 'fly';
export type Scene = { cast: string; say: string; anim: Anim; bg: string };
export type Movie = { id: string; title: string; poster: string; kind: string; scenes: Scene[]; fact: string };

export const TICKET = 5;

export const MOVIES: Movie[] = [
  { id: 'moon-cheese', title: 'The Moon Is NOT Cheese', poster: '🧀', kind: 'Comedy', fact: 'The Moon is made of rock, not cheese! Apollo astronauts brought back 382 kg of it.', scenes: [
    { cast: '🐭🚀', say: 'Squeaky the mouse builds a rocket…', anim: 'shake', bg: 'from-[#1d1145] to-[#3a2a8a]' },
    { cast: '🐭🌕', say: '…and flies to the Moon for a cheese snack!', anim: 'fly', bg: 'from-[#0b0726] to-[#2a1166]' },
    { cast: '🐭🪨😮', say: 'Wait. It’s just ROCKS?!', anim: 'zoom', bg: 'from-[#2a2a3a] to-[#55556a]' },
    { cast: '🐭🧀🏡', say: 'Squeaky flies home. The best cheese is on Earth.', anim: 'bounce', bg: 'from-[#46c2ff] to-[#7bdc5a]' },
  ] },
  { id: 'slime-planet', title: 'Attack of the Friendly Slime', poster: '🟢', kind: 'Monster Movie', fact: 'Real slime is a polymer: long chains of molecules that tangle together, so it’s gooey and stretchy.', scenes: [
    { cast: '🟢', say: 'A blob of slime escapes the lab!', anim: 'wobble', bg: 'from-[#0f3a2a] to-[#1f7a4a]' },
    { cast: '😱🏃🟢', say: 'Everyone runs away screaming…', anim: 'slide', bg: 'from-[#1f5fd6] to-[#46c2ff]' },
    { cast: '🟢🤗', say: '…but it only wants a HUG!', anim: 'grow', bg: 'from-[#ff9ad0] to-[#ffd6e8]' },
    { cast: '🟢❤️🧒', say: 'Best friends forever. Squish!', anim: 'bounce', bg: 'from-[#7bdc5a] to-[#ffe680]' },
  ] },
  { id: 'dino-dance', title: 'Dino Disco 3000', poster: '🦖', kind: 'Musical', fact: 'Birds are living dinosaurs! A chicken is a distant cousin of T. rex.', scenes: [
    { cast: '🦖🎧', say: 'T. rex finds headphones in a time machine.', anim: 'shake', bg: 'from-[#7c4dff] to-[#ff5fa2]' },
    { cast: '🦖🪩', say: 'DISCO TIME!', anim: 'spin', bg: 'from-[#ff5fa2] to-[#ffd23f]' },
    { cast: '🦕🦖🦤', say: 'All the dinosaurs join the dance floor.', anim: 'bounce', bg: 'from-[#22183a] to-[#7c4dff]' },
    { cast: '🐔🎶', say: '66 million years later… a chicken still has the moves.', anim: 'wobble', bg: 'from-[#ffd23f] to-[#ff9a3d]' },
  ] },
  { id: 'comet-race', title: 'Comet Kart Grand Prix', poster: '☄️', kind: 'Action', fact: 'Comets are dirty snowballs. When they get close to the Sun, the ice turns to gas and makes a long tail.', scenes: [
    { cast: '🏎️☄️🏎️', say: 'The fastest race in the galaxy is about to begin!', anim: 'shake', bg: 'from-[#0b0726] to-[#1f5fd6]' },
    { cast: '☄️💨', say: 'The comet zooms ahead with its sparkly tail!', anim: 'fly', bg: 'from-[#1d1145] to-[#46c2ff]' },
    { cast: '☀️😎☄️', say: 'Too close to the Sun… its ice starts to melt!', anim: 'zoom', bg: 'from-[#ff9a3d] to-[#ffd23f]' },
    { cast: '🐢🏆', say: 'The turtle wins. Slow and steady!', anim: 'bounce', bg: 'from-[#7bdc5a] to-[#3ee0b5]' },
  ] },
  { id: 'robot-chef', title: 'Robo-Chef Disaster', poster: '🤖', kind: 'Comedy', fact: 'Robots follow instructions exactly, so programmers have to be very careful what they tell them!', scenes: [
    { cast: '🤖🍳', say: 'Robo-Chef: “I will make ONE pancake.”', anim: 'bounce', bg: 'from-[#fff1dc] to-[#ffd23f]' },
    { cast: '🥞🥞🥞🥞', say: 'Oops. It made one THOUSAND pancakes.', anim: 'grow', bg: 'from-[#ffd23f] to-[#ff9a3d]' },
    { cast: '🥞🏔️😵', say: 'Pancake mountain fills the kitchen!', anim: 'shake', bg: 'from-[#ff9a3d] to-[#ff5f5f]' },
    { cast: '🧒🍯🥞', say: 'Good thing everyone was hungry. Syrup party!', anim: 'wobble', bg: 'from-[#ff9ad0] to-[#ffe680]' },
  ] },
  { id: 'octopus-spy', title: 'Agent Octo', poster: '🐙', kind: 'Spy Movie', fact: 'An octopus has three hearts and can change color in less than a second to hide.', scenes: [
    { cast: '🐙🕶️', say: 'Agent Octo has a secret mission.', anim: 'slide', bg: 'from-[#0b2a4a] to-[#1f5fd6]' },
    { cast: '🪸🐙', say: 'Camouflage mode: she turns the color of coral!', anim: 'wobble', bg: 'from-[#ff7a3d] to-[#ff9ad0]' },
    { cast: '🦈❓', say: 'The shark can’t find her anywhere.', anim: 'shake', bg: 'from-[#1f5fd6] to-[#46c2ff]' },
    { cast: '🐙💎🎉', say: 'Mission complete. Eight high-fives!', anim: 'spin', bg: 'from-[#3ee0b5] to-[#46c2ff]' },
  ] },
  { id: 'cat-astronaut', title: 'Captain Whiskers in Space', poster: '🐱', kind: 'Adventure', fact: 'In space, astronauts float because they’re falling around Earth along with their spaceship.', scenes: [
    { cast: '🐱🧑‍🚀', say: 'Captain Whiskers joins the space station crew.', anim: 'float', bg: 'from-[#0b0726] to-[#2a1166]' },
    { cast: '🐱🧶', say: 'The yarn ball floats away in zero gravity!', anim: 'fly', bg: 'from-[#1d1145] to-[#7c4dff]' },
    { cast: '🐱🔄', say: 'Whiskers does a triple backflip chasing it.', anim: 'spin', bg: 'from-[#7c4dff] to-[#46c2ff]' },
    { cast: '🐱😴🌍', say: 'Nap time, with the best view in the universe.', anim: 'float', bg: 'from-[#2a1166] to-[#46c2ff]' },
  ] },
  { id: 'volcano-pizza', title: 'The Volcano Pizza Party', poster: '🌋', kind: 'Comedy', fact: 'Lava can be hotter than 1,100 °C. That’s about 4 times hotter than a pizza oven!', scenes: [
    { cast: '🌋🍕', say: 'Grandma Volcano is hungry for pizza.', anim: 'bounce', bg: 'from-[#5a2a12] to-[#e8452c]' },
    { cast: '🍕🔥', say: 'She bakes it with her own lava. Too hot!', anim: 'shake', bg: 'from-[#e8452c] to-[#ff9a3d]' },
    { cast: '🍕⚫', say: 'Extra crispy. VERY extra crispy.', anim: 'zoom', bg: 'from-[#2a2a3a] to-[#5a2a12]' },
    { cast: '🌋🍦', say: 'New plan: ice cream volcano!', anim: 'grow', bg: 'from-[#ff9ad0] to-[#bfe8ff]' },
  ] },
  { id: 'cloud-lost', title: 'The Little Lost Cloud', poster: '☁️', kind: 'Drama', fact: 'Clouds are made of tiny drops of water or ice, so small and light they float in the air.', scenes: [
    { cast: '☁️😢', say: 'A little cloud gets lost from its family.', anim: 'float', bg: 'from-[#8fb8d8] to-[#c9ecff]' },
    { cast: '☁️🌧️', say: 'It cries so much it starts to rain.', anim: 'wobble', bg: 'from-[#5a7a9a] to-[#8fb8d8]' },
    { cast: '🌈☁️', say: 'Then the Sun comes out: a rainbow appears!', anim: 'grow', bg: 'from-[#46c2ff] to-[#ffe680]' },
    { cast: '☁️☁️☁️❤️', say: 'Its family sees the rainbow and floats over. Home!', anim: 'bounce', bg: 'from-[#c9ecff] to-[#ffffff]' },
  ] },
  { id: 'bee-team', title: 'Bee Team Go!', poster: '🐝', kind: 'Action', fact: 'Honeybees dance to tell each other where the best flowers are!', scenes: [
    { cast: '🐝🐝🐝', say: 'The Bee Team needs nectar for the hive.', anim: 'fly', bg: 'from-[#ffd23f] to-[#ff9a3d]' },
    { cast: '🐝💃', say: 'Scout Bee does a wiggle dance to show the way.', anim: 'wobble', bg: 'from-[#ffe680] to-[#ffd23f]' },
    { cast: '🌻🌻🐝', say: 'A field of sunflowers! Jackpot!', anim: 'zoom', bg: 'from-[#7bdc5a] to-[#ffe680]' },
    { cast: '🍯🎉', say: 'Honey for everyone!', anim: 'bounce', bg: 'from-[#ff9a3d] to-[#ffd23f]' },
  ] },
  { id: 'penguin-surf', title: 'Surf’s Up, Penguin!', poster: '🐧', kind: 'Sports', fact: 'Penguins can’t fly in the air, but they “fly” underwater at up to 35 km/h.', scenes: [
    { cast: '🐧🏄', say: 'Pip the penguin wants to learn to surf.', anim: 'bounce', bg: 'from-[#bfe8ff] to-[#46c2ff]' },
    { cast: '🌊🐧', say: 'Wipeout! Splash!', anim: 'spin', bg: 'from-[#1f5fd6] to-[#46c2ff]' },
    { cast: '🐧💨🌊', say: 'Underwater, Pip zooms like a rocket!', anim: 'slide', bg: 'from-[#0b2a4a] to-[#1f5fd6]' },
    { cast: '🐧🏆', say: 'Champion of the Penguin Surf Cup!', anim: 'grow', bg: 'from-[#ffd23f] to-[#bfe8ff]' },
  ] },
  { id: 'alien-school', title: 'Blip Goes to School', poster: '👽', kind: 'Comedy', fact: 'Scientists use giant radio telescopes to listen for signals from other worlds.', scenes: [
    { cast: '👽🛸', say: 'Blip the alien lands at an Earth school.', anim: 'fly', bg: 'from-[#0b0726] to-[#7bdc5a]' },
    { cast: '👽📚❓', say: '“What is a… homework?”', anim: 'wobble', bg: 'from-[#ffe680] to-[#fff1dc]' },
    { cast: '👽⚽😂', say: 'Blip plays soccer with all four arms!', anim: 'bounce', bg: 'from-[#7bdc5a] to-[#46c2ff]' },
    { cast: '👽❤️🧒🧒', say: 'Best first day ever. See you tomorrow!', anim: 'grow', bg: 'from-[#ff9ad0] to-[#c9b3ff]' },
  ] },
  { id: 'snowman-summer', title: 'Frosty’s Summer Vacation', poster: '⛄', kind: 'Comedy', fact: 'Ice melts at 0 °C. Under a sunny sky, a snowman doesn’t last long!', scenes: [
    { cast: '⛄🧳', say: 'Frosty the snowman goes on a beach trip.', anim: 'slide', bg: 'from-[#bfe8ff] to-[#ffe680]' },
    { cast: '⛄☀️😰', say: 'Uh oh. It’s 35 °C!', anim: 'shake', bg: 'from-[#ffd23f] to-[#ff9a3d]' },
    { cast: '💧🥕', say: 'Frosty is now a puddle and a carrot.', anim: 'zoom', bg: 'from-[#46c2ff] to-[#bfe8ff]' },
    { cast: '🧊⛄😎', say: 'A trip to the freezer, and he’s back. Cool!', anim: 'bounce', bg: 'from-[#bfe8ff] to-[#ffffff]' },
  ] },
  { id: 'tiny-tardigrade', title: 'Tardi: The Toughest Bear', poster: '🐻', kind: 'Adventure', fact: 'Tardigrades are tiny animals that survived a trip to outer space!', scenes: [
    { cast: '🐻🔬', say: 'Meet Tardi, a water bear smaller than a grain of sand.', anim: 'zoom', bg: 'from-[#ffd6e8] to-[#bfe8ff]' },
    { cast: '🐻🥶', say: 'Freezing cold? No problem.', anim: 'shake', bg: 'from-[#bfe8ff] to-[#46c2ff]' },
    { cast: '🐻🚀🌌', say: 'Outer space? Still no problem!', anim: 'float', bg: 'from-[#0b0726] to-[#2a1166]' },
    { cast: '🐻💪', say: 'The toughest animal on Earth. Tiny but mighty!', anim: 'grow', bg: 'from-[#ff9ad0] to-[#ffd23f]' },
  ] },
];

/** today's movie (the same for everyone, and a new one every day) */
export function movieOf(date = new Date()): Movie {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return MOVIES[((day % MOVIES.length) + MOVIES.length) % MOVIES.length];
}
