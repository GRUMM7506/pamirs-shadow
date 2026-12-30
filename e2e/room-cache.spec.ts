import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';

type Runtime = { __dev: DevApi; __game: Game; __loop: Loop };

test('четыре небольшие комнаты повторно используют запечённые слои в бюджете памяти', async ({ page }) => {
  await page.goto('/?room=c_roof&ab=all&hd=2&perf=1&water=canvas&atmos=procedural');
  await page.waitForFunction(() => !!(window as unknown as Partial<Runtime>).__loop);
  const result = await page.evaluate(() => {
    const w = window as unknown as Runtime;
    w.__loop.stop();
    const rooms = ['c_roof', 'c_market', 'c_bazaar', 'c_antenna'];
    const layers = rooms.map((id) => {
      w.__dev.tp(id);
      return w.__dev.play()!.layers;
    });
    const roomCache = () => w.__dev.renderStats().caches.caches.find((c) => c.name === 'room-layers')!;
    const before = roomCache();
    const reused = rooms.map((id, i) => {
      w.__dev.tp(id);
      return w.__dev.play()!.layers === layers[i];
    });
    return { before, after: roomCache(), reused };
  });
  expect(result.reused).toEqual([true, true, true, true]);
  expect(result.after.hits - result.before.hits).toBe(4);
  expect(result.after.misses).toBe(result.before.misses);
  expect(result.after.entries).toBeGreaterThanOrEqual(4);
  expect(result.after.budgetBytes).toBe(24 * 1024 * 1024);
  expect(result.after.bytes).toBeLessThanOrEqual(result.after.budgetBytes);
});

test('помещение не запекает дальний фон, а его атмосфера обновляется при смене качества', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?world=archive169&room=c_roof&ab=all&perf=1&water=canvas&atmos=procedural');
  await page.waitForFunction(() => !!(window as unknown as Partial<Runtime>).__loop);
  const result = await page.evaluate(() => {
    const w = window as unknown as Runtime;
    w.__loop.stop();
    const backgrounds = () => w.__dev.renderStats().caches.caches.find((c) => c.name === 'backgrounds')!;
    const before = backgrounds();
    w.__dev.tp('r_measure_workshop');
    const p = w.__dev.play()!;
    const indoor = { isIndoor: p.def.indoor === true, bg: p.bg === null, zid: p.atmos.zid, cache: backgrounds() };
    const scales = [1, 3].map((quality) => {
      w.__game.settings.quality = quality;
      w.__game.onQuality!();
      w.__game.render(1);
      return { bg: p.bg === null, k: p.atmos.k, zid: p.atmos.zid, cache: backgrounds() };
    });
    w.__dev.tp('r_stair');
    w.__game.render(1);
    const outside = { bg: p.bg !== null, k: p.bg?.k, zid: p.atmos.zid, cache: backgrounds() };
    return { before, indoor, scales, outside };
  });
  expect(result.indoor.isIndoor).toBe(true);
  for (const s of [result.indoor, ...result.scales]) {
    expect(s.bg).toBe(true);
    expect(s.zid).toBe('ruins');
    expect(s.cache.misses).toBe(result.before.misses);
    expect(s.cache.bytes).toBe(result.before.bytes);
  }
  expect(result.scales.map((s) => s.k)).toEqual([1, 2]);
  expect(result.outside.bg).toBe(true);
  expect(result.outside.k).toBe(2);
  expect(result.outside.zid).toBe('ruins');
  expect(result.outside.cache.misses).toBe(result.before.misses + 1);
  expect(errors).toEqual([]);
});
