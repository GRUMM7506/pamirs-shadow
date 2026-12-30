import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { ASHT_WATER, ASHT_WATER_REWARD } from '../src/world/asht-water';

interface W { __dev: DevApi; __loop: Loop }

test('Ашт: от старого сейва у загона через озеро обратно к Умеду', async ({ page }, info) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'a_camp', coins: 72, maxHp: 10, hp: 10,
      abilities: ['dash', 'pogo', 'wall', 'swim'], visited: ['a_camp', 'a_salt'],
      flags: { 'talk:u1': 1, 'talk:u2': 1, 'lamb:trail': 1, 'lamb:pasture': 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => (window as unknown as Partial<W>).__dev);
  const result = await page.evaluate(async (A) => {
    const { __dev: d, __loop: loop } = window as unknown as W;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 28], ['confirm', 1], ['', 55]]);
    const p = d.play()!;
    const step = (keys = '', n = 1) => d.drive([[keys, n]]);
    const go = (keys: string, done: () => boolean, label: string, n = 300) => {
      for (let i = 0; i < n && !done(); i++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const at = (x: number, extra = '') => {
      const left = p.player.cx > x;
      go((left ? 'left' : 'right') + extra, () => left ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
      step('', 8);
    };
    const interact = async (dialog = false) => {
      step('up');
      if (dialog) {
        for (let i = 0; i < 100 && !p.modal; i++) await new Promise<void>((r) => setTimeout(r, 10));
        if (!p.modal) throw new Error('Умед не начал говорить: ' + JSON.stringify(d.state()));
      }
      for (let i = 0; i < 45 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
      if (p.modal) throw new Error('Разговор не завершился');
      step('', 8);
    };

    // Старинная награда и записи разговора не требуют новой линии.
    const camp = p.def.id;
    at(216);
    await interact(true);
    const started = p.save.flags[A.quest];
    if (!started) throw new Error(JSON.stringify({ x: p.player.cx, y: p.player.bottom, state:d.state(), flags:p.save.flags, abilities:p.save.abilities, toast:p.toast?.text }));
    go('left', () => p.def.id === 'a_salt', 'из Коша к озеру');
    const onValveDeck = () => p.player.onGround && p.player.bottom <= 208 && p.player.cx > 709 && p.player.cx < 778;
    const valveFromRight = () => {
      at(810);
      go('left+jump', () => p.player.cx < 762, 'прыгнуть на настил');
      step('', 24);
      at(744);
      if (!onValveDeck()) throw new Error('Не встал на настиле у крана: ' + JSON.stringify(d.state()));
    };
    valveFromRight();
    step('up');
    const blocked = p.toast?.text;
    step('', 8);
    const early = p.save.flags[A.flowing] ?? 0;
    at(534);
    go('left+jump', () => p.player.cx < 458, 'подняться на соляной берег');
    at(356);
    step('down+jump', 5);
    go('down', () => p.player.swimming && p.player.cy > 230, 'нырнуть за чекой');
    await interact();
    const pin = p.save.flags[A.pin];
    step('up+right', 33);
    go('right+jump+up', () => p.player.cx > 530, 'выбраться на правый берег');
    go('right+jump', () => p.player.cx > 810, 'к сухой кромке справа');
    valveFromRight();
    await interact();
    const flowing = p.save.flags[A.flowing];
    go('right+jump', () => p.def.id === 'a_camp', 'вернуться к загону');
    at(216);
    const oldCoins = p.save.coins;
    await interact(true);
    await interact(true);
    return { camp, started, early, blocked, pin, flowing, done: p.save.flags[A.quest], earned: p.save.coins - oldCoins, firstTalk: p.save.flags['talk:u1'] };
  }, ASHT_WATER);
  expect(result).toMatchObject({ camp: 'a_camp', started: 1, early: 0, pin: 1, flowing: 1, done: 2, earned: ASHT_WATER_REWARD, firstTalk: 1 });
  expect(result.blocked).toContain('без круглой чеки');

  const slot = await page.evaluate(() => JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!));
  expect(slot.flags).toMatchObject({ [ASHT_WATER.quest]: 2, [ASHT_WATER.pin]: 1, [ASHT_WATER.flowing]: 1 });
  await page.reload();
  await page.waitForFunction(() => (window as unknown as Partial<W>).__dev);
  const restored = await page.evaluate((A) => {
    const { __dev: d, __loop: loop } = window as unknown as W;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 28], ['confirm', 1], ['', 55]]);
    const p = d.play()!;
    return { room: p.def.id, quest: p.save.flags[A.quest], water: p.save.flags[A.flowing], schema: p.save.version };
  }, ASHT_WATER);
  expect(restored).toEqual({ room: 'a_camp', quest: 2, water: 1, schema: 3 });
  if (process.env.ASHT_SHOTS) {
    await page.evaluate(() => {
      const w = window as unknown as W & { __game: { render(alpha: number): void } };
      w.__dev.drive([['', 90]]);
      w.__game.render(1);
    });
    await page.locator('canvas').first().screenshot({ path: info.outputPath('asht-trough.png') });
  }
});

