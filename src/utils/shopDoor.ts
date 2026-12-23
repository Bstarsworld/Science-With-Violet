// The rules for shop doors, shared by the town scene and scripts/test-shop-exits.mjs (plain math, no 3D engine).
type V3 = { x: number; y: number; z: number };

/** Are you walking toward this building? A door only takes you in when you face it: backing up against a shop,
 *  walking away from it or strolling past it never does. (n: where you stand, f: which way you walk, c: the building) */
export function facingShop(n: V3, f: V3, c: V3): boolean {
  const k = c.x * n.x + c.y * n.y + c.z * n.z; // (flatten "toward the building" onto the ground you stand on)
  const x = c.x - n.x * k, y = c.y - n.y * k, z = c.z - n.z * k, l = Math.hypot(x, y, z);
  return l > 1e-6 && (x * f.x + y * f.y + z * f.z) / l > 0.5; // within 60° of straight at it
}

/** You walk out of a shop by holding the stick down, but outside "down" means backing up, straight into the shop.
 *  So a stick that's still held down on the way out does nothing until it's let go or pushed another way. */
export const stillHeldDown = (fwd: number) => fwd < -0.05;

/** After you come out of a shop, no door opens by itself until you've walked this far from where you came out
 *  (streets in the small cities are so narrow that a turn puts you at a door). The "Go in" button always works. */
export const CLEAR_OF_SHOP = 2.5;
