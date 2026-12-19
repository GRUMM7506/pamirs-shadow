import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const camp = 'v_camp', pass = 'v_pass', channel = 'v_upper_channel', beacon = 'v_upper_beacon';
const shore = 'l_shore', river = 'v_river', aqueduct = 'l_aqueduct', spring = 'v_spring';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;

async function beaconJourney(page: Page, abilities = ['dash', 'pogo', 'wall'], legacyLake = false) {
  await page.addInitScript(({ abilities, legacyLake, slot, camp }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: camp, saveId: camp,
      abilities, coins: 60, visited: [...[camp, 'v_bridge', 'v_wall', 'v_pass'], ...(legacyLake ? ['l_aqueduct'] : [])],
      flags: { v_road_done: 1, v_river_sluice: 1, v_cliff_braced: 1, v_river_crossing: 1, 'boss:dev': 1, ...(legacyLake ? { v_float_line: 1, v_float_delivered: 1 } : {}) },
      bosses: ['dev'],
    }));
  }, { abilities, legacyLake, slot, camp });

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
      footerSolid: p.def.id === 'v_upper_beacon' ? p.map.solidRect(42*16,67*16,6*16,16) : null,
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
  await continueSlot();
  return { updates, keys, read, continueSlot, stand, through, picture, walk, preview };
}

test('Верхний фонарь: старый путь Река — Водовод не требует розжига', async ({ page }) => {
  const j = await beaconJourney(page, ['dash', 'pogo'], true);
  // This fixture represents a save that already secured the river float.
  // It must not have the new wall gift or any upper beacon progress.
  await j.stand(river, 3.5, 11);
  const low = await j.through(left, aqueduct);
  expect(low).toMatchObject({ room: aqueduct, y: 62, hp: 5, deaths: 0, abilities: ['dash', 'pogo'] });
  expect(low.flags.v_upper_lantern).toBeFalsy();
  const back = await j.through(right, river);
  expect(back).toMatchObject({ room: river, y: 11, hp: 5, deaths: 0 });
  expect(back.flags.v_upper_lantern).toBeFalsy();
  await j.stand(pass, 4.5, 11);
  expect(await j.through(left, shore)).toMatchObject({ room: pass, hp: 5 });
  await j.stand(shore, 86.5, 28);
  expect(await j.through(right, pass)).toMatchObject({ room: shore, hp: 5 });
});

test('Верхний фонарь: настоящий розжиг с канала и короткая дорога к Берегу', async ({ page }, info) => {
  const j = await beaconJourney(page, ['dash', 'pogo', 'wall'], true);
  // Begin on the dry inspection shelf in the preceding Channel. The fixture
  // has no lantern flag, not even after any isolated placement below.
  await j.stand(channel, 86.5, 28);
  const glimpse = await j.preview();
  expect(glimpse.neighbor).toBe(beacon);
  expect(glimpse.visited).not.toContain(beacon);
  expect(await j.through(right, beacon)).toMatchObject({ room: beacon, y: 45, hp: 5, deaths: 0 });
  await j.picture(info, 'beacon-arrival-dark');

  // Entry does not require the mechanism, nor does it trap the visitor.
  const earlyReturn = await j.through(left, channel);
  expect(earlyReturn).toMatchObject({ room: channel, y: 28, hp: 5, deaths: 0 });
  expect(earlyReturn.flags.v_upper_lantern).toBeFalsy();
  expect((await j.through(right, beacon)).room).toBe(beacon);

  const raise = async (x: number, y: number, inputs: string[], frames = 39) => {
    const from = await j.walk(x);
    await j.keys(inputs, frames, 12);
    const after = await j.read();
    expect(after, 'rise ' + y + ': ' + JSON.stringify([from, after])).toMatchObject({ room: beacon, y, grounded: true, hp: 5 });
  };
  for (const [x, y] of [[12.2, 43], [20.2, 41], [27.2, 39], [33.2, 37]] as const)
    await raise(x, y, [right, 'Space'], 35);
  await raise(43.5, 34, ['Space']);
  await raise(47.5, 31, ['Space']);
  await j.walk(53.3);
  await j.keys(['Space'], 15);
  await j.keys(['Space', right], 32, 12);
  expect(await j.read()).toMatchObject({ room: beacon, y: 28, grounded: true, hp: 5 });
  await j.picture(info, 'beacon-lens-approach');

  await j.walk(67.5);
  await j.updates(30);
  const unlit = await j.read();
  expect(unlit.flags.v_upper_lantern).toBeFalsy();
  expect(unlit.footerSolid).toBe(true);
  expect(unlit.coins).toBe(60);
  await j.picture(info, 'beacon-before-actual-up');
  await j.keys(['ArrowUp'], 1, 16);
  const lit = await j.read();
  expect(lit).toMatchObject({ room: beacon, y: 28, hp: 5, coins: 60, flags: { v_upper_lantern: 1 } });
  await j.updates(18);
  expect((await j.read()).footerSolid).toBe(false);
  await j.picture(info, 'beacon-after-actual-up');

  // Reload before crossing a seam: only the mechanism's own save can
  // retain the flag. Continue returns to the old Camp checkpoint.
  const persisted = await j.continueSlot();
  expect(persisted).toMatchObject({ room: camp, flags: { v_upper_lantern: 1 }, coins: 60, deaths: 0 });
  await j.stand(beacon, 67.5, 28);
  await j.picture(info, 'beacon-lit-after-continue');
  await j.keys(['ArrowUp'], 1, 16);
  expect(await j.read()).toMatchObject({ coins: 60, flags: { v_upper_lantern: 1 } });
  expect(await j.through(left, channel, 570)).toMatchObject({ room: channel, y: 28, hp: 5, deaths: 0 });

  // Follow the sign all the way from the lens to the existing upper
  // shortcut, without relocating the courier after the genuine return.
  await j.walk(84.6);
  await j.keys([left, 'Space'], 19);
  await j.keys([left], 1);
  expect((await j.read()).wallDir).toBe(-1);
  await j.keys([right, 'Space'], 31, 12);
  expect(await j.read()).toMatchObject({ room: channel, y: 22, hp: 5 });
  for (const [x, y] of [[85.4, 19], [84.5, 16], [84.5, 13]] as const) {
    await j.walk(x);
    await j.keys(['Space'], 39, 12);
    expect(await j.read(), 'Channel return ledge ' + y).toMatchObject({ room: channel, y, grounded: true, hp: 5 });
  }
  await j.walk(83.8);
  await j.keys(['Space', left], 37, 17);
  expect((await j.read()).x).toBeLessThan(79);
  await j.walk(75.4);
  for (let i = 0; i < 5 && (await j.read()).room === channel; i++)
    await j.keys(['ArrowDown'], 19, 20);
  expect(await j.read()).toMatchObject({ room: spring, y: 2, hp: 5 });
  await j.keys(['ArrowDown', 'Space'], 1, 24);
  expect(await j.read()).toMatchObject({ room: spring, y: 4, hp: 5 });
  await j.keys([right], 141, 65);
  expect(await j.read()).toMatchObject({ room: spring, y: 28, hp: 5 });
  await j.walk(29.7);
  await j.keys([left, 'Space'], 38, 12);
  expect(await j.through(left, pass, 240)).toMatchObject({ room: pass, y: 11, hp: 5, deaths: 0 });

  // Walk the old Passage route, use a dash over the live hopper, and take
  // an ordinary jump from the wet trough before reaching its west grille.
  await j.walk(72.8);
  await j.keys([left, 'Space'], 38, 12);
  expect(await j.read()).toMatchObject({ room: pass, y: 11, grounded: true });
  await j.walk(57.2, .32);
  await j.keys([left, 'Space'], 20);
  await j.keys([left, 'Space', 'KeyC'], 11);
  await j.keys([left, 'Space'], 14, 12);
  await j.walk(21.7, .25);
  const trough = await j.read();
  expect(trough, JSON.stringify(trough)).toMatchObject({ room: pass, y: 13, deaths: 0 });
  await j.keys([left, 'Space'], 37, 12);
  await j.walk(4.5);
  const west = await j.read();
  expect(west, JSON.stringify(west)).toMatchObject({ room: pass, y: 11, deaths: 0 });
  expect(west.hp).toBeGreaterThan(0);
  const opened = await j.preview();
  expect(opened.neighbor).toBe(shore);
  expect(opened.visited).not.toContain(shore);
  expect(await j.through(left, shore)).toMatchObject({ room: shore, y: 28, hp: west.hp, flags: { v_upper_lantern: 1 } });
  expect(await j.through(right, pass)).toMatchObject({ room: pass, y: 11, hp: west.hp, flags: { v_upper_lantern: 1 } });
  await j.stand(river, 3.5, 11);
  expect(await j.through(left, aqueduct)).toMatchObject({ room: aqueduct, y: 62, hp: 5, flags: { v_upper_lantern: 1 } });
  expect(await j.through(right, river)).toMatchObject({ room: river, y: 11, hp: 5, flags: { v_upper_lantern: 1 } });
});

