// Halley's Comet: it loops around the Sun on a long, stretched orbit, zooming fast near the Sun
// and drifting slowly far away (Kepler's second law), and goes the opposite way round from the planets.
// Plain math, no 3D engine, so the space scene, the minimap and the big map all agree where it is.

/** closest to the Sun (inside Venus's path, like the real one) and farthest (out past Neptune) */
const Q_NEAR = 60, Q_FAR = 600;
const A = (Q_NEAR + Q_FAR) / 2, E = (Q_FAR - Q_NEAR) / (Q_FAR + Q_NEAR), B = A * Math.sqrt(1 - E * E);
/** one trip around, in game seconds (the real one takes about 76 years) */
export const HALLEY_PERIOD = 300;
const TILT = (-2 * Math.PI) / 180; // turned so it swoops past Earth (about 11 away), like the real one in 1910
const START = 0.9067; // it passes Earth about 35 seconds after the game opens

/** where the comet is at time t (seconds): [x, y, z] in the space map */
export function halleyAt(t: number): [number, number, number] {
  const M = ((t / HALLEY_PERIOD + START) % 1) * Math.PI * 2;
  let e = M + 0.85 * E * Math.sign(Math.sin(M)); // a good first guess for a stretched orbit, then solve Kepler's equation
  for (let i = 0; i < 10; i++) e -= (e - E * Math.sin(e) - M) / (1 - E * Math.cos(e));
  const px = A * (Math.cos(e) - E), py = -B * Math.sin(e); // minus: it goes round backwards
  return [px * Math.cos(TILT) - py * Math.sin(TILT), Math.sin(e) * 2.5, px * Math.sin(TILT) + py * Math.cos(TILT)];
}
/** the whole orbit as points (for drawing its path) */
export const halleyPath = (n = 120): [number, number][] =>
  Array.from({ length: n }, (_, i) => { const e = (i / n) * Math.PI * 2, px = A * (Math.cos(e) - E), py = -B * Math.sin(e); return [px * Math.cos(TILT) - py * Math.sin(TILT), px * Math.sin(TILT) + py * Math.cos(TILT)]; });
/** game time, the same clock everywhere */
export const halleyNow = () => performance.now() / 1000;

export const HALLEY = {
  name: "Halley's Comet",
  emoji: '☄️',
  facts: [
    "You found Halley's Comet! It comes back near the Sun about every 76 years. People last saw it in 1986, and it returns in 2061.",
    "A comet is a giant dirty snowball of ice, dust and rock. Halley's icy middle is about 15 km long!",
    "Near the Sun, the ice turns into gas and makes a glowing tail millions of kilometers long. The tail always points away from the Sun.",
    "Halley's Comet goes around the Sun backwards compared with the planets. Watch it zoom fast near the Sun and slow down far away!",
  ],
};
