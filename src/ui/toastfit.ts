import { SAFE_W as VIEW_W } from '../config';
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
