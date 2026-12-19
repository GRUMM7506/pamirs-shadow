import { expect, test, type Page } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const hall = 'r_hall1', stair = 'r_stair';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', jump = 'Space';



async function hallJourney(page: Page) {
  await page.addInitScript(slot => {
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
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, l_guide_done: 1, 'boss:nahang': 1,
        r_threshold_lifted: 1, r_threshold_witnessed: 1 },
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
      grounded: p.player.onGround,
    };
  });
  const continueSlot = async () => {
    await page.goto('/?world=expedition&hd=1');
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
  const dropIntoHall = async () => {
    const dir = down, target = hall, limit = 100, extra = [jump];
    for (const k of [dir, ...extra]) await page.keyboard.down(k);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally { for (const k of [dir, ...extra]) await page.keyboard.up(k); }
    await updates(8);
    return read();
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
  return { keys, read, dropIntoHall, walk, place };
}

test('Stair service cage: from the original inspection deck through d175/d180 and up the cage', async ({ page }) => {
  test.setTimeout(78_000);
  const j = await hallJourney(page);
  await j.place(stair,36.6,28);
  await j.walk(45.69,.11);
  const top = await j.read();
  expect(top).toMatchObject({room:stair,y:28,hp:5,grounded:true});
  await j.keys([down,jump],24,105);
  const bottom = await j.read();
  expect(bottom).toMatchObject({room:stair,y:62,hp:5,grounded:true});
  expect(await j.dropIntoHall()).toMatchObject({room:hall,y:2,hp:5,deaths:0});
  await j.keys([jump],38,8);
  expect(await j.read()).toMatchObject({room:stair,y:62,hp:5,deaths:0});
  await j.walk(44.28,.17);
  await page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play;
    const cage=p.ents.find(e=>'dyT' in e&&'period' in e&&(e as unknown as {dyT:number;period:number}).dyT===-31);
    if(!cage)throw Error('actual cargo cage missing');
    for(let i=0;i<520&&cage.y < 60.875*16;i++)g.update();
  });
  await j.keys([jump],33,9);
  const on = await j.read();
  expect(on.y).toBeLessThan(61.1);
  await page.evaluate(()=>{
    const g=(window as unknown as W).__game;
    const p=g.scene as Play;
    for(let i=0;i<525&&p.player.bottom>30.6*16;i++)g.update();
  });
  const upper = await j.read();
  expect(upper.y).toBeLessThan(30.7);
  expect(upper.hp).toBe(5);
  await j.keys([jump],11);
  await j.keys([left,jump],25,18);
  expect(await j.read()).toMatchObject({room:stair,y:28,hp:5,deaths:0});
});
