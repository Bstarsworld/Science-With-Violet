// Keeps the game's code on the device so return visits start right away (GitHub Pages only lets browsers
// cache files for 10 minutes). Only /assets/ files are cached: their names change whenever their contents
// change, so a cached copy is never out of date. Pages themselves always come fresh from the network.
const CACHE = 'swv-assets-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith('/assets/')) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok && (res.type === 'basic' || res.type === 'cors')) {
      await c.put(e.request, res.clone());
      const keys = await c.keys(); // old versions pile up after each update: keep the newest 300 files
      if (keys.length > 300) await Promise.all(keys.slice(0, keys.length - 300).map((k) => c.delete(k)));
    }
    return res;
  }));
});
