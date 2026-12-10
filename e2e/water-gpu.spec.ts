import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Game } from '../src/game/game';
import type { Loop } from '../src/engine/loop';

type Probe = {
  gl: WebGL2RenderingContext | null;
  loss: WEBGL_lose_context | null;
  uploads: number;
  queries: number;
};
type W = { __dev: DevApi; __game: Game; __loop: Loop; __waterProbe: Probe };
type LiquidProbe = {
  rows: number[][];
  glints: number[][];
  caustic: HTMLCanvasElement | null;
  causticK: number;
  caustics(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void;
};

// Действительный shader compile/draw в воспроизводимом WebGL2. Производительность
// SwiftShader эти тесты не используют как прогноз для видеокарты пользователя.
test.use({
  serviceWorkers: 'block',
  launchOptions: {
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-gpu-rasterization'],
  },
});

async function open(page: Page, query: string, block = false): Promise<void> {
  await page.addInitScript((blocked) => {
    if ((window as unknown as W).__waterProbe) return;
    const probe: Probe = { gl: null, loss: null, uploads: 0, queries: 0 };
    (window as unknown as W).__waterProbe = probe;
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      if (kind === 'webgl2' && blocked) return null;
      const result = Reflect.apply(original, this, [kind, ...args]);
      if (kind === 'webgl2' && result && !probe.gl) {
        const gl = result as WebGL2RenderingContext;
        probe.gl = gl;
        const upload = gl.texImage2D;
        gl.texImage2D = ((...values: unknown[]) => {
          probe.uploads++;
          return Reflect.apply(upload, gl, values);
        }) as typeof gl.texImage2D;
        for (const name of ['getError', 'getParameter'] as const) {
          const query = gl[name];
          gl[name] = ((...values: unknown[]) => {
            probe.queries++;
            return Reflect.apply(query, gl, values);
          }) as typeof gl.getParameter & typeof gl.getError;
        }
      }
      return result;
    } as typeof HTMLCanvasElement.prototype.getContext;
  }, block);
  await page.goto('/?room=l_shore&ab=all&' + query);
  await page.waitForFunction(() => !!(window as unknown as W).__dev);
  await page.evaluate(() => (window as unknown as W).__loop.stop());
}

test('шейдер прогревается до игры, статическая плитка не загружается снова в горячем кадре', async ({ page }) => {
  await open(page, 'water=auto&hd=4');
  const result = await page.evaluate(() => {
    const w = window as unknown as W;
    w.__game.render(1);
    const before = { ...w.__waterProbe, gl: null, status: w.__dev.renderStats().waterGpu };
    for (let i = 0; i < 5; i++) w.__game.render(1);
    return { before, after: { uploads: w.__waterProbe.uploads, queries: w.__waterProbe.queries, status: w.__dev.renderStats().waterGpu }, error: w.__waterProbe.gl!.getError() };
  });
  expect(result.before.status.state).toBe('ready');
  expect(result.before.status.backend).toBe('webgl2');
  expect(result.before.status.shaders.compiled).toBe(2);
  expect(result.before.status.renderer).toBeTruthy();
  expect(result.before.status.textureBytes).toBe(96 * 96 * 4);
  expect(result.after.status.draws).toBeGreaterThan(result.before.status.draws);
  expect(result.after.uploads).toBe(result.before.uploads);
  expect(result.after.queries).toBe(result.before.queries);
  expect(result.error).toBe(0);
});

