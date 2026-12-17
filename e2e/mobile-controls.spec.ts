import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { touchPoints } from './touch-points';

type W = Window & {
  __game: Game;
  __loop: { stop(): void };
  __touch: { buttons(): { id: string; x: number; y: number; r: number }[] };
  __view(): { w: number; h: number; il: number; it: number; ir: number; ib: number };
};

for (const viewport of [{ width: 844, height: 390 }, { width: 667, height: 375 }, { width: 390, height: 844 }]) {
  test.describe(viewport.width + '×' + viewport.height, () => {
    test.use({ viewport, hasTouch: true, isMobile: true });
    test('mobile • generous insets, full-sized targets and two-thumb jump-to-dash', async ({ page }, info) => {
      await page.goto('/?room=c_roof&ab=dash,light&hd=1');
      await page.waitForFunction(() => !!(window as unknown as W).__touch?.buttons().some((b) => b.id === 'dash'));
      const layout = await page.evaluate(() => {
        const w = window as unknown as W;
        w.__loop.stop();
        const initial = w.__touch.buttons();
        const frame = w.__view();
        const s = w.__game.settings;
        const original = { size: s.touchSize, x: s.touchOffsetX, y: s.touchOffsetY };
        const clamped = [-40, 40].flatMap(x => [-40, 20].map(y => {
          s.touchSize = 1.5;
          s.touchOffsetX = x;
          s.touchOffsetY = y;
          return w.__touch.buttons();
        }));
        s.touchSize = original.size;
        s.touchOffsetX = original.x;
        s.touchOffsetY = original.y;
        return { initial, frame, clamped };
      });
      const jump = layout.initial.find(b => b.id === 'jump')!;
      const dash = layout.initial.find(b => b.id === 'dash')!;
      expect(jump.r * 2).toBeGreaterThanOrEqual(48);
      expect(dash.r * 2).toBeGreaterThanOrEqual(44);
      expect(layout.frame.w - layout.frame.il - layout.frame.ir - jump.x - jump.r).toBeGreaterThanOrEqual(25);
      expect(layout.frame.h - layout.frame.it - layout.frame.ib - jump.y - jump.r).toBeGreaterThanOrEqual(25);

      for (const list of layout.clamped) for (const b of list.filter(b => !['pause', 'map'].includes(b.id))) {
        expect(b.x - b.r).toBeGreaterThanOrEqual(6);
        expect(b.y - b.r).toBeGreaterThanOrEqual(6);
        expect(b.x + b.r).toBeLessThanOrEqual(layout.frame.w - layout.frame.il - layout.frame.ir - 6);
        expect(b.y + b.r).toBeLessThanOrEqual(layout.frame.h - layout.frame.it - layout.frame.ib - 6);
      }

      const frame = await page.locator('canvas#game').boundingBox();
      expect(frame).toBeTruthy();
      const f = frame!;
      const rotate = viewport.width < viewport.height;
      const left: [number, number] = rotate ? [f.x + f.width * 0.25, f.y + f.height * 0.13] : [f.x + f.width * 0.13, f.y + f.height * 0.75];
      const right: [number, number] = rotate ? [left[0], left[1] + 34] : [left[0] + 34, left[1]];
      const points = await touchPoints(page, ['jump', 'dash'] as const);
      const client = await page.context().newCDPSession(page);
      const send = (type: 'touchStart'|'touchMove'|'touchEnd', ...coords: [number, number][]) =>
        client.send('Input.dispatchTouchEvent', { type, touchPoints: coords.map(([x,y], i) => ({x,y,id:i+1})) });
      const mask = () => page.evaluate(() => (window as unknown as W).__game.input.touchMask);
      await send('touchStart', left, points.jump);
      await expect.poll(mask).toBe(BIT.jump | BIT.confirm);
      await send('touchMove', right, points.jump);
      await expect.poll(mask).toBe(BIT.right | BIT.jump | BIT.confirm);
      await send('touchMove', right, points.dash);
      await expect.poll(mask).toBe(BIT.right | BIT.dash);
      await page.evaluate(() => (window as unknown as W).__game.render(1));
      if (!process.env.NO_SHOTS) await page.screenshot({ path: info.outputPath('touch-layout.png') });
      await send('touchEnd');
      await expect.poll(mask).toBe(0);
    });
  });
}
