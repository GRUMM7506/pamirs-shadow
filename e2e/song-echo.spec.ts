import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { SongEcho } from '../src/game/entities/song-echo';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Корни гор: после Сердца тьмы песня меняет имя, не меняя собранные строки', async ({ page }) => {
  await page.goto('/?world=archive169&room=k_root&ab=light,double&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = dev.play()!;
    const echo = () => p.ents.find((e) => e.x === 45 * 16 && 'phase' in e && typeof e.phase === 'number') as SongEcho;
    dev.tp('k_root', 53, 14);
    dev.drive([['', 10]]);
    const before = echo().phase;
    dev.flag('boss:dark');
    dev.tp('k_root', 53, 14);
    dev.drive([['', 10]]);
    const master = echo().phase;
    const flags = { ...p.save.flags };
    dev.drive([['left', 38], ['', 10]]);
    const son = echo().phase;
    const text = p.toast?.text;
    const unchanged = JSON.stringify(flags) === JSON.stringify(p.save.flags);
    return { before, master, son, text, unchanged };
  });
  expect(result.before).toBe(0);
  expect(result.master).toBe(1);
  expect(result.son).toBe(2);
  expect(result.text).toContain('Свет переходит');
  expect(result.unchanged).toBe(true);
});
