/**
 * Кисть стражей вне песни (Секач, Албасты, Хуршед и их свита): зеркальное «перо» в локальных координатах,
 * пиксельные эллипсы и хэш для неслучайной «случайности» рисунка. Ни одной аллокации на кадр,
 * симуляционный RNG не трогается — всё видимое разнообразие идёт от хэша и времени анимации.
 */

/** Текущая кисть: начало координат (середина под ногами), куда смотрит и вспышка. */
const pen = {
  ctx: null as unknown as CanvasRenderingContext2D,
  ox: 0,
  oy: 0,
  f: 1,
  white: false,
  last: '',
};

/**
 * Поставить кисть. ox/oy — точка мира на экране (уже привязана к сетке настоящих пикселей),
 * все дальнейшие координаты — целые логические пиксели от неё, «вперёд» = +x.
 */
export function penAt(ctx: CanvasRenderingContext2D, ox: number, oy: number, f: number, white = false): void {
  pen.ctx = ctx;
  pen.ox = ox;
  pen.oy = oy;
  pen.f = f >= 0 ? 1 : -1;
  pen.white = white;
  pen.last = '';
}

/** Сменить вспышку, не трогая остального. */
export function penWhite(white: boolean): void {
  pen.white = white;
}

/** Цвет кисти (повторная установка того же цвета ничего не стоит). */
function ink(col: string): void {
  const c = pen.white ? '#ffffff' : col;
  if (c !== pen.last) {
    pen.ctx.fillStyle = c;
    pen.last = c;
  }
}

/** Сбросить запомненный цвет — если между мазками кто-то менял fillStyle. */
export function penDirty(): void {
  pen.last = '';
}

/** Прямоугольник в локальных координатах, зеркалится по взгляду. */
export function R(x: number, y: number, w: number, h: number, col: string): void {
  if (w <= 0 || h <= 0) return;
  ink(col);
  pen.ctx.fillRect(pen.f > 0 ? pen.ox + x : pen.ox - x - w, pen.oy + y, w, h);
}

/** Пиксель. */
export function D(x: number, y: number, col: string): void {
  ink(col);
  pen.ctx.fillRect(pen.f > 0 ? pen.ox + x : pen.ox - x - 1, pen.oy + y, 1, 1);
}

/** Пиксельный эллипс: центр, полуоси (рисуется строками). */
export function E(cx: number, cy: number, rx: number, ry: number, col: string): void {
  if (rx <= 0 || ry <= 0) return;
  ink(col);
  const c = pen.ctx;
  const n = Math.ceil(ry);
  for (let j = -n; j < n; j++) {
    const v = (j + 0.5) / ry;
    if (v <= -1 || v >= 1) continue;
    const hw = Math.round(rx * Math.sqrt(1 - v * v));
    if (hw <= 0) continue;
    const x = Math.round(cx) - hw;
    c.fillRect(pen.f > 0 ? pen.ox + x : pen.ox - x - hw * 2, pen.oy + Math.round(cy) + j, hw * 2, 1);
  }
}

/** Линия из пикселей (толщина s). */
export function L(x0: number, y0: number, x1: number, y1: number, col: string, s = 1): void {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  ink(col);
  const c = pen.ctx;
  for (let i = 0; i <= n; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / n);
    const y = Math.round(y0 + ((y1 - y0) * i) / n);
    c.fillRect(pen.f > 0 ? pen.ox + x : pen.ox - x - s, pen.oy + y, s, s);
  }
}

