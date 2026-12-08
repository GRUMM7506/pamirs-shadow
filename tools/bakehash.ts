/** Отпечатки запечённых слоёв по комнатам: tsx tools/bakehash.ts > a.txt — сравнить до/после оптимизации. */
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
    const sum = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 2166136261; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619); return (h >>> 0).toString(16); };
    for (const id of __dev.rooms()) {
      if (!id.includes(${JSON.stringify(filter)})) continue;
      __dev.tp(id);
      const p = __dev.play();
      const L = bakeRoom(p.map, p.def.zone, p.room.back, p.def.x * 31 + p.def.y * 17, p.scenery);
      out.push(id + ' ' + sum(L.back) + ' ' + sum(L.front) + ' ' + L.glows.length);
    }
    return out;
  })()`)) as string[];
  for (const r of res) console.log(r);
} finally {
  await browser.close();
  await server.close();
}
