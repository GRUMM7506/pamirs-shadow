import { expect, test, type Page } from '@playwright/test';

/** Телефон 1080p (832×384 CSS, ×2,8125 — 2340×1080): чёткая картинка, разговор и подсказка наверху, касания попадают. */
const PHONE = { viewport: { width: 832, height: 384 }, deviceScaleFactor: 2.8125, isMobile: true, hasTouch: true };

interface Probe {
  __dev: { tp(id: string, x?: number, y?: number): void };
  __view(): { w: number; h: number; ox: number; oy: number; il: number; it: number };
  __game: {
    render(a: number): void;
    input: { touchMask: number };
    scene: {
      toastMsg(text: string, color?: string): void;
      modal: { page?: string; top?: boolean; sub?: number; tab?: number; i?: number } | null;
      cam: { x: number; y: number; zoom: number };
      player: { x: number; y: number; body: { w: number; h: number; onGround?: boolean } };
      ents: { id?: string; x: number; y: number; w: number; h: number; talking?: boolean }[];
    };
  };
}

async function open(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?' + query);
  await page.waitForFunction(() => !!(window as unknown as Probe).__view && !!(window as unknown as Probe).__game?.scene?.cam);
  await page.waitForTimeout(700);
  return errors;
}
const modal = (page: Page): Promise<Probe['__game']['scene']['modal']> =>
  page.evaluate(() => {
    const m = (window as unknown as Probe).__game.scene.modal;
    return m && { page: m.page, top: m.top, sub: m.sub, tab: m.tab, i: m.i };
  });
/** Коснуться точки видимого кадра (логические пиксели). */
async function tap(page: Page, x: number, y: number): Promise<void> {
  const k = await page.evaluate(() => 384 / (window as unknown as Probe).__view().h);
  await page.touchscreen.tap(x * k, y * k);
  await page.waitForTimeout(250);
}

