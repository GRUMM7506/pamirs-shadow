/* Тень Памира — офлайн-кэш, версия 1f7c640192 */
const CACHE = 'pamir-1f7c640192';
const FILES = ["./","./index.html","./assets/index-q8mfkb0E.js","./assets/amuletsview-Binpv_2S.js","./assets/chaykhana-CLvetD6D.js","./assets/dialog-B6z1WP9i.js","./assets/ending-B4WidSXB.js","./assets/mapview-BuvVg9o4.js","./assets/pause-CFzov81r.js","./assets/photo-C58Zem5j.js","./assets/shop-Bvn9-7K5.js","./favicon.png","./icon-192.png","./icon-512.png","./manifest.webmanifest"];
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
