import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import type { Title } from '../src/ui/title';
import { NEWS, newsSince, visibleNews } from '../src/ui/news';

const version = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;
const publicSince = newsSince('3.13.2');

type W = { __game?: { scene?: Title } };

const scene = (page: Page) => page.evaluate(() => {
  const title = (window as unknown as W).__game?.scene;
  return title && { page: title.page, t: title.t, news: title.news };
});

async function enter(page: Page): Promise<void> {
  await page.goto('/');
  await expect.poll(async () => (await scene(page))?.t ?? 0).toBeGreaterThan(10);
  await page.keyboard.down('Enter');
  try { await expect.poll(async () => (await scene(page))?.page).not.toBe('press'); }
  finally { await page.keyboard.up('Enter'); }
}

const manual = async (page: Page) => {
  await page.evaluate(() => (window as unknown as W).__game!.scene!.mainPick('Что нового'));
  return scene(page);
};

test('чистый профиль не видит скрытый облик даже в ручных новостях', async ({ page }) => {
  await enter(page);
  expect((await scene(page))?.page).toBe('main');
  const viewed = await manual(page);
  expect(viewed?.page).toBe('news');
  expect(viewed?.news).toEqual(NEWS.slice(0, 2));
  expect(JSON.stringify(viewed?.news)).not.toMatch(/зв[её]здн|мыльный пузырь|ореолом/i);
});

test('после обновления не спойлерим облик, отметка о просмотре сохраняется', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('seeded-news')) {
      localStorage.setItem('pamir-build', 'v3.13.2');
      localStorage.setItem('pamir_shadow_news', '3.13.2');
      localStorage.setItem('seeded-news', '1');
    }
  });
  await enter(page);
  await expect.poll(async () => (await scene(page))?.page).toBe('news');
  const opened = (await scene(page))?.news;
  expect(opened).toEqual(publicSince);
  expect(JSON.stringify(opened)).not.toMatch(/зв[её]здн|мыльный пузырь|ореолом/i);
  expect(await page.evaluate(() => localStorage.getItem('pamir_shadow_news'))).toBe(version);
  await enter(page);
  expect((await scene(page))?.page).toBe('main');
});

test('владелец видит детали облика, даже если играет за курьера', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pamir-build', 'v3.13.2');
    localStorage.setItem('pamir_shadow_news', '3.13.2');
    localStorage.setItem('pamir_shadow_ach', JSON.stringify(['allstars']));
    localStorage.setItem('pamir_shadow_skin', 'courier');
  });
  await enter(page);
  await expect.poll(async () => (await scene(page))?.page).toBe('news');
  const opened = (await scene(page))?.news;
  expect(opened?.find((n) => n.v === '3.13.4')?.title).toContain('Звёздного');
  expect(opened?.find((n) => n.v === '3.13.4')?.lines[0]).toContain('мыльный пузырь');
  expect(opened?.find((n) => n.v === '3.13.3')?.lines.some((line) => line.includes('силуэт курьера'))).toBe(true);
  expect((await manual(page))?.news).toEqual(visibleNews(true).slice(0, 2));
});
