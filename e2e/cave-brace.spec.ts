import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { CAVE_BRACE } from '../src/world/cave-brace';

interface W { __dev: DevApi; __loop: Loop; __game: { render(a: number): void } }

test('Капель: ворот можно отпустить, а после защёлки настил несёт и камни больше не падают', async ({ page }, info) => {
  await beginArchiveSlot(page, '/?world=archive169&room=k_drip&tx=8&ty=14&ab=dash,pogo,wall,swim,light&hd=1');
  await page.waitForFunction(() => (window as unknown as W).__dev?.play()?.player.onGround);
  const shot = () => (window as unknown as W).__game.render(1);
  if (process.env.CAVE_BRACE_SHOTS) {
    await page.evaluate(shot);
    await page.locator('canvas').first().screenshot({ path: info.outputPath('before.png') });
  }
  const state = await page.evaluate((flag) => {
    const w = window as unknown as W;
    const d = w.__dev;
    w.__loop.stop();
    d.tp('k_drip', 8, 14);
    const p = d.play()!;
    const step = (keys = '', n = 1) => d.drive([[keys, n]]);
    const stone = () => p.ents.some((e) => !e.dead && 'warn' in e && 'friendly' in e);
    const hasDeck = () => p.map.oneWayCross(234, 177, 201, 10) === 192;
    step('light', 105);
    const before = { stone: stone(), deck: hasDeck() };
    step('light+up', 16);
    step('light', 20);
    const interrupted = p.save.flags[flag] ?? 0;
    const absent = hasDeck();
    step('light+up', 41);
    step('light', 185);
    const after = { stone: stone(), deck: hasDeck(), flag: p.save.flags[flag], health: p.hp };
    w.__game.render(1);
    return { before, interrupted, absent, after };
  }, CAVE_BRACE);
  expect(state).toMatchObject({ before: { stone: true, deck: false }, interrupted: 0, absent: false, after: { stone: false, deck: true, flag: 1 } });
  if (process.env.CAVE_BRACE_SHOTS) await page.locator('canvas').first().screenshot({ path: info.outputPath('after.png') });
  const crossing = await page.evaluate((flag) => {
    const d = (window as unknown as W).__dev;
    const p = d.play()!;
    const oldHp = p.hp;
    const step = (keys = '', n = 1) => d.drive([[keys, n]]);
    const go = (keys: string, done: () => boolean, label: string) => {
      for (let i = 0; i < 210 && !done(); i++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    go('right', () => p.player.cx >= 152, 'подойти к опоре');
    go('right+jump', () => p.player.cx >= 191, 'прыгнуть на левую опору');
    go('right', () => p.player.cx >= 240, 'пешком выйти на стык');
    const feet = p.player.bottom;
    go('right', () => p.def.id === 'k_pool', 'пройти к озеру');
    const newHp = p.hp;
    // Повторный вход восстанавливает доски сразу, не заставляя ещё раз крутить ворот.
    d.tp('k_drip', 22, 13);
    const deck = p.map.oneWayCross(234, 177, 201, 10);
    step('', 7);
    go('left', () => p.player.cx <= 333, 'подойти к правой опоре');
    go('left+jump', () => p.player.cx <= 294, 'запрыгнуть справа');
    go('left', () => p.player.cx <= 236, 'пройти стык обратно');
    const feetBack = p.player.bottom;
    const stored = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}');
    return { feet, feetBack, deck, sameHp: oldHp === newHp, saved: stored.flags?.[flag] };
  }, CAVE_BRACE);
  expect(crossing).toEqual({ feet: 192, feetBack: 192, deck: 192, sameHp: true, saved: 1 });
  await expectArchiveIsolation(page);
});

test('старый слот у озера: обратный ворот работает с экрана телефона', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
        version: 3, room: 'k_pool', coins: 71, abilities: ['dash', 'wall', 'pogo', 'swim', 'light'],
        visited: ['k_drip', 'k_pool'], flags: { 'boss:bronze': 1 },
      }));
      localStorage.setItem('archive169:pamir_shadow_last', '0');
    });
    await page.goto('/?world=archive169');
    await page.waitForFunction(() => (window as unknown as W).__dev);
    const original = await page.evaluate(() => {
      const w = window as unknown as W;
      w.__loop.stop();
      w.__dev.drive([['', 70], ['confirm', 1], ['', 28], ['confirm', 1], ['', 55]]);
      const p = w.__dev.play()!;
      const start = p.def.id;
      const coins = p.save.coins;
      w.__dev.tp('k_pool', 3, 13);
      w.__dev.drive([['left', 31], ['', 17]]);
      const back = p.def.id;
      w.__dev.tp('k_drip', 22, 13);
      w.__dev.drive([['', 10]]);
      w.__loop.start();
      return { start, coins, back };
    });
    expect(original).toEqual({ start: 'k_pool', coins: 71, back: 'k_drip' });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 315, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: 272, id: 1 }] });
    await expect.poll(() => page.evaluate(
      (key) => (window as unknown as W).__dev.play()!.save.flags[key] ?? 0, CAVE_BRACE,
    )).toBe(1);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await context.close();
  }
});
