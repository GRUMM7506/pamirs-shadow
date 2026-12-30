import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

interface GameWindow { __dev: DevApi; __loop: Loop }
const before = ['serpent', 'dev', 'nahang', 'bronze', 'dark'];
const peak = '/?world=archive169&room=p_peak&tx=10&ty=14&ab=dash,pogo,wall,swim,light,double,hook&hd=1';

async function continueSlot(page: Page, room: string, bar: boolean, version = 2): Promise<void> {
  await page.addInitScript(({ room, bar, before, version }) => {
    const save = {
      version, room, saveId: room, coins: 47,
      abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
      visited: ['c_roof', 'p_camp', 'p_peak', room],
      flags: Object.fromEntries(before.map((b) => ['boss:' + b, 1])),
      bosses: bar ? ['leopard'] : [],
    };
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify(save));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  }, { room, bar, before, version });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => {
    const w = window as unknown as { __game?: { scene?: { page: string; t: number } } };
    return w.__game?.scene?.page === 'press' && w.__game.scene.t > 22;
  });
  await page.keyboard.press('Enter', { delay: 75 });
  await page.waitForFunction(() => (window as unknown as { __game: { scene: { page: string } } }).__game.scene.page === 'main');
  await liveFrames(page, 5);
  await page.keyboard.press('Enter', { delay: 75 });
  await page.waitForFunction((room) => {
    const d = (window as unknown as GameWindow).__dev;
    const s = d?.state();
    return s?.room === room && s.scene === 'Play' && !s.fading;
  }, room);
}

for (const hasSix of [true, false]) {
  test(`Из старого слота: Переулок ${hasSix ? 'открыт после шести побед' : 'закрыт после пяти побед'}`, async ({ page }) => {
    await continueSlot(page, 'c_alley', hasSix, 3);
    const result = await page.evaluate(() => {
      const { __dev: d, __loop: loop } = window as unknown as GameWindow;
      loop.stop();
      const p = d.play()!;
      d.drive([['left', 110], ['', 24]]);
      return { room: p.def.id, coins: p.save.coins, people: p.ents.map((e) => 'id' in e ? e.id : null) };
    });
    expect(result.coins).toBe(47);
    expect(result.room).toBe(hasSix ? 'h_gate' : 'c_alley');
    if (hasSix) expect(result.people).toEqual(expect.arrayContaining(['bobo', 'rafik']));
  });
}

test('До победы решётка Пика не пускает в короткий спуск', async ({ page }) => {
  await page.goto(peak);
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('p_peak', 10, 14);
    d.drive([['', 20], ['down', 55]]);
    const guide = () => p.ents.some((e) => 'text' in e && String(e.text).includes('Под решёткой')
      && 'isVisible' in e && typeof e.isVisible === 'function' && e.isVisible(p));
    const before = { room: p.def.id, feet: p.player.bottom, guide: guide() };
    p.save.flags['boss:leopard'] = 1;
    d.drive([['', 36]]);
    return { before, activeInSameVisit: guide(), grateOpened: !p.map.solidRect(166, 240, 4, 4) };
  });
  expect(state).toEqual({ before: { room: 'p_peak', feet: 240, guide: false }, activeInSameVisit: true, grateOpened: true });
});

test('После Барса: спуск, «В путь», Крыши, Переулок и встреча у Ворот', async ({ page }, info) => {
  await continueSlot(page, 'p_peak', true);
  await page.evaluate(() => (window as unknown as GameWindow).__loop.stop());
  const state = await page.evaluate(async () => {
    const { __dev: d } = window as unknown as GameWindow;
    const p = d.play()!;
    const step = (key: string, n = 1) => d.drive([[key, n]]);
    const until = (key: string, ok: () => boolean, max = 200) => {
      for (let i = 0; i < max && !ok(); i++) step(key);
      if (!ok()) throw new Error('Маршрут: ' + JSON.stringify(d.state()));
    };
    const hp = p.hp;
    const hasSign = (text: string) => p.ents.some((e) => 'text' in e && String(e.text).includes(text) && 'isVisible' in e && typeof e.isVisible === 'function' && e.isVisible(p));
    until(p.player.cx > 168 ? 'left' : 'right', () => Math.abs(p.player.cx - 168) < 6);
    step('', 9);
    const peakSign = hasSign('Под решёткой');
    step('down+jump');
    until('', () => String(p.def.id) === 'p_camp' && p.player.onGround);
    const camp = { hp: p.hp, hint: hasSign('«В путь»') };
    until('left', () => p.player.cx < 116);
    step('', 6);
    step('up', 2);
    for (let i = 0; i < 40 && !p.modal; i++) await new Promise((resolve) => setTimeout(resolve, 15));
    if (!p.modal) throw new Error('Не открылось меню чайханы');
    step('', 12);
    // «Отдохнуть ещё» -> «В путь». Первые Крыши слева от Лагеря.
    step('down');
    step('', 2);
    step('confirm');
    step('', 16);
    step('up');
    step('', 2);
    step('confirm');
    step('', 32);
    if (String(p.def.id) !== 'c_roof') throw new Error('Не приехали на Крыши: ' + JSON.stringify(d.state()));
    const roofSign = hasSign('Вниз в Переулок');
    until('right', () => p.player.cx > 232);
    step('', 9);
    step('down+jump');
    until('', () => String(p.def.id) === 'c_alley' && p.player.onGround);
    until('left', () => String(p.def.id) === 'h_gate');
    step('', 44);
    (window as unknown as FannWindow).__game.render(1);
    return { hp, peakSign, camp, roofSign, room: p.def.id, visited: p.save.visited, rafik: p.ents.some((e) => 'id' in e && e.id === 'rafik') };
  });
  expect(state).toMatchObject({ peakSign: true, camp: { hp: state.hp, hint: true }, roofSign: true, room: 'h_gate' });
  expect(state.visited).toEqual(expect.arrayContaining(['c_alley', 'h_gate']));
  expect(state.visited).not.toContain('p_star');
  expect(state.rafik).toBe(true);
  await page.screenshot({ path: info.outputPath('hisor-gate-from-city.png') });
});

test('Памир: спуск с Пика работает одним пальцем', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL(peak, baseURL).href);
    await page.waitForFunction(() => !!(window as unknown as FannWindow).__dev?.play());
    await page.evaluate((bosses) => {
      const { __dev: d } = window as unknown as FannWindow;
      const p = d.play()!;
      for (const b of bosses) p.save.flags['boss:' + b] = 1;
      d.tp('p_peak', 10, 14);
    }, [...before, 'leopard']);
    await liveFrames(page, 165);
    const touch = new FannTouch(page, await context.newCDPSession(page));
    await touch.stick(24, 0);
    await touch.mask(BIT.right);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev.play()!.player.cx >= 171);
    await touch.release();
    await page.screenshot({ path: info.outputPath('peak-shortcut-touch.png') });
    await touch.stick(0, 24);
    await touch.mask(BIT.down);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev.play()?.def.id === 'p_camp');
    await touch.release();
    const events = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(events).toMatchObject({ keyboard: 0, synthetic: 0 });
    expect(events.maxActive).toBe(1);
  } finally {
    await context.close();
  }
});
