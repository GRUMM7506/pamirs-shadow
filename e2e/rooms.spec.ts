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
