// The Potion Lab: real kid-science ingredients and the reactions they make.
export type Ingredient = { id: string; name: string; emoji: string; color: string; note: string };

export const INGREDIENTS: Ingredient[] = [
  { id: 'water', name: 'Water', emoji: '💧', color: '#9fdcff', note: 'H₂O. The most important liquid on Earth.' },
  { id: 'vinegar', name: 'Vinegar', emoji: '🍶', color: '#fff2b3', note: 'A weak acid (acetic acid).' },
  { id: 'soda-ash', name: 'Baking Soda', emoji: '🧂', color: '#ffffff', note: 'A base (sodium bicarbonate).' },
  { id: 'soap', name: 'Dish Soap', emoji: '🧼', color: '#5fd0ff', note: 'Traps gas into bubbles and foam.' },
  { id: 'peroxide', name: 'Peroxide', emoji: '🧴', color: '#e8f7ff', note: 'Hydrogen peroxide (3%). Grown-ups only in real life!' },
  { id: 'yeast', name: 'Yeast', emoji: '🍞', color: '#d9a46a', note: 'A catalyst: it speeds reactions up.' },
  { id: 'cabbage', name: 'Cabbage Juice', emoji: '🥬', color: '#8a4dff', note: 'A pH indicator: it changes color!' },
  { id: 'lemon', name: 'Lemon Juice', emoji: '🍋', color: '#fff36b', note: 'An acid (citric acid).' },
  { id: 'oil', name: 'Oil', emoji: '🫒', color: '#ffd84d', note: 'Less dense than water. They never mix!' },
  { id: 'color', name: 'Food Coloring', emoji: '🎨', color: '#ff3d8b', note: 'Dissolves in water, not in oil.' },
  { id: 'soda', name: 'Soda Pop', emoji: '🥤', color: '#7a3b1f', note: 'Full of dissolved carbon dioxide gas.' },
  { id: 'mentos', name: 'Mentos', emoji: '🍬', color: '#ffffff', note: 'Bumpy surface = millions of bubble spots.' },
  { id: 'glue', name: 'School Glue', emoji: '🧴', color: '#f4f4f4', note: 'Long polymer chains.' },
  { id: 'contact', name: 'Contact Solution', emoji: '👁️', color: '#d7f3ff', note: 'Contains boric acid, a polymer linker.' },
  { id: 'tablet', name: 'Fizzy Tablet', emoji: '💊', color: '#f1f1ff', note: 'Makes CO₂ gas when wet.' },
  { id: 'tonic', name: 'Tonic Water', emoji: '🫙', color: '#eaf8ff', note: 'Has quinine, which glows under UV light.' },
];

export type FxKind = 'fizz' | 'foam' | 'tower' | 'geyser' | 'pink' | 'green' | 'lava' | 'rain' | 'slime' | 'glow' | 'bubbles' | 'rocket' | 'boom' | 'fizzle';

export type Reaction = {
  id: string; name: string; emoji: string; needs: string[]; fx: FxKind; color: string; uv?: boolean;
  text: string; hint: string; video?: string; // experiment slug
};

