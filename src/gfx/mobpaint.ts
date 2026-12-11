/**
 * Рисование врагов кодом: «материалы» вместо цветов. Фигура красится материалами, потом сама
 * получает объём (свет сверху-слева по сглаженной маске), контур, контровой свет сверху и слой
 * свечения (глаза, ядра, контур в темноте). Готовые кадры кладутся в свои листы (не в общий атлас):
 * обычная, зеркальная, белая (вспышка удара) и светящаяся копии рядом.
 */
import type { Frame } from './atlas';
import { hexRgb, makeCanvas, mix } from './canvas';
import { Pix } from './pixels';

/** Материал: тёмный → светлый ряд цветов. */
export interface Mat {
  ramp: string[];
  /** Базовый уровень в ряду (по умолчанию середина). */
  base?: number;
  /** Сила объёма 0..2. */
  soft?: number;
  /** Светится: не затеняется и попадает в слой свечения. */
  emit?: boolean;
  /** Не получает контровой свет. */
  norim?: boolean;
  /** Непрозрачность 0..1 (медуза, плавники). */
  alpha?: number;
}

export function mat(ramp: string[], o: Omit<Mat, 'ramp'> = {}): Mat {
  return { ramp, ...o };
}

/** Светящийся материал одного цвета. */
export function glowMat(c: string): Mat {
  return { ramp: [c], emit: true };
}

/** Ряд из n цветов от a к b через середину m. */
export function ramp(a: string, m: string, b: string, n = 5): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    out.push(t < 0.5 ? mix(a, m, t * 2) : mix(m, b, (t - 0.5) * 2));
  }
  return out;
}

const BAYER = [0, 0.5, 0.75, 0.25];

export interface BuildOpts {
  /** Цвет контура. */
  out?: string;
  /** Контровой свет сверху: цвет и сила (0..1) в слое свечения. */
  rim?: string;
  rimA?: number;
  /** Сила дизеринга (0 — без). */
  dither?: number;
  /** Не обводить. */
  noOutline?: boolean;
}

