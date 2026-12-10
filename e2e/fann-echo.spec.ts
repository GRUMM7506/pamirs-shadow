import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Пещеры: два неверных адресата, путник, возврат и открытый путь к Стражу', async ({ page }) => {
  await page.goto('/?room=k_root&ab=dash,pogo,wall,swim,light,double&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const until = (keys: string, cond: () => boolean, label: string, max = 300) => {
      for (let i = 0; i < max && !cond(); i++) step(keys);
      if (!cond()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const enter = (keys: string, room: string) => until(keys, () => p.def.id === room, room);
    const at = (x: number) => {
      const right = p.player.x < x;
      until(right ? 'right' : 'left', () => right ? p.player.x >= x : p.player.x <= x, 'x=' + x);
      step('', 10);
    };
    const jump = () => { step('jump', 43); step('', 6); };
    const drop = () => { step('down+jump'); step('', 40); };
    const open = () => !!p.save.flags.fann_echo_addressed;
    const oldSong = () => Object.keys(p.save.flags).filter((k) => k.startsWith('song:')).sort();

    const fromRoot = p.map.solidRect(56 * 16, 9 * 16, 8, 8);
    d.tp('k_root', 2, 14);
    enter('left', 'k_fann_ascent');
    at(369);
    jump();
    const upper = p.player.y;
    step('left+jump', 23);
    step('left', 16);
    step('', 12);
    const middle = p.player.y;
    step('left+jump', 16);
    step('left', 3);
    step('left+jump', 27);
    step('', 20);
    enter('left', 'k_fann_gallery');
    at(233);
    for (let i = 0; i < 3 && p.def.id === 'k_fann_gallery'; i++) drop();
    enter('', 'k_fann_echo');
    for (let i = 0; i < 7 && p.player.bottom < 239; i++) drop();
    at(241);
    const songs = oldSong();
    step('light', 50);
    const wrongOwner = { text: p.toast?.text, open: open() };
    step('', 3);
    step('up');
    step('light', 50);
    const wrongKeeper = { text: p.toast?.text, open: open() };
    step('', 3);
    step('up');
    step('light', 60);
    const right = { text: p.toast?.text, open: open() };
    enter('right', 'k_fann_return');
    at(235);
    for (let i = 0; i < 8 && p.def.id === 'k_fann_return'; i++) jump();
    const shortcut = p.def.id;
    enter('right', 'k_root');
    const rootOpen = !p.map.solidRect(56 * 16, 9 * 16, 8, 8);
    localStorage.setItem('pamir_shadow_last', '0');
    return { fromRoot, upper, middle, wrongOwner, wrongKeeper, right, shortcut, rootOpen, songs, songsAfter: oldSong() };
  });
  expect(result.fromRoot).toBe(true);
  expect(result.wrongOwner).toMatchObject({ text: expect.stringContaining('На тропе по-прежнему темно'), open: false });
  expect(result.wrongKeeper).toMatchObject({ text: expect.stringContaining('дверь сторожихи'), open: false });
  expect(result.right).toMatchObject({ text: expect.stringContaining('Та же сила, другой путь'), open: true });
  expect(result.shortcut).toBe('k_fann_ascent');
  expect(result.rootOpen).toBe(true);
  expect(result.songsAfter).toEqual(result.songs);

  await page.goto('/?hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const loaded = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('k_glow', 44, 14);
    d.drive([['', 10]]);
    const upperOpen = !p.map.solidRect(44 * 16, 15 * 16, 8, 8);
    d.drive([['down+jump', 1], ['', 65]]);
    return { answered: p.save.flags.fann_echo_addressed, upperOpen, arena: p.def.id };
  });
  expect(loaded).toEqual({ answered: 1, upperOpen: true, arena: 'k_boss' });
});

test('Старый слот после Сердца тьмы сохраняет оба старых выхода', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'k_entry', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double'],
      coins: 73, flags: { 'boss:dark': 1, 'song:dark': 1 }, bosses: ['dark'], visited: ['k_entry', 'k_boss', 'k_root'],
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
    d.tp('k_glow', 44, 14);
    const upper = !p.map.solidRect(44 * 16, 15 * 16, 8, 8);
    d.tp('k_root', 53, 14);
    const root = !p.map.solidRect(56 * 16, 9 * 16, 8, 8);
    return { upper, root, previousSong: p.save.flags['song:dark'], coins: p.save.coins, answered: !!p.save.flags.fann_echo_addressed };
  });
  expect(state).toEqual({ upper: true, root: true, previousSong: 1, coins: 73, answered: false });
});

test('До обретения второго прыжка рычаг не открывает ворота, но можно выбраться назад', async ({ page }) => {
  await page.goto('/?room=k_fann_echo&ab=light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('k_fann_echo', 14, 14);
    d.drive([['up', 1], ['', 5], ['up', 1], ['light', 70]]);
    const solved = !!p.save.flags.fann_echo_addressed;
    const closed = p.map.solidRect(26 * 16, 12 * 16, 8, 8);
    for (let n = 0; n < 8 && p.def.id === 'k_fann_echo'; n++) d.drive([['jump', 43], ['', 6]]);
    return { solved, closed, room: p.def.id };
  });
  expect(state).toEqual({ solved: false, closed: true, room: 'k_fann_gallery' });
});
