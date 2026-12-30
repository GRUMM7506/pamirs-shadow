import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Title } from '../src/ui/title';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop; __game: Game }

// A direct room query is a disposable preview and intentionally cannot persist.
// Resume the legitimate Classic slot through the actual title and Continue.
async function continueClassic(page: Page) {
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__loop);
  const ready = await page.evaluate(() => {
    const { __dev: d, __loop: loop, __game: g } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30]]);
    if ((g.scene as Title).page === 'news') d.drive([['back', 1], ['', 10]]);
    const item = (g.scene as Title).mainItems()[0];
    d.drive([['confirm', 1], ['', 90]]);
    const p = d.play();
    return { item, slot: p?.slot, disposable: p?.disposablePreview };
  });
  expect(ready).toEqual({ item: 'Продолжить', slot: 0, disposable: false });
}

test('Проводник: верхняя ниша на пути к звонку, нижнее течение на обратном пути', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('archive169:pamir_shadow_slot_0')) {
      localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
        version: 3, room: 'l_cave', saveId: 'l_cave', abilities: ['dash', 'pogo', 'wall', 'swim'],
        visited: ['l_cave'], flags: {},
      }));
      localStorage.setItem('archive169:pamir_shadow_last', '0');
    }
  });
  await continueClassic(page);
  const route = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const h = p.player;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const until = (keys: string | (() => string), cond: () => boolean, label: string) => {
      for (let n = 0; n < 520 && !cond(); n++) step(typeof keys === 'string' ? keys : keys());
      if (!cond()) throw new Error(label + ': ' + JSON.stringify({ ...d.state(), air: h.air, cy: h.cy }));
    };
    const enter = (keys: string, room: string) => until(keys, () => p.def.id === room, room);
    const along = (dir: 'left' | 'right', x: number, depth: number) =>
      until(() => dir + (h.cy < depth - 2 ? '+down' : h.cy > depth + 2 ? '+up' : ''), () => dir === 'left' ? h.cx <= x : h.cx >= x, dir + x);
    const swimEnter = (dir: 'left' | 'right', room: string, depth: number) =>
      until(() => dir + (h.cy < depth - 2 ? '+down' : h.cy > depth + 2 ? '+up' : ''), () => p.def.id === room, room);
    const at = (x: number) => {
      const dir = h.cx < x ? 'right' : 'left';
      until(dir, () => dir === 'right' ? h.cx >= x : h.cx <= x, 'x=' + x);
      step('', 7);
    };
    const dive = (depth: number) => until('down', () => h.cy >= depth, 'нырнуть');
    const surface = (depth: number) => until('up', () => h.cy <= depth, 'всплыть');
    const talk = () => {
      step('up');
      const open = !!p.modal;
      for (let i = 0; i < 29 && p.modal; i++) d.drive([['', 14], ['confirm', 1], ['', 13]]);
      if (p.modal) throw new Error('Диалог не окончен');
      return open;
    };
    d.tp('l_cave', 6, 10);
    enter('left', 'l_guide_inlet');
    at(395);
    const spoke = talk();
    const line = !!p.save.flags.l_guide_line;
    const hp = p.hp;
    until('left', () => h.inWater, 'вода в Бухте');
    dive(202);
    swimEnter('left', 'l_guide_current', 202);
    along('left', 411, 199);
    const forkCue = p.toast?.text;
    surface(151);
    along('left', 243, 151);
    const usedAir = h.air;
    until('up', () => h.air >= 590, 'вдох в верхней нише');
    const air = h.air;
    dive(152);
    along('left', 64, 151);
    swimEnter('left', 'l_guide_bell', 163);
    step('', 8);
    const bellCue = p.toast?.text;
    along('left', 340, 163);
    surface(114);
    at(324);
    step('jump+left', 37);
    at(271);
    step('up');
    const bell = !!p.save.flags.l_guide_bell;
    at(341);
    dive(212);
    swimEnter('right', 'l_guide_current', 212);
    along('right', 219, 213);
    const returning = p.current(h.cx, h.cy);
    along('right', 450, 213);
    swimEnter('right', 'l_guide_inlet', 212);
    until('up', () => h.air >= 590, 'снова вдохнуть в Бухте');
    along('right', 331, 176);
    surface(176);
    step('jump+right', 43);
    at(396);
    const reply = talk();
    const done = !!p.save.flags.l_guide_done;
    const sitoraUntouched = !p.save.flags.lake_names_restored;
    const safe = p.hp === hp;
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    return { spoke, line, forkCue, usedAir, air, bellCue, bell, returning, reply, done, sitoraUntouched, safe };
  });
  expect(route).toMatchObject({ spoke: true, line: true, bell: true, reply: true, done: true, sitoraUntouched: true, safe: true });
  expect(route.forkCue).toContain('Верхом есть воздух');
  expect(route.bellCue).toContain('Всплыви справа');
  expect(route.usedAir).toBeLessThan(route.air);
  expect(route.returning).toBeGreaterThan(0);

  // The game must have written the actual flags before the real reload.
  const raw = await page.evaluate(() => JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!));
  expect(raw.flags).toMatchObject({ l_guide_bell: 1, l_guide_done: 1 });
  await continueClassic(page);
  const saved = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('l_wreck', 25, 12);
    const westOpen = !p.map.solidRect(28 * 16, 12 * 16, 8, 8);
    d.tp('l_shallows', 14, 13);
    const topOpen = !p.map.solidRect(14 * 16, 15 * 16, 8, 8);
    const clearCue = () => { p.toast = null; };
    clearCue();
    d.drive([['', 1]]);
    const shallowsCue = p.toast?.text;
    for (let i = 0; i < 100 && p.def.id === 'l_shallows'; i++) d.drive([['down', 1]]);
    return { bell: p.save.flags.l_guide_bell, done: p.save.flags.l_guide_done, westOpen, topOpen, shallowsCue, room: p.def.id };
  });
  expect(saved).toEqual({ bell: 1, done: 1, westOpen: true, topOpen: true, shallowsCue: expect.stringContaining('Если решётка закрыта'), room: 'l_deep' });
});

