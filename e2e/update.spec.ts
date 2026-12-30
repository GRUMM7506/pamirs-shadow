import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

test.describe.configure({ mode: 'serial' });
test.use({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });

const PORT = Number(process.env.E2E_PORT ?? 4173) + 17;
const GAME = '/pamirs-shadow/';
const OLD_CACHE = 'pamir-0000000010';
const NEIGHBOR = '/developer-site/offline.txt';
const COLLISION = GAME + 'collision.txt';
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
let server: Server;
let released = false;
let staleShell = false;
let staleShellWithCurrentEntry = false;
let htmlInsteadOfScript = false;
let corruptOldCache = false;
let cleanRepairUrl = false;
let entry = '';
let oldEntry = '';
let currentCache = '';

test.beforeAll(async () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const sw = readFileSync('dist/sw.js', 'utf8');
  entry = html.match(/src="\.\/(assets\/[^"]+\.js)"/)?.[1] ?? '';
  currentCache = sw.match(/const CACHE = '(pamir-[0-9a-f]{10})'/)?.[1] ?? '';
  if (!entry || !currentCache || currentCache === OLD_CACHE) throw new Error('Нет разных версий сборки для проверки обновления');
  oldEntry = 'assets/index-old-fixture.js';
  const oldMarkup = html.replace(currentCache, OLD_CACHE).replace(entry, oldEntry).replace('<head>', '<head data-old-fixture>');
  const oldWorker = sw.replace(currentCache, OLD_CACHE).replaceAll(entry, oldEntry);
  const oldJs = readFileSync(join('dist', entry), 'utf8') + '\nwindow.__oldUpdateFixture = true;';

  const fixture = (path: string): string | Buffer | null => {
    if (path === NEIGHBOR) return 'developer site online';
    if (path === COLLISION) return 'game network';
    if (!path.startsWith(GAME)) return null;
    const file = path.slice(GAME.length) || 'index.html';
    if (cleanRepairUrl && file === 'repair') return readFileSync('dist/repair.html');
    if (file.includes('\\') || file.split('/').includes('..')) return null;
    if (file === oldEntry) return released ? null : oldJs;
    if (file === entry && htmlInsteadOfScript) return '<html>CDN fallback</html>';
    if ((!released || staleShell) && file === 'index.html') return staleShellWithCurrentEntry ? oldMarkup.replace(oldEntry, entry) : oldMarkup;
    if (!released && file === 'sw.js') {
      if (!corruptOldCache) return oldWorker;
      // Реальный браузер со старой cache-first схемой: оболочка живёт, JS потерян.
      return `
const CACHE = '${OLD_CACHE}';
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then(async (c) => {
  const r = await fetch('./index.html');
  await c.put('./', r);
  await c.put('./index.html', (await c.match('./')).clone());
  await self.skipWaiting();
})));
self.addEventListener('activate', (e) => e.waitUntil(caches.open('pamir-updates-v1').then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (!e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request)));
});`;
    }
    return readFileSync(join('dist', file));
  };
  server = createServer((req, res) => {
    try {
      const path = decodeURIComponent((req.url ?? '/').split('?')[0]!);
      if (cleanRepairUrl && path === GAME + 'repair.html') {
        res.writeHead(308, { location: GAME + 'repair', 'cache-control': 'no-store' }).end();
        return;
      }
      if (cleanRepairUrl && path === GAME + 'index.html') {
        const query = new URL(req.url ?? '/', 'http://localhost').search;
        res.writeHead(308, { location: GAME + query, 'cache-control': 'no-store' }).end();
        return;
      }
      const body = fixture(path);
      if (body === null) { res.writeHead(404).end(); return; }
      res.writeHead(200, {
        'content-type': htmlInsteadOfScript && path === GAME + entry ? 'text/html' : TYPES[path === GAME || cleanRepairUrl && path === GAME + 'repair' ? '.html' : extname(path)] ?? 'text/plain',
        'cache-control': 'no-store',
      }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((r) => server.listen(PORT, 'localhost', r));
});
test.beforeEach(() => { released = false; staleShell = false; staleShellWithCurrentEntry = false; htmlInsteadOfScript = false; corruptOldCache = false; cleanRepairUrl = false; });
test.afterAll(async () => {
  await new Promise<void>((r) => server.close(() => r()));
});

type W = { __oldUpdateFixture?: boolean; __dev: { checkUpdate(): Promise<string>; updateReady(): boolean }; __game: { scene: { mainItems(): string[]; mainPick(s: string): void; msg: string } } };

test('обновление меняет HTML и JS, сохраняет сейв и кэш соседнего сайта', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${PORT}${GAME}`);
  await page.waitForFunction(() => navigator.serviceWorker.controller && (window as unknown as Partial<W>).__dev, null, { timeout: 20000 });
  expect(await page.evaluate(() => (window as unknown as W).__dev.checkUpdate())).toBe('none');
  const save = JSON.stringify({ version: 3, room: 'v_camp', coins: 47, abilities: ['dash'] });
  await page.evaluate(async ({ save, neighbor, collision }) => {
    localStorage.setItem('pamir_shadow_slot_0', save);
    const flutter = await caches.open('flutter-app-cache');
    await flutter.put(neighbor, new Response('flutter offline'));
    await flutter.put(collision, new Response('wrong game response'));
    await caches.open('pamir-tools'); // Нерелизное имя, даже если похожий префикс.
  }, { save, neighbor: NEIGHBOR, collision: COLLISION });
  const old = () => page.evaluate(() => (window as unknown as W).__oldUpdateFixture === true);
  expect(await old()).toBe(true);

  released = true;
  expect(await page.evaluate(() => (window as unknown as W).__dev.checkUpdate())).toBe('ready');
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r?.waiting))).toBe(true);
  expect(await old()).toBe(true);
  await expect(page.locator('head[data-old-fixture]')).toHaveCount(1);
  const items = await page.evaluate(() => (window as unknown as W).__game.scene.mainItems());
  expect(items[0]).toBe('Обновить игру');

  const reload = page.waitForEvent('load', { timeout: 20000 });
  await page.evaluate(() => (window as unknown as W).__game.scene.mainPick('Обновить игру'));
  await reload;
  await page.waitForFunction(() => (window as unknown as Partial<W>).__dev);
  expect(await old()).toBe(false);
  await expect(page.locator('head[data-old-fixture]')).toHaveCount(0);
  await expect(page.locator('script[type=module]')).toHaveAttribute('src', './' + entry);
  const after = await page.evaluate(async ({ neighbor, collision, cacheName }) => {
    const reg = await navigator.serviceWorker.getRegistration();
    const keys = (await caches.keys()).sort();
    const game = await caches.open(cacheName);
    const sibling = await caches.open('flutter-app-cache');
    const stored = await sibling.match(neighbor);
    return {
      waiting: !!reg?.waiting, active: !!reg?.active, ready: (window as unknown as W).__dev.updateReady(),
      keys, neighbor: await stored?.text(), neighborNetwork: await fetch(neighbor).then((r) => r.text()),
      collisionNetwork: await fetch(collision).then((r) => r.text()),
      neighborInGameCache: !!(await game.match(neighbor)), save: localStorage.getItem('pamir_shadow_slot_0'),
    };
  }, { neighbor: NEIGHBOR, collision: COLLISION, cacheName: currentCache });
  expect(after).toEqual({
    waiting: false, active: true, ready: false,
    keys: [currentCache, 'pamir-updates-v1', 'flutter-app-cache', 'pamir-tools'].sort(),
    neighbor: 'flutter offline', neighborNetwork: 'developer site online',
    collisionNetwork: 'game network', neighborInGameCache: false, save,
  });

  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => (window as unknown as Partial<W>).__dev);
  expect(await old()).toBe(false);
  await expect(page.locator('script[type=module]')).toHaveAttribute('src', './' + entry);
  expect(await page.evaluate(() => localStorage.getItem('pamir_shadow_slot_0'))).toBe(save);
  expect(errors).toEqual([]);
});

test('устаревший HTML не устанавливается и не выдаётся за последнюю версию', async ({ page }) => {
  await page.goto(`http://localhost:${PORT}${GAME}`);
  await page.waitForFunction(() => navigator.serviceWorker.controller && (window as unknown as Partial<W>).__dev);
  released = true;
  staleShell = true;
  const check = () => page.evaluate(() => (window as unknown as W).__dev.checkUpdate());
  await page.evaluate(() => (window as unknown as W).__game.scene.mainPick('Проверить обновления'));
  await page.waitForFunction(() => (window as unknown as W).__game.scene.msg === 'Не удалось проверить. Попробуй ещё раз.');
  await expect(page.locator('head[data-old-fixture]')).toHaveCount(1);
  expect(await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)).toBe(false);
  staleShellWithCurrentEntry = true;
  expect(await check()).toBe('retry'); // Старый HTML может ссылаться на тот же JS после правки только оболочки.
  staleShell = false;
  expect(await check()).toBe('ready');
  const reload = page.waitForEvent('load');
  await page.evaluate(() => (window as unknown as W).__game.scene.mainPick('Обновить игру'));
  await reload;
  await expect(page.locator('script[type=module]')).toHaveAttribute('src', './' + entry);
});