test('GPU сохраняет рисунок, глубину, берега и движение каустики на 1×, 2× и 4×', async ({ page }) => {
  for (const scale of [1, 2, 4]) {
    await open(page, `water=auto&hd=${scale}`);
    const samples = await page.evaluate((S) => {
      const w = window as unknown as W;
      const liquid = w.__dev.play()!.liquids as unknown as LiquidProbe;
      const rows = [[], [0, 160, 0], [0, 64, 16, 80, 160, 16], [0, 160, 32], [0, 48, 48, 112, 160, 48], [16, 144, 64], []];
      const k = Math.min(2, S);
      const n = 48 * k;
      const source = document.createElement('canvas');
      source.width = source.height = n;
      const g = source.getContext('2d', { willReadFrequently: true })!;
      const pixels = g.createImageData(n, n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4;
        pixels.data[i] = 110;
        pixels.data[i + 1] = 220;
        pixels.data[i + 2] = 255;
        pixels.data[i + 3] = Math.round((0.5 + 0.5 * Math.sin(x * 0.47) * Math.cos(y * 0.13)) * 255);
      }
      g.putImageData(pixels, 0, 0);
      liquid.rows = rows;
      liquid.glints = rows.map(() => []);
      liquid.caustic = source;
      liquid.causticK = k;
      const out = [];
      for (const time of [0, 1, 123.25]) for (const camera of [0, 13.25]) {
        const cpu = document.createElement('canvas');
        const gpu = document.createElement('canvas');
        cpu.width = gpu.width = 160 * S;
        cpu.height = gpu.height = 112 * S;
        const a = cpu.getContext('2d', { willReadFrequently: true })!;
        const b = gpu.getContext('2d', { willReadFrequently: true })!;
        a.imageSmoothingEnabled = b.imageSmoothingEnabled = false;
        a.fillStyle = b.fillStyle = '#143040';
        a.fillRect(0, 0, cpu.width, cpu.height);
        b.fillRect(0, 0, gpu.width, gpu.height);
        a.scale(S, S);
        b.scale(S, S);
        // Старый CanvasPattern — только эталон на CPU canvas, основной экран не затронут.
        const pattern = a.createPattern(source, 'repeat')!;
        a.fillStyle = pattern;
        a.globalCompositeOperation = 'lighter';
        for (let layer = 0; layer < (S < 2 ? 1 : 2); layer++) {
          pattern.setTransform(new DOMMatrix([(1 / k) * (layer ? 1.3 : 1), 0, 0, (1 / k) * (layer ? 0.8 : 1), -camera + (layer ? -time * 0.11 : time * 0.07) + layer * 17, -camera + (layer ? time * 0.05 : -time * 0.03)]));
          for (let r = Math.max(0, Math.floor(camera / 16)); r < rows.length; r++) {
            const row = rows[r]!;
            for (let j = 0; j < row.length; j += 3) {
              const x0 = Math.max(row[j]!, camera - 1);
              const x1 = row[j + 1]!;
              const depth = row[j + 2]!;
              const top = depth === 0 ? 3 : 0;
              a.globalAlpha = 0.05 * Math.max(0.4, 1 - depth / 260);
              if (x1 > x0) a.fillRect(x0 - camera, r * 16 - camera + top, x1 - x0, 16 - top);
            }
          }
        }
        const before = w.__dev.renderStats().waterGpu.draws;
        b.globalAlpha = 0.75;
        liquid.caustics(b, camera, camera, time);
        const aa = a.getImageData(0, 0, cpu.width, cpu.height).data;
        const bb = b.getImageData(0, 0, gpu.width, gpu.height).data;
        let max = 0;
        let total = 0;
        let changed = 0;
        for (let i = 0; i < aa.length; i++) {
          const delta = Math.abs(aa[i]! - bb[i]!);
          max = Math.max(max, delta);
          total += delta;
          if (bb[i] !== (i % 4 === 0 ? 20 : i % 4 === 1 ? 48 : i % 4 === 2 ? 64 : 255)) changed++;
        }
        out.push({ S, time, camera, max, mean: total / aa.length, changed, drew: w.__dev.renderStats().waterGpu.draws > before });
      }
      return out;
    }, scale);
    for (const sample of samples) {
      expect(sample.drew, JSON.stringify(sample)).toBe(true);
      // Один fused shader округляет 8-bit alpha один раз; Canvas — после каждого слоя.
      // На точной границе texel разные nearest-sampler могут выбрать соседний образец.
      expect(sample.max, JSON.stringify(sample)).toBeLessThanOrEqual(4);
      expect(sample.mean, JSON.stringify(sample)).toBeLessThan(0.25);
      expect(sample.changed).toBeGreaterThan(1000);
    }
  }
});