/** Холст материалов. Координаты целые, фигуры — с дробными радиусами. */
export class Art {
  readonly m: Uint8Array;
  readonly lv: Float32Array;
  readonly fx: Uint8Array;
  readonly grp: Uint8Array;
  readonly mats: Mat[] = [];
  private ids = new Map<Mat, number>();
  /** Мягкие пиксели (дым, полупрозрачные края) — поверх, без контура. */
  private softs: { x: number; y: number; c: string; a: number }[] = [];
  /** Группа объёма для следующих мазков. */
  g = 1;
  /** Точка глаз (если не задана — центр светящихся пикселей). */
  eye: [number, number] | null = null;
  /** Мазок «поверх»: группа объёма берётся у пикселя под ним. */
  over = false;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.m = new Uint8Array(w * h);
    this.lv = new Float32Array(w * h);
    this.fx = new Uint8Array(w * h);
    this.grp = new Uint8Array(w * h);
  }

  private id(mt: Mat): number {
    let i = this.ids.get(mt);
    if (i === undefined) {
      this.mats.push(mt);
      i = this.mats.length;
      this.ids.set(mt, i);
    }
    return i;
  }

  /** Пиксель материала; l — сдвиг уровня (−1 темнее, +1 светлее); fixed — без объёма. */
  px(x: number, y: number, mt: Mat, l = 0, fixed = false): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    const had = this.m[i]!;
    this.m[i] = this.id(mt);
    this.lv[i] = l;
    this.fx[i] = fixed ? 1 : 0;
    if (!(this.over && had)) this.grp[i] = this.g;
  }

  /** Сдвинуть уровень уже закрашенного пикселя (складки, швы, блики). */
  tone(x: number, y: number, l: number, fixed = true): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (!this.m[i]) return;
    this.lv[i] = this.lv[i]! + l;
    if (fixed) this.fx[i] = 1;
  }

  erase(x: number, y: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.m[y * this.w + x] = 0;
  }

  filled(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    return this.m[y * this.w + x]! > 0;
  }

  rect(x: number, y: number, w: number, h: number, mt: Mat, l = 0): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, mt, l);
  }

  /** Залитый эллипс с дробным центром и радиусами. */
  ell(cx: number, cy: number, rx: number, ry: number, mt: Mat, l = 0): void {
    const x0 = Math.floor(cx - rx - 1);
    const x1 = Math.ceil(cx + rx + 1);
    const y0 = Math.floor(cy - ry - 1);
    const y1 = Math.ceil(cy + ry + 1);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / (rx + 0.25);
        const dy = (y + 0.5 - cy) / (ry + 0.25);
        if (dx * dx + dy * dy <= 1) this.px(x, y, mt, l);
      }
  }

  /** Повёрнутый эллипс (угол в радианах). */
  rell(cx: number, cy: number, rx: number, ry: number, ang: number, mt: Mat, l = 0): void {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const r = Math.max(rx, ry) + 1;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const u = (dx * c + dy * s) / (rx + 0.25);
        const v = (-dx * s + dy * c) / (ry + 0.25);
        if (u * u + v * v <= 1) this.px(x, y, mt, l);
      }
  }

  eraseEll(cx: number, cy: number, rx: number, ry: number): void {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++)
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        const dx = (x + 0.5 - cx) / (rx + 0.25);
        const dy = (y + 0.5 - cy) / (ry + 0.25);
        if (dx * dx + dy * dy <= 1) this.erase(x, y);
      }
  }

  /** Линия толщиной th (кисть-квадрат). */
  line(x0: number, y0: number, x1: number, y1: number, mt: Mat, l = 0, th = 1): void {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 1.5));
    const r0 = Math.floor((th - 1) / 2);
    for (let k = 0; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n;
      const y = y0 + ((y1 - y0) * k) / n;
      for (let j = 0; j < th; j++) for (let i = 0; i < th; i++) this.px(Math.round(x) + i - r0, Math.round(y) + j - r0, mt, l);
    }
  }

  /** Линия, сужающаяся от th0 к th1 (лапы, хвосты, щупальца). */
  taper(x0: number, y0: number, x1: number, y1: number, th0: number, th1: number, mt: Mat, l = 0): void {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const r = (th0 + (th1 - th0) * t) / 2;
      this.ell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, Math.max(0.2, r - 0.5), Math.max(0.2, r - 0.5), mt, l);
    }
  }

  /** Многоугольник (точки парами x,y), заливка по чётности. */
  poly(pts: number[], mt: Mat, l = 0): void {
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 1; i < pts.length; i += 2) {
      y0 = Math.min(y0, pts[i]!);
      y1 = Math.max(y1, pts[i]!);
    }
    const n = pts.length / 2;
    const xs: number[] = [];
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const sy = y + 0.5;
      xs.length = 0;
      for (let i = 0; i < n; i++) {
        const ax = pts[i * 2]!;
        const ay = pts[i * 2 + 1]!;
        const bx = pts[((i + 1) % n) * 2]!;
        const by = pts[((i + 1) % n) * 2 + 1]!;
        if (ay <= sy !== by <= sy) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]!); x < Math.round(xs[k + 1]!); x++) this.px(x, y, mt, l);
    }
  }

  /** Светящийся пиксель. */
  glow(x: number, y: number, c: string): void {
    this.px(x, y, glowMat(c), 0, true);
  }

  /** Полупрозрачный мазок поверх (дым, брызги, след). */
  soft(x: number, y: number, c: string, a: number): void {
    this.softs.push({ x: Math.round(x), y: Math.round(y), c, a });
  }

  /** Сдвинуть рисунок целиком (покачивание кадра). */
  shift(dx: number, dy: number): void {
    const { w, h } = this;
    const m = this.m.slice();
    const lv = this.lv.slice();
    const fx = this.fx.slice();
    const g = this.grp.slice();
    this.m.fill(0);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const sx = x - dx;
        const sy = y - dy;
        if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
        const i = y * w + x;
        const j = sy * w + sx;
        this.m[i] = m[j]!;
        this.lv[i] = lv[j]!;
        this.fx[i] = fx[j]!;
        this.grp[i] = g[j]!;
      }
  }

  /** Собрать кадр: объём, контур, контровой свет. Возвращает картинку и слой свечения. */
  build(o: BuildOpts = {}): { pix: Pix; glow: Pix | null; eye: [number, number] | null } {
    const { w, h } = this;
    const pix = new Pix(w, h);
    const glow = new Pix(w, h);
    let anyGlow = false;
    // сглаженные маски групп объёма (два прохода блюра 7×7) и их высота по вертикали
    const groups = new Set<number>();
    for (let i = 0; i < w * h; i++) if (this.m[i]) groups.add(this.grp[i]!);
    const R = 3;
    const grpMask = new Map<number, Float32Array>();
    const grpY = new Map<number, [number, number]>();
    for (const g of groups) {
      const a = new Float32Array(w * h);
      let y0 = h;
      let y1 = 0;
      for (let i = 0; i < w * h; i++)
        if (this.m[i] && this.grp[i] === g) {
          a[i] = 1;
          const yy = (i / w) | 0;
          if (yy < y0) y0 = yy;
          if (yy > y1) y1 = yy;
        }
      grpY.set(g, [y0, y1]);
      const t = new Float32Array(w * h);
      const sm = new Float32Array(w * h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let s = 0;
          for (let k = -R; k <= R; k++) {
            const xx = x + k;
            if (xx >= 0 && xx < w) s += a[y * w + xx]!;
          }
          t[y * w + x] = s / (R * 2 + 1);
        }
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          let s = 0;
          for (let k = -R; k <= R; k++) {
            const yy = y + k;
            if (yy >= 0 && yy < h) s += t[yy * w + x]!;
          }
          sm[y * w + x] = s / (R * 2 + 1);
        }
      grpMask.set(g, sm);
    }
    let ex = 0;
    let ey = 0;
    let en = 0;
    const rimC = o.rim;
    const rimA = o.rimA ?? 0.5;
    const dith = o.dither ?? 0.35;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const mi = this.m[i]!;
        if (!mi) continue;
        const mt = this.mats[mi - 1]!;
        if (mt.emit) {
          const c = mt.ramp[0]!;
          pix.set(x, y, c);
          glow.set(x, y, c);
          anyGlow = true;
          ex += x;
          ey += y;
          en++;
          continue;
        }
        const n = mt.ramp.length - 1;
        let L = (mt.base ?? n * 0.55) + this.lv[i]!;
        if (!this.fx[i]) {
          const g = this.grp[i]!;
          const s = grpMask.get(g)!;
          const at = (xx: number, yy: number): number => (xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : s[yy * w + xx]!);
          const gx = at(x + 1, y) - at(x - 1, y);
          const gy = at(x, y + 1) - at(x, y - 1);
          const gl = Math.hypot(gx, gy);
          // свет сверху-слева: нормаль наружу = −градиент
          const d = gl > 0.001 ? ((-gx / gl) * -0.5 + (-gy / gl) * -0.86) * Math.min(1, gl * 3) : 0;
          const [gy0, gy1] = grpY.get(g)!;
          const v = gy1 > gy0 ? (y - gy0) / (gy1 - gy0) : 0.5;
          // кромка: верхний ряд ярче, нижний темнее
          const same = (xx: number, yy: number): boolean => this.filled(xx, yy) && this.grp[yy * w + xx] === g;
          const edge = !same(x, y - 1) ? 0.6 : !same(x, y + 1) ? -0.5 : 0;
          L += (d * 1.3 + (0.5 - v) * 1.1 + edge) * (mt.soft ?? 1);
        }
        L += (BAYER[(x & 1) + (y & 1) * 2]! - 0.375) * dith;
        let c = mt.ramp[Math.max(0, Math.min(n, Math.round(L)))]!;
        // контровой свет: верхняя кромка
        if (rimC && !mt.norim && !this.filled(x, y - 1)) {
          c = mix(c, rimC, 0.45);
          glow.set(x, y, rimC, Math.round(255 * rimA));
          anyGlow = true;
        }
        pix.set(x, y, c, mt.alpha !== undefined ? Math.round(255 * mt.alpha) : 255);
      }
    if (!o.noOutline) {
      const out = o.out ?? '#07040d';
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (this.filled(x, y)) continue;
          if (this.filled(x - 1, y) || this.filled(x + 1, y) || this.filled(x, y - 1) || this.filled(x, y + 1)) pix.set(x, y, out);
        }
    }
    for (const s of this.softs) {
      if (s.x < 0 || s.y < 0 || s.x >= w || s.y >= h) continue;
      if (pix.get(s.x, s.y) > 0) continue;
      pix.set(s.x, s.y, s.c, Math.round(255 * s.a));
    }
    const eye: [number, number] | null = this.eye ? [this.eye[0] + 0.5, this.eye[1] + 0.5] : en ? [ex / en + 0.5, ey / en + 0.5] : null;
    return { pix, glow: anyGlow ? glow : null, eye };
  }
}

