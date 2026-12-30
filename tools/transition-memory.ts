/** Память страницы при долгом беге по миру: node --import tsx tools/transition-memory.ts --dist .cache/wip-dist [--limit 24] [--rounds 2]. */
import { execFileSync } from 'node:child_process';
import { preview } from 'vite';
import { launch } from './browser';
import { crossings, openLab } from './transition-lab';

const arg = (n: string, d: string): string => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]!; };
const all = (await crossings()).filter((c) => !c.gates.length);
const limit = Number(arg('limit', '24'));
const list = Array.from({ length: limit }, (_, i) => all[Math.floor((i * all.length) / limit)]!);
const server = await preview({ logLevel: 'error', build: { outDir: arg('dist', 'dist') }, preview: { host: '127.0.0.1', port: 5371, strictPort: false } });
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 }, serviceWorkers: 'block' })).newPage();
  await openLab(server.resolvedUrls!.local[0]!, page, '2');
  const cdp = await browser.newBrowserCDPSession();
  const { processInfo } = (await cdp.send('SystemInfo.getProcessInfo')) as { processInfo: { type: string; id: number }[] };
  const pids = processInfo.filter((p) => p.type === 'renderer').map((p) => p.id);
  const mb = (): number => {
    const cmd = process.platform === 'win32'
      ? ['powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${pids.join(',')} -ErrorAction SilentlyContinue | Measure-Object PrivateMemorySize64 -Sum).Sum`]] as const
      : ['sh', ['-c', `ps -o rss= -p ${pids.join(',')} | awk '{s+=$1} END {print s*1024}'`]] as const;
    return Math.round(Number(execFileSync(cmd[0], [...cmd[1]]).toString().trim()) / 1048576);
  };
  console.log(`старт: ${mb()} МБ`);
  for (let round = 0; round < Number(arg('rounds', '2')); round++) for (let k = 0; k < list.length; k += 4) {
    await page.evaluate(`(async (list) => { const p = window.__dev.play(); for (const c of list) { p.loadRoom(c.from, { x: c.x * 16, y: c.y * 16 }); for (let i = 0; i < 40; i++) { window.__dev.drive([['', 1]]); if (i % 4 === 0) window.__game.render(1); await new Promise((r) => setTimeout(r, 12)); } p.loadRoom(c.to, { x: 40, y: 40 }, true); window.__game.render(1); } })(${JSON.stringify(list.slice(k, k + 4))})`);
    console.log(`круг ${round + 1}, переходов ${k + 4}: ${mb()} МБ`);
  }
} finally {
  await browser.close();
  await new Promise<void>((r) => server.httpServer.close(() => r()));
}
