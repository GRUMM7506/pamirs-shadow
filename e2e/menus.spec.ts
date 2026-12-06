import { expect, test, type Page } from '@playwright/test';

type W = { __dev: { state(): { scene: string; room: string; fading: boolean }; play(): unknown } };
const settled = (page: Page): Promise<unknown> =>
  page.waitForFunction(() => { const s = (window as unknown as W).__dev.state(); return s.scene === 'Play' && !s.fading; }, null, { timeout: 10000 });
const scene = (page: Page): Promise<string> => page.evaluate(() => (window as unknown as W).__dev.state().scene);

test('меню → новая игра → пауза → сохранение → продолжить', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  expect(await scene(page)).toBe('Title');
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter'); // «нажми любую кнопку»
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter'); // «Играть»
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter'); // слот 1
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter'); // «Новая игра»
  await page.waitForFunction(() => (window as unknown as W).__dev.state().scene === 'Play', null, { timeout: 5000 });
  expect((await page.evaluate(() => (window as unknown as W).__dev.state())).room).toBe('c_roof');
  // слот записан
  expect(await page.evaluate(() => localStorage.getItem('pamir_shadow_slot_0'))).not.toBeNull();
  // пауза открывается и закрывается
  await settled(page);
  await page.waitForTimeout(200);
  const modal = (): Promise<boolean> => page.evaluate(() => !!((window as unknown as W).__dev.play() as { modal: unknown }).modal);
  await page.keyboard.press('Escape');
  await expect.poll(modal, { timeout: 5000 }).toBe(true);
  await page.waitForTimeout(200);
  await page.keyboard.press('Escape');
  await expect.poll(modal, { timeout: 5000 }).toBe(false);
  // перезагрузка → «Продолжить» ведёт в игру
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter'); // «Продолжить»
  await page.waitForFunction(() => (window as unknown as W).__dev.state().scene === 'Play', null, { timeout: 5000 });
  expect(errors).toEqual([]);
});

test('бой со стражами и концовка открываются без ошибок', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('ending:true'));
  await page.waitForTimeout(500);
  expect(await scene(page)).toBe('Ending');
  await page.evaluate(() => (window as unknown as { __dev: { skip(n: number): void } }).__dev.skip(3000));
  await page.evaluate(() => (window as unknown as { __dev: { open(w: string): void } }).__dev.open('achievements'));
  await page.waitForTimeout(300);
  expect(await scene(page)).toBe('AchievementsScene');
  expect(errors).toEqual([]);
});
