// Snacks at Earth's gas stations, diners and movie theaters, at space gas stations and at Starland Park.
// Nobody ever gets hungry in this game: a snack is just a treat that gives a short burst of speed and a food-science fact.
export type Snack = { id: string; name: string; emoji: string; price: number; zoom: number; secs: number; fact: string };
const s = (id: string, name: string, emoji: string, price: number, zoom: number, secs: number, fact: string): Snack => ({ id, name, emoji, price, zoom, secs, fact });
export const SNACKS: Record<'gas' | 'diner' | 'cinema' | 'space' | 'park', Snack[]> = {
  gas: [
    s('slushie', 'Blue Slushie', '🧊', 3, 1.4, 20, 'Slushies stay slushy because sugar lowers the temperature water freezes at.'),
    s('chips', 'Crunchy Chips', '🥔', 2, 1.25, 15, 'Chips crunch because frying pushes almost all the water out of the potato.'),
    s('gummies', 'Gummy Worms', '🪱', 3, 1.3, 20, 'Gummies are stretchy thanks to gelatin, a protein that makes a bouncy net.'),
    s('banana', 'Banana', '🍌', 2, 1.35, 20, 'Bananas are a little bit radioactive (totally safe!) because they have lots of potassium.'),
  ],
  diner: [
    s('burger', 'Big Burger', '🍔', 6, 1.5, 30, 'Searing meat turns it brown because of the Maillard reaction between sugars and proteins.'),
    s('pizza', 'Pizza Slice', '🍕', 5, 1.45, 25, 'Pizza cheese stretches because heat loosens the protein strands in it.'),
    s('fries', 'Curly Fries', '🍟', 4, 1.35, 25, 'Potatoes come from the Andes mountains in South America.'),
    s('shake', 'Rocket Milkshake', '🥤', 5, 1.6, 25, 'Blending traps tiny air bubbles in a milkshake, which makes it thick and frothy.'),
    s('noodles', 'Ramen Noodles', '🍜', 5, 1.45, 30, 'Ramen noodles are springy because of alkaline water called kansui.'),
  ],
  cinema: [
    s('popcorn', 'Popcorn', '🍿', 3, 1.35, 25, 'Popcorn pops because the water inside each kernel turns to steam and bursts it open!'),
    s('soda', 'Fizzy Soda', '🥤', 2, 1.3, 20, 'The fizz in soda is carbon dioxide gas squeezed into the drink.'),
    s('candy', 'Movie Candy', '🍬', 3, 1.3, 20, 'Hard candy is made by boiling sugar water until almost all the water is gone.'),
    s('nachos', 'Nachos', '🧀', 4, 1.4, 25, 'Melted cheese gets gooey because its fat and protein separate when heated.'),
  ],
  space: [
    s('astro-ice', 'Astronaut Ice Cream', '🍨', 4, 1.5, 25, 'Astronaut ice cream is freeze-dried: all the water is pulled out in a vacuum.'),
    s('tortilla', 'Space Tortilla', '🌯', 3, 1.4, 25, 'Astronauts eat tortillas instead of bread because they don’t make crumbs that float into machines.'),
    s('tang', 'Orange Drink Pouch', '🧃', 2, 1.3, 20, 'In space, drinks come in pouches with straws, because liquid would float away in blobs.'),
    s('star-gum', 'Comet Gum', '🫧', 2, 1.3, 20, 'Bubble gum bubbles hold together because gum is a stretchy polymer.'),
  ],
  park: [
    s('cotton', 'Cotton Candy', '🍭', 3, 1.4, 20, 'Cotton candy is spun sugar: melted sugar is flung through tiny holes and cools into threads.'),
    s('corndog', 'Corn Dog', '🌭', 4, 1.4, 25, 'Corn is a grass! Its seeds are the kernels we eat.'),
    s('icecream', 'Galaxy Ice Cream', '🍦', 3, 1.45, 25, 'Salt lowers the melting point of ice, which is how old-time ice cream makers froze cream.'),
    s('pretzel', 'Giant Pretzel', '🥨', 3, 1.35, 20, 'Pretzels get their shiny brown skin from a dip in a baking soda bath.'),
    s('lemonade', 'Pink Lemonade', '🍋', 2, 1.3, 20, 'Lemons taste sour because they’re full of citric acid.'),
  ],
};
