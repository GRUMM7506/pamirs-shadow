import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const bridge = 'v_bridge', wall = 'v_wall', camp = 'v_camp';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;
const pass = 'v_pass', shore = 'l_shore';

async function passJourney(page: Page, abilities = ['dash', 'pogo'], lantern = false, lakeKnown = false) {
  await page.addInitScript(({ abilities, lantern, lakeKnown, slot, camp }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: camp, saveId: camp,
      abilities, coins: 60, visited: lakeKnown ? [camp, 'v_bridge', 'l_aqueduct'] : [camp, 'v_bridge'],
      flags: { v_road_done: 1, v_river_sluice: 1, v_cliff_braced: 1, v_river_crossing: 1, 'boss:dev': 1, ...(lantern ? { v_upper_lantern: 1 } : {}) },
      bosses: ['dev'],
    }));
  }, { abilities, lantern, lakeKnown, slot, camp });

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
      dash: p.player.state === 'dash', vy: p.player.body.vy,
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
  const stand = async (room: string, x: number, y: number) => {
    await page.evaluate(({ room, x, y }) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
    }, { room, x, y });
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

test('Перевал: живой подъём от знака Расщелины, переход и возврат', async ({ page }, info) => {
  const j = await passJourney(page);
  await j.stand(bridge, 4.5, 11);
  expect(await j.through(left, wall)).toMatchObject({ room: wall, hp: 5, abilities: ['dash', 'pogo'] });

  // The only injected position is on the previous room's west approach.
  // Pick up the shrine naturally; never grant wall in this walkthrough.
  await j.keys([left], 128, 40);
  await expect.poll(async () => (await j.read()).modal).toBe(true);
  expect((await j.read()).abilities).toEqual(['dash', 'pogo', 'wall']);
  await j.updates(45);
  await j.keys(['Enter'], 2, 15);
  await j.keys([left], 72, 5);
  await j.keys([left, 'Space'], 19, 1);
  expect((await j.read()).wallDir).toBe(-1);
  await j.keys([right, 'Space'], 29, 10);
  expect(await j.read()).toMatchObject({ y: 39, grounded: true, hp: 5 });

  const climb = async (x: number, against: Direction, approach: number, hop: number, dashAt: number, y: number, follow: number) => {
    const away = against === left ? right : left;
    const start = await j.walk(x, .04);
    await j.keys([against, 'Space'], approach);
    await j.keys([against], 1);
    if (hop) {
      await j.keys([against, 'Space'], hop);
      await j.keys([against], 1);
    }
    let atWall = await j.read();
    for (let i = 0; i < 3 && y === 31 && atWall.y > 33; i++) {
      await j.keys([against, 'Space'], 23);
      await j.keys([against], 1);
      atWall = await j.read();
    }
    expect(atWall, 'takeoff to y=' + y + ': ' + JSON.stringify(atWall)).toMatchObject({ wallDir: against === left ? -1 : 1, hp: 5 });
    await j.keys([away, 'Space'], 1);
    expect((await j.read()).wallLock).toBeGreaterThan(0);
    let beforeDash = null;
    if (dashAt > 0) {
      await j.keys([away, 'Space'], dashAt - 1);
      beforeDash = await j.read();
      await j.keys([away, 'Space', 'KeyC'], 1);
      expect((await j.read()).dash).toBe(true);
      await j.keys([away, 'Space'], follow - dashAt - 1);
    } else await j.keys([away, 'Space'], follow - 1);
    if (y === 31) await j.keys([away], 22, 15);
    else await j.updates(12);
    const landing = await j.read();
    expect(landing, 'landing y=' + y + ': ' + JSON.stringify([start, atWall, beforeDash, landing])).toMatchObject({ y, grounded: true, hp: 5 });
  };
  await climb(9.75, left, 21, 23, 12, 31, 38);
  await climb(23.9, right, 18, 22, -1, 24, 40);
  await climb(24.3, right, 18, 0, 13, 18, 32);
  await climb(7.1, left, 18, 22, 10, 11, 37);
  await climb(7.75, left, 18, 0, 10, 5, 25);

  await j.walk(14.8);
  await j.keys(['Space'], 39, 12);
  const lip = await j.read();
  expect(lip, JSON.stringify(lip)).toMatchObject({ room: wall, y: 2, hp: 5 });
  const fromWall = await j.preview();
  expect(fromWall).toMatchObject({ neighbor: pass, previewHeight: 64 });
  expect(fromWall.visited).not.toContain(pass);
  await j.picture(info, 'wall-open-up');

  await j.keys(['Space'], 40, 26);
  const entered = await j.read();
  expect(entered, JSON.stringify(entered)).toMatchObject({ room: pass, y: 30, hp: 5, deaths: 0, abilities: ['dash', 'pogo', 'wall'] });
  expect(entered.visited).toContain(pass);
  await j.picture(info, 'pass-entry');

  await j.walk(72.5);
  for (const y of [27, 24, 21, 18, 15, 12]) {
    await j.keys(['Space'], 39, 12);
    const step = await j.read();
    expect(step, 'Pass ascent ' + y + ': ' + JSON.stringify(step)).toMatchObject({ room: pass, y, grounded: true, hp: 5 });
  }
  expect((await j.read()).flags['qi:let_baliqchi']).toBeFalsy();
  await j.picture(info, 'pass-upper-landing');
  for (const y of [15, 18, 21, 24, 27, 30]) {
    await j.keys(['ArrowDown', 'Space'], 1, 28);
    expect(await j.read(), 'Pass descent ' + y).toMatchObject({ room: pass, y, grounded: true, hp: 5 });
  }
  await j.walk(75);
  await j.keys(['ArrowDown', 'Space'], 20, 24);
  const back = await j.read();
  expect(back, JSON.stringify(back)).toMatchObject({ room: wall, hp: 5, deaths: 0 });
  await j.picture(info, 'wall-return');
  expect(await j.continueSlot()).toMatchObject({ room: camp, abilities: ['dash', 'pogo', 'wall'], flags: { 'boss:dev': 1 }, deaths: 0 });
});

