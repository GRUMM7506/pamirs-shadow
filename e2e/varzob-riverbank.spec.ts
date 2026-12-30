import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { MapView } from '../src/ui/mapview';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { TouchControls } from '../src/ui/touch';

interface GameWindow { __dev: DevApi; __loop: Loop; __game: { render(alpha: number): void } }

test('Варзоб перед Девом: заслонка, два отскока открывают настоящий вход на мост без проверки у рейки', async ({ page }, info) => {
  await beginArchiveSlot(page, '/?world=archive169&room=v_gorge&ab=dash,pogo&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(async (capture) => {
    const { __dev: d, __loop: loop, __game: game } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.flag('boss:serpent');
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const enter = (keys: string, room: string) => {
      for (let i = 0; i < 280 && p.def.id !== room; i++) step(keys);
      if (p.def.id !== room) throw new Error(room + ': ' + JSON.stringify(d.state()));
    };
    const go = (keys: string, check: () => boolean, label: string, max = 280) => {
      for (let i = 0; i < max && !check(); i++) step(keys);
      if (!check()) throw new Error(label + ': ' + JSON.stringify({ ...d.state(), feet: p.player.bottom, toast: p.toast?.text }));
    };
    const at = (x: number) => {
      const dir = x > p.player.cx ? 'right' : 'left';
      go(dir, () => Math.abs(p.player.cx - x) < 3, 'дойти до ' + x);
      step('', 7);
    };
    const jumpTo = (x: number, feet: number) => {
      step('', 7);
      for (let i = 0; i < 65; i++) {
        const aim = Math.abs(p.player.cx - x) > 6 ? (p.player.cx < x ? 'right' : 'left') : '';
        step(i < 26 ? (aim ? aim + '+jump' : 'jump') : aim);
        if (i > 13 && p.player.onGround && p.player.bottom <= feet && Math.abs(p.player.cx - x) < 25) return;
      }
      throw new Error('Настил ' + x + '/' + feet + ': ' + JSON.stringify({ ...d.state(), feet: p.player.bottom }));
    };
    d.tp('v_cliff', 24, 12);
    step('up');
    const early = !!p.save.flags.v_river_crossing;
    const denied = p.toast?.text;
    d.tp('v_gorge', 27, 14);
    const hp = p.hp;
    step('attack');
    step('', 24);
    const wrong = !!p.save.flags.v_river_sluice;
    step('jump', 21);
    step('down+attack');
    step('', 33);
    const sluice = p.save.flags.v_river_sluice;
    const safe = p.hp === hp;
    enter('right', 'v_camp');
    d.tp('v_falls', 15, 14);
    step('', 5);
    const flow = p.ents.find((e) => 'flow' in e) as { flow: number } | undefined;
    if (!flow) throw new Error('В комнате нет течения');
    d.tp('v_cliff', 24, 12);
    step('up');
    const deniedAfterSluice = p.toast?.text;
    d.tp('v_camp', 10, 14);
    at(133);
    jumpTo(128, 192);
    jumpTo(189, 144);
    jumpTo(267, 96);
    jumpTo(231, 48);
    at(242);
    enter('jump', 'v_cliff');
    step('', 50);
    const catchRing = p.ents.find((e) => 'part' in e && e.part === 'catch')!;
    if (!catchRing) throw new Error('Нет скобы');

    at(catchRing.cx);
    step('jump', 19);
    step('down+attack', 12);
    step('', 45);
    const reversed = !p.save.flags.v_cliff_braced && p.toast?.text?.includes('Начни с левого устоя');
    at(173);
    step('attack', 20);
    const side = catchRing.x === 256;
    const strikeFirst = () => {
      step('jump', 21);
      step('down+attack', 12);
      if (!p.toast?.text?.includes('Трос натянут')) throw new Error('Не сработал первый устой: ' + JSON.stringify(d.state()));
    };
    strikeFirst();
    step('', 40);
    const moved = catchRing.x > 256 && catchRing.x < 304;
    step('', 170);
    const reset = catchRing.x === 256 && !p.save.flags.v_cliff_braced;
    p.autosave();
    const stored = () => JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}').flags ?? {};
    const notSavedHalfway = !stored().v_cliff_tension && !stored().v_cliff_braced;
    strikeFirst();
    step('right', 9);
    step('right+dash', 11);
    go('right', () => p.player.cx >= 268, 'догнать скобу');
    step('', 3);
    go('', () => p.player.onGround, 'приземлиться для второго удара');
    for (let j = 0; j < 27; j++) {
      const aim = catchRing.cx - p.player.cx > 4 ? 'right+jump' : 'jump';
      step(aim);
    }
    step('down+attack', 13);
    const braced = p.save.flags.v_cliff_braced;
    const savedBrace = stored().v_cliff_braced;
    if (!braced) throw new Error('Не защёлкнулась скоба: ' + JSON.stringify({ ...d.state(), feet: p.player.bottom, ring: catchRing.cx, toast: p.toast?.text }));
    const crossing = p.save.flags.v_river_crossing;
    const gauge = p.toast?.text;
    step('map');
    for (let i = 0; i < 80 && !p.modal; i++) await new Promise<void>((resolve) => setTimeout(resolve, 10));
    const map = p.modal as unknown as (Pick<MapView, 'cam'> & { cw: number; ch: number }) | null;
    if (!map?.cam) throw new Error('Карта не открылась');
    const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
    const ctx = canvas.getContext('2d')!;
    let ring: { x: number; y: number } | undefined;
    const arc = ctx.arc;
    ctx.arc = (x, y, radius, start, end, ccw) => {
      if (ctx.strokeStyle === '#ffd46b' && ctx.lineWidth === 1 && radius >= 5 && radius <= 10) ring = { x, y };
      arc.call(ctx, x, y, radius, start, end, ccw);
    };
    try { game.render(1); } finally { delete (ctx as Partial<CanvasRenderingContext2D>).arc; }
    const goal = ring && {
      x: (ring.x - 240) / (map.cw * map.cam.z) + map.cam.cx,
      y: (ring.y - 113) / (map.ch * map.cam.z) + map.cam.cy,
    };
    const mapImage = capture ? canvas.toDataURL().split(',')[1] : undefined;
    step('', 6);
    step('map');
    if (p.modal) throw new Error('Карта не закрылась');
    step('', 40);
    at(305);
    jumpTo(372, 208);
    const safeCliff = p.hp === hp;
    jumpTo(376, 160);
    jumpTo(340, 112);
    jumpTo(275, 64);
    jumpTo(243, 16);
    at(240);
    enter('jump', 'v_ledge');
    const gateOpen = !p.map.solidRect(16, 10 * 16, 8, 8);
    if (!sluice || !crossing || !gateOpen) throw new Error(JSON.stringify({ sluice, crossing, gateOpen, gauge }));
    step('', 25);
    at(188);
    step('jump+left', 14);
    step('left+dash');
    enter('left', 'v_bridge');
    return { early, denied, wrong, sluice, safe, flow: flow.flow, deniedAfterSluice, reversed, side, moved, reset, notSavedHalfway, braced, savedBrace, safeCliff, gauge, crossing, gateOpen, goal, mapImage, room: p.def.id };
  }, !!process.env.VARZOB_MAP_SHOT);
  if (result.mapImage) await writeFile(info.outputPath('varzob-goal.png'), Buffer.from(result.mapImage, 'base64'));
  expect(result.goal?.x).toBeCloseTo(4, 3);
  expect(result.goal?.y).toBeCloseTo(1.5, 3);
  expect(result).toMatchObject({
    early: false, denied: expect.stringContaining('Вода закрывает'), wrong: false, sluice: 1, safe: true,
    flow: 0, deniedAfterSluice: expect.stringContaining('настил не закреплён'),
    reversed: true, side: true, moved: true, reset: true, notSavedHalfway: true, braced: 1, savedBrace: 1, safeCliff: true,
    gauge: expect.stringContaining('Путь к мосту открыт'), crossing: 1, gateOpen: true, room: 'v_bridge',
  });
  await expectArchiveIsolation(page);
});

