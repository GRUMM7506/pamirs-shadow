import { expect, test, type Page } from '@playwright/test';

/** Каждая комната: ~30 секунд игрового времени (1800 тиков) случайного ввода без ошибок. */
const ZONES = ['c_', 'v_', 'l_', 'r_', 'k_', 'p_', 'h_'];
const FRAMES = 1800;

type Res = { ok: boolean; error: string; room: string; nan: boolean; frames: number };

async function boot(page: Page, errors: string[]): Promise<void> {
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
}

for (const z of ZONES) {
  test(`смоук комнат зоны ${z}*`, async ({ page }) => {
    const errors: string[] = [];
    await boot(page, errors);
    const rooms = await page.evaluate((pre) => (window as unknown as { __dev: { rooms(): string[] } }).__dev.rooms().filter((r) => r.startsWith(pre)), z);
    expect(rooms.length).toBeGreaterThan(4);
    let seed = 1;
    for (const id of rooms) {
      const res = (await page.evaluate(
        ([r, f, s]) => (window as unknown as { __dev: { fuzz(id: string, f: number, s: number): Res } }).__dev.fuzz(r as string, f as number, s as number),
        [id, FRAMES, seed++] as const,
      )) as Res;
      expect(res.error, `${id}: ${res.error}`).toBe('');
      expect(res.nan, `${id}: координаты NaN`).toBe(false);
      expect(res.frames).toBe(FRAMES);
    }
    expect(errors).toEqual([]);
  });
}

test('Новая игра+: ремикс врагов не ломает ни одну комнату', async ({ page }) => {
  // Как и проверки по зонам, полный обход использует общий таймаут Playwright.
  const errors: string[] = [];
  await boot(page, errors);
  const res = await page.evaluate(() => {
    type W = {
      __dev: { rooms(): string[]; tp(id: string): void; fuzz(id: string, f: number, s: number): Res };
      __game: { scene: { save: { ngPlus: number }; ents: { enemy?: boolean }[] } };
    };
    const w = window as unknown as W;
    const count = (ng: number): number => {
      let n = 0;
      for (const id of w.__dev.rooms()) {
        w.__game.scene.save.ngPlus = ng;
        w.__dev.tp(id);
        n += w.__game.scene.ents.filter((e) => e.enemy).length;
      }
      return n;
    };
    const plain = count(0);
    const ng = count(1);
    const bad: string[] = [];
    let seed = 50;
    for (const id of w.__dev.rooms()) {
      w.__game.scene.save.ngPlus = 1;
      const r = w.__dev.fuzz(id, 400, seed++);
      if (r.error || r.nan || r.frames !== 400) bad.push(`${id}: ${r.error || 'NaN/обрыв'}`);
    }
    return { plain, ng, bad };
  });
  expect(res.bad).toEqual([]);
  expect(res.ng).toBeGreaterThan(res.plain);
  expect(errors).toEqual([]);
  console.log(`враги: обычная ${res.plain}, NG+ ${res.ng}`);
});
