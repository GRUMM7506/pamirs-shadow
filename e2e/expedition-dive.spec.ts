import { T } from '../src/engine/tilemap';
import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';

type W = Window & { __loop: Loop; __game: Game };
const flags = { l_lantern_lit: 1, l_hold_drained: 1, l_guide_done: 1, l_supply_live: 1 };

async function dive(page: Page) {
  await page.goto('/?world=expedition&room=l_pier&ab=dash,pogo,swim&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  const place = async (
    room: string,
    x: number,
    bottom: number,
    overrides: Partial<typeof flags> = {},
    swim = true,
  ) => {
    await page.evaluate(
      ({ room, x, bottom, overrides, swim, flags }) => {
        const p = (window as unknown as W).__game.scene as Play;
        p.modal = null;
        p.hitstop = 0;
        p.save.abilities = swim ? ['dash', 'pogo', 'swim'] : ['dash', 'pogo'];
        Object.assign(p.save.flags, flags, overrides);
        p.loadRoom(room, { x: x * 16 - 5, y: bottom * 16 - 20 });
        // Sample releases from the previous direction before the next key press.
        (window as unknown as W).__game.update();
      },
      { room, x, bottom, overrides, swim, flags },
    );
  };
  const read = () =>
    page.evaluate(() => {
      const p = (window as unknown as W).__game.scene as Play;
      return { room: p.def.id, hp: p.hp, x: p.player.cx / 16, y: p.player.bottom / 16, swim: p.has('swim') };
    });
  // Stop at the first transition, so the destination's next obstacle cannot
  // hide a successful seam crossing or damage the player after arrival.
  const move = async (keys: string[], target: string, limit = 90) => {
    for (const key of keys) await page.keyboard.down(key);
    await page.evaluate(
      ({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit; i++) {
          g.update();
          if ((g.scene as Play).def.id === target) break;
        }
        g.render(1);
      },
      { target, limit },
    );
    for (const key of keys) await page.keyboard.up(key);
    return read();
  };
  return { place, read, move };
}

// mouthX is explicit: several borders lie on an inset footprint edge.
for (const [west, westX, westY, east, eastX, eastY] of [
  ['l_pier', 118.5, 11, 'l_village', 1.5, 11],
  ['l_cave', 88.5, 11, 'l_ruinsub', 1.5, 28],
  ['l_ruinsub', 88.5, 28, 'l_reeds', 31.5, 28],
  ['l_reeds', 148.5, 28, 'l_shallows', 1.5, 11],
  ['l_guide_inlet', 58.5, 28, 'l_cave', 1.5, 11],
  ['l_guide_current', 88.5, 9.5, 'l_guide_inlet', 1.5, 26.5],
  ['l_guide_bell', 28.5, 43.5, 'l_guide_current', 1.5, 26.5],
  ['l_tunnel', 88.5, 9.5, 'l_wreck', 1.5, 9.5],
  ['l_wreck', 88.5, 26.5, 'l_deep', 1.5, 26.5],
] as const) {
  test(`Dive • ${west} ↔ ${east}: physical side mouths`, async ({ page }) => {
    const { place, read, move } = await dive(page);
    await place(west, westX, westY);
    const start = await read();
    const right = await move(['ArrowRight'], east);
    expect(right.room).toBe(east);
    expect(right.hp).toBe(start.hp);
    await place(east, eastX, eastY);
    const back = await read();
    const left = await move(['ArrowLeft'], west);
    expect(left.room).toBe(west);
    expect(left.hp).toBe(back.hp);
  });
}

for (const [upper, upperX, upperBottom, lower, lowerX, lowerBottom, wet] of [
  ['l_pier', 45, 30, 'l_ruinsub', 15, 3, false],
  ['l_pier', 105, 12, 'l_reflect', 15, 3, false],
  ['l_cave', 15, 31, 'l_tunnel', 15, 2.5, true],
  ['l_reflect', 45, 32, 'l_reeds', 45, 19.5, true],
  ['l_shallows', 15, 32, 'l_deep', 135, 2.5, true],
] as const) {
  test(`Dive • ${upper} ↕ ${lower}: ${wet ? 'underwater' : 'dry'} vertical mouths`, async ({ page }) => {
    const { place, read, move } = await dive(page);
    await place(upper, upperX, upperBottom);
    const start = await read();
    const down = await move(wet ? ['ArrowDown'] : ['ArrowDown', 'Space'], lower);
    expect(down.room).toBe(lower);
    expect(down.hp).toBe(start.hp);
    await place(lower, lowerX, lowerBottom);
    const back = await read();
    const up = await move(wet ? ['ArrowUp'] : ['Space'], upper);
    expect(up.room).toBe(upper);
    expect(up.hp).toBe(back.hp);
  });
}

