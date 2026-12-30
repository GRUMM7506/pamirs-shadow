import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

type Probe = Window & { __game: Game; __loop: Loop; __introFullscreenChanges: number; __view(): { w: number; h: number; ox: number; oy: number; rot: boolean } };
type Locale = 'ru' | 'tg' | 'en';
const old = 'expedition4:pamir_shadow_slot_0', trail = 'expedition4:pamir_shadow_trail_0';

async function tap(page: Page, x: number, y: number) {
  const pt = await page.evaluate(({ x, y }) => {
    const w = window as unknown as Probe;
    w.__game.render(1); w.__game.render(1);
    const v = w.__view(), r = document.querySelector('#game')!.getBoundingClientRect();
    const u = (x + v.ox) / v.w, k = (y + v.oy) / v.h;
    return v.rot ? [r.right - r.width * k, r.top + r.height * u] : [r.left + r.width * u, r.top + r.height * k];
  }, { x, y });
  await page.touchscreen.tap(pt[0]!, pt[1]!);
}

async function menu(page: Page, item: string, lang: Locale, fullscreen = false) {
  await page.addInitScript(({ lang, old, trail, fullscreen }) => {
    const w = window as unknown as Probe;
    w.__introFullscreenChanges = 0;
    document.addEventListener('fullscreenchange', () => w.__introFullscreenChanges++);
    if (localStorage.getItem(old)) return;
    localStorage.setItem(old, JSON.stringify({ version: 3, room: 'c_roof', saveId: 'c_roof', coins: 47, visited: ['c_roof'], flags: {} }));
    localStorage.setItem(trail, 'previous expedition');
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    localStorage.setItem('expedition4:pamir_shadow_settings', JSON.stringify({
      lang, keysAsked: true, music: 0, sfx: 0, shake: false, vibrate: false, fullscreen,
    }));
  }, { lang, old, trail, fullscreen });
  await page.goto('/?world=expedition&hd=1');
  await page.waitForFunction(() => {
    const g = (window as unknown as Probe).__game;
    return g?.scene?.id === 'Title' && (g.scene as Title).t > 30;
  });
  const before = await page.evaluate(() => ((window as unknown as Probe).__game.scene as Title).mainItems());
  await tap(page, 240, 187);
  const screen = () => page.evaluate(() => ((window as unknown as Probe).__game.scene as Title).page);
  await expect.poll(screen).toBe('main');
  // The replay contract has no fullscreen dependency. The independent smoke elects
  // fullscreen and waits for the real event: entering it hides the Install row.
  if (fullscreen) await page.waitForFunction(() =>
    (window as unknown as Probe).__introFullscreenChanges > 0 && document.fullscreenElement !== null);
  await expect.poll(() => page.evaluate(async () => {
    const signature = () => {
      const w = window as unknown as Probe, g = w.__game, title = g.scene as Title;
      if (title.id !== 'Title' || title.page !== 'main' || g.fading || g.input.queue.length) return '';
      const r = document.querySelector('#game')!.getBoundingClientRect();
      return JSON.stringify([title.mainItems(), title.sel, w.__view(), r.x, r.y, r.width, r.height,
        document.fullscreenElement !== null, matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches]);
    };
    const a = signature();
    if (!a) return false;
    for (let i = 0; i < 2; i++) await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    return signature() === a;
  })).toBe(true);
  // Render the current tap map and resolve its CSS coordinate in one browser turn,
  // not across separate awaits while the install row or viewport might change.
  const hit = await page.evaluate(item => {
    const w = window as unknown as Probe, g = w.__game, title = g.scene as Title;
    g.render(1); g.render(1);
    const items = title.mainItems(), index = items.indexOf(item);
    if (index < 0) throw Error('Missing visible title item: ' + item);
    const { x, y } = title.mainPoint(index), v = w.__view(), r = document.querySelector('#game')!.getBoundingClientRect();
    const u = (x + v.ox) / v.w, k = (y + v.oy) / v.h;
    const xy = v.rot ? [r.right - r.width * k, r.top + r.height * u] : [r.left + r.width * u, r.top + r.height * k];
    return { items, xy, fullscreen: document.fullscreenElement !== null, changes: w.__introFullscreenChanges,
      standaloneMedia: matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
        (navigator as unknown as {standalone?:boolean}).standalone===true };
  }, item);
  await page.touchscreen.tap(hit.xy[0]!, hit.xy[1]!);
  return { before, ...hit };
}

async function readFrame(page: Page, t: number) {
  return page.evaluate(t => {
    const w = window as unknown as Probe, g = w.__game;
    w.__loop.stop();
    const s = g.scene as unknown as { id: string; tick: number };
    if (s.id !== 'Prologue') throw Error('not running the film');
    while (s.tick < t) g.update();
    g.render(1); g.render(1);
    const canvas = document.querySelector<HTMLCanvasElement>('#game')!, c = canvas.getContext('2d')!;
    const px = c.getImageData(0, Math.floor(canvas.height * .57), canvas.width, Math.floor(canvas.height * .32)).data;
    let badgePixels = 0;
    for (let i = 0; i < px.length; i += 4)
      if (Math.abs(px[i]! - 0x45) < 2 && Math.abs(px[i + 1]! - 0x20) < 2 && Math.abs(px[i + 2]! - 0x38) < 2) badgePixels++;
    return { badgePixels, lang: g.settings.lang, frame: s.tick, rot: w.__view().rot };
  }, t);
}

