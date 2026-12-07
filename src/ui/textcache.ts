/**
 * Кэш нарисованных строк: HUD, подписи и тосты рисуют одни и те же слова каждый кадр.
 * Строка с обводкой — это шесть проходов по глифам; из кэша — одна картинка.
 */
import { makeCanvas } from '../gfx/canvas';
import { drawText, GLYPH_H, textWidth, type TextOpts } from '../gfx/font';

interface Baked {
  cv: HTMLCanvasElement;
  /** Сдвиг картинки относительно точки, куда рисовалась бы строка (обводка выходит за края). */
  ox: number;
  oy: number;
  w: number;
}

const cache = new Map<string, Baked>();
const PAD = 2;

function bake(s: string, color: string, outline: string | null, shadow: string | null, scale: number): Baked {
  const w = textWidth(s, scale);
  const pad = PAD * scale;
  const cv = makeCanvas(Math.max(1, w + pad * 2), GLYPH_H * scale + pad * 2);
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  drawText(c, s, pad, pad, { color, outline, shadow, scale });
  return { cv, ox: -pad, oy: -pad, w };
}

/**
 * То же, что drawText, но строка печётся один раз. Для часто меняющихся строк (секундомер)
 * кэш растёт — он сбрасывается целиком, когда в нём больше 300 строк.
 */
export function drawCached(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TextOpts = {}): number {
  if (!s) return 0;
  const color = o.color ?? '#f4ecd8';
  const outline = o.outline ?? null;
  const shadow = o.shadow === undefined ? '#0b0614' : o.shadow;
  const scale = o.scale ?? 1;
  const key = `${s}\u0001${color}\u0001${outline}\u0001${shadow}\u0001${scale}`;
  let b = cache.get(key);
  if (!b) {
    if (cache.size > 300) cache.clear();
    b = bake(s, color, outline, shadow, scale);
    cache.set(key, b);
  }
  const sx = Math.round(o.align === 'center' ? x - b.w / 2 : o.align === 'right' ? x - b.w : x);
  ctx.drawImage(b.cv, sx + b.ox, Math.round(y) + b.oy);
  return b.w;
}
