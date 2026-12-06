/** Быстрый скриншот: tsx tools/quickshot.ts "<query>" <file> [frames] */
import { launch, newPage, startServer } from './browser';

const [query = '', file = 'shots/quick.png', framesS = '60'] = process.argv.slice(2);
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + (query ? '?' + query : ''));
  await page.waitForFunction(() => (window as unknown as { __game?: unknown }).__game, null, { timeout: 30000 });
  await page.waitForTimeout(Number(framesS) * 16);
  await page.locator('#game').screenshot({ path: file });
  console.log('saved', file);
} finally {
  await browser.close();
  await server.close();
}
