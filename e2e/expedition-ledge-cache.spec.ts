import { expect, test, type Page } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Bat } from '../src/game/entities/enemies';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';

type W = Window & { __game: Game; __loop: Loop };

async function ledgeBasin(page: Page) {
  await page.goto('/?world=expedition&room=v_ledge&ab=dash,pogo');
  await page.waitForFunction(() => (window as unknown as W).__game?.scene &&
    ((window as unknown as W).__game.scene as Play).def?.id === 'v_ledge');
  const park = (x: number, floor: number) =>
    page.evaluate(({ x, floor }) => {
      const w = window as unknown as W;
      w.__loop.stop();
      const p = w.__game.scene as Play;
      p.save.flags.v_river_crossing = 1;
      p.loadRoom('v_ledge', { x: x * 16 - 5, y: floor * 16 - 22 });
    }, { x, floor });
  const tick = (frames: number, render = false) =>
    page.evaluate(({ frames, render }) => {
      const g = (window as unknown as W).__game;
      for (let i = 0; i < frames; i++) g.update();
      const p = g.scene as Play;
      p.banner = null;
      if (render) g.render(1);
      const bat = p.ents.find(e => (e as unknown as { mobLook?: string }).mobLook === 'bat') as Bat | undefined;
      return {
        x: p.player.cx / 16, floor: p.player.bottom / 16, hp: p.hp, coins: p.save.coins, fakeAlpha: p.fakeAlpha,
        collected: [...p.save.collected], bat: bat && { x: bat.cx, y: bat.cy, phase: bat.state, tell: bat.windup },
      };
    }, { frames, render });
  const walk = async (key: 'ArrowRight' | 'ArrowLeft', frames: number) => {
    await page.keyboard.down(key);
    const result = await tick(frames);
    await page.keyboard.up(key);
    return result;
  };
  return { park, tick, walk };
}

test('Карниз: тайник у чаши не виден с сухой полки, открывается и платит один раз', async ({ page }, info) => {
  const { park, tick, walk } = await ledgeBasin(page);
  await park(74.5, 46);
  const before = await tick(10, true);
  const prize = 'coins:v_ledge:drip-recess';
  expect(before.fakeAlpha).toBe(1);
  expect(before.collected).not.toContain(prize);
  await page.screenshot({ path: info.outputPath('lower-sealed.png') });

  await walk('ArrowRight', 51);
  const found = await tick(10, true);
  expect(found.collected).toContain('secret:v_ledge:drip-recess');
  expect(found.collected).toContain(prize);
  expect(found.collected).not.toContain('secret:v_ledge:28,13');
  expect(found.coins).toBe(before.coins + 24);
  expect(found.fakeAlpha).toBeLessThan(.5);
  expect(found.hp).toBe(before.hp);
  await page.screenshot({ path: info.outputPath('lower-found.png') });

  await walk('ArrowLeft', 58);
  const returned = await tick(18);
  expect(returned.x).toBeLessThan(78);
  expect(returned.hp).toBe(before.hp);
  await park(74.5, 46);
  await tick(8);
  await walk('ArrowRight', 54);
  expect((await tick(10)).coins).toBe(found.coins);
});

test('Карниз: восточная летучая тень даёт предупреждение перед полётом', async ({ page }, info) => {
  const { park, tick, walk } = await ledgeBasin(page);
  await park(85.5, 37);
  const hanging = await tick(8);
  expect(hanging.bat?.phase).toBe(0);
  const warning = await walk('ArrowLeft', 13);
  expect(warning.bat?.phase).toBe(1);
  expect(warning.bat?.tell).toBeGreaterThan(0);
  expect(warning.bat?.x).toBe(hanging.bat?.x);
  expect(warning.hp).toBe(hanging.hp);
  await tick(0, true);
  await page.screenshot({ path: info.outputPath('bat-warning.png') });
  await walk('ArrowRight', 22);
  const flying = await tick(12);
  expect(flying.bat?.phase).toBe(2);
  expect(flying.bat?.x).not.toBe(hanging.bat?.x);
  expect(flying.hp).toBe(hanging.hp);
});
