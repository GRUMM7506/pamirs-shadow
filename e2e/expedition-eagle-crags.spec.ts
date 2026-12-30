import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const camp = 'v_camp', channel = 'v_upper_channel', beacon = 'v_upper_beacon';
const crags = 'v_top', spring = 'v_spring', nest = 'v_eagle';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;

async function cragsJourney(page: Page, abilities = ['dash', 'pogo', 'wall']) {
  await page.addInitScript(({ abilities, slot, camp }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: camp, saveId: camp,
      abilities, coins: 60, visited: [camp, 'v_bridge', 'v_wall', 'v_pass', 'v_upper_channel'],
      flags: { v_road_done: 1, v_river_sluice: 1, v_cliff_braced: 1, v_river_crossing: 1, 'boss:dev': 1 },
      bosses: ['dev'],
    }));
  }, { abilities, slot, camp });

  const updates = (n: number) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
  }, n);
  const keys = async (inputs: string[], frames: number, settle = 0) => {
    for (const k of inputs) await page.keyboard.down(k);
    try { await updates(frames); } finally { for (const k of inputs) await page.keyboard.up(k); }
    if (settle) await updates(settle);
  };
  const read = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      hp: p.hp, deaths: p.save.deaths, grounded: p.player.onGround,
      wallDir: p.player.wallDir, wallLock: p.player.wallLock, wallStick: p.player.wallStick,
      light: p.light, oxygen: p.player.air, wet: p.player.inWater,
      vy: p.player.body.vy,
      state: p.player.state, dashAvail: p.player.dashAvail,
      abilities: p.save.abilities, flags: p.save.flags, collected: p.save.collected,
      coins: p.save.coins, modal: !!p.modal, locked: p.lockedDoors, visited: p.save.visited,
      heartShards: p.save.heartShards, maxHp: p.save.maxHp, saveRoom: p.save.room,
      eagle: (() => {
        const entry = p.ents.find(e => !e.dead && 'mobLook' in e && e.mobLook === 'eagle') as
          (typeof p.ents[number] & { state: number; windup: number }) | undefined;
        return entry ? { state: entry.state, windup: entry.windup, x: entry.cx / 16 } : null;
      })(),
    };
  });
  const continueSlot = async () => {
    await page.goto('/?world=expedition');
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
    await updates(15);
    expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await keys(['Enter'], 3, 2);
    const mode = await page.evaluate(() => ((window as unknown as W).__game.scene as Title).page);
    if (mode === 'news') await keys(['Escape'], 2, 2);
    await keys(['Enter'], 2, 70);
    await page.waitForFunction(() => {
      const g = (window as unknown as W).__game;
      g.update();
      return !!(g.scene as Play).def;
    });
    return read();
  };
  const stand = async (room: string, x: number, y: number, hp = 5, light = 3) => {
    await page.evaluate(({ room, x, y, hp, light }) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
      p.hp = hp;
      p.light = light;
    }, { room, x, y, hp, light });
    await updates(10);
  };
  const through = async (dir: Direction, target: string, limit = 140) => {
    await page.keyboard.down(dir);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally { await page.keyboard.up(dir); }
    await updates(8);
    return read();
  };
  const picture = async (info: TestInfo, name: string) => {
    await page.evaluate(() => {
      const g = (window as unknown as W).__game;
      (g.scene as Play).banner = null;
      g.render(1);
    });
    await page.screenshot({ path: info.outputPath(name + '.png') });
  };
  const walk = async (x: number, tolerance = .16) => {
    for (let i = 0; i < 38; i++) {
      const s = await read();
      if (Math.abs(x - s.x) < tolerance) return s;
      await keys([s.x < x ? right : left], Math.max(1, Math.min(75, Math.floor((Math.abs(s.x - x) - tolerance) * 6))), 7);
    }
    throw new Error('Could not reach x=' + x + ': ' + JSON.stringify(await read()));
  };
  const preview = () => page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const p = g.scene as Play;
    g.render(1);
    const a = (p as unknown as { adjacent?: { current?: { room: { id: string } }; image?: HTMLCanvasElement } }).adjacent;
    return { neighbor: a?.current?.room.id, previewHeight: a?.image?.height, visited: p.save.visited, y: p.cam.ry(1) };
  });
  const along = async (inputs: string[], target: string, limit: number) => {
    for (const key of inputs) await page.keyboard.down(key);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally {
      for (const key of inputs) await page.keyboard.up(key);
    }
    await updates(12);
    return read();
  };
  await continueSlot();
  return { updates, keys, read, continueSlot, stand, through, picture, walk, preview, along };
}

