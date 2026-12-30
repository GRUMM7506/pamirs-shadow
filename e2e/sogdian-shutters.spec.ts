import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { TouchControls } from '../src/ui/touch';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Чароғ ведёт свет до шахты: обрыв, повтор, противовес и оба подхода к Стражу', async ({ page }) => {
  await page.goto('/?world=archive169&room=r_temple&ab=dash,pogo,wall,swim,light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const go = (keys: string, done: () => boolean, label: string, n = 240) => {
      for (let i = 0; i < n && !done(); i++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const at = (x: number) => {
      const left = p.player.cx > x;
      go(left ? 'left' : 'right', () => left ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
      step('', 8);
    };
    const value = (f: string) => p.save.flags[f] ?? 0;
    const blocked = (x: number) => p.map.solidRect(x * 16 + 3, 14 * 16, 8, 8);
    d.tp('r_market', 5, 14);
    step('left+jump', 70);
    step('left', 65);
    const marketBlocked = p.def.id === 'r_market' && blocked(0);
    d.tp('r_temple', 21, 14);
    step('light', 60);
    at(284);
    go('left+jump', () => p.player.cx < 171, 'перепрыгнуть камни у входа');
    go('left', () => p.def.id === 'r_sogd_rail', 'войти из Храма огня');
    at(392);
    step('light', 26);
    go('left+light', () => p.player.cx < 301, 'начать проводку');
    step('', 8);
    const broken = p.toast?.text;
    go('left+light', () => p.player.cx < 188, 'не подхватить свет посередине');
    step('', 6);
    const closedAfterBreak = p.map.solidRect(7 * 16, 15 * 16, 8, 8);
    const flagAfterBreak = value('r_sogd_rail');

    at(423);
    step('right');
    step('attack', 25);
    const refilled = p.light === p.save.lightMax;
    at(392);
    step('light', 27);
    go('left+light', () => value('r_sogd_rail') > 0, 'довести свет непрерывно');
    step('', 45); // дождаться подъёма решётки
    go('left', () => p.player.cx < 135, 'над шахтой');
    go('', () => p.def.id === 'r_sogd_daylight', 'спуститься к противовесу');
    const shortcutClosed = blocked(29);
    step('', 22);
    for (let i = 0; i < 7 && p.player.y < 218; i++) {
      step('down+jump');
      step('', 20);
    }
    go('right+light', () => p.player.cx >= 268, 'пройти мимо огонька');
    step('', 8);
    step('up');
    const restored = p.toast?.text;
    step('', 50);
    const shortcutOpen = !blocked(29);
    go('right', () => p.def.id === 'r_market', 'срезка на рынок');

    const marketOpen = !blocked(0);
    go('left', () => p.def.id === 'r_sogd_daylight', 'вернуться с рынка');

    p.gainLight(p.save.lightMax);
    d.tp('r_well', 24, 14);
    step('light', 80);
    go('left', () => p.def.id === 'r_boss', 'войти из Колодца');
    p.gainLight(p.save.lightMax);
    d.tp('r_crypt', 4, 14);
    step('light', 55);
    at(405);
    step('light', 65);
    go('right', () => p.def.id === 'r_boss', 'войти из Склепа');
    return { broken, closedAfterBreak, flagAfterBreak, restored, shortcutClosed, shortcutOpen, marketBlocked, marketOpen, refilled, rail: value('r_sogd_rail'), done: value('r_sogd_shutters') };
  });
  expect(state).toMatchObject({ closedAfterBreak: true, flagAfterBreak: 0, shortcutClosed: true, shortcutOpen: true, marketBlocked: true, marketOpen: true, refilled: true, rail: 1, done: 1 });
  expect(state.broken).toContain('Жилка погасла');
  expect(state.restored).toContain('Дневная щель открыта');
});

