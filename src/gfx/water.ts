/**
 * Вода и лава. Толща запекается один раз на комнату (цвет густеет с глубиной), а в кадре
 * рисуются только живые части: отражение того, что над водой (полосы кадра, перевёрнутые и
 * колеблемые рябью), каустика, волна на поверхности, блики, столбы света в глубине, корка,
 * жар и марево у лавы.
 */
import { TILE, VIEW_H, VIEW_W } from '../config';
import { hash2 } from '../engine/rng';
import { T, type Tilemap } from '../engine/tilemap';
import { hexRgb, makeCanvas, mix, rgba } from './canvas';
import { bakeScale, HD } from './hd';
import { graphics } from './graphics';
import { liquidRects, paintLiquidPixels, submergedSpikeWater, type LiquidRect } from './liquid-textures';
import { drawTiledImage, reserveTiledImage, tiledImageBytes } from './tiled-image';
import { renderGpuCaustics } from './water-gpu';

/** Глубина отражения под поверхностью (логические px). */
const REFL = 30;
/** Плитка каустики (логические px). */
const CT = 48;

/**
 * Для каждого тайла воды — строка поверхности его водоёма (связной области воды):
 * самая верхняя строка, где над водой воздух; если такой нет (затопленный грот) — самая верхняя строка области.
 */
export function waterTops(map: Tilemap): Int32Array {
  const { w, h, data } = map;
  const top = new Int32Array(w * h).fill(-1);
  const stack: number[] = [];
  const cells: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (data[i] !== T.WATER || top[i] !== -1) continue;
    cells.length = 0;
    stack.push(i);
    top[i] = -2;
    let surf = Infinity;
    let high = Infinity;
    while (stack.length) {
      const c = stack.pop()!;
      cells.push(c);
      const x = c % w;
      const y = (c / w) | 0;
      high = Math.min(high, y);
      const up = y > 0 ? data[c - w]! : T.SOLID;
      if (y > 0 && up !== T.WATER && up !== T.SOLID && up !== T.BREAK && up !== T.ICE && up !== T.FAKE)
        surf = Math.min(surf, y);
      for (const n of [
        x > 0 ? c - 1 : -1,
        x < w - 1 ? c + 1 : -1,
        y > 0 ? c - w : -1,
        y < h - 1 ? c + w : -1,
      ]) {
        if (n < 0 || data[n] !== T.WATER || top[n] !== -1) continue;
        top[n] = -2;
        stack.push(n);
      }
    }
    const s = surf === Infinity ? high : surf;
    for (const c of cells) top[c] = s;
  }
  return top;
}

