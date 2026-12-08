/**
 * Кадры на экранах разных пропорций: tsx tools/fitshot.ts <папка> [query]
 * Проверка, что кадр дорастает до краёв окна (без чёрных полос) на телефоне, планшете и в портрете.
 */
import { launch, startServer } from './browser';

const [dir = 'shots/fit', query = 'room=c_roof', keys = '', only = '', open = ''] = process.argv.slice(2);
const SIZES: [string, number, number, boolean][] = [
  ['16x9', 960, 540, false],
  ['phone20x9', 900, 405, true],
  ['phone21x9', 945, 405, true],
  ['tablet4x3', 1024, 768, true],
  ['laptop16x10', 1280, 800, false],
  ['portrait', 405, 900, true],
  ['ultrawide', 1400, 500, false],
];
const { server, url } = await startServer();
const browser = await launch();
try {
  for (const [name, w, h, touch] of SIZES) {
    if (only && !only.split(',').includes(name)) continue;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
    await page.goto(url + (query ? '?' + query : ''));
    await page.waitForFunction(() => (window as unknown as { __game?: unknown }).__game, null, { timeout: 30000 });
    if (touch) await page.touchscreen.tap(w / 2, h / 2);
    await page.waitForTimeout(1500);
    if (open) {
      await page.evaluate((w) => (window as unknown as { __dev: { open(w: string): void } }).__dev.open(w), open);
      await page.waitForTimeout(1800);
    }
    // клавиши через запятую: меню и окна (на таче клавиатура прячет кнопки — это тоже проверка)
    for (const k of keys.split(',').filter(Boolean)) {
      await page.keyboard.press(k);
      await page.waitForTimeout(450);
    }
    await page.screenshot({ path: `${dir}/${name}.png` });
    console.log('saved', `${dir}/${name}.png`);
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}
