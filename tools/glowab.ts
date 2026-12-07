/** Сколько стоят огни комнаты (RoomGlow) в кадре: tsx tools/glowab.ts комната… — CPU ×4, с огнями и без, попеременно. */
import { launch, newPage, startServer } from './browser';

const ids = process.argv.slice(2);
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?ab=all&hd=1');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  for (const id of ids) {
    await page.evaluate(`(() => { __dev.tp('${id}'); __dev.autoplay(${id.length * 7 + 1}); window.__g = __dev.play().layers.glows; })()`);
    await page.waitForTimeout(1500);
    const on: number[] = [];
    const off: number[] = [];
    for (let k = 0; k < 3; k++) {
      await page.evaluate(`(() => { __dev.play().layers.glows = window.__g; __dev.perf(9999); })()`);
      await page.waitForTimeout(2000);
      on.push(((await page.evaluate(`__dev.perf(120)`)) as { avg: number }).avg);
      await page.evaluate(`(() => { __dev.play().layers.glows = []; })()`);
      await page.waitForTimeout(2000);
      off.push(((await page.evaluate(`__dev.perf(120)`)) as { avg: number }).avg);
    }
    const n = (await page.evaluate(`window.__g.length`)) as number;
    const avg = (a: number[]): string => (a.reduce((s, v) => s + v, 0) / a.length).toFixed(2);
    console.log(`${id.padEnd(10)} огней ${String(n).padStart(3)}: с огнями ${avg(on)} мс, без ${avg(off)} мс`);
  }
} finally {
  await browser.close();
  await server.close();
}
