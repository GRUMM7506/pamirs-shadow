import { quietPassages } from './quiet-passages';
import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { DialogModal } from '../src/ui/dialog';
quietPassages();

type W = Window & { __loop: Loop; __game: Game };
async function city(page: Page) {
  await page.goto('/?world=expedition&room=c_teahouse&ab=dash&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  const tick = (n: number) =>
    page.evaluate((n) => {
      const g = (window as unknown as W).__game;
      for (let i = 0; i < n; i++) g.update();
      const p = g.scene as Play;
      p.banner = null;
      g.render(1);
      return {
        room: p.def.id,
        hp: p.hp,
        x: p.player.cx,
        y: p.player.bottom,
        flags: p.save.flags,
        collected: p.save.collected,
        coins: p.save.coins,
        lines: (p.modal as DialogModal | null)?.script?.map((l) => l.text) ?? [],
      };
    }, n);
  const stand = async (id: string, x: number, y: number, flags: Record<string, number> = {}) => {
    await page.evaluate(
      ({ id, x, y, flags }) => {
        const p = (window as unknown as W).__game.scene as Play;
        Object.assign(p.save.flags, flags);
        p.loadRoom(id, { x: x * 16 - 5, y: y * 16 - 20 });
      },
      { id, x, y, flags },
    );
    return tick(15);
  };
  const press = async (key: string, n = 1) => {
    await page.keyboard.down(key);
    await tick(n);
    await page.keyboard.up(key);
    return tick(5);
  };
  const talk = async () => {
    await press('ArrowUp');
    await page.waitForFunction(() => !!((window as unknown as W).__game.scene as Play).modal, undefined, {
      timeout: 3000,
    });
    return tick(26);
  };
  const finish = async () => {
    for (let i = 0; i < 14; i++) {
      if (!(await tick(10)).lines.length) return tick(8);
      await press('Enter');
    }
    throw new Error('Dialogue did not close');
  };
  return { tick, stand, press, talk, finish };
}

test('Somon • second cup, no mountain errand, and only one payment for the delivered letter', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 960, height: 720 });
  const { stand, talk, finish, tick } = await city(page);
  await stand('c_teahouse', 24.5, 13);
  expect((await talk()).lines.join(' ')).toContain('Четвёртая линия');
  await finish();
  expect((await talk()).lines).toEqual([
    'У вас там кто-то сидит?',
    'Где?',
    'Я просто хотел сумку поставить.',
    'У меня за спиной поставь. Там свет загородишь.',
  ]);
  await tick(40);
  await page.screenshot({ path: info.outputPath('somon.png') });
  await finish();
  const before = await stand('c_teahouse', 24.5, 13, { 'qi:let_bobo': 1 });
  expect((await talk()).lines.join(' ')).toContain('самовар');
  const paid = await finish();
  expect(paid.coins).toBe(before.coins + 25);
  expect(paid.flags['talk:q_let_bobo']).toBe(1);
  expect((await talk()).lines.join(' ')).toContain('блюдце');
  expect((await finish()).coins).toBe(paid.coins);
});

test('Line four • two knocks play only once and meeting requires the second conversation', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 540 });
  const { stand, talk, press, finish, tick } = await city(page);
  await stand('c_dispatch_room', 11.5, 12);
  expect((await talk()).lines.join(' ')).toContain('на крыше');
  await finish();
  await stand('c_last_call', 46.5, 22, { c_dispatch_done: 1 });
  const tap = await talk();
  expect(tap.lines).toEqual(['Если слышите, стукните!', 'Подожди. Ногу переставлю.']);
  expect(tap.flags.c_caller_shutter).toBe(1);
  expect(tap.flags.c_caller_met).toBeFalsy();
  await press('Enter');
  await tick(42);
  await page.screenshot({ path: info.outputPath('knock.png') });
  await finish();
  expect((await press('ArrowUp')).lines).toEqual([]);
  await stand('c_last_call', 43.5, 28);
  expect((await talk()).flags.c_caller_met).toBeFalsy();
  expect((await finish()).flags.c_caller_met).toBe(1);
  await stand('c_dispatch_room', 11.5, 12);
  expect((await talk()).lines.join(' ')).toContain('Мастер у лестницы');
});

