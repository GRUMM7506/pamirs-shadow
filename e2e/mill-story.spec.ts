import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { TouchControls } from '../src/ui/touch';
import type { Npc } from '../src/game/entities/npcs';

interface GameWindow { __dev: DevApi; __loop: Loop }

async function speak(page: Page, phase: string): Promise<void> {
  const approach = await page.evaluate(() => {
    const dev = (window as unknown as GameWindow).__dev;
    dev.drive([['', 20]]);
    const p = dev.play()!;
    const halim = p.ents.find((entity): entity is Npc => 'id' in entity && entity.id === 'halim' && 'near' in entity);
    return { ...dev.state(), grounded: p.player.onGround, nearHalim: halim?.near(p) ?? false, playerState: p.player.state };
  });
  expect(approach, phase).toMatchObject({ room: 'v_mill_store', nearHalim: true, grounded: true, playerState: 'normal' });
  await page.evaluate(() => (window as unknown as GameWindow).__dev.drive([['up', 1], ['', 2]]));
  // Окно разговора подгружается асинхронно и может появиться после возврата из dev.drive.
  await expect.poll(() => page.evaluate(() => !!(window as unknown as GameWindow).__dev.play()?.modal), { message: phase }).toBe(true);
  for (let n = 0; n < 22; n++) {
    const open = await page.evaluate(() => {
      const dev = (window as unknown as GameWindow).__dev;
      dev.drive([['confirm', 1], ['', 12], ['confirm', 1], ['', 20]]);
      return !!dev.play()?.modal;
    });
    if (!open) return;
  }
  throw new Error('Разговор с Халимом не завершился');
}

test('Последний помол: привод, сушильня, короткий спуск и доставка Халиму', async ({ page }) => {
  await beginArchiveSlot(page, '/?world=archive169&room=v_mill_store&ab=dash,pogo,wall&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    dev.tp('v_mill_store', 4, 14);
  });
  await speak(page, 'начальный разговор с Халимом');
  expect(await page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.save.flags['q:mill_flour'])).toBe(1);
  const result = await page.evaluate(() => {
    const dev = (window as unknown as GameWindow).__dev;
    const p = dev.play()!;
    const step = (keys: string, frames = 1) => dev.drive([[keys, frames]]).at(-1)!;
    const until = (keys: string, done: () => boolean, leg: string, cap = 300) => {
      for (let n = 0; n < cap && !done(); n++) step(keys);
      if (!done()) throw new Error(leg + ': ' + JSON.stringify(dev.state()));
      return dev.state();
    };
    const walkTo = (x: number) => {
      const right = p.player.x < x;
      until(right ? 'right' : 'left', () => right ? p.player.x >= x : p.player.x <= x, 'пройти к ' + x);
      return step('', 14);
    };
    const jump = () => { step('jump', 44); return step('', 6); };
    const drop = () => { step('down+jump'); return step('', 55); };
    const bounceLeft = () => { step('jump+left', 26); step('left+down+attack'); step('left', 32); return step('', 15); };

    dev.tp('v_mill_store', 25, 10);
    const hp = p.hp;
    for (let n = 0; n < 4; n++) jump();
    walkTo(378); bounceLeft(); walkTo(214); bounceLeft(); walkTo(77);
    for (let n = 0; n < 3; n++) jump();
    walkTo(198);
    for (let n = 0; n < 6; n++) { step('right+jump', 15); step('right', 3); }
    walkTo(267);
    step('right+attack'); step('', 24);
    const clutch = p.save.flags.mill_clutch;
    until('right', () => p.def.id === 'v_mill_drive', 'вход в привод');
    walkTo(166); step('', 50);
    step('down+jump'); step('', 9); step('down+attack'); step('', 40);
    const brake = p.save.flags.mill_brake;
    if (!clutch || !brake) throw new Error('Привод: ' + JSON.stringify({ clutch, brake, state: dev.state() }));
    walkTo(275); step('right+attack'); step('', 25);
    until('right', () => p.def.id === 'v_mill_drying', 'вход в сушильню');
    walkTo(120);
    step('jump+right', 26); step('right+down+attack'); step('right', 28); step('', 20);
    const mid = dev.state();
    walkTo(326);
    for (let n = 0; n < 6; n++) { step('right+jump', 15); step('right', 3); }
    walkTo(411); step('', 20);
    const sack = !!p.save.flags['qi:mill_flour'];
    const high = dev.state();
    walkTo(250); step('', 40);
    step('jump+left', 48); step('', 25);
    until('left', () => p.def.id === 'v_mill_drive', 'возврат из сушильни');
    walkTo(241);
    drop();
    const chute = dev.state();
    until('left', () => p.def.id === 'v_mill_sluice', 'возврат в лоток');
    walkTo(400); drop();
    const store = dev.state();
    for (let n = 0; n < 3 && p.player.bottom < 176; n++) drop();
    walkTo(367); step('jump+left', 35); step('', 35);
    walkTo(65);
    return { clutch, brake, sack, hp, mid, high, chute, store, returned: dev.state(), shortcut: p.save.flags.mill_return };
  });
  expect(result.clutch, JSON.stringify(result)).toBe(1);
  expect(result.brake).toBe(1);
  expect(result.sack).toBe(true);
  expect(result.high.y).toBeLessThan(result.mid.y);
  expect(result.chute.room).toBe('v_mill_bag_chute');
  expect(result.shortcut).toBe(1);
  expect(result.store.room).toBe('v_mill_store');
  expect(result.returned.hp).toBe(result.hp);
  const before = await page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.save.coins);
  await speak(page, 'доставка мешка после обратного маршрута');
  const done = await page.evaluate(() => {
    const p = (window as unknown as GameWindow).__dev.play()!;
    return { coins: p.save.coins, flags: p.save.flags, stored: JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}') };
  });
  expect(done.flags['q:mill_flour']).toBe(2);
  expect(done.coins - before).toBe(70);
  expect(done.stored.flags['q:mill_flour']).toBe(2);
  await speak(page, 'повторный разговор после награды');
  expect(await page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.save.coins)).toBe(done.coins);
  await expectArchiveIsolation(page);
});

