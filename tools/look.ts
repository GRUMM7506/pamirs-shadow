/** Быстрые снимки для проверки глазами: npx tsx tools/look.ts <out-dir> '<json [{name,query,js,wait}]>' */
import { launch, newPage, startServer } from './browser';

interface Cap {
  name: string;
  query: string;
  js?: string;
  wait?: number;
  keys?: [string, number][];
}
const out = process.argv[2]!;
const caps = JSON.parse(process.argv[3]!) as Cap[];
const { server, url } = await startServer(5201);
const browser = await launch();
try {
  const page = await newPage(browser);
  for (const c of caps) {
    await page.goto(url + '?' + c.query);
    await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    if (c.js) await page.evaluate(c.js);
    for (const [k, ms] of c.keys ?? []) {
      await page.keyboard.down(k);
      await page.waitForTimeout(ms);
      await page.keyboard.up(k);
    }
    await page.waitForTimeout(c.wait ?? 300);
    await page.locator('#game').screenshot({ path: `${out}/${c.name}.png` });
    console.log('saved', c.name);
  }
} finally {
  await browser.close();
  await server.close();
}
