/** Не удерживает холсты ради измерений. Включается только при ?perf=1. */
type Surface = HTMLCanvasElement | OffscreenCanvas;

export interface CanvasMemorySnapshot {
  enabled: boolean;
  count: number;
  bytes: number;
  created: number;
  sampledPeakBytes: number;
}

const enabled =
  typeof location !== 'undefined' &&
  new URLSearchParams(location.search).get('perf') === '1' &&
  typeof WeakRef !== 'undefined';
const seen = new WeakSet<Surface>();
const refs: WeakRef<Surface>[] = [];
let created = 0;
let sampledPeakBytes = 0;

export function trackCanvas<C extends Surface>(canvas: C): C {
  if (enabled && !seen.has(canvas)) {
    seen.add(canvas);
    refs.push(new WeakRef(canvas));
    created++;
  }
  return canvas;
}

/**
 * Живые на момент выборки объекты могут ещё ожидать GC. Это оценка исходных
 * RGBA8-пикселей, без дополнительных CPU/GPU-копий, не измерение всей RAM/VRAM.
 */
export function canvasMemorySnapshot(): CanvasMemorySnapshot {
  let count = 0;
  let bytes = 0;
  for (const ref of refs) {
    const c = ref.deref();
    if (!c) continue;
    refs[count++] = ref;
    bytes += c.width * c.height * 4;
  }
  refs.length = count;
  sampledPeakBytes = Math.max(sampledPeakBytes, bytes);
  return { enabled, count, bytes, created, sampledPeakBytes };
}
