// Eerst het netwerk (zodat updates meteen verschijnen), anders de bewaarde versie.
const CACHE = 'coach-2';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'js/app.js', 'js/logic.js', 'js/data.js', 'js/draw.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    if (!hit) return net;
    net.catch(() => {});
    // Trage verbinding (fitnesszaal): na 2 seconden de bewaarde versie tonen.
    return Promise.race([net.catch(() => hit), new Promise((r) => setTimeout(() => r(hit), 2000))]);
  })());
});