test('Metro and depot • walking misses the recesses, jumping uncovers real rewards', async ({ page }) => {
  const { stand, press, tick } = await city(page);
  await stand('c_metro', 51, 11);
  expect((await press('ArrowRight', 66)).collected).not.toContain('vessel:c_metro:57,9');
  await stand('c_metro', 51, 11);
  await page.keyboard.down('KeyZ');
  await press('ArrowRight', 70);
  await page.keyboard.up('KeyZ');
  expect((await tick(15)).collected).toEqual(
    expect.arrayContaining(['vessel:c_metro:57,9', 'secret:c_metro:56,7']),
  );
  await stand('c_depot', 20.5, 11);
  expect((await press('ArrowRight', 66)).flags['qi:let_bobo']).toBeFalsy();
  await stand('c_depot', 20.5, 11);
  const shelf = await press('KeyZ', 45);
  expect(shelf.flags['qi:let_bobo']).toBe(1);
  expect(shelf.collected).not.toContain('secret:c_depot:25,4');
  expect(shelf.collected).not.toContain('coins:c_depot:18,6');
  await page.keyboard.down('KeyZ');
  const found = await press('ArrowRight', 62);
  await page.keyboard.up('KeyZ');
  expect(found.flags['qi:let_bobo']).toBe(1);
  expect(found.collected).toContain('secret:c_depot:25,4');
  expect(found.coins).toBe(shelf.coins + 20);
});

