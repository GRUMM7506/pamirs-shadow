/**
 * Свет. Сцена умножается на карту освещённости (фоновый свет зоны + цветные источники),
 * затем поверх добавляется свечение. Карта в половинном разрешении и растягивается гладко,
 * поэтому на HD-холсте свет ложится плавно. Главный источник (чароғ героя) отбрасывает тени
 * от стен: видимая область считается лучами по сетке тайлов.
 */
import { TILE, VIEW_H, VIEW_W } from '../config';
import { hash2 } from '../engine/rng';
import { isSolid, T, type Tilemap } from '../engine/tilemap';
import { hexRgb, makeCanvas, mix, rgba } from './canvas';
import { HD } from './hd';

const LS = 2; // карта освещённости — в половинном логическом разрешении
const BW = VIEW_W / LS + 2;
const BH = VIEW_H / LS + 2;
const RAYS = 240;
/** На сколько пикселей свет заходит в толщу стены (видна её грань). */
const BITE = 7;

export interface LightSrc {
  x: number;
  y: number;
  r: number;
  color: string;
  /** Яркость цветного свечения 0..1 (0 — только просвет в темноте). */
  glow: number;
  flicker: number;
  /** Отбрасывает тени от стен. */
  cast: boolean;
  /** Декоративный огонёк: в светлых комнатах не трогает карту освещённости, только светится. */
  soft: boolean;
  /** Неподвижный огонёк комнаты: на 1× его ореол запекается в общий холст комнаты. */
  fixed: boolean;
}

/** Самый большой холст запечённых ореолов (пикселей): больше — рисуем по одному. */
const STATIC_MAX = 4_200_000;
/** Запас холста за краями комнаты: ореолы у края вылезают наружу. */
const STATIC_PAD = 96;

/**
 * Мерцание 0..1 для источника: несинхронные синусы (живое пламя) и редкие короткие провалы,
 * как у старого неона или фонаря на ветру. Одно и то же значение — для карты света и ореола.
 */
export function flick(t: number, seed: number): number {
  const v = 0.5 + 0.24 * Math.sin(t * 0.23 + seed) + 0.16 * Math.sin(t * 0.61 + seed * 1.7) + 0.1 * Math.sin(t * 1.37 + seed * 2.3);
  const dip = hash2(Math.floor(t / 6), seed | 0, 41) > 0.975 ? 0.55 : 0;
  return Math.min(1, v + dip);
}

/** Готовые спрайты нужного размера: в кадре кладутся пиксель в пиксель, без растяжения. */
// цвет → размер → спрайт: поиск без склейки строк (сотни вызовов за кадр не мусорят в памяти)
const sized = { c: new Map<string, Map<number, HTMLCanvasElement>>(), g: new Map<string, Map<number, HTMLCanvasElement>>() };
const order: [Map<number, HTMLCanvasElement>, number][] = [];
function sprite(kind: 'c' | 'g', color: string, size: number): HTMLCanvasElement {
  let bySize = sized[kind].get(color);
  if (!bySize) sized[kind].set(color, (bySize = new Map()));
  let c = bySize.get(size);
  if (c) return c;
  if (order.length > 900) {
    // вытесняем самые старые, а не всё разом: иначе при многих цветах кэш пересоздаётся каждый кадр
    for (const [m, k] of order.splice(0, 300)) m.delete(k);
  }
  c = makeCanvas(size, size);
  const ctx = c.getContext('2d')!;
  const h = size / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h);
  if (kind === 'c') {
    // пятно для карты освещённости: цвет источника, подмешанный к белому
    const lit = mix(color, '#ffffff', 0.55);
    g.addColorStop(0, rgba(lit, 1));
    g.addColorStop(0.38, rgba(lit, 0.86));
    g.addColorStop(0.68, rgba(lit, 0.42));
    g.addColorStop(0.88, rgba(lit, 0.11));
    g.addColorStop(1, rgba(lit, 0));
  } else {
    g.addColorStop(0, rgba(color, 0.6));
    g.addColorStop(0.18, rgba(color, 0.34));
    g.addColorStop(0.45, rgba(color, 0.13));
    g.addColorStop(0.75, rgba(color, 0.035));
    g.addColorStop(1, rgba(color, 0));
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  bySize.set(size, c);
  order.push([bySize, size]);
  return c;
}

/** Диаметр в настоящих пикселях, округлённый до шага: мало разных спрайтов, размер почти точный. */
function quant(d: number): number {
  const step = d < 48 ? 4 : d < 160 ? 8 : 16;
  return Math.max(4, Math.round(d / step) * step);
}

