import { expect, test, type Page } from '@playwright/test';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

const viewports = [
  { name: 'landscape', width: 844, height: 390, rot: false },
  { name: 'portrait', width: 390, height: 844, rot: true },
];
const abilities = 'dash,pogo,wall,swim,light,double';

async function state(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as FannWindow;
    const p = w.__dev.play()!;
    const dial = p.ents.find((e) => 'selected' in e && 'charge' in e) as { selected: number; charge: number; answered: boolean } | undefined;
    const mirror = p.ents.find((e) => 'part' in e && e.part === 'mirror') as { angle: number } | undefined;
    return {
      room: p.def.id, cx: p.player.cx, feet: p.player.bottom, ground: p.player.onGround,
      hp: p.hp, lighting: p.lighting, toast: p.toast?.text ?? '',
      selected: dial?.selected, charge: dial?.charge, answered: dial?.answered,
      angle: mirror?.angle, echo: p.save.flags.fann_echo_addressed ?? 0,
      aligned: p.save.flags.k_trail_aligned ?? 0, rope: p.save.flags.k_trail_rope ?? 0,
      gate: p.map.solidRect((dial ? 26 : 29) * 16, 12 * 16, 8, 8),
      mask: p.input.touchMask, device: p.input.device,
    };
  });
}

async function moveRight(page: Page, touch: FannTouch, cx: number): Promise<void> {
  const before = (await state(page)).cx;
  await touch.stick(24, 0);
  await touch.mask(BIT.right);
  await page.waitForFunction((cx) => (window as unknown as FannWindow).__dev.play()!.player.cx >= cx, cx);
  await touch.release();
  expect((await state(page)).cx).toBeGreaterThan(before + 8);
}

async function touchEvidence(page: Page, multitouch: boolean, cancelled = false): Promise<void> {
  const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
  expect(audit.synthetic).toBe(0);
  expect(audit.keyboard).toBe(0);
  expect(audit.trusted.pointerdown).toBeGreaterThan(0);
  expect(audit.trusted.pointermove).toBeGreaterThan(0);
  expect(audit.trusted.pointerup).toBeGreaterThan(0);
  if (cancelled) expect(audit.trusted.pointercancel).toBeGreaterThan(0);
  if (multitouch) expect(audit.maxActive).toBeGreaterThanOrEqual(2);
  expect((await state(page)).mask).toBe(0);
  expect((await state(page)).device).toBe('touch');
}

