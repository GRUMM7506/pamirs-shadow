import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { BakedAtmosManifest } from '../src/gfx/atmos-baked-format';

type Runtime = { __dev: DevApi; __loop: Loop };
type DecodeProbe = { headers: Promise<{ width: number; height: number }>[] };
const query = 'room=c_roof&hd=1&perf=1&water=canvas';

async function ready(page: Page, params = query + '&atmos=baked') {
  await page.goto('/?' + params);
  await page.waitForFunction(() => !!(window as unknown as Partial<Runtime>).__loop, null, { timeout: 25_000 });
  return page.evaluate(() => {
    const w = window as unknown as Runtime;
    w.__loop.stop();
    return w.__dev.renderStats().atmosphereAssets;
  });
}

async function pixels(page: Page) {
  return page.evaluate(async () => {
    const a = (window as unknown as Runtime).__dev.play()!.atmos;
    const layers: Record<string, { width: number; height: number; hash: string; cpu: boolean | undefined } | null> = {};
    for (const slot of ['bottom', 'top', 'shaft', 'fog', 'blizzard'] as const) {
      const image = a[slot];
      if (!image) { layers[slot] = null; continue; }
      const ctx = image.getContext('2d')!;
      const data = ctx.getImageData(0, 0, image.width, image.height).data;
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data))).map((n) => n.toString(16).padStart(2, '0')).join('');
      layers[slot] = { width: image.width, height: image.height, hash, cpu: ctx.getContextAttributes?.().willReadFrequently };
    }
    return { zone: a.zid, scale: a.k, palette: a.palette, sway: a.sway, layers };
  });
}

test.describe('offline Atmos: production loader', () => {
  test.use({ serviceWorkers: 'block' });

  test('задержанный манифест атмосферы не блокирует титульный экран и игровой цикл', async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    let requested = false;
    await page.route('**/generated/atmos/city-1.json', async (route) => {
      requested = true;
      await held;
      await route.continue();
    });
    try {
      await page.goto('/?atmos=baked&hd=1&perf=1&water=canvas', { waitUntil: 'domcontentloaded' });
      await expect.poll(() => requested).toBe(true);
      // Меньше 12-секундного loader timeout: показ титула не может быть следствием timeout fallback.
      await page.waitForFunction(() => {
        const w = window as unknown as Partial<Runtime>;
        return !!w.__loop && w.__dev!.renderStats().timing.work.frames > 0;
      }, null, { timeout: 5_000 });
      const heldStatus = await page.evaluate(() => (window as unknown as Runtime).__dev.renderStats());
      expect(heldStatus.scene).toBe('Title');
      expect(heldStatus.atmosphereAssets.state).toBe('loading');
      expect(heldStatus.atmosphereAssets.readyCount).toBe(0);
      release();
      await page.waitForFunction(() => (window as unknown as Runtime).__dev.renderStats().atmosphereAssets.readyCount === 1);
    } finally {
      release();
    }
  });

  test('готовая сборка использует PNG; procedural и production pack соблюдают свои режимы', async ({ page }) => {
    let requests = 0;
    page.on('request', (r) => { if (r.url().includes('/generated/atmos/')) requests++; });
    const baked = await ready(page, query);
    expect(baked.selectedMode).toBe('baked');
    expect(baked.readyCount).toBe(1);
    expect(baked.failCount).toBe(0);
    expect(baked.pendingBytes).toBe(0);
    const bakedPixels = await pixels(page);
    for (const layer of Object.values(bakedPixels.layers)) if (layer) expect(layer.cpu).toBe(true);
    const beforeProcedural = requests;
    const procedural = await ready(page, query + '&atmos=procedural');
    expect(procedural.selectedMode).toBe('procedural');
    expect(procedural.readyCount).toBe(0);
    expect(requests).toBe(beforeProcedural);
    expect(await pixels(page)).toEqual(bakedPixels);
    // В опубликованной игре pack=draft не активирует dev-черновики и не отключает shipped PNG.
    const shipped = await ready(page, query + '&atmos=baked&pack=draft');
    expect(shipped.selectedMode).toBe('baked');
    expect(shipped.readyCount).toBe(1);
    expect(shipped.failCount).toBe(0);
    expect(await pixels(page)).toEqual(bakedPixels);
  });

  test('соседняя зона подготовлена до перехода и принимается без синхронной генерации', async ({ page }) => {
    await ready(page, 'room=c_antenna&hd=1&perf=1&water=canvas&atmos=baked');
    await page.waitForFunction(() => {
      const status = (window as unknown as Runtime).__dev.renderStats().atmosphereAssets;
      return status.zone === 'varzob' && status.readyCount === 2 && status.state === 'ready';
    });
    const result = await page.evaluate(() => {
      const dev = (window as unknown as Runtime).__dev;
      const cache = () => dev.renderStats().caches.caches.find((s) => s.name === 'atmosphere')!;
      const before = cache();
      const readyBefore = dev.renderStats().atmosphereAssets.readyCount;
      dev.tp('v_foot');
      return { before, after: cache(), readyBefore, status: dev.renderStats().atmosphereAssets, zone: dev.play()!.atmos.zid };
    });
    expect(result.zone).toBe('varzob');
    expect(result.after.hits).toBe(result.before.hits + 1);
    expect(result.after.misses).toBe(result.before.misses);
    expect(result.status.readyCount).toBe(result.readyBefore);
    expect(result.after.bytes).toBeLessThanOrEqual(result.after.budgetBytes);
  });

  for (const fault of ['missing', 'corrupt', 'revision'] as const) {
    test(`${fault}: ошибочный пакет оставляет целую процедурную атмосферу`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await ready(page, query + '&atmos=procedural');
      const expected = await pixels(page);
      let top = '';
      let pngRequests = 0;
      let rejected = false;
      await page.route('**/generated/atmos/city-1.json', async (route) => {
        const response = await route.fetch();
        const data = await response.json() as BakedAtmosManifest;
        top = data.images.top.file;
        await route.fulfill({ response, json: fault === 'revision' ? { ...data, revision: 'fedcba9876543210fedc' } : data });
      });
      await page.route('**/generated/atmos/*.png', async (route) => {
        pngRequests++;
        if (!route.request().url().endsWith('/' + top)) { await route.continue(); return; }
        rejected = true;
        if (fault === 'missing') { await route.abort(); return; }
        const response = await route.fetch();
        const broken = Buffer.from(await response.body());
        // Сохраняем длину, PNG signature и IHDR dimensions: ошибка обнаруживается настоящим decode.
        broken.fill(0, 24);
        await route.fulfill({ response, body: broken });
      });
      const status = await ready(page);
      expect(status.selectedMode).toBe('baked');
      expect(status.failCount).toBe(1);
      expect(status.readyCount).toBe(0);
      expect(status.pendingBytes).toBe(0);
      expect(await pixels(page)).toEqual(expected);
      expect(errors).toEqual([]);
      if (fault === 'revision') expect(pngRequests).toBe(0);
      else {
        expect(rejected).toBe(true);
        expect(pngRequests).toBe(2); // bottom уже прошёл, top сломан; частичный набор не устанавливается.
      }
    });
  }

  test('PNG с подменённым огромным IHDR не передаётся декодеру', async ({ page }) => {
    await page.addInitScript(() => {
      const probe: DecodeProbe = { headers: [] };
      (window as unknown as { __atmosDecodeProbe: DecodeProbe }).__atmosDecodeProbe = probe;
      const original = URL.createObjectURL;
      URL.createObjectURL = (value) => {
        if (value instanceof Blob && value.type === 'image/png') probe.headers.push(value.slice(0, 24).arrayBuffer().then((data) => {
          const h = new DataView(data);
          return { width: h.getUint32(16), height: h.getUint32(20) };
        }));
        return original.call(URL, value);
      };
    });
    let bottom = '';
    let changed = false;
    await page.route('**/generated/atmos/city-1.json', async (route) => {
      const response = await route.fetch();
      const data = await response.json() as BakedAtmosManifest;
      bottom = data.images.bottom.file;
      await route.fulfill({ response });
    });
    await page.route('**/generated/atmos/*.png', async (route) => {
      if (!route.request().url().endsWith('/' + bottom)) { await route.continue(); return; }
      const response = await route.fetch();
      const bytes = Buffer.from(await response.body());
      bytes.writeUInt32BE(65536, 16);
      changed = true;
      await route.fulfill({ response, body: bytes });
    });
    const status = await ready(page);
    expect(changed).toBe(true);
    expect(status.readyCount).toBe(0);
    expect(status.failCount).toBe(1);
    expect(status.pendingBytes).toBe(0);
    const decoded = await page.evaluate(() => Promise.all((window as unknown as { __atmosDecodeProbe: DecodeProbe }).__atmosDecodeProbe.headers));
    expect(decoded.length).toBeGreaterThan(0); // probe действительно видел обычные sprite PNG.
    expect(decoded.some((image) => image.width >= 65536 || image.height >= 65536)).toBe(false);
    expect((await pixels(page)).layers.bottom!.width).toBe(960);
  });
});

