import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Вес слова: две пробы, удар сверху, повторное взвешивание и открытый прилавок после загрузки', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'r_market',
      abilities: ['dash', 'pogo', 'wall', 'swim', 'light'],
      flags: { 'boss:bronze': 1 }, coins: 83,
      visited: ['r_market', 'r_boss'],
    }));
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const flag = (id: string) => p.save.flags[id] ?? 0;
    const go = (keys: string, done: () => boolean, label: string, n = 390) => {
      for (let i = 0; i < n && !done(); i++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify({ ...d.state(), state: p.player.state, boss: p.save.flags['boss:bronze'], lighting: p.lighting, tiles: p.def.rows.slice(11, 16), solids: p.map.solids.filter((s) => s.active) }));
    };
    const at = (x: number, keys = '') => {
      const left = p.player.cx > x;
      go((left ? 'left' : 'right') + keys, () => left ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
      step('', 7);
    };
    const talk = () => {
      step('up');
      for (let i = 0; i < 40 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
      step('', 8);
      if (p.modal) throw new Error('Разговор не завершился');
    };
    const seam = (x: number) => p.map.solidRect(x * 16 + 4, 14 * 16, 8, 8);
    const oldMarket = p.def.id;
    const oldUnblocked = !seam(0);
    d.tp('r_sogd_daylight', 4, 14);
    const entryClosed = seam(0);
    d.tp('r_market', 47, 14);
    step('', 8);
    talk();
    const accepted = flag('q:market_measure');
    // Начать реальный обход от западных рядов рынка, чтобы не пересекать спуск к Склепу.
    d.tp('r_market', 6, 14);
    go('left', () => p.def.id === 'r_sogd_daylight', 'перейти в шахту старым слотом');
    go('left+light', () => p.def.id === 'r_measure_workshop', 'перейти в мастерскую');
    at(344);
    step('up');
    step('', 12);
    const first = p.toast?.text;
    const stillClosed = seam(0);
    at(286);
    go('left+jump', () => p.player.cx < 192, 'перепрыгнуть фундамент весов');
    at(120);
    step('up');
    step('', 48);
    const second = p.toast?.text;
    go('left', () => p.def.id === 'r_measure_pivot', 'спуститься под балку');
    at(428);
    go('left+jump', () => p.player.cx < 344, 'ступень колодца');
    at(164);
    go('', () => p.player.onGround, 'встать у клина');
    step('left', 2);
    step('attack', 25);
    const unchanged = flag('r_measure_pin');
    at(145);
    step('jump', 10);
    go('', () => p.player.body.vy > 0 && p.player.bottom >= 204, 'опуститься над клином');
    step('down+attack');
    step('', 32);
    const afterPogo = flag('r_measure_pin');
    const stillUnverified = flag('r_measure_verified');
    step('', 22);
    at(199, '+jump');
    step('', 19);
    go('right+jump', () => p.player.cx > 283, 'первый уступ колодца');
    step('', 24);
    go('right+jump', () => p.player.cx > 360, 'второй уступ колодца');
    step('', 22);
    go('right+jump', () => p.def.id === 'r_measure_workshop' || p.player.cx > 442, 'выход с уступов');
    go('right', () => p.def.id === 'r_measure_workshop', 'вернуться к весам');
    at(120);
    step('up');
    step('', 8);
    const verified = p.toast?.text;
    at(182);
    go('right+jump', () => p.player.cx > 288, 'перепрыгнуть фундамент обратно');
    go('right', () => p.def.id === 'r_sogd_daylight', 'вернуться к окну');
    go('right+light', () => p.def.id === 'r_market', 'вернуться на рынок');
    d.tp('r_market', 47, 14);
    step('', 10);
    const talkCoins = p.save.coins;
    talk();
    const gain = p.save.coins - talkCoins;
    talk();
    const noDuplicate = p.save.coins - talkCoins;
    p.autosave();
    return { oldMarket, oldUnblocked, entryClosed, accepted, first, stillClosed, second, unchanged, afterPogo, stillUnverified, verified, gain, noDuplicate, done: flag('q:market_measure'), shutters: flag('r_sogd_shutters') };
  });
  expect(result).toMatchObject({ oldMarket: 'r_market', oldUnblocked: true, entryClosed: true, accepted: 1, stillClosed: true, unchanged: 0, afterPogo: 1, stillUnverified: 0, gain: 48, noDuplicate: 48, done: 2, shutters: 0 });
  expect(result.first).toContain('Попробуй тот же эталон');
  expect(result.second).toContain('чаша опускается дважды');
  expect(result.verified).toContain('Чаши на одной высоте');

  await page.reload();
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const restored = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('r_market', 47, 14);
    d.drive([['', 15], ['up', 1]]);
    return { state: p.save.flags['q:market_measure'], verified: p.save.flags.r_measure_verified, line: (p.modal as { script?: { text: string }[] } | null)?.script?.[0]?.text };
  });
  expect(restored).toMatchObject({ state: 2, verified: 1, line: expect.stringContaining('сам меняет чаши') });
});

test('Проба слева сохраняется отдельно, порядок проб не важен', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'r_market', abilities: ['dash', 'pogo', 'wall', 'swim', 'light'],
      flags: { 'q:market_measure': 1, r_sogd_shutters: 1 },
      visited: ['r_market'],
    }));
  });
  const useCup = async (tile: number) => {
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
    return page.evaluate((x) => {
      const { __dev: d, __loop: loop } = window as unknown as GameWindow;
      loop.stop();
      d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
      const p = d.play()!;
      const shutters = p.save.flags.r_sogd_shutters;
      d.tp('r_measure_workshop', x, 14);
      d.drive([['', 8], ['up', 1], ['', 40]]);
      return {
        quest: p.save.flags['q:market_measure'],
        left: p.save.flags.r_measure_left ?? 0,
        right: p.save.flags.r_measure_right ?? 0,
        sample: p.save.flags.r_measure_sample,
        closed: p.map.solidRect(4, 14 * 16, 8, 8),
        shutters,
      };
    }, tile);
  };
  await page.goto('/?world=archive169&hd=1');
  expect(await useCup(7)).toEqual({ quest: 1, left: 1, right: 0, sample: 1, closed: true, shutters: 1 });
  await page.reload();
  expect(await useCup(21)).toEqual({ quest: 1, left: 1, right: 1, sample: 2, closed: false, shutters: 1 });
});
