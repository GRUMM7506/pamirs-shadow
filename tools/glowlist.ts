/** Огни комнаты по видам (цвет, радиус, яркость): tsx tools/glowlist.ts комната… */
import { launch, newPage, startServer } from './browser';

const ids = process.argv.slice(2);
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?ab=all');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
  for (const id of ids) {
    const rows = (await page.evaluate(
      `(() => { __dev.tp('${id}'); const m = new Map(); for (const g of __dev.play().layers.glows) { const k = g.color + ' r' + g.r + ' a' + g.a + (g.flicker ? ' f' : ''); m.set(k, (m.get(k) ?? 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[1] + ' × ' + e[0]); })()`,
    )) as string[];
    console.log(id, rows.join('; '));
  }
} finally {
  await browser.close();
  await server.close();
}
