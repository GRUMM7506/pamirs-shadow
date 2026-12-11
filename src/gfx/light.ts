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
import { bakeScale, HD } from './hd';
import { graphics } from './graphics';
import { ByteBudgetCache, RENDER_CACHE_BUDGET, rgbaBytes } from './resource-cache';

/**
 * Шаг карты освещённости в логических пикселях. Мягкая карта вдвое мельче; точная —
 * в полный логический размер. Пресеты выбирают прежний режим по HD, пользовательский
 * выбор независим от него. На CPU сглаженное растяжение иногда дороже точной карты.
 */
export function lightStep(): number {
  return graphics().lightDetail === 2 ? 1 : 2;
}

/** Размер карты освещённости (с рамкой в пиксель): по нему post.ts готовит виньетку для карты. */
export function lightMapSize(step: number): { w: number; h: number } {
  return { w: VIEW_W / step + 2, h: VIEW_H / step + 2 };
}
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

/** Готовые спрайты: обычно кладутся пиксель в пиксель; самые большие ореолы растягиваются. */
// цвет → размер → спрайт: поиск без склейки строк (сотни вызовов за кадр не мусорят в памяти)
const sized = { c: new Map<string, Map<number, HTMLCanvasElement>>(), g: new Map<string, Map<number, HTMLCanvasElement>>() };
const sprites = new ByteBudgetCache<HTMLCanvasElement, { canvas: HTMLCanvasElement; kind: 'c' | 'g'; color: string; size: number }>('light-sprites', RENDER_CACHE_BUDGET.lights, {
  maxEntries: 900,
  track: true,
  onRemove: (entry, canvas) => {
    const bySize = sized[entry.kind].get(entry.color);
    if (bySize?.get(entry.size) !== canvas) return;
    bySize.delete(entry.size);
    if (!bySize.size) sized[entry.kind].delete(entry.color);
  },
});
function sprite(kind: 'c' | 'g', color: string, size: number): HTMLCanvasElement {
  const hit = sprites.get(sized[kind].get(color)?.get(size));
  if (hit) return hit.canvas;
  const bytes = rgbaBytes(size, size);
  sprites.prepare(bytes);
  const c = makeCanvas(size, size);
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
  if (sprites.set(c, { canvas: c, kind, color, size }, bytes)) {
    let bySize = sized[kind].get(color);
    if (!bySize) sized[kind].set(color, (bySize = new Map()));
    bySize.set(size, c);
  }
  return c;
}

/** Диаметр в настоящих пикселях, округлённый до шага: мало разных спрайтов, размер почти точный. */
function quant(d: number): number {
  const step = d < 48 ? 4 : d < 160 ? 8 : 16;
  return Math.max(4, Math.round(d / step) * step);
}

// Большой ореол — гладкий градиент. На 4× лампа с фитилём доходила до 2400×2400
// (22 MiB на почти одинаковый размер); одного исходника 1024×1024 достаточно.
const MAX_GLOW_SIZE = 1024;

/**
 * Нарисовать гладкий цветной ореол радиуса r с центром в (x, y) готовым спрайтом.
 * Для ореолов больше 1024 настоящих пикселей исходник растягивается со сглаживанием.
 * Режим наложения и прозрачность задаёт вызывающий.
 */
export function drawGlow(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
  const S = HD.s;
  const d = quant(r * 2 * S);
  const l = d / S;
  const size = Math.min(d, MAX_GLOW_SIZE);
  const smooth = ctx.imageSmoothingEnabled;
  if (size < d) ctx.imageSmoothingEnabled = true;
  ctx.drawImage(sprite('g', color, size), Math.round((x - l / 2) * S) / S, Math.round((y - l / 2) * S) / S, l, l);
  if (size < d) ctx.imageSmoothingEnabled = smooth;
}

const COS = new Float32Array(RAYS);
const SIN = new Float32Array(RAYS);
for (let i = 0; i < RAYS; i++) {
  COS[i] = Math.cos((i / RAYS) * Math.PI * 2);
  SIN[i] = Math.sin((i / RAYS) * Math.PI * 2);
}

const occludes = (t: number): boolean => isSolid(t) || t === T.FAKE;

