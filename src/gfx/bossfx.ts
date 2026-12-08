/**
 * Помощники рисования стражей: силуэты из строк, контур, трещины, пунктир, мягкие ореолы.
 * Вся «случайность» здесь — хэш от номера кадра и индекса: симуляционный RNG не трогаем,
 * иначе разошлись бы реплеи (рендер вызывается и во время их проверки).
 */
import { hash2 } from '../engine/rng';
import { drawGlow } from './light';

/** Косметический шум [0, 1) от двух целых. */
export function noise(a: number, b = 0): number {
  return hash2(a | 0, b | 0, 91);
}

/** Мягкий ореол (режим наложения ставит вызывающий; обычно 'lighter'). */
export function halo(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number, a: number): void {
  if (a <= 0.01 || r < 1) return;
  ctx.globalAlpha = Math.min(1, a);
  drawGlow(ctx, color, x, y, r);
}

/** Прямоугольник в системе «вперёд = f»: dx — смещение заднего края от оси cx. */
export function fr(ctx: CanvasRenderingContext2D, f: number, cx: number, dx: number, y: number, w: number, h: number): void {
  ctx.fillRect(f > 0 ? cx + dx : cx - dx - w + 1, y, w, h);
}

/**
 * Силуэт из строк: плоский массив троек [dy, x0, x1] (x — «вперёд» при f = 1).
 * g > 0 раздувает силуэт на g пикселей — так рисуется контур под заливкой.
 */
export function rows(ctx: CanvasRenderingContext2D, f: number, cx: number, cy: number, R: readonly number[], g = 0, dy0 = -1e9, dy1 = 1e9): void {
  for (let i = 0; i < R.length; i += 3) {
    const dy = R[i]!;
    if (dy < dy0 || dy > dy1) continue;
    const x0 = R[i + 1]! - g;
    const x1 = R[i + 2]! + g;
    fr(ctx, f, cx, x0, cy + dy - (g && i === 0 ? g : 0), x1 - x0 + 1, 1 + (g && i === 0 ? g : 0) + (g && i === R.length - 3 ? g : 0));
  }
}

/** Неоновая трубка по краю силуэта: крайние пиксели каждой строки, верх и низ целиком. */
export function rim(ctx: CanvasRenderingContext2D, f: number, cx: number, cy: number, R: readonly number[]): void {
  const n = R.length;
  for (let i = 0; i < n; i += 3) {
    const dy = R[i]!;
    const x0 = R[i + 1]!;
    const x1 = R[i + 2]!;
    if (i === 0 || i === n - 3) {
      fr(ctx, f, cx, x0, cy + dy, x1 - x0 + 1, 1);
      continue;
    }
    // ступенька: дотянуть трубку до соседней строки, чтобы контур был сплошным
    const px0 = R[i - 2]!;
    const px1 = R[i - 1]!;
    fr(ctx, f, cx, Math.min(x0, px0), cy + dy, Math.abs(x0 - px0) + 1, 1);
    fr(ctx, f, cx, Math.min(x1, px1), cy + dy, Math.abs(x1 - px1) + 1, 1);
  }
}

/** Рваная трещина: ломаная из пикселей, детерминированная по seed. */
export function crack(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, seed: number, w = 1): void {
  let a = ang;
  let px = x;
  let py = y;
  const steps = Math.max(1, Math.round(len / 3));
  for (let i = 0; i < steps; i++) {
    a += (noise(seed, i) - 0.5) * 1.1;
    const nx = px + Math.cos(a) * 3;
    const ny = py + Math.sin(a) * 3;
    line(ctx, px, py, nx, ny, w);
    // ответвление
    if (i === 2 && len > 14) crack(ctx, nx, ny, a + (noise(seed, 99) > 0.5 ? 0.9 : -0.9), len * 0.4, seed * 7 + 3, w);
    px = nx;
    py = ny;
  }
}

/** Линия пикселями (без сглаживания). */
export function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w = 1): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + (dx * i) / n), Math.round(y0 + (dy * i) / n), w, w);
}

/** Пунктир от точки к точке: штрих dash, шаг step, сдвиг phase (бежит к цели). */
export function dashed(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, step: number, dash: number, phase: number, w = 1): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  const ux = dx / d;
  const uy = dy / d;
  for (let s = ((phase % step) + step) % step; s < d; s += step) {
    const e = Math.min(d, s + dash);
    line(ctx, x0 + ux * s, y0 + uy * s, x0 + ux * e, y0 + uy * e, w);
  }
}

/** Пиксельный круг (диск) радиуса r. */
export function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  const R = Math.max(0, Math.round(r));
  const X = Math.round(cx);
  const Y = Math.round(cy);
  for (let dy = -R; dy <= R; dy++) {
    const hw = Math.round(Math.sqrt(Math.max(0, R * R - dy * dy)));
    ctx.fillRect(X - hw, Y + dy, hw * 2 + 1, 1);
  }
}

/** Пиксельное кольцо радиуса r. */
export function ring(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, n = 0, w = 1): void {
  const N = n || Math.max(12, Math.round(r * 2.4));
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(a) * r - w / 2), Math.round(cy + Math.sin(a) * r - w / 2), w, w);
  }
}

/** Плавное «выход-замедление». */
export function easeOut(k: number): number {
  const t = Math.min(1, Math.max(0, k));
  return 1 - (1 - t) * (1 - t) * (1 - t);
}
