import { expect, test } from '@playwright/test';

test('игра загружается без ошибок в консоли', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __game?: unknown }).__game);
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});
