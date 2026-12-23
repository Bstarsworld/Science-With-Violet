// The game's stores keep their saves in memory. When newer progress arrives from another device, this tells them to look again.
const reloads = new Map<string, () => void>();
export function onCloudSave(key: string, reload: () => void) { reloads.set(key, reload); }
export const reloadStore = (key: string) => reloads.get(key)?.();
