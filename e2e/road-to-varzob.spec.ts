import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, type FannWindow } from './fann-input';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Дорога в Варзоб: Навесы, каретка под весом, возврат и открытие обоих подходов', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'v_foot', abilities: ['dash'], coins: 51,
      visited: ['c_boss', 'v_foot'], flags: { 'boss:serpent': 1, c_dispatch_done: 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const fail = (msg: string) => { throw new Error(msg + ': ' + JSON.stringify({ ...d.state(), feet: p.player.bottom })); };
    const go = (keys: string, done: () => boolean, label: string, n = 360) => {
      for (let i = 0; i < n && !done(); i++) step(keys);
      if (!done()) fail(label);
    };
    const at = (x: number) => {
      const arrow = p.player.cx > x ? 'left' : 'right';
      go(arrow, () => arrow === 'left' ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
      step('', 8);
    };
    const jumpTo = (x: number, feet: number) => {
      step('', 6);
      for (let i = 0; i < 65; i++) {
        const aim = Math.abs(p.player.cx - x) > 6 ? (p.player.cx < x ? 'right' : 'left') : '';
        step(i < 24 ? (aim ? aim + '+jump' : 'jump') : aim);
        if (i > 13 && p.player.onGround && p.player.bottom <= feet && Math.abs(p.player.cx - x) < 25) return;
      }
      fail('Уступ ' + x + '/' + feet);
    };
    const talk = () => {
      step('up');
      for (let i = 0; i < 40 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
      step('', 9);
      if (p.modal) fail('Не закончился разговор');
    };
    const flag = (id: string) => p.save.flags[id] ?? 0;
    const gates = () => [
      p.map.solidRect(14 * 16, 5, 8, 8),
      p.map.solidRect(59 * 16 + 1, 13 * 16, 8, 8),
    ];
    d.tp('v_foot', 21, 14);
    step('', 7);
    const blocked = gates();
    talk();
    step('', 35);
    const started = flag('v_road_brief');

    at(285);
    go('left+jump', () => p.player.cx < 191, 'прыжок через люк Телебашни');
    go('left', () => p.def.id === 'v_road_canopies', 'выход под навесы');
    at(350);
    jumpTo(356, 192);
    go('left+jump', () => p.player.cx < 295, 'перепрыгнуть гребень');
    step('left+dash');
    go('left', () => p.def.id === 'v_road_transfer', 'уйти к каретке');

    const car = p.ents.find((e) => 'first' in e && e.first === 320)!;
    if (!car) fail('Нет каретки');
    const board = () => {
      at(421);
      jumpTo(420, 208);
      jumpTo(345, 176);
    };
    at(56);
    step('up');
    step('jump', 25);
    step('up');
    step('', 35);
    const groundDoesNotWork = !flag('v_road_signal') && !flag('v_road_crossed') && car.x === 320;
    board();
    step('', 25);
    const movedWithWeight = car.x < 290;
    step('down+jump');
    step('', 28);
    const stopped = car.x;
    step('', 15);
    const stopsWithoutWeight = car.x === stopped && stopped > 96;
    at(424);
    step('up');
    const reset = car.x === 320;
    board();
    go('', () => flag('v_road_crossed') > 0, 'доехать до упора');
    step('down+jump');
    step('', 35);
    at(56);
    step('up');
    const floorStillNoFlag = !flag('v_road_signal') && p.player.bottom === 240;
    at(424);
    step('up');
    const recallFromWest = car.x === 320 && flag('v_road_crossed') === 1;
    board();
    go('', () => car.x === 96, 'доехать после вызова');

    go('left', () => p.player.cx < 61, 'перейти к флажку');
    step('', 9);
    step('up');
    const signal = flag('v_road_signal');
    go('right', () => p.def.id === 'v_road_canopies', 'обратно под навесы');
    at(126);
    jumpTo(124, 192);
    go('right+jump', () => p.player.cx > 189, 'прыгнуть обратно через гребень');
    step('right+dash');
    go('right', () => p.def.id === 'v_foot', 'возвращение на остановку');
    at(191);
    go('right+jump', () => p.player.cx > 285, 'перепрыгнуть люк обратно');
    at(343);
    talk();
    step('', 40);
    const opened = gates();
    d.tp('v_foot', 15, 2);
    step('', 9);
    for (let i = 0; i < 3 && p.def.id !== 'v_river'; i++) d.drive([['jump', 32], ['', 8]]);
    const north = p.def.id;
    d.tp('v_foot', 57, 14);
    go('right', () => p.def.id === 'v_gorge', 'выйти к Камнепаду');
    return { started, blocked, groundDoesNotWork, movedWithWeight, stopsWithoutWeight, reset, floorStillNoFlag, recallFromWest, signal, opened, north, finish: p.def.id, done: flag('v_road_done'), dispatch: flag('c_dispatch_done') };
  });
  expect(state).toEqual({ started: 1, blocked: [true, true], groundDoesNotWork: true, movedWithWeight: true, stopsWithoutWeight: true, reset: true, floorStillNoFlag: true, recallFromWest: true, signal: 1, opened: [false, false], north: 'v_river', finish: 'v_gorge', done: 1, dispatch: 1 });
});

