import { test, type Browser, type Page } from '@playwright/test';

/**
 * Сценарий-маршрут: герой идёт настоящими клавишами и не должен потерять ни сердца. Он проверяет
 * проходимость, механизмы и сохранения, поэтому враги таблицы `expedition-danger` в нём не стоят.
 * Адреса страниц не меняются: знак ставится до загрузки игры и действует только на localhost.
 * `except` — имена сценариев, которым нужен мир со всеми врагами.
 */
export function quietPassages(except?: RegExp): void {
  const sign = (): void => {
    (globalThis as { __pamirQuiet?: boolean }).__pamirQuiet = true;
  };
  let real: Browser['newContext'] | null = null;
  test.beforeEach(async ({ browser, context }, info) => {
    if (except?.test(info.title)) return;
    await context.addInitScript(sign);
    // сценарии со своими окнами заводят контексты сами
    real = browser.newContext;
    const make = real.bind(browser);
    browser.newContext = async (options) => {
      const own = await make(options);
      await own.addInitScript(sign);
      return own;
    };
  });
  test.afterEach(({ browser }) => {
    if (real) browser.newContext = real;
    real = null;
  });
}

/** Победа сердец не возвращает. Если дальше проверяется дорога, а не раны, сердца доливает сценарий. */
export async function refillHearts(page: Page): Promise<void> {
  await page.evaluate(() => {
    const p = (window as unknown as { __game: { scene: { hp: number; maxHearts: number } } }).__game.scene;
    p.hp = p.maxHearts;
  });
}
