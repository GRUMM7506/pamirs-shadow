import { makeCanvas } from './canvas';

interface RepeatedImage {
  canvas: HTMLCanvasElement;
  columns: number;
  rows: number;
}

/** Не удерживает плитки покинутых комнат. Ключ — исходный CPU canvas. */
const repeated = new WeakMap<HTMLCanvasElement, RepeatedImage>();

function backing(image: HTMLCanvasElement, columns: number, rows: number): HTMLCanvasElement {
  const old = repeated.get(image);
  if (old && old.columns >= columns && old.rows >= rows) return old.canvas;
  columns = Math.max(columns, old?.columns ?? 0);
  rows = Math.max(rows, old?.rows ?? 0);
  const canvas = makeCanvas(image.width * columns, image.height * rows);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) ctx.drawImage(image, x * image.width, y * image.height);
  repeated.set(image, { canvas, columns, rows });
  return canvas;
}

/** Резерв перед проходом не даёт перестраивать атлас по мере расширения видимой полосы. */
export function reserveTiledImage(image: HTMLCanvasElement, columns: number, rows: number): void {
  if (!(columns > 0 && rows > 0 && image.width > 0 && image.height > 0) || !Number.isFinite(columns + rows))
    return;
  backing(image, Math.ceil(columns), Math.ceil(rows));
}

/** Пиксельная оценка дополнительного backing, без самого исходного изображения. */
export function tiledImageBytes(image: HTMLCanvasElement): number {
  const c = repeated.get(image)?.canvas;
  return c ? c.width * c.height * 4 : 0;
}

/**
 * Повторяет изображение внутри прямоугольника без CanvasPattern. CPU-backed pattern
 * может выключить ускорение принимающего canvas в Chromium. Повторённый CPU-атлас
 * читается одним drawImage: нет внутренних границ, которые при дробном масштабе
 * могли бы наложиться или оставить шов. Он, как и исходник, переживает потерю GPU.
 * Координаты — в системе ctx; масштаб, alpha, clip и наложение не меняются.
 */
export function drawTiledImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  x: number,
  y: number,
  width: number,
  height: number,
  originX: number,
  originY: number,
  tileWidth: number,
  tileHeight: number,
): void {
  if (!(width > 0 && height > 0 && tileWidth > 0 && tileHeight > 0 && image.width > 0 && image.height > 0))
    return;
  if (!Number.isFinite(x + y + width + height + originX + originY + tileWidth + tileHeight)) return;
  const sx = (((((x - originX) % tileWidth) + tileWidth) % tileWidth) * image.width) / tileWidth;
  const sy = (((((y - originY) % tileHeight) + tileHeight) % tileHeight) * image.height) / tileHeight;
  const sw = (width * image.width) / tileWidth;
  const sh = (height * image.height) / tileHeight;
  const atlas = backing(image, Math.ceil((sx + sw) / image.width), Math.ceil((sy + sh) / image.height));
  ctx.drawImage(atlas, sx, sy, sw, sh, x, y, width, height);
}
