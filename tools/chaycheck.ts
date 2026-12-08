/** Чайхана в живом Chrome: дутарист вступает, играет в передышке между песнями, замолкает, когда герой встал. */
import { createServer } from 'vite';
import { launch, newPage } from './browser';

const server = await createServer({
  server: { port: 5297, strictPort: false, host: '127.0.0.1', hmr: false, watch: null },
  logLevel: 'error',
});
await server.listen();
const url = server.resolvedUrls?.local[0] ?? 'http://127.0.0.1:5297/';
const browser = await launch();
type P = { step: number; next: number; song: { steps: number; id: string } };
type S = {
  music(n: string | null): void;
  intensity(v: number): void;
  playing: P | null;
  chay: { end: number; bar: number; chord: number };
  ctx: AudioContext;
};
type W = { __sound: S; __dev: { audio(): { rms: number; peak: number } } };
const level = (page: import('playwright').Page, ms: number): Promise<number> =>
  page.evaluate(async (ms) => {
    const w = window as unknown as W;
    let sum = 0;
    let n = 0;
    const end = performance.now() + ms;
    while (performance.now() < end) {
      sum += w.__dev.audio().rms;
      n++;
      await new Promise((r) => setTimeout(r, 50));
    }
    return sum / n;
  }, ms);
try {
  const page = await newPage(browser);
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  await page.mouse.click(5, 5);
  await page.evaluate(() => {
    const s = (window as unknown as W).__sound as unknown as { unlock(): void } & S;
    s.unlock();
    s.music('city');
  });
  await page.waitForTimeout(1500);
  console.log('город, гуляем        rms', (await level(page, 3000)).toFixed(4));
  await page.evaluate(() => (window as unknown as W).__sound.intensity(-1));
  console.log('сели в чайхане        rms', (await level(page, 5000)).toFixed(4));
  console.log('такты дутара', await page.evaluate(() => (window as unknown as W).__sound.chay.bar));
  // доматываем песню до конца: начинается передышка
  await page.evaluate(() => {
    const p = (window as unknown as W).__sound.playing!;
    p.step = p.song.steps;
  });
  await page.waitForTimeout(400);
  const gap = await page.evaluate(() => {
    const s = (window as unknown as W).__sound;
    return { song: s.playing!.song.id, wait: +(s.playing!.next - s.ctx.currentTime).toFixed(1) };
  });
  console.log('передышка', gap);
  const b0 = await page.evaluate(() => (window as unknown as W).__sound.chay.bar);
  console.log('в передышке          rms', (await level(page, 5000)).toFixed(4));
  const b1 = await page.evaluate(() => (window as unknown as W).__sound.chay.bar);
  console.log('такты дутара в передышке', b1 - b0);
  await page.evaluate(() => (window as unknown as W).__sound.intensity(0));
  await page.waitForTimeout(1500);
  console.log('встали (только фон)  rms', (await level(page, 3000)).toFixed(4));
  if (b1 - b0 < 1) throw new Error('дутарист молчит в передышке');
} finally {
  await browser.close();
  await server.close();
}
