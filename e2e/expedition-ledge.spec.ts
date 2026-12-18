import { expect, test, type Page } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import { touchPoints } from './touch-points';

type W = Window & { __game: Game; __loop: Loop };
async function route(page: Page, secured: boolean) {
  await page.goto('/?world=expedition&room=v_cliff&ab=dash,pogo');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate((open) => {
    const w = window as unknown as W;
    w.__loop.stop();
    const p = w.__game.scene as Play;
    p.save.flags.v_river_sluice = 1;
    p.save.flags.v_cliff_braced = 1;
    if (open) p.save.flags.v_river_crossing = 1;
    // The fixture begins on the existing upper approach; no teleport across either seam.
    p.loadRoom('v_cliff', { x: 76.5 * 16 - 5, y: 9 * 16 - 22 });
  }, secured);
  const tick = (n = 0) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
    const p = g.scene as Play;
    p.banner = null;
    if (n === -1) g.render(1);
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      grounded: p.player.onGround, hp: p.hp, coins: p.save.coins,
      abilities: [...p.save.abilities], collected: [...p.save.collected], visited: [...p.save.visited],
    };
  }, n);
  const chord = async (keys: string[], n: number, settle = 0) => {
    for (const k of keys) await page.keyboard.down(k);
    try { await tick(n); } finally { for (const k of keys) await page.keyboard.up(k); }
    return tick(settle);
  };
  const walkTo = async (x: number) => {
    for (let i = 0; i < 40; i++) {
      const s = await tick();
      if (Math.abs(x - s.x) < .18) return;
      await chord([x > s.x ? 'ArrowRight' : 'ArrowLeft'],
        Math.max(2, Math.min(28, Math.floor((Math.abs(s.x - x) - .18) * 6))), 5);
    }
    throw new Error('Could not reach x=' + x + ': ' + JSON.stringify(await tick()));
  };
  await tick(12);
  return { tick, chord, walkTo };
}

test('Карниз — закреплённый настил открывает верх Обрыва и даёт вернуться вниз', async ({ page }, info) => {
  for (const secured of [false, true]) {
    const { tick, chord } = await route(page, secured);
    for (let i = 0; i < 4 && (await tick()).room === 'v_cliff'; i++) await chord(['Space'], 36, 12);
    const peak = await tick();
    expect(peak.room).toBe(secured ? 'v_ledge' : 'v_cliff');
    expect(peak.hp).toBe(5);
    expect(peak.abilities).toEqual(['dash', 'pogo']);
    expect(peak.collected.some(k => k.includes('v_ledge:'))).toBe(false);
    if (!secured) continue;
    await tick(-1);
    await page.screenshot({ path: info.outputPath('ledge-on-arrival.png') });
    const down = await chord(['ArrowDown'], 100, 12);
    expect(down.room).toBe('v_cliff');
    expect(down.hp).toBe(5);
    expect(down.visited).not.toContain('v_bridge');
    await tick(-1);
    await page.screenshot({ path: info.outputPath('ledge-return.png') });
  }
});



test('Карниз — западные лестницы показывают закрытый мост и оставляют путь назад', async ({ page }, info) => {
  const { tick, chord, walkTo } = await route(page, true);
  for (let i = 0; i < 4 && (await tick()).room === 'v_cliff'; i++) await chord(['Space'], 36, 12);
  expect((await tick()).room).toBe('v_ledge');
  await walkTo(13.5);
  for (const floor of [43, 40, 37, 34, 31]) {
    const landed = await chord(['Space'], 38, 10);
    expect(landed.y, 'West stair at ' + floor).toBe(floor);
    expect(landed.grounded).toBe(true);
  }
  await walkTo(10.6);
  await page.keyboard.down('Space');
  try {
    await tick(10);
    await chord(['ArrowLeft'], 32);
  } finally {
    await page.keyboard.up('Space');
  }
  const overlook = await tick(12);
  expect(overlook.room).toBe('v_ledge');
  expect(overlook.y).toBe(28);
  expect(overlook.visited).not.toContain('v_bridge');
  await tick(-1);
  await page.screenshot({ path: info.outputPath('closed-bridge-lookout.png') });
  await walkTo(13.5);
  await tick(14);
  for (let i = 0; i < 8 && (await tick()).room === 'v_ledge'; i++) await chord(['ArrowDown'], 16, 15);
  const back = await tick(12);
  expect(back.room).toBe('v_cliff');
  expect(back.hp).toBe(5);
  expect(back.collected.some(k => k.includes('v_ledge:'))).toBe(false);
});


test.describe('Карниз на телефоне', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('Кнопка прыжка и движение стика вниз работают по разные стороны решётки', async ({ page }, info) => {
    const { tick } = await route(page, true);
    const [jx, jy] = (await touchPoints(page, ['jump'] as const)).jump;
    const box = (await page.locator('canvas#game').boundingBox())!;
    const neutral = { x: box.x + box.width * .13, y: box.y + box.height * .69, id: 1 };
    const client = await page.context().newCDPSession(page);
    const end = () => client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    for (let i = 0; i < 4 && (await tick()).room === 'v_cliff'; i++) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: jx, y: jy, id: 2 }] });
      await tick(36);
      await end();
      await tick(12);
    }
    expect((await tick()).room).toBe('v_ledge');
    await tick(-1);
    await page.screenshot({ path: info.outputPath('touch-cornice.png') });
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [neutral] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...neutral, y: neutral.y + 36 }] });
    const back = await tick(90);
    await end();
    expect(back.room).toBe('v_cliff');
    expect(back.hp).toBe(5);
  });
});
