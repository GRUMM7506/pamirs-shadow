import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test('Перевал: сенсорный прыжок через проём и спуск одним пальцем', async ({ browser, baseURL }, info) => {
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 1, serviceWorkers: 'block',
  });
  try {
    const page = await mobile.newPage();
    await auditTouches(page);
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { id: p.def.id, y: p.player.bottom / 16, ground: p.player.onGround, hp: p.hp };
    });
    await page.goto(new URL('/?world=expedition&room=v_wall&ab=dash,pogo,wall&hd=1', baseURL).href);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.def.id === 'v_wall');
    // Start below the final lip to isolate touch clearance, rather than replay
    // the whole climb; the separate keyboard journey acquires the actual shrine.
    await page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      p.loadRoom('v_wall', { x: 14.5 * 16 - p.player.body.w / 2, y: 5 * 16 - p.player.body.h });
    });
    await expect.poll(state, { timeout: 15_000 }).toEqual({ id: 'v_wall', y: 5, ground: true, hp: 5 });
    const touch = new FannTouch(page, await mobile.newCDPSession(page));
    await touch.button('jump');
    await touch.mask(BIT.jump);
    await liveFrames(page, 29);
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ id: 'v_wall', y: 2, ground: true, hp: 5 });
    await touch.button('jump');
    await touch.mask(BIT.jump);
    await expect.poll(async () => (await state()).id, { timeout: 15_000 }).toBe('v_pass');
    await touch.release();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ id: 'v_pass', y: 30, ground: true, hp: 5 });
    await liveFrames(page, 24);
    await page.screenshot({ path: info.outputPath('pass-touch-arrival.png') });

    await touch.stick(0, 26);
    await touch.mask(BIT.down);
    await expect.poll(async () => (await state()).id, { timeout: 15_000 }).toBe('v_wall');
    await touch.release();
    await expect.poll(async () => {
      const s = await state();
      return s.id === 'v_wall' && s.ground && s.hp === 5 && s.y <= 11;
    }, { timeout: 15_000 }).toBe(true);
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ keyboard: 0, synthetic: 0, maxActive: 1 });
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  } finally {
    await mobile.close();
  }
});
