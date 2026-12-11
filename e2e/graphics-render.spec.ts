import { expect, test, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import { defaultGraphics, type GraphicsSettings } from '../src/gfx/graphics';

type Runtime = { __dev: DevApi; __game: Game; __loop: Loop; __view(): { w: number; h: number } };
interface Case { name: string; patch: Partial<GraphicsSettings> }

const base: GraphicsSettings = {
  ...defaultGraphics(), resolution: 1, lightDetail: 2,
  shadows: 0, glow: 0, bloom: 0, colorGrade: false, vignette: false,
  fog: 0, foreground: false, shafts: false, weather: 0, particles: 0,
  reflections: 0, caustics: false, waterWaves: false,
};

async function ready(page: Page): Promise<void> {
  await page.goto('/?room=c_roof&ab=all&water=canvas&atmos=procedural');
  await page.waitForFunction(() => !!(window as unknown as Partial<Runtime>).__loop);
  await page.evaluate(() => (window as unknown as Runtime).__loop.stop());
}

/** Реальный Play.render, неизменная комната и время; настройки применяются через Game.onQuality. */
async function comparePlay(page: Page, room: string, cases: Case[], options: { tx?: number; ty?: number; particles?: boolean } = {}) {
  const result = await page.evaluate(({ room, cases, options, base, proof }) => {
    const w = window as unknown as Runtime;
    const set = (patch: Partial<GraphicsSettings>): void => {
      w.__game.settings.quality = 5;
      w.__game.settings.customGraphics = { ...base, ...patch };
      w.__game.onQuality!();
    };
    set({});
    w.__dev.tp(room, options.tx, options.ty);
    const p = w.__dev.play()!;
    p.time = 300;
    p.lighting = true;
    p.parts.clear();
    if (options.particles) {
      set({ weather: 2, particles: 2 });
      const x = p.cam.rx(1), y = p.cam.ry(1);
      for (let i = 0; i < 12; i++) {
        p.parts.spawn(x + 60 + i * 9, y + 65, 0, 0, 60, '#ff70b0', 3, 0, 0, 1, 0);
        p.parts.spawn(x + 230 + i * 9, y + 65, 0, 0, 60, '#70ffff', 3, 0, 0, 1, 1);
      }
      set({});
    }
    const frame = (): HTMLCanvasElement => {
      const out = document.createElement('canvas');
      out.width = w.__game.canvas.width;
      out.height = w.__game.canvas.height;
      const c = out.getContext('2d', { willReadFrequently: true })!;
      c.imageSmoothingEnabled = false;
      c.scale(out.width / w.__view().w, out.height / w.__view().h);
      p.render(c, 1);
      return out;
    };
    const pixels = (canvas: HTMLCanvasElement): Uint8ClampedArray => canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
    const compare = (a: Uint8ClampedArray, b: Uint8ClampedArray): { changed: number; max: number; mean: number } => {
      let changed = 0, max = 0, total = 0;
      for (let i = 0; i < a.length; i += 4) {
        let d = 0;
        for (let ch = 0; ch < 3; ch++) {
          const n = Math.abs(a[i + ch]! - b[i + ch]!);
          d = Math.max(d, n);
          total += n;
        }
        if (d > 1) changed++;
        max = Math.max(max, d);
      }
      return { changed, max, mean: total / (a.length / 4 * 3) };
    };
    const core = (): object => {
      let mapHash = 2166136261;
      for (const tile of p.map.data) mapHash = Math.imul(mapHash ^ tile, 16777619);
      return {
        room: p.def.id, time: p.time, hp: p.hp, light: p.light, radius: p.lightRadius(),
        x: p.player.x, y: p.player.y, vx: p.player.body.vx, vy: p.player.body.vy,
        rng: p.rng.state, visualRng: p.vrng.state, mapHash,
        visibility: p.ents.map((e) => (e as unknown as { isLit?: (p: Play) => boolean }).isLit?.(p) ?? null),
      };
    };
    frame();
    frame();
    const first = pixels(frame());
    const before = core();
    const layers = p.layers, atmosphere = p.atmos, map = p.map;
    let casts = 0, grabs = 0;
    // Считаем фактический обход теней/копирование отражения, не только значение настройки.
    const light = p.lightLayer as unknown as { castRays(...args: unknown[]): void };
    const cast = light.castRays.bind(light);
    light.castRays = (...args): void => { casts++; cast(...args); };
    const liquid = p.liquids as unknown as { grabReflections(...args: unknown[]): number };
    const grab = liquid.grabReflections.bind(liquid);
    liquid.grabReflections = (...args): number => { grabs++; return grab(...args); };
    const rows = [];
    for (const entry of cases) {
      set(entry.patch);
      casts = grabs = 0;
      const out = frame();
      rows.push({
        name: entry.name, difference: compare(first, pixels(out)), casts, grabs,
        hd: w.__dev.renderStats().hd.scale,
        lightWidth: p.lightLayer.canvas.width,
        heroLightRadius: p.lightLayer.lights[0]?.r,
        liquidBytes: p.liquids.memoryStats(),
        stateUnchanged: JSON.stringify(core()) === JSON.stringify(before),
        referencesUnchanged: w.__dev.play() === p && p.map === map && p.layers === layers && p.atmos === atmosphere,
        png: proof && (entry.name === 'none' || entry.name === 'all') ? out.toDataURL() : null,
      });
    }
    light.castRays = cast;
    liquid.grabReflections = grab;
    return { room, before, after: core(), rows };
  }, { room, cases, options, base, proof: process.env.GRAPHICS_PROOF === '1' });
  if (process.env.GRAPHICS_PROOF === '1') {
    await mkdir('.cache/reports', { recursive: true });
    await mkdir('.cache/screens', { recursive: true });
    for (const row of result.rows) {
      if (row.png) await writeFile(`.cache/screens/graphics-${room}-${row.name}.png`, Buffer.from(row.png.split(',')[1]!, 'base64'));
    }
    await writeFile(`.cache/reports/graphics-play-${room}.json`, JSON.stringify({ ...result, rows: result.rows.map(({ png: _png, ...row }) => row) }, null, 2));
  }
  expect(result.after).toEqual(result.before);
  for (const row of result.rows) {
    expect(row.hd).toBe(1);
    expect(row.stateUnchanged, row.name).toBe(true);
    expect(row.referencesUnchanged, row.name).toBe(true);
    expect(row.heroLightRadius).toBe(result.rows[0]!.heroLightRadius);
  }
  return result.rows;
}

test('пользовательское разрешение меняет настоящий canvas и сохраняет ручной режим', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await ready(page);
  const result = await page.evaluate(() => {
    const w = window as unknown as Runtime;
    w.__game.settings.quality = 5;
    return ([1, 4, 2] as const).map((resolution) => {
      w.__game.settings.customGraphics.resolution = resolution;
      w.__game.onQuality!();
      w.__game.render(1);
      const stats = w.__dev.renderStats();
      return { resolution, width: w.__game.canvas.width, height: w.__game.canvas.height, logical: w.__view(), hd: stats.hd, quality: stats.quality };
    });
  });
  for (const r of result) {
    expect(r.width).toBe(r.logical.w * r.resolution);
    expect(r.height).toBe(r.logical.h * r.resolution);
    expect(r.hd.scale).toBe(r.resolution);
    expect(r.quality).toMatchObject({ mode: 'manual', blockedReason: 'manual-setting', state: 'blocked', changes: 0 });
  }
});