test.describe('телефон 1080p', () => {
  test.use(PHONE);

  test('пиксель мира и холста — целое число пикселей экрана, без полос', async ({ page }) => {
    const errors = await open(page, 'room=c_antenna');
    const r = await page.evaluate(() => {
      const c = document.getElementById('game') as HTMLCanvasElement, b = c.getBoundingClientRect(), w = window as unknown as Probe;
      const s = c.width / w.__view().w;
      return { s, width: c.width, shown: b.width * devicePixelRatio, left: b.left * devicePixelRatio, right: b.right, zoom: w.__game.scene.cam.zoom, mode: c.style.imageRendering };
    });
    expect(r.s).toBe(4);
    expect(r.shown).toBeCloseTo(r.width, 0);
    expect(r.left).toBeCloseTo(Math.round(r.left), 1);
    expect(r.left).toBeLessThanOrEqual(0.5);
    expect(r.right).toBeGreaterThanOrEqual(831.5);
    expect(r.mode).toBe('pixelated');
    expect(r.zoom * r.s).toBeCloseTo(Math.round(r.zoom * r.s), 6);
    expect(errors).toEqual([]);
  });

  test('подпись над жителем нажимается, разговор открывается наверху и листается касанием', async ({ page }, info) => {
    const errors = await open(page, 'room=l_village&tx=8&ty=10&ab=all');
    await tap(page, 300, 120); // игра узнаёт про палец
    const spot = await page.evaluate(() => {
      const w = window as unknown as Probe, p = w.__game.scene;
      const near = p.ents.filter((e) => typeof e.talking === 'boolean').sort((a, b) => Math.abs(a.x - p.player.x) - Math.abs(b.x - p.player.x))[0]!;
      return { x: (near.x + near.w / 2 - p.cam.x) * p.cam.zoom, y: (near.y - p.cam.y) * p.cam.zoom };
    });
    // где именно встала подпись, решает раскладка: ищем её касаниями снизу вверх
    for (let dy = 4; dy <= 60 && !(await modal(page)); dy += 8) await tap(page, spot.x, spot.y - dy);
    await expect.poll(async () => (await modal(page))?.i).toBe(0);
    await page.waitForTimeout(900);
    expect((await modal(page))!.top).toBe(true);
    if (!process.env.NO_SHOTS) await page.screenshot({ path: info.outputPath('dialog.png') });
    for (let n = 0; n < 4 && (await modal(page))?.i === 0; n++) await tap(page, 300, 200);
    expect((await modal(page))?.i ?? 1).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('подсказка наверху; герой в прыжке проходит перед ней', async ({ page }, info) => {
    const errors = await open(page, 'room=c_roof&ab=dash');
    await tap(page, 300, 120);
    const moved = await page.evaluate(() => {
      const w = window as unknown as Probe, p = w.__game.scene, v = w.__view();
      (window as unknown as { __loop: { stop(): void } }).__loop.stop();
      const canvas = document.getElementById('game') as HTMLCanvasElement, s = canvas.width / v.w;
      const g = canvas.getContext('2d')!;
      const pixels = (y: number, h: number): Uint8ClampedArray => g.getImageData(0, y * s, canvas.width, h * s).data;
      const diff = (a: Uint8ClampedArray, b: Uint8ClampedArray): number => {
        let n = 0;
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 1]! - b[i + 1]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 60) n++;
        return n;
      };
      // верх — под плашку, низ — чтобы убедиться, что там её больше нет
      w.__game.render(1);
      const top = pixels(0, v.h / 2), low = pixels(v.h / 2, v.h / 2);
      p.toastMsg('Замах: держи Удар и отпусти');
      const game = w.__game as unknown as { update(): void };
      for (let i = 0; i < 14; i++) game.update();
      w.__game.render(1);
      return { top: diff(top, pixels(0, v.h / 2)), low: diff(low, pixels(v.h / 2, v.h / 2)) };
    });
    expect(moved.top).toBeGreaterThan(2000);
    expect(moved.low).toBeLessThan(moved.top / 2);
    // герой прямо на плашке: он поверх неё, а не под ней
    const seen = await page.evaluate(() => {
      const w = window as unknown as Probe, p = w.__game.scene, v = w.__view();
      const q = p.player as unknown as { body: { x: number; y: number }; prevX: number; prevY: number };
      const canvas = document.getElementById('game') as HTMLCanvasElement, s = canvas.width / v.w, z = p.cam.zoom;
      const at = (x: number): Uint8ClampedArray => {
        q.body.x = q.prevX = p.cam.x + x / z;
        q.body.y = q.prevY = p.cam.y + 12 / z;
        for (let i = 0; i < 40; i++) w.__game.render(1); // плашка успевает сменить яркость
        return canvas.getContext('2d')!.getImageData((v.w / 2 - 14) * s, 8 * s, 40 * s, 24 * s).data;
      };
      const away = at(v.w / 2 - 70), here = at(v.w / 2);
      let n = 0;
      for (let i = 0; i < away.length; i += 4) if (Math.abs(away[i]! - here[i]!) + Math.abs(away[i + 1]! - here[i + 1]!) + Math.abs(away[i + 2]! - here[i + 2]!) > 60) n++;
      return n / (s * s);
    });
    // герой около 12×24 пикселей мира; под плашкой от него осталось бы только пятно в щелях текста
    expect(seen).toBeGreaterThan(150);
    if (!process.env.NO_SHOTS) await page.screenshot({ path: info.outputPath('hint-behind-hero.png') });
    expect(errors).toEqual([]);
  });

  test('журнал: строка нажимается по всей ширине, край вкладки — её собственный', async ({ page }) => {
    const errors = await open(page, 'room=c_roof&ab=dash');
    await tap(page, 300, 120);
    await page.evaluate(() => (window as unknown as { __game: { scene: { openPause(): void } } }).__game.scene.openPause());
    await expect.poll(async () => (await modal(page))?.page).toBe('main');
    await page.evaluate(() => {
      const m = (window as unknown as Probe).__game.scene.modal!;
      m.page = 'journal';
      m.tab = 0;
      m.sub = 0;
    });
    await page.waitForTimeout(400);
    const v = await page.evaluate(() => (window as unknown as Probe).__view());
    // правый край третьей строки фресок, далеко от её текста
    await tap(page, v.ox + 205, v.oy + 54 + 2 * 19 + 5);
    expect((await modal(page))!.sub).toBe(2);
    // левый край третьей вкладки
    const step = 440 / 5;
    await tap(page, v.ox + 20 + 2 * step + 4, v.oy + 32);
    await expect.poll(async () => (await modal(page))!.tab).toBe(2);
    expect(errors).toEqual([]);
  });
});