export class LightLayer {
  /** Карта освещения перерисовывается каждый кадр — может жить на видеокарте. */
  canvas = makeCanvas(VIEW_W / 2 + 2, VIEW_H / 2 + 2, true);
  ctx = this.canvas.getContext('2d')!;
  private step = 2;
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
   * Ореолы неподвижных огоньков комнаты: каждый рисуется в холст комнаты один раз, когда
   * впервые попадает в кадр, а кадр берёт этот холст одним вызовом. В городе это 40–60
   * спрайтов за кадр → один (плюс живая доля мерцающих). Холст — в масштабе запекания (≤2):
   * ореолы мягкие, на 3–4× растяжение незаметно.
   */
  private stat: HTMLCanvasElement | null = null;
  private statMap: Tilemap | null = null;
  private statWant = 0;
  private statK = 1;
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
  private castRays(map: Tilemap, ox: number, oy: number, r: number, stride: number): void {
    const ray = this.ray;
    const tx0 = Math.floor(ox / TILE);
    const ty0 = Math.floor(oy / TILE);
    for (let i = 0; i < RAYS; i += stride) {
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

  /** Холст запечённых ореолов для этой комнаты (если комната не слишком велика). */
  private staticCanvas(map?: Tilemap): HTMLCanvasElement | null {
    if (!map) {
      this.stat = null;
      this.statMap = null;
      return null;
    }
    const want = bakeScale();
    if (this.statMap !== map || this.statWant !== want) {
      this.statMap = map;
      this.statWant = want;
      this.statKeys.clear();
      const w = map.pw + STATIC_PAD * 2;
      const h = map.ph + STATIC_PAD * 2;
      // большая комната на 2× — холст в 1×, огромная — без запекания
      const k = w * h * want * want <= STATIC_MAX ? want : w * h <= STATIC_MAX ? 1 : 0;
      this.statK = k;
      if (!k) this.stat = null;
      else {
        const cw = Math.ceil(w * k);
        const ch = Math.ceil(h * k);
        if (this.stat && this.stat.width === cw && this.stat.height === ch) this.stat.getContext('2d')!.clearRect(0, 0, cw, ch);
        else {
          // дорисовывается понемногу, пока игрок идёт по комнате: в обычной памяти каждый новый ореол
          // заново грузил бы на видеокарту весь холст. Пусть живёт там, а если видеопамять потеряется —
          // ореолы просто нарисуются заново, когда попадут в кадр.
          const c = (this.stat = makeCanvas(cw, ch, true));
          c.addEventListener('contextrestored', () => {
            if (this.stat !== c) return;
            this.statKeys.clear();
            c.getContext('2d')!.setTransform(this.statK, 0, 0, this.statK, 0, 0);
          });
        }
        this.stat.getContext('2d')!.setTransform(k, 0, 0, k, 0, 0);
      }
    }
    return this.stat;
  }

  /** Запечь ореол с данной яркостью (один раз на огонёк и яркость). */
  private bakeStatic(st: HTMLCanvasElement, l: LightSrc, R: number, a: number): void {
    const key = (Math.round(l.x * 2) * 73856093) ^ (Math.round(l.y * 2) * 19349663) ^ (Math.round(R * 4) * 83492791) ^ Math.round(a * 997) ^ (l.color.charCodeAt(1) << 20) ^ (l.color.charCodeAt(3) << 12) ^ (l.color.charCodeAt(5) << 4);
    if (this.statKeys.has(key)) return;
    this.statKeys.add(key);
    const c = st.getContext('2d')!;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, a);
    drawGlow(c, l.color, l.x + STATIC_PAD, l.y + STATIC_PAD, R);
    c.globalAlpha = 1;
  }

  /**
   * Наложить свет. grade — виньетка и тон зоны в размере карты освещённости: оба слоя
   * умножаются на кадр, поэтому их можно перемножить заранее на маленькой карте и положить
   * на экран одним проходом вместо двух (на машине без видеокарты каждый — 1–3 мс).
   * Возвращает true, если виньетка уже легла вместе со светом.
   */
  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, time: number, map?: Tilemap, grade?: HTMLCanvasElement | null): boolean {
    const detail = graphics();
    const dark = this.darkness;
    let graded = false;
    if (dark > 0.01) {
      const key = this.tint + dark.toFixed(2);
      if (key !== this.ambientKey) {
        this.ambientKey = key;
        // фоновый свет: чем темнее зона, тем ближе к её оттенку (слегка приподнятому, чтобы тени не были чёрной дырой)
        const [r, g, b] = hexRgb(mix(this.tint, '#ffffff', 0.04));
        const k = 1 - dark;
        this.ambient = `rgb(${Math.round(255 * k + r * dark)},${Math.round(255 * k + g * dark)},${Math.round(255 * k + b * dark)})`;
      }
      const LS = lightStep();
      const sz = lightMapSize(LS);
      // сменился шаг карты или размер кадра (окно растянули, телефон повернули)
      if (LS !== this.step || this.canvas.width !== sz.w || this.canvas.height !== sz.h) {
        this.step = LS;
        this.canvas = makeCanvas(sz.w, sz.h, true);
        this.ctx = this.canvas.getContext('2d')!;
      }
      const BW = this.canvas.width;
      const BH = this.canvas.height;
      const lc = this.ctx;
      lc.globalCompositeOperation = 'source-over';
      lc.globalAlpha = 1;
      lc.fillStyle = this.ambient;
      lc.fillRect(0, 0, BW, BH);
      lc.globalCompositeOperation = 'lighter';
      const shadows = map !== undefined && dark >= 0.4 && detail.shadows > 0;
      const rayStride = detail.shadows === 1 ? 2 : 1;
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
          this.castRays(map, l.x, l.y, l.r * f, rayStride);
          const ray = this.ray;
          const fx = (l.x - camX) / LS + 1;
          const fy = (l.y - camY) / LS + 1;
          lc.save();
          lc.beginPath();
          for (let k = 0; k < RAYS; k += rayStride) {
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
      if (grade && grade.width === BW) {
        lc.globalCompositeOperation = 'multiply';
        lc.globalAlpha = 1;
        lc.drawImage(grade, 0, 0);
        graded = true;
      }
      lc.globalCompositeOperation = 'source-over';
      ctx.globalCompositeOperation = 'multiply';
      ctx.imageSmoothingEnabled = LS > 1;
      ctx.drawImage(this.canvas, 1, 1, BW - 2, BH - 2, 0, 0, VIEW_W, VIEW_H);
      ctx.globalCompositeOperation = 'source-over';
    }

    // Видимость и радиусы света остаются прежними; настройка меняет только ореолы поверх.
    if (detail.glow === 0) {
      ctx.imageSmoothingEnabled = false;
      return graded;
    }
    const glowAlpha = detail.glow / 2;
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
      if (st && l.fixed) {
        if (!l.flicker) {
          this.bakeStatic(st, l, R, l.glow);
          continue;
        }
        // мерцающий: у половины огней в холсте средняя яркость и всё; у другой половины
        // в холсте — нижняя граница, а в кадре дорисовывается только живая добавка
        if (hash2(Math.round(l.x), Math.round(l.y), 53) < 0.5) {
          this.bakeStatic(st, l, R, l.glow * (1 - l.flicker * 0.5));
          continue;
        }
        this.bakeStatic(st, l, R, l.glow * (1 - l.flicker));
        const live = l.glow * l.flicker * (1 - flick(time, l.x * 0.37 + l.y * 0.11));
        if (live < 0.01) continue;
        ctx.globalAlpha = Math.min(1, live) * glowAlpha;
        drawGlow(ctx, l.color, sx, sy, R);
        continue;
      }
      const f = l.flicker ? 1 - l.flicker * flick(time, l.x * 0.37 + l.y * 0.11) : 1;
      ctx.globalAlpha = Math.min(1, l.glow * f) * glowAlpha;
      drawGlow(ctx, l.color, sx, sy, R);
    }
    ctx.globalAlpha = 1;
    if (st && this.statKeys.size) {
      const k = this.statK;
      ctx.globalAlpha = glowAlpha;
      ctx.imageSmoothingEnabled = k < HD.s;
      ctx.drawImage(st, (camX + STATIC_PAD) * k, (camY + STATIC_PAD) * k, VIEW_W * k, VIEW_H * k, 0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
    return graded;
  }
}
