/** Скриншоты нескольких комнат подряд в одном браузере: tsx tools/zoneshots.ts id1 id2 ... */
import { launch, newPage, startServer } from './browser';

const ids = process.argv.slice(2);
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?ab=all');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
  for (const id of ids) {
    await page.evaluate((r) => (window as unknown as { __dev: { tp(id: string): void } }).__dev.tp(r), id);
    await page.waitForTimeout(1500);
    await page.locator('#game').screenshot({ path: `shots/q_${id}.png` });
    console.log('saved', id);
  }
} finally {
  await browser.close();
  await server.close();
}
