/**
 * Сетка экрана: кто где живёт и кто кому уступает.
 *
 *   ┌ статус (сердца, свет, монеты, таймеры) ─ полоса уведомлений ─ мини-карта ┬ пауза/карта (тач)
 *   │                                        баннер зоны / карточка победы     │
 *   │                 подписи в мире (таблички, «↑ Действие») — между всем    │
 *   └ стик (тач) ──── карточка поручения / полоса стража ──── кнопки (тач) ──┘
 *
 * Каждый кадр HUD заносит свои прямоугольники в «занятые зоны»; подписи в мире и плавающие карточки
 * ищут ближайшее свободное место. Пул прямоугольников заведён заранее — в кадре ничего не создаётся.
 */
import { SAFE_H as VIEW_H, SAFE_W as VIEW_W } from '../config';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const POOL = 48;
const zones: Box[] = Array.from({ length: POOL }, () => ({ x: 0, y: 0, w: 0, h: 0 }));
let n = 0;

export function clearZones(): void {
  n = 0;
}

/** Занять прямоугольник на этот кадр. */
export function reserve(x: number, y: number, w: number, h: number): void {
  if (n >= POOL || w <= 0 || h <= 0) return;
  const b = zones[n++]!;
  b.x = x;
  b.y = y;
  b.w = w;
  b.h = h;
}

export function zoneCount(): number {
  return n;
}

export function zoneAt(i: number): Box {
  return zones[i]!;
}

export function overlap(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
  return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
}

/** Номер первой занятой зоны, которую задевает прямоугольник, или -1. */
export function hitZone(x: number, y: number, w: number, h: number, from = 0): number {
  for (let i = from; i < n; i++) {
    const z = zones[i]!;
    if (overlap(x, y, w, h, z.x, z.y, z.w, z.h)) return i;
  }
  return -1;
}

/** Сколько площади прямоугольника занято (для выбора «наименее плохого» места). */
function coveredArea(x: number, y: number, w: number, h: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) {
    const z = zones[i]!;
    const ix = Math.min(x + w, z.x + z.w) - Math.max(x, z.x);
    const iy = Math.min(y + h, z.y + z.h) - Math.max(y, z.y);
    if (ix > 0 && iy > 0) s += ix * iy;
  }
  return s;
}

/** Где рисовать счётчик FPS (его рисует Game поверх всего): HUD двигает его прочь от тач-кнопок. */
export const fpsSpot: { x: number; y: number; align: 'left' | 'center' | 'right' } = { x: VIEW_W - 4, y: VIEW_H - 12, align: 'right' };

/** Результат размещения — общий объект, чтобы не создавать новый каждый раз. */
export const placed = { x: 0, y: 0, moved: false };

const M = 4;
const clampX = (x: number, w: number): number => Math.max(M, Math.min(VIEW_W - M - w, x));
const clampY = (y: number, h: number): number => Math.max(M, Math.min(VIEW_H - M - h, y));

/**
 * Найти место для подписи шириной w и высотой h, желательно в (x, y): сначала внутри экрана,
 * потом в стороне от занятых зон — над, под, слева или справа от помехи, как можно ближе к желаемому.
 * Если свободного места нет совсем, выбирается то, где помехи меньше всего.
 */
export function place(x: number, y: number, w: number, h: number): typeof placed {
  const x0 = clampX(Math.round(x), w);
  const y0 = clampY(Math.round(y), h);
  placed.x = x0;
  placed.y = y0;
  placed.moved = false;
  if (hitZone(x0, y0, w, h) < 0) return placed;
  let best = Infinity;
  let bestCover = Infinity;
  let bx = x0;
  let by = y0;
  // два круга: сдвиг от помехи, потом сдвиг от того, во что упёрлись после первого
  for (let round = 0; round < 2; round++) {
    const sx = bx;
    const sy = by;
    for (let i = 0; i < n; i++) {
      const z = zones[i]!;
      if (!overlap(sx, sy, w, h, z.x, z.y, z.w, z.h)) continue;
      for (let k = 0; k < 4; k++) {
        const cx = clampX(k === 2 ? z.x - w - 2 : k === 3 ? z.x + z.w + 2 : sx, w);
        const cy = clampY(k === 0 ? z.y - h - 2 : k === 1 ? z.y + z.h + 2 : sy, h);
        // вертикальный сдвиг дешевле: подпись остаётся над своим предметом
        const cost = Math.abs(cx - x0) * 1.4 + Math.abs(cy - y0);
        const cover = coveredArea(cx, cy, w, h);
        if (cover < bestCover || (cover === bestCover && cost < best)) {
          bestCover = cover;
          best = cost;
          bx = cx;
          by = cy;
        }
      }
    }
    if (bestCover === 0) break;
  }
  placed.x = bx;
  placed.y = by;
  placed.moved = bx !== x0 || by !== y0;
  return placed;
}

/**
 * Шаг строк списка в меню: от первой строки до последней — не больше span px.
 * Обычный шаг — max; длинный список сжимается, но не плотнее min (строки не должны слипаться).
 */
export function listStep(n: number, span: number, max: number, min = 1): number {
  if (n <= 1) return max;
  return Math.max(min, Math.min(max, Math.floor(span / (n - 1))));
}

/** В журнале строки не мельчают, даже когда поручений станет 35. */
export function questPage(selected: number, total: number): { start: number; end: number; number: number; count: number } {
  const size = 8;
  const index = Math.max(0, Math.min(total - 1, selected));
  const start = Math.floor(index / size) * size;
  return { start, end: Math.min(total, start + size), number: start / size + 1, count: Math.max(1, Math.ceil(total / size)) };
}
