import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { LakeEcho } from '../src/game/entities/lake-echo';
import { LAKE_WINDOW } from '../src/world/lake-window';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

test('память озера появляется на пути в руины после Наҳанга и не останавливает игрока', async ({ page }) => {
  await page.goto('/?world=archive169&room=l_tunnel&ab=swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const readEcho = () => {
      const play = dev.play()!;
      const echo = play.ents.find((entity): entity is LakeEcho => 'turned' in entity);
      if (!echo) throw new Error('Сцена у отражения отсутствует');
      return { visible: echo.visible(play), turned: echo.turned, toast: play.toast?.text ?? '' };
    };

    dev.tp('l_tunnel', 4, 3);
    dev.drive([['', 8]]);
    const before = readEcho();
    dev.flag('boss:nahang');
    dev.tp('l_tunnel', 22, 5);
    dev.drive([['', 8]]);
    const fromAfar = readEcho();
    dev.tp('l_tunnel', 4, 3);
    dev.drive([['', 8]]);
    const onRoute = readEcho();
    const passed = dev.drive([['left', 48]]).at(-1);
    return { before, fromAfar, onRoute, passed };
  });

  expect(result.before.visible).toBe(false);
  expect(result.before.turned).toBe(false);
  expect(result.before.toast).not.toContain('Наше окно');
  expect(result.fromAfar.visible).toBe(true);
  expect(result.fromAfar.turned).toBe(false);
  expect(result.onRoute.turned).toBe(true);
  expect(result.onRoute.toast).toContain('Я ведь сама просила его заколотить');
  expect(result.passed?.room).toBe('r_stair');
  expect(result.passed?.modal).toBe('');
});

test('Ситора решает, а ставня движется только пока курьер держит ворот', async ({ page }, info) => {
  await beginArchiveSlot(page, '/?world=archive169&room=l_tunnel&tx=4&ty=3&ab=swim&hd=1');
  await page.waitForFunction(() => (window as unknown as GameWindow).__dev?.play()?.player.onGround);
  const progress = await page.evaluate((W) => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys = '', n = 1) => d.drive([[keys, n]]);
    const talk = () => {
      step('up'); step('', 2);
      if (!p.modal) throw new Error('Нет разговора с Ситорой');
      for (let i = 0; i < 40 && p.modal; i++) { step('', 12); step('confirm'); }
      if (p.modal) throw new Error('Разговор не завершился');
      step('', 8);
    };
    d.flag('boss:nahang');
    step('', 10);
    talk();
    const consent = p.save.flags[W.consent];
    step('up', 14);
    step('', 20);
    const released = p.save.flags[W.position] ?? 0;
    step('up', 38);
    step('', 50);
    const closed = p.save.flags[W.position];
    d.tp('l_tunnel', 4, 3);
    step('', 8);
    const onReturn = p.save.flags[W.position];
    d.flag('lake_names_restored');
    step('', 4);
    const beforeNewConsent = p.save.flags[W.position];
    talk();
    step('up', 38);
    step('', 15);
    const open = p.save.flags[W.position];
    const saved = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}');
    return { consent, released, closed, onReturn, beforeNewConsent, open, journal: saved.flags?.lake_names_restored };
  }, LAKE_WINDOW);
  expect(progress).toEqual({ consent: 1, released: 0, closed: 1, onReturn: 1, beforeNewConsent: 1, open: 2, journal: 1 });
  if (process.env.LAKE_SHOTS) {
    await page.evaluate(() => (window as unknown as { __game: { render(alpha: number): void } }).__game.render(1));
    await page.locator('canvas').first().screenshot({ path: info.outputPath('lake-window-open.png') });
  }
  await expectArchiveIsolation(page);
});

test('Тач удерживает ворот без повторных нажатий', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const url = new URL('/?world=archive169&room=l_tunnel&tx=4&ty=3&ab=swim&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`);
    await page.goto(url.href);
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev?.play()?.player.onGround);
    await page.evaluate((W) => {
      const d = (window as unknown as GameWindow).__dev;
      d.flag('boss:nahang');
      d.flag(W.consent, 1);
    }, LAKE_WINDOW);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 315, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: 272, id: 1 }] });
    await expect.poll(() => page.evaluate(
      (key) => (window as unknown as GameWindow).__dev.play()!.save.flags[key] ?? 0, LAKE_WINDOW.position,
    )).toBe(1);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await context.close();
  }
});

test('старое сохранение на Ступенях может вернуться к озеру и обратно без новой сцены', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'r_stair', coins: 87, abilities: ['dash', 'pogo', 'wall', 'swim'],
      visited: ['l_tunnel', 'r_stair'], flags: { 'boss:nahang': 1, 'talk:r1': 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => (window as unknown as GameWindow).__dev);
  const playback = await page.evaluate((W) => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 28], ['confirm', 1], ['', 50]]);
    const p = d.play()!;
    const entry = p.def.id;
    const coins = p.save.coins;
    // Перемещаемся к краю того же зала, а стыки в обе стороны проходим обычной ходьбой.
    d.tp('r_stair', 27, 2);
    const back = d.drive([['right', 40]]).at(-1)?.room;
    const pass = d.drive([['left', 43]]).at(-1)?.room;
    return { entry, coins, back, pass, changed: p.save.flags[W.position] ?? 0 };
  }, LAKE_WINDOW);
  expect(playback).toEqual({ entry: 'r_stair', coins: 87, back: 'l_tunnel', pass: 'r_stair', changed: 0 });
});
