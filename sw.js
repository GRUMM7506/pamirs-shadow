/* Тень Памира — офлайн-кэш, версия b6eed7bdc0 */
const CACHE = 'pamir-b6eed7bdc0';
const FILES = ["./","./index.html","./assets/index-DqBySuIw.js","./assets/amuletsview-yTI9tLwA.js","./assets/chaykhana-D_-SWD_y.js","./assets/dialog-DdlGR4IE.js","./assets/ending-CTEpB7To.js","./assets/mapview-DPQK9MV3.js","./assets/pause-CtvIE-Me.js","./assets/photo-B5tDZwoT.js","./assets/shop-CPcmTrU1.js","./favicon.png","./icon-192.png","./icon-512.png","./manifest.webmanifest"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        }).catch(() => caches.match('./index.html')),
    ),
  );
});
