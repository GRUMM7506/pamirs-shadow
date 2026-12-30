import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { SURVEY as SURVEY_FLAGS } from '../src/world/tugai-survey';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Белое пятно: два створа, ошибочные метки, безопасный путь и повторная загрузка', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 't_camp', coins: 72, abilities: ['dash', 'pogo', 'wall', 'swim'],
      visited: ['t_camp', 't_swamp'], flags: { 'boss:boar': 1 },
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
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const go = (keys: string, done: () => boolean, label: string, n = 260) => {
      for (let i = 0; i < n && !done(); i++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const at = (x: number, extra = '') => {
      const left = p.player.cx > x;
      go((left ? 'left' : 'right') + extra, () => left ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
      step('', 7);
    };
    const talk = () => {
      step('up');
      for (let i = 0; i < 40 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
      step('', 8);
      if (p.modal) throw new Error('Разговор не завершился');
    };
    const flag = (key: string) => p.save.flags[key] ?? 0;
    const campStart = p.def.id;
    const campBlocked = p.map.solidRect(29 * 16 + 4, 14 * 16, 8, 8);
    d.tp('t_camp', 26, 14);
    step('', 6);
    talk();
    step('', 34);
    go('right', () => p.def.id === 't_survey_lookout', 'выйти на вышку');
    at(136);
    step('up');
    const bridgeText = p.toast?.text;
    const oneView = p.map.solidRect(14 * 16, 15 * 16, 8, 8);
    at(295);
    go('right+jump', () => p.player.cx > 376, 'подняться на верхнюю полку');
    go('', () => p.player.onGround && p.player.y < 188, 'встать у верхнего створа');
    step('up');
    const reedsText = p.toast?.text;
    step('', 43);
    at(241);
    go('', () => p.def.id === 't_survey_fork', 'спуститься в развилку');
    step('', 24);
    for (let i = 0; i < 8 && p.player.y < 219; i++) {
      step('down+jump');
      step('', 18);
    }
    at(232);
    step('up');
    const brushText = p.toast?.text;
    at(166);
    at(92, '+jump');
    go('', () => p.player.onGround, 'встать у переправы');
    step('up');
    const fordText = p.toast?.text;
    const wrongRoute = flag('t_survey_route');
    const closed = p.map.solidRect(4, 13 * 16, 8, 8);
    at(376);
    step('up');
    const rightText = p.toast?.text;
    step('', 44);
    go('left', () => p.player.cx <= 157, 'подойти к сухой полке');
    go('left+jump', () => p.def.id === 't_swamp', 'открытая калитка на Трясину');
    // Существующий подъём к кордону теперь достижим с сухой кромки по уступам.
    step('', 32);
    at(406);
    for (const bottom of [192, 144, 96, 48, 16]) {
      step('jump', 25);
      step('', 14);
      if (p.def.id === 't_camp') break;
      if (!p.player.onGround || p.player.bottom > bottom) throw new Error('Уступ ' + bottom + ': ' + JSON.stringify(d.state()));
    }
    if (p.def.id !== 't_camp') {
      go('jump', () => p.def.id === 't_camp', 'подняться к Арзу через Трясину');
    }
    at(424);
    const coins = p.save.coins;
    talk();
    talk();
    return { campStart, campBlocked, oneView, bridgeText, reedsText, brushText, fordText, wrongRoute, closed, rightText, coins: p.save.coins - coins, route: flag('t_survey_route'), done: flag('q:tugai_survey'), boar: flag('boss:boar') };
  });
  expect(state).toMatchObject({ campStart: 't_camp', campBlocked: true, oneView: true, wrongRoute: 0, closed: true, coins: 55, route: 1, done: 2, boar: 1 });
  expect(state.bridgeText).toContain('опору смыло');
  expect(state.reedsText).toContain('гнёзда');
  expect(state.brushText).toContain('в лазу гнёзда');
  expect(state.fordText).toContain('мост обрывается');
  expect(state.rightText).toContain('Сухой вал отмечен');

  await page.reload();
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  expect(await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('t_camp', 26, 14);
    d.drive([['', 8], ['up', 1]]);
    return {
      quest: p.save.flags['q:tugai_survey'],
      route: p.save.flags.t_survey_route,
      answer: (p.modal as { script?: { text: string }[] } | null)?.script?.[0]?.text,
    };
  })).toMatchObject({ quest: 2, route: 1, answer: expect.stringContaining('Две семьи уже прошли') });
});

test('Новый обход не запирает прежний спуск с кордона и не пропускает в развилку с обратной стороны', async ({ page }) => {
  await page.goto('/?world=archive169&room=t_camp&ab=dash,pogo,wall,swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const beforeQuest = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('t_camp', 23, 14);
    d.drive([['', 9], ['down+jump', 1], ['', 43]]);
    const oldDown = p.def.id;
    d.tp('t_swamp', 27, 14);
    d.drive([['right+jump', 44], ['right', 63]]);
    const fromSwamp = p.def.id;
    const gate = p.map.solidRect(29 * 16 + 4, 13 * 16, 8, 8);
    return { oldDown, fromSwamp, gate, quest: p.save.flags['q:tugai_survey'] ?? 0 };
  });
  expect(beforeQuest).toEqual({ oldDown: 't_swamp', fromSwamp: 't_swamp', gate: true, quest: 0 });
});

test('Тач: ошибочный лаз не закрывает попытку, вал открывает выход', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/?world=archive169&room=t_survey_fork&tx=14&ty=14&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`).href);
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev?.play()?.player.onGround);
    await page.evaluate((keys) => {
      const p = (window as unknown as GameWindow).__dev.play()!;
      for (const key of keys) p.save.flags[key] = 1;
    }, [SURVEY_FLAGS.quest, SURVEY_FLAGS.bridge, SURVEY_FLAGS.reeds]);
    const read = () => page.evaluate((route) => {
      const p = (window as unknown as GameWindow).__dev.play()!;
      return { x: p.player.cx, hint: p.toast?.text, marked: !!p.save.flags[route], locked: p.map.solidRect(4, 13 * 16, 8, 8) };
    }, SURVEY_FLAGS.route);
    const cdp = await context.newCDPSession(page);
    const base = { x: 132, y: 288, id: 1 };
    const act = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: typeof base[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const up = async () => {
      await act('touchStart', [base]);
      await act('touchMove', [{ ...base, y: 229 }]);
    };
    await up();
    await expect.poll(async () => (await read()).hint).toContain('в лазу гнёзда');
    expect(await read()).toMatchObject({ marked: false, locked: true });
    await act('touchEnd', []);
    await act('touchStart', [base]);
    await act('touchMove', [{ ...base, x: 190 }]);
    await expect.poll(async () => (await read()).x, { intervals: [15, 20, 20] }).toBeGreaterThan(361);
    await act('touchEnd', []);
    await up();
    await expect.poll(async () => (await read()).marked).toBe(true);
    await act('touchEnd', []);
    await expect.poll(async () => (await read()).locked).toBe(false);
  } finally {
    await context.close();
  }
});
