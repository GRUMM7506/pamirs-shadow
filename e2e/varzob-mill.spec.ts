import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

test('Мельничный склад: отскок выводит на полку с наградой, настил возвращает на Перевал', async ({ page }) => {
  await page.goto('/?world=archive169&room=v_pass&ab=dash,pogo&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const step = (keys: string, frames: number) => dev.drive([[keys, frames]]).at(-1)!;
    dev.tp('v_pass', 13, 9);
    let entered = step('', 8);
    for (let n = 0; n < 4; n++) {
      step('jump', 44);
      entered = step('', 6);
    }
    step('right', 17);
    const before = step('', 12);
    const frames = dev.drive([['jump+right', 26], ['right+down+attack', 1], ['right', 53]]);
    const shelf = step('', 12);
    const reward = dev.play()!.save.collected.includes('coins:v_mill_store:26,10');
    // Склон слева спускается к исходному настилу. Перепрыгиваем решётку обратно.
    let back = shelf;
    for (let n = 0; n < 80 && back.x > 365; n++) back = step('left', 1);
    step('', 10);
    step('jump+left', 35);
    for (let n = 0; n < 90 && back.room === 'v_mill_store'; n++) {
      back = step('left', 1);
      if (back.x <= 237) break;
    }
    step('', 15);
    step('down+jump', 1);
    const returned = step('', 48);
    return { entered, before, shelf, reward, returned, hpDuring: Math.min(...frames.map((frame) => frame.hp)) };
  });

  expect(result.entered.room).toBe('v_mill_store');
  expect(result.shelf.y).toBeLessThan(result.before.y);
  expect(result.hpDuring).toBe(result.before.hp);
  expect(result.reward).toBe(true);
  expect(result.returned.room).toBe('v_pass');
});
