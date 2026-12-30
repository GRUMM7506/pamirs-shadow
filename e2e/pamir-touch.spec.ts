import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test('Памир trusted touch: лебёдка не работает без страховки и открывает проход после подъёма', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=archive169&room=p_relief_winch&tx=9&ty=14&ab=dash,pogo,wall,swim,light,double,hook&hd=1', baseURL).href);
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { ground: p.player.onGround, cx: p.player.cx, rope: !!p.save.flags.pamir_rope_set, rescued: !!p.save.flags.pamir_relief_done, closed: p.map.solidRect(28 * 16, 12 * 16, 8, 8), message: p.toast?.text ?? '' };
    });
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.player.onGround);
    const touch = new FannTouch(page, await context.newCDPSession(page));
    const action = async () => {
      await touch.stick(0, -24);
      await touch.mask(BIT.up);
      await liveFrames(page, 3);
      await touch.release();
    };
    expect(await state()).toMatchObject({ rope: false, rescued: false, closed: true });
    await action();
    await expect.poll(async () => (await state()).message).toContain('Канат провис');
    expect(await state()).toMatchObject({ rescued: false, closed: true });
    // Checkpoint fixture: the physical hook approach is exercised separately in pamir-relief.spec.ts.
    await page.evaluate(() => { (window as unknown as FannWindow).__dev.play()!.save.flags.pamir_rope_set = 1; });
    await action();
    await expect.poll(async () => (await state()).message).toContain('Я держусь');
    expect(await state()).toMatchObject({ rescued: false, closed: true });
    await expect.poll(async () => (await state()).rescued).toBe(true);
    await expect.poll(async () => (await state()).closed).toBe(false);
    const events = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(events).toMatchObject({ synthetic: 0, keyboard: 0 });
    expect(events.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  } finally {
    await context.close();
  }
});
