import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test('Горячий ключ: обе сухие двери проходятся одним пальцем', async ({ browser, baseURL }, info) => {
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 1, serviceWorkers: 'block',
  });
  try {
    const page = await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=v_pass&ab=dash,pogo,wall&hd=1', baseURL).href);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.def.id === 'v_pass');
    // Isolate the seam in the preceding room. The keyboard test separately
    // covers the ordinary saved-slot path and all Spring interactions.
    await page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      const v = p.player;
      p.loadRoom('v_pass', { x: 85.5 * 16 - v.body.w / 2, y: 11 * 16 - v.body.h });
    });
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { room: p.def.id, y: p.player.bottom / 16, grounded: p.player.onGround, hp: p.hp };
    });
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_pass', y: 11, grounded: true, hp: 5 });
    const touch = new FannTouch(page, await mobile.newCDPSession(page));
    await touch.stick(28, 0);
    await touch.mask(BIT.right);
    await expect.poll(async () => (await state()).room, { timeout: 15_000 }).toBe('v_spring');
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_spring', y: 28, grounded: true, hp: 5 });
    await liveFrames(page, 16);
    await page.screenshot({ path: info.outputPath('spring-touch-entry.png') });

    await touch.stick(-28, 0);
    await touch.mask(BIT.left);
    await expect.poll(async () => (await state()).room, { timeout: 15_000 }).toBe('v_pass');
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ room: 'v_pass', y: 11, grounded: true, hp: 5 });
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ keyboard: 0, synthetic: 0, maxActive: 1 });
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  } finally {
    await mobile.close();
  }
});
