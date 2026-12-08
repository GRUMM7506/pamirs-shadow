import { expect, test, type Page } from '@playwright/test';

/**
 * Потеря видеопамяти (ноутбук уснул, сбросился драйвер, переключилась видеокарта): браузер молча стирает
 * все холсты, что лежали на видеокарте. Раньше там лежали стены, фоны, спрайты и шрифт — и они пропадали.
 * Здесь потерю имитируем: стираем каждый холст, который браузер мог держать на видеокарте, и смотрим на кадр.
 */
type Probe = { all: number; gpu: number; wipe(everything: boolean): number; frame(): number[] };

async function open(page: Page, q: string): Promise<void> {
  await page.addInitScript(() => {
    const made: HTMLCanvasElement[] = [];
    const orig = document.createElement.bind(document);
    document.createElement = ((tag: string, o?: ElementCreationOptions) => {
      const el = orig(tag, o);
      if (tag.toLowerCase() === 'canvas') made.push(el as HTMLCanvasElement);
      return el;
    }) as typeof document.createElement;
    // холст в обычной памяти браузер не теряет; на видеокарте — может
    const onGpu = (c: HTMLCanvasElement): boolean => {
      const ctx = c.getContext('2d');
      return !ctx || !(ctx.getContextAttributes() as { willReadFrequently?: boolean }).willReadFrequently;
    };
    const probe: Probe = {
      get all() {
        return made.length;
      },
      get gpu() {
        return made.filter(onGpu).length;
      },
      wipe(everything) {
        let n = 0;
        for (const c of made)
          if (everything || onGpu(c)) {
            const w = c.width;
            c.width = w; // так браузер и оставляет холст после потери: пустым, с состоянием по умолчанию
            c.dispatchEvent(new Event('contextrestored'));
            n++;
          }
        return n;
      },
      frame() {
        const g = (window as unknown as { __game: { render(a: number): void; canvas: HTMLCanvasElement } }).__game;
        g.render(1);
        const ctx = g.canvas.getContext('2d')!;
        const d = ctx.getImageData(0, 0, g.canvas.width, g.canvas.height).data;
        // грубый слепок: яркость по клеткам 8×8 — устойчив к мелочам, но пустой мир видно сразу
        const W = g.canvas.width;
        const H = g.canvas.height;
        const out: number[] = [];
        for (let y = 0; y < H; y += 8)
          for (let x = 0; x < W; x += 8) {
            const i = (y * W + x) * 4;
            out.push(d[i]! + d[i + 1]! + d[i + 2]!);
          }
        return out;
      },
    };
    (window as unknown as { __probe: Probe }).__probe = probe;
  });
  await page.goto('/?' + q);
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.waitForTimeout(600);
  await page.evaluate(() => (window as unknown as { __loop: { stop(): void } }).__loop.stop());
}
const frame = (page: Page): Promise<number[]> => page.evaluate(() => (window as unknown as { __probe: Probe }).__probe.frame());
const wipe = (page: Page, everything: boolean): Promise<number> => page.evaluate((e) => (window as unknown as { __probe: Probe }).__probe.wipe(e), everything);
/** Доля клеток, заметно изменившихся между кадрами. */
function changed(a: number[], b: number[]): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i]! - b[i]!) > 24) n++;
  return n / a.length;
}

for (const [name, q] of [
  ['Тигровая балка, светлая', 'room=t_oxbow&ab=all'],
  ['Фанские пещеры, тёмная, с огнями', 'room=k_chasm&ab=all'],
  ['Неоновый рынок: ореолы фонарей запекаются по ходу', 'room=c_market&ab=all'],
] as const) {
  test(`потеря видеопамяти не стирает мир: ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page, q);
    const before = await frame(page);
    // на видеокарте остаются только холсты, которые рисуются заново каждый кадр (и сам экран):
    // карта освещения, буфер свечения, полоса переднего плана, отражение в воде, ореолы комнаты
    const counts = await page.evaluate(() => {
      const p = (window as unknown as { __probe: Probe }).__probe;
      return { all: p.all, gpu: p.gpu };
    });
    expect(counts.all).toBeGreaterThan(100);
    expect(counts.gpu).toBeLessThanOrEqual(8);

    await wipe(page, false);
    await frame(page); // первый кадр после потери: ореолы комнаты рисуются заново
    const after = await frame(page);
    expect(changed(before, after)).toBeLessThan(0.01);

    // и проверка самой проверки: если стереть всё, как было до исправления, мир пропадает
    await wipe(page, true);
    const broken = await frame(page);
    expect(changed(before, broken)).toBeGreaterThan(0.3);
    expect(errors).toEqual([]);
  });
}
