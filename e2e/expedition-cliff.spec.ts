import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { touchPoints } from './touch-points';
import type { CliffBrace } from '../src/game/entities/cliff-brace';

type W = Window & { __game: Game; __loop: Loop };
async function cliffRun(page: Page, args = 'dash,pogo') {
  await page.goto('/?world=expedition&room=v_falls&ab=' + args);
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  const park = async (room: string, x: number, y: number, flags: Record<string, number> = {}) =>
    page.evaluate(({ room, x, y, flags }) => {
      const w = window as unknown as W;
      w.__loop.stop();
      const p = w.__game.scene as Play;
      Object.assign(p.save.flags, flags);
      p.loadRoom(room, { x: x * 16 - 5, y: y * 16 - 22 });
    }, { room, x, y, flags });
  const tick = (frames = 0) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
    const p = g.scene as Play;
    p.banner = null;
    if (n === -1) g.render(1);
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16, vy: p.player.body.vy,
      time: p.time, hp: p.hp, flags: { ...p.save.flags }, coins: p.save.coins,
      modal: !!p.modal, collected: [...p.save.collected], abilities: [...p.save.abilities],
      rings: p.ents.filter((e): e is CliffBrace => e.constructor.name === 'CliffBrace' || 'part' in e && 'manual' in e && e.hittable)
        .map(e => ({ part: e.part, x: e.cx / 16, y: e.y / 16 })),
    };
  }, frames);
  const keys = async (names: string[], n: number) => {
    for (const name of names) await page.keyboard.down(name);
    const s = await tick(n);
    for (const name of names) await page.keyboard.up(name);
    return s;
  };
  const move = async (x: number) => {
    for (let i = 0; i < 90; i++) {
      const s = await tick();
      if (Math.abs(s.x - x) < .16) return s;
      const frames = Math.min(70, Math.max(2, Math.floor((Math.abs(s.x - x) - .3) * 6)));
      await keys([s.x < x ? 'ArrowRight' : 'ArrowLeft'], frames);
    }
    throw new Error('Failed to approach x=' + x + ' from ' + JSON.stringify(await tick()));
  };
  return { park, tick, keys, move };
}

test('Обрыв: Водопад → два отскока → стопор → Водопад', async ({ page }, info) => {
  const { park, tick, keys, move } = await cliffRun(page);
  await park('v_falls', 56, 45, { v_river_sluice: 1 });
  await page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    // Simulate a run whose last visit to a samovar was at the camp.
    p.save.room = 'v_camp';
    p.save.saveId = 'v_camp';
  });
  await tick(10);
  await keys(['ArrowRight'], 42);
  const inside = await tick(9);
  expect(inside.room).toBe('v_cliff');
  expect(inside.flags.v_cliff_braced).toBeFalsy();
  await tick(-1);
  await page.screenshot({ path: info.outputPath('entry.png') });
  await move(39.7);
  await tick(5);
  await keys(['KeyZ'], 4);
  await keys(['ArrowDown', 'KeyX'], 14);
  expect((await tick()).rings[1].x).toBeGreaterThan(inside.rings[1].x);
  expect((await tick()).flags.v_cliff_braced).toBeFalsy();
  await tick(-1);
  await page.screenshot({ path: info.outputPath('tension.png') });
  await keys(['ArrowRight'], 31);
  await keys(['KeyZ'], 4);
  await keys(['ArrowDown','KeyX'], 14);
  const caught = await tick(24);
  expect(caught.flags.v_cliff_braced).toBe(1);
  expect(caught.flags.v_river_crossing).toBeFalsy();

  await move(46.5);
  await keys(['ArrowUp'], 1);
  expect((await tick()).flags.v_river_crossing).toBeFalsy(); // gauge
  await move(50.7);
  await tick(6);
  await keys(['ArrowUp'], 1);
  expect((await tick()).flags.v_river_crossing).toBe(1);
  await tick(-1);
  await page.screenshot({ path: info.outputPath('secured.png') });

  await keys(['ArrowLeft'], 160);
  const returned = await tick(10);
  expect(returned.room).toBe('v_falls');
  expect(returned.hp).toBe(5);
  expect(returned.flags.v_river_crossing).toBe(1);
  expect(returned.collected).not.toContain('secret:v_cliff:dry-seam');
  await tick(-1);
  await page.screenshot({ path: info.outputPath('returned.png') });
  await page.evaluate(() => ((window as unknown as W).__game.scene as Play).die());
  const resumed = await tick(150);
  expect(resumed.room).toBe('v_camp');
  expect(resumed.flags.v_cliff_braced).toBe(1);
  expect(resumed.flags.v_river_crossing).toBe(1);
  await page.evaluate(() => localStorage.setItem('expedition4:pamir_shadow_last', '0'));
  await page.goto('/?world=expedition');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainPick('Продолжить'));
  await page.waitForFunction(() => ((window as unknown as W).__game.scene as Play).def?.id === 'v_camp');
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  expect((await tick(20)).flags.v_river_crossing).toBe(1);
});

