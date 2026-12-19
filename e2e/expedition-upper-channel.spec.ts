import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const camp = 'v_camp', pass = 'v_pass', spring = 'v_spring', channel = 'v_upper_channel';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;

async function channelJourney(page: Page, abilities = ['dash', 'pogo', 'wall'], millReturn = false) {
  await page.addInitScript(({ abilities, millReturn, slot, camp }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: camp, saveId: camp,
      abilities, coins: 60, visited: [camp, 'v_bridge', 'v_wall', 'v_pass'],
      flags: { v_road_done: 1, v_river_sluice: 1, v_cliff_braced: 1, v_river_crossing: 1, 'boss:dev': 1, ...(millReturn ? { mill_return: 1 } : {}) },
      bosses: ['dev'],
    }));
  }, { abilities, millReturn, slot, camp });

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

test('Верхний сток: с Перевала по полкам Ключа, через оба устья и обратно', async ({ page }, info) => {
  const j = await channelJourney(page);
  // Only the starting pose in the preceding Pass is injected. The climb,
  // room boundaries and down route advance through ordinary keyboard events.
  await j.stand(pass, 85.5, 11);
  const springEntry = await j.through(right, spring);
  expect(springEntry).toMatchObject({ room: spring, y: 28, hp: 5, deaths: 0 });
  await j.walk(39.4);
  await j.keys([right, 'Space'], 38, 10);
  expect(await j.read()).toMatchObject({ room: spring, y: 28, wet: false, hp: 5 });
  for (const [x, y] of [[42.5, 25], [42.5, 22], [44.5, 19], [49.5, 16], [54.5, 13], [54.5, 10], [50.5, 7]] as const) {
    await j.walk(x);
    await j.keys(['Space'], 39, 12);
    expect(await j.read(), 'Spring ledge ' + y).toMatchObject({ room: spring, y, grounded: true, hp: 5 });
  }
  await j.walk(48.45);
  await j.keys(['Space'], 13);
  await j.keys(['Space', left], 14, 25);
  expect(await j.read()).toMatchObject({ room: spring, y: 4, hp: 5, grounded: true });

  await j.walk(45.3);
  await j.keys(['Space'], 35, 12);
  expect(await j.read()).toMatchObject({ room: spring, y: 2, grounded: true, hp: 5 });
  const look = await j.preview();
  expect(look).toMatchObject({ neighbor: channel, previewHeight: 64 });
  expect(look.visited).not.toContain(channel);
  await j.picture(info, 'spring-looks-into-channel');

  await j.keys(['Space'], 40, 25);
  expect(await j.read()).toMatchObject({ room: channel, y: 30, hp: 5, wet: false, oxygen: springEntry.oxygen });
  await j.picture(info, 'channel-arrival');

  await j.walk(75.5);
  await j.keys(['ArrowDown', 'Space'], 20, 24);
  expect(await j.read()).toMatchObject({ room: spring, hp: 5, deaths: 0, oxygen: springEntry.oxygen });
  await j.picture(info, 'channel-return-to-spring');

  await j.keys(['ArrowDown', 'Space'], 1, 23);
  expect(await j.read()).toMatchObject({ room: spring, y: 4, grounded: true, hp: 5 });
  await j.keys([right], 141, 65);
  expect(await j.read()).toMatchObject({ room: spring, y: 28, grounded: true, hp: 5 });
  await j.walk(29.7);
  await j.keys([left, 'Space'], 38, 12);
  expect(await j.through(left, pass, 240)).toMatchObject({ room: pass, y: 11, hp: 5, deaths: 0 });
  expect((await j.read()).flags.v_upper_lantern).toBeFalsy();
});

test('Верхний сток: два настоящих отскока от разных стен без потери воздуха и без фонаря', async ({ page }, info) => {
  const j = await channelJourney(page);
  // Isolate the training course from the preceding climb checked above.
  await j.stand(spring, 45.3, 4);
  const source = await j.read();
  await j.keys(['Space'], 35, 12);
  expect(await j.read()).toMatchObject({ room: spring, y: 2, grounded: true, hp: 5 });
  await j.keys(['Space'], 40, 25);
  expect(await j.read()).toMatchObject({ room: channel, y: 30, hp: 5, wet: false });
  await j.keys(['Space'], 40, 12);
  expect(await j.read()).toMatchObject({ room: channel, y: 30, hp: 5, grounded: true, wet: false });
  const kick = async (x: number, against: Direction, opposite: Direction, y: number) => {
    await j.walk(x);
    await j.keys([against, 'Space'], 19, 0);
    await j.keys([against], 1);
    const at = await j.read();
    expect(at, JSON.stringify(at)).toMatchObject({ wallDir: against === left ? -1 : 1, hp: 5, wet: false });
    await j.keys([opposite, 'Space'], 1);
    expect((await j.read()).wallLock).toBeGreaterThan(0);
    await j.keys([opposite, 'Space'], 30, 12);
    const landed = await j.read();
    expect(landed, JSON.stringify(landed)).toMatchObject({ room: channel, y, hp: 5, grounded: true, wet: false, oxygen: source.oxygen });
  };
  await kick(72.9, left, right, 24);
  await kick(77.7, right, left, 18);
  await j.picture(info, 'channel-two-opposite-walls');
  expect((await j.read()).flags.v_upper_lantern).toBeFalsy();
});

