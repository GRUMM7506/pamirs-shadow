import { expect, test } from '@playwright/test';
import type { DialogModal } from '../src/ui/dialog';
import type { Loop } from '../src/engine/loop';
import { runCityName } from './city-name-scenario';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

interface GameWindow {
  __dev: {
    tp(id: string, x: number, y: number): void;
    drive(steps: [string, number][]): unknown;
  };
  __loop: { stop(): void };
  __game: { scene: { toast: { text: string } | null; save: { bosses: string[] }; player: { body: { x: number } } } };
}

test('память вывески появляется на выходе после победы над Змеем', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_boss&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __game: game, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    dev.tp('c_boss', 7, 14);
    dev.drive([['', 15]]);
    const before = game.scene.toast?.text ?? '';
    game.scene.save.bosses.push('serpent'); // повторный вход с сохранением после первой победы
    dev.tp('c_boss', 13, 14);
    dev.drive([['', 12]]);
    const outside = game.scene.toast?.text ?? '';
    dev.drive([['left', 32]]);
    return { before, outside, after: game.scene.toast?.text ?? '', x: game.scene.player.body.x };
  });
  expect(result.before).not.toContain('Манижа');
  expect(result.outside).not.toContain('Манижа');
  expect(result.x).toBeLessThan(11 * 16);
  expect(result.after).toContain('На стекле проступает имя: Манижа');
});

test('с восточного выхода тоже видна Манижа; табло на Телебашне требует настоящего рывка', async ({ page }, info) => {
  await page.goto('/?world=archive169&room=c_boss&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  await runCityName(page, info);
});

test('даже поздний обычный прыжок не достаёт до станка', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_antenna&tx=16&ty=5&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as FannWindow).__dev);
  const landings = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as FannWindow & { __loop: Loop };
    loop.stop();
    d.flag('boss:serpent', 1);
    d.play()!.save.abilities = []; // Remove the ability itself; coyote jumps remain active.
    const results = [];
    for (let run = 10; run <= 28; run++) {
      d.tp('c_antenna', 16, 5);
      d.drive([['', 20], ['left', run]]);
      const frames = d.drive([['left+jump', 40], ['', 20], ['up', 1]]);
      results.push(frames.some((f) => f.x < 11 * 16 && f.y + 20 === 96));
    }
    return results;
  });
  expect(landings).not.toContain(true);
});

test('тач: перепрыгнуть к станку и снять оттиск без клавиатуры', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=archive169&room=c_antenna&tx=15&ty=5&ab=dash&hd=1', baseURL).href);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.player.onGround);
    // Save fixture: the first guardian was beaten on another visit.
    await page.evaluate(() => {
      const { __dev: d } = window as unknown as FannWindow;
      d.flag('boss:serpent', 1);
      d.tp('c_antenna', 15, 5);
    });
    await page.waitForFunction(() => !(window as unknown as FannWindow).__dev.play()?.banner);
    await liveFrames(page, 12);
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { cx: p.player.cx, feet: p.player.bottom, flag: p.save.flags.c_manizha_printed ?? 0 };
    });
    const touch = new FannTouch(page, await context.newCDPSession(page));
    await touch.stick(0, 0); // real touch activates the control labels without moving the courier
    await touch.release();
    await liveFrames(page, 25);
    expect(await page.evaluate(() => (window as unknown as FannWindow).__dev.play()?.toast?.text)).toContain('Рывок');
    await page.screenshot({ path: info.outputPath('city-touch-launch.png') });
    // Keep the physical input real while removing CDP latency from the short-jump window.
    await page.evaluate(() => (window as unknown as FannWindow & { __loop: Loop }).__loop.stop());
    const ticks = (n: number) => page.evaluate((n) => {
      const { __game } = window as unknown as FannWindow;
      for (let i = 0; i < n; i++) __game.update();
    }, n);
    await touch.stick(-24, 0);
    await touch.mask(BIT.left);
    await ticks(1);
    await touch.button('jump');
    await touch.mask(BIT.left | BIT.jump);
    await ticks(5);
    await touch.button('dash', 3);
    await touch.mask(BIT.left | BIT.dash);
    const reached = await page.evaluate(() => {
      const { __game, __dev, __loop } = window as unknown as FannWindow & { __loop: Loop };
      const p = __dev.play()!;
      for (let i = 0; i < 50 && p.player.cx > 97; i++) __game.update();
      __loop.start();
      return p.player.cx <= 97;
    });
    expect(reached).toBe(true);
    await touch.release();
    expect(await state()).toMatchObject({ feet: 96, flag: 0 });
    await touch.stick(0, -24);
    await touch.mask(BIT.up);
    await expect.poll(async () => (await state()).flag).toBe(1);
    await touch.release();
    await page.screenshot({ path: info.outputPath('city-touch-press.png') });
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ synthetic: 0, keyboard: 0 });
    expect(audit.maxActive).toBeGreaterThanOrEqual(3);
  } finally {
    await context.close();
  }
});

test('старый слот: Насиба вспоминает Манижу без оттиска; оттиск переживает загрузку', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'v_foot', abilities: ['dash'], bosses: ['serpent'], coins: 51,
      visited: ['c_boss', 'v_foot'], flags: { 'boss:serpent': 1, c_dispatch_done: 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  const boot = async () => {
    await page.goto('/?world=archive169&hd=1');
    await page.waitForFunction(() => !!(window as unknown as FannWindow).__dev);
    await page.evaluate(() => {
      const w = window as unknown as FannWindow & { __loop: Loop };
      w.__loop.stop();
      w.__dev.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    });
  };
  await boot();
  const before = await page.evaluate(() => {
    const d = (window as unknown as FannWindow).__dev;
    const p = d.play()!;
    d.tp('v_foot', 21, 14);
    d.drive([['', 6], ['up', 1]]);
    const line = (p.modal as DialogModal | null)?.script[0]?.text;
    for (let i = 0; i < 14 && p.modal; i++) d.drive([['', 14], ['confirm', 1]]);
    const brief = p.save.flags.v_road_brief;
    d.tp('c_antenna', 5, 5); // fixture at the workshop; physical crossing covered by the other cases
    d.drive([['', 8], ['up', 1], ['', 12]]);
    const stored = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!);
    return { line, brief, printed: stored.flags.c_manizha_printed, oldFlag: stored.flags.c_dispatch_done, coins: stored.coins };
  });
  expect(before).toEqual({ line: expect.stringContaining('На площади проступило имя: Манижа'), brief: 1, printed: 1, oldFlag: 1, coins: 51 });

  await boot();
  expect(await page.evaluate(() => {
    const d = (window as unknown as FannWindow).__dev;
    const p = d.play()!;
    return { brief: p.save.flags.v_road_brief, printed: p.save.flags.c_manizha_printed, coins: p.save.coins, room: p.def.id };
  })).toEqual({ brief: 1, printed: 1, coins: 51, room: 'v_foot' });
});
