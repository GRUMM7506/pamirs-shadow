import { expect, test } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Boss } from '../src/game/entities/bosses';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';

type W = Window & { __game: Game; __loop: Loop };
test('Мост Дева: настоящим ударом вниз можно отскочить от рогов', async ({ page }, info) => {
  await page.goto('/?world=expedition&room=v_ledge&ab=dash,pogo&diff=normal');
  await page.waitForFunction(() => ((window as unknown as W).__game?.scene as Play | undefined)?.def?.id === 'v_ledge');
  await page.evaluate(() => {
    const w = window as unknown as W;
    w.__loop.stop();
    const p = w.__game.scene as Play;
    Object.assign(p.save.flags, { v_river_crossing: 1, v_river_sluice: 1, v_cliff_braced: 1 });
    p.loadRoom('v_ledge', { x: 4.5 * 16 - p.player.body.w / 2, y: 28 * 16 - p.player.body.h });
  });
  const read = (n = 0, render = false) => page.evaluate(({ n, render }) => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
    const p = g.scene as Play, v = p.player, b = p.bossActive as Boss | null;
    if (render) g.render(1);
    return {
      room: p.def.id, px: v.cx, y: v.bottom, vy: v.body.vy, protection: v.pogoSafe, hp: p.hp,
      dev: b ? { id: b.bossId, x: b.cx, y: b.y, hp: b.hp, intro: b.introT } : null,
      flags: p.save.flags,
    };
  }, { n, render });
  await read(15);
  await page.keyboard.down('ArrowLeft');
  try {
    await page.evaluate(() => {
      const g = (window as unknown as W).__game;
      for (let i = 0; i < 480; i++) {
        g.update();
        const p = g.scene as Play;
        if (p.bossActive && p.player.cx - p.bossActive.cx < 40) break;
      }
    });
  } finally { await page.keyboard.up('ArrowLeft'); }
  const stand = await read();
  expect(stand.room).toBe('v_bridge');
  expect(stand.dev?.id).toBe('dev');
  const before = await read(stand.dev!.intro + 2);
  expect(before.hp).toBe(5);
  await page.keyboard.down('KeyZ');
  await page.keyboard.down('ArrowLeft');
  let airborne = before;
  try {
    for (let i = 0; i < 30; i++) {
      airborne = await read(1);
      if (airborne.dev && airborne.px - airborne.dev.x < 23 &&
          airborne.y <= airborne.dev.y + 1 && airborne.y >= airborne.dev.y - 19) break;
    }
  } finally {
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.up('KeyZ');
  }
  const oldHp = airborne.dev!.hp;
  await page.keyboard.down('ArrowDown');
  await page.keyboard.down('KeyX');
  const contact = await read(2, true);
  await page.keyboard.up('KeyX');
  await page.keyboard.up('ArrowDown');
  expect(contact.dev?.hp).toBe(oldHp - 1);
  expect(contact.vy).toBeLessThan(-4);
  expect(contact.protection).toBeGreaterThan(0);
  expect(contact.hp).toBe(5);
  expect(contact.flags['boss:dev']).toBeFalsy();
  await page.screenshot({ path: info.outputPath('clean-pogo.png') });
});

test.describe('Мост Дева на сенсорном экране', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('стиком можно зайти на полку и без боя вернуться', async ({ page }, info) => {
    await page.goto('/?world=expedition&room=v_ledge&ab=dash,pogo');
    await page.waitForFunction(() => ((window as unknown as W).__game?.scene as Play | undefined)?.def?.id === 'v_ledge');
    await page.evaluate(() => {
      const w = window as unknown as W;
      w.__loop.stop();
      const p = w.__game.scene as Play;
      p.save.flags.v_river_crossing = 1;
      p.loadRoom('v_ledge', { x: 4.5 * 16 - p.player.body.w / 2, y: 28 * 16 - p.player.body.h });
    });
    const tick = (n: number, render = false) => page.evaluate(({ n, render }) => {
      const g = (window as unknown as W).__game;
      for (let i = 0; i < n; i++) g.update();
      const p = g.scene as Play;
      if (render) g.render(1);
      return { room: p.def.id, x: p.player.cx / 16, hp: p.hp, locked: p.lockedDoors, ground: p.player.onGround };
    }, { n, render });
    await tick(12);
    const box = (await page.locator('#game').boundingBox())!;
    const neutral = { x: box.x + box.width * .13, y: box.y + box.height * .69, id: 1 };
    const client = await page.context().newCDPSession(page);
    const walk = async (dir: number, frames: number) => {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [neutral] });
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...neutral, x: neutral.x + 36 * dir }] });
      try { await tick(frames); } finally {
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
      return tick(10);
    };
    const inside = await walk(-1, 100);
    expect(inside.room).toBe('v_bridge');
    expect(inside.x).toBeLessThan(146.5);
    expect(inside.locked).toBe(false);
    expect(inside.ground).toBe(true);
    await tick(30, true);
    await page.screenshot({ path: info.outputPath('touch-safe-shelf.png') });
    const returned = await walk(1, 125);
    expect(returned.room).toBe('v_ledge');
    expect(returned.hp).toBe(5);
    expect(returned.locked).toBe(false);
  });
});
