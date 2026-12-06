/** Пиксельный буфер для генерации спрайтов в коде + спрайтовый DSL (ASCII-сетки с палитрой). */
import { hexRgb } from './canvas';
import { makeCanvas } from './canvas';

export type Palette = Record<string, string>;

export class Pix {
  readonly data: Uint8ClampedArray;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  set(x: number, y: number, color: string | [number, number, number], a = 255): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b] = typeof color === 'string' ? cachedRgb(color) : color;
    const i = (y * this.w + x) * 4;
    this.data[i] = r;
    this.data[i + 1] = g;
    this.data[i + 2] = b;
    this.data[i + 3] = a;
  }

  get(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[(y * this.w + x) * 4 + 3]!;
  }

  rgbAt(x: number, y: number): [number, number, number] {
    const i = (y * this.w + x) * 4;
    return [this.data[i]!, this.data[i + 1]!, this.data[i + 2]!];
  }

  rect(x: number, y: number, w: number, h: number, color: string): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
  }

  /** Линия Брезенхэма толщиной th. */
  line(x0: number, y0: number, x1: number, y1: number, color: string, th = 1): void {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (th === 1) this.set(x0, y0, color);
      else for (let j = 0; j < th; j++) for (let i = 0; i < th; i++) this.set(x0 + i - (th >> 1), y0 + j - (th >> 1), color);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  circle(cx: number, cy: number, r: number, color: string, fill = true): void {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = x * x + y * y;
        if (fill ? d <= r * r + r * 0.6 : d <= r * r + r * 0.6 && d >= (r - 1) * (r - 1) + (r - 1) * 0.6)
          this.set(cx + x, cy + y, color);
      }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): void {
    for (let y = -ry; y <= ry; y++)
      for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) this.set(cx + x, cy + y, color);
  }

  /** Нарисовать ASCII-спрайт: символ → цвет палитры, '.' и ' ' — прозрачно. */
  blit(rows: readonly string[], pal: Palette, ox: number, oy: number, flip = false): void {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y]!;
      for (let x = 0; x < row.length; x++) {
        const ch = row[x]!;
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (!col) continue;
        this.set(flip ? ox + row.length - 1 - x : ox + x, oy + y, col);
      }
    }
  }

  /** Обвести непрозрачные пиксели контуром (читаемость на любом фоне). */
  outline(color: string, diagonal = false): void {
    const src = new Uint8Array(this.w * this.h);
    for (let i = 0; i < this.w * this.h; i++) src[i] = this.data[i * 4 + 3]! > 0 ? 1 : 0;
    const at = (x: number, y: number): number => (x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : src[y * this.w + x]!);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (at(x, y)) continue;
        let n = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
        if (!n && diagonal) n = at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1);
        if (n) this.set(x, y, color);
      }
  }

  /** Затемнить/осветлить все пиксели. */
  shade(k: number): void {
    for (let i = 0; i < this.data.length; i += 4) {
      this.data[i] = this.data[i]! * k;
      this.data[i + 1] = this.data[i + 1]! * k;
      this.data[i + 2] = this.data[i + 2]! * k;
    }
  }

  toCanvas(): HTMLCanvasElement {
    const c = makeCanvas(this.w, this.h);
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(this.w, this.h);
    img.data.set(this.data);
    ctx.putImageData(img, 0, 0);
    return c;
  }
}

const rgbCache = new Map<string, [number, number, number]>();
function cachedRgb(c: string): [number, number, number] {
  let v = rgbCache.get(c);
  if (!v) {
    v = hexRgb(c);
    rgbCache.set(c, v);
  }
  return v;
}

/** Спрайт из ASCII. */
export function spriteFromAscii(rows: readonly string[], pal: Palette, outline?: string): Pix {
  const w = Math.max(...rows.map((r) => r.length)) + (outline ? 2 : 0);
  const h = rows.length + (outline ? 2 : 0);
  const p = new Pix(w, h);
  p.blit(rows, pal, outline ? 1 : 0, outline ? 1 : 0);
  if (outline) p.outline(outline);
  return p;
}

/** Разобрать многострочный шаблон (удобно писать сетки в бэктиках). */
export function grid(s: string): string[] {
  return s
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}