/** Каустика: светлые прожилки по краям ячеек Вороного, плитка бесшовная. */
function bakeCaustic(color: string): HTMLCanvasElement {
  const k = bakeScale();
  const n = CT * k;
  const c = makeCanvas(n, n);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(n, n);
  const d = img.data;
  const pts: number[] = [];
  for (let i = 0; i < 12; i++) pts.push(hash2(i, 1, 33) * n, hash2(i, 2, 33) * n);
  const [r, g, b] = hexRgb(color);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let d1 = 1e9;
      let d2 = 1e9;
      for (let i = 0; i < pts.length; i += 2) {
        for (let oy = -n; oy <= n; oy += n)
          for (let ox = -n; ox <= n; ox += n) {
            const dx = x - pts[i]! - ox;
            const dy = y - pts[i + 1]! - oy;
            const dd = Math.sqrt(dx * dx + dy * dy);
            if (dd < d1) {
              d2 = d1;
              d1 = dd;
            } else if (dd < d2) d2 = dd;
          }
      }
      const e = Math.max(0, 1 - (d2 - d1) / (4 * k));
      const o = (y * n + x) * 4;
      d[o] = r;
      d[o + 1] = g;
      d[o + 2] = b;
      d[o + 3] = Math.pow(e, 3) * 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

interface Span {
  x0: number;
  x1: number;
  y: number;
  lava: boolean;
  /** Глубина под серединой пролёта (px). */
  depth: number;
}

export class Liquids {
  /** Непустые обрезанные участки; у лавы нет отдельной задней подложки. */
  private chunks: (LiquidRect & { body: HTMLCanvasElement; back: HTMLCanvasElement | null })[] = [];
  private width = 0;
  private height = 0;
  private bakeMs = 0;
  private scratchBytes = 0;
  private spans: Span[] = [];
  private light: string;
  private foam: string;
  /** Ряды воды по строкам тайлов: [x0, x1, глубина от поверхности водоёма] в px — каустика ложится на всю толщу, а не только под открытым небом. */
  private rows: number[][] = [];
  /** Искры в толще по строкам тайлов: [x, y, фаза, длина]. */
  private glints: number[][] = [];
  private caustic: HTMLCanvasElement | null = null;
  private causticK = 0;

  constructor(source: Tilemap, water: string, wetSpikeVisuals = false) {
    const started = performance.now();
    const map = submergedSpikeWater(source, wetSpikeVisuals);
    this.light = mix(water, '#ffffff', 0.65);
    this.foam = mix(water, '#ffffff', 0.88);
    const { w, h, data } = map;
    this.width = map.pw;
    this.height = map.ph;
    const rects = liquidRects(map);
    if (!rects.length) return;
    const rgb = hexRgb(water);
    const dark = hexRgb(mix(water, '#020814', 0.72));
    // Глубина считается по целому водоёму, в том числе под островами и навесами.
    const top = waterTops(map);
    // Один ImageData на всю запечку, максимум 256 KiB. putImageData копирует пиксели
    // до повторного использования буфера для следующего слоя.
    const scratchW = Math.max(...rects.map((r) => r.w));
    const scratchH = Math.max(...rects.map((r) => r.h));
    const scratch = new ImageData(scratchW, scratchH);
    this.scratchBytes = scratch.data.byteLength;
    for (const rect of rects) {
      const body = makeCanvas(rect.w, rect.h);
      paintLiquidPixels(map, top, rect, rgb, dark, scratch.data, scratchW, false);
      body.getContext('2d')!.putImageData(scratch, 0, 0, 0, 0, rect.w, rect.h);
      let back: HTMLCanvasElement | null = null;
      if (rect.water) {
        back = makeCanvas(rect.w, rect.h);
        paintLiquidPixels(map, top, rect, rgb, dark, scratch.data, scratchW, true);
        back.getContext('2d')!.putImageData(scratch, 0, 0, 0, 0, rect.w, rect.h);
      }
      this.chunks.push({ ...rect, body, back });
    }
    // ряды воды и искры в толще
    for (let ty = 0; ty < h; ty++) {
      const row: number[] = [];
      const gl: number[] = [];
      let start = -1;
      for (let tx = 0; tx <= w; tx++) {
        const wet = tx < w && data[ty * w + tx] === T.WATER;
        if (wet && start < 0) start = tx;
        else if (!wet && start >= 0) {
          row.push(start * TILE, tx * TILE, (ty - top[ty * w + start]!) * TILE);
          start = -1;
        }
        if (!wet) continue;
        const dep = ty - top[ty * w + tx]!;
        // у самой поверхности блики рисует волна; глубже искры редеют
        if (dep >= 1 && hash2(tx, ty, 41) < 0.42 - Math.min(0.24, dep * 0.02)) {
          gl.push(
            tx * TILE + hash2(tx, ty, 42) * (TILE - 4),
            ty * TILE + 1 + hash2(tx, ty, 43) * (TILE - 2),
            hash2(tx, ty, 44) * 6.2832,
            2 + hash2(tx, ty, 45) * 3,
          );
        }
      }
      this.rows.push(row);
      this.glints.push(gl);
    }
    // пролёты поверхности: подряд идущие тайлы, над которыми воздух
    for (let ty = 0; ty < h; ty++) {
      let start = -1;
      let lava = false;
      for (let tx = 0; tx <= w; tx++) {
        const t = tx < w ? data[ty * w + tx]! : T.SOLID;
        const above = ty > 0 && tx < w ? data[(ty - 1) * w + tx]! : T.SOLID;
        const isSurf =
          (t === T.WATER || t === T.LAVA) &&
          above !== T.WATER &&
          above !== T.LAVA &&
          above !== T.SOLID &&
          above !== T.BREAK &&
          above !== T.ICE &&
          above !== T.FAKE;
        if (isSurf && start >= 0 && (t === T.LAVA) !== lava) {
          this.pushSpan(map, start, tx, ty, lava);
          start = -1;
        }
        if (isSurf && start < 0) {
          start = tx;
          lava = t === T.LAVA;
        } else if (!isSurf && start >= 0) {
          this.pushSpan(map, start, tx, ty, lava);
          start = -1;
        }
      }
    }
    this.bakeMs = performance.now() - started;
  }

  private pushSpan(map: Tilemap, a: number, b: number, ty: number, lava: boolean): void {
    const mid = (a + b) >> 1;
    let depth = 0;
    for (let y = ty; y < map.h; y++) {
      const t = map.data[y * map.w + mid]!;
      if (t !== T.WATER && t !== T.LAVA) break;
      depth += TILE;
    }
    this.spans.push({ x0: a * TILE, x1: b * TILE, y: ty * TILE, lava, depth });
  }

  get empty(): boolean {
    return this.chunks.length === 0;
  }

  /** Оценка RGBA-пикселей; буферы браузера и накладные расходы сюда не входят. */
  memoryStats(): {
    chunks: number;
    canvases: number;
    staticBytes: number;
    reflectionBytes: number;
    causticBytes: number;
    scratchPeakBytes: number;
    previousStaticBytes: number;
    previousScratchBytes: number;
    bakeMs: number;
  } {
    let staticBytes = 0;
    let canvases = 0;
    let hasWater = false;
    for (const c of this.chunks) {
      const n = c.back ? 2 : 1;
      staticBytes += c.w * c.h * 4 * n;
      canvases += n;
      hasWater ||= !!c.back;
    }
    const full = this.empty ? 0 : this.width * this.height * 4;
    return {
      chunks: this.chunks.length,
      canvases,
      staticBytes,
      reflectionBytes: this.pool.reduce((n, c) => n + c.width * c.height * 4, 0),
      causticBytes: this.caustic
        ? this.caustic.width * this.caustic.height * 4 + tiledImageBytes(this.caustic)
        : 0,
      scratchPeakBytes: this.scratchBytes,
      previousStaticBytes: full * (hasWater ? 2 : 1),
      previousScratchBytes: full * 2,
      bakeMs: this.bakeMs,
    };
  }

  /** Высота волны в точке (px, отрицательная — вверх). */
  private wakes: { x:number; y:number; start:number; force:number }[] = [];
  disturb(x:number, y:number, time:number, force:number) {
    const span = this.spans.find(s => !s.lava && x >= s.x0 && x < s.x1 && Math.abs(y-s.y) <= TILE+6);
    if (!span) return;
    if (this.wakes.length >= 8) this.wakes.shift();
    this.wakes.push({ x,y:span.y,start:time,force });
  }

  private wave(x: number, t: number, surface: number): number {
    if (!graphics().waterWaves) return 0;
    let ripple = 0;
    for (const wake of this.wakes) {
      const age = t-wake.start;
      if (age < 0 || age >= 56 || wake.y !== surface) continue;
      const d = Math.abs(x-wake.x)-age*1.45;
      if (Math.abs(d)<18) ripple -= Math.cos(d*.32)*(1-Math.abs(d)/18)*(1-age/56)*wake.force;
    }
    return (ripple +
      Math.sin(x * 0.075 + t * 0.045) * 1.1 +
      Math.sin(x * 0.19 - t * 0.07) * 0.55 +
      Math.sin(x * 0.031 + t * 0.021) * 0.8
    );
  }

  /** Рисуем запечённый слой, исключая полосу воздуха над живой поверхностью. */
  private drawBody(
    ctx: CanvasRenderingContext2D,
    layer: 'body' | 'back',
    camX: number,
    camY: number,
    t: number,
  ): void {
    const sx = Math.max(0, camX);
    const sy = Math.max(0, camY);
    const w = Math.min(this.width - sx, VIEW_W + 1 - (sx - camX));
    const h = Math.min(this.height - sy, VIEW_H + 1 - (sy - camY));
    if (w <= 0 || h <= 0) return;
    const left = sx - camX;
    const top = sy - camY;
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, w, h);
    const ws = HD.s < 2 ? 4 : 2;
    for (const s of this.spans) {
      if (s.lava || s.y + 5 <= sy || s.y >= sy + h) continue;
      const x0 = Math.max(s.x0, sx);
      const x1 = Math.min(s.x1, sx + w);
      if (x1 <= x0) continue;
      const y = Math.max(s.y, sy) - camY;
      const waveY = (x: number): number =>
        Math.max(y, Math.min(sy + h - camY, s.y - camY + 2.5 + this.wave(x, t, s.y)));
      ctx.moveTo(x0 - camX, y);
      ctx.lineTo(x0 - camX, waveY(x0));
      for (let x = x0 + ws; x < x1; x += ws) ctx.lineTo(x - camX, waveY(x));
      ctx.lineTo(x1 - camX, waveY(x1));
      ctx.lineTo(x1 - camX, y);
      ctx.closePath();
    }
    ctx.clip('evenodd');
    // Один общий clip: у границ текстур нет отдельных сглаженных масок и швов.
    for (const c of this.chunks) {
      const source = c[layer];
      if (!source) continue;
      const x0 = Math.max(sx, c.x);
      const y0 = Math.max(sy, c.y);
      const x1 = Math.min(sx + w, c.x + c.w);
      const y1 = Math.min(sy + h, c.y + c.h);
      if (x1 <= x0 || y1 <= y0) continue;
      ctx.drawImage(source, x0 - c.x, y0 - c.y, x1 - x0, y1 - y0, x0 - camX, y0 - camY, x1 - x0, y1 - y0);
    }
    ctx.restore();
  }

  /** Подложка: до героя и врагов. Глушит дальний фон под водой, а сами они остаются видны сквозь обычную толщу. */
  renderBack(ctx: CanvasRenderingContext2D, camX: number, camY: number, t: number): void {
    if (!this.chunks.some((c) => c.back)) return;
    this.drawBody(ctx, 'back', camX, camY, t);
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, t: number): void {
    if (this.empty) return;
    // отражение: то, что уже нарисовано над водой, переворачивается полосами с рябью.
    // Для этого кадр читается посреди отрисовки. Пресет на 1× выбирает лёгкий отлив
    // неба с бегущими полосами, в пользовательском режиме выбор независим от HD.
    // Отражение снимается до толщи (иначе в нём была бы сама вода), а рисуется поверх неё:
    // раньше толща ложилась сверху, и сквозь полупрозрачную воду проступал дальний фон —
    // деревья и холмы «стояли» в воде, обрезанные поверхностью и дном.
    const reflections = graphics().reflections;
    const refl = reflections === 2 ? this.grabReflections(ctx, camX, camY) : 0;
    // толща
    this.drawBody(ctx, 'body', camX, camY, t);
    if (refl > 0) this.drawReflections(ctx, camX, t);
    else if (reflections === 1) this.sheen(ctx, camX, camY, t);
    this.caustics(ctx, camX, camY, t);
    for (const s of this.spans) {
      if (s.x1 < camX - 4 || s.x0 > camX + VIEW_W + 4 || s.y < camY - 60 || s.y > camY + VIEW_H + 8) continue;
      const x0 = Math.max(s.x0, camX - 2);
      const x1 = Math.min(s.x1, camX + VIEW_W + 2);
      const y0 = s.y - camY + 2.5;
      if (s.lava) {
        this.lavaSurface(ctx, s, x0, x1, y0, camX, t);
        continue;
      }
      // столбы света в глубине
      if (s.depth > 28) {
        ctx.globalCompositeOperation = 'lighter';
        const len = Math.min(s.depth - 6, 110);
        const n = Math.ceil((s.x1 - s.x0) / 46);
        for (let i = 0; i < n; i++) {
          const bx = s.x0 + (i + 0.5) * ((s.x1 - s.x0) / n) + Math.sin(t * 0.011 + i * 2.3) * 9;
          if (bx < camX - 40 || bx > camX + VIEW_W + 40) continue;
          const a = 0.05 + 0.04 * Math.sin(t * 0.023 + i * 1.7);
          const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
          g.addColorStop(0, rgba(this.light, a * 1.6));
          g.addColorStop(1, rgba(this.light, 0));
          ctx.fillStyle = g;
          const px = bx - camX;
          const ww = 5 + (i % 3) * 3;
          ctx.beginPath();
          ctx.moveTo(px - ww, y0);
          ctx.lineTo(px + ww, y0);
          ctx.lineTo(px + ww * 2.2 + len * 0.22, y0 + len);
          ctx.lineTo(px - ww * 1.4 + len * 0.22, y0 + len);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      // светлая полоса под поверхностью и сама волна (на 1× — шаг крупнее)
      const ws = HD.s < 2 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(x0 - camX, y0 + 7);
      for (let x = x0; x <= x1; x += ws) ctx.lineTo(x - camX, y0 + this.wave(x, t, s.y));
      // последняя точка — ровно у берега: иначе край волны мигал, пока камера едет
      ctx.lineTo(x1 - camX, y0 + this.wave(x1, t, s.y));
      ctx.lineTo(x1 - camX, y0 + 7);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, y0 - 2, 0, y0 + 7);
      g.addColorStop(0, rgba(this.light, 0.4));
      g.addColorStop(1, rgba(this.light, 0));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.beginPath();
      for (let x = x0; x <= x1; x += ws) {
        const y = y0 + this.wave(x, t, s.y);
        if (x === x0) ctx.moveTo(x - camX, y);
        else ctx.lineTo(x - camX, y);
      }
      ctx.lineTo(x1 - camX, y0 + this.wave(x1, t, s.y));
      ctx.strokeStyle = rgba(this.foam, 0.9);
      ctx.lineWidth = 0.9;
      ctx.stroke();
      // блики: короткие штрихи, вспыхивают и гаснут
      ctx.fillStyle = '#ffffff';
      const c0 = Math.floor(x0 / 11);
      const c1 = Math.floor(x1 / 11);
      for (let c = c0; c <= c1; c++) {
        const ph = hash2(c, s.y, 3) * 6.28;
        const tw = Math.sin(t * 0.06 + ph);
        if (tw < 0.55) continue;
        const gx = c * 11 + hash2(c, s.y, 5) * 9;
        if (gx < s.x0 + 1 || gx > s.x1 - 4) continue;
        ctx.globalAlpha = (tw - 0.55) * 2;
        ctx.fillRect(
          gx - camX,
          y0 + this.wave(gx, t, s.y) + 1.5 + hash2(c, 1, 9) * 3,
          2 + hash2(c, 2, 9) * 3,
          0.6,
        );
      }
      ctx.globalAlpha = 1;
    }
  }

  /** Снятые полосы кадра над поверхностями (в этом кадре): холст и куда их класть. */
  private grabs: {
    sc: HTMLCanvasElement;
    x0: number;
    x1: number;
    ys: number;
    R: number;
    dw: number;
    seed: number;
  }[] = [];
  private pool: HTMLCanvasElement[] = [];

  /** Снять (перевёрнутыми) полосы кадра над поверхностями, у которых над водой воздух в пределах экрана. */
  private grabReflections(ctx: CanvasRenderingContext2D, camX: number, camY: number): number {
    const m = ctx.getTransform();
    const S = m.a;
    this.grabs.length = 0;
    let n = 0;
    for (const s of this.spans) {
      if (s.lava) continue;
      if (s.x1 < camX || s.x0 > camX + VIEW_W || s.y < camY || s.y > camY + VIEW_H + 2) continue;
      const x0 = Math.max(s.x0, camX);
      const x1 = Math.min(s.x1, camX + VIEW_W);
      const ys = s.y - camY + 2;
      const R = Math.floor(Math.min(REFL, s.depth - 2, ys));
      if (R < 4 || x1 - x0 < 4) continue;
      const dx = Math.round(m.a * (x0 - camX) + m.e);
      const dy = Math.round(m.d * (ys - R) + m.f);
      const dw = Math.round((x1 - x0) * S);
      const dh = Math.round(R * S);
      if (dy < 0 || dw <= 0) continue;
      let sc = this.pool[n];
      if (!sc || sc.width < dw || sc.height < dh) {
        sc = this.pool[n] = makeCanvas(Math.max(dw, sc?.width ?? 0), Math.max(dh, sc?.height ?? 0), true); // каждый кадр заново
      }
      // копия сразу переворачивается: дальше строки берутся из неё по порядку
      const c2 = sc.getContext('2d')!;
      c2.setTransform(1, 0, 0, -1, 0, dh);
      c2.clearRect(0, 0, dw, dh);
      c2.drawImage(ctx.canvas, dx, dy, dw, dh, 0, 0, dw, dh);
      c2.setTransform(1, 0, 0, 1, 0, 0);
      this.grabs.push({ sc, x0, x1, ys, R, dw, seed: s.x0 * 0.01 });
      n++;
    }
    return n;
  }

  /** Отражение поверх толщи: строки качает плавная волна (соседние строки сдвинуты почти одинаково — без «гребёнки»), тает вглубь. */
  private drawReflections(ctx: CanvasRenderingContext2D, camX: number, t: number): void {
    const S = ctx.getTransform().a;
    const waves = graphics().waterWaves;
    ctx.imageSmoothingEnabled = false;
    for (const g of this.grabs) {
      for (let k = 0; k < g.R; k++) {
        const wob = waves ? Math.sin(k * 0.16 + t * 0.05 + g.seed) * (0.3 + k * 0.035) : 0;
        ctx.globalAlpha = 0.26 * Math.pow(1 - k / g.R, 1.6);
        ctx.drawImage(g.sc, 0, k * S, g.dw, S, g.x0 - camX + wob, g.ys + k, g.x1 - g.x0, 1);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Подделка отражения без чтения кадра: отлив света под поверхностью и полосы, бегущие по ряби. */
  private sheen(ctx: CanvasRenderingContext2D, camX: number, camY: number, t: number): void {
    for (const s of this.spans) {
      if (s.lava) continue;
      if (s.x1 < camX || s.x0 > camX + VIEW_W || s.y < camY - 4 || s.y > camY + VIEW_H + 2) continue;
      const x0 = Math.max(s.x0, camX);
      const x1 = Math.min(s.x1, camX + VIEW_W);
      const ys = s.y - camY + 2;
      const R = Math.min(18, s.depth - 2);
      if (R < 4 || x1 - x0 < 4) continue;
      ctx.fillStyle = this.sheenGrad(ctx, ys, R);
      ctx.fillRect(x0 - camX, ys, x1 - x0, R);
      // полосы: короткие светлые штрихи на разной глубине, плывут и дышат
      ctx.fillStyle = this.light;
      const c0 = Math.floor(x0 / 37);
      const c1 = Math.floor(x1 / 37);
      for (let c = c0; c <= c1; c++) {
        const k = 2 + Math.floor(hash2(c, s.y, 11) * (R - 4));
        const len = 8 + hash2(c, s.y, 12) * 18;
        const gx = c * 37 + hash2(c, s.y, 13) * 20 + Math.sin(t * 0.02 + c) * 3;
        const a = 0.1 + 0.08 * Math.sin(t * 0.05 + c * 1.7);
        const l = Math.max(gx, s.x0);
        const r = Math.min(gx + len, s.x1);
        if (r <= l) continue;
        ctx.globalAlpha = a * (1 - k / R);
        ctx.fillRect(l - camX, ys + k, r - l, 1);
      }
      ctx.globalAlpha = 1;
    }
  }

  private sheenG: CanvasGradient | null = null;
  private sheenY = NaN;
  private sheenR = 0;
  private sheenGrad(ctx: CanvasRenderingContext2D, y: number, R: number): CanvasGradient {
    if (this.sheenG && this.sheenY === y && this.sheenR === R) return this.sheenG;
    const g = ctx.createLinearGradient(0, y, 0, y + R);
    g.addColorStop(0, rgba(this.light, 0.16));
    g.addColorStop(1, rgba(this.light, 0));
    this.sheenG = g;
    this.sheenY = y;
    this.sheenR = R;
    return g;
  }

  /**
   * Каустика и искры по всей толще: под навесами, в затопленных гротах и на глубине тоже.
   * (Раньше прожилки рисовались только прямоугольником под открытой поверхностью — рядом вода была плоской.)
   */
  private caustics(ctx: CanvasRenderingContext2D, camX: number, camY: number, t: number): void {
    if (!graphics().caustics) return;
    const r0 = Math.max(0, Math.floor(camY / TILE));
    const r1 = Math.min(this.rows.length - 1, Math.floor((camY + VIEW_H) / TILE));
    if (r1 < r0) return;
    const k = bakeScale();
    if (!this.caustic || this.causticK !== k) {
      this.causticK = k;
      this.caustic = bakeCaustic(this.light);
    }
    if (!renderGpuCaustics(ctx, this.caustic, this.rows, camX, camY, t, k, VIEW_W, VIEW_H, HD.s)) {
      ctx.globalCompositeOperation = 'lighter';
      // Вся видимая полоса одним drawImage, запас плитки — для любой фазы движения.
      // При максимальном кадре 640 px и bakeScale 2 это 15×2 плитки: около 1 MiB.
      reserveTiledImage(this.caustic, Math.ceil((VIEW_W + 2) / CT) + 1, 2);
      // на 1× — один слой (дешевле), выше — два, они плывут навстречу и дают дрожь
      const layers = HD.s < 2 ? 1 : 2;
      for (let i = 0; i < layers; i++) {
        const tileWidth = (this.caustic.width / k) * (i ? 1.3 : 1);
        const tileHeight = (this.caustic.height / k) * (i ? 0.8 : 1);
        const originX = -camX + (i ? -t * 0.11 : t * 0.07) + i * 17;
        const originY = -camY + (i ? t * 0.05 : -t * 0.03);
        for (let r = r0; r <= r1; r++) {
          const row = this.rows[r]!;
          for (let j = 0; j < row.length; j += 3) {
            const x0 = Math.max(row[j]!, camX - 1);
            const x1 = Math.min(row[j + 1]!, camX + VIEW_W + 1);
            if (x1 <= x0) continue;
            const dep = row[j + 2]!;
            // свет слабеет вглубь, но не гаснет: на дне прожилки ещё видны
            ctx.globalAlpha = 0.05 * Math.max(0.4, 1 - dep / 260);
            const top = dep === 0 ? 3 : 0;
            drawTiledImage(
              ctx,
              this.caustic,
              x0 - camX,
              r * TILE - camY + top,
              x1 - x0,
              TILE - top,
              originX,
              originY,
              tileWidth,
              tileHeight,
            );
          }
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    // искры: короткие штрихи вспыхивают и гаснут где попало в толще
    ctx.fillStyle = this.foam;
    const xa = camX - 6;
    const xb = camX + VIEW_W + 2;
    for (let r = r0; r <= r1; r++) {
      const gl = this.glints[r]!;
      for (let j = 0; j < gl.length; j += 4) {
        const x = gl[j]!;
        if (x < xa || x > xb) continue;
        const tw = Math.sin(t * 0.045 + gl[j + 2]!);
        if (tw < 0.6) continue;
        ctx.globalAlpha = (tw - 0.6) * 1.1;
        ctx.fillRect(x - camX + Math.sin(t * 0.02 + gl[j + 2]!) * 1.5, gl[j + 1]! - camY, gl[j + 3]!, 0.6);
      }
    }
    ctx.globalAlpha = 1;
  }

  private lavaSurface(
    ctx: CanvasRenderingContext2D,
    s: Span,
    x0: number,
    x1: number,
    y0: number,
    camX: number,
    t: number,
  ): void {
    // жар над лавой: тёплое марево дышит
    const hg = ctx.createLinearGradient(0, y0 - 26, 0, y0);
    const pulse = 0.75 + 0.25 * Math.sin(t * 0.05 + s.x0);
    hg.addColorStop(0, 'rgba(255,90,20,0)');
    hg.addColorStop(1, `rgba(255,120,30,${0.22 * pulse})`);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = hg;
    ctx.fillRect(x0 - camX, y0 - 26, x1 - x0, 26);
    ctx.globalCompositeOperation = 'source-over';
    // тёмная корка плывёт пятнами
    ctx.fillStyle = 'rgba(90,20,8,0.75)';
    const c0 = Math.floor((x0 - 20) / 14);
    const c1 = Math.floor((x1 + 20) / 14);
    for (let c = c0; c <= c1; c++) {
      const drift = t * (0.04 + hash2(c, 2, 1) * 0.05);
      const cx = c * 14 + ((drift + hash2(c, 3, 1) * 14) % 14);
      if (cx < s.x0 + 3 || cx > s.x1 - 3) continue;
      const cy = y0 + 5 + hash2(c, 4, 1) * Math.max(0, Math.min(34, s.depth - 12));
      ctx.beginPath();
      ctx.ellipse(cx - camX, cy, 3 + hash2(c, 5, 1) * 4, 1 + hash2(c, 6, 1) * 1.4, 0, 0, 6.2832);
      ctx.fill();
    }
    // раскалённая кромка
    ctx.beginPath();
    for (let x = x0; x <= x1; x += 2) {
      const y = y0 - 1 + Math.sin(x * 0.11 + t * 0.03) * 1.2 + Math.sin(x * 0.27 - t * 0.05) * 0.5;
      if (x === x0) ctx.moveTo(x - camX, y);
      else ctx.lineTo(x - camX, y);
    }
    ctx.strokeStyle = '#fff0a0';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,40,0.6)';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    // пузыри
    for (let c = c0; c <= c1; c++) {
      const per = 90 + Math.floor(hash2(c, 7, 1) * 120);
      const ph = (t + hash2(c, 8, 1) * per) % per;
      if (ph > 22) continue;
      const bx = c * 14 + hash2(c, 9, 1) * 12;
      if (bx < s.x0 + 2 || bx > s.x1 - 2) continue;
      const r = (ph / 22) * 3.2;
      ctx.strokeStyle = rgba('#ffe080', 1 - ph / 22);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(bx - camX, y0, r, Math.PI, 0);
      ctx.stroke();
    }
  }
}