/**
 * Нарисовать гладкий цветной ореол радиуса r с центром в (x, y) — готовым спрайтом без растяжения.
 * Режим наложения и прозрачность задаёт вызывающий.
 */
export function drawGlow(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
  const S = HD.s;
  const d = quant(r * 2 * S);
  const l = d / S;
  ctx.drawImage(sprite('g', color, d), Math.round((x - l / 2) * S) / S, Math.round((y - l / 2) * S) / S, l, l);
}

const COS = new Float32Array(RAYS);
const SIN = new Float32Array(RAYS);
for (let i = 0; i < RAYS; i++) {
  COS[i] = Math.cos((i / RAYS) * Math.PI * 2);
  SIN[i] = Math.sin((i / RAYS) * Math.PI * 2);
}

const occludes = (t: number): boolean => isSolid(t) || t === T.FAKE;

export class LightLayer {
  canvas = makeCanvas(BW, BH);
  ctx = this.canvas.getContext('2d')!;
  lights: LightSrc[] = [];
  private n = 0;
  /** Темнота 0..1 и её цвет. */
  darkness = 0;
  tint = '#05030a';
  private ambient = '#ffffff';
  private ambientKey = '';
  /** Дальности лучей главного источника (без аллокаций в кадре). */
  private ray = new Float32Array(RAYS);
  /**
   * Ореолы неподвижных огоньков комнаты на 1×: каждый рисуется в холст комнаты один раз,
   * когда впервые попадает в кадр, а кадр берёт этот холст одним вызовом. В городе это
   * 40–60 спрайтов за кадр → один.
   */
  private stat: HTMLCanvasElement | null = null;
  private statMap: Tilemap | null = null;
  private statKeys = new Set<number>();

  begin(): void {
    this.n = 0;
  }

  add(x: number, y: number, r: number, color = '#ffffff', glow = 0, flicker = 0, cast = false, soft = false, fixed = false): void {
    let l = this.lights[this.n];
    if (!l) {
      l = { x: 0, y: 0, r: 0, color: '', glow: 0, flicker: 0, cast: false, soft: false, fixed: false };
      this.lights.push(l);
    }
    l.x = x;
    l.y = y;
    l.r = r;
    l.color = color;
    l.glow = glow;
    l.flicker = flicker;
    l.cast = cast;
    l.soft = soft;
    l.fixed = fixed;
    this.n++;
  }

