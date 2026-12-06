import { expect, test } from '@playwright/test';

test('PWA: после первого визита игра открывается офлайн', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __game?: unknown }).__game);
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return reg.active?.state;
  });
  // дождаться, пока SW возьмёт страницу под контроль
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 10000 });
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __game?: unknown }).__game, null, { timeout: 10000 });
  const manifest = await page.evaluate(() => fetch('./manifest.webmanifest').then((r) => r.json()));
  expect(manifest.name).toBe('Тень Памира');
  await context.setOffline(false);
});
