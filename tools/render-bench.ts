/** Один повторяемый маршрут по production-сборке: npm run bench:render. */
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'vite';
import { launch } from './browser';
import type { DevApi } from '../src/dev';
import type { PerformanceSnapshot } from '../src/performance';

const route = [
  'c_roof',
  'c_market',
  'v_river',
  'v_gorge',
  'l_shore',
  'l_cliffs',
  'l_deep',
  'k_pool',
  'h_wall',
  'c_roof',
];
const mode = process.argv.includes('--procedural') ? 'procedural' : 'baked';
const server = await preview({
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 5325, strictPort: false },
});
let browser: Awaited<ReturnType<typeof launch>> | null = null;
try {
  browser = await launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const url = server.resolvedUrls?.local[0];
  if (!url) throw new Error('Vite preview не сообщил адрес сервера');
  await page.goto(`${url}?room=c_roof&ab=all&hd=2&perf=1&assets=${mode}`);
  await page.waitForFunction(() => !!(window as unknown as { __dev?: DevApi }).__dev);
  const samples: (PerformanceSnapshot & { lap: number; enterMs: number })[] = [];
  for (let lap = 0; lap < 2; lap++) {
    for (const id of route) {
      const enterMs = await page.evaluate((room) => {
        const start = performance.now();
        (window as unknown as { __dev: DevApi }).__dev.tp(room);
        return performance.now() - start;
      }, id);
      // Короткая выдержка включает кадры, ленивые спрайты, отражения и эффекты.
      await page.waitForTimeout(1200);
      const s = await page.evaluate(() => (window as unknown as { __dev: DevApi }).__dev.renderStats());
      samples.push({ ...s, lap: lap + 1, enterMs });
      console.log(
        `${lap + 1} ${id.padEnd(10)} вход ${enterMs.toFixed(1)} мс · работа p95 ${s.timing.work.p95.toFixed(1)} мс · rAF p95 ${s.timing.interval.p95.toFixed(1)} мс · кеш ${(s.caches.bytes / 1048576).toFixed(1)} МиБ`,
      );
    }
  }
  const report = {
    schema: 1,
    mode,
    browser: browser.version(),
    route,
    notes: [
      'Сравнивайте на одной машине и при одинаковом качестве. Программный headless GPU не предсказывает FPS телефона.',
      'Пиксельные оценки не равны всей RAM/VRAM. assets=procedural меняет только загрузку спрайтов.',
      'Окно timing — последние 120 кадров, на медленной машине может включать предыдущую комнату. Для длительного замера используйте ?perf=1.',
    ],
    samples,
    errors,
  };
  await mkdir('.cache/reports', { recursive: true });
  const path = `.cache/reports/render-${mode}.json`;
  await writeFile(path, JSON.stringify(report, null, 2) + '\n');
  console.log(`Отчёт: ${path}`);
  if (errors.length || samples.some((s) => s.caches.caches.some((c) => c.bytes > c.budgetBytes)))
    process.exitCode = 1;
} finally {
  await browser?.close();
  await new Promise<void>((resolve, reject) => server.httpServer.close((e) => (e ? reject(e) : resolve())));
}
