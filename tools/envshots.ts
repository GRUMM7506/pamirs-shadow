/**
 * Скриншоты комнат без баннера и тостов, для работы над стенами и средним планом:
 * tsx tools/envshots.ts c_roof v_falls:20,10 ...  (комната[:тайл x,y]) → shots/env/<комната>.png
 * Ключ --dir=имя кладёт снимки в shots/<имя>/, --big — крупный план (4×) вокруг героя, --time — время входа в комнаты.
 */
import { mkdirSync } from 'node:fs';
import { launch, newPage, startServer } from './browser';

const args = process.argv.slice(2);
const dirArg = args.find((a) => a.startsWith('--dir='));
const dir = `shots/${dirArg ? dirArg.slice(6) : 'env'}`;
const ids = args.filter((a) => !a.startsWith('--'));
mkdirSync(dir, { recursive: true });
const { server, url } = await startServer();
const browser = await launch();
try {
  // --big: окно 1920×1080 (масштаб 4×) и снимок центральной четверти — крупный план вокруг героя
  const big = args.includes('--big');
  const page = await newPage(browser, big ? 1920 : 960, big ? 1080 : 540);
  await page.goto(url + '?ab=all');
  await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev, null, { timeout: 30000 });
  if (args.includes('--time')) {
    // время входа в каждую комнату (разбор, план, запечка слоёв), мс
    const res = (await page.evaluate(`(() => { const out = []; for (const id of __dev.rooms()) { __dev.tp(id); const t0 = performance.now(); __dev.tp(id); out.push([id, performance.now() - t0]); } return out; })()`)) as [string, number][];
    res.sort((a, b) => b[1] - a[1]);
    const sum = res.reduce((s, r) => s + r[1], 0);
    console.log(`среднее ${(sum / res.length).toFixed(1)} мс; тяжёлые: ` + res.slice(0, 8).map((r) => `${r[0]} ${r[1].toFixed(1)}`).join(', '));
  }
  for (const spec of ids) {
    // комната@Класс — встать рядом с первой сущностью этого класса (Lever, Gate, SavePoint…)
    if (spec.includes('@')) {
      // комната@Класс+сдвиг! — встать в «сдвиг» тайлов правее; «!» — открыть её (сундучок рассыпает монеты)
      const [room, clsOff] = spec.split('@');
      const [cls, off] = clsOff!.replace('!', '').split('+');
      const act = clsOff!.endsWith('!');
      await page.evaluate(`(() => { __dev.tp('${room}'); const p = __dev.play(); const e = p.ents.find((e) => e.constructor.name === '${cls}');
        if (e) { const tx = Math.floor((e.x + e.w / 2) / 16) + ${off ?? 2}; const ty = Math.floor((e.y + e.h - 1) / 16); __dev.tp('${room}', tx, ty); if (${act}) { const q = __dev.play(); q.ents.find((e) => e.constructor.name === '${cls}')?.open?.(q); } } })()`);
    }
    const [id, at] = spec.split('@')[0]!.split(':');
    const [tx, ty] = at ? at.split(',').map(Number) : [undefined, undefined];
    await page.evaluate(
      ([r, x, y, keep]) => {
        const w = window as unknown as { __dev: { tp(id: string, tx?: number, ty?: number): void; play(): { banner: unknown; toast: unknown } } };
        if (keep) {
          /* уже на месте */
        } else if (x !== undefined && x !== null) w.__dev.tp(r as string, x as number, y as number);
        else w.__dev.tp(r as string);
        const p = w.__dev.play();
        p.banner = null;
        p.toast = null;
      },
      [id, tx ?? null, ty ?? null, spec.includes('@')] as const,
    );
    await page.waitForTimeout(1100);
    await page.evaluate(() => {
      const p = (window as unknown as { __dev: { play(): { banner: unknown; toast: unknown } } }).__dev.play();
      p.banner = null;
      p.toast = null;
    });
    await page.waitForTimeout(60);
    const path = `${dir}/${spec.replace(/[:,@!+]/g, '_')}${big ? '_big' : ''}.png`;
    if (big) {
      // экранные координаты героя → окно 240×135 логических пикселей вокруг него
      const [sx, sy] = (await page.evaluate(`(() => { const p = __dev.play(); return [p.player.cx - p.cam.x, p.player.cy - p.cam.y]; })()`)) as [number, number];
      const cx = Math.max(0, Math.min(1920 - 960, Math.round(sx * 4 - 480)));
      const cy = Math.max(0, Math.min(1080 - 540, Math.round(sy * 4 - 300)));
      await page.screenshot({ path, clip: { x: cx, y: cy, width: 960, height: 540 } });
    }
    else await page.locator('#game').screenshot({ path });
    console.log('saved', spec);
  }
} finally {
  await browser.close();
  await server.close();
}
