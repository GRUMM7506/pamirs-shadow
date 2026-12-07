import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

/**
 * Обновление установленной игры: своя копия сайта, «выпуск» новой версии (меняется sw.js),
 * игра замечает её, показывает «Обновить игру» и после нажатия перезапускается на новой версии.
 */
const DIR = 'test-results/update-site';
const PORT = Number(process.env.E2E_PORT ?? 4173) + 17;
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
let server: Server;

test.beforeAll(async () => {
  rmSync(DIR, { recursive: true, force: true });
  cpSync('dist', DIR, { recursive: true });
  server = createServer((req, res) => {
    let p = decodeURIComponent((req.url ?? '/').split('?')[0]!);
    if (p.endsWith('/')) p += 'index.html';
    try {
      const body = readFileSync(join(DIR, p));
      res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((r) => server.listen(PORT, r));
});
test.afterAll(async () => {
  await new Promise<void>((r) => server.close(() => r()));
});

type W = { __dev: { checkUpdate(): Promise<string>; updateReady(): boolean }; __game: { scene: { id: string; mainItems(): string[]; mainPick(s: string): void; msg: string } } };

test('новая версия: проверка, пункт «Обновить игру», перезапуск', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${PORT}/`);
  // первая установка: SW сразу берёт страницу под контроль
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
  expect(await page.evaluate(() => (window as unknown as W).__dev.checkUpdate())).toBe('none');

  // «выпуск» новой версии
  writeFileSync(join(DIR, 'sw.js'), readFileSync(join(DIR, 'sw.js'), 'utf8') + '\n// новая версия\n');
  expect(await page.evaluate(() => (window as unknown as W).__dev.checkUpdate())).toBe('ready');
  // новая версия не включилась сама — ждёт кнопку
  expect(await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => !!r?.waiting))).toBe(true);
  const items = await page.evaluate(() => (window as unknown as W).__game.scene.mainItems());
  expect(items[0]).toBe('Обновить игру');
  expect(items).not.toContain('Проверить обновления');

  const reload = page.waitForEvent('load', { timeout: 15000 });
  await page.evaluate(() => (window as unknown as W).__game.scene.mainPick('Обновить игру'));
  await reload;
  await page.waitForFunction(() => (window as unknown as Partial<W>).__dev);
  const after = await page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    const sw = await fetch('./sw.js').then((x) => x.text());
    return { waiting: !!r?.waiting, active: !!r?.active, ready: (window as unknown as W).__dev.updateReady(), fresh: sw.includes('новая версия') };
  });
  expect(after).toEqual({ waiting: false, active: true, ready: false, fresh: true });
  expect(errors).toEqual([]);
});
