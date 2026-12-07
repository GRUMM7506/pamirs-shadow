/**
 * Фоны зон. Каждый фон — это небо и 4–5 слоёв с параллаксом, написанных кодом в двойном
 * разрешении: гладкие градиенты, хребты с гранями и снегом, дымка между слоями, облака,
 * мерцающие звёзды. Дальние слои светлее и мягче ближних (воздушная перспектива).
 */
import { VIEW_H, VIEW_W } from '../config';
import { hash2, noise2, Rng } from '../engine/rng';
import type { ZoneId } from '../world/zones';
import { makeCanvas, mix, rgba } from './canvas';
import { drawText } from './font';
import { bakeScale, snap } from './hd';
import { drawGlow } from './light';

/** Ширина слоя в логических пикселях (слой повторяется по X). */
const LW = 960;

export interface BgLayer {
  canvas: HTMLCanvasElement;
  /** Во сколько раз холст слоя крупнее логических пикселей. */
  scale: number;
  fx: number;
  fy: number;
  /** y верхнего края при камере у пола комнаты. */
  y: number;
  /** Чем залить всё, что ниже слоя. */
  fill: string | null;
  /** Плотность дымки, которая ложится поверх слоя (0 — нет). */
  mist: number;
}

interface Blink {
  layer: number;
  x: number;
  y: number;
  color: string;
  period: number;
  phase: number;
  r: number;
}

export interface Background {
  sky: HTMLCanvasElement;
  layers: BgLayer[];
  mist: HTMLCanvasElement | null;
  clouds: HTMLCanvasElement | null;
  cloudY: number;
  cloudAlpha: number;
  /** Мерцающие звёзды: x, y, фаза, размер. */
  stars: Float32Array;
  starColor: string;
  blinks: Blink[];
  /** Масштаб, в котором запечены слои. */
  k: number;
}

type Ctx = CanvasRenderingContext2D;

// ───────────── шум и общие помощники ─────────────

/** Периодический по x шум: x01 ∈ [0,1), cells — число узлов решётки на период. */
function pfbm(x01: number, cells: number, seed: number, oct: number, ridged = 0): number {
  let v = 0;
  let amp = 0.5;
  let c = cells;
  let norm = 0;
  for (let o = 0; o < oct; o++) {
    const xx = x01 * c;
    const i = Math.floor(xx);
    const f = xx - i;
    const a = hash2(i % c, o, seed);
    const b = hash2((i + 1) % c, o, seed);
    const u = f * f * (3 - 2 * f);
    let n = a + (b - a) * u;
    if (ridged > 0) n = n * (1 - ridged) + (1 - Math.abs(2 * n - 1)) * ridged;
    v += amp * n;
    norm += amp;
    amp *= 0.5;
    c *= 2;
  }
  return v / norm;
}