test('Dive • the grotto gate requires the swimmer gift', async ({ page }) => {
  const { place, read, move } = await dive(page);
  await place('l_ruinsub', 86, 28, {}, false);
  const start = await read();
  const blocked = await move(['ArrowRight'], 'l_reeds', 45);
  expect(blocked.room).toBe('l_ruinsub');
  expect(blocked.hp).toBe(start.hp);
  await place('l_ruinsub', 86, 28);
  expect((await move(['ArrowRight'], 'l_reeds')).room).toBe('l_reeds');
});

test('Dive • the lower cave gate requires the guide signal as well as swimming', async ({ page }) => {
  const { place, read, move } = await dive(page);
  await place('l_cave', 15, 30, { l_guide_done: 0 });
  const start = await read();
  const blocked = await move(['ArrowDown'], 'l_tunnel', 45);
  expect(blocked.room).toBe('l_cave');
  expect(blocked.hp).toBe(start.hp);
  await place('l_cave', 15, 30);
  expect((await move(['ArrowDown'], 'l_tunnel')).room).toBe('l_tunnel');
});

test('Dive • the deep upper grate opens after the hold is drained', async ({ page }) => {
  const { place, read, move } = await dive(page);
  await place('l_deep', 135, 4, { l_hold_drained: 0 });
  const start = await read();
  const blocked = await move(['ArrowUp'], 'l_shallows', 45);
  expect(blocked.room).toBe('l_deep');
  expect(blocked.hp).toBe(start.hp);
  await place('l_deep', 135, 4);
  expect((await move(['ArrowUp'], 'l_shallows')).room).toBe('l_shallows');
});

test('Dive • touching the dry cave shrine grants swimming', async ({ page }) => {
  const { place, read, move } = await dive(page);
  await place('l_cave', 71, 11, {}, false);
  expect((await read()).swim).toBe(false);
  await move(['ArrowRight'], '__stay_in_cave__', 12);
  const acquired = await read();
  expect(acquired.room).toBe('l_cave');
  expect(acquired.swim).toBe(true);
});

for (const [id, x, y, key, action, frames] of [
  ['l_pier:mooring', 14, 27, 'ArrowLeft', 'Space', 62],
  ['l_cave:stone', 12, 26, 'ArrowLeft', 'Space', 65],
  ['l_reeds:hull', 16, 46, 'ArrowLeft', '', 70],
  ['l_reflect:glass', 78, 30, 'ArrowRight', '', 70],
  ['l_guide_inlet:keel', 38, 32, 'ArrowRight', '', 74],
  ['l_guide_bell:launch', 20, 78, 'ArrowLeft', '', 66],
  ['l_tunnel:diver', 12, 31, 'ArrowLeft', '', 74],
  ['l_wreck:manifest', 75, 40, 'ArrowRight', '', 85],
  ['l_deep:sealed-log', 168, 15, 'ArrowRight', '', 80],
] as const) {
  test('Dive • concealed purse ' + id, async ({ page }) => {
    const { place, move } = await dive(page);
    const room = id.split(':')[0];
    const rewards = () =>
      page.evaluate(() => {
        const p = (window as unknown as W).__game.scene as Play;
        return { coins: p.save.coins, keys: p.save.collected };
      });
    await place(room, x, y);
    const before = await rewards();
    expect(before.keys).not.toContain('secret:' + id);
    const keys = action ? [key, action] : [key];
    const result = await move(keys, 'stay', frames);
    const after = await rewards();
    expect(after.keys, JSON.stringify(result)).toContain('coins:' + id);
    expect(after.keys).toContain('secret:' + id);
    expect(after.coins).toBeGreaterThan(before.coins);
    await place(room, x, y);
    await move(keys, 'stay', frames);
    expect(await rewards()).toEqual(after);
  });
}

