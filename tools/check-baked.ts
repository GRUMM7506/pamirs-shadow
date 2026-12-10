/** Сравнение пикселей каждого кадра/послеобразов/метаданных: PNG против исходных генераторов. */
import assert from 'node:assert/strict';
import { launch, startServer } from './browser';

const { server, url } = await startServer(5197);
const browser = await launch();
try {
  const samples: unknown[] = [];
  for (const mode of ['procedural', 'baked']) {
    const page = await browser.newPage();
    await page.goto(url + `?assets=${mode}&hd=1`);
    await page.waitForFunction(() => !!(window as unknown as { __dev?: unknown }).__dev);
    const sample = await page.evaluate(async () => {
      // Vite dev обслуживает эти модули; динамический импорт с переменной не попадает в сборку игры.
      const atlasPath = '/src/gfx/atlas.ts';
      const heroPath = '/src/gfx/hero.ts';
      const assetsPath = '/src/gfx/prebaked.ts';
      const A = await import(atlasPath) as typeof import('../src/gfx/atlas');
      const H = await import(heroPath) as typeof import('../src/gfx/hero');
      const P = await import(assetsPath) as typeof import('../src/gfx/prebaked');
      (window as unknown as { __loop: { stop(): void } }).__loop.stop();
      const atlas = A.getAtlas();
      const refs = new Map(atlas.frames);
      const result: Record<string, unknown> = {};
      const canvas = document.createElement('canvas');
      const g = canvas.getContext('2d', { willReadFrequently: true })!;
      const skins = ['courier', 'gold', 'lamb', 'hoodie', 'postman', 'star', 'courier'] as const;
      for (const [step, skin] of skins.entries()) {
        H.setHeroSkin(skin);
        const frames: Record<string, string> = {};
        const metas: Record<string, unknown> = {};
        for (const [name, f] of atlas.frames) {
          if (refs.get(name) !== f) throw new Error('Облик заменил объект кадра ' + name);
          canvas.width = (f.w + 1) * 4;
          canvas.height = f.h;
          g.imageSmoothingEnabled = false;
          for (let i = 0; i < 4; i++) {
            const flip = i % 2 === 1;
            const white = i >= 2 && (f.wx !== f.x || f.wy !== f.y);
            const ax = flip ? f.w - f.ax : f.ax;
            A.drawFrame(g, f, i * (f.w + 1) + ax, f.ay, flip, white);
          }
          frames[name] = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', g.getImageData(0, 0, canvas.width, canvas.height).data))).map((v) => v.toString(16).padStart(2, '0')).join('');
          const meta = H.heroMeta(f);
          if (meta) metas[name] = meta;
        }
        const tint = H.heroTint()!;
        const tintHash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', tint.canvas.getContext('2d')!.getImageData(0, 0, tint.canvas.width, tint.canvas.height).data))).map((v) => v.toString(16).padStart(2, '0')).join('');
        const positions = [...refs].filter(([, f]) => tint.pos.has(f)).map(([name, f]) => [name, tint.pos.get(f)]);
        result[`${step}:${skin}`] = { frames, metas, tintHash, positions, tintHeight: H.tintH, scarf: { ...H.SCARF } };
      }
      return { mode: P.assetStatus().mode, state: P.assetStatus().state, result };
    });
    assert.equal(sample.mode, mode, `Ожидался ${mode}; проверь свежесть npm run bake`);
    assert.equal(sample.state, 'ready');
    samples.push(sample.result);
    await page.close();
  }
  assert.deepEqual(samples[1], samples[0], 'PNG и генераторы должны давать те же пиксели и привязки во всех обликах');
  console.log('PNG = генераторы: все кадры, зеркала, белые вспышки, послеобразы и привязки; 6 обликов + возврат courier.');
} finally {
  await browser.close();
  await server.close();
}