test('Camera • a live resize never exposes a wall copy', async ({ page }, info) => {
  const { stand, tick } = await city(page);
  await stand('c_bazaar', 10, 11);
  for (const [width, height, zoom] of [
    [1280, 540, 4 / 3],
    [960, 720, 360 / 272],
    [960, 540, 1],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(
      (zoom) => {
        const g = (window as unknown as W).__game;
        g.render(1);
        return Math.abs((g.scene as Play).cam.zoom - zoom) < 0.001;
      },
      zoom,
      { timeout: 4000 },
    );
    await tick(12);
    const bounds = await page.evaluate(() => {
      const p = (window as unknown as W).__game.scene as Play,
        c = p.cam;
      return [c.rx(1), c.ry(1), p.map.pw - c.rx(1) - c.viewW, p.map.ph - c.ry(1) - c.viewH];
    });
    for (const margin of bounds) expect(margin).toBeGreaterThanOrEqual(-0.0001);
    await page.screenshot({ path: info.outputPath('bazaar-' + width + '-' + height + '.png') });
  }
});

test('Lamplighters • real dash takeoffs in both directions and the inset ramp exit', async ({ page }) => {
  const { stand, tick, press } = await city(page);
  const flags = { 'boss:serpent': 1, c_rating_report: 1, c_rating_start: 1, c_rating_gate: 1 };
  for (const [room, left, right, floor] of [
    ['c_tower', 22, 33, 11], ['c_sewer', 33, 44, 11], ['c_night_yard', 8, 19, 11],
    ['c_service_bridge', 24, 35, 11], ['c_rating_ramp', 25, 35, 28], ['c_address_storehouse', 8, 18, 30],
  ] as const) {
    for (const dir of [1, -1]) {
      const key = dir > 0 ? 'ArrowRight' : 'ArrowLeft';
      const landing = room === 'c_address_storehouse' ? 29 : floor;
      const start = await stand(room, dir > 0 ? left - 0.5 : right + 1.5, dir > 0 ? floor : landing, flags);
      await page.keyboard.down(key);
      await tick(room === 'c_tower' && dir < 0 ? 15 : 12);
      await page.keyboard.down('Space');
      await tick(25);
      await page.keyboard.up('Space');
      await page.keyboard.down('KeyC');
      await tick(11);
      await page.keyboard.up('KeyC');
      await tick(21);
      await page.keyboard.up(key);
      const end = await tick(16);
      expect([end.room, end.hp, end.y], room + dir).toEqual([room, start.hp, (dir > 0 ? landing : floor) * 16]);
      expect(dir * (end.x / 16 - (dir > 0 ? right : left + 1)), room + dir).toBeGreaterThan(-0.31);
    }
  }
  await stand('c_rating_ramp', 15, 20, flags);
  await press('Space', 32);
  expect((await tick(45)).room).toBe('c_rating_scan');
  await stand('c_rating_scan', 45, 14, flags);
  await page.keyboard.down('ArrowDown');
  await press('Space', 1);
  await page.keyboard.up('ArrowDown');
  expect((await tick(72)).room).toBe('c_rating_ramp');
});

test('The sixth letter • one call, six levers and Rafik receives the last envelope', async ({ page }) => {
  const { stand, press, tick, finish } = await city(page);
  for (const [room, x, floor, flag] of [
    ['c_night_yard', 26, 11, 'c_rating_start'],
    ['c_rating_scan', 31, 11, 'c_rating_report'],
    ['c_rating_ramp', 40, 28, 'c_rating_gate'],
    ['c_rating_ramp', 71, 28, 'c_rating_wheel'],
    ['c_service_bridge', 81, 11, 'c_service_bridge_hatch'],
    ['c_address_storehouse', 4, 30, 'c_address_return'],
  ] as const) {
    await stand(room, x - 0.5, floor, { 'boss:serpent': 1 });
    await press('KeyX', 10);
    const state = await tick(20);
    expect(state.flags[flag], flag).toBe(1);
    if (flag === 'c_rating_start') {
      expect(state.lines.join(' ')).toContain('шесть писем');
      expect(state.lines.at(-1)).toMatch(/люк.*турникета/u);
      expect(state.lines.at(-1)).not.toMatch(/постучи|стукни/u);
    }
    if (flag === 'c_address_return') {
      expect(state.lines.join(' ')).toContain('Шестое');
      expect(state.flags.c_house_lit).toBe(1);
    }
    await finish();
  }
  await stand('c_night_yard', 25.5, 11);
  expect((await press('KeyX', 20)).lines).toEqual([]);
});

test('Old tower • the same leap fails during the blackout and lands on the lit sign', async ({ page }) => {
  const { stand, tick } = await city(page);
  for (const wait of [0, 65]) {
    const start = await stand('c_tower', 9.5, 11);
    await tick(wait);
    await page.keyboard.down('ArrowRight');
    await tick(12);
    await page.keyboard.down('Space');
    await tick(25);
    await page.keyboard.up('Space');
    await page.keyboard.down('KeyC');
    await tick(11);
    await page.keyboard.up('KeyC');
    await tick(21);
    await page.keyboard.up('ArrowRight');
    const state = await tick(16);
    if (wait) expect(state.hp).toBeLessThan(start.hp);
    else {
      expect(state.hp).toBe(start.hp);
      expect(state.y).toBe(11 * 16);
      expect(state.x / 16).toBeGreaterThan(20);
      expect(state.x / 16).toBeLessThan(23);
    }
  }
});

test('City • shortcuts and street doors admit the player in both directions', async ({ page }) => {
  const { stand, press, tick } = await city(page);
  const flags = { 'boss:serpent': 1, c_rating_report: 1, c_rating_start: 1, c_rating_gate: 1,
    c_caller_met: 1, c_dispatch_done: 1, c_service_bridge_hatch: 1, c_rating_wheel: 1 };
  for (const [west, width, east] of [
    ['c_alley', 30, 'c_market'], ['c_sewer', 90, 'c_depot'], ['c_antenna', 30, 'c_shrine'],
    ['c_shrine', 30, 'c_tower'], ['c_lamplighters_yard', 30, 'c_laundry_walkways'],
    ['c_laundry_walkways', 30, 'c_night_yard'], ['c_night_yard', 30, 'c_service_bridge'],
    ['c_address_storehouse', 30, 'c_rating_scan'],
  ] as const) {
    await stand(west, width - 1.5, 11, flags);
    await press('ArrowRight', 24);
    expect((await tick(45)).room, west).toBe(east);
    await stand(east, 1.5, 11, flags);
    await press('ArrowLeft', 24);
    expect((await tick(45)).room, east).toBe(west);
  }
  for (const [top, x, y, bottom, destinationX] of [
    ['c_metro', 15, 11, 'c_lantern_stair', 15],
    ['c_lantern_stair', 15, 15, 'c_lamplighters_yard', 15],
    ['c_lamplighters_yard', 15, 30, 'c_address_storehouse', 15],
    ['c_night_yard', 15, 32, 'c_rating_scan', 45],
    ['c_alley', 15, 13, 'c_sewer', 75],
    ['c_service_bridge', 15, 32, 'c_rating_ramp', 45],
    ['c_boss', 75, 15, 'c_service_bridge', 15],
  ] as const) {
    await stand(top, x, y, flags);
    await page.keyboard.down('ArrowDown');
    await press('Space', 1);
    await page.keyboard.up('ArrowDown');
    expect((await tick(72)).room, top).toBe(bottom);
    await stand(bottom, destinationX, 3, flags);
    await press('Space', 42);
    expect((await tick(45)).room, bottom).toBe(top);
  }
});

test('First bus • Seda sends the player to print and Safar shows the stop without another payout', async ({ page }) => {
  const { stand, talk, press, finish } = await city(page);
  await stand('c_dispatch_room', 11.5, 12, {
    'boss:serpent': 1,
    'talk:q_let_bobo': 1,
    c_house_lit: 1,
    c_dispatch_done: 1,
  });
  expect((await talk()).lines.join(' ').toLowerCase()).toContain('пешком');
  expect((await finish()).flags['talk:line4:walk']).toBe(1);

  await stand('c_antenna', 5.5, 6);
  expect((await press('ArrowUp')).flags.c_manizha_printed).toBe(1);
  await finish();

  await stand('c_dispatch_room', 11.5, 12);
  expect((await talk()).lines.join(' ').toLowerCase()).toContain('первый рейс');
  expect((await finish()).flags['talk:line4:firstBus']).toBe(1);

  await stand('c_teahouse', 24.5, 13);
  expect((await talk()).lines.join(' ').toLowerCase()).toContain('пиалу');
  const paid = await finish();
  expect(paid.flags['talk:expedition:fare']).toBe(1);
  await talk();
  expect((await finish()).coins).toBe(paid.coins);
});

test('First bus • after Dev, Safar still records the missed stop and does not pay twice', async ({ page }) => {
  const { stand, talk, finish } = await city(page);
  const before = await stand('c_teahouse', 24.5, 13, {
    'boss:serpent': 1, 'boss:dev': 1, 'talk:q_let_bobo': 1,
    c_house_lit: 1, c_manizha_printed: 1, 'talk:line4:walk': 1, 'talk:line4:firstBus': 1,
  });
  expect((await talk()).lines.join(' ')).toContain('пиалу');
  const complete = await finish();
  expect(complete.flags['talk:expedition:fare']).toBe(1);
  expect(complete.coins).toBe(before.coins);
  await stand('c_teahouse', 24.5, 13);
  await talk();
  expect((await finish()).coins).toBe(before.coins);
});

test('Varzob • both bus conversations, flag, blue float and a single shard', async ({page})=>{
  const { stand, press, talk, finish, tick } = await city(page);
  await stand('v_foot',24.5,11,{'boss:serpent':1,'talk:expedition:fare':1});
  expect((await talk()).lines.join(' ')).toContain('Сомона');
  expect((await finish()).flags.v_road_brief).toBe(1);
  await stand('v_road_transfer',50.5,9);
  await press('KeyX',10);
  expect((await tick(20)).flags.v_road_signal).toBe(1);
  await stand('v_foot',24.5,11);
  expect((await talk()).lines.join(' ')).toContain('Мама');
  expect((await finish()).flags.v_road_done).toBe(1);
  await stand('v_camp',20.5,30);
  expect((await talk()).lines.join(' ')).toContain('зубной');
  await finish();
  await stand('v_spray',44.5,7);
  await press('KeyX',10);
  expect((await tick(20)).flags.v_float_line).toBe(1);
  await stand('v_camp',20.5,30);
  expect((await talk()).lines.join(' ')).toContain('две четвёрки');
  expect((await finish()).flags.v_float_delivered).toBe(1);
  await talk();
  await finish();
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).save.heartShards)).toBe(1);
});

