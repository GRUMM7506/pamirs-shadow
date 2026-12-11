import { expect, test } from '@playwright/test';
import { TILE } from '../src/config';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';

type Runtime = { __dev: DevApi; __game: Game; __loop: Loop; __view(): { w: number; h: number } };

test('туман одинаково покрывает обычную и тайную стену до и после её проявления', async ({ page }) => {
  await page.goto('/?room=v_eagle&ab=all&hd=2&water=canvas&atmos=procedural');
  await page.waitForFunction(() => !!(window as unknown as Partial<Runtime>).__loop);
  const results = await page.evaluate(() => {
    const w = window as unknown as Runtime;
    w.__loop.stop();
    const p = w.__dev.play()!;
    p.time = 300;
    p.player.place(12 * 16, 14 * 16 - 20);
    p.cam.snap(p.player.cx, p.player.cy);
    const scale = w.__game.canvas.width / w.__view().w;
    const canvas = (width: number, height: number): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = width;
      c.height = height;
      c.getContext('2d', { willReadFrequently: true })!.imageSmoothingEnabled = false;
      return c;
    };
    const frame = (): HTMLCanvasElement => {
      const c = canvas(w.__game.canvas.width, w.__game.canvas.height);
      const ctx = c.getContext('2d')!;
      ctx.scale(scale, scale);
      p.render(ctx, 1);
      return c;
    };
    const compare = (a: HTMLCanvasElement, b: HTMLCanvasElement): { max: number; mean: number } => {
      const ad = a.getContext('2d')!.getImageData(0, 0, a.width, a.height).data;
      const bd = b.getContext('2d')!.getImageData(0, 0, b.width, b.height).data;
      const camX = Math.round(p.cam.rx(1) * scale) / scale;
      const camY = Math.round(p.cam.ry(1) * scale) / scale;
      let max = 0;
      let sum = 0;
      let n = 0;
      // Реальный тайник в v_eagle: закрытая стена на x18..26, y13..14.
      for (let y = Math.ceil((13 * 16 - camY) * scale); y < (15 * 16 - camY) * scale; y++) {
        for (let x = Math.ceil((18 * 16 - camX) * scale); x < (27 * 16 - camX) * scale; x++) {
          const offset = (y * a.width + x) * 4;
          for (let ch = 0; ch < 3; ch++) {
            const d = Math.abs(ad[offset + ch]! - bd[offset + ch]!);
            max = Math.max(max, d);
            sum += d;
            n++;
          }
        }
      }
      return { max, mean: sum / n };
    };
    frame();
    frame();
    const original = p.layers;
    const atmosphere = p.atmos;
    const out = [];
    for (const alpha of [1, 0.15]) {
      p.fakeAlpha = alpha;
      p.layers = original;
      const actual = frame();
      // Контроль: те же пиксели тайника заранее сведены с обычной породой.
      // Туман не должен отличать такую стену от отдельного слоя FAKE.
      const front = canvas(original.front.width, original.front.height);
      const ctx = front.getContext('2d')!;
      ctx.drawImage(original.front, 0, 0);
      ctx.globalAlpha = alpha;
      ctx.drawImage(original.fake!, 0, 0);
      p.layers = { ...original, front, fake: null };
      const expected = frame();
      p.atmos = { ...atmosphere, fog: null };
      const noFog = frame();
      p.atmos = atmosphere;
      out.push({ alpha, difference: compare(actual, expected), fogEffect: compare(expected, noFog) });
    }
    p.layers = original;
    return out;
  });
  for (const r of results) {
    expect(r.fogEffect.max, 'контроль действительно содержит видимый туман').toBeGreaterThan(10);
    expect(r.difference.max, `alpha=${r.alpha}`).toBeLessThanOrEqual(2);
    expect(r.difference.mean, `alpha=${r.alpha}`).toBeLessThan(0.5);
  }
});

test('разрушение перекрытия пересчитывает высоту тумана в текущей комнате', async ({ page }) => {
  await page.goto('/?room=c_bazaar&hd=2&water=canvas&atmos=procedural');
  await page.waitForFunction(() => !!(window as unknown as Partial<Runtime>).__loop);
  const result = await page.evaluate(({ empty, solid, breakable, tileSize }) => {
    const w = window as unknown as Runtime;
    w.__loop.stop();
    const p = w.__dev.play()!;
    const map = p.map;
    const closedRow = map.h - 5;
    const openedRow = map.h - 3;
    // Две строки закрывают нижний пол; их 60 тайлов, одна связная ломкая группа.
    map.data.fill(empty);
    map.data.fill(solid, openedRow * map.w);
    map.data.fill(breakable, closedRow * map.w, openedRow * map.w);
    p.rebake();
    const closed = p.floorY;
    p.breakWall(0, closedRow);
    return {
      closed, opened: p.floorY, remaining: map.data.filter((t) => t === breakable).length,
      expectedClosed: closedRow * tileSize, expectedOpened: openedRow * tileSize,
    };
  }, { empty: T.EMPTY, solid: T.SOLID, breakable: T.BREAK, tileSize: TILE });
  expect(result.closed).toBe(result.expectedClosed);
  expect(result.remaining).toBe(0);
  expect(result.opened).toBe(result.expectedOpened);
});
