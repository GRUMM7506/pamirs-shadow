import { quietPassages } from './quiet-passages';
import { EXPEDITION } from '../src/world/expedition';
import { touchPoints } from './touch-points';
import { test, expect, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';
quietPassages(/all city and gorge encounters/);

type W = Window & { __game: Game; __loop: Loop; __dev: DevApi };
const keys: Record<string, string> = {
  r: 'ArrowRight',
  l: 'ArrowLeft',
  d: 'ArrowDown',
  j: 'KeyZ',
  a: 'KeyX',
  c: 'KeyC',
};
const called = { c_dispatch_done: 1, c_caller_met: 1 };

async function start(page: Page, room: string, x: number, floor: number, flags: Record<string, number> = {}) {
  await page.goto('/?world=expedition&room=c_teahouse&tx=15&ty=12&ab=dash&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(
    ({ room, x, floor, flags }) => {
      const w = window as unknown as W;
      w.__loop.stop();
      const p = w.__game.scene as Play;
      Object.assign(p.save.flags, flags);
      p.loadRoom(room, { x: x - 5, y: floor - 20 });
    },
    { room, x, floor, flags },
  );
  return async (script: string) => {
    for (const token of script.split(' ')) {
      const [, buttons, n] = token.match(/^([a-z]*)(\d+)$/)!;
      for (const k of buttons) await page.keyboard.down(keys[k]);
      await page.evaluate((ticks) => {
        for (let i = 0; i < ticks; i++) (window as unknown as W).__game.update();
      }, Number(n));
      for (const k of buttons) await page.keyboard.up(keys[k]);
    }
    return page.evaluate(() => {
      const p = (window as unknown as W).__game.scene as Play;
      return {
        room: p.def.id,
        x: p.player.cx,
        floor: p.player.bottom,
        hp: p.hp,
        locked: p.lockedDoors,
        gate: p.save.flags.c_depot_gate,
        ground: p.player.body.onGround(p.map),
      };
    });
  };
}

test('Expedition • all city and gorge encounters spawn outside walls', async ({ page }) => {
  // Full city and gorge room census; allow the normal browser budget as the map grows.
  test.setTimeout(240_000);
  await start(page, 'c_roof', 568, 384);
  const rooms = EXPEDITION.filter((r) => r.zone === 'city' || r.zone === 'varzob');
  const expected = rooms
    .flatMap((r) => (r.ents ?? []).filter((e) => e.type === 'enemy').map((e) => r.id + ':' + e.kind))
    .sort();
  const loaded = await page.evaluate(
    (ids) => {
      const g = (window as unknown as W).__game;
      const p = g.scene as Play;
      const mobs: string[] = [];
      for (const id of ids) {
        p.loadRoom(id, 'start');
        for (const e of p.ents) {
          if (!e.enemy || 'bossId' in e) continue;
          if (p.map.solidRect(e.x, e.y, e.w, e.h)) throw Error(id + ' blocked spawn at ' + e.x + ',' + e.y);
          mobs.push(id + ':' + ('mobLook' in e ? e.mobLook : 'unknown'));
        }
      }
      return mobs.sort();
    },
    rooms.map((r) => r.id),
  );
  expect(loaded).toEqual(expected);
  expect(loaded.some((id) => id.startsWith('c_'))).toBe(true);
  expect(loaded.some((id) => id.startsWith('v_'))).toBe(true);
});

for (const [room, x, floor] of [
  ['c_metro', 8, 11],
  ['v_road_transfer', 40, 16],
] as const) {
  test('Expedition • a real melee combo clears the patrol in ' + room, async ({ page }) => {
    const run = await start(page, room, x * 16 - 12, floor * 16);
    const alive = () =>
      page.evaluate(() => {
        const p = (window as unknown as W).__game.scene as Play;
        return p.ents.filter((e) => e.enemy && !e.dead).length;
      });
    const count = await alive();
    expect(count).toBeGreaterThan(0);
    const end = await run('a2 17 a2 17 a2 24');
    expect(end).toMatchObject({ room, hp: 5 });
    expect(await alive()).toBe(count - 1);
  });
}

test('Underpass • the same dash chain succeeds lit and fails during blackout', async ({ page }) => {
  const outbound = 'r26 rj29 rc11 r26';
  const run = await start(page, 'c_underpass', 296, 208);
  expect(await run('10 ' + outbound + ' rj21 rc11 r32 15')).toMatchObject({
    x: 726,
    floor: 192,
    hp: 5,
    ground: true,
  });
  const back = await start(page, 'c_underpass', 728, 192);
  expect(await back('10 l19 lj22 lc11 l34 lj24 lc11 l28 15')).toMatchObject({
    x: 315,
    floor: 208,
    hp: 5,
    ground: true,
  });
  const late = await start(page, 'c_underpass', 296, 208);
  const retry = await late('26 ' + outbound + ' 110');
  expect(retry).toMatchObject({ room: 'c_underpass', floor: 208, hp: 4, ground: true });
  expect(retry.x).toBeLessThan(352);
});

test('Tea house • both calls are required and the top landing allows retreat', async ({ page }) => {
  const down = '10 d45 10 d30 10 d30 10 d30 10 d45 15';
  for (const missing of Object.keys(called)) {
    const run = await start(page, 'c_teahouse', 232, 208, { ...called, [missing]: 0 });
    expect(await run(down)).toMatchObject({ room: 'c_underpass', floor: 208, hp: 5 });
  }
  const run = await start(page, 'c_teahouse', 232, 208, called);
  expect(await run(down)).toMatchObject({ room: 'c_boss', floor: 48, locked: false });
  expect(await run('j42 20')).toMatchObject({ room: 'c_underpass', hp: 5 });
  const fight = await start(page, 'c_boss', 712, 48, called);
  expect(await fight('10 d45 15 d45 15')).toMatchObject({ room: 'c_boss', locked: true });
});

test('Square • defeat the serpent with five hearts and dash only', async ({ page }) => {
  await start(page, 'c_teahouse', 232, 208);
  const result = await page.evaluate(() => {
    const { done, error, room } = (window as unknown as W).__dev.bot('boss:c_boss:5:dash', 9000);
    return { done, error, room };
  });
  expect(result).toEqual({ done: true, error: '', room: 'c_boss' });
});

test('Square • hit the lever, climb to metro and cross the live tracks both ways', async ({ page }) => {
  const run = await start(page, 'c_boss', 600, 240, { ...called, 'boss:serpent': 1 });
  expect(await run('10 l62 10 a1 40')).toMatchObject({ gate: 1, hp: 5 });
  expect(await run('l75 10 j40 10 lj18 20 rj18 20 lj18 20 j42 12')).toMatchObject({
    room: 'c_metro',
    floor: 192,
  });
  // Clear the patrol on the depot bank in both directions.
  expect(await run('lj31 l67 10 l26 lj25 lc11 l32 10 l38 lj40 l64 10')).toMatchObject({ room: 'c_depot', hp: 5 });
  expect(await run('r50 rj40 r70 10 r5 rj26 rc11 r34 12')).toMatchObject({
    room: 'c_metro',
    hp: 5,
    x: 506,
    ground: true,
  });
});

test('Bazaar • escape from the closed metro grate with ordinary jumps', async ({ page }) => {
  const run = await start(page, 'c_bazaar', 248, 176);
  expect(await run('12 d50 12 d50 15 d50 15 d50 15 d50 15')).toMatchObject({
    room: 'c_metro',
    floor: 208,
    hp: 5,
  });
  expect(await run('j43 10 lj12 30 rj13 30 j42 10 j42 10')).toMatchObject({ room: 'c_bazaar', hp: 5 });
});

test('Underpass • measure the two-dash chain using touch input', async ({ page }) => {
  await start(page, 'c_underpass', 296, 208);
  const client = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: number[][]) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], i) => ({ id: i + 1, x, y })),
    });
  const tick = (frames: number) =>
    page.evaluate((n) => {
      const game = (window as unknown as W).__game;
      for (let i = 0; i < n; i++) game.update();
      const p = game.scene as Play;
      return {
        hp: p.hp,
        x: p.player.cx,
        floor: p.player.bottom,
        device: game.input.device,
        ground: p.player.body.onGround(p.map),
      };
    }, frames);
  const successes: number[] = [];
  const right = [162, 436];
  const { jump, dash } = await touchPoints(page, ['jump', 'dash'] as const);
  const move = async (frames: number, action?: number[]) => {
    const buttons = action ? [action] : [];
    await touch('touchStart', [102, 436], ...buttons);
    await touch('touchMove', right, ...buttons);
    await tick(frames);
    await touch('touchEnd');
  };
  for (let delay = 0; delay <= 43; delay++) {
    await page.evaluate(() => {
      const p = (window as unknown as W).__game.scene as Play;
      p.hp = p.maxHearts;
      p.hitstop = p.respawnT = 0;
      p.player.state = 'normal';
      p.player.dashCd = p.player.jumpBuf = p.player.dropT = 0;
      p.loadRoom('c_underpass', { x: 291, y: 188 });
    });
    await tick(10);
    await move(26);
    await move(delay || 44, jump);
    if (delay) await move(11, dash);
    await move(26);
    await move(21, jump);
    await move(11, dash);
    await move(32);
    const end = await tick(15);
    expect(end.device).toBe('touch');
    if (end.hp === 5 && end.floor === 192 && end.x >= 693 && end.ground) successes.push(delay);
  }
  expect(successes).toEqual([25, 26, 27, 28, 29, 30]);
});
