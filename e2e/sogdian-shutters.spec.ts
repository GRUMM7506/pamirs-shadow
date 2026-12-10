import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Чароғ ведёт свет до шахты: обрыв, повтор, противовес и оба подхода к Стражу', async ({ page }) => {
  await page.goto('/?room=r_temple&ab=dash,pogo,wall,swim,light&hd=1');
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
    localStorage.setItem('pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'r_well', abilities: ['dash', 'pogo', 'wall', 'swim', 'light'], coins: 83,
      visited: ['r_well', 'r_boss'], flags: { 'boss:bronze': 1, 'well:open': 1, 'crypt:open': 1 },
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
