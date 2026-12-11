import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { assetRevision } from './tools/asset-revision';

/** Вложенные build-time PNG тоже нужны офлайн; директории в precache не добавляются. */
function publicFiles(dir = 'public', prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? publicFiles(`${dir}/${entry.name}`, `${prefix}${entry.name}/`) : [prefix + entry.name]).sort();
}

/**
 * Service worker для офлайна: после сборки генерируется sw.js со списком всех файлов
 * (бандл + public) и версией по хэшу содержимого. Ничего не скачивается.
 */
function serviceWorker(): Plugin {
  return {
    name: 'pamir-sw',
    apply: 'build',
    generateBundle(_opts, bundle) {
      const files = new Set<string>(['./', './index.html']);
      for (const f of Object.keys(bundle)) files.add('./' + f);
      for (const f of publicFiles()) files.add('./' + f);
      files.delete('./sw.js');
      const h = createHash('sha1');
      for (const [name, chunk] of Object.entries(bundle)) {
        h.update(name);
        h.update(chunk.type === 'chunk' ? chunk.code : typeof chunk.source === 'string' ? chunk.source : Buffer.from(chunk.source));
      }
      for (const name of publicFiles()) {
        if (name === 'sw.js') continue;
        h.update(name);
        h.update(readFileSync(`public/${name}`));
      }
      const version = h.digest('hex').slice(0, 10);
      const list = JSON.stringify([...files]);
      const code = `/* Тень Памира — офлайн-кэш, версия ${version} */
const CACHE = 'pamir-${version}';
const BUILD_CACHE = /^pamir-[0-9a-f]{10}$/;
const FILES = ${list};
// Новая версия скачивается и ждёт: включает её кнопка «Обновить игру» (сообщение 'skip').
// Исключение — смена самой первой сборки, где кнопки ещё не было (нет метки MARK): там включаемся сразу.
const MARK = 'pamir-updates-v1';
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => caches.has(MARK)).then((has) => {
      if (!has) return self.skipWaiting();
    }),
  );
});
self.addEventListener('message', (e) => {
  if (e.data === 'skip') self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.open(MARK)
      .then(() => caches.keys())
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && BUILD_CACHE.test(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Cache Storage общий для всего origin, а не только для области этого worker.
  if (!url.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const response = await fetch(e.request);
      if (response.ok) await cache.put(e.request, response.clone()).catch(() => {});
      return response;
    } catch {
      return cache.match('./index.html');
    }
  }));
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: code });
    },
  };
}

function pkgVersion(): string {
  return (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;
}
/** Короткий хэш коммита сборки — видно, какая версия стоит на телефоне. */
function commit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
}

export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
  define: {
    __VERSION__: JSON.stringify(pkgVersion()),
    __COMMIT__: JSON.stringify(commit()),
    __GFX_REVISION__: JSON.stringify(assetRevision()),
  },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 3000 },
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173, strictPort: true },
});
