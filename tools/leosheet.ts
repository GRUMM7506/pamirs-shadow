/** Лист поз барса без сцены и света: npx tsx tools/leosheet.ts [файл.png] — все позы, шаг, галоп, фазы. */
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { launch, newPage, startServer } from './browser';

const out = process.argv[2] ?? 'shots/leopard_poses.png';
mkdirSync(dirname(out), { recursive: true });
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser, 1600, 1000);
  await page.goto(url);
  await page.evaluate(`(async () => {
    const { LEO, drawLeo, walkPose, gallopPose } = await import('/src/gfx/leopardart.ts');
    document.body.innerHTML = '';
    document.body.style.margin = '0';
    const S = 4, W = 80, H = 50, COLS = 5;
    const cells = [];
    for (const [name, P] of Object.entries(LEO)) cells.push([name, P, {}]);
    for (let i = 0; i < 4; i++) cells.push(['walk' + i, walkPose(i * 7.2, 1), {}]);
    for (let i = 0; i < 4; i++) cells.push(['gallop' + i, gallopPose(i * 2.53), {}]);
    cells.push(['phase2', LEO.idle, { phase: 2 }], ['phase3', LEO.roar, { phase: 3 }], ['ghost', LEO.extend, { ghost: true }], ['left', LEO.idle, { f: -1 }]);
    const rows = Math.ceil(cells.length / COLS);
    const small = document.createElement('canvas');
    small.width = W * COLS; small.height = H * rows;
    const g = small.getContext('2d');
    cells.forEach(([name, P, o], i) => {
      const x = (i % COLS) * W, y = Math.floor(i / COLS) * H;
      g.fillStyle = (i + Math.floor(i / COLS)) % 2 ? '#34446e' : '#2c3a62';
      g.fillRect(x, y, W, H);
      g.fillStyle = '#c8d4e8';
      g.fillRect(x, y + H - 6, W, 1);
      drawLeo(g, x + 40, y + H - 6, o.f ?? 1, P, { white: false, ghost: !!o.ghost, phase: o.phase ?? 1, t: 7, hot: false });
    });
    const big = document.createElement('canvas');
    big.width = small.width * S; big.height = small.height * S;
    const b = big.getContext('2d');
    b.imageSmoothingEnabled = false;
    b.drawImage(small, 0, 0, big.width, big.height);
    b.font = '14px monospace'; b.fillStyle = '#ffe66a';
    cells.forEach(([name], i) => b.fillText(name, (i % COLS) * W * S + 6, Math.floor(i / COLS) * H * S + 16));
    document.body.appendChild(big);
  })()`);
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1600, height: 1000 } });
  console.log('saved', out);
} finally {
  await browser.close();
  await server.close();
}
