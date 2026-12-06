/** Проверка звука в браузере: каждый трек 3 с, уровень сигнала. tsx tools/audiocheck.ts [треки] */
import { launch, newPage, startServer } from './browser';

const ids = process.argv.slice(2);
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?play=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.mouse.click(100, 100);
  const list = ids.length ? ids : ['title', 'city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'boss1', 'boss4', 'final', 'ending_true'];
  for (const id of list) {
    await page.evaluate((m) => {
      const w = window as unknown as { __sound: { music(n: string | null): void; intensity(v: number): void } };
      w.__sound.music(m);
      w.__sound.intensity(m.startsWith('boss') || m === 'final' ? 1 : 0.6);
    }, id);
    let maxRms = 0;
    let maxPeak = 0;
    let state = '';
    for (let i = 0; i < 12; i++) {
      await page.waitForTimeout(250);
      const l = await page.evaluate(() => (window as unknown as { __dev: { audio(): { rms: number; peak: number; state: string } } }).__dev.audio());
      maxRms = Math.max(maxRms, l.rms);
      maxPeak = Math.max(maxPeak, l.peak);
      state = l.state;
    }
    console.log(id.padEnd(12), 'rms', maxRms.toFixed(3), 'peak', maxPeak.toFixed(3), state);
  }
  for (const s of ['jump', 'hit', 'coin', 'slam', 'ability']) {
    await page.evaluate((n) => (window as unknown as { __sound: { music(n: null): void; sfx(n: string): void } }).__sound.sfx(n), s);
  }
  await page.waitForTimeout(300);
} finally {
  await browser.close();
  await server.close();
}
