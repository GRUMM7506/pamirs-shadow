/** Реальная отрисовка пользовательских настроек без перезапуска сцены или загрузки сохранений. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { startServer } from './browser';

const { server, url } = await startServer(5197);
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const errors: string[] = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript({ content: 'globalThis.__name = (value) => value;' });
  await page.addInitScript(() => {
    // Чтение пикселей не должно переключать Canvas GPU→CPU между двумя половинами A/B.
    // WebGL2 остаётся настоящим; одинаковое CPU backing касается только 2D-эталонов.
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      const values = kind === '2d' ? [kind, { ...(args[0] as CanvasRenderingContext2DSettings | undefined), willReadFrequently: true }] : [kind, ...args];
      return Reflect.apply(getContext, this, values);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.route((u) => u.pathname === '/__graphics-effects', (route) => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Graphics effects check</title><script type="module" src="/@vite/client"></script>',
  }));
  await page.goto(url + '__graphics-effects?water=auto');
  const result = await page.evaluate(async () => {
    const gp = '/src/gfx/graphics.ts';
    const hp = '/src/gfx/hd.ts';
    const pp = '/src/gfx/post.ts';
    const lp = '/src/gfx/light.ts';
    const ap = '/src/gfx/atmos.ts';
    const bp = '/src/gfx/backgrounds.ts';
    const wp = '/src/gfx/water.ts';
    const gpuPath = '/src/gfx/water-gpu.ts';
    const tp = '/src/engine/tilemap.ts';
    const fp = '/src/gfx/bgfx.ts';
    const G = await import(gp) as typeof import('../src/gfx/graphics');
    const H = await import(hp) as typeof import('../src/gfx/hd');
    const P = await import(pp) as typeof import('../src/gfx/post');
    const L = await import(lp) as typeof import('../src/gfx/light');
    const A = await import(ap) as typeof import('../src/gfx/atmos');
    const B = await import(bp) as typeof import('../src/gfx/backgrounds');
    const W = await import(wp) as typeof import('../src/gfx/water');
    const GPU = await import(gpuPath) as typeof import('../src/gfx/water-gpu');
    const T = await import(tp) as typeof import('../src/engine/tilemap');
    const F = await import(fp) as typeof import('../src/gfx/bgfx');
    H.HD.s = 1;
    H.HD.lite = false;
    const options = G.defaultGraphics();
    const set = (patch: Partial<typeof options>, flashes = true): void => {
      Object.assign(options, patch);
      G.configureGraphics(5, options, flashes);
    };
    set({});
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    document.body.append(canvas);
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    const reset = (color = '#202030'): void => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = color;
      c.fillRect(0, 0, canvas.width, canvas.height);
    };
    const pixels = (image = canvas): Uint8ClampedArray => image.getContext('2d')!.getImageData(0, 0, image.width, image.height).data;
    const hash = (image = canvas): string => {
      let n = 2166136261;
      for (const byte of pixels(image)) n = Math.imul(n ^ byte, 16777619);
      return (n >>> 0).toString(16);
    };
    const check = (pass: boolean, message: string): void => { if (!pass) throw new Error(message); };
    const data: Record<string, unknown> = {};

    // При смене флагов оба пути post должны забыть прежнюю картинку. Выкл. возвращает исходник.
    const post = P.getPost();
    const gradeHashes: string[] = [];
    for (const mode of [3, 0, 1, 2, 3]) {
      set({ colorGrade: !!(mode & 1), vignette: !!(mode & 2) });
      reset('#ffffff');
      const before = hash();
      post.vignette(c, 'city');
      gradeHashes.push(hash());
      const lightGrade = post.lightGrade('city');
      check(mode === 0 ? lightGrade === null && before === hash() : lightGrade !== null, 'Post grade off / light map mismatch');
      if (mode === 1) {
        const p = pixels();
        const i = (135 * 480 + 240) * 4;
        check(p[0] === p[i] && p[1] === p[i + 1] && p[2] === p[i + 2], 'Color grade without vignette must be uniform');
      }
    }
    check(new Set(gradeHashes.slice(0, 4)).size === 4 && gradeHashes[0] === gradeHashes[4], 'Post flag combinations / round trip differ');
    data.gradeHashes = gradeHashes;

    const bloom: string[] = [];
    for (const level of [0, 1, 2] as const) {
      set({ bloom: level });
      reset('#000000');
      c.fillStyle = '#ffffff';
      c.fillRect(220, 112, 32, 32);
      post.bloom(c, 'city');
      bloom.push(hash());
    }
    check(new Set(bloom).size === 3, 'All bloom levels must affect pixels at HD1');
    data.bloomHd1 = bloom;

    const map = new T.Tilemap(30, 17);
    for (let y = 0; y < map.h; y++) map.data[y * map.w + 12] = T.T.FAKE;
    const lights = new L.LightLayer();
    lights.darkness = 0.8;
    lights.tint = '#102040';
    lights.begin();
    lights.add(170, 122, 100, '#ffe0a0', 0.7, 0, true);
    lights.add(250, 90, 36, '#e080f0', 0.8, 0, false, true, true);
    const glow: string[] = [];
    const maps: string[] = [];
    const mapPixels: Uint8ClampedArray[] = [];
    for (const level of [0, 2, 1, 0] as const) {
      set({ glow: level, shadows: 2 });
      reset('#b0a0a0');
      lights.render(c, 0, 0, 0, map);
      glow.push(hash());
      maps.push(hash(lights.canvas));
      mapPixels.push(pixels(lights.canvas));
    }
    const visibilityMaxDiff = mapPixels.map((p) => p.reduce((max, value, i) => Math.max(max, Math.abs(value - mapPixels[0]![i]!)), 0));
    check(visibilityMaxDiff.every((v) => v === 0), `Glow setting changed visibility map: ${visibilityMaxDiff.join(',')}`);
    check(new Set(glow.slice(0, 3)).size === 3 && glow[0] === glow[3], 'Previously baked static halos leaked after switching off');
    data.glow = { output: glow, visibility: maps, visibilityMaxDiff };
    const shadows: string[] = [];
    for (const level of [0, 1, 2] as const) {
      set({ shadows: level, glow: 0 });
      reset('#ffffff');
      lights.render(c, 0, 0, 0, map);
      shadows.push(hash());
      check(pixels()[(269 * 480 + 479) * 4]! < 200, 'Disabled shadows must not disable room darkness');
    }
    check(new Set(shadows).size === 3, 'Shadow quality levels must affect the occlusion contour');
    data.shadows = shadows;
    const sizes: number[] = [];
    for (const detail of [1, 2, 1] as const) {
      set({ lightDetail: detail });
      reset();
      lights.render(c, 0, 0, 0, map);
      sizes.push(lights.canvas.width);
    }
    check(sizes.join(',') === '242,482,242', 'Light map resolution did not follow runtime setting');
    data.lightWidths = sizes;

    const atmos = A.getAtmos('varzob');
    const fog: string[] = [];
    for (const detail of [0, 1, 2] as const) {
      set({ fog: detail });
      reset();
      const before = hash();
      A.drawFog(c, atmos, 17.25, 0, 250, 123.25);
      fog.push(hash());
      if (detail === 0) check(before === hash(), 'Fog off drew a layer');
    }
    check(new Set(fog).size === 3 && A.getAtmos('varzob') === atmos, 'Fog options rebuilt the atmosphere or did not change pixels');
    data.fog = fog;
    for (const kind of ['shafts', 'foreground'] as const) {
      const output: string[] = [];
      for (const enabled of [false, true, false]) {
        set({ [kind]: enabled });
        reset();
        const before = hash();
        if (kind === 'shafts') A.drawShafts(c, atmos, 'v_cross', 480, 0, 0, 100, 0.8);
        else A.drawForeground(c, atmos, 17.25, 0, 250, true, 123.25, 220, 230);
        output.push(hash());
        if (!enabled) check(before === hash(), `${kind} off drew a layer`);
      }
      check(output[0] !== output[1] && output[0] === output[2], `${kind} runtime toggle failed`);
      data[kind] = output;
    }

    // Погода и общая доступность вспышек должны влиять и на дальний фон, и на Atmos.
    let flashTime = 0;
    while (flashTime < 100_000 && F.weatherAt('city', flashTime).flash < 0.8) flashTime++;
    check(flashTime < 100_000, 'Weather fixture lacks a flash');
    const city = A.getAtmos('city');
    const storm = F.storm('city', '#c0a0ff', '#ffffff');
    const weather: string[] = [];
    for (const [level, flashes] of [[0, true], [2, false], [1, true], [2, true]] as const) {
      set({ weather: level }, flashes);
      reset();
      storm(c, flashTime, 0, 0, 0, 0);
      A.drawWeather(c, city, 0, flashTime, false);
      weather.push(hash());
    }
    check(weather[0] === weather[1] && new Set(weather).size === 3, 'Weather/fullscreen flash gates disagree');
    data.weather = weather;

    set({ weather: 2 }, true);
    const bg = B.getBackground('city');
    const backgrounds: string[] = [];
    for (const detail of [0, 1, 2] as const) {
      set({ background: detail });
      reset();
      B.drawBackground(c, bg, 120, 10, 300, true);
      backgrounds.push(hash());
    }
    check(new Set(backgrounds).size === 3 && B.getBackground('city') === bg, 'Background detail did not change pixels or rebuilt assets');
    set({ parallax: false });
    reset();
    B.drawBackground(c, bg, 0, 0, 300, true);
    const still = hash();
    reset();
    B.drawBackground(c, bg, 800, 200, 300, true);
    check(still === hash(), 'Disabled parallax still moved with camera');
    data.backgrounds = backgrounds;

    const wet = new T.Tilemap(30, 17);
    for (let y = 10; y < 17; y++) for (let x = 3; x < 27; x++) wet.data[y * 30 + x] = T.T.WATER;
    const liquids = new W.Liquids(wet, '#237894');
    const paintWater = (): void => {
      reset('#203040');
      for (let x = 0; x < 480; x += 20) {
        c.fillStyle = x % 40 === 0 ? '#ffd080' : '#f04880';
        c.fillRect(x, 110, 10, 50);
      }
      liquids.renderBack(c, 0, 0, 100);
      liquids.render(c, 0, 0, 100);
    };
    const reflection: string[] = [];
    for (const level of [0, 1, 2, 0] as const) {
      set({ reflections: level, caustics: false, waterWaves: false });
      paintWater();
      reflection.push(hash());
      if (level < 2) check(liquids.memoryStats().causticBytes === 0, 'Disabled caustics allocated a texture');
    }
    check(new Set(reflection.slice(0, 3)).size === 3 && reflection[0] === reflection[3], 'Reflections on HD1 or runtime off failed');
    check(liquids.memoryStats().reflectionBytes > 0, 'Live reflection at HD1 did not capture scene');
    data.reflectionsHd1 = reflection;
    set({ waterWaves: true });
    paintWater();
    check(hash() !== reflection[0], 'Wave toggle did not change surface');

    await GPU.prepareWaterGpu();
    check(GPU.waterGpuStatus().state === 'ready', 'WebGL2 did not warm for toggle regression');
    const draws: number[] = [];
    for (const enabled of [true, false, true]) {
      set({ caustics: enabled });
      paintWater();
      draws.push(GPU.waterGpuStatus().draws);
    }
    check(draws[0] === draws[1] && draws[2]! > draws[1]!, 'Caustics off did not skip GPU / on did not resume');
    data.caustics = { draws, backend: GPU.waterGpuStatus().backend };
    return data;
  });
  assert.deepEqual(errors, []);
  await mkdir('.cache/reports', { recursive: true });
  await writeFile('.cache/reports/graphics-effects-check.json', JSON.stringify(result, null, 2) + '\n');
  console.log('Graphics renderer switches: all real-canvas checks passed');
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
  await server.close();
}