test('Верхний сток: тайник вне тропы, сухой выход и без повторной выдачи', async ({ page }, info) => {
  const j = await channelJourney(page);
  const pouch = 'coins:v_upper_channel:seal_tools';
  // This fixture begins on the public western shelf, below the optional niche.
  await j.stand(channel, 22.5, 11);
  expect(await j.read()).toMatchObject({ room: channel, coins: 60, hp: 5 });
  expect((await j.read()).collected).not.toContain(pouch);
  const pocket = async () => {
    await j.keys(['Space'], 39, 12);
    expect(await j.read()).toMatchObject({ y: 8, grounded: true, hp: 5 });
    await j.walk(20.6);
    await j.keys([left, 'Space'], 21, 12);
    await j.walk(17.5);
    return j.read();
  };
  const found = await pocket();
  expect(found).toMatchObject({ room: channel, y: 7, coins: 84, hp: 5, wet: false });
  expect(found.collected).toContain(pouch);
  expect(found.collected).toContain('secret:v_upper_channel:seal_tools');
  await j.picture(info, 'channel-cache-discovered');
  await j.walk(26);
  expect(await j.read()).toMatchObject({ room: channel, y: 11, coins: 84, hp: 5 });
  await j.walk(22.5);
  expect(await pocket()).toMatchObject({ room: channel, y: 7, coins: 84, hp: 5, deaths: 0 });
  expect(await j.continueSlot()).toMatchObject({ room: camp, coins: 84, collected: expect.arrayContaining([pouch]) });
});

test('Верхний сток: кристалл даёт свет, но не зажигает фонарь и не открывает будущие швы', async ({ page }) => {
  const j = await channelJourney(page, ['dash', 'pogo', 'wall', 'double'], true);
  await j.stand(channel, 46.9, 12, 5, 0);
  await j.keys([right, 'KeyX'], 4, 12);
  const crystal = await j.read();
  expect(crystal).toMatchObject({ room: channel, hp: 5 });
  expect(crystal.light).toBeGreaterThan(1);
  expect((await j.read()).flags.v_upper_lantern).toBeFalsy();

  // Even a transported future save cannot cross absent Mill or Beacon rooms.
  await j.stand(channel, 4.5, 12);
  const west = await j.through(left, 'v_mill_sluice');
  expect(west).toMatchObject({ room: channel, hp: 5, y: 12, flags: { mill_return: 1 } });
  expect(west.x).toBeLessThan(1.5);
  expect((await j.preview()).neighbor).toBeUndefined();

  await j.stand(channel, 86.5, 28);
  const east = await j.through(right, 'v_upper_beacon');
  expect(east).toMatchObject({ room: channel, hp: 5, y: 28 });
  expect(east.x).toBeGreaterThan(88);
  expect(east.flags.v_upper_lantern).toBeFalsy();
  expect((await j.preview()).neighbor).toBeUndefined();
});

test('Верхний сток: путь к закрытой линзе и выход со смотровой площадки', async ({ page }, info) => {
  const j = await channelJourney(page);
  await j.stand(spring, 45.3, 4);
  await j.keys(['Space'], 35, 12);
  expect(await j.read()).toMatchObject({ room: spring, y: 2, grounded: true, hp: 5 });
  await j.keys(['Space'], 40, 25);
  expect(await j.read()).toMatchObject({ room: channel, y: 30, hp: 5 });
  const kick = async (x: number, against: Direction, opposite: Direction, y: number, lead = 19) => {
    await j.walk(x);
    await j.keys([against, 'Space'], lead);
    await j.keys([against], 1);
    const at = await j.read();
    expect(at, JSON.stringify(at)).toMatchObject({ wallDir: against === left ? -1 : 1, hp: 5 });
    await j.keys([opposite, 'Space'], 1);
    expect((await j.read()).wallLock).toBeGreaterThan(0);
    await j.keys([opposite, 'Space'], 30, 12);
    const landed = await j.read();
    expect(landed, JSON.stringify(landed)).toMatchObject({ room: channel, y, hp: 5, grounded: true });
  };
  const hoist = async (x: number, y: number) => {
    await j.walk(x);
    await j.keys(['Space'], 39, 12);
    expect(await j.read()).toMatchObject({ room: channel, y, hp: 5, grounded: true });
  };
  await kick(72.9, left, right, 24);
  await kick(77.7, right, left, 18);
  await hoist(73.5, 15);
  await hoist(75.4, 12);
  await j.walk(77);
  await j.keys(['Space', right], 35, 18);
  let terrace = await j.read();
  if (terrace.y !== 28) {
    await j.walk(85.4);
    for (let i=0; i<6 && terrace.y!==28; i++) {
      await j.keys(['ArrowDown'],26,12);
      terrace = await j.read();
    }
  }
  expect(terrace, JSON.stringify(terrace)).toMatchObject({ room: channel, y: 28, hp: 5, grounded: true });
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info, 'channel-east-landing');
  await kick(84.6, left, right, 22);
  await hoist(85.4, 19);
  await hoist(84.5, 16);
  await hoist(84.5, 13);
  await j.walk(83.8);
  await j.keys(['Space', left], 37, 17);
  const across = await j.read();
  expect(across).toMatchObject({ room: channel, hp: 5, deaths: 0 });
  expect(across.x).toBeLessThan(79);
  await j.picture(info, 'channel-east-return');
  await j.walk(75.4);
  for (let i = 0; i < 5 && (await j.read()).room === channel; i++) {
    await j.keys(['ArrowDown'], 19, 20);
  }
  expect(await j.read()).toMatchObject({ room: spring, hp: 5, deaths: 0 });
});