/** Детерминированный хэш целого → 0..1 (для «случайных» деталей рисунка). */
export function hash(n: number): number {
  let h = (n | 0) * 374761393 + 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Плавный шаг 0..1. */
export function ease(v: number): number {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
}

/**
 * Пряди (космы, бахрома): цепочки точек Верле в мировых координатах. Только картинка —
 * на игру не влияют и случайность не трогают. Рисуются гладкими лентами, сужающимися к концу.
 */
export class Locks {
  readonly x: Float32Array;
  readonly y: Float32Array;
  private px: Float32Array;
  private py: Float32Array;
  /** Длина звена у каждой пряди. */
  readonly seg: Float32Array;
  /** Жёсткость на изгиб: звено j и j−2 не ближе bend·длины (2 — прямая; меньше — гнётся сильнее). */
  bend = 1.985;
  /** Проходов по связям за шаг: больше — прядь держит форму при рывках. */
  iters = 2;
  private sx: Float32Array;
  private sy: Float32Array;

  constructor(
    readonly n: number,
    readonly m: number,
  ) {
    const k = n * m;
    this.x = new Float32Array(k);
    this.y = new Float32Array(k);
    this.px = new Float32Array(k);
    this.py = new Float32Array(k);
    this.seg = new Float32Array(n).fill(4);
    this.sx = new Float32Array(m);
    this.sy = new Float32Array(m);
    this.ex = new Float32Array(m * 2);
    this.ey = new Float32Array(m * 2);
  }
  private ex: Float32Array;
  private ey: Float32Array;

  /** Уложить прядь i от корня в направлении (dx, dy). */
  reset(i: number, ax: number, ay: number, dx: number, dy: number): void {
    const o = i * this.m;
    for (let j = 0; j < this.m; j++) {
      this.x[o + j] = this.px[o + j] = ax + dx * j * this.seg[i]!;
      this.y[o + j] = this.py[o + j] = ay + dy * j * this.seg[i]!;
    }
  }

  /** Шаг пряди i: корень в (ax, ay), сила (gx, gy) на звено, затухание, пол. */
  step(i: number, ax: number, ay: number, gx: number, gy: number, damp: number, floorY: number): void {
    const o = i * this.m;
    const { x, y, px, py } = this;
    if (Math.abs(x[o]! - ax) + Math.abs(y[o]! - ay) > 40) this.reset(i, ax, ay, 0, 1);
    x[o] = px[o] = ax;
    y[o] = py[o] = ay;
    for (let j = 1; j < this.m; j++) {
      const q = o + j;
      const vx = (x[q]! - px[q]!) * damp;
      const vy = (y[q]! - py[q]!) * damp;
      px[q] = x[q]!;
      py[q] = y[q]!;
      x[q] = x[q]! + vx + gx;
      y[q] = y[q]! + vy + gy;
    }
    const s = this.seg[i]!;
    const s2 = s * this.bend;
    for (let it = 0; it < this.iters; it++) {
      for (let j = 1; j < this.m; j++) {
        const q = o + j;
        // упругость на изгиб: через звено прядь не складывается гармошкой
        if (j >= 2) {
          const bx = x[q]! - x[q - 2]!;
          const by = y[q]! - y[q - 2]!;
          const b = Math.hypot(bx, by) || 0.001;
          if (b < s2) {
            const k = (s2 - b) / b;
            x[q] = x[q]! + bx * k * 0.8;
            y[q] = y[q]! + by * k * 0.8;
          }
        }
        const dx = x[q]! - x[q - 1]!;
        const dy = y[q]! - y[q - 1]!;
        const d = Math.hypot(dx, dy) || 0.001;
        const k = s / d;
        x[q] = x[q - 1]! + dx * k;
        y[q] = y[q - 1]! + dy * k;
        if (y[q]! > floorY) y[q] = floorY;
      }
    }
  }

  /**
   * Добавить в текущий путь прядь i лентой: ширина w0 у корня → w1 на конце, grow — на сколько толще
   * (для обводки), (ox, oy) — сдвиг из мира на экран, from — с какого звена начинать.
   */
  path(ctx: CanvasRenderingContext2D, i: number, ox: number, oy: number, w0: number, w1: number, grow: number, from = 0): void {
    const o = i * this.m;
    const n = this.m;
    const { sx, sy } = this;
    for (let j = 0; j < n; j++) {
      sx[j] = this.x[o + j]! + ox;
      sy[j] = this.y[o + j]! + oy;
    }
    // кромки ленты: левая туда, правая обратно
    const { ex, ey } = this;
    let c = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let jj = from; jj < n; jj++) {
        const j = pass === 0 ? jj : n - 1 - (jj - from);
        const j0 = Math.max(0, j - 1);
        const j1 = Math.min(n - 1, j + 1);
        let tx = sx[j1]! - sx[j0]!;
        let ty = sy[j1]! - sy[j0]!;
        const d = Math.hypot(tx, ty) || 1;
        tx /= d;
        ty /= d;
        const k = j / (n - 1);
        const w = (w0 + (w1 - w0) * k) * 0.5 + grow;
        const side = pass === 0 ? w : -w;
        const gx = j === n - 1 ? tx * grow : 0;
        const gy = j === n - 1 ? ty * grow : 0;
        ex[c] = sx[j]! + ty * side + gx;
        ey[c] = sy[j]! - tx * side + gy;
        c++;
      }
    }
    // гладко: кривые через середины звеньев
    ctx.moveTo(ex[0]!, ey[0]!);
    for (let q = 1; q < c - 1; q++) ctx.quadraticCurveTo(ex[q]!, ey[q]!, (ex[q]! + ex[q + 1]!) / 2, (ey[q]! + ey[q + 1]!) / 2);
    ctx.lineTo(ex[c - 1]!, ey[c - 1]!);
    ctx.closePath();
  }
}

