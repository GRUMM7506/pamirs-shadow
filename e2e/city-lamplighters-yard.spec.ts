import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { NeonSign } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
  __game: { scene: Play };
}

test('Двор фонарщиков: вывеска мигает перед падением, повтор доступен без потери здоровья', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_laundry_walkways&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __game: game, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const step = (keys: string, frames: number) => dev.drive([[keys, frames]]).at(-1)!;
    const walkTo = (x: number) => {
      let frame = step('', 1);
      const right = x > frame.x;
      for (let n = 0; n < 170 && (right ? frame.x < x : frame.x > x); n++) {
        frame = step(right ? 'right' : 'left', 1);
      }
      return step('', 12);
    };
    const climb = () => {
      walkTo(397);
      step('jump', 42);
      const middle = step('', 4);
      step('jump', 42);
      return { middle, top: step('', 4) };
    };

    dev.tp('c_laundry_walkways', 3, 7);
    const arrival = step('left', 36);
    const sign = game.scene.ents.find((entity): entity is NeonSign => 'flicker' in entity);
    if (!sign) throw new Error('В проходе не найдена мигающая вывеска');
    const launch = walkTo(277);
    let warning = false;
    for (let n = 0; n < sign.period && sign.on; n++) {
      warning ||= sign.flicker();
      step('', 1);
    }
    const missed = step('', 30);
    const retry = climb();

    for (let n = 0; n < sign.period && (!sign.on || sign.phase() >= 50); n++) step('', 1);
    const ready = walkTo(277);
    for (let n = 0; n < 42 && sign.on && !sign.flicker(); n++) step('', 1);
    const signal = sign.flicker();
    const crossing = dev.drive([['jump+left', 18], ['jump+left+dash', 1], ['jump+left', 33]]);
    const landed = step('', 15);
    const signWentDark = !sign.on;

    step('down+jump', 1);
    step('', 35);
    climb();
    const returned = step('right', 46);
    return { arrival, launch, warning, missed, retry, ready, signal, crossing, landed, signWentDark, returned };
  });

  expect(result.arrival.room).toBe('c_lamplighters_yard');
  expect(result.launch.y).toBe(result.arrival.y);
  expect(result.warning).toBe(true);
  expect(result.missed.y).toBeGreaterThan(result.launch.y);
  expect(result.missed.hp).toBe(result.launch.hp);
  expect(result.retry.middle.y).toBeLessThan(result.missed.y);
  expect(result.retry.top.y).toBe(result.launch.y);
  expect(result.ready.y).toBe(result.launch.y);
  expect(result.signal).toBe(true);
  expect(result.crossing.some((frame) => frame.state === 'dash')).toBe(true);
  expect(result.landed.x).toBeLessThan(160);
  expect(result.landed.y).toBe(result.launch.y);
  expect(result.signWentDark).toBe(true);
  expect(result.returned.room).toBe('c_laundry_walkways');
  expect(result.returned.hp).toBe(result.launch.hp);
});