test('HTML с кодом 200 вместо JS не активирует частичную сборку', async ({ page }) => {
  await page.goto(`http://localhost:${PORT}${GAME}`);
  await page.waitForFunction(() => navigator.serviceWorker.controller && (window as unknown as Partial<W>).__dev);
  released = true;
  htmlInsteadOfScript = true;
  const check = () => page.evaluate(() => (window as unknown as W).__dev.checkUpdate());
  expect(await check()).toBe('retry');
  await expect(page.locator('head[data-old-fixture]')).toHaveCount(1);
  expect(await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)).toBe(false);
  htmlInsteadOfScript = false;
  expect(await check()).toBe('ready');
});

test('страница восстановления обновляет даже не запускавшуюся игру без удаления сейва', async ({ page, context }) => {
  corruptOldCache = true;
  const url = `http://localhost:${PORT}${GAME}`;
  await page.goto(url);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('./sw.js');
    await navigator.serviceWorker.ready;
    localStorage.setItem('pamir_shadow_slot_0', 'original-slot');
    localStorage.setItem('pamir_shadow_settings', 'original-settings');
    await caches.open('flutter-app-cache');
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('pamir-repair-test', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('original').put('keep-me', 'data');
      req.onerror = reject;
      req.onsuccess = () => { req.result.close(); resolve(); };
    });
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  released = true;
  await page.reload();
  await expect(page.locator('#game-start')).toBeVisible();
  expect(await page.evaluate(() => !!(window as unknown as Partial<W>).__game)).toBe(false);
  await page.getByRole('link', { name: 'Восстановить загрузку' }).click();
  await page.getByRole('button', { name: 'Проверить и открыть игру' }).click();
  await page.waitForURL(url);
  await page.waitForFunction(() => (window as unknown as Partial<W>).__game);
  expect(await page.evaluate(async () => ({
    save: localStorage.getItem('pamir_shadow_slot_0'),
    settings: localStorage.getItem('pamir_shadow_settings'),
    other: await caches.has('flutter-app-cache'),
    db: await new Promise((resolve, reject) => {
      const req = indexedDB.open('pamir-repair-test', 1);
      req.onerror = reject;
      req.onsuccess = () => {
        const value = req.result.transaction('original').objectStore('original').get('data');
        value.onsuccess = () => { req.result.close(); resolve(value.result); };
        value.onerror = reject;
      };
    }),
  }))).toEqual({ save: 'original-slot', settings: 'original-settings', other: true, db: 'keep-me' });
  // Тот же worker восстанавливает утраченный кэш, даже если сервер не выпустил новую версию.
  await page.evaluate((key) => caches.delete(key), currentCache);
  cleanRepairUrl = true;
  const redirected = await page.request.get(url + 'index.html', { maxRedirects: 0 });
  expect(redirected.status()).toBe(308);
  await page.goto(url + 'repair.html');
  await expect(page).toHaveURL(url + 'repair');
  await page.getByRole('button', { name: 'Проверить и открыть игру' }).click();
  await page.waitForURL(url);
  await page.waitForFunction(() => (window as unknown as Partial<W>).__game);
  expect(await page.evaluate(async (key) => {
    const cached = await (await caches.open(key)).match('./index.html');
    return { redirected: cached?.redirected, source: new URL(cached!.url).pathname };
  }, currentCache)).toEqual({ redirected: false, source: GAME });
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => (window as unknown as Partial<W>).__game);
});

