// Keeps the game on the device so it plays offline. VERSION changes with every
// build, which makes the phone fetch the new files the next time it's online.
const VERSION = 'zsy-20261213173502';
const FILES = ['./', 'index.html', 'wasm_exec.js', 'manifest.webmanifest', 'icon180.png', 'icon192.png', 'icon512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // the game's own files come from the saved copy; anything else from the network
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok) c.put(e.request, res.clone()); // the game itself is kept on its first download
    return res;
  }));
});
