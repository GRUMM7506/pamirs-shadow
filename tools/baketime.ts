/** Время запечки стен по комнатам: tsx tools/baketime.ts [фильтр] — среднее из 3 запусков, мс. */
import { launch, newPage, startServer } from './browser';

const filter = process.argv[2] ?? '';
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?ab=all');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
  const res = (await page.evaluate(`(async () => {
    const { bakeRoom } = await import('/src/gfx/tiles.ts');
    const out = [];
    for (const id of __dev.rooms()) {
      if (!id.includes(${JSON.stringify(filter)})) continue;
      __dev.tp(id);
      const p = __dev.play();
      const back = p.room.back;
      let best = 1e9;
      for (let i = 0; i < 3; i++) {
        const t0 = performance.now();
        bakeRoom(p.map, p.def.zone, back, p.def.x * 31 + p.def.y * 17, p.scenery);
        best = Math.min(best, performance.now() - t0);
      }
      out.push([id, best, p.map.pw * p.map.ph]);
    }
    return out;
  })()`)) as [string, number, number][];
  res.sort((a, b) => b[1] - a[1]);
  const sum = res.reduce((s, r) => s + r[1], 0);
  console.log(`комнат ${res.length}, среднее ${(sum / res.length).toFixed(1)} мс`);
  for (const r of res.slice(0, 12)) console.log(`${r[0].padEnd(12)} ${r[1].toFixed(1)} мс  ${(r[2] / 1000).toFixed(0)}k px`);
} finally {
  await browser.close();
  await server.close();
}
