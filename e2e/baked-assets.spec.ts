import { expect, test, type Page } from '@playwright/test';
import type { AssetStatus } from '../src/gfx/prebaked';

type W = { __dev?: { renderStats(): { assets: AssetStatus } }; __game?: unknown };
async function ready(page: Page, query = ''): Promise<AssetStatus> {
  await page.goto('/?' + query);
  await page.waitForFunction(() => !!(window as unknown as W).__dev, null, { timeout: 20_000 });
  return page.evaluate(() => (window as unknown as W).__dev!.renderStats().assets);
}

test('готовая сборка загружает запечённый атлас; процедурный путь остаётся доступен', async ({ page }) => {
  const baked = await ready(page, 'assets=baked');
  expect(baked.mode).toBe('baked');
  expect(baked.state).toBe('ready');
  expect(baked.frames).toBeGreaterThan(100);
  expect(baked.animations).toBeGreaterThan(20);
  const procedural = await ready(page, 'assets=procedural');
  expect(procedural.mode).toBe('procedural');
  expect(procedural.state).toBe('ready');
  expect(procedural.frames).toBe(baked.frames);
  expect(procedural.animations).toBe(baked.animations);
  expect(baked.decodedBytes).toBeLessThan(procedural.decodedBytes);
});

test('недоступный PNG возвращает процедурную графику без частично загруженных кадров', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ serviceWorkers: 'block', baseURL });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/generated/sprites/*.png', (route) => route.abort());
  const status = await ready(page, 'assets=baked&room=c_roof');
  expect(status.mode).toBe('procedural');
  expect(status.state).toBe('fallback');
  expect(status.frames).toBeGreaterThan(100);
  expect(errors).toEqual([]);
  await context.close();
});

test('устаревший манифест не подменяет текущие генераторы', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ serviceWorkers: 'block', baseURL });
  const page = await context.newPage();
  await page.route('**/generated/sprites/manifest.json', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ response, json: { ...data, revision: 'previous-build' } });
  });
  const status = await ready(page, 'assets=baked');
  expect(status.mode).toBe('procedural');
  expect(status.state).toBe('fallback');
  await context.close();
});

test('PWA загружает PNG и манифест офлайн', async ({ page, context }) => {
  expect((await ready(page)).mode).toBe('baked');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  const offline = await ready(page, 'assets=baked');
  expect(offline.mode).toBe('baked');
  expect(offline.state).toBe('ready');
  await context.setOffline(false);
});
