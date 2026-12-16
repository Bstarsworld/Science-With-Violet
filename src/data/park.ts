// Starland Park on Ceres: a theme park you build. Each ride costs Science Coins, brings guests, and earns
// coins over time. Every ride teaches a real bit of physics (facts checked against NASA, Britannica and
// basic physics).
export type RideId = 'ferris' | 'coaster' | 'drop' | 'spinner' | 'bumper' | 'carousel' | 'swing' | 'dome';
export type Ride = { id: RideId; name: string; emoji: string; price: number; income: number; guests: number; fact: string; ride: string };
export const RIDES: Ride[] = [
  { id: 'carousel', name: 'Planet Carousel', emoji: '🎠', price: 0, income: 2, guests: 6, ride: 'Round and round past all eight planets!', fact: 'On a merry-go-round, the outside seats go faster than the inside ones, even though they go around in the same time. They have a bigger circle to cover!' },
  { id: 'ferris', name: 'Big Wheel', emoji: '🎡', price: 60, income: 3, guests: 8, ride: 'Up high for the best view of the asteroid belt!', fact: 'The first Ferris wheel was built by George Ferris for the 1893 World’s Fair in Chicago. It was about 80 meters tall!' },
  { id: 'spinner', name: 'Orbit Spinner', emoji: '🌀', price: 90, income: 4, guests: 9, ride: 'Spin fast and feel yourself pushed outward!', fact: 'Astronauts train in giant spinning machines called centrifuges, so they get used to the strong push they feel during a rocket launch.' },
  { id: 'bumper', name: 'Bumper Rovers', emoji: '🚙', price: 80, income: 4, guests: 9, ride: 'Crash into the other rovers!', fact: 'When two bumper cars crash, both get pushed. That’s Newton’s third law: every push has an equal push back the other way.' },
  { id: 'swing', name: 'Gravity Swing', emoji: '⛵', price: 110, income: 5, guests: 10, ride: 'A giant swinging space ship. It swings super slowly here!', fact: 'How long a swing takes depends on gravity. Ceres has very weak gravity, so a swing takes about 6 times longer to go back and forth than on Earth!' },
  { id: 'drop', name: 'Low-G Drop Tower', emoji: '🗼', price: 140, income: 6, guests: 11, ride: 'Up to the top… and fall very, very slowly.', fact: 'On Earth, falling 50 meters takes about 3 seconds. On Ceres, where gravity is only about 3% of Earth’s, it would take almost 19 seconds!' },
  { id: 'dome', name: 'Star Dome', emoji: '🔭', price: 120, income: 5, guests: 10, ride: 'Lie back and watch the stars spin overhead.', fact: 'The first modern planetarium, which shows the night sky on a dome, was first shown in Germany in 1923.' },
  { id: 'coaster', name: 'Asteroid Loop Coaster', emoji: '🎢', price: 220, income: 9, guests: 15, ride: 'Hills, a loop and a dive through the asteroid belt!', fact: 'Roller coaster loops are shaped like a teardrop, not a circle. That keeps the push on riders gentle enough to be fun.' },
];
export const rideById = (id: string) => RIDES.find((r) => r.id === id);
export const SLOTS = 8;
export const BANK_CAP = 400; // the park's cash box fills up while you're away (up to this much)
export const PARK_FACTS = [
  'Ceres is the biggest object in the asteroid belt and the only dwarf planet there. It’s about 940 km across.',
  'NASA’s Dawn spacecraft visited Ceres from 2015 to 2018 and found bright salty spots in Occator crater.',
  'Ceres is so small that its gravity is only about 3% of Earth’s. You could jump really, really high!',
  'A day on Ceres lasts only about 9 hours.',
];
