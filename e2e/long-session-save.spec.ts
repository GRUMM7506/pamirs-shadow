import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Автосохранение длинной сессии сохраняет прогресс и старые отсчёты призрака', async ({ page }) => {
  await page.goto('/?room=c_teahouse&tx=5&ty=14&hd=1');
  await page.waitForFunction(() => !!(window as unknown as Partial<GameWindow>).__dev?.play());
  const original = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    // Writable Play.enter must create a GhostTrail; setting slot after preview does not.
    d.newGame(0);
    d.tp('c_teahouse', 5, 14);
    const p = d.play()!;
    const g = p.trail!;
    const time = 6 * 60 * 60 * 60;
    for (let t = 0; t <= time; t += 10) g.record(t, 'c_teahouse', 80 + t % 400, 240, 'run', 1);
    p.save.room = 'c_teahouse';
    p.save.time = time;
    p.save.coins = 47;
    p.autosave();
    p.save.coins = 49;
    p.save.time += 10;
    g.record(p.save.time, 'c_teahouse', 180, 240, 'idle', -1);
    p.autosave();
    localStorage.setItem('pamir_shadow_last', '0');
    return { early: g.at(90), late: g.at(p.save.time), n: g.n };
  });
  await page.goto('/?hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const restored = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    return { room: p.def.id, coins: p.save.coins, early: p.trail!.at(90),
      late: p.trail!.at(6 * 60 * 60 * 60 + 10), n: p.trail!.n };
  });
  expect(restored.room).toBe('c_teahouse');
  expect(restored.coins).toBe(49);
  expect(restored.early).toEqual(original.early);
  expect(restored.late).toEqual(original.late);
  expect(restored.n).toBeGreaterThanOrEqual(original.n);
});