test('PWA хранит все 20 манифестов и PNG Atmos и открывает другую зону офлайн', async ({ page, context }) => {
  expect((await ready(page)).readyCount).toBe(1);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  try {
    const bundles = await page.evaluate(async () => {
      const zones = ['city', 'varzob', 'lake', 'ruins', 'caves', 'pamir', 'hisor', 'tugai', 'asht', 'under'];
      const images = new Set<string>();
      let manifests = 0;
      for (const scale of [1, 2]) for (const zone of zones) {
        const response = await fetch(`generated/atmos/${zone}-${scale}.json`);
        if (!response.ok) throw new Error(`Offline Atmos: ${zone}/${scale}`);
        const manifest = await response.json() as BakedAtmosManifest;
        if (manifest.zone !== zone || manifest.scale !== scale) throw new Error('Offline manifest mismatch');
        manifests++;
        for (const image of Object.values(manifest.images)) if (image) images.add(image.file);
      }
      for (const file of images) {
        const response = await fetch('generated/atmos/' + file);
        if (!response.ok || !(response.headers.get('content-type') ?? '').includes('image/png')) throw new Error('Offline PNG: ' + file);
        const bytes = await response.arrayBuffer();
        if (new DataView(bytes).getUint32(0) !== 0x89504e47) throw new Error('Offline PNG signature: ' + file);
      }
      return { manifests, images: images.size };
    });
    expect(bundles.manifests).toBe(20);
    expect(bundles.images).toBeGreaterThan(20);
    const offline = await ready(page, 'room=p_ice&hd=2&perf=1&water=canvas&atmos=baked');
    expect(offline.selectedMode).toBe('baked');
    expect(offline.readyCount).toBeGreaterThanOrEqual(2);
    expect(offline.failCount).toBe(0);
    const active = await pixels(page);
    expect(active.zone).toBe('pamir');
    expect(active.scale).toBe(2);
    expect(active.layers.blizzard).not.toBeNull();
  } finally {
    await context.setOffline(false);
  }
});