test('Перевал: оба устья закрыты без дара и преждевременный вид в соседнюю комнату скрыт', async ({ page }, info) => {
  const j = await passJourney(page);
  // Isolated negative fixtures occupy both sides of the unreachable state.
  await j.stand(wall, 14.8, 2);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.keys(['Space'], 45, 25);
  expect(await j.read()).toMatchObject({ room: wall, y: 2, hp: 5, abilities: ['dash', 'pogo'] });
  expect((await j.preview()).visited).not.toContain(pass);
  await j.picture(info, 'wall-closed');

  await j.stand(pass, 75, 30);
  await j.keys(['ArrowDown', 'Space'], 20, 60);
  expect(await j.read()).toMatchObject({ room: pass, hp: 5, deaths: 0, abilities: ['dash', 'pogo'] });
  expect((await j.preview()).neighbor).toBeUndefined();
});

test('Перевал: западный фонарь не открывает путь к озеру досрочно', async ({ page }) => {
  const j = await passJourney(page, ['dash', 'pogo', 'wall']);
  await j.stand(pass, 4.5, 11);
  const westCrossing = await j.through(left, shore);
  expect(westCrossing).toMatchObject({ room: pass, hp: 5, deaths: 0 });
  expect(westCrossing.x).toBeLessThan(1.5);
  expect(westCrossing.flags.v_upper_lantern).toBeFalsy();
  expect((await j.preview()).neighbor).toBeUndefined();

  await j.stand(shore, 86.5, 28);
  const eastCrossing = await j.through(right, pass);
  expect(eastCrossing).toMatchObject({ room: shore, hp: 5, deaths: 0 });
  expect(eastCrossing.x).toBeGreaterThan(88);
  expect((await j.preview()).neighbor).toBeUndefined();
});

test('Перевал: сигнальная решётка пропускает в обе стороны только после флага фонаря', async ({ page }) => {
  // A later card will own earning the lantern. This fixture tests only the
  // reciprocal door contract using a legitimately representable saved state.
  const j = await passJourney(page, ['dash', 'pogo', 'wall'], true, true);
  await j.stand(pass, 4.5, 11);
  const preview = await j.preview();
  expect(preview.neighbor).toBe(shore);
  expect(preview.visited).not.toContain(shore);
  expect(await j.through(left, shore)).toMatchObject({ room: shore, y: 28, hp: 5 });
  expect(await j.through(right, pass)).toMatchObject({ room: pass, y: 11, hp: 5 });
});

test('Перевал: письмо в отдельной кладке не лежит на основном проходе', async ({ page }, info) => {
  const j = await passJourney(page, ['dash', 'pogo', 'wall']);
  // Begin on the ordinary receiving deck, not at the letter or in the niche.
  await j.stand(pass, 75, 30);
  await j.walk(77.75);
  expect((await j.read()).flags['qi:let_baliqchi']).toBeFalsy();
  await j.keys([right, 'Space'], 37, 10);
  expect(await j.read()).toMatchObject({ room: pass, y: 28, grounded: true, hp: 5 });
  await j.walk(86.5);
  expect(await j.read()).toMatchObject({ room: pass, y: 28, hp: 5, flags: { 'qi:let_baliqchi': 1 } });
  expect((await j.read()).collected).toContain('secret:v_pass:21,13');
  await j.picture(info, 'found-letter');
  await j.walk(75);
  await j.updates(30);
  expect(await j.read()).toMatchObject({ room: pass, y: 30, hp: 5, deaths: 0 });
  await j.keys(['ArrowDown', 'Space'], 18, 25);
  expect(await j.read()).toMatchObject({ room: wall, hp: 5, flags: { 'qi:let_baliqchi': 1 } });
  expect(await j.continueSlot()).toMatchObject({ room: camp, flags: { 'qi:let_baliqchi': 1 } });
});
