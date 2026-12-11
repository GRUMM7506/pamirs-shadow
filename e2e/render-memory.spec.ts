import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';

test('повторные переходы удерживают кеши в бюджете, вода использует малый временный буфер', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?room=c_roof&ab=all&hd=2&perf=1');
  await page.waitForFunction(() => !!(window as unknown as { __dev?: DevApi }).__dev);
  const snapshots = await page.evaluate(() => {
    const w = window as unknown as { __dev: DevApi; __game: Game; __loop: Loop };
    w.__loop.stop();
    // На берегу и у ворот врагов нет. Утёс и стена нужны, чтобы реально сменить их зоны/листы.
    const route = [
      'c_market',
      'v_river',
      'v_gorge',
      'l_shore',
      'l_cliffs',
      'l_deep',
      'k_pool',
      'h_wall',
      'c_roof',
    ];
    const out = [];
    for (let lap = 0; lap < 2; lap++) {
      for (const id of route) {
        w.__dev.tp(id);
        // Фреймы реально рисуются: update/fuzz сами по себе не строят ленивые спрайты.
        w.__game.render(1);
        w.__game.render(1);
        out.push(w.__dev.renderStats());
      }
    }
    return out;
  });
  expect(snapshots).toHaveLength(18);
  for (const s of snapshots) {
    expect(s.canvases.enabled).toBe(true);
    expect(s.caches.bytes).toBeLessThanOrEqual(s.caches.budgetBytes);
    for (const c of s.caches.caches) {
      expect(c.bytes, `${s.room}: ${c.name}`).toBeLessThanOrEqual(c.budgetBytes);
      if (c.maxEntries !== null) expect(c.entries, c.name).toBeLessThanOrEqual(c.maxEntries);
      if (c.name === 'backgrounds') expect(c.rejected).toBe(0);
    }
    expect(s.liquids?.scratchPeakBytes ?? 0).toBeLessThanOrEqual(256 * 256 * 4);
    if (s.liquids) expect(s.liquids.staticBytes).toBeLessThanOrEqual(s.liquids.previousStaticBytes);
  }
  const shore = snapshots.find((s) => s.room === 'l_shore')!.liquids!;
  expect(shore.staticBytes).toBeLessThan(shore.previousStaticBytes / 2);
  expect(snapshots.at(-1)!.caches.caches.find((c) => c.name === 'enemy-sprites')!.evictions).toBeGreaterThan(
    0,
  );
  expect(errors).toEqual([]);
});