test('Орлиные скалы: прежний переход Фонарь — Канал не зависит от розжига', async ({ page }) => {
  const j = await cragsJourney(page, ['dash', 'pogo']);
  await j.stand(beacon, 4.5, 45);
  const west = await j.through(left, channel);
  expect(west).toMatchObject({ room: channel, y: 28, hp: 5, deaths: 0 });
  expect(west.flags.v_upper_lantern).toBeFalsy();
  const east = await j.through(right, beacon);
  expect(east).toMatchObject({ room: beacon, y: 45, hp: 5, deaths: 0 });
  expect(east.flags.v_upper_lantern).toBeFalsy();
});

test('Орлиные скалы: розжиг у линзы открывает взаимный спуск и сухой круг к Ключу', async ({ page }, info) => {
  const j = await cragsJourney(page);
  // Start at the public lens terrace in the preceding room. The new flag
  // is never injected; only a real Up at the original lens can earn it.
  await j.stand(beacon, 64.5, 28);
  await j.walk(67.5);
  const unlit = await j.read();
  expect(unlit.flags.v_upper_lantern).toBeFalsy();
  await j.keys(['ArrowUp'], 1, 16);
  expect(await j.read()).toMatchObject({ flags: { v_upper_lantern: 1 }, hp: 5 });
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').flags?.v_upper_lantern, slot)).toBe(1);

  await j.walk(45.5);
  await j.updates(24);
  expect(await j.read()).toMatchObject({ room: beacon, y: 34, hp: 5 });
  await j.picture(info, 'beacon-lit-upper-descent');
  const descend = async (from: string, target: string, limit: number) => {
    let state = await j.read();
    for (let i = 0; i < limit && state.room === from; i++) {
      await j.keys(['ArrowDown'], 21, 15);
      state = await j.read();
      if (from === beacon && state.room === beacon && state.y === 64) {
        expect((await j.preview()).neighbor).toBe(crags);
        await j.picture(info, 'beacon-open-hatch');
      }
    }
    expect(state, JSON.stringify(state)).toMatchObject({ room: target, hp: 5, deaths: 0 });
    await j.updates(14);
    return j.read();
  };
  const firstEntry = await descend(beacon, crags, 12);
  expect(firstEntry).toMatchObject({ y: 2, grounded: true, heartShards: 0 });
  expect((await j.preview()).neighbor).toBe(beacon);
  await j.picture(info, 'crags-roof-arrival');
  await j.walk(15.5);
  const received = await j.along(['Space'], beacon, 50);
  expect(received).toMatchObject({ room: beacon, hp: 5, deaths: 0, flags: { v_upper_lantern: 1 } });
  await j.updates(24);
  await j.picture(info, 'crags-return-to-beacon');
  expect(await descend(beacon, crags, 7)).toMatchObject({ y: 2, grounded: true });

  let gallery = await j.read();
  for (let i = 0; i < 6 && gallery.y !== 11; i++) {
    await j.keys(['ArrowDown'], 21, 15);
    gallery = await j.read();
  }
  expect(gallery, JSON.stringify(gallery)).toMatchObject({ room: crags, y: 11, grounded: true, hp: 5 });
  await j.picture(info, 'crags-spring-gallery');
  expect(await j.through(left, spring, 200)).toMatchObject({ room: spring, y: 28, hp: 5, deaths: 0 });
  expect(await j.through(right, crags)).toMatchObject({ room: crags, y: 11, hp: 5, deaths: 0, heartShards: 0 });
  expect(await j.continueSlot()).toMatchObject({ room: camp, hp: 5, flags: { v_upper_lantern: 1 } });
});

