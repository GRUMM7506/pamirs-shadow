/* Тень Памира — офлайн-кэш, версия 87bad13481 */
const CACHE = 'pamir-87bad13481';
const FILES = ["./","./index.html","./assets/index-wTJOm5s7.js","./assets/amuletsview-CjaY0Jie.js","./assets/chaykhana-DAzZBtx6.js","./assets/dialog-8-DUtNuF.js","./assets/ending-DN9jSj00.js","./assets/mapview-Dkyr60DI.js","./assets/pause-_LzacVOT.js","./assets/photo-B2bzb25O.js","./assets/shop-C-AqhxtM.js","./favicon.png","./icon-192.png","./icon-512.png","./manifest.webmanifest"];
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
