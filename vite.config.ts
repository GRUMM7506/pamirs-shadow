import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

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
      for (const f of readdirSync('public')) files.add('./' + f);
      files.delete('./sw.js');
      const h = createHash('sha1');
      for (const [name, chunk] of Object.entries(bundle)) {
        h.update(name);
        h.update(chunk.type === 'chunk' ? chunk.code : typeof chunk.source === 'string' ? chunk.source : Buffer.from(chunk.source));
      }
      const version = h.digest('hex').slice(0, 10);
      const list = JSON.stringify([...files]);
      const code = `/* Тень Памира — офлайн-кэш, версия ${version} */
const CACHE = 'pamir-${version}';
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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== MARK).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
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
  },
  // две страницы: сама игра и редактор сюжета
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 3000, rollupOptions: { input: { main: 'index.html', editor: 'editor.html' } } },
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
});
