import { expect, test, type Page } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';

type W = Window & { __game: Game; __loop: Loop };
const left = 'ArrowLeft', right = 'ArrowRight';

async function lakeRoute(page: Page, room: string, x: number, bottom: number) {
  await page.addInitScript(() => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
  });
  await page.goto('/?world=expedition&room=' + room + '&ab=dash,pogo&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(({ room, x, bottom }) => {
    const w = window as unknown as W;
    const p = w.__game.scene as Play;
    Object.assign(p.save.flags, { v_road_done: 1, v_river_sluice: 1, v_river_crossing: 1, v_float_line: 1, v_float_delivered: 1 });
    p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: bottom * 16 - p.player.body.h });
  }, { room, x, bottom });
  const tick = (n = 0) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
    const p = g.scene as Play;
    if (n === -1) { p.banner = null; g.render(1); }
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      hp: p.hp, grounded: p.player.onGround, deaths: p.save.deaths,
      abilities: p.save.abilities, flags: p.save.flags, visited: p.save.visited,
    };
  }, n);
  const chord = async (keys: string[], n: number, settle = 0) => {
    for (const k of keys) await page.keyboard.down(k);
    try { await tick(n); } finally { for (const k of keys) await page.keyboard.up(k); }
    return tick(settle);
  };
  const walkTo = async (x: number) => {
    for (let i = 0; i < 45; i++) {
      const s = await tick();
      if (Math.abs(s.x - x) < .18) return s;
      await chord([s.x < x ? right : left], Math.max(2, Math.min(65, Math.floor((Math.abs(s.x - x) - .18) * 6))), 5);
    }
    throw new Error('Could not walk to ' + x + ' from ' + JSON.stringify(await tick()));
  };
  const flight = async (dir: string, lead: number, jump: number, follow: number, dash = true) => {
    await page.keyboard.down(dir);
    try {
      if (lead) await tick(lead);
      await chord(['Space'], jump);
      if (dash) await chord(['KeyC'], 11);
      if (follow) await tick(follow);
    } finally {
      await page.keyboard.up(dir);
    }
    return tick(10);
  };
  const through = async (key: string, room: string, limit = 135) => {
    await page.keyboard.down(key);
    try {
      await page.evaluate(({ room, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== room; i++) g.update();
      }, { room, limit });
    } finally {
      await page.keyboard.up(key);
    }
    return tick(8);
  };
  await tick(12);
  return { tick, chord, walkTo, flight, through };
}

test('Искандеркуль: из Варзоба через первый разрыв водовода без дара пловца', async ({ page }, info) => {
  const j = await lakeRoute(page, 'v_river', 3.5, 11);
  expect((await j.through(left, 'l_aqueduct')).room).toBe('l_aqueduct');
  await j.walkTo(74);
  const gap = await j.flight(left, 8, 25, 17);
  expect(gap).toMatchObject({ room: 'l_aqueduct', y: 62, hp: 5, deaths: 0 });
  expect(gap.x).toBeLessThan(64);
  await j.tick(-1);
  await page.screenshot({ path: info.outputPath('aqueduct-first-gap.png') });

  // From the western lip each jump starts on the previously reached tread.
  // Keep the small run-ups where they matter rather than seeding each landing.
  for (const [x, dir, lead, jump, follow, y] of [
    [56.1875,left,0,34,6,61],
    [49.1875,left,0,19,8,58],
    [41.8125,right,0,23,8,55],
  ] as const) {
    await j.walkTo(x);
    const rise = await j.flight(dir, lead, jump, follow, y !== 61);
    expect(rise.y, 'Landing ' + y + ': ' + JSON.stringify(rise)).toBe(y);
    expect(rise.deaths).toBe(0);
  }
  const basin = await j.tick();
  expect(basin.abilities).toEqual(['dash', 'pogo']);
  expect(basin.flags.l_lantern_lit).toBeFalsy();
});

test('Водовод: узкая полка под плитой даёт сухой подъём при закрытом затворе и спуск на полку', async ({ page }, info) => {
  const j = await lakeRoute(page, 'l_aqueduct', 48.1875, 19);
  const below = await j.flight(left, 0, 17, 7);
  expect(below).toMatchObject({ y: 16, grounded: true, hp: 5 });
  await j.walkTo(41.8);
  const sill = await j.flight(right, 0, 7, 10);
  expect(sill).toMatchObject({ y: 15, grounded: true, hp: 5 });
  await j.tick(-1);
  await page.screenshot({ path: info.outputPath('new-dry-sill.png') });

  await j.walkTo(48.8);
  const east = await j.flight(right, 0, 34, 3, false);
  expect(east).toMatchObject({ y: 13, grounded: true, hp: 5 });
  await j.walkTo(51);
  const top = await j.chord(['Space'], 40, 10);
  expect(top).toMatchObject({ y: 10, grounded: true, hp: 5 });
  expect(top.flags.l_lantern_lit).toBeFalsy();
  await j.walkTo(44.5);
  expect((await j.tick(40)).y).toBe(10);

  await j.walkTo(51);
  const descent = await j.chord(['ArrowDown', 'Space'], 15, 20);
  expect(descent).toMatchObject({ y: 13, grounded: true, hp: 5 });
  await j.walkTo(49);
  expect(await j.tick(30)).toMatchObject({ y: 15, grounded: true, hp: 5 });
});

test('Водовод: с края полки под плитой хватает обычного прыжка', async ({ page }) => {
  const j = await lakeRoute(page, 'l_aqueduct', 41.8125, 16);
  const rise = await j.flight(right, 6, 34, 6, false);
  expect(rise).toMatchObject({ y: 15, grounded: true, hp: 5, deaths: 0 });
});
