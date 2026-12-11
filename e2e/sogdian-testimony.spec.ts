import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Руины: два световых свидетельства, Зал имён, выход и загрузка', async ({ page }) => {
  await page.goto('/?room=r_deep&ab=dash,pogo,wall,swim,light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const progress = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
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
    until('', () => p.def.id === 'r_sogd_cistern', 'спуск во двор');
    step('', 35);
    step('down+jump');
    step('', 35);
    east('r_sogd_names');
    at(354);
    step('light', 65);
    const names = p.toast?.text;
    east('k_entry');
    p.autosave();
    localStorage.setItem('pamir_shadow_last', '0');
    return { closed, fromFloor, edict, cloth, names, flags: [seen('edict'), seen('cloth'), seen('public')] };
  });
  expect(progress).toMatchObject({ closed: true, fromFloor: 0, flags: [1, 1, 1] });
  expect(progress.edict).toContain('Западные ворота');
  expect(progress.cloth).toContain('Нас заперли');
  expect(progress.names).toContain('имя матери');

  await page.goto('/?hd=1');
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
    localStorage.setItem('pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'k_entry', abilities: ['dash', 'pogo', 'wall', 'swim', 'light'], coins: 117,
      visited: ['r_boss', 'r_deep', 'k_entry'], flags: { 'boss:bronze': 1 },
    }));
    localStorage.setItem('pamir_shadow_last', '0');
  });
  await page.goto('/?hd=1');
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
    return { oldSave, back, locked, revealed, forward: p.def.id };
  });
  expect(state).toEqual({ oldSave: { room: 'k_entry', coins: 117, bronze: 1 }, back: 'r_sogd_names', locked: true, revealed: false, forward: 'k_crystal' });
});

test('Можно вернуться за полотном, если приказ уже проявлен, а Зал имён ещё закрыт', async ({ page }) => {
  await page.goto('/?room=r_sogd_names&ab=light&hd=1');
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
      if (!done()) throw new Error(JSON.stringify(d.state()));
    };
    repeat('left', 150, () => p.def.id === 'r_sogd_cistern');
    repeat('left', 150, () => p.player.x <= 238);
    d.drive([['', 10]]);
    for (let i = 0; i < 7 && p.def.id === 'r_sogd_cistern'; i++) d.drive([['jump', 43], ['', 6]]);
    return { closed, missing, stopped, room: p.def.id, names: !!p.save.flags['sogd_public:open'] };
  });
  expect(result).toEqual({ closed: true, stopped: true, missing: expect.stringContaining('Полотно осталось в Красильных сводах'), room: 'r_sogd_cloth', names: false });
});