test('Стопор требует удар сверху, решётка — обе части привода; прогресс переживает загрузку', async ({ page }) => {
  await beginArchiveSlot(page, '/?world=archive169&room=v_mill_drive&ab=pogo&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = dev.play()!;
    const closed = () => p.map.solidRect(28 * 16, 12 * 16, 8, 8);
    const initial = closed();
    dev.tp('v_mill_drive', 8, 14);
    dev.drive([['', 15], ['right+attack', 1], ['', 25]]);
    const wrong = !!p.save.flags.mill_brake;
    dev.tp('v_mill_drive', 10, 14);
    dev.drive([['jump', 26], ['down+attack', 1], ['', 40]]);
    const brake = p.save.flags.mill_brake;
    const one = closed();
    dev.flag('mill_clutch');
    dev.drive([['', 40]]);
    const both = closed();
    p.autosave();
    return { initial, wrong, brake, one, both, stored: JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}') };
  });
  expect(result.initial).toBe(true);
  expect(result.wrong).toBe(false);
  expect(result.brake).toBe(1);
  expect(result.one).toBe(true);
  expect(result.both).toBe(false);
  expect(result.stored.flags.mill_brake).toBe(1);
  expect(result.stored.flags.mill_clutch).toBe(1);
  await page.evaluate(() => localStorage.setItem('archive169:pamir_shadow_last', '0'));
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const reopened = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    dev.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = dev.play()!;
    if (!p?.save.flags.mill_brake || !p.save.flags.mill_clutch) throw new Error('Прогресс не загрузился через меню');
    dev.tp('v_mill_drive', 16, 14);
    dev.drive([['', 40]]);
    return p.map.solidRect(28 * 16, 12 * 16, 8, 8);
  });
  expect(reopened).toBe(false);
  await expectArchiveIsolation(page);
});

test('Тач: удар вниз снимает стопор, но не заменяет муфту', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const url = new URL('/?world=archive169&room=v_mill_drive&tx=10&ty=14&ab=pogo&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`);
    await page.goto(url.href);
    await page.waitForFunction(() => {
      const p = (window as unknown as GameWindow).__dev?.play();
      return p && p.player.onGround && !(p as unknown as { opening: number }).opening;
    });
    const points = await page.evaluate(() => {
      const touch = (window as unknown as { __touch: TouchControls }).__touch;
      const canvas = document.querySelector('canvas')!, r = canvas.getBoundingClientRect();
      return ['jump', 'attack'].map((id, i) => {
        const btn = touch.buttons().find((b) => b.id === id)!;
        return { x: r.left + btn.x * r.width / canvas.width, y: r.top + btn.y * r.height / canvas.height, id: i + 2 };
      });
    });
    const cdp = await context.newCDPSession(page);
    const act = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: typeof points) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await act('touchStart', [points[0]!]);
    await expect.poll(() => page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.player.bottom),
      { intervals: [20, 25, 30] }).toBeLessThan(207);
    await act('touchEnd', []);
    const stick = { x: 94, y: 295, id: 1 };
    const below = { ...stick, y: 345 };
    await act('touchStart', [stick]);
    await act('touchMove', [below]);
    await act('touchStart', [below, points[1]!]);
    await expect.poll(() => page.evaluate(() => {
      const p = (window as unknown as GameWindow).__dev.play()!;
      return { brake: p.save.flags.mill_brake ?? 0, gate: p.map.solidRect(28 * 16, 12 * 16, 8, 8) };
    })).toEqual({ brake: 1, gate: true });
    await act('touchEnd', []);
  } finally {
    await context.close();
  }
});
