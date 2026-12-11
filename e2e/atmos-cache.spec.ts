import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

for (const scale of [1, 2] as const) {
  test(`Кэш атмосферы соблюдает бюджет и сохраняет пиксели после возврата (HD ${scale}×)`, async ({ page }) => {
    await page.goto(`/?room=p_glacier&tx=16&ty=14&ab=all&hd=${scale}&atmos=procedural&perf=1`);
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
    const result = await page.evaluate(() => {
      const { __dev: d, __loop: loop } = window as unknown as GameWindow;
      loop.stop();
      const p = d.play()!;
      p.slot = -1;
      const pamir = p.atmos;
      d.tp('v_foot');
      d.tp('p_glacier');
      const nearReturn = p.atmos === pamir;
      d.tp('c_teahouse');
      d.tp('h_gate');
      d.tp('k_bats');
      d.tp('p_glacier');
      const rebaked = p.atmos !== pamir;
      const unchanged = p.atmos.bottom.toDataURL() === pamir.bottom.toDataURL();
      const cache = d.renderStats().caches.caches.find((entry) => entry.name === 'atmosphere')!;
      return { nearReturn, rebaked, unchanged, room: p.def.id, scale: p.atmos.k, bytes: cache.bytes, budget: cache.budgetBytes };
    });
    // При 2× Памир и Варзоб вместе не помещаются в бюджет; в 1× помещаются.
    expect(result).toMatchObject({ nearReturn: scale === 1, rebaked: true, unchanged: true, room: 'p_glacier', scale });
    expect(result.bytes).toBeLessThanOrEqual(result.budget);
  });
}