test('Старый слот после Наҳанга сохраняет оба спуска в Глубину', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'l_shore', abilities: ['dash', 'pogo', 'wall', 'swim'], coins: 81,
      bosses: ['nahang'], flags: { 'boss:nahang': 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await continueClassic(page);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('l_wreck', 25, 12);
    const west = !p.map.solidRect(28 * 16, 12 * 16, 8, 8);
    d.tp('l_shallows', 14, 13);
    const top = !p.map.solidRect(14 * 16, 15 * 16, 8, 8);
    return { west, top, done: !!p.save.flags.l_guide_done, coins: p.save.coins };
  });
  expect(state).toEqual({ west: true, top: true, done: false, coins: 81 });
});

test('Оба пути к Наҳангу закрыты до ответного сигнала, без проводника звонок не срабатывает', async ({ page }) => {
  await page.goto('/?world=archive169&room=l_guide_bell&ab=swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('l_guide_bell', 16, 6);
    d.drive([['up', 1], ['', 25]]);
    const refused = p.toast?.text;
    const bell = !!p.save.flags.l_guide_bell;
    d.tp('l_wreck', 25, 12);
    const west = p.map.solidRect(28 * 16, 12 * 16, 8, 8);
    d.tp('l_shallows', 14, 13);
    const top = p.map.solidRect(14 * 16, 15 * 16, 8, 8);
    return { refused, bell, west, top };
  });
  expect(state).toEqual({ refused: expect.stringContaining('Возьми проводник'), bell: false, west: true, top: true });
});

test('Тач: у сушилки на берегу можно поговорить с Зебо через стик', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const url = new URL('/?world=archive169&room=l_guide_inlet&tx=25&ty=10&ab=swim&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`);
    await page.goto(url.href);
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 315, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90, y: 272, id: 1 }] });
    await expect.poll(() => page.evaluate(() => {
      const p = (window as unknown as GameWindow).__dev.play()!;
      return (p.modal as { script?: { who: string }[] } | null)?.script?.[0]?.who;
    })).toBe('zebo');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(190);
      await page.touchscreen.tap(425, 185);
    }
    await expect.poll(() => page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.save.flags.l_guide_line)).toBe(1);
  } finally {
    await context.close();
  }
});