test('Dive • the bell needs a timed strike, and the pump drains the actual bilge', async ({ page }) => {
  const { place, move } = await dive(page);
  const state = () =>
    page.evaluate(() => {
      const p = (window as unknown as W).__game.scene as Play;
      return [p.save.flags.l_guide_done, p.save.flags.l_hold_drained, p.map.get(10, 14)];
    });
  const phase = (t: number) =>
    page.evaluate((t) => {
      ((window as unknown as W).__game.scene as Play).time = t;
    }, t);
  await place('l_guide_bell', 41.25, 11, { l_guide_done: 0 });
  await phase(55);
  await move(['KeyX'], 'stay', 15);
  expect((await state())[0]).toBe(0);
  await move([], 'stay', 35);
  await phase(20);
  await move(['KeyX'], 'stay', 12);
  expect((await state())[0]).toBe(1);
  await place('l_wreck', 14, 12, { l_hold_drained: 0 });
  expect((await state())[2]).toBe(T.WATER);
  await move([], 'stay', 35);
  await place('l_deep', 172.25, 10, { l_hold_drained: 0 });
  await move(['KeyX'], 'stay', 15);
  expect((await state())[1]).toBe(1);
  await place('l_wreck', 14, 12, { l_hold_drained: (await state())[1] });
  expect((await state())[2]).toBe(T.EMPTY);
});

test('Dive • swim into a submerged air chamber to recover breath', async ({ page }) => {
  const { place, move, read } = await dive(page);
  await place('l_tunnel', 54, 28);
  const start = await read();
  const air = () => page.evaluate(() => ((window as unknown as W).__game.scene as Play).player.air);
  await page.evaluate(() => {
    ((window as unknown as W).__game.scene as Play).player.air = 165;
  });
  await move(['ArrowUp'], 'stay', 30);
  expect(await air()).toBeLessThan(165);
  const end = await move(['ArrowUp'], 'stay', 105);
  expect(end.hp).toBe(start.hp);
  expect(await air(), JSON.stringify(end)).toBeGreaterThan(400);
});
test('Dive • Saodat hands over the log and heart shard only once', async ({ page }) => {
  const { place, move } = await dive(page);
  const state = () =>
    page.evaluate(() => {
      const p = (window as unknown as W).__game.scene as Play;
      return [p.save.flags.l_boat_log, p.save.heartShards, Number(!!p.modal)];
    });
  for (const drained of [0, 1, 1]) {
    await place('l_wreck', 14.5, 12, { l_hold_drained: drained });
    await move([], 'stay', 15);
    await move(['ArrowUp'], 'stay', 2);
    await page.waitForFunction(() => !!((window as unknown as W).__game.scene as Play).modal, undefined, {
      timeout: 3000,
    });
    for (let i = 0; i < 20 && (await state())[2]; i++) {
      await move([], 'stay', 15);
      await move(['Enter'], 'stay', 2);
    }
    await move([], 'stay', 8);
    const [log, shards, modal] = await state();
    expect([log || 0, shards, modal]).toEqual([drained, drained, 0]);
  }
});

test('Dive • the upper current carries a resting swimmer, but a stroke can beat it', async ({ page }) => {
  const { place, move } = await dive(page);
  await place('l_guide_current', 68, 9.5);
  const drifting = await move([], 'stay', 54);
  expect(drifting.x).toBeLessThan(66.5);
  const back = await move(['ArrowRight'], 'stay', 54);
  expect(back.x).toBeGreaterThan(68);
});

test('Dive • cross below the opposing jet and surface in the next chamber on one breath', async ({
  page,
}) => {
  const { place, read, move } = await dive(page);
  await place('l_deep', 28, 27);
  const start = await read();
  await move(['ArrowDown'], 'stay', 47);
  const cross = await move(['ArrowRight'], 'stay', 213);
  const end = await move(['ArrowUp'], 'stay', 80);
  expect(end.y, JSON.stringify({ cross, end })).toBeLessThan(28);
  expect(end.x).toBeGreaterThan(48);
  expect(end.hp).toBe(start.hp);
});

test('Dive • live fish and jellyfish patrol without entering stone or air pockets', async ({ page }) => {
  const { place } = await dive(page);
  for (const [room, x, y] of [
    ['l_guide_current', 71, 9],
    ['l_tunnel', 39, 26],
    ['l_wreck', 50, 36],
    ['l_deep', 93, 13],
  ] as const) {
    await place(room, x, y);
    const result = await page.evaluate((water) => {
      const g = (window as unknown as W).__game;
      const p = g.scene as Play;
      const mobs = p.ents.filter((e) => e.enemy);
      const start = mobs.map((e) => [e.x, e.y]);
      let moved = false;
      for (let i = 0; i < 180; i++) {
        g.update();
        for (const [j, e] of mobs.entries()) {
          if (e.dead) continue;
          if (Math.hypot(e.x - start[j][0], e.y - start[j][1]) > 4) moved = true;
          for (const x of [e.x, e.x + e.w - 1])
            for (const y of [e.y, e.y + e.h - 1]) if (p.map.at(x, y) !== water) return { x, y };
        }
      }
      return moved;
    }, T.WATER);
    expect(result, room).toBe(true);
  }
});