test('До Змея дорога закрыта, старый слот с посещённым Варзобом открывает оба подхода', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'v_foot', abilities: ['dash'], visited: ['v_foot', 'v_river'], flags: {},
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  expect(await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const gates = () => [
      p.map.solidRect(14 * 16, 5, 8, 8),
      p.map.solidRect(59 * 16 + 1, 13 * 16, 8, 8),
    ];
    const old = gates();
    p.save.visited = ['v_foot'];
    d.tp('v_foot', 21, 14);
    d.drive([['', 7], ['up', 1]]);
    const fresh = gates();
    const hint = p.toast?.text;
    d.tp('v_foot', 57, 14);
    d.drive([['', 8], ['left', 87]]);
    const escaped = p.def.id === 'v_foot' && p.player.cx <= 792;
    return { old, fresh, started: p.save.flags.v_road_brief ?? 0, hint, escaped };
  })).toMatchObject({ old: [false, false], fresh: [true, true], started: 0, escaped: true, hint: expect.stringContaining('ещё Змей') });
});

test('Тач: с верхнего настила на каретку, затем к флагу', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=archive169&room=v_road_transfer&tx=26&ty=10&ab=dash&hd=1', baseURL).href);
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { cx: p.player.cx, feet: p.player.bottom, onGround: p.player.onGround, crossed: p.save.flags.v_road_crossed ?? 0, raised: p.save.flags.v_road_signal ?? 0 };
    });
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.player.onGround);
    // Checkpoint: Nasiba has already asked for the signal.
    await page.evaluate(() => { (window as unknown as FannWindow).__dev.play()!.save.flags.v_road_brief = 1; });
    expect(await state()).toMatchObject({ feet: 176, crossed: 0, raised: 0 });
    const cdp = await context.newCDPSession(page);
    // Keep the takeoff and release on exact physics ticks even if CI stalls the
    // page or CDP during a gesture. Input still comes from trusted touch events.
    await page.evaluate(() => (window as unknown as GameWindow).__loop.stop());
    const jump = new FannTouch(page, cdp);
    await jump.button('jump');
    await jump.stick(-24, 0);
    await jump.mask(BIT.left | BIT.jump);
    const x = await page.evaluate(() => {
      const { __game, __dev } = window as unknown as FannWindow;
      const player = __dev.play()!.player;
      for (let i = 0; i < 60 && player.cx > 365; i++) __game.update();
      return player.cx;
    });
    expect(x).toBeLessThanOrEqual(365);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForFunction(() => (window as unknown as FannWindow).__game.input.touchMask === 0);
    await page.evaluate(() => (window as unknown as GameWindow).__loop.start());
    const touch = new FannTouch(page, cdp);
    await expect.poll(async () => (await state()).crossed).toBe(1);
    expect(await state()).toMatchObject({ feet: 176, raised: 0 });
    await touch.stick(-24, 0);
    await touch.mask(BIT.left);
    await expect.poll(async () => (await state()).cx, { intervals: [16, 25, 35] }).toBeLessThanOrEqual(63);
    await touch.release();
    await touch.stick(0, -24);
    await touch.mask(BIT.up);
    await expect.poll(async () => (await state()).raised).toBe(1);
    await touch.release();
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ synthetic: 0, keyboard: 0 });
    expect(audit.maxActive).toBeGreaterThanOrEqual(2);
  } finally {
    await context.close();
  }
});