test('Варзоб после Дева: цепкие руки, верхний фонарь, короткий спуск и загрузка', async ({ page }) => {
  await page.goto('/?world=archive169&room=v_spring&ab=dash,pogo,wall&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const until = (keys: string, done: () => boolean, label: string) => {
      for (let i = 0; i < 300 && !done(); i++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const at = (x: number) => {
      const dir = p.player.x < x ? 'right' : 'left';
      until(dir, () => dir === 'right' ? p.player.x >= x : p.player.x <= x, 'x=' + x);
      step('', 7);
    };
    const climb = (room: string, next: () => boolean) => {
      for (let i = 0; i < 9 && p.def.id === room && !next(); i++) {
        step('right+jump', 17);
        step('right', 3);
      }
    };
    d.tp('v_pass', 6, 11);
    const closed = p.map.solidRect(2 * 16, 9 * 16, 8, 8);
    d.tp('v_spring', 14, 9);
    climb('v_spring', () => false);
    const channel = p.def.id;
    until('right', () => p.def.id === 'v_upper_beacon', 'фонарь');
    at(273);
    climb('v_upper_beacon', () => p.player.x >= 336);
    at(365);
    step('up');
    const lit = p.save.flags.v_upper_lantern;
    if (!lit) throw new Error('Фонарь не зажжён: ' + JSON.stringify(d.state()));
    for (let i = 0; i < 4 && p.def.id === 'v_upper_beacon'; i++) {
      at(240);
      step('', 22);
      step('down+jump');
      step('', 38);
    }
    until('', () => p.def.id === 'v_top', 'короткий спуск');
    d.tp('v_pass', 6, 11);
    const open = !p.map.solidRect(2 * 16, 9 * 16, 8, 8);
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    return { closed, channel, lit, open };
  });
  expect(result).toEqual({ closed: true, channel: 'v_upper_channel', lit: 1, open: true });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const persisted = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('v_pass', 5, 11);
    d.drive([['left', 68]]);
    return { lit: p.save.flags.v_upper_lantern, room: p.def.id };
  });
  expect(persisted).toEqual({ lit: 1, room: 'l_shore' });
});