test('Орлиные скалы: фонарь запирает оба устья, но не сухую дверь к Ключу', async ({ page }, info) => {
  const j = await cragsJourney(page);
  // Both throat fixtures are on ordinary platforms, not inside a gate.
  // They isolate the closed flags from the earlier climb and approach.
  await j.stand(beacon, 45.5, 64);
  const top = await j.along(['ArrowDown', 'Space'], crags, 65);
  expect(top).toMatchObject({ room: beacon, hp: 5, deaths: 0 });
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(top.visited).not.toContain(crags);
  await j.picture(info, 'crags-closed-upper-grille');

  await j.stand(crags, 15.5, 2);
  const bottom = await j.along(['Space'], beacon, 50);
  expect(bottom).toMatchObject({ room: crags, hp: 5, deaths: 0 });
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(bottom.flags.v_upper_lantern).toBeFalsy();
  await j.picture(info, 'crags-closed-lower-grille');

  await j.stand(crags, 4.5, 11);
  expect(await j.through(left, spring)).toMatchObject({ room: spring, y: 28, hp: 5 });
  const returned = await j.through(right, crags);
  expect(returned).toMatchObject({ room: crags, y: 11, hp: 5 });
  expect(returned.flags.v_upper_lantern).toBeFalsy();
});

test('Орлиные скалы: живой беркут предупреждает о броске, осколок сохраняется, проход в Гнездо взаимный', async ({ page }, info) => {
  const j = await cragsJourney(page);
  const heart = 'heart:v_top:13,7';
  // Isolate the optional lower detour after arriving through the ordinary
  // Spring gallery. No placement on the reward or in the enemy hitbox.
  await j.stand(spring, 86.5, 28);
  expect(await j.through(right, crags)).toMatchObject({ room: crags, y: 11, hp: 5, heartShards: 0 });
  await j.walk(22.5);
  for (const y of [14, 17, 20, 23, 26, 29, 32, 35, 38, 41, 44, 45]) {
    await j.keys(['ArrowDown'], 21, 14);
    const stair = await j.read();
    expect(stair, 'descent ' + y + ': ' + JSON.stringify(stair)).toMatchObject({ room: crags, y, grounded: true, hp: 5 });
  }
  let warning = await j.read();
  for (let i = 0; i < 140 && !warning.eagle?.windup; i++) {
    if (warning.x < 43) await j.keys([right], 4);
    else await j.updates(4);
    warning = await j.read();
  }
  expect(warning.eagle).toMatchObject({ state: 1, windup: expect.any(Number) });
  expect(warning.eagle!.windup).toBeGreaterThan(0);
  await j.picture(info, 'crags-eagle-telegraph');
  await j.updates(15);
  await j.keys([right, 'KeyC'], 11);
  for(let i=0;i<42&&!(await j.read()).collected.includes(heart);i++)await j.keys([right],4);
  await j.updates(8);
  const shard = await j.read();
  expect(shard).toMatchObject({ room: crags, y: 45, heartShards: 1, maxHp: 5, deaths: 0 });
  expect(shard.hp).toBeGreaterThan(0);
  expect(shard.collected).toContain(heart);
  await j.picture(info, 'crags-taken-heart');
  const east = await j.through(right, nest, 100);
  expect(east).toMatchObject({ room: nest, y: 28, heartShards: 1, deaths: 0 });
  expect(east.visited).toContain(nest);
  const returned = await j.through(left, crags, 110);
  expect(returned).toMatchObject({ room: crags, y: 45, heartShards: 1, deaths: 0 });
  await j.walk(58.45,.21);

  // Return west while the eagle is live, then re-use the same braces to
  // leave via the Spring. No warp or healing is used in this detour.
  await j.keys([left], 30, 2);
  await j.keys([left, 'Space'], 19);
  await j.keys([left, 'Space', 'KeyC'], 11);
  await j.keys([left, 'Space'], 15, 12);
  await j.keys([left], 11);
  await j.keys([left, 'KeyC'], 11);
  await j.walk(22.5, .33);
  expect(await j.read()).toMatchObject({ room: crags, y: 45, heartShards: 1, deaths: 0 });
  for (const y of [44, 41, 38, 35, 32, 29, 26, 23, 20, 17, 14, 11]) {
    await j.keys(['Space'], 39, 12);
    expect(await j.read(), 'return ledge ' + y).toMatchObject({ room: crags, y, grounded: true, deaths: 0 });
  }
  expect(await j.through(left, spring, 200)).toMatchObject({ room: spring, y: 28, heartShards: 1, deaths: 0 });
  // The ordinary pickup saves immediately with the archived key; verify
  // on a fresh Continue and sweep its now-empty position again.
  expect(await j.continueSlot()).toMatchObject({ room: camp, heartShards: 1, collected: expect.arrayContaining([heart]) });
  await j.stand(crags, 53.5, 45);
  await j.walk(55.5, .40);
  const repeat = await j.read();
  expect(repeat.heartShards).toBe(1);
  expect(repeat.collected.filter(id => id === heart)).toHaveLength(1);
});

