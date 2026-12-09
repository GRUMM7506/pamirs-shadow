import { expect, test, type Page } from '@playwright/test';

/** Кадр под экран: без чёрных полос на телефоне и планшете, поворот в портрете, вход в полный экран. */

interface View {
  w: number;
  h: number;
  ox: number;
  oy: number;
  rot: boolean;
}
const view = (page: Page): Promise<View> => page.evaluate(() => (window as unknown as { __view: () => View }).__view());
const scenePage = (page: Page): Promise<string | undefined> => page.evaluate(() => (window as unknown as { __game: { scene: { page?: string } } }).__game.scene.page);

/** Коснуться точки опорного кадра 480×270 (в нём свёрстаны меню), где бы он ни лежал на экране. */
async function tapUi(page: Page, ux: number, uy: number): Promise<void> {
  const v = await view(page);
  const vp = page.viewportSize()!;
  const x = ux + v.ox;
  const y = uy + v.oy;
  // логический пиксель в CSS-пикселях: высота (в повороте — ширина) окна на высоту кадра
  const k = Math.min((v.rot ? vp.height : vp.width) / 480, (v.rot ? vp.width : vp.height) / 270);
  const u = (x - v.w / 2) * k;
  const w = (y - v.h / 2) * k;
  await page.touchscreen.tap(vp.width / 2 + (v.rot ? -w : u), vp.height / 2 + (v.rot ? u : w));
  await page.waitForTimeout(250);
}

async function open(page: Page, url = '/'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as { __view?: unknown }).__view);
  await page.waitForTimeout(700);
  return errors;
}

test('телефон 20:9: кадр шире 16:9 и закрывает экран, меню нажимаются', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 405 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = await open(page);
  const v = await view(page);
  expect(v.h).toBe(270);
  expect(v.w).toBe(600);
  expect(v.ox).toBe(60);
  const box = (await page.locator('#game').boundingBox())!;
  expect(box.x).toBeLessThanOrEqual(0.5);
  expect(box.y).toBeLessThanOrEqual(0.5);
  expect(box.x + box.width).toBeGreaterThanOrEqual(899.5);
  expect(box.y + box.height).toBeGreaterThanOrEqual(404.5);
  await tapUi(page, 240, 60); // «коснись экрана»
  await expect.poll(() => scenePage(page)).toBe('main');
  await tapUi(page, 240, 125); // Играть
  await expect.poll(() => scenePage(page)).toBe('slots');
  expect(errors).toEqual([]);
  await ctx.close();
});

test('планшет 4:3: кадр выше 16:9 и закрывает экран; игра идёт', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = await open(page, '/?room=c_antenna');
  const v = await view(page);
  expect(v.w).toBe(480);
  expect(v.h).toBe(360);
  expect(v.oy).toBe(45);
  const box = (await page.locator('#game').boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(1023.5);
  expect(box.height).toBeGreaterThanOrEqual(767.5);
  // комната ниже кадра: камера стоит по центру, сверху и снизу — продолжение стен
  const cam = await page.evaluate(() => (window as unknown as { __game: { scene: { cam: { x: number; y: number } } } }).__game.scene.cam);
  expect(cam.y).toBe(-44);
  await page.waitForTimeout(600);
  expect(errors).toEqual([]);
  await ctx.close();
});

test('телефон вертикально: кадр повёрнут и занимает весь экран, касания попадают', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 405, height: 900 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = await open(page);
  const v = await view(page);
  expect(v.rot).toBe(true);
  expect(v.w).toBe(600);
  const box = (await page.locator('#game').boundingBox())!;
  expect(box.x).toBeLessThanOrEqual(0.5);
  expect(box.y).toBeLessThanOrEqual(0.5);
  expect(box.width).toBeGreaterThanOrEqual(404.5);
  expect(box.height).toBeGreaterThanOrEqual(899.5);
  await tapUi(page, 240, 60);
  await expect.poll(() => scenePage(page)).toBe('main');
  await tapUi(page, 240, (await page.evaluate("(() => { const t = window.__game.scene; return t.mainY(t.mainItems().indexOf('Настройки')) + 5; })()")) as number); // Настройки
  await expect.poll(() => scenePage(page)).toBe('settings');
  expect(errors).toEqual([]);
  await ctx.close();
});

test('настройка «Кадр под экран» выключена — строго 16:9', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 405 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem('pamir_shadow_settings', JSON.stringify({ fitView: false })));
  await open(page);
  const v = await view(page);
  expect([v.w, v.h, v.ox]).toEqual([480, 270, 0]);
  const box = (await page.locator('#game').boundingBox())!;
  expect(box.width).toBeCloseTo(720, 0);
  await ctx.close();
});

test('полный экран запрашивается в жесте: по отпусканию пальца, один раз, не с мыши', async ({ browser }) => {
  const stub = (): void => {
    const w = window as unknown as { __fs: boolean[] };
    w.__fs = [];
    // запоминаем, был ли вызов внутри жеста: иначе настоящий браузер отказал бы
    Element.prototype.requestFullscreen = function (): Promise<void> {
      w.__fs.push((navigator as unknown as { userActivation: { isActive: boolean } }).userActivation.isActive);
      return Promise.reject(new Error('тест: в полный экран не уходим'));
    };
  };
  const calls = (page: Page): Promise<boolean[]> => page.evaluate(() => (window as unknown as { __fs: boolean[] }).__fs);

  const phone = await browser.newContext({ viewport: { width: 900, height: 405 }, isMobile: true, hasTouch: true });
  const page = await phone.newPage();
  await page.addInitScript(stub);
  await open(page);
  await page.touchscreen.tap(450, 200);
  await page.waitForTimeout(200);
  const first = await calls(page);
  expect(first.length).toBe(1);
  expect(first.every((a) => a)).toBe(true);
  await phone.close();

  const desk = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const dpage = await desk.newPage();
  await dpage.addInitScript(stub);
  await open(dpage);
  await dpage.mouse.click(480, 270);
  await dpage.waitForTimeout(200);
  expect(await calls(dpage)).toEqual([]);
  await desk.close();
});