test('Varzob • Hamid accepts the blue float after Dev and gives only one shard', async ({page})=>{
  const { stand, press, talk, finish, tick } = await city(page);
  await stand('v_camp',20.5,30,{'boss:dev':1,v_river_sluice:1,v_river_crossing:1});
  expect((await talk()).lines.join(' ')).toContain('мост стих');
  expect((await finish()).flags['talk:f2']).toBe(1);
  expect((await talk()).lines.join(' ')).toContain('зубной');
  expect((await finish()).flags['talk:expedition:float']).toBe(1);
  await stand('v_spray',44.5,7);
  await press('KeyX',10);
  expect((await tick(20)).flags.v_float_line).toBe(1);
  await stand('v_camp',20.5,30);
  expect((await talk()).lines.join(' ')).toContain('две четвёрки');
  expect((await finish()).flags.v_float_delivered).toBe(1);
  await talk();
  await finish();
  expect(await page.evaluate(()=>((window as unknown as W).__game.scene as Play).save.heartShards)).toBe(1);
});

test('Varzob • physical return over all nine borders',async({page})=>{
  const {stand,press,tick}=await city(page);
  const flags={'boss:serpent':1,v_road_done:1,v_road_brief:1,v_river_sluice:1};
  for (const [left,x,y,right,v] of [
    ['v_road_transfer',30,28,'v_road_canopies',11],
    ['v_road_canopies',60,11,'v_foot',11],
    ['v_foot',60,11,'v_gorge',45],
    ['v_gorge',30,45,'v_camp',11],
    ['v_river',90,28,'v_gorge',11],
    ['v_river',90,11,'v_falls',45],
    ['v_spray',60,28,'v_falls',11],
  ] as const) {
    await stand(left,x-1.5,y,flags);
    await press('ArrowRight',22);
    expect((await tick(45)).room,left).toBe(right);
    await stand(right,1.5,v,flags);
    await press('ArrowLeft',22);
    expect((await tick(45)).room,right).toBe(left);
  }
  for(const [top,x,y,bottom] of [['v_foot',15,29,'c_antenna'],['v_river',45,45,'v_foot']] as const) {
    await stand(top,x,y,flags);
    await page.keyboard.down('ArrowDown');
    await press('Space');
    await page.keyboard.up('ArrowDown');
    expect((await tick(80)).room,top).toBe(bottom);
    await stand(bottom,15,3,flags);
    await press('Space',42);
    expect((await tick(50)).room,bottom).toBe(top);
  }
});