for (const lang of ['ru', 'tg', 'en'] as const) {
  test.describe('Line 04 film, real touch · ' + lang, () => {
    test.use({ viewport: lang === 'tg' ? { width: 390, height: 844 } : { width: 844, height: 390 },
      isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
    test('Replay → anonymous caller → skip: no write to the existing slot', async ({ page }, info) => {
      await menu(page, 'Вступление', lang);
      await page.waitForFunction(() => (window as unknown as Probe).__game?.scene?.id === 'Prologue');
      const readSave = () => page.evaluate(([old, trail]) => [localStorage.getItem(old!), localStorage.getItem(trail!)], [old, trail]);
      const before = await readSave();
      const hero = await readFrame(page, 2130);
      const caller = await readFrame(page, 2250);
      expect(caller).toMatchObject({ frame: 2250, lang, rot: lang === 'tg' });
      expect(caller.badgePixels).toBeGreaterThan(hero.badgePixels + 50);
      await page.screenshot({ path: info.outputPath('phone-' + lang + '-caller.png') });
      const answer = await readFrame(page, 2370);
      expect(caller.badgePixels).toBeGreaterThan(answer.badgePixels + 50);
      await tap(page, 421, 248);
      const returned = await page.evaluate(() => {
        const g = (window as unknown as Probe).__game;
        for (let i = 0; i < 120 && (g.scene?.id !== 'Title' || g.fading); i++) g.update();
        return g.scene?.id;
      });
      expect(returned).toBe('Title');
      expect(await readSave()).toEqual(before);
      expect(JSON.parse(before[0]!).coins).toBe(47);
      expect(before[1]).toBe('previous expedition');
    });
  });
}

test.describe('Line 04 · a fresh normal Expedition slot', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  test('actual title → new game → full film → move on the roof', async ({ page }) => {
    await menu(page, 'Играть', 'ru');
    const screen = () => page.evaluate(() => ((window as unknown as Probe).__game.scene as Title).page);
    await expect.poll(screen).toBe('slots');
    await tap(page, 240, 116);
    await expect.poll(screen).toBe('slot');
    await tap(page, 240, 105);
    await expect.poll(screen).toBe('diff');
    await tap(page, 230, 98);
    await page.waitForFunction(() => (window as unknown as Probe).__game?.scene?.id === 'Prologue');
    await readFrame(page, 2589);
    const spawn = await page.evaluate(() => {
      const g = (window as unknown as Probe).__game;
      g.update();
      const p = g.scene as Play;
      return { id: p.id, room: p.def.id, slot: p.slot, x: p.player.cx, skills: p.save.abilities };
    });
    expect(spawn).toEqual({ id: 'Play', room: 'c_roof', slot: 1, x: 568, skills: [] });
    await page.keyboard.down('ArrowRight');
    const moved = await page.evaluate(() => {
      const g = (window as unknown as Probe).__game;
      for (let i = 0; i < 45; i++) g.update();
      return (g.scene as Play).player.cx;
    });
    await page.keyboard.up('ArrowRight');
    expect(moved).toBeGreaterThan(spawn.x + 5);
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!).coins, old)).toBe(47);
  });
});

test.describe('Line 04 · actual mobile fullscreen reflow', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  test('fullscreen changes the live menu, then a fresh touch enters the selected replay', async ({ page }, info) => {
    const layout = await menu(page, 'Вступление', 'ru', true);
    await info.attach('real-fullscreen-menu-layout', {body:JSON.stringify(layout),contentType:'application/json'});
    expect(layout.fullscreen).toBe(true);
    expect(layout.changes).toBeGreaterThan(0);
    expect(layout.before).toContain('Установить игру');
    // DOM fullscreen and the standard display-mode media query are distinct browser
    // signals. The real game hides Install on the latter (including installed PWA).
    // Keep the strict before/after list contract for the actual settled render.
    expect(layout.items).toEqual(layout.standaloneMedia ? layout.before.filter(item => item !== 'Установить игру') : layout.before);
    expect(layout.items.includes('Установить игру')).toBe(!layout.standaloneMedia);
    await page.waitForFunction(() => (window as unknown as Probe).__game?.scene?.id === 'Prologue');
    const frame = await readFrame(page, 2130);
    expect(frame).toMatchObject({ frame: 2130, lang: 'ru' });
    await tap(page, 421, 248);
    const returned = await page.evaluate(() => {
      const g = (window as unknown as Probe).__game;
      for (let i=0; i<120 && (g.scene?.id !== 'Title' || g.fading); i++) g.update();
      return g.scene?.id;
    });
    expect(returned).toBe('Title');
    expect(await page.evaluate(([old, trail]) => [JSON.parse(localStorage.getItem(old!)!).coins, localStorage.getItem(trail!)], [old, trail])).toEqual([47, 'previous expedition']);
  });
});
