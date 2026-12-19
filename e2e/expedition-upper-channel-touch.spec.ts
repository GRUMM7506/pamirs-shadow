import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test('Верхний сток: вход через крышу Ключа и обратный спуск одним пальцем', async ({ browser, baseURL }, info) => {
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 1, serviceWorkers: 'block',
  });
  try {
    const page = await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=v_spring&ab=dash,pogo,wall&hd=1', baseURL).href);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.def.id === 'v_spring');
    // This is only a seam fixture. The keyboard test climbs all Spring
    // ledges from the Pass before entering the same roof opening.
    await page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      p.loadRoom('v_spring', { x: 45.3 * 16 - p.player.body.w / 2, y: 4 * 16 - p.player.body.h });
    });
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { room: p.def.id, y: p.player.bottom / 16, grounded: p.player.onGround, hp: p.hp };
    });
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_spring', y: 4, grounded: true, hp: 5 });
    const touch = new FannTouch(page, await mobile.newCDPSession(page));
    await touch.button('jump');
    await touch.mask(BIT.jump);
    await liveFrames(page, 30);
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_spring', y: 2, grounded: true, hp: 5 });
    await touch.button('jump');
    await touch.mask(BIT.jump);
    await expect.poll(async () => (await state()).room, { timeout: 15_000 }).toBe('v_upper_channel');
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_upper_channel', y: 30, grounded: true, hp: 5 });
    await liveFrames(page, 16);
    await page.screenshot({ path: info.outputPath('channel-touch-arrival.png') });

    await touch.stick(0, 26);
    await touch.mask(BIT.down);
    await expect.poll(async () => (await state()).room, { timeout: 15_000 }).toBe('v_spring');
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_spring', y: 2, grounded: true, hp: 5 });
    await touch.stick(0, 26);
    await touch.mask(BIT.down);
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_spring', y: 4, grounded: true, hp: 5 });
    await touch.release();
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ keyboard: 0, synthetic: 0, maxActive: 1 });
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(4);
  } finally {
    await mobile.close();
  }
});
