import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { PauseMenu } from '../src/ui/pause';

type Runtime = {
  __game: Game;
  __dev: DevApi;
  __loop: Loop;
  __view(): { w: number; h: number; ox: number; oy: number; rot: boolean };
  __qualityPad: boolean[];
};
test.use({ serviceWorkers: 'block' });

async function state(page: Page) {
  return page.evaluate(() => {
    const w = window as unknown as Runtime;
    const panel = (w.__dev.play()!.modal as PauseMenu).settings!;
    const { quality, customGraphics, crt, showFps, shake, flashes, music } = w.__game.settings;
    return { page: panel.page, sel: panel.sel, scroll: panel.scroll, rows: panel.rows().map((r) => r.label), quality, customGraphics: { ...customGraphics }, crt, showFps, shake, flashes, music, stats: w.__dev.renderStats() };
  });
}

async function key(page: Page, code: string): Promise<void> {
  const before = await page.evaluate(() => (window as unknown as Runtime).__game.input.frame);
  await page.keyboard.press(code);
  await page.waitForFunction((frame) => {
    const input = (window as unknown as Runtime).__game.input;
    return input.frame >= frame + 2 && input.cur === 0 && input.queue.length === 0;
  }, before);
}

async function focus(page: Page, label: string): Promise<void> {
  await page.evaluate((label) => {
    const panel = ((window as unknown as Runtime).__dev.play()!.modal as PauseMenu).settings!;
    const index = panel.rows().findIndex((r) => r.label === label);
    if (index < 0) throw new Error('Нет настройки: ' + label);
    panel.sel = index;
  }, label);
}

async function choose(page: Page, label: string): Promise<void> {
  await focus(page, label);
  await key(page, 'Enter');
}

async function openSettings(page: Page, initial: Record<string, unknown> = {}): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript((settings) => {
    if (!localStorage.getItem('pamir_shadow_settings')) localStorage.setItem('pamir_shadow_settings', JSON.stringify(settings));
  }, { quality: 3, fullscreen: false, ...initial });
  await page.goto('/?room=c_roof&water=canvas');
  await page.waitForFunction(() => !!(window as unknown as Partial<Runtime>).__loop);
  await page.evaluate(() => (window as unknown as Runtime).__dev.open('pause'));
  await page.waitForFunction(() => !!(window as unknown as Runtime).__dev.play()?.modal);
  await page.evaluate(() => {
    const w = window as unknown as Runtime;
    const pause = w.__dev.play()!.modal as PauseMenu;
    pause.sel = pause.items().indexOf('Настройки');
  });
  await key(page, 'Enter');
  await expect.poll(() => state(page).then((s) => s.page)).toBe('main');
  return errors;
}

/** Настоящее касание опорного кадра, включая поворот игры в портретном окне. */
async function tapUi(page: Page, x: number, y: number): Promise<void> {
  const { view, frame } = await page.evaluate(() => {
    const w = window as unknown as Runtime;
    return { view: w.__view(), frame: w.__game.input.frame };
  });
  const vp = page.viewportSize()!;
  const scale = Math.min((view.rot ? vp.height : vp.width) / 480, (view.rot ? vp.width : vp.height) / 270);
  const dx = (x + view.ox - view.w / 2) * scale;
  const dy = (y + view.oy - view.h / 2) * scale;
  await page.touchscreen.tap(vp.width / 2 + (view.rot ? -dy : dx), vp.height / 2 + (view.rot ? dx : dy));
  await page.waitForFunction((frame) => {
    const input = (window as unknown as Runtime).__game.input;
    return input.frame >= frame + 2 && input.cur === 0 && input.queue.length === 0;
  }, frame);
}

async function tapRow(page: Page, label: string, position: 'label' | 'left' | 'right' = 'label'): Promise<void> {
  const s = await state(page);
  const index = s.rows.indexOf(label);
  expect(index).toBeGreaterThanOrEqual(0);
  if (s.page === 'main') {
    // Main settings use the visible two-column phone layout. Do not select the
    // row programmatically: the actual touch must open Graphics in both orientations.
    const box = await page.evaluate(i =>
      ((window as unknown as Runtime).__dev.play()!.modal as PauseMenu).settings!.optionBox(i), index);
    expect(box.w).toBeGreaterThan(0);
    expect(box.h).toBeGreaterThan(0);
    await tapUi(page, box.x + 18, box.y + box.h / 2);
    return;
  }
  // Graphics and its category pages intentionally retain their eight-row list.
  const x = position === 'left' ? 365 : position === 'right' ? 425 : 110;
  await tapUi(page, x, 35 + (index - s.scroll) * 20);
}

test('клавиатура: отдельный эффект включает custom, пресеты помнят его после перезагрузки', async ({ page }) => {
  const errors = await openSettings(page, { customGraphics: { resolution: 2, fog: 0, parallax: false } });
  await choose(page, 'Графика');
  await choose(page, 'Мир и вода');
  await focus(page, 'Туман у земли');
  await key(page, 'ArrowLeft');
  const edited = await state(page);
  expect(edited.quality).toBe(5);
  expect(edited.customGraphics).toMatchObject({ resolution: 4, fog: 1, parallax: true });
  expect(edited.stats.graphics.effective.fog).toBe(1);
  await key(page, 'Escape');
  expect((await state(page)).page).toBe('graphics');
  await focus(page, 'Набор');
  await key(page, 'ArrowLeft');
  expect((await state(page)).quality).toBe(3);
  expect((await state(page)).customGraphics).toEqual(edited.customGraphics);
  await key(page, 'ArrowRight');
  expect((await state(page)).quality).toBe(5);
  expect((await state(page)).customGraphics).toEqual(edited.customGraphics);
  await page.reload();
  await page.waitForFunction(() => !!(window as unknown as Partial<Runtime>).__loop);
  const reloaded = await page.evaluate(() => {
    const w = window as unknown as Runtime;
    return { settings: w.__game.settings, stats: w.__dev.renderStats(), stored: JSON.parse(localStorage.getItem('pamir_shadow_settings')!) };
  });
  expect(reloaded.settings.quality).toBe(5);
  expect(reloaded.settings.customGraphics).toEqual(edited.customGraphics);
  expect(reloaded.stats.graphics.effective.fog).toBe(1);
  expect(reloaded.stored.customGraphics).toEqual(edited.customGraphics);
  expect(errors).toEqual([]);
});

