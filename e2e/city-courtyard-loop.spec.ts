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

test('Дворы под вывесками: старый слот проходит кольцо и сохраняет открытый люк', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'c_roof', abilities: ['dash'], coins: 117,
      visited: ['c_roof', 'c_shrine', 'c_underpass'], flags: { 'boss:serpent': 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __game: game, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const step = (keys: string, n: number) => dev.drive([[keys, n]]).at(-1)!;
    step('', 70);
    step('confirm', 1);
    step('', 30);
    step('confirm', 1);
    step('', 60);
    const savedBefore = dev.play()?.save;
    if (!savedBefore) throw new Error('Старый слот не открылся через меню');
    const original = { coins: savedBefore.coins, dash: savedBefore.abilities.includes('dash'), serpent: savedBefore.flags['boss:serpent'] };

    const walkTo = (x: number) => {
      let frame = step('', 1);
      const right = x > frame.x;
      for (let n = 0; n < 220 && (right ? frame.x < x : frame.x > x); n++) frame = step(right ? 'right' : 'left', 1);
      return step('', 12);
    };
    const enter = (keys: string, room: string) => {
      for (let n = 0; n < 230; n++) {
        const frame = step(keys, 1);
        if (frame.room === room) return frame;
      }
      throw new Error(`Не удалось перейти в ${room}: ${JSON.stringify(dev.state())}`);
    };
    const jump = () => {
      step('jump', 44);
      return step('', 6);
    };
    const jumpDashLeft = () => {
      dev.drive([['jump+left', 18], ['jump+left+dash', 1], ['jump+left', 33]]);
      return step('', 14);
    };

    dev.tp('c_lantern_stair', 11, 14);
    step('', 6);
    step('down+jump', 1);
    const locked = step('', 45);
    dev.tp('c_underpass', 14, 14);
    step('', 8);
    step('down+jump', 1);
    enter('', 'c_lantern_stair');
    step('', 45);
    walkTo(26);
    enter('left', 'c_laundry_walkways');
    walkTo(388);
    jump();
    jump();
    jump();
    walkTo(278);
    jumpDashLeft();
    enter('left', 'c_lamplighters_yard');

    walkTo(403);
    const sign = game.scene.ents.find((entity): entity is NeonSign => 'flicker' in entity);
    if (!sign) throw new Error('Вывеска не найдена');
    for (let n = 0; n < sign.period && sign.phase() > 10; n++) step('', 1);
    walkTo(277);
    jumpDashLeft();
    walkTo(75);
    step('down+jump', 1);
    enter('', 'c_address_storehouse');
    step('', 80);
    enter('right', 'c_night_yard');
    enter('right', 'c_service_bridge');

    walkTo(82);
    step('attack', 1);
    step('', 38);
    const opened = game.scene.save.flags['c_service_bridge_hatch'];
    walkTo(191);
    jump();
    jump();
    jump();
    jump();
    const closedLoop = jump();
    dev.tp('c_lantern_stair', 11, 14);
    step('', 8);
    step('down+jump', 1);
    const reverse = enter('', 'c_service_bridge');
    const stored = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}') as { flags?: Record<string, number> };
    return { original, locked, opened, closedLoop, reverse, stored };
  });

  expect(result.original).toEqual({ coins: 117, dash: true, serpent: 1 });
  expect(result.locked.room).toBe('c_lantern_stair');
  expect(result.opened).toBe(1);
  expect(result.closedLoop.room).toBe('c_lantern_stair');
  expect(result.reverse.room).toBe('c_service_bridge');
  expect(result.reverse.hp).toBe(result.locked.hp);
  expect(result.stored.flags?.c_service_bridge_hatch).toBe(1);
  expect(result.stored.flags?.['boss:serpent']).toBe(1);
});

test('Ниша ремонтников награждает прыжок с рывком, промах оставляет путь для повтора', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_service_bridge&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __game: game, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const step = (keys: string, frames: number) => dev.drive([[keys, frames]]).at(-1)!;
    const collected = () => game.scene.save.collected.includes('coins:c_service_bridge:23,8');
    dev.tp('c_service_bridge', 13, 8);
    const start = step('', 8);
    step('jump+right', 38);
    const missed = step('', 25);
    const gainedWithoutDash = collected();
    let frame = missed;
    for (let n = 0; n < 150 && frame.x > 213; n++) frame = step('left', 1);
    step('', 12);
    step('jump', 44);
    step('', 5);
    step('jump', 44);
    step('', 5);
    dev.drive([['jump+right', 18], ['jump+right+dash', 1], ['jump+right', 39]]);
    const landed = step('', 20);
    return { start, missed, gainedWithoutDash, landed, gainedWithDash: collected() };
  });
  expect(result.missed.y).toBeGreaterThan(result.start.y);
  expect(result.missed.hp).toBe(result.start.hp);
  expect(result.gainedWithoutDash).toBe(false);
  expect(result.landed.y).toBe(result.start.y);
  expect(result.gainedWithDash).toBe(true);
});
