/** Измерения для проверки на настоящем устройстве. Не читает сохранения игрока. */
import { frameStats, intervalStats, workStats, type FrameStats, type Loop } from './engine/loop';
import type { Game } from './game/game';
import { Play } from './game/play';
import { canvasMemorySnapshot, trackCanvas, type CanvasMemorySnapshot } from './gfx/canvas-memory';
import { HD } from './gfx/hd';
import { graphics, type GraphicsSettings, type RenderGraphics } from './gfx/graphics';
import { VIEW_W, VIEW_H } from './config';
import { canvasContextStatus } from './gfx/context-status';
import { renderProfile } from './gfx/render-profile';
import { qualityPolicySnapshot } from './gfx/quality-policy';
import { waterGpuStatus } from './gfx/water-gpu';
import { assetStatus, type AssetStatus } from './gfx/prebaked';
import { atmosAssetStatus } from './gfx/atmos-prebaked';
import { renderCacheSnapshot } from './gfx/resource-cache';
import type { Liquids } from './gfx/water';

export interface PerformanceSnapshot {
  elapsedMs: number;
  scene: string;
  room: string | null;
  hd: { scale: number; cap: number; lite: boolean; forced: boolean };
  timing: { fps: number; work: FrameStats; update: FrameStats; render: FrameStats; interval: FrameStats };
  renderStages: ReturnType<typeof renderProfile.snapshot>;
  quality: ReturnType<typeof qualityPolicySnapshot>;
  graphics: { custom: GraphicsSettings; effective: RenderGraphics };
  waterGpu: ReturnType<typeof waterGpuStatus>;
  canvasContext: ReturnType<typeof canvasContextStatus>;
  workload: { entities: number; particles: number; logicalWidth: number; logicalHeight: number };
  canvases: CanvasMemorySnapshot;
  caches: ReturnType<typeof renderCacheSnapshot>;
  liquids: ReturnType<Liquids['memoryStats']> | null;
  assets: AssetStatus;
  atmosphereAssets: ReturnType<typeof atmosAssetStatus>;
  heap: { usedBytes: number; totalBytes: number; limitBytes: number } | null;
}

const EMPTY = new Float32Array(0);

/** Последние 120 кадров; интервал rAF не выдаётся за измерение времени GPU. */
export function capturePerformance(game: Game): PerformanceSnapshot {
  const loop = (window as unknown as { __loop?: Loop }).__loop;
  const play = game.scene instanceof Play ? game.scene : null;
  const memory = (
    performance as Performance & {
      memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number };
    }
  ).memory;
  trackCanvas(game.canvas);
  return {
    elapsedMs: performance.now(),
    scene: game.scene?.id ?? 'loading',
    room: play?.def?.id ?? null,
    hd: { scale: HD.s, cap: HD.cap, lite: HD.lite, forced: HD.forced },
    timing: {
      fps: loop?.fps ?? 0,
      work: loop ? workStats(loop, 120) : frameStats(EMPTY, 0, 0),
      update: loop ? frameStats(loop.updateWork, loop.workN, 120) : frameStats(EMPTY, 0, 0),
      render: loop ? frameStats(loop.renderWork, loop.workN, 120) : frameStats(EMPTY, 0, 0),
      interval: loop ? intervalStats(loop, 120) : frameStats(EMPTY, 0, 0),
    },
    renderStages: renderProfile.snapshot(),
    quality: qualityPolicySnapshot(),
    graphics: { custom: { ...game.settings.customGraphics }, effective: { ...graphics() } },
    waterGpu: waterGpuStatus(),
    canvasContext: canvasContextStatus(game.canvas, game.ctx),
    workload: {
      entities: play?.ents.length ?? 0,
      particles: play?.parts.count ?? 0,
      logicalWidth: VIEW_W,
      logicalHeight: VIEW_H,
    },
    canvases: canvasMemorySnapshot(),
    caches: renderCacheSnapshot(),
    liquids: play?.liquids?.memoryStats() ?? null,
    assets: assetStatus(),
    atmosphereAssets: atmosAssetStatus(),
    heap: memory
      ? {
          usedBytes: memory.usedJSHeapSize,
          totalBytes: memory.totalJSHeapSize,
          limitBytes: memory.jsHeapSizeLimit,
        }
      : null,
  };
}