test('HD1 в Play сохраняет независимые свет, тени, bloom, цвет и виньетку при переключении', async ({ page }) => {
  await ready(page);
  const rows = await comparePlay(page, 'k_crystal', [
    { name: 'none', patch: {} },
    { name: 'shadows', patch: { shadows: 2 } },
    { name: 'glow', patch: { glow: 2 } },
    { name: 'bloom', patch: { bloom: 2 } },
    { name: 'light-detail', patch: { lightDetail: 1 } },
    { name: 'grade', patch: { colorGrade: true } },
    { name: 'vignette', patch: { vignette: true } },
    { name: 'all', patch: { colorGrade: true, vignette: true, shadows: 2, glow: 2, bloom: 2 } },
    { name: 'off-again', patch: {} },
  ], { tx: 29, ty: 14 });
  for (const row of rows.slice(1, -1)) expect(row.difference.changed, row.name).toBeGreaterThan(20);
  expect(rows.find((r) => r.name === 'shadows')!.casts).toBeGreaterThan(0);
  expect(rows.find((r) => r.name === 'none')!.casts).toBe(0);
  expect(rows.find((r) => r.name === 'light-detail')!.lightWidth).toBe(242);
  expect(rows[0]!.lightWidth).toBe(482);
  expect(rows.at(-1)!.difference.max).toBeLessThanOrEqual(2);
});

test('полные отражения, каустика и волны включаются отдельно в реальной воде на HD1', async ({ page }) => {
  await ready(page);
  const rows = await comparePlay(page, 'l_shore', [
    { name: 'none', patch: {} },
    { name: 'reflections', patch: { reflections: 2 } },
    { name: 'caustics', patch: { caustics: true } },
    { name: 'waves', patch: { waterWaves: true } },
    { name: 'all', patch: { reflections: 2, caustics: true, waterWaves: true } },
    { name: 'off-again', patch: {} },
  ]);
  for (const row of rows.slice(1, -1)) expect(row.difference.changed, row.name).toBeGreaterThan(20);
  expect(rows[0]!.grabs).toBe(0);
  expect(rows[0]!.liquidBytes.reflectionBytes).toBe(0);
  expect(rows[0]!.liquidBytes.causticBytes).toBe(0);
  expect(rows.find((r) => r.name === 'reflections')!.grabs).toBeGreaterThan(0);
  expect(rows.find((r) => r.name === 'reflections')!.liquidBytes.reflectionBytes).toBeGreaterThan(0);
  expect(rows.find((r) => r.name === 'caustics')!.liquidBytes.causticBytes).toBeGreaterThan(0);
  expect(rows.at(-1)!.grabs).toBe(0);
  expect(rows.at(-1)!.difference.max).toBeLessThanOrEqual(2);
});

test('Play переключает туман, силуэты, лучи и уже существующие частицы без загрузки комнаты', async ({ page }) => {
  await ready(page);
  const rows = await comparePlay(page, 'v_eagle', [
    { name: 'none', patch: {} },
    { name: 'fog', patch: { fog: 2 } },
    { name: 'foreground', patch: { foreground: true } },
    { name: 'shafts', patch: { shafts: true } },
    { name: 'particles', patch: { particles: 2 } },
    { name: 'weather-particles', patch: { weather: 2 } },
    { name: 'all', patch: { fog: 2, foreground: true, shafts: true, particles: 2, weather: 2 } },
    { name: 'off-again', patch: {} },
  ], { tx: 12, ty: 14, particles: true });
  for (const row of rows.slice(1, -1)) expect(row.difference.changed, row.name).toBeGreaterThan(20);
  expect(rows.at(-1)!.difference.max).toBeLessThanOrEqual(2);
});
