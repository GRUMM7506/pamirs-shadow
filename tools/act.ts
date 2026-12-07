/**
 * Снимки героя в движении: npx tsx tools/act.ts <комната> <hd> "<сценарий>" [папка]
 * Сценарий — шаги через запятую: down:ArrowRight, up:ArrowRight, tap:KeyZ, wait:300, shot:имя, js:код.
 * Покадрово (без реального времени): stop:, затем drive:right+attack*12 (действия*кадры), drive:*5 — пауза.
 * Каждый снимок кладётся целиком (имя.png) и крупно вокруг героя (имя_z.png).
 */
import { mkdirSync } from 'node:fs';
import { launch, newPage, startServer } from './browser';

const room = process.argv[2] ?? 'c_roof';
const hd = Number(process.argv[3] ?? 2);
const script = (process.argv[4] ?? 'wait:500,shot:idle').split(',');
const out = process.argv[5] ?? 'shots/act';
mkdirSync(out, { recursive: true });
const { server, url } = await startServer(5196);
const browser = await launch();
try {
  const page = await newPage(browser, 480 * hd, 270 * hd);
  await page.goto(`${url}?room=${room}&ab=all&hd=${hd}`);
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
  await page.waitForTimeout(700);
  await page.evaluate(`(() => { const p = __dev.play(); p.banner = null; p.toast = null; })()`);
  for (const step of script) {
    const i = step.indexOf(':');
    const cmd = step.slice(0, i);
    const arg = step.slice(i + 1);
    if (cmd === 'down') await page.keyboard.down(arg);
    else if (cmd === 'up') await page.keyboard.up(arg);
    else if (cmd === 'tap') await page.keyboard.press(arg, { delay: 50 });
    else if (cmd === 'wait') await page.waitForTimeout(Number(arg));
    else if (cmd === 'js') await page.evaluate(arg);
    else if (cmd === 'stop') await page.evaluate(`__loop.stop()`);
    else if (cmd === 'drive') {
      const [keys, n] = arg.split('*');
      await page.evaluate(`(() => { __dev.drive([[${JSON.stringify(keys)}, ${Number(n ?? 1)}]]); __game.render(1); })()`);
    }
    else if (cmd === 'shot') {
      const pos = (await page.evaluate(`(() => { const p = __dev.play(); return [p.player.cx - p.cam.x, p.player.cy - p.cam.y]; })()`)) as [number, number];
      await page.locator('#game').screenshot({ path: `${out}/${arg}.png` });
      const w = 150 * hd;
      const h = 100 * hd;
      const x = Math.max(0, Math.min(480 * hd - w, pos[0] * hd - w / 2));
      const y = Math.max(0, Math.min(270 * hd - h, pos[1] * hd - h / 2));
      await page.screenshot({ path: `${out}/${arg}_z.png`, clip: { x, y, width: w, height: h }, scale: 'css' });
      console.log('saved', arg);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