for (const [world,count] of [['classic',95],['expedition',292]] as const) {
  test('repair preserves the selected '+world+' edition, not private links or developer parameters', async ({page})=>{
    const root='http://localhost:'+PORT+GAME;
    corruptOldCache=true;
    await page.goto(root+'?world='+world+'&hd=1');
    await page.evaluate(async()=>{
      await navigator.serviceWorker.register('./sw.js');await navigator.serviceWorker.ready;
      localStorage.setItem('pamir_shadow_slot_1','classic-original');
      localStorage.setItem('expedition4:pamir_shadow_slot_1','expedition-original');
    });
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    released=true;cleanRepairUrl=true;
    // A hash-only page.goto is the same document. Force a real navigation through
    // the stale service worker with its missing old bundle.
    await page.evaluate(()=>history.replaceState(null,'',location.pathname+location.search+'#fixture'));
    await page.reload();
    await expect(page.locator('#game-start')).toBeVisible({timeout:25_000});
    expect(await page.evaluate(()=>!!(window as unknown as Partial<W>).__game)).toBe(false);
    const repair=page.getByRole('link',{name:'Восстановить загрузку'});
    await expect(repair).toHaveAttribute('href',new RegExp('repair\\.html#world='+world+'$'));await repair.click();
    await expect(page).toHaveURL(root+'repair');
    // Refresh in the middle of recovery must not forget Classic; the repair document
    // itself remains canonical and addressable by both the previous and current workers.
    await page.reload();
    await expect(page.getByRole('link',{name:'Вернуться без проверки'})).toHaveAttribute('href',root+'?world='+world);
    await page.getByRole('button',{name:'Проверить и открыть игру'}).click();
    await page.waitForURL(root+'?world='+world);
    await page.waitForFunction(()=>!!(window as unknown as Partial<W>).__dev);
    expect(await page.evaluate(()=>(window as unknown as {__dev:{rooms():unknown[]}}).__dev.rooms().length)).toBe(count);
    expect(await page.evaluate(()=>['pamir_shadow_slot_1','expedition4:pamir_shadow_slot_1'].map(k=>localStorage.getItem(k)))).toEqual(['classic-original','expedition-original']);
  });
}