/** Кадр врага: обычный кадр + светящийся двойник и точка глаз (от якоря). */
export interface MobFrame extends Frame {
  glow: Frame | null;
  /** Центр светящихся пикселей относительно якоря (для ореола). */
  eye: [number, number] | null;
}

const PAGE = 1024;

/** Свои листы спрайтов врагов (общий атлас не трогаем: в него рисуют и герой, и мир). */
export class Sheet {
  private pages: { c: HTMLCanvasElement; g: CanvasRenderingContext2D }[] = [];
  private sx = PAGE;
  private sy = 0;
  private shelf = 0;

  get bytes(): number {
    return this.pages.length * PAGE * PAGE * 4;
  }

  private alloc(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D, number, number] {
    if (this.sx + w + 1 > PAGE) {
      this.sx = 0;
      this.sy += this.shelf + 1;
      this.shelf = 0;
    }
    if (!this.pages.length || this.sy + h > PAGE) {
      const c = makeCanvas(PAGE, PAGE);
      const g = c.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      this.pages.push({ c, g });
      this.sx = 0;
      this.sy = 0;
      this.shelf = 0;
    }
    const pg = this.pages[this.pages.length - 1]!;
    const r: [HTMLCanvasElement, CanvasRenderingContext2D, number, number] = [pg.c, pg.g, this.sx, this.sy];
    this.sx += w + 1;
    this.shelf = Math.max(this.shelf, h);
    return r;
  }

