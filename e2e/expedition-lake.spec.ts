import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';

type W = Window & { __loop: Loop; __game: Game };
const openFlags = {
  v_road_done: 1,
  v_river_sluice: 1,
  v_river_crossing: 1,
  l_lantern_lit: 1,
  v_float_line: 1,
  v_float_delivered: 1,
  l_supply_live: 1,
};

async function lake(page: Page) {
  await page.goto('/?world=expedition&room=v_river&ab=dash,pogo&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  const tick = (n: number) =>
    page.evaluate((n) => {
      const g = (window as unknown as W).__game;
      for (let i = 0; i < n; i++) g.update();
      const p = g.scene as Play;
      p.banner = null;
      g.render(1);
      return { room: p.def.id, hp: p.hp, x: p.player.cx / 16, y: p.player.bottom / 16 };
    }, n);
  const stand = async (room: string, x: number, floor: number, flags = openFlags) => {
    await page.evaluate(
      ({ room, x, floor, flags }) => {
        const p = (window as unknown as W).__game.scene as Play;
        Object.assign(p.save.flags, flags);
        p.loadRoom(room, { x: x * 16 - 5, y: floor * 16 - 20 });
      },
      { room, x, floor, flags },
    );
    return tick(15);
  };
  const press = async (key: string, n = 1) => {
    await page.keyboard.down(key);
    await tick(n);
    await page.keyboard.up(key);
    return tick(5);
  };
  return { stand, press, tick };
}

for (const [west, westFloor, east, eastFloor] of [
  ['l_aqueduct', 62, 'v_river', 11],
  ['l_cliffs', 45, 'l_shore', 11],
  ['l_village', 11, 'l_cliffs', 45],
] as const) {
  test(`Lake • ${west} and ${east} admit walking through both border mouths`, async ({ page }) => {
    const { stand, press, tick } = await lake(page);
    const width = await page.evaluate((id) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.loadRoom(id, 'start');
      return p.map.pw / 16;
    }, west);
    const start = await stand(west, width - 1.5, westFloor);
    await press('ArrowRight', 22);
    const eastEnd = await tick(45);
    expect(eastEnd.room).toBe(east);
    expect(eastEnd.hp).toBe(start.hp);
    const back = await stand(east, 1.5, eastFloor);
    await press('ArrowLeft', 22);
    const westEnd = await tick(45);
    expect(westEnd.room).toBe(west);
    expect(westEnd.hp).toBe(back.hp);
  });
}

for (const [top, topX, bottom, bottomX] of [
  ['l_shallows', 135, 'l_aqueduct', 15],
  ['l_shore', 75, 'l_shallows', 135],
] as const) {
  test(`Lake • ${top} and ${bottom} connect by falling and jumping`, async ({ page }) => {
    const { stand, press, tick } = await lake(page);
    const start = await stand(top, topX, 47);
    await page.keyboard.down('ArrowDown');
    await press('Space');
    await page.keyboard.up('ArrowDown');
    const down = await tick(80);
    expect(down.room).toBe(bottom);
    expect(down.hp).toBe(start.hp);
    const back = await stand(bottom, bottomX, 3);
    await press('Space', 42);
    const up = await tick(50);
    expect(up.room).toBe(top);
    expect(up.hp).toBe(back.hp);
  });
}

test('Lake • the river approach stays closed until the float line is secured', async ({ page }) => {
  const { stand, press, tick } = await lake(page);
  const start = await stand('v_river', 3.5, 11, { ...openFlags, v_float_line: 0 });
  await press('ArrowLeft', 45);
  const blocked = await tick(30);
  expect(blocked.room).toBe('v_river');
  expect(blocked.hp).toBe(start.hp);
  await stand('v_river', 3.5, 11);
  await press('ArrowLeft', 30);
  expect((await tick(45)).room).toBe('l_aqueduct');
});

test('Lake • the west switch powers the hatch and the lantern only catches on green', async ({page}) => {
  const {stand, press, tick} = await lake(page);
  const read = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return [p.save.flags.l_supply_live, p.save.flags.l_lantern_lit, !!p.modal];
  });
  await stand('l_shallows', 7.25, 27, {...openFlags,l_supply_live:0,l_lantern_lit:0});
  await press('KeyX',12);
  expect(await read()).toEqual([1,0,false]);
  await stand('l_village', 8.25,11,{...openFlags,l_lantern_lit:0});
  const phase = (t:number) => page.evaluate(t => { ((window as unknown as W).__game.scene as Play).time=t; },t);
  await phase(22);
  await press('KeyX',12);
  expect(await read()).toEqual([1,0,false]);
  await tick(40);
  await phase(56);
  await press('KeyX',12);
  expect(await read()).toEqual([1,1,true]);
});

test('Lake • the village light releases a straight drop into the aqueduct basin', async ({page}) => {
  const {stand,tick} = await lake(page);
  const closed=await stand('l_aqueduct',44.5,10,{...openFlags,l_lantern_lit:0});
  expect(closed.y).toBe(10);
  await stand('l_aqueduct',44.5,10);
  const end=await tick(170);
  expect(end).toMatchObject({room:'l_aqueduct',y:65,hp:closed.hp});
});
