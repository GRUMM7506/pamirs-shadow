/** Звуки в живом Chrome: все проигрываются, есть сигнал, прогрев вариаций не даёт длинных задач. */
import { createServer } from 'vite';
import { launch, newPage } from './browser';
import { RECIPES } from '../src/audio/sfxlib';

const server = await createServer({
  server: { port: 5298, strictPort: false, host: '127.0.0.1', hmr: false, watch: null },
  logLevel: 'error',
});
await server.listen();
const url = server.resolvedUrls?.local[0] ?? 'http://127.0.0.1:5298/';
const browser = await launch();
type W = {
  __sound: {
    sfx(n: string, p?: number, v?: number): void;
    env(z: string, m: string, i: boolean): void;
    underwater(o: boolean): void;
  };
  __dev: { audio(): { rms: number; peak: number; state: string } };
  __long: number[];
};
try {
  const page = await newPage(browser);
  await page.goto(url + '?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.evaluate(() => {
    const w = window as unknown as W;
    w.__long = [];
    new PerformanceObserver((l) =>
      l.getEntries().forEach((e) => w.__long.push(Math.round(e.duration))),
    ).observe({ entryTypes: ['longtask'] });
  });
  await page.mouse.click(100, 100);
  await page.waitForTimeout(4000);
  const warm = await page.evaluate(() => (window as unknown as W).__long.slice());
  console.log('длинные задачи за 4 с прогрева (мс):', warm.join(', ') || 'нет');
  let silent = 0;
  for (const n of Object.keys(RECIPES)) {
    await page.evaluate((name) => (window as unknown as W).__sound.sfx(name), n);
    let pk = 0;
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(40);
      pk = Math.max(pk, await page.evaluate(() => (window as unknown as W).__dev.audio().peak));
    }
    if (pk < 0.01) silent++;
    process.stdout.write(`${n}:${pk.toFixed(2)} `);
  }
  console.log('\nбез сигнала:', silent);
  for (const [z, m] of [
    ['caves', 'crystal'],
    ['pamir', 'granite'],
    ['lake', 'pebble'],
  ] as const) {
    await page.evaluate(([zz, mm]) => (window as unknown as W).__sound.env(zz, mm, false), [z, m] as const);
    await page.waitForTimeout(300);
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => (window as unknown as W).__sound.sfx('step', 1, 0.35));
      await page.waitForTimeout(160);
    }
  }
  await page.evaluate(() => (window as unknown as W).__sound.underwater(true));
  await page.evaluate(() => (window as unknown as W).__sound.sfx('splash'));
  await page.waitForTimeout(500);
  await page.evaluate(() => (window as unknown as W).__sound.underwater(false));
  const all = await page.evaluate(() => (window as unknown as W).__long.slice());
  console.log('длинные задачи всего (мс):', all.join(', ') || 'нет');
} finally {
  await browser.close();
  await server.close();
}
