import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { Game } from '../src/game/game';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop; __game: Game }

test('Руины: два световых свидетельства, Зал имён, выход и загрузка', async ({ page }, info) => {
  await page.goto('/?world=archive169&room=r_deep&ab=dash,pogo,wall,swim,light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const progress = await page.evaluate(() => {
    const { __dev: d, __loop: loop, __game: game } = window as unknown as GameWindow;
    const shots: Record<string, string> = {};
    const capture = (name: string) => {
      game.render(1);
      shots[name] = (document.getElementById('game') as HTMLCanvasElement).toDataURL().split(',')[1]!;
    };
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const until = (keys: string, done: () => boolean, label: string) => {
      for (let i = 0; i < 280 && !done(); i++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const west = (to: string) => until('left', () => p.def.id === to, to);
    const east = (to: string) => until('right', () => p.def.id === to, to);
    const at = (x: number) => {
      const right = p.player.x < x;
      until(right ? 'right' : 'left', () => right ? p.player.x >= x : p.player.x <= x, 'x=' + x);
      step('', 8);
    };
    const seen = (name: string) => p.save.flags['sogd_' + name + ':open'] ?? 0;
    const closed = p.map.solidRect(14 * 16, 15 * 16, 8, 8);
    d.tp('r_deep', 7, 9);
    west('r_sogd_edict');
    at(129);
    step('light', 55);
    const edict = p.toast?.text;
    west('r_sogd_cloth');
    at(302);
    until('left+jump', () => p.player.x < 174, 'прыжок над выходным колодцем');
    at(101);
    step('light', 55);
    const fromFloor = seen('cloth');
    step('jump', 50);
    step('', 8);
    step('jump', 50);
    step('', 8);
    step('light', 55);
    const cloth = p.toast?.text;
    at(235);
    const blockedDrop = p.def.id === 'r_sogd_cloth' && p.player.bottom === 240;
    until('left', () => p.def.id === 'r_sogd_gate_top', 'западные ворота');
    at(358);
    const outside = p.toast?.text;
    capture('outside');
    at(151);
    until('', () => p.def.id === 'r_sogd_gate_inside', 'ход под воротами');
    step('', 22);
    step('right+down+jump', 24);
    at(351);
    const inside = p.toast?.text;
    capture('inside');
    east('r_sogd_cistern');
    east('r_sogd_names');
    at(354);
    step('light', 65);
    const names = p.toast?.text;
    at(299);
    step('up');
    const choice = (p.modal as { script?: { text: string }[] } | null)?.script?.at(-1)?.text;
    step('', 110); // type out the Courier's line, then show Darya's reply
    step('confirm');
    step('', 175);
    capture('darya');
    for (let i = 0; p.modal && i < 14; i++) d.drive([['', 12], ['confirm', 1]]);
    // Play all the way out and back through the reopened hatch, without resetting room state.
    west('r_sogd_cistern');
    at(233);
    for (let i = 0; i < 8 && p.def.id === 'r_sogd_cistern'; i++) {
      step('jump', 45);
      step('', 7);
    }
    if (p.def.id !== 'r_sogd_cloth') throw Error('Люк не открылся: ' + JSON.stringify(d.state()));
    at(235);
    until('', () => p.def.id === 'r_sogd_cistern', 'прямой люк после оглашения');
    const shortcut = p.def.id;
    step('', 20);
    step('right+down+jump', 26);
    east('r_sogd_names');
    east('k_entry');
    p.autosave();
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    return { shots, closed, fromFloor, edict, cloth, names, blockedDrop, outside, inside, choice, shortcut, flags: [seen('edict'), seen('cloth'), seen('public')] };
  });
  expect(progress).toMatchObject({ closed: true, fromFloor: 0, flags: [1, 1, 1] });
  expect(progress.edict).toContain('Западные ворота');
  expect(progress.cloth).toContain('Нас заперли');
  expect(progress.names).toContain('имя матери');
  for (const [name, shot] of Object.entries(progress.shots))
    await writeFile(info.outputPath(name + '.png'), Buffer.from(shot, 'base64'));
  expect(progress).toMatchObject({
    blockedDrop: true, shortcut: 'r_sogd_cistern',
    outside: expect.stringContaining('Засов снаружи'),
    inside: expect.stringContaining('следы ладоней'),
    choice: expect.stringContaining('сама'),
  });

  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const loaded = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const flags = ['edict', 'cloth', 'public'].map((f) => p.save.flags['sogd_' + f + ':open']);
    d.tp('r_deep', 15, 13);
    d.drive([['', 100]]);
    return { flags, room: d.state().room };
  });
  expect(loaded).toEqual({ flags: [1, 1, 1], room: 'k_entry' });
});

