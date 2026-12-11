/**
 * CHROME_PATH=… node --import tsx tools/bench-canvas-retention.ts
 * После сборки мусора считает размеры ещё достижимых canvas (RGBA, 4 байта на
 * пиксель). Это оценка объёма растров, не RSS браузера или память видеокарты.
 */
import { launch, newPage, startServer } from './browser';
const { server, url } = await startServer(5221);
const browser = await launch();
try {
  const page = await newPage(browser);
  const cdp = await page.context().newCDPSession(page);
  await page.addInitScript(() => {
    const native = document.createElement;
    const canvases: { ref: WeakRef<HTMLCanvasElement>; site: string }[] = [];
    Object.assign(globalThis, { watchedCanvases: canvases });
    document.createElement = function (name: string, opts?: ElementCreationOptions) {
      const el = native.call(this, name, opts);
      if (name === 'canvas') {
        const site =
          new Error().stack
            ?.split('\n')
            .slice(2, 4)
            .at(-1)
            ?.trim()
            .replace(/https?:.*\//, '') ?? '?';
        canvases.push({ ref: new WeakRef(el as HTMLCanvasElement), site });
      }
      return el;
    };
  });
  await page.goto(url + '?room=c_teahouse&ab=all&hd=2');
  await page.waitForFunction('!!window.__dev?.play()');
  await page.evaluate('__loop.stop(); __dev.play().slot=-1');
  const measure = async (label: string) => {
    await cdp.send('HeapProfiler.collectGarbage');
    await page.waitForTimeout(300);
    const r = await page.evaluate(`(() => {
      const active = watchedCanvases.map(o => ({el:o.ref.deref(),site:o.site})).filter(o => o.el);
      const groups = {};
      for (const {el,site} of active) groups[site]=(groups[site]??0)+el.width*el.height*4/1048576;
      return {n:active.length,mib:Object.values(groups).reduce((s,v)=>s+v,0),top:Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,12)};
    })()`);
    console.log(JSON.stringify({ label, ...(r as object) }));
  };
  for (const [i, room] of [
    'p_glacier',
    'c_teahouse',
    'v_foot',
    'l_pier',
    'r_court',
    'k_bats',
    'p_glacier',
    'h_gate',
    't_cordon',
    'a_fold',
    'c_teahouse',
    'p_glacier',
  ].entries()) {
    await page.evaluate((r) => {
      const w = globalThis as unknown as {
        __dev: { rooms(): string[]; tp(id: string): void; drive(a: [string, number][]): void };
        __game: { render(a: number): void };
      };
      if (w.__dev.rooms().includes(r)) {
        w.__dev.tp(r);
        w.__dev.drive([['', 1]]);
        w.__game.render(0);
      }
    }, room);
    if ([0, 2, 5, 11].includes(i)) await measure(room + ' #' + i);
  }
} finally {
  await browser.close();
  await server.close();
}
