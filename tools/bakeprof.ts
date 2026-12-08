/** Профиль запечки стен: tsx tools/bakeprof.ts комната [комната…] — собственное время функций (встроенные — с вызывающим), топ-25. */
import { launch, newPage, startServer } from './browser';

const ids = process.argv.slice(2);
const { server, url } = await startServer();
const browser = await launch();
try {
  const page = await newPage(browser);
  await page.goto(url + '?ab=all');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
  await page.evaluate(`(async () => { window.__bake = (await import('/src/gfx/tiles.ts')).bakeRoom; })()`);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
  await page.evaluate(`(() => {
    window.__args = [];
    for (const id of ${JSON.stringify(ids)}) {
      __dev.tp(id);
      const p = __dev.play();
      __args.push([p.map, p.def.zone, p.room.back, p.def.x * 31 + p.def.y * 17, p.scenery]);
    }
  })()`);
  await cdp.send('Profiler.start');
  const ms = await page.evaluate(`(() => { const t0 = performance.now(); for (const a of __args) for (let i = 0; i < 4; i++) __bake(...a); return performance.now() - t0; })()`);
  console.log('запечка', ((ms as number) / 4).toFixed(1), 'мс за проход');
  const { profile } = (await cdp.send('Profiler.stop')) as { profile: { nodes: { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; hitCount?: number }[]; samples: number[]; timeDeltas: number[] } };
  const self = new Map<string, number>();
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  // встроенные (drawImage, fillRect…) приписываем вызывающему: видно, чей это холст
  const parent = new Map<number, number>();
  for (const n of profile.nodes as { id: number; children?: number[] }[]) for (const c of n.children ?? []) parent.set(c, n.id);
  for (let i = 0; i < profile.samples.length; i++) {
    const n = byId.get(profile.samples[i]!)!;
    const f = n.callFrame;
    let key = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`;
    if (!f.url) {
      const up = byId.get(parent.get(n.id) ?? -1);
      if (up) key += ` ← ${up.callFrame.functionName} ${up.callFrame.url.split('/').pop()}:${up.callFrame.lineNumber + 1}`;
    }
    self.set(key, (self.get(key) ?? 0) + (profile.timeDeltas[i] ?? 0) / 1000);
  }
  const rows = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25);
  for (const [k, v] of rows) console.log(v.toFixed(1).padStart(8), 'мс ', k);
} finally {
  await browser.close();
  await server.close();
}