test('Varzob • catch the ascending carriage and jump off at the top',async({page})=>{
  const {stand,press,tick}=await city(page);
  await stand('v_road_transfer',19.4,28);
  await tick(265);
  await page.keyboard.down('ArrowLeft');
  await tick(11);
  await press('KeyZ',34);
  await page.keyboard.up('ArrowLeft');
  const high=await tick(148);
  expect(high.y/16).toBeLessThan(11);
  await page.keyboard.down('ArrowRight');
  await press('KeyZ',20);
  await press('KeyC',11);
  await page.keyboard.up('ArrowRight');
  const end=await tick(30);
  expect(end.y).toBe(9*16);
  expect(end.x/16).toBeGreaterThan(18);
});

test('Varzob • the weight requires a downward strike after finding the shrine', async ({ page }) => {
  const { stand, press, tick } = await city(page);
  await stand('v_gorge', 8.5, 42);
  await page.waitForFunction(() => !!((window as unknown as W).__game.scene as Play).modal);
  await tick(85);
  await press('Enter');
  await tick(38);
  expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Play).has('pogo'))).toBe(true);
  await stand('v_gorge', 22.5, 45);
  await press('KeyX', 10);
  expect((await tick(30)).flags.v_river_sluice).toBeFalsy();
  await stand('v_gorge', 23.5, 45);
  await page.keyboard.down('KeyZ');
  await tick(3);
  await page.keyboard.up('KeyZ');
  await page.keyboard.down('ArrowDown');
  await press('KeyX', 12);
  await page.keyboard.up('ArrowDown');
  expect((await tick(20)).flags.v_river_sluice).toBe(1);
});

test('Varzob • the sluice seals the upper approach and the ground', async ({ page }) => {
  const { stand, press, tick } = await city(page);
  await stand('v_gorge', 24, 42);
  await page.keyboard.down('ArrowRight');
  await press('KeyZ', 20);
  await press('KeyC', 11);
  const blocked = await tick(65);
  await page.keyboard.up('ArrowRight');
  expect(blocked.room).toBe('v_gorge');
  expect(blocked.x).toBeLessThan(27 * 16);
  await stand('v_gorge', 25, 45, {v_river_sluice: 1});
  await press('ArrowRight', 46);
  expect((await tick(50)).room).toBe('v_camp');
});

test('Varzob • plunge pools lift a falling player, carry them and allow a jump out', async ({page}) => {
  const { stand, tick, press } = await city(page);
  const state = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return { wet:p.player.inWater, swim:p.has('swim'), hp:p.hp, x:p.player.cx/16, bottom:p.player.bottom/16 };
  });
  for (const [room,x,surface] of [['v_spray',32,31],['v_falls',43,65]] as const) {
    await stand(room,x,surface-1);
    await tick(22);
    const floating = await state();
    expect(floating).toMatchObject({wet:true,swim:false,hp:5});
    expect(floating.bottom).toBeLessThan(surface+1.2);
    await tick(24);
    const carried = await state();
    expect(carried.x).toBeLessThan(floating.x);
    await press('KeyZ',12);
    const airborne = await state();
    expect(airborne.wet).toBe(false);
    expect(airborne.bottom).toBeLessThan(surface);
  }
});
