// Which saved things belong to a player, and which of them may leave the device.
export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;

const NAMES = ['progress', 'space', 'labs', 'bots', 'biz', 'fishing', 'ocean', 'park', 'passport', 'cities', 'coloring'];
export const SYNCED = NAMES.map((n) => `swv-${n}-v1`);
const ACT = /^swv-act-[a-z0-9-]{1,30}$/; // the mission you're on, one per world
export const isAct = (k: string) => ACT.test(k);
export const isSynced = (k: string) => SYNCED.includes(k) || isAct(k);

export const BASE_KEY = 'swv-cloud-base-v1'; // what the cloud had the last time we talked to it
/** These follow the player around on this device but are NEVER uploaded: photos, and everything about online play. */
export const DEVICE_ONLY = ['swv-photos-v1', 'swv-online-v1', 'swv-asked-v1', 'swv-gifts-v1', BASE_KEY];
export const isPlayers = (k: string) => isSynced(k) || DEVICE_ONLY.includes(k);

export const allKeys = (s: Store) => { const out: string[] = []; for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k) out.push(k); } return out; };