for (const viewport of viewports) {
  test(`Фаны trusted touch ${viewport.name}: спуск, оба неверных адресата, отпускание и отмена, путник и выход`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
    try {
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await auditTouches(page);
      await page.goto(new URL(`/?world=archive169&room=k_fann_echo&tx=5&ty=11&ab=${abilities}&hd=1&safe=12,6,8,10&assets=procedural&atmos=procedural`, baseURL).href);
      await page.waitForFunction(() => !!(window as unknown as FannWindow).__dev?.play());
      await expect.poll(() => page.evaluate(() => (window as unknown as FannWindow).__view().rot)).toBe(viewport.rot);
      await expect.poll(async () => (await state(page)).ground).toBe(true);
      expect(await state(page)).toMatchObject({ feet: 192, echo: 0, gate: true });
      const touch = new FannTouch(page, await context.newCDPSession(page));

      // An actual stick hold drops through the side platform and lands on the cave floor.
      await touch.stick(0, 24);
      await touch.mask(BIT.down);
      await page.waitForFunction(() => {
        const p = (window as unknown as FannWindow).__dev.play()!.player;
        return p.onGround && p.bottom === 240;
      });
      await touch.release();
      await moveRight(page, touch, 241);
      expect(await state(page)).toMatchObject({ selected: 0, charge: 0, echo: 0 });

      // Releasing a partial charge must drain it, not deliver an answer later.
      await touch.button('light');
      await touch.mask(BIT.light);
      await page.waitForFunction(() => {
        const p = (window as unknown as FannWindow).__dev.play()!;
        return p.ents.some((e) => 'charge' in e && Number(e.charge) >= 5);
      });
      const partial = await state(page);
      expect(partial.charge).toBeGreaterThan(0);
      expect(partial.charge).toBeLessThan(38);
      await touch.release();
      await expect.poll(async () => (await state(page)).charge).toBe(0);
      expect(await state(page)).toMatchObject({ answered: false, echo: 0, gate: true, lighting: false });

      await touch.button('light');
      await touch.mask(BIT.light);
      await expect.poll(async () => (await state(page)).answered).toBe(true);
      expect(await state(page)).toMatchObject({ selected: 0, charge: 38, echo: 0, gate: true, toast: expect.stringContaining('На тропе по-прежнему темно') });
      await touch.release();
      await touch.stick(0, -24);
      await touch.mask(BIT.up);
      await expect.poll(async () => (await state(page)).selected).toBe(1);
      await touch.release();

      // OS cancellation must clear the held light, exactly like lifting a finger.
      await touch.button('light');
      await touch.mask(BIT.light);
      await page.waitForFunction(() => {
        const p = (window as unknown as FannWindow).__dev.play()!;
        return p.ents.some((e) => 'charge' in e && Number(e.charge) >= 5);
      });
      expect((await state(page)).charge).toBeLessThan(38);
      await touch.release(true);
      await expect.poll(async () => (await state(page)).charge).toBe(0);
      expect(await state(page)).toMatchObject({ selected: 1, answered: false, echo: 0, gate: true, lighting: false });

      await touch.button('light');
      await touch.mask(BIT.light);
      await expect.poll(async () => (await state(page)).answered).toBe(true);
      expect(await state(page)).toMatchObject({ selected: 1, charge: 38, echo: 0, gate: true, toast: expect.stringContaining('дверь сторожихи') });
      await touch.release();
      await touch.stick(0, -24);
      await touch.mask(BIT.up);
      await expect.poll(async () => (await state(page)).selected).toBe(2);
      await touch.release();
      await touch.button('light');
      await touch.mask(BIT.light);
      await expect.poll(async () => (await state(page)).echo).toBe(1);
      await touch.release();
      await expect.poll(async () => (await state(page)).gate).toBe(false);
      expect(await state(page)).toMatchObject({ selected: 2, charge: 38, echo: 1, gate: false });

      await touch.stick(24, 0);
      await touch.mask(BIT.right);
      await expect.poll(async () => (await state(page)).room, { timeout: 15_000 }).toBe('k_fann_return');
      await touch.release();
      expect((await state(page)).echo).toBe(1);
      await touchEvidence(page, false, true);
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });

  test(`Фаны trusted touch ${viewport.name}: прыжок, зеркало двумя пальцами, поворот без света и выход`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
    try {
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await auditTouches(page);
      await page.goto(new URL('/?world=archive169&room=k_trail_mirror&tx=17&ty=14&ab=dash,pogo,wall,swim,light&hd=1&safe=12,6,8,10&assets=procedural&atmos=procedural', baseURL).href);
      await page.waitForFunction(() => !!(window as unknown as FannWindow).__dev?.play());
      // Initial fixture only: arrive with both marks read. No solution flag is injected.
      await page.evaluate(() => {
        const p = (window as unknown as FannWindow).__dev.play()!;
        Object.assign(p.save.flags, { 'q:fann_trail': 1, k_trail_chalk: 1, k_trail_rim: 1 });
      });
      await expect.poll(() => page.evaluate(() => (window as unknown as FannWindow).__view().rot)).toBe(viewport.rot);
      await expect.poll(async () => (await state(page)).ground).toBe(true);
      expect(await state(page)).toMatchObject({ feet: 240, angle: 0, aligned: 0, rope: 0, gate: true });
      const touch = new FannTouch(page, await context.newCDPSession(page));
      await touch.button('jump');
      await touch.mask(BIT.jump);
      await page.waitForFunction(() => (window as unknown as FannWindow).__dev.play()!.player.bottom < 220);
      await touch.release();
      await expect.poll(async () => (await state(page)).ground).toBe(true);
      expect((await state(page)).feet).toBe(240);
      await moveRight(page, touch, 311);

      const aim = async (angle: number, reply: string) => {
        await touch.button('light', 1);
        await touch.mask(BIT.light);
        await liveFrames(page, 3);
        expect(await state(page)).toMatchObject({ angle, aligned: 0, lighting: true });
        // A separate finger moves the stick while the light finger stays down.
        await touch.stick(0, -24, 2);
        await touch.mask(BIT.light | BIT.up);
        await expect.poll(async () => (await state(page)).toast).toContain(reply);
        expect(await state(page)).toMatchObject({ angle, aligned: 0, gate: true });
        await touch.release();
      };
      const turn = async (angle: number) => {
        expect((await state(page)).lighting).toBe(false);
        await touch.stick(0, -24);
        await touch.mask(BIT.up);
        await expect.poll(async () => (await state(page)).angle).toBe(angle);
        expect(await state(page)).toMatchObject({ aligned: 0, gate: true, lighting: false });
        await touch.release();
      };
      await aim(0, 'мокрый свод');
      await turn(1);
      await aim(1, 'одинарной насечке');
      await turn(2);
      await touch.button('light', 1);
      await touch.mask(BIT.light);
      await liveFrames(page, 6);
      expect(await state(page)).toMatchObject({ angle: 2, aligned: 0, lighting: true, gate: true });
      await touch.stick(0, -24, 2);
      await touch.mask(BIT.light | BIT.up);
      await expect.poll(async () => (await state(page)).aligned).toBe(1);
      await touch.release();
      await expect.poll(async () => (await state(page)).gate).toBe(false);
      expect(await state(page)).toMatchObject({ angle: 2, aligned: 1, rope: 0, gate: false });

      await touch.stick(24, 0);
      await touch.mask(BIT.right);
      await expect.poll(async () => (await state(page)).room, { timeout: 15_000 }).toBe('k_trail_rope');
      await touch.release();
      expect(await state(page)).toMatchObject({ aligned: 1, rope: 0 });
      await touchEvidence(page, true);
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
}