/** Четырёхлучевая звёздочка «искры из глаз» в локальных координатах. */
export function star(x: number, y: number, col: string, big: boolean): void {
  R(x, y - (big ? 2 : 1), 1, big ? 5 : 3, col);
  R(x - (big ? 2 : 1), y, big ? 5 : 3, 1, col);
  if (big) R(x, y, 1, 1, '#ffffff');
}

/**
 * Овечка-облачко (гиссарская: тёмная морда, курдюк, вислые уши). x,y — середина и земля в осях кисти;
 * k — размер; squash — сплющивание; run — бежит; horn — с рогами-завитками; up — вверх ногами (в руках/в полёте).
 */
export function drawFluffy(x: number, y: number, f: number, t: number, k: number, squash: number, horn: boolean, up = false, run = false): void {
  const sq = squash;
  const wx = (9 + sq * 2) * k;
  const wy = (5.2 - sq * 1.5) * k;
  const cy = y - (up ? -wy - 3 * k : wy + 3.5 * k);
  const ff = f;
  const leg = run ? (((t >> 2) & 1) === 0 ? 1 : -1) : 0;
  // ножки
  const ly = up ? cy - wy - 1 : cy + wy - 1;
  const lh = Math.max(2, Math.round(4 * k));
  for (const lx of LEGS) {
    const sw = run ? (lx & 1 ? leg : -leg) : 0;
    R(Math.round(x + lx * k * ff) + sw, up ? ly - lh + 1 : ly, 2, lh, '#2a1c16');
  }
  // курдюк
  E(x - wx * ff - k * ff, cy + 1 * k, 3.2 * k, 3.6 * k, '#2a1c16');
  E(x - wx * ff - k * ff, cy + 1 * k, 2.4 * k, 2.8 * k, '#e8dcc0');
  // облако шерсти: кудри по краю
  E(x, cy, wx + 1, wy + 1, '#3a2c24');
  for (let i = 0; i < CURLS.length; i += 2) E(x + CURLS[i]! * wx * ff, cy + CURLS[i + 1]! * wy, 3.2 * k, 3 * k, '#3a2c24');
  E(x, cy, wx, wy, WOOL_C);
  for (let i = 0; i < CURLS.length; i += 2) E(x + CURLS[i]! * wx * ff, cy + CURLS[i + 1]! * wy, 2.4 * k, 2.3 * k, i & 2 ? WOOL_C : WOOL_C2);
  E(x, cy + wy * 0.45, wx * 0.8, wy * 0.4, WOOL_S);
  // блики-завитки
  D(Math.round(x - wx * 0.3 * ff), Math.round(cy - wy * 0.5), '#ffffff');
  D(Math.round(x + wx * 0.2 * ff), Math.round(cy - wy * 0.7), '#ffffff');
  // голова: тёмная морда, ухо, глаз
  const hx = Math.round(x + (wx + 1 * k) * ff);
  const hy = Math.round(cy - (up ? -1 : 1) * 2 * k);
  // ушко висит набок
  R(hx - Math.round(3 * k) - 2, hy - Math.round(k), 4, 2, '#1e140e');
  R(hx - Math.round(3 * k) - 1, hy - Math.round(k), 2, 1, '#8a6450');
  E(hx, hy, 3.6 * k, 3.8 * k, '#1e140e');
  E(hx + k, hy + k, 2.6 * k, 2.6 * k, '#4a3428');
  // большой глаз с бликом, розовый нос
  R(hx, hy - Math.round(k) - 1, 2, 2, '#0a0604');
  D(hx, hy - Math.round(k) - 1, '#ffffff');
  D(hx + Math.round(3 * k), hy + Math.round(k), '#e8a0a0');
  // чубчик
  E(hx - ff * k, hy - 3 * k, 2 * k, 1.6 * k, WOOL_C);
  if (horn) {
    // рога завитком
    E(hx - 2 * k * ff, hy - k, 2.6 * k, 2.6 * k, '#2a1c16');
    E(hx - 2 * k * ff, hy - k, 1.8 * k, 1.8 * k, '#e8d8a0');
    D(hx - Math.round(2 * k * ff), hy - Math.round(k), '#a89060');
  }
}
const LEGS = [-6, -3, 3, 6];
const CURLS = [-0.85, -0.2, -0.55, -0.75, -0.1, -0.95, 0.4, -0.85, 0.8, -0.35, 0.75, 0.4, -0.7, 0.55];
const WOOL_C = '#f4ecd8';
const WOOL_C2 = '#fff8ea';
const WOOL_S = '#d8ccb0';
