import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

type W = Window & { __game: Game; __loop: Loop };
const bridge = 'v_bridge', wall = 'v_wall', camp = 'v_camp';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;

async function wallJourney(page: Page, won: boolean) {
  await page.addInitScript(({ won, slot, camp }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: camp, saveId: camp,
      abilities: ['dash', 'pogo'], coins: 60, visited: [camp, 'v_bridge'],
      flags: { v_road_done: 1, v_river_sluice: 1, v_cliff_braced: 1, v_river_crossing: 1, ...(won ? { 'boss:dev': 1 } : {}) },
      bosses: won ? ['dev'] : [],
    }));
  }, { won, slot, camp });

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
  await continueSlot();
  return { updates, keys, read, continueSlot, stand, through, picture };
}

test('Расщелина: незакрытый бой не открывает западный шов Моста', async ({ page }) => {
  const j = await wallJourney(page, false);
  await j.stand(bridge, 4.5, 11);
  const stop = await j.through(left, wall);
  expect(stop).toMatchObject({ room: bridge, hp: 5, deaths: 0, locked: false });
  expect(stop.x).toBeLessThan(1.5);
  expect(stop.flags['boss:dev']).toBeFalsy();
  expect(stop.visited).not.toContain(wall);
  // Isolated fixture only for the unreachable, unearned state of the reverse side.
  await j.stand(wall, 26.5, 45);
  const reverse = await j.through(right, bridge);
  expect(reverse).toMatchObject({ room: wall, hp: 5, deaths: 0, locked: false });
  expect(reverse.x).toBeGreaterThan(28);
  expect(reverse.x).toBeLessThan(29);
});

test('Расщелина: из Моста к знаку без отскока, дар сохраняется после возврата', async ({ page }, info) => {
  const j = await wallJourney(page, true);
  await j.stand(bridge, 4.5, 11);
  const arrived = await j.through(left, wall);
  expect(arrived).toMatchObject({ room: wall, y: 45, hp: 5, deaths: 0, abilities: ['dash', 'pogo'] });
  await j.picture(info, 'fissure-entry');
  await j.keys([left], 31, 5);
  const retreat = await j.through(right, bridge);
  expect(retreat).toMatchObject({ room: bridge, hp: 5, abilities: ['dash', 'pogo'] });
  expect((await j.through(left, wall)).room).toBe(wall);

  await j.keys([left], 128, 40);
  await expect.poll(async () => (await j.read()).modal).toBe(true);
  const gift = await j.read();
  expect(gift).toMatchObject({ room: wall, hp: 5, deaths: 0, abilities: ['dash', 'pogo', 'wall'], coins: 60 });
  expect(gift.collected).not.toContain('coins:v_wall:silt_shelf');
  const persisted = await page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), slot);
  expect(persisted.abilities).toEqual(['dash', 'pogo', 'wall']);
  await j.updates(45);
  await j.keys(['Enter'], 2, 15);
  expect((await j.read()).modal).toBe(false);
  await j.picture(info, 'fissure-shrine');

  // The first bronze brace is ordinary solid collision. A fresh jump while
  // leaning away gives a real wall kick; Dash is deliberately unused here.
  await j.keys([left], 72, 5);
  await j.keys([left, 'Space'], 19, 1);
  expect(await j.read()).toMatchObject({ grounded: false, wallDir: -1, hp: 5 });
  await j.keys([right, 'Space'], 1);
  expect((await j.read()).wallLock).toBeGreaterThan(0);
  await j.keys([right, 'Space'], 28, 10);
  const firstBrace = await j.read();
  expect(firstBrace, JSON.stringify(firstBrace)).toMatchObject({ y: 39, grounded: true, hp: 5 });
  await j.picture(info, 'fissure-first-brace');
  await j.keys(['ArrowDown', 'Space'], 15, 25);
  expect(await j.read()).toMatchObject({ y: 45, grounded: true, hp: 5 });

  const returned = await j.through(right, bridge, 210);
  expect(returned).toMatchObject({ room: bridge, hp: 5, deaths: 0, abilities: ['dash', 'pogo', 'wall'] });
  expect((await j.through(left, wall)).room).toBe(wall);
  await j.keys([left], 128, 40);
  expect(await j.read()).toMatchObject({ room: wall, modal: false, abilities: ['dash', 'pogo', 'wall'], coins: 60 });
  const restored = await j.continueSlot();
  expect(restored).toMatchObject({ room: camp, abilities: ['dash', 'pogo', 'wall'], flags: { 'boss:dev': 1 }, coins: 60 });
});

test('Расщелина: отдельный тайник под решёткой отдаёт награду один раз, лестница ведёт назад', async ({ page }, info) => {
  const j = await wallJourney(page, true);
  const walk = async (x: number) => {
    for (let i = 0; i < 40; i++) {
      const s = await j.read();
      if (Math.abs(x - s.x) < .23) return s;
      await j.keys([s.x < x ? right : left], Math.max(2, Math.min(65, Math.floor((Math.abs(s.x - x) - .2) * 6))), 5);
    }
    throw new Error('Could not stand at x=' + x + ': ' + JSON.stringify(await j.read()));
  };
  // Fixture is at the ordinary grate, not inside the secret. This check
  // deliberately uses no wall ability, so the side path cannot trap a scout.
  await j.stand(wall, 22.5, 45);
  const descend = async () => {
    await j.keys(['ArrowDown', 'Space'], 15, 35);
    expect((await j.read()).y).toBe(51);
    await walk(29.55);
    await j.keys(['ArrowDown', 'Space'], 15, 25);
    expect((await j.read()).y).toBe(57);
    await walk(41.3);
    return j.read();
  };
  const found = await descend();
  expect(found).toMatchObject({ room: wall, y: 62, hp: 5, coins: 84, abilities: ['dash', 'pogo'] });
  expect(found.collected).toContain('coins:v_wall:silt_shelf');
  await j.picture(info, 'fissure-niche');

  const climbs: readonly [number, Direction | null, number, number][] = [
    [37.0, null, 40, 60],
    [34.7, left, 24, 57],
    [30.0, left, 22, 54],
    [25.2, left, 24, 51],
    [23.8, right, 19, 48],
    [24.5, null, 40, 45],
  ];
  for (const [x, dir, frames, y] of climbs) {
    await walk(x);
    await j.keys(dir ? [dir, 'Space'] : ['Space'], frames, 16);
    const rise = await j.read();
    expect(rise, 'Landing ' + y + ': ' + JSON.stringify(rise)).toMatchObject({ y, grounded: true, hp: 5 });
  }
  const emerged = await j.through(right, bridge);
  expect(emerged).toMatchObject({ room: bridge, coins: 84, hp: 5, deaths: 0 });
  expect((await j.through(left, wall)).room).toBe(wall);
  await walk(22.5);
  expect(await descend()).toMatchObject({ room: wall, y: 62, coins: 84, hp: 5, deaths: 0 });
});
