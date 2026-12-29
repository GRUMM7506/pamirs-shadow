/** Профиль смены комнат: node --import tsx tools/transition-profile.ts --dist .cache/prof-dist [--limit 60] [--root loadRoom] [--pairs a:b,c:d]. Собирать с --minify false. */
import { preview } from 'vite';
import { launch } from './browser';
import { crossings, openLab } from './transition-lab';

const arg = (n: string, d: string): string => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]!; };
interface Node { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] }
const pairs = arg('pairs', '').split(',').filter(Boolean);
const all = (await crossings()).filter((c) => pairs.length ? pairs.includes(c.from + ':' + c.to) : !c.gates.length);
const limit = Math.min(all.length, Number(arg('limit', '60')));
const list = Array.from({ length: limit }, (_, i) => all[Math.floor((i * all.length) / limit)]!);
const server = await preview({ logLevel: 'error', build: { outDir: arg('dist', '.cache/prof-dist') }, preview: { host: '127.0.0.1', port: 5361, strictPort: false } });
const browser = await launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 540 }, serviceWorkers: 'block' })).newPage();
  await openLab(server.resolvedUrls!.local[0]!, page, '2');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await cdp.send('Profiler.start');
  await page.evaluate(`(async (list) => { const p = window.__dev.play(); for (const c of list) { p.loadRoom(c.from, { x: c.x * 16, y: c.y * 16 }); window.__game.render(1); for (let i = 0; i < 40; i++) { window.__dev.drive([['', 1]]); await new Promise((r) => setTimeout(r, 12)); } (function changeRoom() { p.loadRoom(c.to, { x: 40, y: 40 }, true); window.__game.render(1); })(); } })(${JSON.stringify(list)})`);
  const { profile } = (await cdp.send('Profiler.stop')) as unknown as { profile: { nodes: Node[]; samples: number[]; timeDeltas: number[] } };
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map<number, number>();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const self = new Map<number, number>();
  profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0) / 1000));
  const total = new Map<string, number>(), own = new Map<string, number>();
  const root = arg('root', '');
  let sum = 0;
  for (const [id, ms] of self) {
    const chain: string[] = [];
    for (let n: number | undefined = id; n !== undefined; n = parent.get(n)) chain.push(byId.get(n)!.callFrame.functionName || '(anon)');
    if (root && !chain.includes(root)) continue;
    sum += ms;
    own.set(chain[0]!, (own.get(chain[0]!) ?? 0) + ms);
    for (const f of new Set(chain)) total.set(f, (total.get(f) ?? 0) + ms);
  }
  const top = (m: Map<string, number>, k: number): string => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([f, ms]) => `${(ms / limit / 2).toFixed(2).padStart(8)} мс  ${f}`).join('\n');
  console.log(`Всего ${(sum / limit / 2).toFixed(1)} мс на загрузку комнаты (${limit * 2} загрузок)\n— вместе с вызовами:\n${top(total, 60)}\n— собственное время:\n${top(own, 30)}`);
} finally {
  await browser.close();
  await new Promise<void>((r) => server.httpServer.close(() => r()));
}
