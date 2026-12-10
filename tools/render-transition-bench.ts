/** HD4: сухая комната → река → та же сухая комната. Не требует сохранений игрока. */
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { launch } from './browser';
import type { DevApi } from '../src/dev';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';

const water = process.argv.find((s) => s.startsWith('--water='))?.slice(8) ?? 'auto';
if (!['auto', 'canvas'].includes(water)) throw new Error('--water: auto или canvas');
const baseline = process.argv.includes('--baseline');
const frames = process.argv.includes('--quick') ? 30 : 120;
const outDir = baseline ? '.cache/baseline-dist' : 'dist';
const route = [
  { label: 'dry-before', room: 'v_cliff', x: 15, y: 14 },
  { label: 'river', room: 'v_river', x: 30, y: 14 },
  { label: 'falls', room: 'v_falls', x: 15, y: 14 },
  { label: 'dry-after', room: 'v_cliff', x: 15, y: 14 },
];
function stats(xs: number[]): { avg: number; p95: number; max: number } {
  xs.sort((a, b) => a - b);
  return {
    avg: xs.reduce((a, b) => a + b, 0) / xs.length,
    p95: xs[Math.floor(xs.length * 0.95)]!,
    max: xs.at(-1)!,
  };
}
const server = await preview({
  logLevel: 'error',
  build: { outDir },
  preview: { host: '127.0.0.1', port: 5328, strictPort: false },
});
let browser: Awaited<ReturnType<typeof launch>> | null = null;
try {
  const url = server.resolvedUrls?.local[0];
  if (!url) throw new Error('Preview не сообщил URL');
  browser = await launch();
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await browser.newBrowserCDPSession();
  // Это сведения о GPU-процессе, не о фактическом backend конкретного Canvas 2D.
  const system = await cdp.send('SystemInfo.getInfo').catch(() => null);
  const hist = async (): Promise<unknown> =>
    cdp
      .send('Browser.getHistogram', {
        name: 'Blink.Canvas.GPUFallbackToCPU',
        delta: false,
      })
      .catch(() => null);
  const before = await hist();
  await page.goto(`${url}?room=v_cliff&ab=all&hd=4&perf=1&water=${water}`);
  await page.waitForFunction(() => !!(window as unknown as { __dev?: DevApi }).__dev);
  await page.evaluate(() => (window as unknown as { __loop: Loop }).__loop.stop());
  const phases = [];
  for (const step of route) {
    const measured = await page.evaluate(
      async ({ step, frames }) => {
        const w = window as unknown as { __dev: DevApi; __game: Game };
        w.__dev.tp(step.room, step.x, step.y);
        const p = w.__dev.play();
        if (!p) throw new Error('Нет игровой сцены');
        p.banner = null;
        p.toast = null;
        const costs: number[] = [];
        const intervals: number[] = [];
        let last = 0;
        // Warmup отдельно: не смешиваем создание ресурсов с устойчивым рендером.
        for (let i = 0; i < frames + 20; i++) {
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
          const now = performance.now();
          if (i >= 20 && last) intervals.push(now - last);
          last = now;
          p.time++;
          w.__game.render(1);
          if (i >= 20) costs.push(performance.now() - now);
        }
        return {
          label: step.label,
          room: step.room,
          costs,
          intervals,
          snapshot: w.__dev.renderStats(),
        };
      },
      { step, frames },
    );
    const result = {
      label: measured.label,
      room: measured.room,
      render: stats(measured.costs),
      interval: stats(measured.intervals),
      snapshot: measured.snapshot,
    };
    phases.push(result);
    console.log(
      `${step.label.padEnd(12)} render avg/p95 ${result.render.avg.toFixed(2)}/${result.render.p95.toFixed(2)} мс · rAF ${result.interval.avg.toFixed(2)} мс`,
    );
  }
  const report = {
    schema: 1,
    baseline,
    water,
    frames,
    browser: browser.version(),
    system: system ? { gpu: system.gpu, modelName: system.modelName } : null,
    fallbackHistogram: { before, after: await hist() },
    phases,
    errors,
    notes: [
      'Логика/враги заморожены; визуальное время идёт. Это проверка деградации рендера после воды, не полного игрового FPS.',
      'Снимки timing в остановленном Loop относятся к кадрам до остановки. Измерения этого маршрута — поля render и interval каждого phase.',
      'В --quick окно snapshot.renderStages включает прогрев и иногда стартовые кадры той же комнаты; для устойчивых этапов используйте обычные 120 кадров. Поля render/interval исключают прогрев в обоих режимах.',
      'CPU-время Canvas-вызовов может включать синхронизацию; оно не равно времени GPU. Headless/SwiftShader не прогнозирует скорость физической RTX.',
      'GPU system info не определяет фактический backend отдельного 2D canvas. Пустая гистограмма не доказывает отсутствие fallback.',
    ],
  };
  await mkdir('.cache/reports', { recursive: true });
  const path = `.cache/reports/transition-${baseline ? 'baseline' : water}.json`;
  await writeFile(path, JSON.stringify(report, null, 2) + '\n');
  console.log(`Отчёт: ${path}`);
  if (errors.length) process.exitCode = 1;
} finally {
  await browser?.close();
  await new Promise<void>((resolve, reject) => server.httpServer.close((e) => (e ? reject(e) : resolve())));
}
