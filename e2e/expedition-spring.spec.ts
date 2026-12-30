import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const camp = 'v_camp', pass = 'v_pass', spring = 'v_spring';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;

async function springJourney(page: Page, abilities = ['dash', 'pogo', 'wall']) {
  await page.addInitScript(({ abilities, slot, camp }) => {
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
      flags: { v_road_done: 1, v_river_sluice: 1, v_cliff_braced: 1, v_river_crossing: 1, 'boss:dev': 1 },
      bosses: ['dev'],
    }));
  }, { abilities, slot, camp });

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
      frescoes: p.save.frescoes, saveRoom: p.save.room, saveId: p.save.saveId,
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
  const closeModal = async () => {
    for (let i = 0; i < 24; i++) {
      if (!(await read()).modal) return;
      await keys(['Enter'], 1, 10);
    }
    expect((await read()).modal).toBe(false);
  };
  await continueSlot();
  return { updates, keys, read, continueSlot, stand, through, picture, walk, preview, closeModal };
}

test('Горячий ключ: вход с Перевала и обратная сухая дверь', async ({ page }, info) => {
  const j = await springJourney(page);
  await j.stand(pass, 85.5, 11);
  const approach = await j.preview();
  expect(approach).toMatchObject({ neighbor: spring });
  expect(approach.visited).not.toContain(spring);
  const entered = await j.through(right, spring, 110);
  expect(entered).toMatchObject({ room: spring, y: 28, hp: 5, deaths: 0 });
  await j.picture(info, 'spring-first-entry');

  const returned = await j.through(left, pass, 95);
  expect(returned).toMatchObject({ room: pass, y: 11, hp: 5, deaths: 0 });
  expect(await j.through(right, spring)).toMatchObject({ room: spring, y: 28, hp: 5 });
  await j.walk(3);
  await j.keys([left, 'KeyC'], 10, 8);
  expect(await j.read()).toMatchObject({ room: pass, y: 11, hp: 5, deaths: 0 });
  await j.picture(info, 'pass-dashed-return');
});

test('Горячий ключ: сухой разговор, мелкая купальня лечит без плавания, фреска сохраняется', async ({ page }, info) => {
  const j = await springJourney(page);
  // This synthetic loss of hearts/light stands in for previous hazards, not
  // an effect of the benign spring; the whole room is traversed on real keys.
  await j.stand(pass, 85.5, 11, 2, 0);
  const arrival = await j.through(right, spring);
  expect(arrival).toMatchObject({ room: spring, hp: 2, light: 0, y: 28, wet: false, deaths: 0 });
  expect(arrival.abilities).not.toContain('swim');
  await j.walk(22.5);
  expect(await j.read()).toMatchObject({ hp: 2, y: 28, wet: false });
  await j.keys(['ArrowUp'], 1, 12);
  await expect.poll(async () => (await j.read()).modal).toBe(true);
  await j.picture(info, 'chashma-first-visit');
  await j.closeModal();
  expect(await j.read()).toMatchObject({ light: 3, flags: { 'talk:c1': 1 } });

  await j.walk(35);
  const inBasin = await j.read();
  expect(inBasin).toMatchObject({ room: spring, y: 29, wet: true, oxygen: arrival.oxygen });
  await j.updates(185);
  expect(await j.read()).toMatchObject({ hp: 5, wet: true, x: inBasin.x, oxygen: arrival.oxygen, deaths: 0 });
  await j.picture(info, 'spring-basin');

  await j.walk(39.4);
  await j.keys([right, 'Space'], 38, 10);
  expect(await j.read()).toMatchObject({ room: spring, y: 28, hp: 5, wet: false, oxygen: arrival.oxygen });
  await j.walk(50.5);
  await j.keys(['ArrowUp'], 1, 12);
  await expect.poll(async () => (await j.read()).modal).toBe(true);
  expect((await j.read()).frescoes).toContain('varzob_spring');
  await j.picture(info, 'spring-fresco');
  await j.closeModal();

  await j.walk(29.7);
  expect(await j.read()).toMatchObject({ wet: true, oxygen: arrival.oxygen, hp: 5 });
  await j.keys([left, 'Space'], 38, 12);
  expect(await j.read()).toMatchObject({ room: spring, y: 28, wet: false, hp: 5, deaths: 0 });
  await j.walk(22.5);
  await j.keys(['ArrowUp'], 1, 12);
  await expect.poll(async () => (await j.read()).modal).toBe(true);
  await j.closeModal();
  expect(await j.read()).toMatchObject({ flags: { 'talk:c2': 1, 'song:water': 1 } });
  const quiet = await j.through(left, pass, 240);
  expect(quiet).toMatchObject({ room: pass, y: 11, hp: 5, deaths: 0 });
  expect(await j.through(right, spring)).toMatchObject({ room: spring, hp: 5 });
  await j.walk(22.5);
  await j.keys(['ArrowUp'], 1, 20);
  await expect.poll(async () => (await j.read()).modal).toBe(true);
  const revisited = await j.read();
  expect(revisited.flags['song:water']).toBe(1);
  expect(revisited.frescoes.filter(i => i === 'varzob_spring')).toHaveLength(1);
  expect(revisited.flags['talk:c1']).toBe(1);
  expect(revisited.flags['talk:c2']).toBe(1);
  expect(revisited.coins).toBe(60);
  await j.closeModal();
  expect((await j.continueSlot()).flags['song:water']).toBe(1);
  expect((await j.read()).frescoes).toContain('varzob_spring');
});