// checked from the most ingredients to the fewest; extra food coloring is always allowed
export const REACTIONS: Reaction[] = [
  { id: 'elephant', name: 'Elephant Toothpaste', emoji: '🐘', needs: ['peroxide', 'yeast', 'soap'], fx: 'tower', color: '#ff5fa2',
    text: 'The yeast is a catalyst: it splits hydrogen peroxide into water and oxygen super fast. The soap traps the oxygen into a giant tower of warm foam!',
    hint: 'Something that speeds reactions up, plus peroxide and soap…', video: 'elephant-toothpaste' },
  { id: 'slime', name: 'Stretchy Slime', emoji: '🟢', needs: ['glue', 'contact', 'soda-ash'], fx: 'slime', color: '#4cff7a',
    text: 'Glue is made of long polymer chains. Boric acid in the contact solution links them into a stretchy net: slime!',
    hint: 'Glue needs two helpers from the bathroom and kitchen…', video: 'how-to-make-slime' },
  { id: 'foam', name: 'Foam Volcano', emoji: '🌋', needs: ['vinegar', 'soda-ash', 'soap'], fx: 'foam', color: '#ff7a3d',
    text: 'Acid + base make carbon dioxide gas, and the soap catches the gas in bubbles, so it foams up and overflows like lava.',
    hint: 'The fizzy volcano, but foamier…' },
  { id: 'lava', name: 'Lava Lamp', emoji: '🫧', needs: ['water', 'oil', 'tablet'], fx: 'lava', color: '#ff3d8b',
    text: 'Oil floats on water. The fizzy tablet makes gas bubbles that carry blobs of water up through the oil, then they sink back down.',
    hint: 'Two liquids that never mix, plus something fizzy…', video: 'lava-lamp' },
  { id: 'rain', name: 'Rainbow Rain', emoji: '🌈', needs: ['water', 'oil', 'color'], fx: 'rain', color: '#46c2ff',
    text: 'Food coloring won’t mix with oil, so the drops sit in the oil, then sink one by one and burst into color in the water.',
    hint: 'Two liquids that never mix, plus some color…', video: 'rainbow-rain' },
  { id: 'fizz', name: 'Fizzy Volcano', emoji: '🫧', needs: ['vinegar', 'soda-ash'], fx: 'fizz', color: '#fff2b3',
    text: 'Vinegar is an acid and baking soda is a base. Together they make carbon dioxide gas: FIZZ!',
    hint: 'The most famous acid + base pair in the kitchen…' },
  { id: 'geyser', name: 'Soda Geyser', emoji: '🥤', needs: ['soda', 'mentos'], fx: 'geyser', color: '#7a3b1f',
    text: 'Mentos are covered in tiny pits where CO₂ bubbles form all at once and blast the soda up and out!',
    hint: 'A fizzy drink and a bumpy candy…', video: 'mentos-and-soda' },
  { id: 'pink', name: 'Pink Acid Potion', emoji: '🩷', needs: ['cabbage', 'lemon'], fx: 'pink', color: '#ff4fb8',
    text: 'Red cabbage juice is a pH indicator. Acids like lemon juice turn it pink!',
    hint: 'A color-changing juice meets something sour…' },
  { id: 'pink2', name: 'Pink Vinegar Potion', emoji: '💗', needs: ['cabbage', 'vinegar'], fx: 'pink', color: '#ff6fcf',
    text: 'Vinegar is an acid too, so cabbage juice turns pink. Scientists use indicators like this to test pH!',
    hint: 'A color-changing juice meets a salad acid…' },
  { id: 'green', name: 'Green Base Potion', emoji: '💚', needs: ['cabbage', 'soda-ash'], fx: 'green', color: '#2fe08a',
    text: 'Bases turn cabbage juice blue-green. Baking soda is a base!',
    hint: 'A color-changing juice meets a white powder…' },
  { id: 'bubbles', name: 'Bubble Brew', emoji: '🫧', needs: ['water', 'soap'], fx: 'bubbles', color: '#9fe8ff',
    text: 'Soap makes water stretchy, so it can hold air in a thin round skin: a bubble! Bubbles are round because a sphere holds the most air with the least skin.',
    hint: 'Just two things from the sink…', video: 'bouncing-bubbles' },
  { id: 'rocket', name: 'Fizz Rocket', emoji: '🚀', needs: ['water', 'tablet'], fx: 'rocket', color: '#e8f7ff',
    text: 'The tablet makes gas inside a closed container. The pressure builds and builds until… POP! The lid blasts off like a rocket.',
    hint: 'Water and something that fizzes in a closed flask…', video: 'diy-bottle-rocket' },
  { id: 'glow', name: 'Glow Potion', emoji: '✨', needs: ['tonic'], fx: 'glow', color: '#5ff5ff', uv: true,
    text: 'Tonic water has quinine in it. Under ultraviolet (UV) light, quinine glows bright blue!',
    hint: 'A fizzy drink from the grocery store… and a special light!' },
];

export function findReaction(mix: string[], uv: boolean): Reaction | null {
  const set = new Set(mix);
  const sorted = [...REACTIONS].sort((a, b) => b.needs.length - a.needs.length);
  for (const r of sorted) {
    if (r.uv && !uv) continue;
    if (!r.needs.every((n) => set.has(n))) continue;
    const extra = [...set].filter((x) => !r.needs.includes(x) && x !== 'color');
    if (extra.length === 0) return r;
  }
  return null;
}

export function blend(ids: string[]): string {
  if (!ids.length) return '#bfe9ff';
  let r = 0, g = 0, b = 0, w = 0;
  for (const id of ids) {
    const ing = INGREDIENTS.find((x) => x.id === id)!;
    const k = id === 'color' || id === 'cabbage' || id === 'soda' ? 2.5 : 1;
    const n = parseInt(ing.color.slice(1), 16);
    r += ((n >> 16) & 255) * k; g += ((n >> 8) & 255) * k; b += (n & 255) * k; w += k;
  }
  const h = (v: number) => Math.round(v / w).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}
