import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Дежурная: учёба, безопасный тайм-аут, доставка голоса и проход на Площадь', async ({ page }) => {
  await page.goto('/?room=c_teahouse&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const until = (keys: string, done: () => boolean, label: string) => {
      for (let n = 0; n < 550 && !done(); n++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const enter = (keys: string, room: string) => until(keys, () => p.def.id === room, room);
    const at = (x: number) => {
      const dir = p.player.x < x ? 'right' : 'left';
      until(dir, () => dir === 'right' ? p.player.x >= x : p.player.x <= x, 'x=' + x);
      step('', 10);
    };
    const jump = () => { step('jump', 43); step('', 6); };
    const flag = (name: string) => !!p.save.flags['c_dispatch_' + name];
    const talk = () => {
      step('up');
      const opened = !!p.modal;
      for (let i = 0; i < 25 && p.modal; i++) d.drive([['', 16], ['confirm', 1], ['', 13]]);
      if (p.modal) throw new Error('Реплики не закончились');
      return opened;
    };
    d.tp('c_teahouse', 27, 14);
    enter('right', 'c_dispatch_room');
    at(267);
    const started = flag('start_frame');
    const spoke = talk();
    enter('right', 'c_dispatch_practice');
    at(226);
    const walked = flag('dash');
    at(194);
    step('right+dash', 14);
    const ran = flag('dash');
    enter('right', 'c_dispatch_yard');
    at(97);
    const hp = p.hp;
    step('up');
    step('', 133);
    const timeout = p.toast?.text;
    at(257);
    step('right+dash', 14);
    const late = flag('signal');
    at(97);
    step('up');
    until('right', () => p.player.x >= 255, 'бежать к рамке');
    step('right+dash', 16);
    const signalled = flag('signal');
    const safe = p.hp === hp;
    enter('right', 'c_dispatch_shaft');
    at(224);
    for (let i = 0; i < 7 && p.def.id === 'c_dispatch_shaft'; i++) jump();
    const switchRoom = p.def.id;
    at(166);
    step('up');
    const called = flag('called');
    const beforeReply = flag('done');
    enter('left', 'c_dispatch_window');
    at(304);
    const reply = talk();
    const lap = p.save.flags.c_dispatch_lap_frames;
    at(232);
    step('down+jump');
    enter('', 'c_dispatch_yard');
    enter('left', 'c_dispatch_practice');
    enter('left', 'c_dispatch_room');
    enter('left', 'c_teahouse');
    at(232);
    enter('', 'c_underpass');
    enter('left', 'c_boss');
    localStorage.setItem('pamir_shadow_last', '0');
    return { started, spoke, walked, ran, timeout, late, signalled, safe, switchRoom, called, beforeReply, reply, lap, room: p.def.id };
  });
  expect(result).toMatchObject({
    started: true, spoke: true, walked: false, ran: true, timeout: expect.stringContaining('Сигнал погас'),
    late: false, signalled: true, safe: true, switchRoom: 'c_dispatch_switch', called: true, beforeReply: false,
    reply: true, room: 'c_boss',
  });
  expect(result.lap).toBeGreaterThan(100);

  await page.goto('/?hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const loaded = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('c_underpass', 14, 14);
    return { open: !p.map.solidRect(2 * 16, 9 * 16, 8, 8), lap: p.save.flags.c_dispatch_lap_frames };
  });
  expect(loaded).toEqual({ open: true, lap: result.lap });
});

test('Доступ к Змею закрыт с обеих сторон до вызова, но старому слоту его не запирают', async ({ page }) => {
  await page.goto('/?room=c_underpass&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const doors = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const east = p.map.solidRect(2 * 16, 9 * 16, 8, 8);
    d.tp('c_depot', 24, 14);
    const west = p.map.solidRect(28 * 16, 9 * 16, 8, 8);
    d.flag('boss:serpent');
    d.tp('c_underpass', 14, 14);
    const oldEast = p.map.solidRect(2 * 16, 9 * 16, 8, 8);
    d.tp('c_depot', 24, 14);
    const oldWest = p.map.solidRect(28 * 16, 9 * 16, 8, 8);
    return { east, west, oldEast, oldWest, done: !!p.save.flags.c_dispatch_done };
  });
  expect(doors).toEqual({ east: true, west: true, oldEast: false, oldWest: false, done: false });
});

test('Старый слот после Змея загружается и сохраняет доступ к Площади', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'c_teahouse', abilities: ['dash'], coins: 73,
      flags: { 'boss:serpent': 1, c_depot_gate: 1 }, bosses: ['serpent'],
    }));
    localStorage.setItem('pamir_shadow_last', '0');
  });
  await page.goto('/?hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('c_underpass', 4, 14);
    d.drive([['left', 50]]);
    return { room: p.def.id, coins: p.save.coins, done: p.save.flags.c_dispatch_done ?? 0 };
  });
  expect(state).toEqual({ room: 'c_boss', coins: 73, done: 0 });
});