test('Старое сохранение в пещерах не требует новой главы; свет с обратной стороны не открывает решётку', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'k_entry', abilities: ['dash', 'pogo', 'wall', 'swim', 'light'], coins: 117,
      visited: ['r_boss', 'r_deep', 'k_entry'], flags: { 'boss:bronze': 1 },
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
    const oldSave = { room: p.def.id, coins: p.save.coins, bronze: p.save.flags['boss:bronze'] };
    d.tp('k_entry', 2, 14);
    d.drive([['left', 40], ['light', 70]]);
    const back = p.def.id;
    const locked = p.map.solidRect(26 * 16, 12 * 16, 8, 8);
    const revealed = !!p.save.flags['sogd_public:open'];
    d.drive([['right', 230]]);
    const forward = p.def.id;
    d.tp('r_sogd_cloth', 15, 13);
    d.drive([['', 90]]);
    return { oldSave, back, locked, revealed, forward, oldHatch: p.def.id };
  });
  expect(state).toEqual({ oldSave: { room: 'k_entry', coins: 117, bronze: 1 }, back: 'r_sogd_names', locked: true, revealed: false, forward: 'k_crystal', oldHatch: 'r_sogd_cistern' });
});

test('Можно вернуться за полотном, если приказ уже проявлен, а Зал имён ещё закрыт', async ({ page }) => {
  await page.goto('/?world=archive169&room=r_sogd_names&ab=light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.flag('sogd_edict:open');
    d.tp('r_sogd_names', 6, 14);
    d.drive([['light', 70]]);
    const closed = p.map.solidRect(10 * 16, 12 * 16, 8, 8);
    const missing = p.toast?.text;
    for (let i = 0; i < 5; i++) d.drive([['right+jump', 28], ['right', 5]]);
    const stopped = p.def.id === 'r_sogd_names' && p.player.cx < 170 && !p.save.flags['sogd_public:open'];
    const repeat = (keys: string, n: number, done: () => boolean) => {
      for (let i = 0; i < n && !done(); i++) d.drive([[keys, 1]]);
      if (!done()) throw new Error(JSON.stringify({ ...d.state(), playerState: p.player.state, modal: p.modal?.constructor.name,
        feet: p.player.bottom, rescue: p.respawnT, hitstop: p.hitstop, hint: p.toast?.text,
        nearby: p.ents.filter(e => Math.abs(e.cx - p.player.cx) < 45).map(e => [e.constructor.name, e.x, e.y]) }));
    };
    repeat('left', 160, () => p.def.id === 'r_sogd_cistern');
    repeat('left', 280, () => p.player.cx < 190);
    repeat('left+attack', 280, () => p.def.id === 'r_sogd_gate_inside');
    repeat('left', 280, () => p.player.cx <= 155);
    d.drive([['', 10]]);
    for (let i = 0; i < 7 && p.def.id === 'r_sogd_gate_inside'; i++) d.drive([['jump', 43], ['', 6]]);
    if (p.def.id !== 'r_sogd_gate_top') throw Error('Обратный подъём: ' + JSON.stringify(d.state()));
    repeat('right+jump', 110, () => p.player.cx > 212);
    repeat('right', 240, () => p.def.id === 'r_sogd_cloth');
    return { closed, missing, stopped, room: p.def.id, names: !!p.save.flags['sogd_public:open'] };
  });
  expect(result).toEqual({ closed: true, stopped: true, missing: expect.stringContaining('Полотно осталось в Красильных сводах'), room: 'r_sogd_cloth', names: false });
});

test('Тач: через ход водоносов снаружи внутрь без удара о решётку', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=archive169&room=r_sogd_gate_top&tx=9&ty=14&ab=dash,pogo,wall,swim,light&hd=1', baseURL).href);
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { room: p.def.id, feet: p.player.bottom, grounded: p.player.onGround, hp: p.hp, cx: p.player.cx, hint: p.toast?.text };
    });
    await page.waitForFunction(() => {
      const p = (window as unknown as FannWindow).__dev?.play();
      return p?.def.id === 'r_sogd_gate_inside' && p.player.onGround && !p.banner;
    });
    const start = await state();
    expect(start.grounded).toBe(true);
    expect(start.feet).toBeLessThanOrEqual(64);
    const touch = new FannTouch(page, await context.newCDPSession(page));
    await touch.stick(0, 24);
    await touch.mask(BIT.down);
    await expect.poll(async () => (await state()).feet, { intervals: [20, 30, 45] }).toBeGreaterThan(100);
    await touch.release();
    await touch.stick(24, 0);
    await touch.mask(BIT.right);
    await expect.poll(async () => (await state()).cx, { intervals: [20, 25, 35] }).toBeGreaterThan(345);
    await touch.release();
    expect(await state()).toMatchObject({ room: 'r_sogd_gate_inside', feet: 240, hp: start.hp, hint: expect.stringContaining('следы ладоней') });
    await page.screenshot({ path: info.outputPath('inside-touch.png') });
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ synthetic: 0, keyboard: 0 });
    expect(audit.maxActive).toBe(1);
  } finally {
    await context.close();
  }
});


test('Двор водоносов: старый верхний люк проходим одним пальцем', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true,
    hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=archive169&room=r_sogd_cistern&tx=14&ty=0&ab=light&hd=1', baseURL).href);
    await page.waitForFunction(() => !!(window as unknown as FannWindow).__dev?.play()?.player.onGround);
    await liveFrames(page, 165);
    const touch = new FannTouch(page, await context.newCDPSession(page));
    await touch.stick(0, 24);
    await touch.mask(BIT.down);
    await page.waitForFunction(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return p.def.id === 'r_sogd_cistern' && p.player.bottom > 16;
    });
    await touch.release();
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ synthetic: 0, keyboard: 0, maxActive: 1 });
  } finally {
    await context.close();
  }
});