  add(pix: Pix, glow: Pix | null, ax: number, ay: number, eye: [number, number] | null): MobFrame {
    const { w, h } = pix;
    const bw = (w * 2 + 1) * (glow ? 3 : 2) + 2;
    const [c, g, x0, y0] = this.alloc(bw, h);
    const src = pix.toCanvas();
    const put = (img: HTMLCanvasElement, x: number, flip: boolean): void => {
      if (!flip) g.drawImage(img, x, y0);
      else {
        g.save();
        g.translate(x + w, y0);
        g.scale(-1, 1);
        g.drawImage(img, 0, 0);
        g.restore();
      }
    };
    put(src, x0, false);
    put(src, x0 + w + 1, true);
    // белая копия: пиксели те же, цвет белый
    const wp = new Pix(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = pix.get(x, y);
        if (a > 0) wp.set(x, y, '#ffffff', a);
      }
    const wc = wp.toCanvas();
    const wx = x0 + w * 2 + 2;
    put(wc, wx, false);
    put(wc, wx + w + 1, true);
    let gf: Frame | null = null;
    if (glow) {
      const gc = glow.toCanvas();
      const gx = x0 + (w * 2 + 1) * 2 + 2;
      put(gc, gx, false);
      put(gc, gx + w + 1, true);
      gf = { x: gx, y: y0, w, h, ax, ay, fx: gx + w + 1, fy: y0, wx: gx, wy: y0, src: c };
    }
    return { x: x0, y: y0, w, h, ax, ay, fx: x0 + w + 1, fy: y0, wx, wy: y0, src: c, glow: gf, eye: eye ? [eye[0] - ax, eye[1] - ay] : null };
  }
}

let sheet: Sheet | null = null;
export function mobSheet(): Sheet {
  return (sheet ??= new Sheet());
}

/** Генератор пишет в пакет своей зоны. После выхода глобальная ссылка не удерживает его страницы. */
export function withMobSheet<T>(target: Sheet, build: () => T): T {
  const previous = sheet;
  sheet = target;
  try { return build(); }
  finally { sheet = previous; }
}

/** Цвет #rrggbb темнее/светлее на k (−1..1). */
export function shade(c: string, k: number): string {
  return k < 0 ? mix(c, '#000000', -k) : mix(c, '#ffffff', k);
}

/** Яркость цвета 0..1 (для проверок контраста). */
export function luma(c: string): number {
  const [r, g, b] = hexRgb(c);
  return (r * 0.299 + g * 0.587 + b * 0.114) / 255;
}
