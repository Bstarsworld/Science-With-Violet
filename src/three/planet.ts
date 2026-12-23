// How big the world you're on is. Earth is a big planet (room for oceans, a cross-country highway and roomy cities);
// every other world is a small one. The town around the landing pad is the same real size everywhere, so its angles
// (given in degrees on a small world) shrink on Earth: use town(degrees) for anything in the town.
import { TR_EARTH } from '../data/earth';

const SMALL = 26;
/** the radius of the world you're on (always read it live: it changes when you land somewhere else) */
export let TR = SMALL;
/** call this first whenever a world is shown */
export const setPlanet = (id: string) => { TR = id === 'earth' ? TR_EARTH : SMALL; };
/** a town angle (degrees on a small world) in radians on this world */
export const town = (deg: number) => ((deg * Math.PI) / 180) * (SMALL / TR);
/** a spot saved before Earth grew (or on another world's scale) isn't a real place any more */
export const goodSpot = (p: [number, number, number] | null | undefined) => !!p && Math.abs(Math.hypot(p[0], p[1], p[2]) - TR) < 8;