test('Орлиные скалы: глубинный тайник находится вне пути к осколку', async ({ page }, info) => {
  const j = await cragsJourney(page);
  const purse = 'coins:v_top:watch_sill', discovery = 'secret:v_top:watch_sill';
  await j.stand(spring, 85.5, 28);
  expect(await j.through(right,crags)).toMatchObject({ room:crags, y:11, coins:60, hp:5 });
  await j.walk(17.5);
  for (let i=0; i<7 && (await j.read()).y!==45; i++) await j.keys(['ArrowDown'], 19, 26);
  const main = await j.read();
  expect(main, JSON.stringify(main)).toMatchObject({ room:crags, y:45, coins:60, grounded:true });
  expect(main.collected).not.toContain(purse);
  await j.walk(36.5);
  for (let i=0;i<8 && (await j.read()).y!==63;i++) await j.keys(['ArrowDown'],19,24);
  const low = await j.read();
  expect(low, JSON.stringify(low)).toMatchObject({ room:crags, y:63, coins:60, grounded:true });
  await j.walk(44.5);
  await j.keys([right,'Space'],28,18);
  const shelf = await j.read();
  expect(shelf, JSON.stringify(shelf)).toMatchObject({ room:crags, y:62, grounded:true });
  await j.walk(50.5);
  // A short jump clears the sill; holding Jump too long bumps the
  // overhead stone instead of entering the horizontal recess.
  await j.keys([right,'Space'],8);
  await j.keys([right],32,22);
  await j.walk(55.5);
  const found = await j.read();
  expect(found, JSON.stringify(found)).toMatchObject({ room:crags, y:61, coins:86, deaths:0 });
  expect(found.collected).toEqual(expect.arrayContaining([purse,discovery]));
  await j.picture(info,'crags-deep-cache');
  await j.walk(45);
  const exit = await j.read();
  expect(exit, JSON.stringify(exit)).toMatchObject({ room:crags, y:63, coins:86, deaths:0 });
  const ascend = async (x: number, y: number) => {
    await j.walk(x);
    await j.keys(['Space'], 39, 12);
    const at = await j.read();
    expect(at,'ledge '+y+': '+JSON.stringify(at)).toMatchObject({ room:crags, y, hp:5, grounded:true });
  };
  for (const [x,y] of [[44.5,60],[42.5,57],[42.5,54],[41.5,51],[40.5,48],[39.5,45]] as const) await ascend(x,y);
  for (const y of [44,41,38,35,32,29,26,23,20,17,14,11]) await ascend(22.5,y);
  expect(await j.through(left,spring,310)).toMatchObject({ room:spring, hp:5, coins:86, deaths:0 });
  expect(await j.continueSlot()).toMatchObject({ room:camp, coins:86, collected:expect.arrayContaining([purse,discovery]) });
});