/** Холст слоя: рисуем в логических координатах, пиксели — в scale раз мельче. */
function layerCanvas(h: number, scale: number): [HTMLCanvasElement, Ctx] {
  const c = makeCanvas(LW * scale, h * scale);
  const ctx = c.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function vgrad(ctx: Ctx, y0: number, y1: number, stops: [number, string][]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}

/** Размытие холста: уменьшить и растянуть обратно (работает везде, без ctx.filter). */
export function blurred(src: HTMLCanvasElement, k: number): HTMLCanvasElement {
  const w = Math.max(1, Math.round(src.width / k));
  const h = Math.max(1, Math.round(src.height / k));
  const small = makeCanvas(w, h);
  const sc = small.getContext('2d')!;
  sc.imageSmoothingEnabled = true;
  sc.imageSmoothingQuality = 'high';
  sc.drawImage(src, 0, 0, w, h);
  const out = makeCanvas(src.width, src.height);
  const oc = out.getContext('2d')!;
  oc.imageSmoothingEnabled = true;
  oc.imageSmoothingQuality = 'high';
  oc.drawImage(small, 0, 0, src.width, src.height);
  return out;
}

/** Мягкая текстура облаков/дымки, бесшовная по X. Запекается мелко и растягивается гладко. */
export function softNoise(w: number, h: number, seed: number, color: string, sx: number, sy: number, cut: number, gain: number, shape: (ty: number) => number): HTMLCanvasElement {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  for (let y = 0; y < h; y++) {
    const sh = shape(y / (h - 1));
    for (let x = 0; x < w; x++) {
      const t = x / w;
      const n = (o: number): number => noise2((x + o) / sx, y / sy, seed) * 0.6 + noise2((x + o) / (sx * 0.45), y / (sy * 0.5), seed + 9) * 0.28 + noise2((x + o) / (sx * 0.2), y / (sy * 0.25), seed + 19) * 0.12;
      const v = n(0) * (1 - t) + n(-w) * t;
      const a = Math.max(0, Math.min(1, (v - cut) * gain)) * sh;
      const i = (y * w + x) * 4;
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ───────────── небо ─────────────

interface SkyOpts {
  stops: [number, string][];
  stars: number;
  starsTo: number;
  starColor: string;
  milky?: boolean;
  moon?: { x: number; y: number; r: number; color: string; crescent?: number; halo: number };
  sun?: { x: number; y: number; r: number; color: string; halo: string };
  /** Зарево у горизонта: цвет, высота центра, сила. */
  glow?: { color: string; y: number; a: number; rx: number; ry: number; x?: number }[];
  /** Статичные перистые полосы. */
  bands?: { color: string; y: number; h: number; a: number; seed: number };
}

function bakeSky(o: SkyOpts, seed: number): { canvas: HTMLCanvasElement; stars: Float32Array } {
  const BAKE = bakeScale();
  const c = makeCanvas(VIEW_W * BAKE, VIEW_H * BAKE);
  const ctx = c.getContext('2d')!;
  ctx.scale(BAKE, BAKE);
  ctx.fillStyle = vgrad(ctx, 0, VIEW_H, o.stops);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const rng = new Rng(seed);
  if (o.milky) {
    // млечный путь: туманная полоса из мягких пятен и звёздной пыли
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) {
      const t = rng.next();
      const x = -20 + t * (VIEW_W + 40);
      const y = 18 + t * 96 + (rng.next() - 0.5) * 30;
      const r = rng.range(14, 38);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const col = rng.chance(0.35) ? '#b88cff' : rng.chance(0.5) ? '#7ab0ff' : '#ffd8c8';
      g.addColorStop(0, rgba(col, 0.035));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 1400; i++) {
      const t = rng.next();
      const spread = (rng.next() + rng.next() + rng.next() - 1.5) * 34;
      const x = t * VIEW_W;
      const y = 18 + t * 96 + spread;
      ctx.fillStyle = rgba(rng.chance(0.3) ? '#ffd8f0' : '#d8e4ff', 0.2 + rng.next() * 0.5);
      const s = rng.chance(0.8) ? 0.5 : 1;
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const g of o.glow ?? []) {
    const gx = g.x ?? VIEW_W / 2;
    ctx.save();
    ctx.translate(gx, g.y);
    ctx.scale(g.rx / 100, g.ry / 100);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 100);
    gr.addColorStop(0, rgba(g.color, g.a));
    gr.addColorStop(0.5, rgba(g.color, g.a * 0.4));
    gr.addColorStop(1, rgba(g.color, 0));
    ctx.fillStyle = gr;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillRect(-100, -100, 200, 200);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
  // звёзды: мелкие запекаются, крупные мерцают в кадре
  const tw: number[] = [];
  for (let i = 0; i < o.stars; i++) {
    const x = rng.range(0, VIEW_W);
    const y = rng.range(0, VIEW_H * o.starsTo);
    const fade = 1 - Math.pow(y / (VIEW_H * o.starsTo), 2) * 0.85;
    const b = rng.next();
    if (b > 0.93 && tw.length < 4 * 48) {
      tw.push(x, y, rng.range(0, 6.28), b > 0.985 ? 1.1 : 0.7);
      continue;
    }
    ctx.fillStyle = rgba(b > 0.7 ? '#ffffff' : o.starColor, (0.35 + b * 0.65) * fade);
    const s = b > 0.75 ? 1 : b > 0.35 ? 0.75 : 0.5;
    ctx.fillRect(x, y, s, s);
  }
  if (o.sun) {
    const s = o.sun;
    ctx.globalCompositeOperation = 'lighter';
    for (const [rr, a] of [
      [s.r * 7, 0.22],
      [s.r * 3.2, 0.3],
      [s.r * 1.7, 0.4],
    ] as const) {
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rr);
      g.addColorStop(0, rgba(s.halo, a));
      g.addColorStop(1, rgba(s.halo, 0));
      ctx.fillStyle = g;
      ctx.fillRect(s.x - rr, s.y - rr, rr * 2, rr * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (o.moon) {
    const m = o.moon;
    ctx.globalCompositeOperation = 'lighter';
    for (const [rr, a] of [
      [m.r * 6, 0.1 * m.halo],
      [m.r * 3, 0.16 * m.halo],
      [m.r * 1.6, 0.22 * m.halo],
    ] as const) {
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, rr);
      g.addColorStop(0, rgba(m.color, a));
      g.addColorStop(1, rgba(m.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(m.x - rr, m.y - rr, rr * 2, rr * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    // диск на отдельном холсте: серп вырезается, моря — мягкие пятна
    const dc = makeCanvas(m.r * 2 * BAKE + 4, m.r * 2 * BAKE + 4);
    const d = dc.getContext('2d')!;
    d.scale(BAKE, BAKE);
    d.translate(m.r + 1, m.r + 1);
    const dg = d.createRadialGradient(-m.r * 0.3, -m.r * 0.3, 0, 0, 0, m.r);
    dg.addColorStop(0, mix(m.color, '#ffffff', 0.5));
    dg.addColorStop(1, m.color);
    d.fillStyle = dg;
    d.beginPath();
    d.arc(0, 0, m.r, 0, Math.PI * 2);
    d.fill();
    d.globalCompositeOperation = 'source-atop';
    d.fillStyle = rgba(mix(m.color, '#30304a', 0.6), 0.28);
    for (const [mx, my, mr] of [
      [-0.3, -0.25, 0.3],
      [0.25, 0.1, 0.36],
      [-0.15, 0.45, 0.22],
      [0.4, -0.45, 0.16],
    ] as const) {
      d.beginPath();
      d.arc(mx * m.r, my * m.r, mr * m.r, 0, Math.PI * 2);
      d.fill();
    }
    if (m.crescent) {
      d.globalCompositeOperation = 'destination-out';
      d.fillStyle = '#000';
      d.beginPath();
      d.arc(m.r * m.crescent, -m.r * 0.12, m.r * 0.96, 0, Math.PI * 2);
      d.fill();
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(dc, m.x - m.r - 1, m.y - m.r - 1, dc.width / BAKE, dc.height / BAKE);
  }
  if (o.bands) {
    const b = o.bands;
    const tex = softNoise(240, 24, b.seed, b.color, 46, 5, 0.42, 3.2, (t) => Math.sin(t * Math.PI));
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = b.a;
    ctx.drawImage(tex, 0, b.y, VIEW_W, b.h);
    ctx.globalAlpha = 1;
  }
  return { canvas: c, stars: new Float32Array(tw) };
}

// ───────────── хребты ─────────────

interface RidgeOpts {
  seed: number;
  h: number;
  scale: number;
  /** Средняя линия хребта и размах (логические px от верха холста). */
  base: number;
  amp: number;
  cells: number;
  ridged: number;
  top: string;
  bottom: string;
  /** Тень граней: цвет и сила. Свет падает слева (dir=1) или справа (dir=-1). */
  facet?: { color: string; a: number; dir?: number };
  snow?: { color: string; line: number; shade: string };
  haze?: { color: string; a: number; from: number };
  trees?: { kind: 'pine' | 'poplar' | 'juniper'; n: number; size: number; color: string };
  rim?: { color: string; a: number };
}

function ridgeHeights(o: RidgeOpts): Float32Array {
  const n = LW * o.scale;
  const ys = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const t = (i % n) / n;
    const big = pfbm(t, o.cells, o.seed, 4, o.ridged);
    const detail = pfbm(t, o.cells * 12, o.seed + 31, 3, 0.6) - 0.5;
    ys[i] = o.base - (big - 0.5) * 2 * o.amp + detail * o.amp * 0.09;
  }
  return ys;
}

function tracePath(ctx: Ctx, ys: Float32Array, scale: number, h: number): void {
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i < ys.length; i++) ctx.lineTo(i / scale, ys[i]!);
  ctx.lineTo(LW, h);
  ctx.closePath();
}

function drawTree(ctx: Ctx, kind: 'pine' | 'poplar' | 'juniper', x: number, y: number, s: number, rng: Rng): void {
  ctx.beginPath();
  if (kind === 'pine') {
    const tiers = 4;
    for (let k = 0; k < tiers; k++) {
      const ty = y - s * (0.15 + (k / tiers) * 0.85);
      const w = s * 0.34 * (1 - k / (tiers + 0.6));
      ctx.moveTo(x - w, ty);
      ctx.lineTo(x + rng.range(-0.4, 0.4), ty - s * 0.42);
      ctx.lineTo(x + w, ty);
    }
    ctx.rect(x - s * 0.04, y - s * 0.2, s * 0.08, s * 0.22);
  } else if (kind === 'poplar') {
    // пирамидальный тополь: узкое веретено
    ctx.moveTo(x, y - s);
    ctx.bezierCurveTo(x + s * 0.2, y - s * 0.7, x + s * 0.17, y - s * 0.2, x + s * 0.03, y);
    ctx.lineTo(x - s * 0.03, y);
    ctx.bezierCurveTo(x - s * 0.17, y - s * 0.2, x - s * 0.2, y - s * 0.7, x, y - s);
  } else {
    // арча: низкая раскидистая крона на коротком стволе
    ctx.rect(x - s * 0.04, y - s * 0.35, s * 0.08, s * 0.35);
    for (let k = 0; k < 5; k++) {
      const cx = x + rng.range(-0.34, 0.34) * s;
      const cy = y - s * rng.range(0.32, 0.72);
      const rx = s * rng.range(0.22, 0.36);
      ctx.moveTo(cx + rx, cy);
      ctx.ellipse(cx, cy, rx, s * rng.range(0.16, 0.26), 0, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

function ridgeLayer(o: RidgeOpts): HTMLCanvasElement {
  const [c, ctx] = layerCanvas(o.h, o.scale);
  const ys = ridgeHeights(o);
  const n = LW * o.scale;
  const rng = new Rng(o.seed * 7 + 3);
  let minY = o.h;
  for (let i = 0; i < n; i++) minY = Math.min(minY, ys[i]!);
  if (o.trees) {
    ctx.fillStyle = o.trees.color;
    for (let k = 0; k < o.trees.n; k++) {
      const i = rng.int(0, n - 1);
      drawTree(ctx, o.trees.kind, i / o.scale, ys[i]! + 2, o.trees.size * rng.range(0.6, 1.25), rng);
    }
  }
  tracePath(ctx, ys, o.scale, o.h);
  ctx.fillStyle = vgrad(ctx, minY, o.h, [
    [0, o.top],
    [1, o.bottom],
  ]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  const col = 1 / o.scale;
  if (o.snow) {
    // снег: шапка от гребня вниз, нижний край рваный, языки тянутся по кулуарам
    const line = o.base - o.amp * o.snow.line;
    ctx.fillStyle = o.snow.color;
    for (let i = 0; i < n; i++) {
      const y = ys[i]!;
      if (y >= line) continue;
      const t = i / n;
      const jag = pfbm(t, o.cells * 9, o.seed + 77, 3, 0.9);
      const tongue = Math.pow(pfbm(t, o.cells * 20, o.seed + 91, 2, 1), 3);
      const depth = (line - y) * (0.3 + 0.7 * jag) + tongue * Math.min(o.amp * 0.3, (line - y) * 0.8);
      ctx.fillRect(i * col, y - 1, col + 0.02, depth + 1);
    }
  }
  if (o.facet) {
    // грани: от каждой вершины вниз идёт ломаный гребень, склон за ним — в тени
    const dir = o.facet.dir ?? 1;
    const win = Math.round(n / (o.cells * 5));
    for (let i = 0; i < n; i++) {
      const y = ys[i]!;
      let peak = true;
      for (let k = 1; k <= win && peak; k++) if (ys[(i + k) % n]! < y || ys[(i - k + n) % n]! <= y) peak = false;
      if (!peak) continue;
      // до ближайшей седловины по теневой стороне
      let j = i;
      let guard = 0;
      while (guard++ < n / 3) {
        const nj = (j + dir + n) % n;
        if (ys[nj]! < ys[j]! - 0.01 && guard > win) break;
        j = nj;
      }
      const span = guard / o.scale;
      const len = Math.min(o.h - y, span * 1.5 + o.amp * 0.5);
      for (const off of [-LW, 0, LW]) {
        const px = i / o.scale + off;
        ctx.beginPath();
        ctx.moveTo(px, y - 1);
        let sx = px;
        let sy = y;
        const steps = 7;
        for (let k = 1; k <= steps; k++) {
          sx += -dir * (len / steps) * hash2(i, k, o.seed) * 0.5 + dir * (len / steps) * 0.12 * (k % 2 ? 1 : -1.6);
          sy += len / steps;
          ctx.lineTo(sx, sy);
        }
        ctx.lineTo(px + dir * (span + len * 0.4), sy);
        ctx.lineTo(px + dir * span, y - o.amp);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, y, 0, y + len);
        g.addColorStop(0, rgba(o.facet.color, o.facet.a));
        g.addColorStop(0.6, rgba(o.facet.color, o.facet.a * 0.55));
        g.addColorStop(1, rgba(o.facet.color, 0));
        ctx.fillStyle = g;
        ctx.fill();
      }
    }
  }
  if (o.rim) {
    // светлая кромка гребня со стороны света
    ctx.strokeStyle = rgba(o.rim.color, o.rim.a);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < ys.length; i++) {
      if (i === 0) ctx.moveTo(0, ys[0]! + 0.6);
      else ctx.lineTo(i / o.scale, ys[i]! + 0.6);
    }
    ctx.stroke();
  }
  if (o.haze) {
    ctx.fillStyle = vgrad(ctx, o.haze.from, o.h, [
      [0, rgba(o.haze.color, 0)],
      [1, rgba(o.haze.color, o.haze.a)],
    ]);
    ctx.fillRect(0, o.haze.from, LW, o.h - o.haze.from);
  }
  ctx.restore();
  return c;
}

// ───────────── город ─────────────

interface CityOpts {
  seed: number;
  h: number;
  scale: number;
  base: number;
  minW: number;
  maxW: number;
  minH: number;
  maxH: number;
  gap: number;
  top: string;
  bottom: string;
  windows: number;
  winA: number;
  signs: number;
  detail: boolean;
  layer: number;
}

const NEON = ['#ff3d8b', '#3fe0d0', '#ffd23f', '#a46bff', '#ff7a2a', '#5ab8ff'];
const WORDS = ['ЧОЙХОНА', 'ДОРУХОНА', 'САВДО', 'НОН', 'ОШ', 'ТАКСИ', 'КИНО', 'ҲАММОМ', 'ЧАРОҒ', 'ШИР', 'БОЗОР', 'МЕҲМОНХОНА'];

function cityLayer(o: CityOpts, blinks: Blink[]): HTMLCanvasElement {
  const [c, ctx] = layerCanvas(o.h, o.scale);
  const emit = makeCanvas(c.width, c.height);
  const ec = emit.getContext('2d')!;
  ec.scale(o.scale, o.scale);
  const rng = new Rng(o.seed);
  interface B {
    x: number;
    w: number;
    top: number;
    kind: number;
  }
  const bs: B[] = [];
  let x = 0;
  while (x < LW - o.minW) {
    const w = Math.min(rng.int(o.minW, o.maxW), LW - x);
    const hgt = rng.int(o.minH, o.maxH) * (rng.chance(0.12) ? 1.35 : 1);
    bs.push({ x, w, top: o.base - hgt, kind: rng.int(0, 5) });
    x += w + (rng.chance(0.5) ? 0 : rng.int(0, o.gap));
  }
  // силуэты одним контуром — общий градиент до дымки внизу
  ctx.beginPath();
  for (const b of bs) {
    ctx.rect(b.x, b.top, b.w, o.h - b.top);
    if (b.kind === 0) ctx.rect(b.x + b.w * 0.2, b.top - 9, b.w * 0.6, 9); // надстройка
    else if (b.kind === 1) {
      // скатная крыша
      ctx.moveTo(b.x, b.top);
      ctx.lineTo(b.x + b.w * 0.5, b.top - 7);
      ctx.lineTo(b.x + b.w, b.top);
    } else if (b.kind === 2 && o.detail) {
      // водонапорный бак на ножках
      ctx.rect(b.x + 5, b.top - 13, 12, 9);
      ctx.rect(b.x + 6, b.top - 4, 1.5, 4);
      ctx.rect(b.x + 14.5, b.top - 4, 1.5, 4);
    } else if (b.kind === 3) {
      // ступенчатый верх
      ctx.rect(b.x + 3, b.top - 5, b.w - 6, 5);
      ctx.rect(b.x + 8, b.top - 10, b.w - 16, 5);
    }
    if (o.detail && b.kind !== 1) {
      for (let k = 0; k < 2; k++) if (rng.chance(0.5)) ctx.rect(b.x + rng.int(3, Math.max(4, b.w - 10)), b.top - 4, rng.int(4, 7), 4);
    }
    if (rng.chance(o.detail ? 0.45 : 0.25)) {
      // мачта с огоньком
      const mx = b.x + rng.int(4, b.w - 4);
      const mh = rng.int(10, 26);
      ctx.rect(mx, b.top - mh, 0.8, mh);
      if (o.detail) ctx.rect(mx - 3, b.top - mh + 4, 6.8, 0.7);
      blinks.push({ layer: o.layer, x: mx + 0.4, y: b.top - mh, color: '#ff4a6a', period: rng.int(70, 160), phase: rng.int(0, 160), r: o.detail ? 5 : 3.5 });
    }
  }
  ctx.fillStyle = vgrad(ctx, o.base - o.maxH, o.h, [
    [0, o.top],
    [0.55, mix(o.top, o.bottom, 0.45)],
    [1, o.bottom],
  ]);
  ctx.fill();
  // окна
  const warm = ['#ffd27a', '#ffb060', '#ff9a5a', '#ffe9b0'];
  const cold = ['#7ad8ff', '#9ab8ff', '#c87aff', '#ff7ac0'];
  for (const b of bs) {
    const sx = o.detail ? 6 : 4.5;
    const sy = o.detail ? 7.5 : 5.5;
    const ww = o.detail ? 2.5 : 1.6;
    const wh = o.detail ? 3.5 : 2.2;
    const lit = o.windows * rng.range(0.4, 1.5);
    const tint = rng.chance(0.75) ? warm : cold;
    for (let wy = b.top + 5; wy < o.h - 3; wy += sy) {
      // у земли — дымка, окна гаснут
      const fade = Math.max(0, 1 - Math.pow(Math.max(0, wy - o.base + 40) / 70, 1.5));
      for (let wx = b.x + 3.5; wx < b.x + b.w - 4; wx += sx) {
        if (!rng.chance(lit)) continue;
        const col = rng.pick(tint);
        const a = (0.35 + rng.next() * 0.65) * o.winA * fade;
        ctx.fillStyle = rgba(col, a);
        ctx.fillRect(wx, wy, ww, wh);
        ec.fillStyle = rgba(col, a * 0.9);
        ec.fillRect(wx - 0.5, wy - 0.5, ww + 1, wh + 1);
      }
    }
    // вывески
    if (o.signs > 0 && rng.chance(o.signs) && b.w > 30) {
      const word = rng.pick(WORDS);
      const col = rng.pick(NEON);
      const fits = word.length * 6 + 6 <= b.w;
      const sy0 = b.top + rng.int(8, 34);
      if (fits) {
        const tw = word.length * 6 + 5;
        const tx = b.x + (b.w - tw) / 2;
        ctx.fillStyle = '#06030f';
        ctx.fillRect(tx - 1, sy0 - 3, tw + 2, 13);
        ctx.strokeStyle = rgba(col, 0.9);
        ctx.lineWidth = 0.6;
        ctx.strokeRect(tx - 0.5, sy0 - 2.5, tw + 1, 12);
        drawText(ctx, word, tx + tw / 2, sy0, { color: col, shadow: null, align: 'center' });
        ec.fillStyle = rgba(col, 0.85);
        ec.fillRect(tx - 1, sy0 - 3, tw + 2, 13);
      } else {
        // вертикальная вывеска
        const letters = word.slice(0, Math.min(word.length, 5));
        const tx = b.x + (rng.chance(0.5) ? 3 : b.w - 11);
        ctx.fillStyle = '#06030f';
        ctx.fillRect(tx, sy0 - 2, 8, letters.length * 9 + 3);
        ctx.strokeStyle = rgba(col, 0.9);
        ctx.lineWidth = 0.6;
        ctx.strokeRect(tx + 0.5, sy0 - 1.5, 7, letters.length * 9 + 2);
        for (let k = 0; k < letters.length; k++) drawText(ctx, letters[k]!, tx + 4, sy0 + k * 9, { color: col, shadow: null, align: 'center' });
        ec.fillStyle = rgba(col, 0.8);
        ec.fillRect(tx, sy0 - 2, 8, letters.length * 9 + 3);
      }
    }
  }
  // свечение окон и вывесок
  const glow = blurred(emit, 6 * o.scale);
  const raw = c.getContext('2d')!;
  raw.save();
  raw.setTransform(1, 0, 0, 1, 0, 0);
  raw.globalCompositeOperation = 'lighter';
  raw.globalAlpha = 0.85;
  raw.drawImage(glow, 0, 0);
  raw.restore();
  return c;
}

// ───────────── руины и крепость ─────────────

function ruinsLayer(seed: number, h: number, scale: number, base: number, top: string, bottom: string, big: boolean): HTMLCanvasElement {
  const [c, ctx] = layerCanvas(h, scale);
  const rng = new Rng(seed);
  const k = big ? 1.5 : 1;
  const cuts: (() => void)[] = [];
  ctx.beginPath();
  // земля: пологие холмы
  ctx.moveTo(0, h);
  for (let i = 0; i <= LW; i += 4) ctx.lineTo(i, base + 6 - pfbm(i / LW, 6, seed, 3) * 16);
  ctx.lineTo(LW, h);
  ctx.closePath();
  let x = rng.range(10, 40);
  while (x < LW - 60) {
    const kind = rng.next();
    if (kind < 0.26) {
      // арка-айван: два пилона и стрельчатый свод (вырезается ниже)
      const w = rng.range(36, 58) * k;
      const ht = rng.range(46, 78) * k;
      ctx.rect(x, base - ht, w, ht + 12);
      ctx.rect(x - 2, base - ht - 3, w + 4, 3);
      const cx = x + w / 2;
      const iw = w * 0.56;
      const ih = ht * 0.74;
      cuts.push(() => {
        ctx.beginPath();
        ctx.moveTo(cx - iw / 2, base + 2);
        ctx.lineTo(cx - iw / 2, base - ih * 0.55);
        ctx.quadraticCurveTo(cx - iw / 2, base - ih * 0.9, cx, base - ih);
        ctx.quadraticCurveTo(cx + iw / 2, base - ih * 0.9, cx + iw / 2, base - ih * 0.55);
        ctx.lineTo(cx + iw / 2, base + 2);
        ctx.closePath();
        ctx.fill();
      });
      x += w + rng.range(14, 40);
    } else if (kind < 0.5) {
      // обломок колонны с капителью
      const ht = rng.range(22, 80) * k;
      const w = 7 * k;
      ctx.rect(x, base - ht, w, ht + 12);
      if (rng.chance(0.6)) ctx.rect(x - 2, base - ht - 3, w + 4, 3);
      else {
        ctx.moveTo(x, base - ht);
        ctx.lineTo(x + w * 0.4, base - ht - 5);
        ctx.lineTo(x + w, base - ht);
      }
      x += w + rng.range(14, 34);
    } else if (kind < 0.7) {
      // купол мавзолея на барабане
      const w = rng.range(34, 54) * k;
      const ht = rng.range(20, 34) * k;
      ctx.rect(x, base - ht, w, ht + 12);
      ctx.rect(x + w * 0.2, base - ht - 5, w * 0.6, 5);
      ctx.moveTo(x + w * 0.2, base - ht - 5);
      ctx.bezierCurveTo(x + w * 0.12, base - ht - w * 0.42, x + w * 0.4, base - ht - w * 0.56, x + w * 0.5, base - ht - w * 0.62);
      ctx.bezierCurveTo(x + w * 0.6, base - ht - w * 0.56, x + w * 0.88, base - ht - w * 0.42, x + w * 0.8, base - ht - 5);
      ctx.rect(x + w * 0.5 - 0.5, base - ht - w * 0.62 - 5, 1, 5);
      const dx = x;
      cuts.push(() => {
        // узкая дверь мавзолея
        ctx.beginPath();
        ctx.moveTo(dx + w * 0.42, base + 2);
        ctx.lineTo(dx + w * 0.42, base - ht * 0.45);
        ctx.quadraticCurveTo(dx + w * 0.5, base - ht * 0.75, dx + w * 0.58, base - ht * 0.45);
        ctx.lineTo(dx + w * 0.58, base + 2);
        ctx.fill();
      });
      x += w + rng.range(18, 50);
    } else if (kind < 0.82) {
      // минарет: стройный, с балкончиком и шатром
      const ht = rng.range(70, 108) * k;
      const w = 6 * k;
      ctx.moveTo(x - 1, base + 12);
      ctx.lineTo(x + 0.5, base - ht);
      ctx.lineTo(x + w - 0.5, base - ht);
      ctx.lineTo(x + w + 1, base + 12);
      ctx.rect(x - 1.5, base - ht - 2, w + 3, 2.5);
      ctx.rect(x + 0.5, base - ht - 8, w - 1, 6);
      ctx.moveTo(x, base - ht - 8);
      ctx.lineTo(x + w / 2, base - ht - 16);
      ctx.lineTo(x + w, base - ht - 8);
      x += w + rng.range(30, 60);
    } else {
      // стена с осыпавшимся краем
      const w = rng.range(40, 80) * k;
      const ht = rng.range(18, 40) * k;
      ctx.moveTo(x, base + 12);
      ctx.lineTo(x, base - ht);
      let wx = x;
      let wy = base - ht;
      while (wx < x + w) {
        wx += rng.range(4, 9);
        wy = Math.min(base, wy + (rng.chance(0.3) ? rng.range(2, 9) : 0));
        ctx.lineTo(wx, wy - (rng.chance(0.5) ? 3 : 0));
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(wx, base + 12);
      x += w + rng.range(10, 30);
    }
  }
  ctx.fillStyle = vgrad(ctx, base - 100 * k, h, [
    [0, top],
    [0.7, mix(top, bottom, 0.6)],
    [1, bottom],
  ]);
  ctx.fill();
  // проёмы арок: стрельчатые вырезы, сквозь них видно небо
  ctx.globalCompositeOperation = 'destination-out';
  for (const cut of cuts) cut();
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

function fortressLayer(seed: number, h: number, scale: number, base: number, top: string, bottom: string, blinks: Blink[], layer: number): HTMLCanvasElement {
  const [c, ctx] = layerCanvas(h, scale);
  const rng = new Rng(seed);
  ctx.beginPath();
  // стена с зубцами идёт по холму
  const wallTop = (x: number): number => base - 34 - pfbm(x / LW, 3, seed, 2) * 26;
  ctx.moveTo(0, h);
  for (let x = 0; x <= LW; x += 6) {
    const y = wallTop(x);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y - 4);
    ctx.lineTo(x + 3.5, y - 4);
    ctx.lineTo(x + 3.5, y);
  }
  ctx.lineTo(LW, h);
  ctx.closePath();
  const fires: [number, number][] = [];
  let x = 30;
  while (x < LW - 60) {
    const tw = rng.range(22, 34);
    const th = rng.range(54, 86);
    const y0 = wallTop(x + tw / 2) - th + 34;
    // круглая башня: расширяется книзу, сверху зубчатый венец
    ctx.moveTo(x - 3, h);
    ctx.lineTo(x + 2, y0);
    ctx.lineTo(x - 1, y0 - 3);
    ctx.lineTo(x - 1, y0 - 8);
    for (let k = 0; k < tw + 2; k += 5) {
      ctx.lineTo(x - 1 + k, y0 - 8);
      ctx.lineTo(x - 1 + k, y0 - 12);
      ctx.lineTo(x + 2 + k, y0 - 12);
      ctx.lineTo(x + 2 + k, y0 - 8);
    }
    ctx.lineTo(x + tw + 1, y0 - 3);
    ctx.lineTo(x + tw - 2, y0);
    ctx.lineTo(x + tw + 3, h);
    ctx.closePath();
    fires.push([x + tw / 2, y0 + 14]);
    if (rng.chance(0.55)) {
      // ворота-пештак между двумя башнями
      const gw = rng.range(40, 54);
      const gy = y0 + 6;
      ctx.rect(x + tw - 2, gy, gw + 4, h - gy);
      const x2 = x + tw + gw;
      ctx.moveTo(x2 - 3, h);
      ctx.lineTo(x2 + 2, y0);
      ctx.lineTo(x2 - 1, y0 - 3);
      ctx.lineTo(x2 - 1, y0 - 8);
      for (let k = 0; k < tw + 2; k += 5) {
        ctx.lineTo(x2 - 1 + k, y0 - 8);
        ctx.lineTo(x2 - 1 + k, y0 - 12);
        ctx.lineTo(x2 + 2 + k, y0 - 12);
        ctx.lineTo(x2 + 2 + k, y0 - 8);
      }
      ctx.lineTo(x2 + tw + 1, y0 - 3);
      ctx.lineTo(x2 + tw - 2, y0);
      ctx.lineTo(x2 + tw + 3, h);
      ctx.closePath();
      fires.push([x2 + tw / 2, y0 + 14]);
      fires.push([x + tw + gw / 2, -1]);
      x = x2;
    }
    x += tw + rng.range(70, 150);
  }
  ctx.fillStyle = vgrad(ctx, base - 120, h, [
    [0, top],
    [0.7, mix(top, bottom, 0.5)],
    [1, bottom],
  ]);
  ctx.fill();
  // бойницы с огнём и проём ворот
  for (const [fx, fy] of fires) {
    if (fy < 0) {
      const gy = wallTop(fx);
      ctx.fillStyle = '#12030a';
      ctx.beginPath();
      ctx.moveTo(fx - 9, h);
      ctx.lineTo(fx - 9, gy + 12);
      ctx.quadraticCurveTo(fx, gy - 4, fx + 9, gy + 12);
      ctx.lineTo(fx + 9, h);
      ctx.fill();
      continue;
    }
    ctx.fillStyle = '#ffb060';
    ctx.fillRect(fx - 1, fy, 2, 5);
    const g = ctx.createRadialGradient(fx, fy + 2, 0, fx, fy + 2, 12);
    g.addColorStop(0, 'rgba(255,140,60,0.45)');
    g.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(fx - 12, fy - 10, 24, 24);
    blinks.push({ layer, x: fx, y: fy + 2, color: '#ff8a3a', period: 0, phase: rng.int(0, 100), r: 6 });
  }
  return c;
}

// ───────────── пещеры ─────────────

function caveLayer(seed: number, scale: number, top: string, bottom: string, crystals: string[], amp: number, ceil: boolean): HTMLCanvasElement {
  const h = VIEW_H + 60;
  const [c, ctx] = layerCanvas(h, scale);
  const rng = new Rng(seed);
  const emit = makeCanvas(c.width, c.height);
  const ec = emit.getContext('2d')!;
  ec.scale(scale, scale);
  const n = LW;
  const spike = (t: number, s: number): number => Math.pow(pfbm(t, 40, s, 2, 1), 5) * 2.4;
  ctx.beginPath();
  if (ceil) {
    ctx.moveTo(0, 0);
    for (let i = 0; i <= n; i += 1) {
      const t = (i % n) / n;
      ctx.lineTo(i, 16 + pfbm(t, 7, seed, 3) * amp + spike(t, seed + 5) * amp);
    }
    ctx.lineTo(LW, 0);
    ctx.closePath();
  }
  ctx.moveTo(0, h);
  for (let i = 0; i <= n; i += 1) {
    const t = (i % n) / n;
    ctx.lineTo(i, h - 20 - pfbm(t, 6, seed + 40, 3) * amp * 1.1 - spike(t, seed + 9) * amp * 0.8);
  }
  ctx.lineTo(LW, h);
  ctx.closePath();
  // колонны: сталактит встретился со сталагмитом
  let x = rng.range(60, 200);
  while (x < LW - 40 && ceil) {
    const w = rng.range(10, 26);
    ctx.moveTo(x - w, 0);
    ctx.bezierCurveTo(x - w * 0.2, h * 0.3, x - w * 0.2, h * 0.7, x - w * 1.2, h);
    ctx.lineTo(x + w * 1.2, h);
    ctx.bezierCurveTo(x + w * 0.2, h * 0.7, x + w * 0.2, h * 0.3, x + w, 0);
    ctx.closePath();
    x += rng.range(180, 380);
  }
  ctx.fillStyle = vgrad(ctx, 0, h, [
    [0, top],
    [0.5, mix(top, bottom, 0.5)],
    [1, bottom],
  ]);
  ctx.fill();
  // друзы кристаллов по низу и по своду
  for (let k = 0; k < 22; k++) {
    const cx = rng.range(0, LW);
    const t = cx / LW;
    const up = ceil && rng.chance(0.35);
    const by = up ? 16 + pfbm(t, 7, seed, 3) * amp - 2 : h - 20 - pfbm(t, 6, seed + 40, 3) * amp * 1.1 + 3;
    const col = rng.pick(crystals);
    const m = rng.int(2, 4);
    for (let j = 0; j < m; j++) {
      const len = rng.range(6, 16) * (up ? 1 : -1);
      const lean = rng.range(-0.5, 0.5);
      const w = rng.range(1.4, 2.8);
      const bx = cx + (j - m / 2) * 3;
      for (const [cc, a] of [
        [ctx, 0.55],
        [ec, 0.6],
      ] as const) {
        cc.fillStyle = rgba(col, a);
        cc.beginPath();
        cc.moveTo(bx - w, by);
        cc.lineTo(bx + lean * Math.abs(len), by + len);
        cc.lineTo(bx + w, by);
        cc.closePath();
        cc.fill();
      }
      ctx.fillStyle = rgba('#ffffff', 0.35);
      ctx.beginPath();
      ctx.moveTo(bx - w * 0.3, by);
      ctx.lineTo(bx + lean * Math.abs(len), by + len);
      ctx.lineTo(bx + w * 0.2, by);
      ctx.fill();
    }
  }
  const glow = blurred(emit, 8 * scale);
  const raw = c.getContext('2d')!;
  raw.save();
  raw.setTransform(1, 0, 0, 1, 0, 0);
  raw.globalCompositeOperation = 'lighter';
  raw.drawImage(glow, 0, 0);
  raw.globalAlpha = 0.6;
  raw.drawImage(glow, 0, 0);
  raw.restore();
  return c;
}

// ───────────── озеро ─────────────

/** Дальний берег с отражением в воде: хребет, под ним зеркальная гладь с лунной дорожкой. */
function lakeLayer(o: RidgeOpts, water: number, waterTop: string, waterBottom: string, glitterX: number, glitter: string): HTMLCanvasElement {
  const ridge = ridgeLayer({ ...o, h: water });
  const [c, ctx] = layerCanvas(o.h, o.scale);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(ridge, 0, 0, LW, water);
  // вода
  ctx.fillStyle = vgrad(ctx, water, o.h, [
    [0, waterTop],
    [1, waterBottom],
  ]);
  ctx.fillRect(0, water, LW, o.h - water);
  // отражение: перевёрнутый хребет, сжатый и размытый рябью
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.translate(0, water);
  ctx.scale(1, -0.62);
  ctx.translate(0, -water);
  ctx.drawImage(ridge, 0, 0, LW, water);
  ctx.restore();
  // рябь: горизонтальные штрихи цвета воды и блики
  const rng = new Rng(o.seed + 5);
  for (let i = 0; i < 520; i++) {
    const y = water + Math.pow(rng.next(), 1.6) * (o.h - water);
    const k = (y - water) / (o.h - water);
    const w = rng.range(3, 10) * (0.5 + k * 2.2);
    ctx.fillStyle = rgba(rng.chance(0.6) ? waterTop : '#ffffff', rng.chance(0.6) ? 0.3 : 0.07 + k * 0.05);
    ctx.fillRect(rng.range(0, LW), y, w, 0.5 + k * 0.6);
  }
  // лунная дорожка
  for (const off of [-LW, 0, LW]) {
    for (let i = 0; i < 130; i++) {
      const k = Math.pow(rng.next(), 0.8);
      const y = water + 1 + k * (o.h - water - 2);
      const spread = 4 + k * 22;
      const w = rng.range(2, 7) * (0.6 + k);
      ctx.fillStyle = rgba(glitter, 0.2 + rng.next() * 0.5 * (1 - k * 0.5));
      ctx.fillRect(glitterX + off + (rng.next() + rng.next() - 1) * spread - w / 2, y, w, 0.6);
    }
  }
  // светлая кромка берега
  ctx.fillStyle = rgba('#ffffff', 0.22);
  ctx.fillRect(0, water - 0.4, LW, 0.8);
  return c;
}

// ───────────── сборка зон ─────────────

const cache = new Map<ZoneId, Background>();
const order: ZoneId[] = [];

/** Растянуть мелкую мягкую текстуру до рабочего размера один раз, чтобы в кадре класть её без пересчёта. */
export function stretched(src: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const k = bakeScale();
  const c = makeCanvas(w * k, h * k);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

function build(zid: ZoneId): Background {
  const BAKE = bakeScale();
  const seed = zid.length * 1337 + zid.charCodeAt(0);
  const layers: BgLayer[] = [];
  const blinks: Blink[] = [];
  let sky: { canvas: HTMLCanvasElement; stars: Float32Array };
  let mist: HTMLCanvasElement | null;
  let clouds: HTMLCanvasElement | null = null;
  let cloudY = 20;
  let cloudAlpha = 0;
  let starColor = '#c8d0ff';
  const L = (canvas: HTMLCanvasElement, scale: number, fx: number, fy: number, y: number, fill: string | null, m = 0): void => {
    // дальние слои пишутся мельче (они вне фокуса) и один раз растягиваются до рабочего масштаба
    if (scale < BAKE) layers.push({ canvas: stretched(canvas, LW, canvas.height / scale), scale: BAKE, fx, fy, y, fill, mist: m });
    else layers.push({ canvas, scale, fx, fy, y, fill, mist: m });
  };
  const mistTex = (color: string): HTMLCanvasElement => stretched(softNoise(240, 20, seed + 3, color, 30, 7, 0.3, 2.4, (t) => Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 1.5), 720, 74);
  switch (zid) {
    case 'city': {
      sky = bakeSky(
        {
          stops: [
            [0, '#04020f'],
            [0.4, '#0e0730'],
            [0.72, '#2c0f58'],
            [1, '#6a1e6c'],
          ],
          stars: 110,
          starsTo: 0.6,
          starColor: '#c8b8ff',
          moon: { x: 384, y: 44, r: 12, color: '#f6ecd8', crescent: 0.42, halo: 1 },
          glow: [
            { color: '#ff3d8b', y: 262, a: 0.34, rx: 420, ry: 120 },
            { color: '#ff8a4a', y: 280, a: 0.2, rx: 260, ry: 70, x: 150 },
            { color: '#3fe0d0', y: 276, a: 0.12, rx: 200, ry: 80, x: 400 },
          ],
          bands: { color: '#7a3a9a', y: 70, h: 80, a: 0.3, seed: seed + 1 },
        },
        seed,
      );
      L(ridgeLayer({ seed, h: 150, scale: 1, base: 62, amp: 44, cells: 5, ridged: 0.7, top: '#2a1658', bottom: '#5a2070', facet: { color: '#12072e', a: 0.45 }, rim: { color: '#c890ff', a: 0.25 } }), 1, 0.03, 0.02, 84, '#5a2070', 0.5);
      L(cityLayer({ seed: seed + 1, h: 200, scale: 1, base: 150, minW: 16, maxW: 34, minH: 40, maxH: 110, gap: 10, top: '#1d0f40', bottom: '#431a62', windows: 0.2, winA: 0.55, signs: 0, detail: false, layer: 1 }, blinks), 1, 0.1, 0.05, 70, '#431a62', 0.55);
      L(cityLayer({ seed: seed + 2, h: 220, scale: BAKE, base: 170, minW: 26, maxW: 54, minH: 50, maxH: 130, gap: 14, top: '#150a30', bottom: '#33134e', windows: 0.26, winA: 0.85, signs: 0.4, detail: true, layer: 2 }, blinks), BAKE, 0.22, 0.1, 92, '#33134e', 0.4);
      L(cityLayer({ seed: seed + 3, h: 200, scale: BAKE, base: 150, minW: 40, maxW: 80, minH: 34, maxH: 96, gap: 22, top: '#0c0520', bottom: '#210c3a', windows: 0.3, winA: 1, signs: 0.6, detail: true, layer: 3 }, blinks), BAKE, 0.4, 0.18, 148, '#210c3a');
      mist = mistTex('#c8508a');
      clouds = stretched(softNoise(240, 28, seed + 8, '#4a2470', 40, 9, 0.44, 3, (t) => Math.sin(t * Math.PI)), 720, 56);
      cloudY = 24;
      cloudAlpha = 0.5;
      starColor = '#d8c8ff';
      break;
    }
    case 'varzob': {
      // синий час перед рассветом: холодный зенит, персиковая полоса над гребнями
      sky = bakeSky(
        {
          stops: [
            [0, '#0a1430'],
            [0.38, '#1c3458'],
            [0.66, '#4a6a88'],
            [0.86, '#c89a8a'],
            [1, '#f6c89a'],
          ],
          stars: 90,
          starsTo: 0.42,
          starColor: '#c8d8ff',
          moon: { x: 332, y: 42, r: 9, color: '#f4f0e0', halo: 0.7 },
          glow: [{ color: '#ffb078', y: 250, a: 0.4, rx: 380, ry: 90, x: 300 }],
          bands: { color: '#f0b8a0', y: 44, h: 60, a: 0.3, seed: seed + 1 },
        },
        seed,
      );
      L(ridgeLayer({ seed, h: 190, scale: 1, base: 76, amp: 62, cells: 4, ridged: 0.85, top: '#6a86a4', bottom: '#b0a8ac', facet: { color: '#3a5478', a: 0.5 }, snow: { color: '#f4ece8', line: 0.1, shade: '#9ab0d0' }, haze: { color: '#e0b8a4', a: 0.5, from: 90 } }), 1, 0.03, 0.02, 56, '#b0a8ac', 0.3);
      L(ridgeLayer({ seed: seed + 1, h: 190, scale: 1, base: 84, amp: 54, cells: 5, ridged: 0.75, top: '#3e5c7a', bottom: '#8a98a4', facet: { color: '#1e3450', a: 0.5 }, snow: { color: '#dce4ee', line: 0.5, shade: '#8aa0c0' }, haze: { color: '#c0b4b4', a: 0.4, from: 100 } }), 1, 0.08, 0.04, 84, '#8a98a4', 0.4);
      L(ridgeLayer({ seed: seed + 2, h: 180, scale: BAKE, base: 70, amp: 40, cells: 6, ridged: 0.55, top: '#24405a', bottom: '#5a7684', facet: { color: '#102438', a: 0.45 }, haze: { color: '#9ab0b4', a: 0.35, from: 90 }, trees: { kind: 'juniper', n: 46, size: 9, color: '#1c3448' } }), BAKE, 0.16, 0.08, 118, '#5a7684', 0.45);
      L(ridgeLayer({ seed: seed + 3, h: 160, scale: BAKE, base: 62, amp: 30, cells: 7, ridged: 0.4, top: '#15293a', bottom: '#2e4a54', facet: { color: '#08141e', a: 0.4 }, trees: { kind: 'poplar', n: 60, size: 26, color: '#11222f' }, rim: { color: '#ffc8a0', a: 0.16 } }), BAKE, 0.3, 0.14, 152, '#2e4a54', 0.35);
      L(ridgeLayer({ seed: seed + 4, h: 120, scale: BAKE, base: 50, amp: 22, cells: 8, ridged: 0.3, top: '#0b1822', bottom: '#142a30', trees: { kind: 'pine', n: 80, size: 30, color: '#09141c' } }), BAKE, 0.5, 0.22, 200, '#142a30');
      mist = mistTex('#e8d8d0');
      clouds = stretched(softNoise(240, 28, seed + 8, '#e8b8a8', 44, 8, 0.46, 3, (t) => Math.sin(t * Math.PI)), 720, 56);
      cloudY = 18;
      cloudAlpha = 0.3;
      break;
    }
    case 'lake': {
      // ясная бирюзовая ночь, луна над водой
      sky = bakeSky(
        {
          stops: [
            [0, '#03101e'],
            [0.4, '#083048'],
            [0.75, '#1a6a7c'],
            [1, '#5ac0b4'],
          ],
          stars: 170,
          starsTo: 0.6,
          starColor: '#c8f0ff',
          moon: { x: 318, y: 50, r: 13, color: '#f2f8ec', halo: 1.2 },
          glow: [{ color: '#7ae8d8', y: 215, a: 0.3, rx: 400, ry: 70 }],
          bands: { color: '#5ab0b8', y: 96, h: 56, a: 0.22, seed: seed + 1 },
        },
        seed,
      );
      L(ridgeLayer({ seed, h: 170, scale: 1, base: 80, amp: 58, cells: 4, ridged: 0.85, top: '#3a7a90', bottom: '#6ab8b4', facet: { color: '#12405a', a: 0.5 }, snow: { color: '#e4f6f4', line: 0.2, shade: '#8ac8d0' }, haze: { color: '#8ad8cc', a: 0.5, from: 90 } }), 1, 0.03, 0.02, 56, '#6ab8b4', 0.4);
      L(
        lakeLayer({ seed: seed + 1, h: 190, scale: BAKE, base: 60, amp: 44, cells: 5, ridged: 0.7, top: '#164a60', bottom: '#2a7a84', facet: { color: '#062a3c', a: 0.5 }, snow: { color: '#c8e8ec', line: 0.55, shade: '#6aa8b8' }, trees: { kind: 'juniper', n: 30, size: 7, color: '#0e3848' } }, 96, '#3aa4a4', '#0e4a5c', 640, '#f2fff0'),
        BAKE,
        0.07,
        0.04,
        92,
        '#0e4a5c',
        0.3,
      );
      L(ridgeLayer({ seed: seed + 3, h: 150, scale: BAKE, base: 58, amp: 30, cells: 6, ridged: 0.4, top: '#0a2c3a', bottom: '#134852', facet: { color: '#041620', a: 0.4 }, trees: { kind: 'poplar', n: 40, size: 24, color: '#082430' }, rim: { color: '#a0fff0', a: 0.14 } }), BAKE, 0.26, 0.13, 168, '#134852', 0.3);
      L(ridgeLayer({ seed: seed + 4, h: 110, scale: BAKE, base: 46, amp: 20, cells: 8, ridged: 0.3, top: '#061a24', bottom: '#0a2a34', trees: { kind: 'juniper', n: 50, size: 16, color: '#05161e' } }), BAKE, 0.46, 0.2, 212, '#0a2a34');
      mist = mistTex('#a8f0e4');
      break;
    }
    case 'ruins': {
      // золотой час: низкое солнце в пыли
      sky = bakeSky(
        {
          stops: [
            [0, '#1c1230'],
            [0.34, '#5a2a48'],
            [0.62, '#c45a3c'],
            [0.84, '#f4a050'],
            [1, '#ffd890'],
          ],
          stars: 40,
          starsTo: 0.28,
          starColor: '#ffe0c8',
          sun: { x: 330, y: 172, r: 17, color: '#fff2c8', halo: '#ffb050' },
          glow: [{ color: '#ffb060', y: 215, a: 0.4, rx: 480, ry: 100 }],
          bands: { color: '#ffc890', y: 84, h: 70, a: 0.42, seed: seed + 1 },
        },
        seed,
      );
      L(ridgeLayer({ seed, h: 150, scale: 1, base: 70, amp: 34, cells: 3, ridged: 0.3, top: '#a8583e', bottom: '#eeaa62', facet: { color: '#7a3430', a: 0.35, dir: -1 }, haze: { color: '#ffc880', a: 0.6, from: 70 } }), 1, 0.03, 0.02, 100, '#eeaa62', 0.5);
      L(ruinsLayer(seed + 1, 190, 1, 120, '#7c3c34', '#d08a52', false), 1, 0.1, 0.05, 76, '#d08a52', 0.6);
      L(ruinsLayer(seed + 2, 200, BAKE, 124, '#4e2428', '#96583a', false), BAKE, 0.2, 0.1, 102, '#96583a', 0.5);
      L(ruinsLayer(seed + 3, 220, BAKE, 136, '#2a1218', '#54281e', true), BAKE, 0.38, 0.17, 128, '#54281e');
      mist = mistTex('#ffc888');
      clouds = stretched(softNoise(240, 28, seed + 8, '#ffd0a0', 50, 7, 0.48, 3, (t) => Math.sin(t * Math.PI)), 720, 56);
      cloudY = 60;
      cloudAlpha = 0.35;
      starColor = '#fff0d8';
      break;
    }
    case 'caves': {
      sky = bakeSky(
        {
          stops: [
            [0, '#0c0828'],
            [0.5, '#1c1450'],
            [1, '#3a1c5a'],
          ],
          stars: 0,
          starsTo: 0.1,
          starColor: '#ffffff',
          glow: [
            { color: '#5a3ad0', y: 150, a: 0.2, rx: 300, ry: 150, x: 130 },
            { color: '#2a8ad0', y: 100, a: 0.13, rx: 220, ry: 120, x: 380 },
            { color: '#ff6a2a', y: 300, a: 0.16, rx: 380, ry: 90 },
          ],
        },
        seed,
      );
      L(caveLayer(seed, 1, '#3a2e7a', '#4a3088', ['#a88cff', '#7ae8ff'], 30, true), 1, 0.06, 0.04, -20, null, 0.5);
      L(caveLayer(seed + 5, 1, '#281e5a', '#322066', ['#c0a8ff', '#5ef0e0'], 44, true), 1, 0.14, 0.08, -24, null, 0.45);
      L(caveLayer(seed + 9, BAKE, '#18123a', '#1e1444', ['#d8c8ff', '#7af0e8', '#ffb07a'], 56, true), BAKE, 0.28, 0.14, -30, null);
      mist = mistTex('#6a4ad0');
      break;
    }
    case 'pamir': {
      sky = bakeSky(
        {
          stops: [
            [0, '#02030f'],
            [0.45, '#0a1236'],
            [0.8, '#283c78'],
            [1, '#5a74b0'],
          ],
          stars: 620,
          starsTo: 0.86,
          starColor: '#d0dcff',
          milky: true,
          moon: { x: 96, y: 54, r: 11, color: '#f0f4ff', halo: 1.3 },
          glow: [
            { color: '#5a8aff', y: 240, a: 0.3, rx: 460, ry: 80 },
            { color: '#3ad8a0', y: 170, a: 0.07, rx: 300, ry: 40, x: 330 },
          ],
        },
        seed,
      );
      L(ridgeLayer({ seed, h: 210, scale: 1, base: 92, amp: 84, cells: 4, ridged: 0.95, top: '#3c4e8a', bottom: '#7088c0', facet: { color: '#141c4a', a: 0.6 }, snow: { color: '#f4f8ff', line: 0.25, shade: '#8aa0e0' }, haze: { color: '#7a94d0', a: 0.5, from: 120 } }), 1, 0.03, 0.02, 30, '#7088c0', 0.5);
      L(ridgeLayer({ seed: seed + 1, h: 200, scale: BAKE, base: 92, amp: 66, cells: 5, ridged: 0.9, top: '#28366a', bottom: '#5068a0', facet: { color: '#0c1236', a: 0.6 }, snow: { color: '#e8f0ff', line: 0.2, shade: '#7a90d0' }, haze: { color: '#6880b8', a: 0.4, from: 110 } }), BAKE, 0.08, 0.04, 72, '#5068a0', 0.5);
      L(ridgeLayer({ seed: seed + 2, h: 170, scale: BAKE, base: 74, amp: 44, cells: 6, ridged: 0.8, top: '#182450', bottom: '#30467c', facet: { color: '#060a26', a: 0.55 }, snow: { color: '#d0dcf8', line: 0.15, shade: '#6078b8' }, rim: { color: '#c8dcff', a: 0.2 } }), BAKE, 0.18, 0.09, 124, '#30467c', 0.4);
      L(ridgeLayer({ seed: seed + 3, h: 120, scale: BAKE, base: 50, amp: 26, cells: 8, ridged: 0.6, top: '#0c1430', bottom: '#162248', facet: { color: '#03051a', a: 0.5 }, snow: { color: '#b0c0e8', line: 0.3, shade: '#5068a8' } }), BAKE, 0.36, 0.17, 196, '#162248');
      mist = mistTex('#c8d8ff');
      clouds = stretched(softNoise(240, 24, seed + 8, '#8aa0d8', 60, 6, 0.5, 3, (t) => Math.sin(t * Math.PI)), 720, 56);
      cloudY = 150;
      cloudAlpha = 0.35;
      break;
    }
    case 'tugai': {
      // золотой час над поймой: тёплое небо, низкие холмы, стена туранги
      sky = bakeSky(
        {
          stops: [
            [0, '#16202e'],
            [0.34, '#3a5058'],
            [0.62, '#8a9a70'],
            [0.84, '#e0b860'],
            [1, '#ffd88a'],
          ],
          stars: 40,
          starsTo: 0.28,
          starColor: '#fff0c8',
          moon: { x: 300, y: 70, r: 13, color: '#fff0c0', halo: 1.3 },
          glow: [{ color: '#ffc860', y: 236, a: 0.45, rx: 420, ry: 96, x: 280 }],
          bands: { color: '#f0d088', y: 60, h: 70, a: 0.32, seed: seed + 1 },
        },
        seed,
      );
      L(ridgeLayer({ seed, h: 150, scale: 1, base: 70, amp: 26, cells: 4, ridged: 0.3, top: '#7a8a6a', bottom: '#c8b070', facet: { color: '#4a5a4a', a: 0.4 }, haze: { color: '#f0d080', a: 0.5, from: 70 } }), 1, 0.03, 0.02, 96, '#c8b070', 0.4);
      L(ridgeLayer({ seed: seed + 1, h: 160, scale: 1, base: 60, amp: 20, cells: 6, ridged: 0.2, top: '#5a6a44', bottom: '#9a9258', haze: { color: '#d8c070', a: 0.4, from: 80 }, trees: { kind: 'poplar', n: 50, size: 16, color: '#4a5a38' } }), 1, 0.08, 0.04, 112, '#9a9258', 0.4);
      L(ridgeLayer({ seed: seed + 2, h: 170, scale: BAKE, base: 62, amp: 16, cells: 7, ridged: 0.15, top: '#34442a', bottom: '#5a6234', haze: { color: '#a8a058', a: 0.3, from: 90 }, trees: { kind: 'poplar', n: 64, size: 30, color: '#2a3a22' } }), BAKE, 0.18, 0.08, 132, '#5a6234', 0.4);
      L(ridgeLayer({ seed: seed + 3, h: 150, scale: BAKE, base: 54, amp: 12, cells: 8, ridged: 0.1, top: '#18220f', bottom: '#2a3018', trees: { kind: 'poplar', n: 44, size: 46, color: '#131b0c' }, rim: { color: '#ffd880', a: 0.18 } }), BAKE, 0.36, 0.16, 176, '#2a3018');
      mist = mistTex('#f0e0a0');
      clouds = stretched(softNoise(240, 28, seed + 8, '#f0c878', 44, 8, 0.44, 3, (t) => Math.sin(t * Math.PI)), 720, 56);
      cloudY = 22;
      cloudAlpha = 0.32;
      starColor = '#fff0c8';
      break;
    }
    case 'asht': {
      // ясный день в предгорьях: красные холмы Курамы, белая полоса соли, сады в цвету
      sky = bakeSky(
        {
          stops: [
            [0, '#3a74b8'],
            [0.34, '#68a4d8'],
            [0.66, '#b4d8ec'],
            [0.88, '#f8e4cc'],
            [1, '#ffecd0'],
          ],
          stars: 0,
          starsTo: 0,
          starColor: '#ffffff',
          sun: { x: 372, y: 62, r: 14, color: '#fff6b8', halo: '#ffb040' },
          glow: [
            { color: '#ffd8b0', y: 232, a: 0.4, rx: 440, ry: 90 },
            { color: '#ffe490', x: 372, y: 62, a: 0.32, rx: 190, ry: 120 },
          ],
          bands: { color: '#ffffff', y: 44, h: 60, a: 0.3, seed: seed + 1 },
        },
        seed,
      );
      L(ridgeLayer({ seed, h: 190, scale: 1, base: 88, amp: 58, cells: 4, ridged: 0.7, top: '#a87a78', bottom: '#e0b8a0', facet: { color: '#6a4a5a', a: 0.4 }, snow: { color: '#fff4f0', line: 0.12, shade: '#d8b8c0' }, haze: { color: '#f4d8c0', a: 0.55, from: 96 } }), 1, 0.03, 0.02, 52, '#e0b8a0', 0.45);
      L(ridgeLayer({ seed: seed + 1, h: 170, scale: 1, base: 70, amp: 34, cells: 5, ridged: 0.45, top: '#b06a4a', bottom: '#d89a6a', facet: { color: '#7a4030', a: 0.4 }, haze: { color: '#f0c8a0', a: 0.45, from: 84 } }), 1, 0.08, 0.04, 96, '#d89a6a', 0.4);
      L(ridgeLayer({ seed: seed + 2, h: 160, scale: BAKE, base: 60, amp: 20, cells: 6, ridged: 0.2, top: '#9a8a48', bottom: '#c8b468', haze: { color: '#f4e8c0', a: 0.35, from: 86 }, trees: { kind: 'poplar', n: 38, size: 22, color: '#5a7a3a' } }), BAKE, 0.18, 0.08, 136, '#c8b468', 0.4);
      L(ridgeLayer({ seed: seed + 3, h: 140, scale: BAKE, base: 50, amp: 12, cells: 8, ridged: 0.1, top: '#5a6a2c', bottom: '#7a7a38', trees: { kind: 'poplar', n: 26, size: 40, color: '#3a5226' }, rim: { color: '#fff0c0', a: 0.2 } }), BAKE, 0.36, 0.16, 182, '#7a7a38');
      mist = mistTex('#fff0e0');
      clouds = stretched(softNoise(240, 28, seed + 8, '#ffffff', 40, 8, 0.4, 3, (t) => Math.sin(t * Math.PI)), 720, 56);
      cloudY = 30;
      cloudAlpha = 0.4;
      break;
    }
    case 'hisor':
    default: {
      // кровавый закат за крепостью
      sky = bakeSky(
        {
          stops: [
            [0, '#0a0410'],
            [0.36, '#2a0a1e'],
            [0.64, '#7a1826'],
            [0.86, '#d8482a'],
            [1, '#ffa040'],
          ],
          stars: 50,
          starsTo: 0.3,
          starColor: '#ffd0c0',
          moon: { x: 112, y: 62, r: 15, color: '#ff8a5a', halo: 1.4 },
          glow: [{ color: '#ff5a2a', y: 240, a: 0.42, rx: 460, ry: 100 }],
          bands: { color: '#1a0612', y: 60, h: 110, a: 0.75, seed: seed + 1 },
        },
        seed,
      );
      L(ridgeLayer({ seed, h: 150, scale: 1, base: 64, amp: 40, cells: 4, ridged: 0.6, top: '#58142a', bottom: '#b03a2a', facet: { color: '#2a0616', a: 0.5, dir: -1 }, haze: { color: '#ff7a3a', a: 0.5, from: 70 } }), 1, 0.03, 0.02, 100, '#b03a2a', 0.5);
      L(fortressLayer(seed + 1, 210, BAKE, 140, '#1e0610', '#3a0c14', blinks, 1), BAKE, 0.14, 0.07, 78, '#3a0c14', 0.22);
      L(ridgeLayer({ seed: seed + 2, h: 120, scale: BAKE, base: 46, amp: 22, cells: 6, ridged: 0.3, top: '#14040c', bottom: '#2a0a12', trees: { kind: 'poplar', n: 26, size: 28, color: '#10030a' } }), BAKE, 0.34, 0.16, 196, '#2a0a12');
      mist = mistTex('#d04a34');
      clouds = stretched(softNoise(240, 28, seed + 8, '#16040e', 50, 8, 0.4, 3.4, (t) => Math.sin(t * Math.PI)), 720, 56);
      cloudY = 30;
      cloudAlpha = 0.7;
      starColor = '#ffd8c8';
    }
  }
  return { sky: sky.canvas, layers, mist, clouds, cloudY, cloudAlpha, stars: sky.stars, starColor, blinks, k: BAKE };
}

export function getBackground(zid: ZoneId): Background {
  const hit = cache.get(zid);
  if (hit && hit.k === bakeScale()) return hit;
  if (hit) {
    cache.delete(zid);
    order.splice(order.indexOf(zid), 1);
  }
  // держим в памяти только две последние зоны: слои большие
  while (order.length >= 2) cache.delete(order.shift()!);
  const bg = build(zid);
  cache.set(zid, bg);
  order.push(zid);
  return bg;
}

function wrap(ctx: Ctx, img: HTMLCanvasElement, ox: number, y: number, w: number, h: number): void {
  let x = -(((ox % w) + w) % w);
  x = snap(x);
  for (; x < VIEW_W; x += w) ctx.drawImage(img, x, y, w, h);
}

/** Нарисовать фон. camUp отсчитывается от низа комнаты (0 — камера у пола). */
export function drawBackground(ctx: Ctx, bg: Background, camX: number, camUp: number, time: number): void {
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bg.sky, 0, 0, VIEW_W, VIEW_H);
  // мерцание крупных звёзд
  const st = bg.stars;
  if (st.length) {
    ctx.fillStyle = bg.starColor;
    for (let i = 0; i < st.length; i += 4) {
      const tw = 0.55 + 0.45 * Math.sin(time * 0.045 + st[i + 2]!);
      const s = st[i + 3]!;
      const x = st[i]!;
      const y = st[i + 1]!;
      ctx.globalAlpha = tw;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
      if (s > 1) {
        // лучики у самых ярких
        ctx.globalAlpha = tw * 0.4;
        ctx.fillRect(x - 2.5, y - 0.25, 5, 0.5);
        ctx.fillRect(x - 0.25, y - 2.5, 0.5, 5);
      }
    }
    ctx.globalAlpha = 1;
  }
  if (bg.clouds) {
    ctx.globalAlpha = bg.cloudAlpha;
    wrap(ctx, bg.clouds, camX * 0.015 + time * 0.02, bg.cloudY + camUp * 0.015, 720, 56);
    ctx.globalAlpha = bg.cloudAlpha * 0.6;
    wrap(ctx, bg.clouds, camX * 0.025 - time * 0.012 + 300, bg.cloudY + 26 + camUp * 0.02, 720, 56);
    ctx.globalAlpha = 1;
  }
  const n = bg.layers.length;
  for (let i = 0; i < n; i++) {
    const l = bg.layers[i]!;
    const y = snap(l.y + camUp * l.fy);
    const h = l.canvas.height / l.scale;
    wrap(ctx, l.canvas, camX * l.fx, y, LW, h);
    if (l.fill && y + h < VIEW_H) {
      ctx.fillStyle = l.fill;
      ctx.fillRect(0, y + h - 0.5, VIEW_W, VIEW_H - y - h + 1);
    }
    // огоньки на мачтах и в бойницах
    for (const b of bg.blinks) {
      if (b.layer !== i) continue;
      const on = b.period === 0 ? 0.6 + 0.4 * Math.sin(time * 0.2 + b.phase) * Math.sin(time * 0.13 + b.phase * 2) : (time + b.phase) % b.period < b.period * 0.45 ? 1 : 0;
      if (on <= 0) continue;
      const ox = (((camX * l.fx) % LW) + LW) % LW;
      let bx = b.x - ox;
      if (bx < -10) bx += LW;
      if (bx > VIEW_W + 10) continue;
      const by = y + b.y;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = on;
      drawGlow(ctx, b.color, bx, by, b.r * 1.6);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    // дымка поверх слоя: медленно плывёт, прячет подножия
    if (bg.mist && l.mist > 0) {
      const next = bg.layers[i + 1];
      const my = next ? snap(next.y + camUp * next.fy) - 34 : y + 40;
      ctx.globalAlpha = l.mist;
      wrap(ctx, bg.mist, camX * (l.fx + 0.03) + time * (0.05 + i * 0.03), my, 720, 74);
      ctx.globalAlpha = 1;
    }
  }
  ctx.imageSmoothingEnabled = false;
}
