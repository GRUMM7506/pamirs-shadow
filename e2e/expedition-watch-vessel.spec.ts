import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';


test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const stair = 'r_stair', tower = 'r_watch';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;

async function watchJourney(page: Page) {
  await page.addInitScript((slot) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: 'l_cave', saveId: 'l_cave',
      abilities: ['dash', 'pogo', 'swim'], coins: 41, visited: ['l_village', 'l_pier', 'l_cave', 'l_tunnel'],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, l_guide_done: 1, 'boss:nahang': 1 },
    }));
  }, slot);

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
      hp: p.hp, deaths: p.save.deaths,
      wet: p.player.inWater, collected: p.save.collected,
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
  const place = async (room: string, x: number, y: number) => {
    await page.evaluate(({ room, x, y }) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
    }, { room, x, y });
    await updates(10);
  };
  await continueSlot();
  return { keys, read, continueSlot, through, picture, walk, place };
}

async function stairAscent(j: Awaited<ReturnType<typeof watchJourney>>) {
  // Start at the wet landing, far from d173. All subsequent steps use genuine
  // keyboard inputs, including leaving the water and climbing the known bank.
  await j.place(stair,54.5625,25.875);
  await j.keys(['Space'],5);
  await j.keys([left,'Space'],22,26);
  const bank = await j.read();
  expect(bank).toMatchObject({room:stair,wet:false,hp:5});
  if(bank.y === 25) {
    await j.walk(48.5,.45);
    await j.keys(['Space'],33,10);
  }
  expect(await j.read()).toMatchObject({room:stair,y:22,wet:false});
  await j.walk(40.6,.4);
  await j.keys([left,'Space'],28,12);
  expect(await j.read()).toMatchObject({room:stair,y:20,wet:false});
  for(const [x, wait, travel, y] of [[26.65,8,20,17],[21.45,9,19,14],[15.45,9,19,11]]) {
    await j.walk(x!, .4);
    await j.keys(['Space'],wait!);
    await j.keys([left,'Space'],travel!,12);
    expect(await j.read()).toMatchObject({room:stair,y,wet:false});
  }
  // Advance against a live crawler, tapping the actual strike button.
  for(let i=0;i<9 && (await j.read()).x>4.4;i++) {
    await j.keys([left,'KeyX'],8); await j.keys([left],5);
  }
  expect(await j.read()).toMatchObject({room:stair, y:11, wet:false, deaths:0});
}

test('Watch vessel is above the ordinary tray, taken once with old key', async ({ page }, info) => {
  test.setTimeout(75_000);
  const j = await watchJourney(page);
  const stat = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return { light: p.save.lightMax, key: p.save.collected.includes('vessel:r_watch:14,2') };
  });
  await stairAscent(j);
  expect(await j.through(left,tower,100)).toMatchObject({room:tower,y:11,wet:false});
  await j.walk(53.5,.28);
  const base = await stat();
  expect(base.key).toBe(false);
  await j.picture(info,'gallery below vessel');
  await j.keys(['Space'],33,16);
  expect(await j.read()).toMatchObject({room:tower,y:8,wet:false,deaths:0});
  expect((await stat()).key).toBe(true);
  expect((await stat()).light).toBeGreaterThan(base.light);
  await j.picture(info,'vessel balcony claimed');
  await j.walk(57.6,.4);
  expect(await j.through(right,stair,100)).toMatchObject({room:stair,y:11,wet:false});
  const original = await j.continueSlot();
  expect(original.collected).toContain('vessel:r_watch:14,2');
  await stairAscent(j);
  expect(await j.through(left,tower,100)).toMatchObject({room:tower,y:11,wet:false});
  const persisted = await stat();
  await j.walk(53.5,.28);
  await j.keys(['Space'],33,16);
  expect(await stat()).toEqual(persisted);
});
