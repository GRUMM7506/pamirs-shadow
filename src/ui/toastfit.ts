import { SAFE_W as VIEW_W, SAFE_H as VIEW_H } from '../config';
import { textWidth, wrapText } from '../gfx/font';

export interface ToastFit {
  lines: string[];
  /** Ширина самой длинной строки. */
  w: number;
  /** Центр текста по горизонтали. */
  cx: number;
  /** Верх первой строки. */
  y: number;
}

/**
 * Куда положить всплывающую подсказку: в верхнюю строку между сердцами (`left`) и мини-картой (`right`).
 * Длинный текст переносится, строки выравниваются по длине. Если между ними тесно — ниже (`below`:
 * под блоком здоровья, мини-картой и секундомером), во всю ширину. `top` — верх полосы (ниже, если наверху полоса стража).
 */
export function fitToast(text: string, left: number, right: number, top = 12, below = 58): ToastFit {
  let y = top;
  if (right - left < 170) {
    left = 10;
    right = VIEW_W - 10;
    y = below;
  }
  const maxW = Math.min(300, right - left);
  let lines = wrapText(text, maxW);
  const widest = (ls: string[]): number => Math.max(...ls.map((l) => textWidth(l)));
  let w = widest(lines);
  // не «длинная строка и хвостик», а строки примерно поровну
  for (let m = maxW - 12; lines.length > 1 && m > 60; m -= 12) {
    const t = wrapText(text, m);
    if (t.length > lines.length) break;
    const tw = widest(t);
    if (tw <= m && tw < w) {
      lines = t;
      w = tw;
    }
  }
  const cx = Math.round(Math.max(left + w / 2, Math.min(right - w / 2, VIEW_W / 2)));
  return { lines, w, cx, y };
}


/** The bottom action strip is screen-space, outside the game's moving camera.
 * Its size includes the actual border, icon, padding and scaled text. */
export interface BottomToastFit {
  lines: string[];
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
}

type Shape = Omit<BottomToastFit, 'y'>;
let shapesKey = '';
let shapes: Shape[] = [];

function bottomShapes(text: string, scale: number): Shape[] {
  const key = JSON.stringify([text, scale, VIEW_W]);
  if (shapesKey === key) return shapes;
  shapesKey = key;
  // Prefer two broad, balanced lines. A narrower alternative fits between
  // the stick and the action cluster on wide phones and tablets.
  const max = Math.min(320, Math.floor((VIEW_W - 20) / scale) - 36);
  const widths = [max, Math.floor(max * .78), Math.floor(max * .6), Math.floor(max * .44)];
  shapes = [];
  for (const width of widths) {
    const fit = fitToast(text, 0, Math.max(170, width));
    const lines = width < 170 ? wrapText(text, width) : fit.lines;
    const widest = Math.max(...lines.map(l => textWidth(l)));
    const w = Math.ceil((widest + 36) * scale);
    const h = Math.ceil((lines.length * 13 + 10) * scale);
    if (w > VIEW_W - 16 || shapes.some(v => v.w === w && v.h === h)) continue;
    shapes.push({lines, x: Math.floor((VIEW_W - w) / 2), w, h, scale});
  }
  return shapes;
}

/**
 * Find the lowest readable central strip, without drawing across the currently
 * reserved HUD, touch controls, FPS readout or boss bar. The callback gives
 * the top of an intersecting reserved rectangle, or null if clear. Jump
 * directly above a collision rather than testing dozens of individual rows.
 * Prefer a wider, less tall strip when its centre is almost as low.
 */
type BlockedTop = (x: number, y: number, w: number, h: number) => number | null;
function fitAtScale(text: string, scale: number, blockedTop: BlockedTop): BottomToastFit | null {
  let best: BottomToastFit | null = null;
  let score = -Infinity;
  for (const shape of bottomShapes(text, scale)) {
    const { w, h } = shape;
    // A modest shift preserves a lower hint even when a customized large
    // action cluster takes up much of the right-hand half of a small phone.
    const positions = new Set([shape.x, Math.max(8, shape.x - 48), Math.min(VIEW_W - w - 8, shape.x + 48), 8, VIEW_W - w - 8]);
    for (const x of positions) {
      let y = VIEW_H - h - 8;
      while (y >= 8) {
        const obstruction = blockedTop(x - 4, y - 4, w + 8, h + 8);
        if (obstruction === null) {
          const nextScore = y + h / 2 - h * .15 - Math.abs(x - shape.x) * .32;
          if (nextScore > score) {
            score = nextScore;
            best = {...shape, x, y};
          }
          break;
        }
        y = Math.min(y - 1, Math.floor(obstruction) - h - 4);
      }
    }
  }
  return best;
}


/** Phone text remains large wherever practical. At extreme combinations of
 * insets, offsets and button size, a compact 1x strip is preferable to a
 * missing hint. Always try the largest size first. */
export function fitBottomToast(text: string, scale: number, blockedTop: BlockedTop): BottomToastFit | null {
  let best = fitAtScale(text, scale, blockedTop);
  if (best && best.y + best.h >= VIEW_H * .45) return best;
  for (const compact of new Set([Math.min(scale, 1.2), 1])) {
    if (compact >= scale) continue;
    const fit = fitAtScale(text, compact, blockedTop);
    if (!fit) continue;
    if (!best || fit.y + fit.h > best.y + best.h) best = fit;
    if (best.y + best.h >= VIEW_H * .45) break;
  }
  return best;
}
