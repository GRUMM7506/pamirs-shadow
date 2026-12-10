import { trackCanvas } from './canvas-memory';

export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

/**
 * Создать холст (DOM, если есть, иначе OffscreenCanvas).
 *
 * Запечённые холсты (стены комнаты, фоны, спрайты, шрифт) живут в обычной памяти, а не в видеопамяти.
 * Видеопамять браузер может потерять: ноутбук уснул и проснулся, сбросился драйвер, система переключила
 * видеокарту. Тогда все холсты на видеокарте молча стираются — и из игры пропадают стены, герой и текст,
 * остаются только линии и частицы, которые рисуются заново каждый кадр. Из обычной памяти браузер
 * сам загружает картинку на видеокарту снова, и ничего не теряется.
 *
 * `live` — холст, который перерисовывается каждый кадр (карта освещения): его потеря не страшна,
 * а на видеокарте он быстрее.
 */
export function makeCanvas(w: number, h: number, live = false): HTMLCanvasElement {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    // первый вызов getContext закрепляет, где живёт холст; дальше getContext('2d') вернёт этот же контекст
    if (!live) c.getContext('2d', { willReadFrequently: true });
    return trackCanvas(c);
  }
  return trackCanvas(
    new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))),
  ) as unknown as HTMLCanvasElement;
}

export function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

/** Цвет #rrggbb → [r,g,b]. */
export function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbHex(r: number, g: number, b: number): string {
  const c = (v: number): string =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexRgb(a);
  const [r2, g2, b2] = hexRgb(b);
  return rgbHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function rgba(hex: string, a: number): string {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
