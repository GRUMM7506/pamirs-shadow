import { expect, test, type Page } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';

type W = Window & { __game: Game; __loop: Loop };
type Preview = { current?: { room: { id: string } }; image?: HTMLCanvasElement };

async function expedition(page: Page) {
  await page.goto('/?world=expedition&room=v_camp&ab=dash,pogo&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  const place = async (room: string, x: number, bottom: number, flags: Record<string, number>, visited: string[]) => {
    await page.evaluate(({ room, x, bottom, flags, visited }) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.save.flags = flags;
      p.save.visited = visited;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: bottom * 16 - p.player.body.h });
    }, { room, x, bottom, flags, visited });
  };
  const state = (ticks = 0) => page.evaluate(ticks => {
    const game = (window as unknown as W).__game;
    for (let i = 0; i < ticks; i++) game.update();
    const p = game.scene as Play;
    game.render(1);
    const a = (p as unknown as { adjacent?: Preview }).adjacent;
    const cached = a?.image;
    game.render(1);
    const pixels = a?.current && cached?.getContext('2d')!.getImageData(0, 0, cached.width, cached.height).data;
    let clear = 0, painted = 0;
    if (pixels) for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] === 0) clear++;
      else if (pixels[i] === 255) painted++;
    }
    return {
      room: p.def.id, seen: p.save.visited, hp: p.hp, coins: p.save.coins, camX: p.cam.rx(1),
      camY: p.cam.ry(1), roomW: p.map.pw, viewW: p.cam.viewW, neighbor: a?.current?.room.id,
      stash: cached ? [cached.width, cached.height, cached === a?.image] : null, clear, painted,
    };
  }, ticks);
  return { place, state };
}

test('Expedition exterior: an open doorway previews only the opposite room without discovering it', async ({ page }, info) => {
  const { place, state } = await expedition(page);
  const flags = { v_river_crossing: 1, v_river_sluice: 1 };
  // Varzob is known, but this fixture has not visited the Camp specifically.
  await place('p_kishlak', 3, 11, flags, ['v_gorge']);
  const open = await state(35);
  expect(open.room).toBe('p_kishlak');
  expect(open.neighbor).toBe('v_camp');
  expect(open.camX).toBeLessThan(-16);
  expect(open.camX).toBeGreaterThanOrEqual(-64);
  expect(open.seen).not.toContain('v_camp');
  expect(open.stash).toEqual([64, 544, true]);
  expect(open.clear).toBeGreaterThan(100);
  expect(open.painted).toBeGreaterThan(100);
  await page.screenshot({ path: info.outputPath('murghab-open.png') });

  await page.keyboard.down('ArrowLeft');
  const entered = await state(38);
  await page.keyboard.up('ArrowLeft');
  expect(entered.room).toBe('v_camp');
  expect(entered.seen).toContain('v_camp');
  expect(entered.hp).toBe(open.hp);
  expect(entered.coins).toBe(open.coins);

  await place('v_camp', 27, 11, flags, ['p_kishlak']);
  const reverse = await state(35);
  expect(reverse.neighbor).toBe('p_kishlak');
  expect(reverse.camX).toBeGreaterThan(reverse.roomW - reverse.viewW + 16);
  await page.screenshot({ path: info.outputPath('camp-return.png') });

  // A sudden lock invalidates the cached view before it can render again.
  await page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    p.lockedDoors = true;
  });
  const locked = await state();
  expect(locked.neighbor).toBeUndefined();
  expect(locked.camX).toBeLessThanOrEqual(locked.roomW - locked.viewW);
  await place('p_kishlak', 3, 11, { ...flags, v_river_crossing: 0 }, ['v_gorge']);
  const shut = await state(35);
  expect(shut.camX).toBe(0);
  expect(shut.neighbor).toBeUndefined();
  expect(shut.stash).toBeNull();
  await page.screenshot({ path: info.outputPath('murghab-closed.png') });
});

test('Expedition cut-out: the gorge is visible only along its gate and paints no opaque sky panel', async ({ page }, info) => {
  const { place, state } = await expedition(page);
  await place('v_foot', 56.5, 11, { v_road_done: 1 }, []);
  const open = await state(20);
  expect(open.neighbor).toBe('v_gorge');
  expect(open.seen).not.toContain('v_gorge');
  expect(open.stash).toEqual([480, 272, true]);
  expect(open.clear).toBeGreaterThan(100);
  expect(open.painted).toBeGreaterThan(100);
  await page.screenshot({ path: info.outputPath('gorge-open.png') });
  await place('v_foot', 56.5, 11, { v_road_done: 0 }, []);
  expect((await state(20)).neighbor).toBeUndefined();
  await place('v_foot', 56.5, 30, { v_road_done: 1 }, []);
  expect((await state()).neighbor).toBeUndefined();
});

test('Expedition exterior: an open ceiling shows the same public Cliff cell above Camp', async ({ page }, info) => {
  const { place, state } = await expedition(page);
  await place('v_camp', 14.5, 3, {}, []);
  const up = await state(35);
  expect(up.room).toBe('v_camp');
  expect(up.neighbor).toBe('v_cliff');
  expect(up.camY).toBeLessThan(-16);
  expect(up.camY).toBeGreaterThanOrEqual(-64);
  expect(up.seen).not.toContain('v_cliff');
  expect(up.stash?.[1]).toBe(64);
  await page.screenshot({ path: info.outputPath('camp-ceiling.png') });
});
