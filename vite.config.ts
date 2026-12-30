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
    generateBundle: { order: 'post', handler(_opts, bundle) {
      const files = new Set<string>();
      for (const f of Object.keys(bundle)) files.add('./' + f);
      for (const f of publicFiles()) files.add('./' + f);
      files.delete('./sw.js');
      files.delete('./index.html');
      files.delete('./repair.html'); // Страница восстановления всегда берётся из сети.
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
      h.update(readFileSync('index.html')); // HTML может измениться без смены имени JS.
      h.update(serviceWorker.toString());
      const version = h.digest('hex').slice(0, 10);
      const html = bundle['index.html'];
      if (html?.type !== 'asset' || typeof html.source !== 'string' || !html.source.includes('</head>')) {
        throw new Error('Не найдена HTML-оболочка игры');
      }
      const stamp = '<meta name="pamir-cache" content="pamir-' + version + '">';
      html.source = html.source.replace('</head>', stamp + '</head>');
      const list = JSON.stringify([...files]);
      const entry = Object.values(bundle).find((f) => f.type === 'chunk' && f.isEntry)?.fileName;
      if (!entry) throw new Error('Не найден входной скрипт игры');
      const code = `/* Тень Памира — офлайн-кэш, версия ${version} */
const CACHE = 'pamir-${version}';
const BUILD_CACHE = /^pamir-[0-9a-f]{10}$/;
const FILES = ${list};
const ENTRY = ${JSON.stringify('./' + entry)};
const STAMP = '<meta name="pamir-cache" content="' + CACHE + '">';
// Новая версия скачивается и ждёт: включает её кнопка «Обновить игру» (сообщение 'skip').
// Исключение — смена самой первой сборки, где кнопки ещё не было (нет метки MARK): там включаемся сразу.
const MARK = 'pamir-updates-v1';
const scoped = (path) => new URL(path, self.registration.scope).href;
const known = new Set(FILES.map(scoped));
const SHELL = scoped('./index.html');
const ROOT = scoped('./');
const REPAIR = scoped('./repair.html');
// Cloudflare Pages redirects repair.html to the extensionless canonical URL.
const REPAIR_PATHS = new Set([REPAIR, scoped('./repair')]);
const type = (r) => (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
const assetTypes = { js: /(?:java|ecma)script$/, css: new RegExp('^text/css$'), png: new RegExp('^image/png$') };
function isAsset(response, url) {
  const check = assetTypes[new URL(url).pathname.split('.').pop()];
  return response.ok && (!check || check.test(type(response)));
}
async function isShell(response) {
  if (!response.ok || response.redirected || type(response) !== 'text/html') return false;
  const text = await response.clone().text();
  return text.includes(STAMP) && text.includes('src="' + ENTRY + '"');
}
async function fillCache() {
  // На Pages свежий worker может прийти раньше окончания кэша старой HTML-страницы.
  // Скачиваем оболочку именно для этой сборки, иначе установка должна остаться повторяемой.
  // Запрашиваем корень: Cloudflare перенаправляет index.html на /, а браузер запрещает
  // отдавать такой перенаправленный ответ из кэша на навигацию.
  const shell = await fetch(ROOT + '?build=' + CACHE, { cache: 'no-store', redirect: 'error' });
  if (!(await isShell(shell))) {
    throw new Error('Game shell does not match the worker');
  }
  const cache = await caches.open(CACHE);
  // CDN иногда отвечает HTML с кодом 200 на отсутствующий JS. Это не готовая сборка.
  await Promise.all([...known].map(async (url) => {
    const response = await fetch(url, { cache: 'reload' });
    if (!isAsset(response, url)) throw new Error('Unavailable game asset');
    await cache.put(url, response);
  }));
  await cache.put(SHELL, shell);
}
async function install() {
  await fillCache();
  if (!(await caches.has(MARK))) await self.skipWaiting();
}
self.addEventListener('install', (e) => e.waitUntil(install()));
self.addEventListener('message', (e) => {
  if (e.data === 'skip') e.waitUntil(self.skipWaiting());
  if (e.data === 'repair' && e.ports[0] && e.source && REPAIR_PATHS.has(e.source.url)) {
    const reply = e.ports[0];
    e.waitUntil(fillCache().then(() => reply.postMessage(true), () => reply.postMessage(false)));
  }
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
  const world = url.searchParams.get('world');
  // The recovery address carries only the edition, never a transfer, draft or direct-room parameter.
  const repair = world === 'classic' || world === 'expedition' || world === 'atlas' ? REPAIR + '#world=' + world : REPAIR;
  url.search = '';
  const path = url.href;
  if (REPAIR_PATHS.has(path)) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }));
    return;
  }
  if (e.request.mode === 'navigate' && (path === ROOT || path === SHELL)) {
    // Пока пользователь не применил обновление, оболочка и ассеты принадлежат одному worker.
    e.respondWith(caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(SHELL);
      if (hit && await isShell(hit)) return hit;
      const shell = await fetch(ROOT + '?build=' + CACHE, { cache: 'no-store', redirect: 'error' });
      if (await isShell(shell)) {
        await cache.put(SHELL, shell.clone()).catch(() => {});
        return shell;
      }
      return Response.redirect(repair, 302);
    }).catch(() => Response.redirect(repair, 302)));
    return;
  }
  if (!known.has(path)) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(path);
    if (hit && isAsset(hit, path)) return hit;
    const response = await fetch(path, { cache: 'reload' });
    if (isAsset(response, path)) {
      await cache.put(path, response.clone()).catch(() => {});
      return response;
    }
    return Response.error();
  }).catch(() => Response.error()));
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: code });
    } },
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
