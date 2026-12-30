import { expect, test, type Page } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

type W = Window & { __game: Game; __loop: Loop };
const key = 'expedition4:pamir_shadow_slot_0';
const cache = 'coins:r_stair:under-eave';

test.use({ serviceWorkers: 'block' });

async function continueHall(page: Page, witnessed: boolean, hasVictory: boolean, swim: boolean) {
  const original = {
    version: 3, room: 'r_hall1', saveId: 'r_hall1',
    abilities: ['dash', 'pogo', ...(swim ? ['swim'] : [])],
    collected: [cache], coins: 83, bosses: hasVictory ? ['nahang'] : [],
    visited: ['l_cave', 'r_stair', 'r_hall1'],
    flags: { l_boat_log: 1, r_threshold_lifted: 1, ...(witnessed ? {r_threshold_witnessed: 1} : {}) },
  };
  await page.addInitScript(({ key, original }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(next: Loop) { loop = next; next.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(original));
  }, {key, original});
  await page.goto('/?world=expedition');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  const frames = (n: number) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
  }, n);
  const tap = async (key: string) => {
    await page.keyboard.down(key);
    try { await frames(3); } finally { await page.keyboard.up(key); }
    await frames(4);
  };
  await frames(15);
  expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
  await tap('Enter');
  if (await page.evaluate(() => ((window as unknown as W).__game.scene as Title).page === 'news')) await tap('Escape');
  await tap('Enter');
  await page.waitForFunction(() => {
    const g = (window as unknown as W).__game;
    g.update();
    return !!(g.scene as Play).def;
  });
  await frames(20);
  return page.evaluate(key => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room: p.def.id, wet: p.player.inWater, grounded: p.player.onGround,
      hp: p.hp, x: p.player.cx / 16, floor: p.player.bottom / 16, deaths: p.save.deaths,
      coins: p.save.coins, flags: p.save.flags, abilities: p.save.abilities, collected: p.save.collected,
      disk: JSON.parse(localStorage.getItem(key)!),
    };
  }, key);
}

test('Older Hall slot with victory but no testimony resumes safely at the real Yard approach', async ({page}) => {
  const result = await continueHall(page, false, true, true);
  expect(result).toMatchObject({
    room: 'r_threshold_yard', wet: false, grounded: true, hp: 5, x:87.5, floor:28, deaths:0,
    coins:83,collected:[cache],abilities:['dash','pogo','swim'],
    flags:{'boss:nahang':1,r_threshold_lifted:1,l_boat_log:1},
    disk:{room:'r_threshold_yard',saveId:'r_threshold_yard',coins:83,collected:[cache]},
  });
  expect(result.flags.r_threshold_witnessed).toBeUndefined();
  expect(result.disk.flags.r_threshold_witnessed).toBeUndefined();
});

test('An incompatible Hall slot without swimming or a victory resumes by the dry Cave samovar', async ({page}) => {
  const result = await continueHall(page, true, false, false);
  expect(result).toMatchObject({
    room:'l_cave',wet:false,grounded:true,hp:5,coins:83,collected:[cache],abilities:['dash','pogo'],
    flags:{r_threshold_witnessed:1,r_threshold_lifted:1,l_boat_log:1},
    disk:{room:'l_cave',saveId:'l_cave',coins:83,collected:[cache]},
  });
  expect(result.flags['boss:nahang']).toBeUndefined();
});

test('A valid old Hall save keeps its address and starts on the Hall landing', async ({page}) => {
  expect(await continueHall(page, true, true, true)).toMatchObject({
    room:'r_hall1',wet:false,grounded:true,hp:5,coins:83,collected:[cache],
    abilities:['dash','pogo','swim'],flags:{'boss:nahang':1,r_threshold_witnessed:1},
    disk:{room:'r_hall1',saveId:'r_hall1',coins:83},
  });
});
