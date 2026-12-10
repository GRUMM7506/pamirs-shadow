/** Общие помощники для инструментов: dev-сервер Vite + Chrome через Playwright. */
import { chromium, type Browser, type Page } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';

export async function startServer(port = 5199): Promise<{ server: ViteDevServer; url: string }> {
  const server = await createServer({ server: { port, strictPort: false, host: '127.0.0.1' }, logLevel: 'error' });
  await server.listen();
  const addr = server.resolvedUrls?.local[0] ?? `http://127.0.0.1:${port}/`;
  return { server, url: addr };
}

export async function launch(): Promise<Browser> {
  return chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--autoplay-policy=no-user-gesture-required'] });
}

export async function newPage(browser: Browser, w = 960, h = 540): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') console.error('CONSOLE:', m.text());
  });
  return page;
}
