import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Дежурная: заслонка, безопасный тайм-аут, доставка голоса и проход на Площадь', async ({ page }) => {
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
    step('', 194);
    const timeout = p.toast?.text;
    at(287);
    step('up');
    const late = flag('signal');
    at(97);
    step('up');
    until('right', () => p.player.x >= 280, 'бежать к приёмнику');
    const ranPast = flag('signal');
    step('up');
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
    enter('right', 'c_dispatch_switch');
    enter('right', 'c_last_call');
    at(220);
    const blocked = p.map.solidRect(18 * 16, 13 * 16, 8, 8);
    const aim = (x: number) => {
      for (let i = 0; i < 70 && Math.abs(p.player.cx - x) > 6; i++) step(p.player.cx < x ? 'right' : 'left');
    };
    aim(233);
    for (let i = 0; i < 4 && p.player.bottom > 96; i++) jump();
    if (p.player.bottom !== 96) throw new Error('Левый настил: ' + JSON.stringify(d.state()));
    aim(272);
    step('jump+right', 13);
    until('right', () => p.player.cx >= 401, 'Тяга');
    step('', 10);
    aim(408);
    if (p.player.bottom < 156) { step('down+jump'); step('', 32); aim(408); }
    step('up');
    const shutter = p.save.flags.c_caller_shutter;
    if (!shutter) throw new Error('Тяга не поднята: ' + JSON.stringify({ ...d.state(), feet: p.player.bottom }));
    for (let i = 0; i < 2 && p.player.bottom < 240; i++) { step('down+jump'); step('', 37); }
    at(112);
    aim(120);
    const met = talk();
    const caller = p.save.flags.c_caller_met;
    enter('left', 'c_dispatch_switch');
    enter('left', 'c_dispatch_window');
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
    return { started, spoke, walked, ran, timeout, late, ranPast, signalled, safe, switchRoom, called, beforeReply, reply, blocked, shutter, met, caller, lap, room: p.def.id };
  });
  expect(result).toMatchObject({
    started: true, spoke: true, walked: false, ran: true, timeout: expect.stringContaining('Сигнал погас'),
    late: false, ranPast: false, signalled: true, safe: true, switchRoom: 'c_dispatch_switch', called: true, beforeReply: false,
    reply: true, blocked: true, shutter: 1, met: true, caller: 1, room: 'c_boss',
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

test('Принятый звонок не заменяет встречу; старый слот с посещённой ареной не блокируется', async ({ page }) => {
  await page.goto('/?room=c_teahouse&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const check = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    p.save.flags.c_dispatch_done = 1;
    const routes = () => {
      d.tp('c_underpass', 7, 14);
      const east = p.map.solidRect(2 * 16 + 3, 10 * 16, 8, 8);
      d.tp('c_depot', 23, 14);
      const west = p.map.solidRect(28 * 16 + 3, 10 * 16, 8, 8);
      return [east, west];
    };
    const fresh = routes();
    p.save.visited.push('c_boss');
    return { fresh, previous: routes(), caller: !!p.save.flags.c_caller_met };
  });
  expect(check).toEqual({ fresh: [true, true], previous: [false, false], caller: false });
});


test('Промах над тягой не запирает курьера справа от закрытой заслонки', async ({ page }) => {
  await page.goto('/?room=c_last_call&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const recovered = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    p.save.flags.c_dispatch_done = 1;
    d.tp('c_last_call', 25, 14);
    const hp = p.hp;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    for (let i = 0; i < 2; i++) { step('jump', 43); step('', 7); }
    step('up');
    return { raised: p.save.flags.c_caller_shutter, safe: hp === p.hp };
  });
  expect(recovered).toEqual({ raised: 1, safe: true });
});

test('Тач: рычаг и приёмник двора работают одним стиком, без второго рывка', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const url = new URL('/?room=c_dispatch_yard&tx=6&ty=14&ab=dash&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`);
    await page.goto(url.href);
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
    await expect.poll(() => page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.player.bottom)).toBe(240);
    const cdp = await context.newCDPSession(page);
    const down = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 315, id: 1 }] });
    const move = (x: number, y: number) => cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] });
    const end = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await down();
    await move(90, 272);
    await expect.poll(() => page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.ents.some(
      (e) => 'remaining' in e && Number(e.remaining) > 0,
    )), { intervals: [25, 50, 80] }).toBe(true);
    await move(140, 315);
    await expect.poll(() => page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.player.cx),
      { intervals: [25, 30, 35] }).toBeGreaterThanOrEqual(278);
    await end();
    await down();
    await move(90, 272);
    await expect.poll(() => page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.save.flags.c_dispatch_signal)).toBe(1);
    await end();
  } finally {
    await context.close();
  }
});

test('Старый слот с замкнутой линией не требует тянуть рычаг заново', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'c_dispatch_yard', x: 17 * 16, y: 14 * 16, abilities: ['dash'], coins: 41,
      flags: { c_dispatch_dash: 1, c_dispatch_signal: 1 },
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
    const before = p.def.id;
    d.drive([['right', 200]]);
    return { before, after: p.def.id, coins: p.save.coins, signal: p.save.flags.c_dispatch_signal };
  });
  expect(state).toEqual({ before: 'c_dispatch_yard', after: 'c_dispatch_shaft', coins: 41, signal: 1 });
});

test('Авторский Последний звонок: тяга доступна с обычным рывком', async ({ page }) => {
  await page.goto('/?room=c_last_call&tx=14&ty=14&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const route = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    // Сигнал уже доставлен. Дальше только обычные игровые команды.
    p.save.flags.c_dispatch_done = 1;
    const z = p.player;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const at = (x: number) => {
      for (let i = 0; i < 110 && Math.abs(z.cx - x) > 1; i++) step(z.cx < x ? 'right' : 'left');
      step('', 10);
    };
    const leap = (dir: string, approach: number, dashAt: number, duration: number) => {
      if (approach) step(dir, approach);
      for (let i = 0; i <= duration; i++) step(dir + '+jump' + (i === dashAt ? '+dash' : ''));
      step('', 19);
      return z.bottom;
    };
    const hp = p.hp;
    step('jump', 43); step('', 14); at(215);
    const lower = z.bottom;
    const left = leap('left', 6, 27, 46);
    at(59);
    const upper = leap('right', 5, 27, 46);
    at(243);
    const roof = leap('right', 0, 0, 28);
    for (let i = 0; i < 110 && z.cx < 452; i++) step('right');
    for (let i = 0; i < 15 && z.bottom < 122; i++) step('right');
    for (let i = 0; i < 80 && z.cx > 409; i++) step('left');
    step('jump', 43); step('', 12); step('up');
    return { lower, left, upper, roof, room: p.def.id, safe: p.hp === hp, open: p.save.flags.c_caller_shutter };
  });
  expect(route).toEqual({ lower: 192, left: 144, upper: 96, roof: 48, room: 'c_last_call', safe: true, open: 1 });
});
