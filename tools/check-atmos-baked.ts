/** Пиксели и жизненный цикл offline Atmos. Не измеряет GPU time или FPS устройства. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import type { AtmosScale } from '../src/gfx/atmos-baked-format';
import type { ZoneId } from '../src/world/zones';
import { launch, startServer } from './browser';

type Harness = {
  A: typeof import('../src/gfx/atmos');
  P: typeof import('../src/gfx/atmos-prebaked');
  H: typeof import('../src/gfx/hd');
  Z: typeof import('../src/world/zones');
  C: typeof import('../src/config');
};
type Host = { __atmosCheck: Harness };
const zones: ZoneId[] = ['city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'tugai', 'asht', 'under'];
const { server, url } = await startServer(5196);
const browser = await launch();
const errors: string[] = [];

async function isolated(query: string, draft = false): Promise<Page> {
  const page = await browser.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  // tsx сохраняет имена вложенных функций через esbuild helper; evaluate переносит только тело функции.
  await page.addInitScript({ content: 'globalThis.__name = (value) => value;' });
  // Модули обслуживает настоящий Vite. Игра/звук/PWA не запускаются и не меняют кеш в середине проверки.
  await page.route((u) => u.pathname === '/__atmos-check', (route) => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Atmos parity check</title><script type="module" src="/@vite/client"></script>',
  }));
  if (draft) await page.addInitScript(() => localStorage.setItem('pamir_shadow_draft', JSON.stringify({
    format: 1, title: 'Atmos fixture', author: '', texts: {}, talks: {}, idle: {}, extra: [], cast: {}, rooms: {},
    values: { 'zone.varzob.fog': '#17a35c' },
  })));
  await page.goto(url + '__atmos-check?' + query);
  await page.evaluate(async () => {
    const packPath = '/src/mod/load.ts';
    (await import(packPath) as typeof import('../src/mod/load')).loadPack();
    const atmosPath = '/src/gfx/atmos.ts';
    const preparedPath = '/src/gfx/atmos-prebaked.ts';
    const hdPath = '/src/gfx/hd.ts';
    const zonePath = '/src/world/zones.ts';
    const configPath = '/src/config.ts';
    const [A, P, H, Z, C] = await Promise.all([import(atmosPath), import(preparedPath), import(hdPath), import(zonePath), import(configPath)]);
    (window as unknown as Host).__atmosCheck = { A, P, H, Z, C } as Harness;
  });
  return page;
}

async function capture(page: Page, zone: ZoneId, scale: AtmosScale) {
  return page.evaluate(async ({ zone, scale }) => {
    const { A, P, H, C } = (window as unknown as Host).__atmosCheck;
    H.HD.s = scale;
    const preparationStart = performance.now();
    await P.prepareAtmos(zone, scale);
    const prepareMs = performance.now() - preparationStart;
    const beforeLookup = A.peekAtmos(zone, scale);
    const lookupStart = performance.now();
    const atmosphere = A.getAtmos(zone);
    const getAtmosMs = performance.now() - lookupStart;
    const hash = async (canvas: HTMLCanvasElement): Promise<string> => {
      const bytes = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map((v) => v.toString(16).padStart(2, '0')).join('');
    };
    const layers: Record<string, { width: number; height: number; sha256: string } | null> = {};
    for (const slot of ['bottom', 'top', 'shaft', 'fog', 'blizzard'] as const) {
      const canvas = atmosphere[slot];
      layers[slot] = canvas ? { width: canvas.width, height: canvas.height, sha256: await hash(canvas) } : null;
    }
    const composited: Record<string, string> = {};
    // Силуэты, вырез вокруг героя, туман, лучи и погода: дробная камера, оба viewport и HD1/2/4.
    if (zone === 'varzob' || zone === 'pamir') for (const S of scale === 1 ? [1] : [2, 4]) {
      H.HD.s = S;
      const width = S === 1 ? 480 : 640;
      const height = S === 1 ? 270 : 360;
      C.setView(width, height);
      const canvas = document.createElement('canvas');
      canvas.width = width * S;
      canvas.height = height * S;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      ctx.fillStyle = '#142436';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(S, S);
      A.drawShafts(ctx, atmosphere, `${zone}:parity`, 960, 13.25, 7.5, 123.5, 0.6);
      A.drawFog(ctx, atmosphere, 137.25, 7.5, height - 24, 123.5);
      A.drawForeground(ctx, atmosphere, 137.25, 7.5, height - 24, true, 123.5, 220.25, height - 52.5);
      A.drawWeather(ctx, atmosphere, 137.25, 123.5, false);
      composited[`${S}:${width}x${height}`] = await hash(canvas);
    }
    H.HD.s = scale;
    return {
      pixels: { zone, scale, palette: atmosphere.palette, sway: atmosphere.sway, layers, composited },
      timing: { prepareMs, getAtmosMs },
      cacheWasPrepared: beforeLookup !== null && atmosphere === beforeLookup,
      status: P.atmosAssetStatus(),
    };
  }, { zone, scale });
}

async function race(kind: 'latest' | 'scale-only' | 'cancel' | 'fallback') {
  const page = await isolated('atmos=baked');
  const result = await page.evaluate(async (kind) => {
    const { A, P, H } = (window as unknown as Host).__atmosCheck;
    H.HD.s = 1;
    const original = window.fetch.bind(window);
    const requests: string[] = [];
    let release!: () => void;
    let reached!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const started = new Promise<void>((resolve) => { reached = resolve; });
    window.fetch = async (input, init) => {
      const target = String(input);
      requests.push(target);
      if (target.endsWith('/varzob-1.json')) {
        // Даже если внешний fetch проигнорировал AbortSignal и завершился позже новой заявки.
        const response = await original(input, { ...init, signal: undefined });
        reached();
        await gate;
        return response;
      }
      return original(input, init);
    };
    const old = P.prepareAtmos('varzob', 1);
    await started;
    const before = A.peekAtmos('varzob', 1);
    let live: ReturnType<typeof A.getAtmos> | null = null;
    let ignored = Promise.resolve();
    let latest = Promise.resolve();
    if (kind === 'latest') {
      H.HD.s = 2;
      ignored = P.prepareAtmos('pamir', 2);
      latest = P.prepareAtmos('lake', 2);
    } else if (kind === 'scale-only') H.HD.s = 2;
    else if (kind === 'cancel') P.cancelAtmosPreparation();
    else live = A.getAtmos('varzob');
    const heldRequests = [...requests];
    release();
    await Promise.all([old, ignored, latest]);
    window.fetch = original;
    return {
      beforeEmpty: before === null,
      heldRequests,
      requests,
      staleInstalled: A.peekAtmos('varzob', 1) !== null,
      skippedInstalled: A.peekAtmos('pamir', 2) !== null,
      latestScale: A.peekAtmos('lake', 2)?.k ?? null,
      livePreserved: live !== null && A.peekAtmos('varzob', 1) === live && A.getAtmos('varzob') === live,
      status: P.atmosAssetStatus(),
    };
  }, kind);
  await page.close();
  assert.equal(result.beforeEmpty, true, `${kind}: частичный набор не установлен`);
  assert.equal(result.heldRequests.length, 1, `${kind}: следующий набор не загружается до освобождения старого`);
  assert.equal(result.status.pendingBytes, 0);
  assert.equal(result.status.failCount, 0, `${kind}: отмена не считается повреждением файла`);
  if (kind === 'latest') {
    assert.equal(result.latestScale, 2);
    assert.equal(result.staleInstalled, false);
    assert.equal(result.skippedInstalled, false);
    assert.equal(result.requests.some((u) => u.endsWith('/pamir-2.json')), false);
    assert.equal(result.status.readyCount, 1);
    assert.equal(result.status.zone, 'lake');
    assert.ok(result.status.cancelCount >= 2);
  } else if (kind === 'fallback') {
    assert.equal(result.livePreserved, true, 'Готовый синхронный fallback остаётся у сцены и в кеше');
    assert.equal(result.status.readyCount, 0);
    assert.equal(result.status.reason, 'already-cached');
  } else {
    assert.equal(result.staleInstalled, false);
    assert.equal(result.status.readyCount, 0);
    assert.ok(result.status.cancelCount >= 1);
  }
  return { kind, ...result };
}

try {
  const samples: { mode: string; bundles: Awaited<ReturnType<typeof capture>>[] }[] = [];
  for (const mode of ['procedural', 'baked']) {
    const page = await isolated(`atmos=${mode}`);
    const bundles: Awaited<ReturnType<typeof capture>>[] = [];
    for (const scale of [1, 2] as const) for (const zone of zones) {
      const sample = await capture(page, zone, scale);
      assert.equal(sample.status.selectedMode, mode);
      assert.equal(sample.status.state, mode === 'baked' ? 'ready' : 'disabled', `${mode}/${zone}/${scale}: ${sample.status.reason}`);
      assert.equal(sample.status.failCount, 0);
      assert.equal(sample.cacheWasPrepared, mode === 'baked', `${mode}/${zone}/${scale}: lookup использует подготовленный набор`);
      bundles.push(sample);
    }
    samples.push({ mode, bundles });
    await page.close();
  }
  assert.deepEqual(samples[1]!.bundles.map((s) => s.pixels), samples[0]!.bundles.map((s) => s.pixels), 'PNG должны совпасть с исходными слоями и их композицией');

  const races = [];
  for (const kind of ['latest', 'scale-only', 'cancel', 'fallback'] as const) races.push(await race(kind));

  const palettePage = await isolated('atmos=baked');
  const paletteFallback = await palettePage.evaluate(async () => {
    const { A, P, Z, H } = (window as unknown as Host).__atmosCheck;
    H.HD.s = 1;
    Z.ZONES.varzob.darkTint = '#abcdef';
    await P.prepareAtmos('varzob', 1);
    const emptyBeforeFallback = A.peekAtmos('varzob', 1) === null;
    const a = A.getAtmos('varzob');
    return { status: P.atmosAssetStatus(), emptyBeforeFallback, palette: a.palette };
  });
  assert.equal(paletteFallback.status.state, 'fallback');
  assert.equal(paletteFallback.status.readyCount, 0);
  assert.equal(paletteFallback.emptyBeforeFallback, true);
  assert.ok(paletteFallback.palette.startsWith('#abcdef|'));
  await palettePage.close();

  const packs = [];
  for (const pack of ['draft', 'off']) {
    const page = await isolated(`atmos=baked&pack=${pack}`, pack === 'draft');
    let assetRequests = 0;
    page.on('request', (request) => { if (request.url().includes('/generated/atmos/')) assetRequests++; });
    const result = await page.evaluate(async () => {
      const { A, P, H, Z } = (window as unknown as Host).__atmosCheck;
      H.HD.s = 1;
      await P.prepareAtmos('varzob', 1);
      const a = A.getAtmos('varzob');
      return { status: P.atmosAssetStatus(), palette: a.palette, fog: Z.ZONES.varzob.fog };
    });
    assert.equal(assetRequests, 0);
    assert.equal(result.status.selectedMode, 'procedural');
    assert.equal(result.status.state, 'disabled');
    assert.equal(result.status.reason, 'development-pack');
    if (pack === 'draft') {
      assert.equal(result.fog, '#17a35c');
      assert.ok(result.palette.endsWith('|#17a35c'));
    }
    packs.push({ pack, ...result });
    await page.close();
  }
  assert.deepEqual(errors, []);

  const summary = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    return { count: values.length, totalMs: values.reduce((sum, n) => sum + n, 0), p50Ms: sorted[Math.floor(sorted.length * 0.5)]!, p95Ms: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]! };
  };
  const report = {
    capturedAt: new Date().toISOString(), browser: browser.version(),
    checks: { bundles: 20, compositedFrames: 6, scales: [1, 2, 4], views: [[480, 270], [640, 360]], exactPixels: true, races: races.length },
    notes: [
      '20 наборов = 10 зон × два bakeScale. HD3/4 используют слои bakeScale2.',
      'Шесть композиций включают силуэты, вырез вокруг героя, туман, лучи и погоду; это проверка Atmos, не всего игрового кадра.',
      'getAtmosMs — синхронное время генерации/поиска. prepareMs отдельно включает сеть, проверку PNG и decode; прогрев перенесён, не исчез.',
      'Один прогон Chromium служит проверкой механизма, не прогнозом FPS или GPU time на устройстве пользователя.',
    ],
    timing: samples.map(({ mode, bundles }) => ({ mode, getAtmos: summary(bundles.map((s) => s.timing.getAtmosMs)), prepare: summary(bundles.map((s) => s.timing.prepareMs)) })),
    samples, races, paletteFallback, packs,
  };
  await mkdir('.cache/reports', { recursive: true });
  await writeFile('.cache/reports/atmos-baked-check.json', JSON.stringify(report, null, 2) + '\n');
  console.log('Atmos: 20 наборов и 6 композиций совпадают пиксель в пиксель; отмена, смена масштаба, fallback и DEV pack проверены.');
  console.log(JSON.stringify(report.timing, null, 2));
  console.log('Отчёт: .cache/reports/atmos-baked-check.json');
} finally {
  await browser.close();
  await server.close();
}