test('Обрыв: спуск с Водопада до Стоянки и обратный шов', async ({ page }) => {
  const { park, tick, keys, move } = await cliffRun(page);
  await park('v_falls', 56, 45);
  await tick(10);
  await keys(['ArrowRight'], 42);
  expect((await tick(9)).room).toBe('v_cliff');
  await move(37.5);
  await tick(6);
  for (const floor of [51, 57, 63]) {
    await keys(['ArrowDown', 'Space'], 16);
    expect((await tick(14)).y).toBe(floor);
  }
  await move(43);
  expect((await tick(23)).y).toBe(66);
  for (const floor of [72, 79]) {
    await keys(['ArrowDown', 'Space'], 16);
    expect((await tick(16)).y).toBe(floor);
  }
  await move(14.5);
  expect((await tick(16)).y).toBe(81);
  await keys(['ArrowDown', 'Space'], 14);
  const camp = await tick(40);
  expect(camp.room).toBe('v_camp');
  expect(camp.hp).toBe(5);
  expect(camp.collected).not.toContain('secret:v_cliff:dry-seam');
  await move(14.5);
  await keys(['KeyZ'], 37);
  expect((await tick(15)).room).toBe('v_cliff');
});

test('Обрыв: короткий путь закрыт без любого условия, открыт в обе стороны', async ({ page }) => {
  for (const [ab, secured, open] of [
    ['dash,pogo', 0, false], ['dash', 1, false], ['dash,pogo', 1, true],
  ] as const) {
    const { park, tick, keys } = await cliffRun(page, ab);
    const flags = { v_river_sluice: 1, v_river_crossing: secured };
    await park('v_gorge', 27, 28, flags);
    await tick(15);
    await keys(['ArrowRight'], 36);
    expect((await tick(16)).room).toBe(open ? 'v_cliff' : 'v_gorge');
    await park('v_cliff', 3, 79, flags);
    await tick(15);
    await keys(['ArrowLeft'], 36);
    expect((await tick(16)).room).toBe(open ? 'v_gorge' : 'v_cliff');
  }
});



test('Обрыв: тайник требует отдельного прыжка, выход из ниши и награда однократны', async ({ page }) => {
  const { park, tick, keys } = await cliffRun(page);
  await park('v_cliff', 10.5, 79);
  expect((await tick(18)).collected).not.toContain('secret:v_cliff:dry-seam');
  const enter = async () => {
    await page.keyboard.down('Space');
    await tick(11);
    await keys(['ArrowLeft'], 20);
    await page.keyboard.up('Space');
    return tick(12);
  };
  const found = await enter();
  expect(found.collected, JSON.stringify(found)).toContain('secret:v_cliff:dry-seam');
  expect(found.coins).toBe(18);
  await keys(['ArrowRight'], 38);
  expect((await tick(15)).x).toBeGreaterThan(10.5);
  await park('v_cliff', 10.5, 79);
  await tick(18);
  expect((await enter()).coins).toBe(18);
});

test.describe('Мобильное управление', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('Обрыв: отскок от устоя и скобы двумя пальцами', async ({ page }, info) => {
    const { park, tick, move } = await cliffRun(page);
    await park('v_cliff', 39.7, 45, { v_river_sluice: 1 });
    await tick(10);
    const { jump, attack } = await touchPoints(page, ['jump', 'attack'] as const);
    const bounds = (await page.locator('canvas#game').boundingBox())!;
    const neutral: [number, number] = [bounds.x + bounds.width * .13, bounds.y + bounds.height * .69];
    const down: [number, number] = [neutral[0], neutral[1] + 36];
    const right: [number, number] = [neutral[0] + 36, neutral[1]];
    const client = await page.context().newCDPSession(page);
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: [number, number][]) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x,y], i) => ({ x,y,id:i+1 })) });
    const pogo = async () => {
      await send('touchStart', neutral, jump);
      await tick(4);
      await send('touchMove', down, attack);
      const s = await tick(14);
      await send('touchEnd');
      return s;
    };
    const early = await pogo();
    expect(early.rings[1].x).toBeGreaterThan(44.82);
    await send('touchStart', neutral);
    await send('touchMove', right);
    await tick(34);
    await send('touchEnd');
    const brace = await pogo();
    expect(brace.flags.v_cliff_braced).toBe(1);
    expect(brace.flags.v_river_crossing).toBeFalsy();
    await move(50.7);
    await tick(6);
    await tick(-1);
    await page.screenshot({ path: info.outputPath('mobile-stop.png') });
  });
});
