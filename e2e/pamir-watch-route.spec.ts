import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

test('Памир: от Ледяного желоба через дежурный пост до святилища', async ({ page }) => {
  await beginArchiveSlot(page, '/?world=archive169&room=p_wind&tx=23&ty=14&ab=dash,pogo,wall,swim,light,double&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const fail = (label: string): never => {
      throw new Error(
        label +
          ': ' +
          JSON.stringify({ ...d.state(), cx: p.player.cx, feet: p.player.bottom, toast: p.toast?.text }),
      );
    };
    const go = (keys: string, cond: () => boolean, label: string, limit = 300) => {
      for (let i = 0; i < limit && !cond(); i++) step(keys);
      if (!cond()) fail(label);
    };
    const enter = (keys: string, room: string) => go(keys, () => p.def.id === room, room);
    const at = (x: number) => {
      const right = p.player.cx < x;
      go(right ? 'right' : 'left', () => (right ? p.player.cx >= x : p.player.cx <= x), 'x=' + x);
      step('', 5);
    };
    const jumpTo = (x: number, height: number, twice = false) => {
      step('', 6);
      for (let i = 0; i < 85; i++) {
        const aim = Math.abs(p.player.cx - x) > 5 ? (p.player.cx < x ? 'right' : 'left') : '';
        const jump = twice ? i < 16 || (i >= 18 && i < 38) : i < 25;
        step(jump ? [aim, 'jump'].filter(Boolean).join('+') : aim);
        if (twice && p.def.id === 'p_shrine') return;
        if (i > 13 && p.player.onGround && p.player.bottom <= height && Math.abs(p.player.cx - x) < 24)
          return;
      }
      fail('Площадка ' + x + '/' + height);
    };

    d.tp('p_glacier', 57, 14);
    const westClosed = p.map.solidRect(59 * 16, 13 * 16, 8, 8);
    d.tp('p_wind', 23, 14);
    const closed = p.map.solidRect(14 * 16, 0, 8, 8);
    enter('right', 'p_watch_gully');
    const hp = p.hp;
    const sideGate = p.map.solidRect(28 * 16, 13 * 16, 8, 8);
    at(205);
    step('attack', 9);
    const sideHit = !!p.save.flags.p_watch_route_clear;
    step('', 14);
    at(222);
    step('jump', 2);
    let falling = false;
    for (let i = 0; i < 55 && !p.save.flags.p_watch_route_clear; i++) {
      const x = p.player.cx;
      if (p.player.body.vy > 0 && p.player.bottom >= 201) falling = true;
      const aim = x < 211 ? 'right' : x > 221 ? 'left' : '';
      step([aim, falling ? 'down+attack' : 'jump'].filter(Boolean).join('+'));
    }
    step('', 26);
    if (!p.save.flags.p_watch_route_clear) fail('Стопор не сдвинут');
    enter('right', 'p_watch_board');

    at(135);
    step('up');
    if (!p.modal) fail('Мадина не ответила');
    for (let i = 0; i < 40 && p.modal; i++)
      d.drive([
        ['', 12],
        ['confirm', 1],
      ]);
    if (p.modal) fail('Разговор не завершился');
    step('', 6);
    const calls = p.save.flags.p_watch_route_call;
    at(184);
    jumpTo(215, 208);
    jumpTo(279, 176);
    jumpTo(366, 144);
    at(409);
    step('up');
    if (!p.save.flags.p_watch_route_ready) fail('Не открылась заслонка');
    enter('left', 'p_watch_gully');
    enter('left', 'p_wind');
    const open = !p.map.solidRect(14 * 16, 0, 8, 8);
    const junctionSign = p.ents.find((e): e is typeof e & { text: string } => 'text' in e && typeof e.text === 'string' && e.x === 26 * 16 + 1 && e.y === 14 * 16)?.text;
    at(359);
    jumpTo(346, 192);
    jumpTo(277, 144);
    jumpTo(190, 96);
    at(196);
    jumpTo(244, 48, true);
    step('', 6);
    if (p.def.id !== 'p_shrine') enter('jump', 'p_shrine');
    at(282);
    go('right+jump', () => p.has('hook'), 'Взять нить света', 42);
    const flags = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}').flags;
    return {
      westClosed,
      closed,
      sideGate,
      sideHit,
      calls,
      open,
      junctionSign,
      safe: p.hp === hp,
      room: p.def.id,
      hook: p.has('hook'),
      saved: [flags?.p_watch_route_clear, flags?.p_watch_route_call, flags?.p_watch_route_ready],
    };
  });
  expect(result).toEqual({
    westClosed: true,
    closed: true,
    sideGate: true,
    sideHit: false,
    calls: 1,
    open: true,
    junctionSign: 'Пост дежурных — вправо. Святилище — наверху.',
    safe: true,
    room: 'p_shrine',
    hook: true,
    saved: [1, 1, 1],
  });
  await expectArchiveIsolation(page);
});

test('Сохранение из святилища перед получением нити света не запирает старый проход', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'archive169:pamir_shadow_slot_0',
      JSON.stringify({
        version: 3,
        room: 'p_wind',
        abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double'],
        coins: 55,
        visited: ['p_wind', 'p_shrine'],
        flags: {},
      }),
    );
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([
      ['', 70],
      ['confirm', 1],
      ['', 30],
      ['confirm', 1],
      ['', 60],
    ]);
    const p = d.play()!;
    const prev = p.def.id;
    const open = !p.map.solidRect(14 * 16, 0, 8, 8);
    return { prev, open, coins: p.save.coins, hook: p.has('hook') };
  });
  expect(result).toEqual({ prev: 'p_wind', open: true, coins: 55, hook: false });
});

test('Ручка не открывает верхний проход до разговора с Мадиной', async ({ page }) => {
  await page.goto('/?world=archive169&room=p_watch_board&tx=25&ty=8&ab=dash,pogo,wall,swim,light,double&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.drive([
      ['', 20],
      ['up', 1],
    ]);
    return { ready: !!p.save.flags.p_watch_route_ready, reply: p.toast?.text };
  });
  expect(result).toEqual({ ready: false, reply: expect.stringContaining('поговори с Мадиной') });
});
