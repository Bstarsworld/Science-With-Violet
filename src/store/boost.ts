// A little speed boost from a snack at a city diner or gas station (just for fun: nobody ever gets hungry).
let until = 0, mult = 1;
/** zoom a bit faster for a few seconds */
export function boost(times: number, secs: number) { mult = times; until = performance.now() + secs * 1000; }
/** how much faster you go right now (1 = normal) */
export const boostNow = () => (performance.now() < until ? mult : 1);
/** seconds of boost left */
export const boostLeft = () => Math.max(0, Math.ceil((until - performance.now()) / 1000));