test('сброс своего набора и возврат к входу имеют разные, явные области действия', async ({ page }) => {
  const errors = await openSettings(page, { quality: 5, customGraphics: { resolution: 2, fog: 0, glow: 0 }, music: 0.3, crt: false });
  await choose(page, 'Графика');
  const original = await state(page);
  await choose(page, 'Изображение');
  await focus(page, 'Чёткость');
  await key(page, 'ArrowRight');
  await choose(page, 'Старый экран');
  expect((await state(page)).crt).toBe(true);
  await key(page, 'Escape');
  await choose(page, 'Сбросить свой набор');
  const reset = await state(page);
  expect(reset.quality).toBe(5);
  expect(reset.customGraphics).toMatchObject({ resolution: 4, fog: 2, glow: 2 });
  expect(reset.crt).toBe(true);
  expect(reset.music).toBe(0.3);
  await choose(page, 'Вернуть как было');
  const restored = await state(page);
  expect(restored.customGraphics).toEqual(original.customGraphics);
  expect(restored.quality).toBe(original.quality);
  expect(restored.crt).toBe(false);
  expect(restored.music).toBe(0.3);
  expect(restored.stats.hd.cap).toBe(2);
  expect(errors).toEqual([]);
});

for (const [name, viewport] of [['landscape', { width: 900, height: 405 }], ['portrait', { width: 405, height: 900 }]] as const) {
  test(`телефон ${name}: категории, выбор эффекта и обе стрелки нажимаются пальцем`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const page = await context.newPage();
    const errors = await openSettings(page);
    await tapRow(page, 'Графика');
    expect((await state(page)).page).toBe('graphics');
    await tapRow(page, 'Мир и вода');
    expect((await state(page)).page).toBe('world');
    await tapRow(page, 'Погода', 'left'); // сначала выбрать пункт и прочитать пояснение
    const selected = await state(page);
    expect(selected.sel).toBe(selected.rows.indexOf('Погода'));
    expect(selected.quality).toBe(3);
    await tapRow(page, 'Погода', 'left');
    expect((await state(page)).customGraphics.weather).toBe(1);
    expect((await state(page)).quality).toBe(5);
    await tapRow(page, 'Погода', 'right');
    const changed = await state(page);
    expect(changed.customGraphics.weather).toBe(2);
    expect(changed.stats.graphics.effective.weather).toBe(2);
    expect(changed.rows.length).toBe(8);
    expect(changed.scroll).toBe(0);
    await page.screenshot({ path: `.cache/custom-quality-${name}.png` });
    await tapRow(page, 'Назад');
    expect((await state(page)).page).toBe('graphics');
    if (name === 'landscape') await page.screenshot({ path: '.cache/custom-quality-categories.png' });
    expect(errors).toEqual([]);
    await context.close();
  });
}

test('геймпад: категории, изменение качества и возврат на один уровень', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Runtime;
    w.__qualityPad = Array.from({ length: 16 }, () => false);
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{
      id: 'Xbox test controller', axes: [0, 0],
      buttons: w.__qualityPad.map((pressed) => ({ pressed, touched: pressed, value: pressed ? 1 : 0 })),
    }] });
  });
  const errors = await openSettings(page);
  const pad = async (button: number): Promise<void> => {
    const before = await page.evaluate((button) => {
      const w = window as unknown as Runtime;
      w.__qualityPad[button] = true;
      return w.__game.input.frame;
    }, button);
    await page.waitForFunction((frame) => (window as unknown as Runtime).__game.input.frame >= frame + 2, before);
    await page.evaluate((button) => { (window as unknown as Runtime).__qualityPad[button] = false; }, button);
    await page.waitForFunction(() => (window as unknown as Runtime).__game.input.cur === 0);
  };
  await focus(page, 'Графика');
  await pad(0); // A
  expect((await state(page)).page).toBe('graphics');
  await pad(13); // вниз: Изображение
  await pad(0);
  expect((await state(page)).page).toBe('image');
  await pad(14); // влево: Чёткость 4 → 3
  const changed = await state(page);
  expect(changed.quality).toBe(5);
  expect(changed.customGraphics.resolution).toBe(3);
  expect(changed.stats.hd.cap).toBe(3);
  await pad(1); // B: родительская страница, не выход из настроек
  expect((await state(page)).page).toBe('graphics');
  expect((await state(page)).sel).toBe(1);
  await pad(13); // Свет
  await pad(0);
  expect((await state(page)).page).toBe('light');
  await pad(13); // Тени
  await pad(14);
  expect((await state(page)).customGraphics.shadows).toBe(1);
  await pad(1);
  expect((await state(page)).page).toBe('graphics');
  await pad(1);
  expect((await state(page)).page).toBe('main');
  expect(errors).toEqual([]);
});