test('Обычные лампы не дают обойти главу, а старый слот после Стража сохраняет доступ', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'r_well', abilities: ['dash', 'pogo', 'wall', 'swim', 'light'], coins: 83,
      visited: ['r_well', 'r_boss'], flags: { 'boss:bronze': 1, 'well:open': 1, 'crypt:open': 1 },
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
    const old = { coins: p.save.coins, bronze: p.save.flags['boss:bronze'], shutters: p.save.flags.r_sogd_shutters ?? 0 };
    d.tp('r_well', 7, 14);
    d.drive([['left', 90]]);
    const oldWell = p.def.id;
    d.tp('r_crypt', 24, 14);
    d.drive([['right', 90]]);
    const oldCrypt = p.def.id;

    // Возвращаем состояние до победы, но оставляем старые светильники зажжёнными.
    delete p.save.flags['boss:bronze'];
    p.save.bosses = p.save.bosses.filter((boss) => boss !== 'bronze');
    d.tp('r_well', 7, 14);
    d.drive([['left+jump', 72], ['left', 75]]);
    const freshWell = p.def.id;
    d.tp('r_crypt', 24, 14);
    d.drive([['right+jump', 72], ['right', 75]]);
    const freshCrypt = p.def.id;
    return { old, oldWell, oldCrypt, freshWell, freshCrypt };
  });
  expect(state).toEqual({ old: { coins: 83, bronze: 1, shutters: 0 }, oldWell: 'r_boss', oldCrypt: 'r_boss', freshWell: 'r_well', freshCrypt: 'r_crypt' });
});

test('Шахта: четыре уступа возвращают к Храму обычными прыжками', async ({ page }) => {
  await page.goto('/?world=archive169&room=r_sogd_daylight&tx=21&ty=14&ab=light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const path = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!, h = p.player;
    p.slot = -1;
    const hp = p.hp;
    const step = (keys = '', count = 1) => d.drive([[keys ? keys + '+light' : 'light', count]]);
    const fail = (label: string) => { throw Error(label + ': ' + JSON.stringify({ ...d.state(), bottom: h.bottom })); };
    const move = (x: number, floor: number) => {
      for (let i = 0; i < 150 && Math.abs(h.cx - x) >= 2; i++) step(h.cx < x ? 'right' : 'left');
      step('', 8);
      if (h.bottom !== floor || Math.abs(h.cx - x) > 7) fail('Не достиг края ступени');
    };
    const treads: number[] = [];
    const jump = (x: number, floor: number) => {
      step('', 6);
      for (let i = 0; i < 80; i++) {
        step(Math.abs(h.cx - x) < 4 ? 'jump' : h.cx < x ? 'right+jump' : 'left+jump');
        if (h.onGround && h.bottom === floor) break;
      }
      if (!h.onGround || h.bottom !== floor) fail('Не взял ступень');
      treads.push(h.bottom);
    };
    step('', 8);
    jump(348, 192); move(313, 192);
    jump(310, 144); move(233, 144);
    jump(233, 96); move(169, 96);
    jump(169, 48); move(129, 48);
    step('', 4);
    for (let i = 0; i < 90 && p.def.id === 'r_sogd_daylight'; i++) step('jump');
    return { treads, room: p.def.id, safe: p.hp === hp };
  });
  expect(path).toEqual({ treads: [192, 144, 96, 48], room: 'r_sogd_rail', safe: true });
});

test('Тач: от чаши до шахты с двумя пальцами, без потери здоровья', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/?world=archive169&room=r_sogd_rail&tx=24&ty=14&ab=light&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`).href);
    await page.waitForFunction(() => {
      const p = (window as unknown as GameWindow).__dev?.play();
      return p && p.player.onGround;
    });
    const light = await page.evaluate(() => {
      const touch = (window as unknown as { __touch: TouchControls }).__touch;
      const canvas = document.querySelector('canvas')!, r = canvas.getBoundingClientRect();
      const btn = touch.buttons().find((b) => b.id === 'light')!;
      return { x: r.left + btn.x * r.width / canvas.width, y: r.top + btn.y * r.height / canvas.height, id: 1 };
    });
    const state = () => page.evaluate(() => {
      const p = (window as unknown as GameWindow).__dev.play()!;
      return { room: p.def.id, hp: p.hp, rail: p.save.flags.r_sogd_rail ?? 0, hint: p.toast?.raw ?? p.toast?.text };
    });
    const original = await state();
    const stick = { x: 157, y: 292, id: 2 };
    const cdp = await context.newCDPSession(page);
    const act = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: typeof light[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await act('touchStart', [light]);
    await expect.poll(async () => (await state()).hint).toContain('влево');
    await act('touchStart', [light, stick]);
    await act('touchMove', [light, { ...stick, x: 95 }]);
    await expect.poll(async () => (await state()).rail).toBe(1);
    await expect.poll(async () => (await state()).room).toBe('r_sogd_daylight');
    await act('touchEnd', []);
    expect((await state()).hp).toBe(original.hp);
  } finally {
    await context.close();
  }
});
