import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { DialogModal } from '../src/ui/dialog';

type W = Window & { __loop: Loop; __game: Game };
async function city(page: Page) {
  await page.goto('/?world=expedition&room=c_teahouse&ab=dash&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  const tick = (n: number) =>
    page.evaluate((n) => {
      const g = (window as unknown as W).__game;
      for (let i = 0; i < n; i++) g.update();
      const p = g.scene as Play;
      p.banner = null;
      g.render(1);
      return {
        x: p.player.cx,
        y: p.player.bottom,
        flags: p.save.flags,
        collected: p.save.collected,
        coins: p.save.coins,
        lines: (p.modal as DialogModal | null)?.script?.map((l) => l.text) ?? [],
      };
    }, n);
  const stand = async (id: string, x: number, y: number, flags: Record<string, number> = {}) => {
    await page.evaluate(
      ({ id, x, y, flags }) => {
        const p = (window as unknown as W).__game.scene as Play;
        Object.assign(p.save.flags, flags);
        p.loadRoom(id, { x: x * 16 - 5, y: y * 16 - 20 });
      },
      { id, x, y, flags },
    );
    return tick(15);
  };
  const press = async (key: string, n = 1) => {
    await page.keyboard.down(key);
    await tick(n);
    await page.keyboard.up(key);
    return tick(5);
  };
  const talk = async () => {
    await press('ArrowUp');
    await page.waitForFunction(() => !!((window as unknown as W).__game.scene as Play).modal, undefined, {
      timeout: 3000,
    });
    return tick(26);
  };
  const finish = async () => {
    for (let i = 0; i < 14; i++) {
      if (!(await tick(10)).lines.length) return tick(8);
      await press('Enter');
    }
    throw new Error('Dialogue did not close');
  };
  return { tick, stand, press, talk, finish };
}

test('Somon • second cup, no mountain errand, and only one payment for the delivered letter', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 960, height: 720 });
  const { stand, talk, finish, tick } = await city(page);
  await stand('c_teahouse', 24.5, 13);
  expect((await talk()).lines.join(' ')).toContain('Четвёртая линия');
  await finish();
  expect((await talk()).lines).toEqual([
    'У вас там кто-то сидит?',
    'Где?',
    'Я просто хотел сумку поставить.',
    'У меня за спиной поставь. Там свет загородишь.',
  ]);
  await tick(40);
  await page.screenshot({ path: info.outputPath('somon.png') });
  await finish();
  const before = await stand('c_teahouse', 24.5, 13, { 'qi:let_bobo': 1 });
  expect((await talk()).lines.join(' ')).toContain('самовар');
  const paid = await finish();
  expect(paid.coins).toBe(before.coins + 25);
  expect(paid.flags['talk:q_let_bobo']).toBe(1);
  expect((await talk()).lines.join(' ')).toContain('блюдце');
  expect((await finish()).coins).toBe(paid.coins);
});

test('Line four • two knocks play only once and meeting requires the second conversation', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 540 });
  const { stand, talk, press, finish, tick } = await city(page);
  await stand('c_dispatch_room', 11.5, 12);
  expect((await talk()).lines.join(' ')).toContain('на крыше');
  await finish();
  await stand('c_last_call', 46.5, 22, { c_dispatch_done: 1 });
  const tap = await talk();
  expect(tap.lines).toEqual(['Если слышите, стукните!', 'Подожди. Ногу переставлю.']);
  expect(tap.flags.c_caller_shutter).toBe(1);
  expect(tap.flags.c_caller_met).toBeFalsy();
  await press('Enter');
  await tick(42);
  await page.screenshot({ path: info.outputPath('knock.png') });
  await finish();
  expect((await press('ArrowUp')).lines).toEqual([]);
  await stand('c_last_call', 43.5, 28);
  expect((await talk()).flags.c_caller_met).toBeFalsy();
  expect((await finish()).flags.c_caller_met).toBe(1);
  await stand('c_dispatch_room', 11.5, 12);
  expect((await talk()).lines.join(' ')).toContain('Мастер у лестницы');
});

test('Metro and depot • walking misses the recesses, jumping uncovers real rewards', async ({ page }) => {
  const { stand, press, tick } = await city(page);
  await stand('c_metro', 51, 11);
  expect((await press('ArrowRight', 66)).collected).not.toContain('vessel:c_metro:57,9');
  await stand('c_metro', 51, 11);
  await page.keyboard.down('KeyZ');
  await press('ArrowRight', 70);
  await page.keyboard.up('KeyZ');
  expect((await tick(15)).collected).toEqual(
    expect.arrayContaining(['vessel:c_metro:57,9', 'secret:c_metro:56,7']),
  );
  await stand('c_depot', 20.5, 11);
  expect((await press('ArrowRight', 66)).flags['qi:let_bobo']).toBeFalsy();
  await stand('c_depot', 20.5, 11);
  await press('KeyZ', 45);
  await page.keyboard.down('KeyZ');
  const found = await press('ArrowRight', 62);
  await page.keyboard.up('KeyZ');
  expect(found.flags['qi:let_bobo']).toBe(1);
  expect(found.collected).toContain('secret:c_depot:25,4');
});

test('Camera • a live resize never exposes a wall copy', async ({ page }, info) => {
  const { stand, tick } = await city(page);
  await stand('c_bazaar', 10, 11);
  for (const [width, height, zoom] of [
    [1280, 540, 4 / 3],
    [960, 720, 360 / 272],
    [960, 540, 1],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      (zoom) => {
        const g = (window as unknown as W).__game;
        g.render(1);
        return Math.abs((g.scene as Play).cam.zoom - zoom) < 0.001;
      },
      zoom,
      { timeout: 4000 },
    );
    await tick(12);
    const bounds = await page.evaluate(() => {
      const p = (window as unknown as W).__game.scene as Play,
        c = p.cam;
      return [c.rx(1), c.ry(1), p.map.pw - c.rx(1) - c.viewW, p.map.ph - c.ry(1) - c.viewH];
    });
    for (const margin of bounds) expect(margin).toBeGreaterThanOrEqual(-0.0001);
    await page.screenshot({ path: info.outputPath('bazaar-' + width + '-' + height + '.png') });
  }
});
