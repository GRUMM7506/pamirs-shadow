import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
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

/**
 * Редактор игры — только у разработчика: страница `editor.html` живёт на сервере разработки
 * (`npm run editor`) и в сборку не попадает. Этот же сервер сохраняет набор правок в `src/mod/game.json`.
 * Писать можно только с этого компьютера и только со страницы самого редактора.
 */
function editorServer(): Plugin {
  // PAMIR_PACK_FILE — другой файл набора (тесты пишут во временный, а не в игру)
  const file = process.env.PAMIR_PACK_FILE ?? 'src/mod/game.json';
  const LOCAL = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
  return {
    name: 'pamir-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__editor/pack', (req, res) => {
        const origin = req.headers.origin;
        const own = !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
        if (!LOCAL.has(req.socket.remoteAddress ?? '') || !own || req.headers['x-pamir-editor'] !== '1') {
          res.statusCode = 403;
          return res.end('Редактор работает только на этом компьютере.');
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        if (req.method === 'GET') {
          try {
            return res.end(readFileSync(file));
          } catch {
            return res.end('null');
          }
        }
        if (req.method !== 'PUT') {
          res.statusCode = 405;
          return res.end('{}');
        }
        let body = '';
        req.setEncoding('utf8');
        req.on('data', (c: string) => (body += c));
        req.on('end', () => {
          try {
            const pack = JSON.parse(body) as { format?: unknown };
            if (typeof pack !== 'object' || pack === null || typeof pack.format !== 'number') throw new Error('не набор');
            writeFileSync(file, JSON.stringify(pack, null, 2) + '\n');
            res.end(JSON.stringify({ ok: true, file }));
          } catch (e) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: String(e) }));
          }
        });
      });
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
  plugins: [serviceWorker(), editorServer()],
  define: {
    __VERSION__: JSON.stringify(pkgVersion()),
    __COMMIT__: JSON.stringify(commit()),
  },
  // в сборку идёт только игра: редактор (`editor.html`) — страница сервера разработки
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 3000 },
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
});
