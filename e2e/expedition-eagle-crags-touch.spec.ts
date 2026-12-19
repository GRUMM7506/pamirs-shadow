import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test('Орлиные скалы: настоящий розжиг и спуск/возврат одним пальцем', async ({ browser, baseURL }, info) => {
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 1, serviceWorkers: 'block',
  });
  try {
    const page = await mobile.newPage();
    await auditTouches(page);
    const beacon = 'v_upper_beacon', crags = 'v_top';
    await page.goto(new URL('/?world=expedition&room=v_upper_beacon&ab=dash,pogo,wall&hd=1', baseURL).href);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.def.id === 'v_upper_beacon');
    const stand = (x: number, y: number) => page.evaluate(({ x, y }) => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      p.loadRoom('v_upper_beacon', { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
    }, { x, y });
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { room: p.def.id, y: p.player.bottom / 16, ground: p.player.onGround, hp: p.hp, lit: p.save.flags.v_upper_lantern || 0 };
    });
    const touch = new FannTouch(page, await mobile.newCDPSession(page));
    await stand(67.5, 28);
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: beacon, y: 28, ground: true, hp: 5, lit: 0 });
    await touch.stick(0, -28);
    await touch.mask(BIT.up);
    await expect.poll(async () => (await state()).lit, { timeout: 15_000 }).toBe(1);
    await touch.release();

    // Isolate the thresholds using the very same earned flag. The full
    // descent from the lens on a normal save is covered by the keyboard test.
    await stand(45.5, 64);
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: beacon, y: 64, ground: true, hp: 5, lit: 1 });
    await touch.stick(0, 27);
    await touch.mask(BIT.down);
    await expect.poll(async () => (await state()).room, { timeout: 15_000 }).toBe(crags);
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: crags, y: 2, ground: true, hp: 5, lit: 1 });
    await liveFrames(page, 14);
    await page.screenshot({ path: info.outputPath('crags-touch-entry.png') });

    await touch.button('jump');
    await touch.mask(BIT.jump);
    await expect.poll(async () => (await state()).room, { timeout: 15_000 }).toBe(beacon);
    await touch.release();
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ keyboard: 0, synthetic: 0, maxActive: 1 });
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
  } finally {
    await mobile.close();
  }
});
