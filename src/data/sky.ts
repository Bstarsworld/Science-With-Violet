// Real constellations, stars and deep-sky objects painted on the far sky of the flight scene.
// Kids point their rocket at one and hold it there to "scan" it (a Space Explorer mission step).
// x/y are degrees on the sky (x to the right, y up), shaped like the real star patterns.
export type SkyStar = { x: number; y: number; mag: number; color?: string; name?: string };
export type SkyThing = {
  id: string; name: string; emoji: string;
  az: number; el: number; scale: number; // where it sits around you (degrees) and how big it's drawn
  stars: SkyStar[]; lines: [number, number][];
  fuzzy?: { w: number; h: number; color: string }; // a galaxy or glow instead of (or with) stars
  fact: string;
};

const BLUE = '#bfe0ff', WHITE = '#ffffff', RED = '#ff8a5c', GOLD = '#ffe08a';
export const SKY: SkyThing[] = [
  {
    id: 'orion', name: 'Orion the Hunter', emoji: '🏹', az: 30, el: 9, scale: 0.9,
    stars: [
      { x: -3.5, y: 7.4, mag: 1, color: RED, name: 'Betelgeuse' }, { x: 3.3, y: 6.3, mag: 0.7, color: BLUE, name: 'Bellatrix' },
      { x: -1.3, y: -1.9, mag: 0.75, color: BLUE, name: 'Alnitak' }, { x: 0, y: -1.2, mag: 0.75, color: BLUE, name: 'Alnilam' }, { x: 1.3, y: -0.3, mag: 0.7, color: BLUE, name: 'Mintaka' },
      { x: -2.5, y: -9.7, mag: 0.6, color: BLUE, name: 'Saiph' }, { x: 3.5, y: -8.2, mag: 1, color: BLUE, name: 'Rigel' },
    ],
    lines: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]],
    fact: 'Orion’s Belt is three stars in a row: Alnitak, Alnilam and Mintaka. Red Betelgeuse is his shoulder and blue Rigel is his foot.',
  },
  {
    id: 'sirius', name: 'Sirius, the Dog Star', emoji: '🐕', az: 2, el: 6, scale: 0.83,
    stars: [{ x: 0, y: 0, mag: 1.4, color: WHITE, name: 'Sirius' }, { x: -2, y: -3, mag: 0.5 }, { x: -4, y: -7, mag: 0.55 }, { x: -6, y: -8, mag: 0.5 }, { x: 2.5, y: -2.5, mag: 0.45 }],
    lines: [[0, 1], [1, 2], [2, 3], [0, 4]],
    fact: 'Sirius is the brightest star in our night sky. It’s in Canis Major, the Big Dog, about 8.6 light-years away.',
  },
  {
    id: 'pleiades', name: 'The Pleiades (Seven Sisters)', emoji: '✨', az: 62, el: 11, scale: 2.4,
    stars: [{ x: 0, y: 0, mag: 0.6, color: BLUE }, { x: 0.6, y: 0.3, mag: 0.5, color: BLUE }, { x: 1, y: -0.2, mag: 0.55, color: BLUE }, { x: -0.5, y: 0.4, mag: 0.45, color: BLUE }, { x: -0.3, y: -0.5, mag: 0.45, color: BLUE }, { x: 0.4, y: -0.6, mag: 0.4, color: BLUE }, { x: -0.9, y: -0.1, mag: 0.4, color: BLUE }],
    lines: [], fuzzy: { w: 3.2, h: 2.4, color: '#7fb4ff' },
    fact: 'The Pleiades is a cluster of young blue stars. It has hundreds of stars, but most people can spot 6 or 7 with just their eyes.',
  },
  {
    id: 'dipper', name: 'The Big Dipper', emoji: '🥄', az: 118, el: 10, scale: 0.68,
    stars: [{ x: 0, y: 0, mag: 0.8, name: 'Dubhe', color: GOLD }, { x: 0, y: -5.5, mag: 0.7, name: 'Merak' }, { x: -8, y: -6.5, mag: 0.65, name: 'Phecda' }, { x: -8.5, y: -1.5, mag: 0.5, name: 'Megrez' }, { x: -14, y: -1, mag: 0.75, name: 'Alioth' }, { x: -19, y: -1.5, mag: 0.7, name: 'Mizar' }, { x: -24.5, y: -5, mag: 0.7, name: 'Alkaid' }],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
    fact: 'The two stars at the end of the Big Dipper’s cup point straight to Polaris, the North Star.',
  },
  {
    id: 'polaris', name: 'Polaris, the North Star', emoji: '🧭', az: 150, el: 14, scale: 0.9,
    stars: [{ x: 0, y: 0, mag: 1.1, color: GOLD, name: 'Polaris' }, { x: -3, y: -2, mag: 0.4 }, { x: -5, y: -3.5, mag: 0.4 }, { x: -7, y: -3, mag: 0.45 }],
    lines: [[0, 1], [1, 2], [2, 3]],
    fact: 'Polaris sits almost right above Earth’s North Pole, so it barely moves all night. Sailors used it to find north for hundreds of years.',
  },
  {
    id: 'cassiopeia', name: 'Cassiopeia the Queen', emoji: '👑', az: 178, el: 11, scale: 0.9,
    stars: [{ x: -8, y: 1, mag: 0.7 }, { x: -4, y: -2.5, mag: 0.75 }, { x: 0, y: 0.5, mag: 0.8 }, { x: 4, y: -3, mag: 0.7 }, { x: 8, y: 0.5, mag: 0.65 }],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
    fact: 'Cassiopeia is shaped like a W (or an M, depending on the time of night). She’s on the other side of the North Star from the Big Dipper.',
  },
  {
    id: 'andromeda', name: 'The Andromeda Galaxy', emoji: '🌀', az: 205, el: 12, scale: 1.5,
    stars: [{ x: 0, y: 0, mag: 0.7, color: '#ffe8d0' }], lines: [], fuzzy: { w: 9, h: 3.2, color: '#c9b8ff' },
    fact: 'Andromeda is the nearest big galaxy to ours, about 2.5 million light-years away. The light you see left it 2.5 million years ago!',
  },
  {
    id: 'crux', name: 'The Southern Cross', emoji: '✝️', az: 250, el: 9, scale: 1.27,
    stars: [{ x: 0, y: -3, mag: 0.9, color: BLUE, name: 'Acrux' }, { x: 0, y: 3, mag: 0.8, color: RED, name: 'Gacrux' }, { x: 2.6, y: 0.6, mag: 0.8, color: BLUE, name: 'Mimosa' }, { x: -2.4, y: 0.9, mag: 0.6, color: BLUE }, { x: -1.2, y: -1, mag: 0.35 }],
    lines: [[0, 1], [2, 3]],
    fact: 'The Southern Cross is the smallest constellation, and you can only see it well from the southern half of Earth. It’s on the flags of Australia and New Zealand.',
  },
  {
    id: 'scorpius', name: 'Scorpius the Scorpion', emoji: '🦂', az: 288, el: 9, scale: 0.75,
    stars: [{ x: 3, y: 8, mag: 0.55 }, { x: 4.5, y: 5, mag: 0.6 }, { x: 4, y: 2, mag: 0.55 }, { x: 0, y: 2.5, mag: 0.5 }, { x: 0, y: 0, mag: 1.1, color: RED, name: 'Antares' }, { x: -1.5, y: -3, mag: 0.55 }, { x: -2, y: -7, mag: 0.55 }, { x: -1, y: -11, mag: 0.6 }, { x: 2, y: -13, mag: 0.6 }, { x: 4.5, y: -12, mag: 0.8, name: 'Shaula' }],
    lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]],
    fact: 'Antares, the Scorpion’s heart, is a red supergiant. Its name means “rival of Mars” because it glows red like Mars.',
  },
  {
    id: 'galcenter', name: 'The Heart of the Milky Way', emoji: '🕳️', az: 318, el: 8, scale: 1.5,
    stars: [{ x: 0, y: 0, mag: 0.9, color: '#fff2c0' }], lines: [], fuzzy: { w: 12, h: 4.5, color: '#ffcf8a' },
    fact: 'At the center of our galaxy is a supermassive black hole called Sagittarius A* (say “A-star”). It is about 4 million times heavier than our Sun.',
  },
];
export const skyById = (id: string) => SKY.find((s) => s.id === id);