test('Старый слот с побеждённым Девом и плаванием не закрывается на обратном пути', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'v_camp', abilities: ['dash', 'pogo', 'wall', 'swim'],
      coins: 62, flags: { 'boss:dev': 1 }, bosses: ['dev'],
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('v_ledge', 12, 14);
    const bridge = !p.map.solidRect(16, 10 * 16, 8, 8);
    d.tp('v_pass', 5, 11);
    const lake = !p.map.solidRect(32, 9 * 16, 8, 8);
    return { bridge, lake, coins: p.save.coins, solved: !!p.save.flags.v_upper_lantern };
  });
  expect(state).toEqual({ bridge: true, lake: true, coins: 62, solved: false });
});

test('Слот с ранее открытым мостом загружается без обязательного повторного ремонта', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'v_ledge', abilities: ['dash', 'pogo'], coins: 56, flags: { v_river_sluice: 1, v_river_crossing: 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const loaded = p.def.id;
    d.tp('v_ledge', 12, 14);
    d.drive([['', 20], ['jump+left', 14], ['left+dash', 1], ['left', 64]]);
    return { loaded, room: p.def.id, coins: p.save.coins, renewed: !!p.save.flags.v_cliff_braced };
  });
  expect(result).toEqual({ loaded: 'v_ledge', room: 'v_bridge', coins: 56, renewed: false });
});

test('Слот 3.13.5 с закреплённой скобой не требует подходить к рейке', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'v_cliff', abilities: ['dash', 'pogo'], coins: 61,
      flags: { v_river_sluice: 1, v_cliff_braced: 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  expect(await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    return { room: p.def.id, coins: p.save.coins, opened: p.save.flags.v_river_crossing };
  })).toEqual({ room: 'v_cliff', coins: 61, opened: 1 });
});

test('Тач: цепкие руки проводят от подножия стены до верхнего фонаря', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const url = new URL('/?world=archive169&room=v_upper_beacon&tx=17&ty=14&ab=dash,pogo,wall&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`);
    await page.goto(url.href);
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
    const jump = await page.evaluate(() => {
      const btn = (window as unknown as { __touch: TouchControls }).__touch.buttons().find((b) => b.id === 'jump')!;
      const canvas = document.querySelector('canvas')!;
      const r = canvas.getBoundingClientRect();
      return { x: r.left + btn.x * r.width / canvas.width, y: r.top + btn.y * r.height / canvas.height, id: 2 };
    });
    const cdp = await context.newCDPSession(page);
    const start = { x: 90, y: 315, id: 1 };
    const right = { x: 141, y: 315, id: 1 };
    const up = { x: 90, y: 272, id: 1 };
    const input = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: typeof start[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const state = () => page.evaluate(() => {
      const p = (window as unknown as GameWindow).__dev.play()!;
      return { x: p.player.cx, feet: p.player.bottom, hp: p.hp, lit: p.save.flags.v_upper_lantern ?? 0 };
    });
    const hp = (await state()).hp;
    for (let i = 0; i < 20; i++) {
      await input('touchStart', [start]);
      await input('touchMove', [right]);
      const pos = await state();
      if (pos.feet <= 128 && pos.x >= 300) break;
      await input('touchStart', [right, jump]);
      await page.waitForTimeout(270);
      await input('touchEnd', []);
      await page.waitForTimeout(28);
    }
    await expect.poll(async () => (await state()).x, { intervals: [25, 30, 35] }).toBeGreaterThanOrEqual(356);
    await input('touchEnd', []);
    await input('touchStart', [start]);
    await input('touchMove', [up]);
    await expect.poll(async () => (await state()).lit).toBe(1);
    await input('touchEnd', []);
    expect((await state()).hp).toBe(hp);
  } finally {
    await context.close();
  }
});