test('Ответ Давлата не вытесняет старые реплики и строку песни', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'a_fold', abilities: ['dash', 'pogo', 'swim', 'wall', 'light', 'double'],
      visited: ['a_fold', 'p_kishlak'], flags: { 'boss:khurshed': 1, 'q:asht_water': 2, 'talk:kh1': 1, 'talk:kh2': 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => (window as unknown as Partial<W>).__dev);
  const result = await page.evaluate(async () => {
    const w = window as unknown as W;
    const d = w.__dev;
    w.__loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 35], ['confirm', 1], ['', 45]]);
    const p = d.play()!;
    const talk = async () => {
      d.drive([['', 8], ['up', 1]]);
      for (let i = 0; i < 100 && !p.modal; i++) await new Promise<void>((r) => setTimeout(r, 10));
      if (!p.modal) throw new Error('Нет разговора: ' + JSON.stringify(d.state()));
      for (let i = 0; i < 45 && p.modal; i++) d.drive([['', 14], ['confirm', 1]]);
      if (p.modal) throw new Error('Разговор не завершился');
    };
    d.tp('a_fold', 24, 14);
    await talk();
    const invite = p.save.flags.asht_brother_invited;
    d.tp('p_kishlak', 20, 14);
    const order = [];
    for (let i = 0; i < 4; i++) {
      await talk();
      order.push({ song: p.save.flags['song:wind'] ?? 0, response: p.save.flags.asht_brother_answered ?? 0 });
    }
    return { invite, order };
  });
  expect(result).toEqual({ invite: 1, order: [{ song: 0, response: 0 }, { song: 0, response: 0 }, { song: 1, response: 0 }, { song: 1, response: 1 }] });
});

test('Тач: на настиле можно открыть кран найденной чекой', async ({ browser }, info) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const url = new URL('/?world=archive169&room=a_salt&tx=46&ty=12&ab=swim&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`);
    await page.goto(url.href);
    await page.waitForFunction(() => (window as unknown as W).__dev?.play()?.player.onGround);
    await page.evaluate((A) => {
      const d = (window as unknown as W).__dev;
      d.flag(A.quest, 1);
      d.flag(A.pin, 1);
    }, ASHT_WATER);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 315, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: 272, id: 1 }] });
    await expect.poll(() => page.evaluate(
      (key) => (window as unknown as W).__dev.play()!.save.flags[key] ?? 0, ASHT_WATER.flowing,
    )).toBe(1);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    if (process.env.ASHT_SHOTS) await page.locator('canvas').first().screenshot({ path: info.outputPath('asht-valve.png') });
  } finally {
    await context.close();
  }
});

test('Тач: Умед у поилки подсказывает, где продолжить историю', async ({ browser }, info) => {
  const context = await browser.newContext({ viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
        version: 3, room: 'a_camp', coins: 72, maxHp: 10, hp: 10,
        abilities: ['dash', 'pogo', 'wall', 'swim'], visited: ['a_camp', 'a_salt'],
        flags: { 'talk:u1': 1, 'talk:u2': 1, 'q:asht_water': 1, a_water_pin: 1, a_water_flowing: 1 },
      }));
      localStorage.setItem('archive169:pamir_shadow_last', '0');
    });
    await page.goto(new URL('/?world=archive169&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`).href);
    await page.waitForFunction(() => (window as unknown as Partial<W>).__dev);
    await page.evaluate(() => {
      const { __dev: d, __loop: loop } = window as unknown as W;
      loop.stop();
      d.drive([['', 70], ['confirm', 1], ['', 28], ['confirm', 1], ['', 55]]);
      const p = d.play()!;
      for (let i = 0; i < 90 && p.player.cx < 213; i++) d.drive([['right', 1]]);
      d.drive([['', 8]]);
      loop.start();
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 300, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: 257, id: 1 }] });
    await page.waitForFunction(() => (window as unknown as W).__dev.play()?.modal);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const readLine = () => page.evaluate(() => {
      const m = (window as unknown as W).__dev.play()?.modal as import('../src/ui/dialog').DialogModal | null;
      return m?.script[m.i] ? { text: m.script[m.i]!.text, full: m.shown >= m.lines[m.i]!.join(' ').length } : null;
    });
    const seen = new Set<string>();
    let captured = false;
    for (let i = 0; i < 24; i++) {
      const line = await readLine();
      if (!line) break;
      seen.add(line.text);
      if (process.env.ASHT_SHOTS && !captured && line.full && line.text.includes('урюковым садом')) {
        await page.evaluate(() => {
          const w = window as unknown as W & { __game: { render(alpha: number): void } };
          w.__loop.stop();
          w.__game.render(1);
        });
        await page.locator('canvas').first().screenshot({ path: info.outputPath('asht-handoff.png') });
        await page.evaluate(() => (window as unknown as W).__loop.start());
        captured = true;
      }
      await page.waitForTimeout(170);
      await page.touchscreen.tap(330, 170);
    }
    expect([...seen]).toEqual(expect.arrayContaining([expect.stringMatching(/Хуршед.*в кошаре за урюковым садом/)]));
    await expect.poll(() => page.evaluate((key) => (window as unknown as W).__dev.play()!.save.flags[key], ASHT_WATER.quest)).toBe(2);
    expect(await page.evaluate(() => (window as unknown as W).__dev.play()!.save.flags.asht_brother_invited)).toBeUndefined();
  } finally {
    await context.close();
  }
});