  /** Лучи по сетке тайлов (DDA): до стены или до радиуса. */
  private castRays(map: Tilemap, ox: number, oy: number, r: number): void {
    const ray = this.ray;
    const tx0 = Math.floor(ox / TILE);
    const ty0 = Math.floor(oy / TILE);
    for (let i = 0; i < RAYS; i++) {
      const dx = COS[i]!;
      const dy = SIN[i]!;
      let tx = tx0;
      let ty = ty0;
      const sx = dx > 0 ? 1 : -1;
      const sy = dy > 0 ? 1 : -1;
      const ddx = dx === 0 ? 1e9 : Math.abs(TILE / dx);
      const ddy = dy === 0 ? 1e9 : Math.abs(TILE / dy);
      let tmx = dx === 0 ? 1e9 : ((dx > 0 ? (tx + 1) * TILE - ox : ox - tx * TILE) / Math.abs(dx));
      let tmy = dy === 0 ? 1e9 : ((dy > 0 ? (ty + 1) * TILE - oy : oy - ty * TILE) / Math.abs(dy));
      let d = r;
      for (let k = 0; k < 24; k++) {
        let t: number;
        if (tmx < tmy) {
          t = tmx;
          tmx += ddx;
          tx += sx;
        } else {
          t = tmy;
          tmy += ddy;
          ty += sy;
        }
        if (t >= r) break;
        if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) continue;
        if (occludes(map.data[ty * map.w + tx]!)) {
          d = Math.min(r, t + BITE);
          break;
        }
      }
      ray[i] = d;
    }
  }

  /** Холст запечённых ореолов для этой комнаты (только на 1×, если комната не слишком велика). */
  private staticCanvas(map?: Tilemap): HTMLCanvasElement | null {
    if (HD.s >= 2 || !map) {
      this.stat = null;
      this.statMap = null;
      return null;
    }
    if (this.statMap !== map) {
      this.statMap = map;
      this.statKeys.clear();
      const w = map.pw + STATIC_PAD * 2;
      const h = map.ph + STATIC_PAD * 2;
      if (w * h > STATIC_MAX) this.stat = null;
      else if (this.stat && this.stat.width === w && this.stat.height === h) this.stat.getContext('2d')!.clearRect(0, 0, w, h);
      else this.stat = makeCanvas(w, h);
    }
    return this.stat;
  }

  private bakeStatic(st: HTMLCanvasElement, l: LightSrc, R: number): void {
    const key = (Math.round(l.x * 2) * 73856093) ^ (Math.round(l.y * 2) * 19349663) ^ (Math.round(R * 4) * 83492791) ^ Math.round(l.glow * 997) ^ (l.color.charCodeAt(1) << 20) ^ (l.color.charCodeAt(3) << 12) ^ (l.color.charCodeAt(5) << 4);
    if (this.statKeys.has(key)) return;
    this.statKeys.add(key);
    const c = st.getContext('2d')!;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, l.glow);
    drawGlow(c, l.color, l.x + STATIC_PAD, l.y + STATIC_PAD, R);
    c.globalAlpha = 1;
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, time: number, map?: Tilemap): void {
    const dark = this.darkness;
    if (dark > 0.01) {
      const key = this.tint + dark.toFixed(2);
      if (key !== this.ambientKey) {
        this.ambientKey = key;
        // фоновый свет: чем темнее зона, тем ближе к её оттенку (слегка приподнятому, чтобы тени не были чёрной дырой)
        const [r, g, b] = hexRgb(mix(this.tint, '#ffffff', 0.04));
        const k = 1 - dark;
        this.ambient = `rgb(${Math.round(255 * k + r * dark)},${Math.round(255 * k + g * dark)},${Math.round(255 * k + b * dark)})`;
      }
      const lc = this.ctx;
      lc.globalCompositeOperation = 'source-over';
      lc.globalAlpha = 1;
      lc.fillStyle = this.ambient;
      lc.fillRect(0, 0, BW, BH);
      lc.globalCompositeOperation = 'lighter';
      const shadows = map !== undefined && dark >= 0.4;
      for (let i = 0; i < this.n; i++) {
        const l = this.lights[i]!;
        if (l.soft && dark < 0.5) continue;
        const f = l.flicker ? 1 - l.flicker * 0.6 * flick(time, l.x * 0.37 + l.y * 0.11) : 1;
        const d = quant((l.r * f * 2) / LS);
        const rr = d / 2;
        const sx = Math.round((l.x - camX) / LS + 1);
        const sy = Math.round((l.y - camY) / LS + 1);
        if (sx < -rr || sy < -rr || sx > BW + rr || sy > BH + rr) continue;
        const c = sprite('c', l.color, d);
        if (l.cast && shadows) {
          // немного рассеянного света проходит и в тень
          lc.globalAlpha = 0.22;
          lc.drawImage(c, sx - rr, sy - rr);
          lc.globalAlpha = 1;
          this.castRays(map, l.x, l.y, l.r * f);
          const ray = this.ray;
          const fx = (l.x - camX) / LS + 1;
          const fy = (l.y - camY) / LS + 1;
          lc.save();
          lc.beginPath();
          for (let k = 0; k < RAYS; k++) {
            const d2 = ray[k]! / LS;
            const px = fx + COS[k]! * d2;
            const py = fy + SIN[k]! * d2;
            if (k === 0) lc.moveTo(px, py);
            else lc.lineTo(px, py);
          }
          lc.closePath();
          lc.clip();
          lc.drawImage(c, sx - rr, sy - rr);
          lc.restore();
        } else lc.drawImage(c, sx - rr, sy - rr);
      }
      lc.globalCompositeOperation = 'source-over';
      ctx.globalCompositeOperation = 'multiply';
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.canvas, 1, 1, BW - 2, BH - 2, 0, 0, VIEW_W, VIEW_H);
      ctx.globalCompositeOperation = 'source-over';
    }

    // цветное свечение поверх (спрайты уже нужного размера — сглаживание не нужно)
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'lighter';
    const st = this.staticCanvas(map);
    for (let i = 0; i < this.n; i++) {
      const l = this.lights[i]!;
      if (l.glow <= 0) continue;
      const sx = l.x - camX;
      const sy = l.y - camY;
      const R = l.r * 1.25;
      if (sx < -R || sy < -R || sx > VIEW_W + R || sy > VIEW_H + R) continue;
      if (st && l.fixed && !l.flicker) {
        this.bakeStatic(st, l, R);
        continue;
      }
      const f = l.flicker ? 1 - l.flicker * flick(time, l.x * 0.37 + l.y * 0.11) : 1;
      ctx.globalAlpha = Math.min(1, l.glow * f);
      drawGlow(ctx, l.color, sx, sy, R);
    }
    ctx.globalAlpha = 1;
    if (st && this.statKeys.size) ctx.drawImage(st, camX + STATIC_PAD, camY + STATIC_PAD, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
  }
}