test('потеря WebGL включает Canvas; восстановление пересобирает шейдер и загружает плитку', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page, 'water=auto&hd=4');
  await page.evaluate(() => {
    const probe = (window as unknown as W).__waterProbe;
    probe.loss = probe.gl!.getExtension('WEBGL_lose_context');
    probe.loss!.loseContext();
  });
  await page.waitForFunction(() => (window as unknown as W).__dev.renderStats().waterGpu.state === 'lost');
  const lost = await page.evaluate(() => {
    const w = window as unknown as W;
    const before = w.__dev.renderStats().waterGpu.draws;
    w.__game.render(1);
    return { before, status: w.__dev.renderStats().waterGpu };
  });
  expect(lost.status.backend).toBe('canvas');
  expect(lost.status.active).toBe(false);
  expect(lost.status.draws).toBe(lost.before);
  expect(lost.status.losses).toBe(1);
  await page.evaluate(() => (window as unknown as W).__waterProbe.loss!.restoreContext());
  await page.waitForFunction(() => (window as unknown as W).__dev.renderStats().waterGpu.state === 'ready');
  const restored = await page.evaluate(() => {
    const w = window as unknown as W;
    w.__game.render(1);
    return { status: w.__dev.renderStats().waterGpu, error: w.__waterProbe.gl!.getError() };
  });
  expect(restored.status.backend).toBe('webgl2');
  expect(restored.status.shaders.compiled).toBe(2);
  expect(restored.status.restores).toBe(1);
  expect(restored.status.textureBytes).toBe(96 * 96 * 4);
  expect(restored.status.draws).toBeGreaterThan(lost.before);
  expect(restored.error).toBe(0);
  expect(errors).toEqual([]);
});

test('потеря контекста во время прогрева не позволяет старому await удалить новые ресурсы', async ({ page }) => {
  await page.addInitScript(() => {
    const race = { stalePolls: 0, held: false, restored: false };
    (window as unknown as { __warmRace: typeof race }).__warmRace = race;
    const timer = window.setTimeout.bind(window);
    let holdNext = false;
    let release: (() => void) | null = null;
    window.setTimeout = ((callback: TimerHandler, delay?: number, ...args: unknown[]) => {
      if (holdNext && delay === 16 && typeof callback === 'function') {
        holdNext = false;
        race.held = true;
        release = () => Reflect.apply(callback, window, args);
        return 0;
      }
      return timer(callback, delay, ...args);
    }) as typeof window.setTimeout;
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      const result = Reflect.apply(get, this, [kind, ...args]);
      if (kind === 'webgl2' && result) {
        const gl = result as WebGL2RenderingContext;
        const wait = gl.clientWaitSync.bind(gl);
        let first: WebGLSync | null = null;
        gl.clientWaitSync = (sync, flags, timeout) => {
          if (sync === first) race.stalePolls++;
          if (!first) {
            first = sync;
            const loss = gl.getExtension('WEBGL_lose_context')!;
            holdNext = true;
            // Старый warm продолжится только после запуска нового warm при restore.
            this.addEventListener('webglcontextlost', () => { timer(() => loss.restoreContext(), 0); }, { once: true });
            this.addEventListener('webglcontextrestored', () => {
              race.restored = true;
              timer(() => release?.(), 0);
            }, { once: true });
            timer(() => loss.loseContext(), 0);
            return gl.TIMEOUT_EXPIRED;
          }
          return wait(sync, flags, timeout);
        };
      }
      return result;
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await open(page, 'water=auto&hd=4');
  await page.waitForFunction(() => (window as unknown as W).__dev.renderStats().waterGpu.state === 'ready');
  const result = await page.evaluate(() => {
    const w = window as unknown as W;
    w.__game.render(1);
    return { status: w.__dev.renderStats().waterGpu, race: (window as unknown as { __warmRace: { stalePolls: number; held: boolean; restored: boolean } }).__warmRace, error: w.__waterProbe.gl!.getError() };
  });
  expect(result.race).toEqual({ stalePolls: 0, held: true, restored: true });
  expect(result.status.state).toBe('ready');
  expect(result.status.backend).toBe('webgl2');
  expect(result.status.losses).toBe(1);
  expect(result.status.restores).toBe(1);
  expect(result.status.shaders.compiled).toBe(2);
  expect(result.status.textureBytes).toBe(96 * 96 * 4);
  expect(result.status.draws).toBeGreaterThan(0);
  expect(result.error).toBe(0);
});

test('отсутствующий WebGL и water=canvas сохраняют рабочий Canvas renderer', async ({ browser, baseURL }) => {
  for (const blocked of [true, false]) {
    const context = await browser.newContext({ baseURL, serviceWorkers: 'block' });
    const page = await context.newPage();
    await open(page, `hd=4&water=${blocked ? 'auto' : 'canvas'}`, blocked);
    const status = await page.evaluate(() => {
      const w = window as unknown as W;
      w.__game.render(1);
      return w.__dev.renderStats().waterGpu;
    });
    expect(status.backend).toBe('canvas');
    expect(status.state).toBe(blocked ? 'fallback' : 'disabled');
    expect(status.active).toBe(false);
    expect(status.draws).toBe(0);
    expect(status.reason).toBeTruthy();
    await context.close();
  }
});
