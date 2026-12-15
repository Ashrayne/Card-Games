// Keeps the game on the device so it plays offline. The page and its small
// files come from the network when there is one (so an update shows at once)
// and from the saved copy when there isn't. The game itself, zsy-VERSION.wasm.gz,
// has the build in its name, so a saved copy is always the right one; older
// builds are cleared out when a new one takes over.
const VERSION = 'zsy-20261215104508';
const CACHE = 'zsy-game';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    const c = await caches.open(CACHE);
    for (const r of await c.keys()) {
      if (r.url.endsWith('.wasm.gz') && !r.url.includes(VERSION)) await c.delete(r);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (url.pathname.endsWith('.wasm.gz')) {
      const hit = await c.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) e.waitUntil(c.put(e.request, res.clone()).catch(() => {})); // a full store must not stop the game loading
      return res;
    }
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) e.waitUntil(c.put(e.request, res.clone()).catch(() => {})); // a full store must not stop the game loading
      return res;
    } catch (err) {
      const hit = await c.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
