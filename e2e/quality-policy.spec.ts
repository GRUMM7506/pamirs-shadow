import { expect, test, type Page } from '@playwright/test';
import type { QualityPolicySnapshot } from '../src/gfx/quality-policy';

interface Stats { hd: { scale: number; cap: number; lite: boolean; forced: boolean }; quality: QualityPolicySnapshot }

async function ready(page: Page, query = ''): Promise<Stats> {
  await page.goto('/?perf=1&' + query);
  await page.waitForFunction(() => !!(window as unknown as { __dev?: unknown }).__dev);
  return page.evaluate(() => (window as unknown as { __dev: { renderStats(): Stats } }).__dev.renderStats());
}

test('ручное «Высокое» остаётся HD4 и явно отличается от авто без URL-фиксации', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => localStorage.setItem('pamir_shadow_settings', JSON.stringify({ quality: 3 })));
  const s = await ready(page);
  expect(s.hd).toMatchObject({ scale: 4, cap: 4, forced: false, lite: false });
  expect(s.quality).toMatchObject({ setting: 3, mode: 'manual', blockedReason: 'manual-setting', adaptiveCap: null, changes: 0 });
  await expect(page.getByRole('region', { name: 'Диагностика производительности' })).toContainText('высокое вручную');
});

test('URL-масштаб имеет приоритет и диагностика отмечает его отдельно', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.addInitScript(() => localStorage.setItem('pamir_shadow_settings', JSON.stringify({ quality: 3 })));
  const s = await ready(page, 'hd=2');
  expect(s.hd).toMatchObject({ scale: 2, cap: 2, forced: true });
  expect(s.quality).toMatchObject({ setting: 3, mode: 'forced', blockedReason: 'forced-url', adaptiveCap: null, changes: 0 });
});

test('автоматизация явно блокирует авто, не выдавая стабильное качество за ручную настройку', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const s = await ready(page);
  expect(s.quality).toMatchObject({ setting: 0, mode: 'auto', blockedReason: 'webdriver', webdriver: true, adaptiveCap: 4, changes: 0 });
});

test('старый desktop cap4 не поднимает телефон выше автоматического cap3', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 768, height: 432 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    localStorage.setItem('pamir_shadow_settings', JSON.stringify({ quality: 0 }));
    localStorage.setItem('pamir_shadow_hdcap', '4');
  });
  const s = await ready(page);
  expect(s.hd).toMatchObject({ scale: 3, cap: 3, forced: false, lite: false });
  expect(s.quality).toMatchObject({ mode: 'auto', baseCap: 3, maxScale: 3, adaptiveCap: 3, blockedReason: 'webdriver' });
  // Экран 1080p: на логический пиксель ровно четыре настоящих — рисуем 1:1, а не растягиваем 3×.
  await page.setViewportSize({ width: 960, height: 540 });
  const sharp = await ready(page);
  expect(sharp.hd).toMatchObject({ scale: 4, cap: 4, forced: false, lite: false });
  expect(sharp.quality).toMatchObject({ mode: 'auto', baseCap: 4, maxScale: 4, adaptiveCap: 4 });
  await context.close();
});
