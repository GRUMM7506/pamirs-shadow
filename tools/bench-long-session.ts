/**
 * CHROME_PATH=… node --import tsx tools/bench-long-session.ts
 * Свежий контекст браузера: синтетические 1–360 минут следа и обход всех комнат.
 * Не запускает реальное шестичасовое прохождение и не читает слоты игрока.
 */
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { launch, newPage, startServer } from './browser';
interface GameWindow { __dev: DevApi; __loop: Loop }

const { server, url } = await startServer(5213);
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?room=p_glacier&tx=16&ty=14&ab=all&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const sample = await page.evaluate(async () => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    // This fresh benchmark browser owns its synthetic slot explicitly.
    // A direct URL preview itself never initializes a persistent ghost.
    d.newGame(0);
    d.give('all');
    d.tp('p_glacier', 16, 14);
    const p = d.play()!;
    if (!p.trail) throw new Error('След призрака не инициализирован');
    const trail = p.trail;
    return [1, 30, 120, 360].map((mins) => {
      const n = mins * 60 * 6;
      for (let i = trail.n; i < n; i++) {
        const k = Math.floor(i / 900);
        trail.record(i * 10, 'room_' + k % 126, 60 + (i % 180) * 2, 192 + i % 42, 'run', i % 80 < 40 ? 1 : -1);
      }
      p.save.time = n * 10 - 1;
      const times = [];
      for (let i = 0; i < 24; i++) {
        trail.record((n + i) * 10, 'p_glacier', 60 + i, 193, 'run', 1);
        const start = performance.now();
        p.autosave();
        times.push(performance.now() - start);
      }
      times.sort((a, b) => a - b);
      return { mins, median: times[12], p95: times[22], max: times[23], bytes: localStorage.getItem('pamir_shadow_trail_0')?.length };
    });
  });
  console.log(JSON.stringify(sample, null, 2));
  const session = await page.evaluate(async () => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    const p = d.play()!;
    p.slot = -1;
    const helpers = { async scan(room: string) {
      d.tp(room, 15, 14);
      loop.start();
      await new Promise(r => setTimeout(r, 1500));
      const result = { ...d.perf(40), fps: loop.fps };
      loop.stop();
      return result;
    } };
    const first = await helpers.scan('p_glacier');
    const afterEach = [];
    for (const rooms of [d.rooms().slice(0, 35), d.rooms().slice(35, 75), d.rooms().slice(75)]) {
      for (const room of rooms) {
        d.tp(room, 15, 14);
        d.drive([['', 8]]);
      }
      afterEach.push(await helpers.scan('p_glacier'));
    }
    return { first, afterEach };
  });
  console.log(JSON.stringify(session, null, 2));
} finally {
  await browser.close();
  await server.close();
}
