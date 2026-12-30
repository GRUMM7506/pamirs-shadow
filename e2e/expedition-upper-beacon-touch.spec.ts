import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test('Верхний фонарь: сенсорный порог в обе стороны и розжиг стиком вверх', async ({ browser, baseURL }, info) => {
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 1, serviceWorkers: 'block',
  });
  try {
    const page = await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=v_upper_channel&ab=dash,pogo,wall&hd=1', baseURL).href);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.def.id === 'v_upper_channel');
    const stand = (room: string, x: number, y: number) => page.evaluate(({ room, x, y }) => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
    }, { room, x, y });
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return {
        room: p.def.id, y: p.player.bottom / 16, grounded: p.player.onGround,
        hp: p.hp, lit: p.save.flags.v_upper_lantern || 0,
      };
    });
    await stand('v_upper_channel', 86.5, 28);
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_upper_channel', y: 28, grounded: true, hp: 5, lit: 0 });
    const touch = new FannTouch(page, await mobile.newCDPSession(page));
    await touch.stick(28, 0);
    await touch.mask(BIT.right);
    await expect.poll(async () => (await state()).room, { timeout: 15_000 }).toBe('v_upper_beacon');
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_upper_beacon', y: 45, grounded: true, hp: 5, lit: 0 });
    await touch.stick(-28, 0);
    await touch.mask(BIT.left);
    await expect.poll(async () => (await state()).room, { timeout: 15_000 }).toBe('v_upper_channel');
    await touch.release();

    // Isolate the sensor gesture at the real prop; full climb and autosave
    // are separately verified with physical keyboard input in a normal slot.
    await stand('v_upper_beacon', 67.5, 28);
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_upper_beacon', y: 28, grounded: true, hp: 5, lit: 0 });
    await touch.stick(0, -28);
    await touch.mask(BIT.up);
    await expect.poll(async () => (await state()).lit, { timeout: 15_000 }).toBe(1);
    await touch.release();
    await liveFrames(page, 18);
    await page.screenshot({ path: info.outputPath('beacon-touch-lens-lit.png') });
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ keyboard: 0, synthetic: 0, maxActive: 1 });
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
  } finally {
    await mobile.close();
  }
});
