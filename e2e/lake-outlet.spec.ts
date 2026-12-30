import { expect, test } from '@playwright/test';
import { MOVE } from '../src/config';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, type FannWindow } from './fann-input';
import { LAKE_WINDOW } from '../src/world/lake-window';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
  __game: { render(a: number): void };
}

for (const journal of [false, true]) {
  test(`Подводный ход: нижний поток, безопасный вдох и выход на Ступени (журнал: ${journal})`, async ({ page }, info) => {
    const entry = journal ? 'l_wreck' : 'l_deep';
    await page.goto(`/?world=archive169&room=${entry}&tx=${journal ? 1 : 3}&ty=12&ab=dash,pogo,wall,swim&hd=1`);
    await page.waitForFunction((entry) => (window as unknown as GameWindow).__dev?.play()?.def.id === entry, entry);
    const result = await page.evaluate(({ journal, fullAir }) => {
      const { __dev: d, __loop: loop, __game: game } = window as unknown as GameWindow;
      loop.stop();
      d.flag('boss:nahang');
      if (journal) d.flag('lake_names_restored');
      const p = d.play()!;
      const h = p.player;
      const until = (input: string | (() => string), done: () => boolean, leg: string, frames = 520) => {
        for (let i = 0; i < frames && !done(); i++) d.drive([[typeof input === 'string' ? input : input(), 1]]);
        if (!done()) throw new Error(leg + ': ' + JSON.stringify({ ...d.state(), cx: h.cx, cy: h.cy, vx: h.body.vx, air: h.air }));
      };
      const depth = (dir: string, y: number) => () =>
        dir + (h.cy < y - 2 ? '+down' : h.cy > y + 2 ? '+up' : '');
      const trace = () => ({ x: h.cx, y: h.cy, air: h.air, hp: p.hp });
      if (p.def.id === 'l_deep') {
        until(depth('left', 197), () => p.def.id === 'l_wreck', 'выход из Глубины');
        until(depth('left', 195), () => h.cx < 378, 'восточный борт');
        until('up', () => h.cy <= 143, 'вода над катером');
        until(depth('left', 143), () => h.cx < 270, 'под воздушным карманом катера');
        until('up', () => h.air >= fullAir, 'вдох перед длинным ходом');
        until('down', () => h.cy >= 90, 'вернуться под воду у катера');
        until(depth('left', 91), () => h.cx < 59, 'над медузой к западному борту');
        until(() => 'down' + (h.cx > 59 ? '+left' : ''), () => h.cy >= 193, 'спуск к Подводному ходу');
      }
      until(depth('left', 197), () => p.def.id === 'l_tunnel', 'стык с катером');
      const hp = p.hp;
      until(depth('left', 197), () => h.cx < 23 * 16 - 0.1, 'вход в нижний поток');
      const cue = p.toast?.text;
      let pushedBack = false;
      for (let n = 0; n < 100; n++) {
        d.drive([[depth('left', 197)(), 1]]);
        pushedBack ||= h.body.vx > 0.2;
      }
      const lower = trace();
      until(() => 'up' + (h.cx < 365 ? '+right' : h.cx > 377 ? '+left' : ''),
        () => h.air === fullAir && h.cy <= 86, 'вдох у пузырьков');
      const breath = trace();
      until('down', () => h.cy >= 123, 'глубина верхнего потока');
      until(depth('left', 123), () => h.cx < 11 * 16, 'верхний поток');
      const upper = trace();
      const current = p.current(h.cx, h.cy);
      if (journal) {
        d.drive([['', 18]]);
        game.render(1);
      }
      return { lower, pushedBack, breath, upper, current, cue, hp };
    }, { journal, fullAir: MOVE.airMax });

    expect(result.pushedBack).toBe(true);
    expect(result.lower.x).toBeGreaterThan(22 * 16);
    expect(result.cue).toContain('У пузырьков');
    expect(result.lower.air).toBeLessThan(MOVE.airMax);
    expect(result.breath.air).toBe(MOVE.airMax);
    expect(result.current).toBeLessThan(0);
    expect(result.upper.hp).toBe(result.hp);
    if (process.env.LAKE_SHOTS && journal)
      await page.locator('canvas').first().screenshot({ path: info.outputPath('lake-two-currents.png') });
    const shore = await page.evaluate((flags) => {
      const d = (window as unknown as GameWindow).__dev;
      const p = d.play()!;
      const h = p.player;
      for (let n = 0; n < 120 && h.cx > 90; n++) {
        d.drive([['left' + (h.cy < 121 ? '+down' : h.cy > 125 ? '+up' : ''), 1]]);
      }
      for (let n = 0; n < 160 && h.air < 600; n++) d.drive([['up', 1]]);
      const start = d.state();
      const path = d.drive([['left+jump', 42], ['left', 40]])
        .filter((_, i) => i % 5 === 0).map((f) => [f.x, f.y, f.vy, f.water]);
      return { start, path, room: p.def.id, hp: p.hp, modal: !!p.modal, consent: p.save.flags[flags.consent], position: p.save.flags[flags.position], state: d.state() };
    }, LAKE_WINDOW);
    expect(shore, JSON.stringify(shore)).toMatchObject({ room: 'r_stair', hp: result.hp, modal: false });
    expect(shore.consent).toBeUndefined();
    expect(shore.position).toBeUndefined();
  });
}

test('касание одним пальцем: вдох и движение влево между потоками', async ({ browser }, info) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=archive169&room=l_tunnel&tx=23&ty=12&ab=dash,pogo,wall,swim&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`).href);
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev?.play()?.player.inWater);
    const start = await page.evaluate(() => {
      const d = (window as unknown as GameWindow).__dev;
      d.flag('boss:nahang');
      return d.play()!.hp;
    });
    const touch = new FannTouch(page, await context.newCDPSession(page));
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()?.toast?.text.includes('У пузырьков'));
    if (process.env.LAKE_SHOTS)
      await page.locator('canvas').first().screenshot({ path: info.outputPath('lake-mobile-entry.png') });
    await touch.stick(0, -42);
    await touch.mask(BIT.up);
    await page.waitForFunction(() => {
      const h = (window as unknown as GameWindow).__dev.play()!.player;
      return h.cy <= 86 && h.air >= 600;
    });
    await touch.release();
    await touch.stick(0, 42);
    await touch.mask(BIT.down);
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.player.cy > 132);
    await touch.release();
    await touch.stick(-42, 0);
    await touch.mask(BIT.left);
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev.play()!.player.cx < 178);
    await touch.release();
    const crossed = await page.evaluate(() => {
      const w = window as unknown as FannWindow;
      const p = w.__dev.play()!;
      return { hp: p.hp, audit: w.__fannTouchAudit };
    });
    expect(crossed.hp).toBe(start);
    expect(crossed.audit.maxActive).toBe(1);
    expect(crossed.audit.keyboard).toBe(0);
    expect(crossed.audit.synthetic).toBe(0);
    expect(crossed.audit.trusted.pointermove).toBeGreaterThanOrEqual(3);
  } finally {
    await context.close();
  }
});
