/** Генерация PNG-иконок PWA из кода игры (src/gfx/icon.ts). */
import { writeFileSync } from 'node:fs';
import { launch, newPage, startServer } from './browser';

const { server, url } = await startServer(5198);
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?icon=1');
  await page.waitForFunction(() => (window as unknown as { __icon?: unknown }).__icon);
  for (const size of [192, 512, 32]) {
    const data = await page.evaluate((s) => (window as unknown as { __icon: (n: number) => string }).__icon(s), size);
    const file = size === 32 ? 'public/favicon.png' : `public/icon-${size}.png`;
    writeFileSync(file, Buffer.from(data.split(',')[1]!, 'base64'));
    console.log('saved', file);
  }
} finally {
  await browser.close();
  await server.close();
}