/** Только технические сведения; ни localStorage, ни содержимое сохранений не экспортируются. */
export function createPerformanceReport(samples: readonly PerformanceSnapshot[]): {
  schema: number;
  capturedAt: string;
  build: { version: string; commit: string };
  environment: {
    origin: string;
    pathname: string;
    mode: 'development' | 'production';
    userAgent: string;
    viewport: { width: number; height: number; dpr: number };
    hardwareConcurrency: number;
    deviceMemoryGiB: number | null;
    parameters: Record<string, string>;
  };
  notes: string[];
  samples: PerformanceSnapshot[];
} {
  const query = new URLSearchParams(location.search);
  const parameters: Record<string, string> = {};
  for (const key of ['assets', 'atmos', 'perf', 'hd', 'lite', 'room', 'water']) {
    const value = query.get(key);
    if (value !== null) parameters[key] = value;
  }
  return {
    schema: 2,
    capturedAt: new Date().toISOString(),
    build: { version: __VERSION__, commit: __COMMIT__ },
    environment: {
      origin: location.origin,
      pathname: location.pathname,
      mode: import.meta.env.DEV ? 'development' : 'production',
      userAgent: navigator.userAgent,
      viewport: { width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio },
      hardwareConcurrency: navigator.hardwareConcurrency,
      deviceMemoryGiB: (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null,
      parameters,
    },
    notes: [
      'environment.origin/pathname показывают источник страницы; parameters содержит только разрешённые параметры. Полный URL и fragment не экспортируются.',
      'timing.work — CPU-время вызовов логики и Canvas; отложенная растеризация браузера может выполняться вне него.',
      'timing.interval — интервалы rAF между нарисованными кадрами. Это не GPU-таймер и не измерение момента вывода на экран.',
      'timing.update/render разделяют JS-логику и вызовы отрисовки. renderStages — последние 120 отрисовок текущей комнаты/масштаба; при их смене окно очищается.',
      'renderStages охватывает Play.render; внешние overlay/fade/FPS входят только в timing.render. Изменение lite/размера окна при прежнем HD не очищает окно этапов.',
      'Синхронизация с браузером/GPU может попасть во время любого Canvas-вызова: название дорогого этапа само по себе не доказывает источник задержки.',
      'quality.setting хранит выбранное качество; hd.forced означает только параметр URL. canvasContext.attributes не подтверждают аппаратное ускорение конкретного 2D canvas.',
      'quality.setting=5 — пользовательское качество. graphics.custom сохраняет свой набор, graphics.effective — действующие отдельные эффекты с учётом пресета/масштаба. Эти настройки не меняют физику и радиус чароға.',
      'waterGpu описывает отдельный WebGL2-проход каустики. Его renderer не определяет GPU/CPU backend основного Canvas 2D. targetBytes и textureBytes — оценки ресурсов GL без копий драйвера.',
      'canvases.bytes — оценка RGBA8-пикселей живых WeakRef canvas, включая ещё не собранные GC; не вся RAM/VRAM и не все копии браузера.',
      'caches.bytes — ресурсы, удерживаемые кешами. Они входят в canvas estimate; эти числа нельзя складывать. Активная сцена может держать вытесненный ресурс.',
      'heap — необязательная приблизительная метрика Chromium, в других браузерах null.',
      'liquids.previous* — расчёт объёма старых полноразмерных буферов той же комнаты, не отдельный замер старой версии.',
      'assets=procedural переключает только путь загрузки спрайтов. Новые кеши и компактные текстуры воды остаются включены в обоих режимах.',
      'atmos=procedural переключает только статическую атмосферу. atmosphereAssets описывает одну асинхронную подготовку; pendingBytes не равны полной RAM. Активная сцена может держать прежний набор вне кеша.',
      'Панель снимает данные раз в секунду и хранит последние 600 снимков. Само измерение создаёт небольшую дополнительную нагрузку.',
    ],
    samples: samples.slice(-600),
  };
}