test('Верхний фонарь: старый слот без дара не может зажечь механизм', async ({ page }) => {
  const j = await beaconJourney(page, ['dash', 'pogo']);
  // Imported old progress can reach the mechanism position for the negative
  // check. This fixture does not imply that the climb works without wall.
  await j.stand(beacon, 67.5, 28);
  await j.keys(['ArrowUp'], 1, 20);
  const missing = await j.read();
  expect(missing).toMatchObject({ room: beacon, y: 28, hp: 5, coins: 60, abilities: ['dash', 'pogo'] });
  expect(missing.flags.v_upper_lantern).toBeFalsy();
  const persisted = await j.continueSlot();
  expect(persisted.flags.v_upper_lantern).toBeFalsy();
});

test('Верхний фонарь: запасной фитиль в боковой нише, не на пути розжига', async ({ page }, info) => {
  const j = await beaconJourney(page);
  const wick = 'coins:v_upper_beacon:spare_wick';
  // Isolate the optional spur from the now-tested normal climb, starting
  // on the public lens terrace with no harvested niche state.
  await j.stand(beacon, 81.5, 28);
  expect(await j.read()).toMatchObject({ room: beacon, coins: 60, hp: 5 });
  expect((await j.read()).collected).not.toContain(wick);
  const visit = async () => {
    await j.walk(81.5);
    await j.keys(['Space'], 39, 12);
    expect(await j.read()).toMatchObject({ room: beacon, y: 25, hp: 5, grounded: true });
    await j.walk(79.35);
    await j.keys([left, 'Space'], 20, 12);
    await j.walk(75.5);
    return j.read();
  };
  const found = await visit();
  expect(found).toMatchObject({ room: beacon, y: 23, coins: 86, hp: 5, deaths: 0 });
  expect(found.collected).toContain(wick);
  expect(found.collected).toContain('secret:v_upper_beacon:spare_wick');
  expect(found.flags.v_upper_lantern).toBeFalsy();
  await j.picture(info, 'beacon-side-niche');
  await j.walk(85.5);
  expect(await j.read()).toMatchObject({ room: beacon, y: 28, coins: 86, hp: 5 });
  expect(await visit()).toMatchObject({ room: beacon, y: 23, coins: 86, hp: 5, deaths: 0 });
  expect(await j.continueSlot()).toMatchObject({ room: camp, coins: 86, collected: expect.arrayContaining([wick]) });
});