test('Горячий ключ: тайник над нижней тропой не обязателен и не платит дважды', async ({ page }, info) => {
  // Only ordinary Jump is needed in this optional nook.
  const j = await springJourney(page, ['dash', 'pogo']);
  const purse = 'coins:v_spring:travellers_purse';
  await j.stand(pass, 85.5, 11);
  expect(await j.through(right, spring)).toMatchObject({ room: spring, coins: 60 });
  await j.walk(21);
  const ordinary = await j.read();
  expect(ordinary).toMatchObject({ room: spring, y: 28, coins: 60, hp: 5 });
  expect(ordinary.collected).not.toContain(purse);

  const detour = async () => {
    let upper: Awaited<ReturnType<typeof j.read>> | undefined;
    // Start at the bottom of the dry rock lip. A launch too close to the
    // rock face bumps low; every retry is an ordinary on-screen jump.
    for (const x of [20.5, 20.875, 20.375]) {
      await j.walk(x, .06);
      await j.keys([left, 'Space'], 33, 12);
      upper = await j.read();
      if (upper.y === 25 && upper.grounded) break;
    }
    expect(upper).toMatchObject({ room: spring, y: 25, grounded: true, hp: 5 });
    await j.walk(14.75, .09);
    await j.keys([left, 'Space'], 20, 12);
    await j.walk(11.5);
    return j.read();
  };
  const found = await detour();
  expect(found).toMatchObject({ room: spring, y: 24, coins: 80, hp: 5 });
  expect(found.collected).toContain(purse);
  expect(found.collected).toContain('secret:v_spring:travellers_purse');
  await j.picture(info, 'spring-secret-after-discovery');

  await j.walk(21);
  expect(await j.read()).toMatchObject({ room: spring, y: 28, hp: 5, coins: 80 });
  expect(await j.through(left, pass, 180)).toMatchObject({ room: pass, coins: 80 });
  expect((await j.through(right, spring)).room).toBe(spring);
  expect(await detour()).toMatchObject({ room: spring, y: 24, coins: 80, hp: 5, deaths: 0 });
});

test('Горячий ключ: порог к скалам и верхнее устье открыты', async ({ page }) => {
  const j = await springJourney(page);
  // Boundary-only fixtures test both thresholds; they are not
  // offered as proof of reaching these positions from the entry.
  await j.stand(spring, 85, 28);
  const east = await j.through(right, 'v_top');
  expect(east).toMatchObject({ room: 'v_top', y: 11, hp: 5, deaths: 0 });
  expect(east.flags.v_upper_lantern).toBeFalsy();
  expect(await j.through(left, spring)).toMatchObject({ room: spring, y: 28, hp: 5 });

  await j.stand(spring, 45.5, 4);
  expect(await j.preview()).toMatchObject({ neighbor: 'v_upper_channel' });
  expect((await j.read()).visited).not.toContain('v_upper_channel');
  await j.keys(['Space'], 43, 12);
  expect(await j.read()).toMatchObject({ room: spring, y: 2, hp: 5, deaths: 0 });
  await j.keys(['Space'], 43, 12);
  expect(await j.read()).toMatchObject({ room: 'v_upper_channel', y: 30, hp: 5, deaths: 0 });
});

test('Горячий ключ: верхняя тропа и старые монеты доступны с нижнего берега', async ({ page }, info) => {
  const j = await springJourney(page);
  await j.stand(pass, 85.5, 11);
  expect(await j.through(right,spring)).toMatchObject({ room:spring, y:28, hp:5 });
  await j.walk(39.4);
  await j.keys([right, 'Space'],38,10);
  expect(await j.read()).toMatchObject({ y:28, wet:false, hp:5 });
  const hoist = async (x: number, y: number) => {
    await j.walk(x);
    await j.keys(['Space'],39,12);
    const q = await j.read();
    expect(q, JSON.stringify(q)).toMatchObject({ room:spring, y, grounded:true, hp:5 });
  };
  await hoist(42.5,25);
  await hoist(42.5,22);
  await hoist(44.5,19);
  await hoist(49.5,16);
  await hoist(54.5,13);
  await hoist(54.5,10);
  await hoist(50.5,7);
  await j.walk(48.45);
  await j.keys(['Space'],13);
  await j.keys(['Space',left],14,25);
  expect(await j.read()).toMatchObject({ room:spring, y:4, hp:5, grounded:true });
  await j.walk(41.5);
  expect(await j.read()).toMatchObject({ collected:expect.arrayContaining(['coins:v_spring:14,9']), coins:65, hp:5, deaths:0 });
  await j.picture(info, 'upper-gallery-stable-coins');
  await j.walk(45.5);
  const preview = await j.preview();
  expect(preview.neighbor).toBe('v_upper_channel');
  expect(preview.visited).not.toContain('v_upper_channel');

  // Walk off the east ends of the shelves into the dry lower bank, then
  // cross the shallow basin from the opposite direction and return.
  await j.keys([right], 141, 65);
  expect(await j.read()).toMatchObject({ room: spring, y: 28, grounded: true, hp: 5 });
  await j.walk(29.7);
  await j.keys([left, 'Space'], 38, 12);
  expect(await j.through(left, pass, 240)).toMatchObject({ room: pass, y: 11, coins: 65, hp: 5, deaths: 0 });
});
