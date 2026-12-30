import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

test('Мельница: два отскока, подъём по стене и обратный путь без потери здоровья', async ({ page }) => {
  await page.goto('/?world=archive169&room=v_mill_store&ab=pogo&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const step = (keys: string, frames: number) => dev.drive([[keys, frames]]).at(-1)!;
    const walkTo = (x: number) => {
      let frame = step('', 1);
      const right = x > frame.x;
      for (let n = 0; n < 200 && (right ? frame.x < x : frame.x > x); n++) frame = step(right ? 'right' : 'left', 1);
      return step('', 14);
    };
    const jumpUp = () => {
      step('jump', 44);
      return step('', 6);
    };
    const drop = () => {
      step('down+jump', 1);
      return step('', 55);
    };
    const bounceLeft = () => {
      dev.drive([['jump+left', 26], ['left+down+attack', 1], ['left', 32]]);
      return step('', 15);
    };

    dev.tp('v_mill_store', 25, 10);
    const start = step('', 8);
    let sluice = start;
    for (let n = 0; n < 4; n++) sluice = jumpUp();
    walkTo(378);
    const middle = bounceLeft();
    walkTo(214);
    const upper = bounceLeft();
    walkTo(77);
    let shaft = upper;
    for (let n = 0; n < 3; n++) shaft = jumpUp();

    const floor = walkTo(198);
    step('right+jump', 16);
    const withoutWall = step('right', 35);
    dev.give('wall');
    for (let n = 0; n < 2; n++) {
      step('right+jump', 15);
      step('right', 3);
    }
    const rest = step('', 30);
    for (let n = 0; n < 4; n++) {
      step('right+jump', 15);
      step('right', 3);
    }
    const paid = walkTo(402);
    const reward = dev.play()!.save.collected.includes('coins:v_mill_counterweight:25,3');
    walkTo(78);
    const backToSluice = drop();
    walkTo(111);
    step('jump+right', 39);
    step('', 26);
    walkTo(249);
    step('jump+right', 47);
    step('', 25);
    walkTo(400);
    const backToStore = drop();
    return { start, sluice, middle, upper, shaft, floor, withoutWall, rest, paid, reward, backToSluice, backToStore };
  });

  expect(result.sluice.room).toBe('v_mill_sluice');
  expect(result.middle.y).toBeLessThan(result.sluice.y);
  expect(result.upper.y).toBeLessThan(result.middle.y);
  expect(result.upper.hp).toBe(result.start.hp);
  expect(result.shaft.room).toBe('v_mill_counterweight');
  expect(result.withoutWall.y).toBe(result.floor.y);
  expect(result.rest.y).toBeLessThan(result.floor.y);
  expect(result.paid.y).toBeLessThan(result.rest.y);
  expect(result.reward).toBe(true);
  expect(result.backToSluice.room).toBe('v_mill_sluice');
  expect(result.backToStore.room).toBe('v_mill_store');
  expect(result.backToStore.hp).toBe(result.start.hp);
});
