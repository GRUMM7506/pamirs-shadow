/**
 * Фоны зон. Каждый фон — это небо и 4–6 слоёв с параллаксом, написанных кодом в двойном
 * разрешении: гладкие градиенты, хребты с гранями и снегом, дымка между слоями, облака с
 * подсветкой по краю, мерцающие звёзды. Дальние слои светлее и мягче ближних (воздушная
 * перспектива). Поверх слоёв — живые детали (`bgfx.ts`): птицы, водопады, сияние, машины,
 * реклама, дым. Всё тяжёлое запекается один раз на зону, в кадре — drawImage и короткие контуры.
 */
import { FRAME, UI_H, VIEW_H, VIEW_W } from '../config';
import { hash2, noise2, Rng } from '../engine/rng';
import type { ZoneId } from '../world/zones';
import {
  aurora,
  bakeAurora,
  bakeBeam,
  bakeBoard,
  bakeFall,
  bakePlume,
  bakeRainVeil,
  bakeRays,
  beams,
  birds,
  boards,
  falls,
  flags,
  flyers,
  glitter,
  lightning,
  LW,
  meteors,
  motes,
  pfbm,
  pulses,
  rainVeil,
  rays,
  smoke,
  soar,
  storm,
  traffic,
  whiteout,
  windows,
  wrapImg,
  type Board,
  type Fall,
  type FxDraw,
  withTextures,
} from './bgfx';
import { makeCanvas, mix, rgba } from './canvas';
import { drawText } from './font';
import { bakeScale, HD, snap } from './hd';
import { graphics } from './graphics';
import { drawGlow } from './light';
import { ByteBudgetCache, canvasBytes, RENDER_CACHE_BUDGET, rgbaBytes } from './resource-cache';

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
  zid: ZoneId;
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
  /** Живые детали: [0] — на небе, [i + 1] — поверх слоя i. */
  fx: FxDraw[][];
  /** Масштаб, в котором запечены слои. */
  k: number;
  /** Размер кадра, под который запечено небо, и как перепечь его под новый. */
  epoch: number;
  /** Детали могли пропустить resize, пока выбран упрощённый фон. */
  effectsEpoch: number;
  resky: (() => { canvas: HTMLCanvasElement; stars: Float32Array }) | null;
  /** Притушить фон под игровым слоем: цвет и сила (яркий неон не должен спорить с героем и врагами). */
  dim: [string, number];
}

/** Насколько фон уходит назад в игре (в меню — нет): там, где он ярче всего, — сильнее. */
const DIM: Partial<Record<ZoneId, [string, number]>> = {
  city: ['#0c0620', 0.24],
  caves: ['#04020c', 0.12],
  hisor: ['#0c0408', 0.14],
  lake: ['#04101a', 0.08],
  pamir: ['#060a1c', 0.08],
  varzob: ['#0a1420', 0.06],
  asht: ['#1a1408', 0.06],
  tugai: ['#141008', 0.06],
  ruins: ['#140c08', 0.06],
};

type Ctx = CanvasRenderingContext2D;

// ───────────── шум и общие помощники ─────────────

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

/**
 * Облака с подсветкой края: тёмное тело и светлая кайма с той стороны, откуда свет
 * (снизу — зарево города или закат, сверху — луна или солнце).
 */
function litClouds(seed: number, body: string, lit: string, sx: number, sy: number, cut: number, fromBelow: boolean, w = 720, h = 56): HTMLCanvasElement {
  const shape = (t: number): number => Math.sin(t * Math.PI);
  const base = softNoise(240, 28, seed, body, sx, sy, cut, 3, shape);
  const rim = softNoise(240, 28, seed, lit, sx, sy, cut, 3, shape);
  const rc = rim.getContext('2d')!;
  rc.globalCompositeOperation = 'destination-out';
  rc.drawImage(base, 0, fromBelow ? -2 : 2);
  const bc = base.getContext('2d')!;
  bc.drawImage(rim, 0, 0);
  return stretched(base, w, h);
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

/** Чем запечено последнее небо: по этим данным оно перепекается, когда меняется размер кадра. */
let lastSky: { o: SkyOpts; seed: number } | null = null;

function bakeSky(o: SkyOpts, seed: number): { canvas: HTMLCanvasElement; stars: Float32Array } {
  lastSky = { o, seed };
  const BAKE = bakeScale();
  const c = makeCanvas(VIEW_W * BAKE, VIEW_H * BAKE);
  const ctx = c.getContext('2d')!;
  ctx.scale(BAKE, BAKE);
  ctx.fillStyle = vgrad(ctx, 0, VIEW_H, o.stops);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const rng = new Rng(seed);
  if (o.milky) {
    // млечный путь: туманная полоса из мягких пятен, тёмные пылевые прожилки и звёздная пыль
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const t = rng.next();
      const x = -20 + t * (VIEW_W + 40);
      const y = 18 + t * 96 + (rng.next() - 0.5) * 30;
      const r = rng.range(14, 42);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const col = rng.chance(0.35) ? '#b88cff' : rng.chance(0.5) ? '#7ab0ff' : '#ffd8c8';
      g.addColorStop(0, rgba(col, 0.045));
      g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26; i++) {
      const t = rng.next();
      const x = t * VIEW_W;
      const y = 18 + t * 96 + (rng.next() - 0.5) * 10;
      const r = rng.range(5, 14);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.2);
      ctx.scale(1, 0.35);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgba(o.stops[0]![1], 0.35));
      g.addColorStop(1, rgba(o.stops[0]![1], 0));
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 1600; i++) {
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
  // звёзды: мелкие запекаются, крупные мерцают в кадре; цвет — от голубых до тёплых
  const tw: number[] = [];
  // на 1× мерцает только половина крупных звёзд, остальные запекаются: меньше вызовов в кадре
  const cheap = bakeScale() < 2;
  let twn = 0;
  for (let i = 0; i < o.stars; i++) {
    const x = rng.range(0, VIEW_W);
    const y = rng.range(0, VIEW_H * o.starsTo);
    const fade = 1 - Math.pow(y / (VIEW_H * o.starsTo), 2) * 0.85;
    const b = rng.next();
    if (b > 0.93 && tw.length < 4 * 48) {
      const ph = rng.range(0, 6.28);
      const sz = b > 0.985 ? 1.1 : 0.7;
      if (!cheap || twn++ % 2 === 0 || sz > 1) {
        tw.push(x, y, ph, sz);
        continue;
      }
      ctx.fillStyle = rgba(o.starColor, 0.7 * fade);
      ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
      continue;
    }
    const hue = rng.next();
    const col = b > 0.7 ? (hue < 0.2 ? '#ffe2c0' : hue < 0.4 ? '#c8dcff' : '#ffffff') : o.starColor;
    ctx.fillStyle = rgba(col, (0.35 + b * 0.65) * fade);
    const s = b > 0.75 ? 1 : b > 0.35 ? 0.75 : 0.5;
    ctx.fillRect(x, y, s, s);
  }
  if (o.sun) {
    const s = o.sun;
    ctx.globalCompositeOperation = 'lighter';
    for (const [rr, a] of [
      [s.r * 9, 0.16],
      [s.r * 4, 0.28],
      [s.r * 1.9, 0.45],
    ] as const) {
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rr);
      g.addColorStop(0, rgba(s.halo, a));
      g.addColorStop(1, rgba(s.halo, 0));
      ctx.fillStyle = g;
      ctx.fillRect(s.x - rr, s.y - rr, rr * 2, rr * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    // диск: раскалённая середина, к краю чуть темнее
    const dg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
    dg.addColorStop(0, '#ffffff');
    dg.addColorStop(0.6, mix(s.color, '#ffffff', 0.5));
    dg.addColorStop(1, s.color);
    ctx.fillStyle = dg;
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
    // диск на отдельном холсте: серп вырезается, моря — мягкие пятна, край слегка темнее
    const dc = makeCanvas(m.r * 2 * BAKE + 4, m.r * 2 * BAKE + 4);
    const d = dc.getContext('2d')!;
    d.scale(BAKE, BAKE);
    d.translate(m.r + 1, m.r + 1);
    const dg = d.createRadialGradient(-m.r * 0.3, -m.r * 0.3, 0, 0, 0, m.r);
    dg.addColorStop(0, mix(m.color, '#ffffff', 0.5));
    dg.addColorStop(0.8, m.color);
    dg.addColorStop(1, mix(m.color, '#808090', 0.25));
    d.fillStyle = dg;
    d.beginPath();
    d.arc(0, 0, m.r, 0, Math.PI * 2);
    d.fill();
    d.globalCompositeOperation = 'source-atop';
    for (const [mx, my, mr] of [
      [-0.3, -0.25, 0.3],
      [0.25, 0.1, 0.36],
      [-0.15, 0.45, 0.22],
      [0.4, -0.45, 0.16],
      [-0.5, 0.2, 0.12],
    ] as const) {
      const mg = d.createRadialGradient(mx * m.r, my * m.r, 0, mx * m.r, my * m.r, mr * m.r);
      mg.addColorStop(0, rgba(mix(m.color, '#30304a', 0.6), 0.34));
      mg.addColorStop(1, rgba(mix(m.color, '#30304a', 0.6), 0.08));
      d.fillStyle = mg;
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
  /** Внутренние гребни: светлая кромка и тень под ней — хребет читается в несколько планов. */
  strata?: { light: string; dark: string; a: number; n: number };
}

interface Ridge {
  c: HTMLCanvasElement;
  ys: Float32Array;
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

function ridge(o: RidgeOpts): Ridge {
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
  if (o.strata) {
    // внутренние гребни: линия ниже главной, сверху светлая кромка, под ней мягкая тень
    const s = o.strata;
    for (let k = 0; k < s.n; k++) {
      const off = o.amp * (0.32 + k * 0.3);
      const line = (i: number): number => {
        const t = (i % n) / n;
        return ys[i]! + off + (pfbm(t, o.cells * 3, o.seed + 50 + k * 13, 3, 0.5) - 0.5) * o.amp * 0.5;
      };
      ctx.beginPath();
      for (let i = 0; i <= n; i += 2) {
        const y = Math.max(ys[i]! + 3, line(i));
        if (i === 0) ctx.moveTo(0, y);
        else ctx.lineTo(i / o.scale, y);
      }
      ctx.lineTo(LW, o.h);
      ctx.lineTo(0, o.h);
      ctx.closePath();
      const yMid = o.base + off;
      ctx.fillStyle = vgrad(ctx, yMid - o.amp * 0.4, yMid + o.amp * 0.5, [
        [0, rgba(s.dark, 0)],
        [0.45, rgba(s.dark, s.a)],
        [1, rgba(s.dark, 0)],
      ]);
      ctx.fill();
      ctx.strokeStyle = rgba(s.light, s.a * 1.1);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
  if (o.snow) {
    // снег: шапка от гребня вниз; нижний край рваный, языки сужаются по кулуарам
    const line = o.base - o.amp * o.snow.line;
    const bot = new Float32Array(n + 1);
    for (let i = 0; i <= n; i++) {
      const y = ys[i]!;
      if (y >= line) {
        bot[i] = y - 1;
        continue;
      }
      const t = (i % n) / n;
      const jag = pfbm(t, o.cells * 7, o.seed + 77, 3, 0.7);
      const tongue = Math.pow(pfbm(t, o.cells * 16, o.seed + 91, 2, 1), 4);
      const depth = (line - y) * (0.25 + 0.75 * jag) + tongue * Math.min(o.amp * 0.4, (line - y) * 1.1);
      bot[i] = y + depth;
    }
    ctx.beginPath();
    ctx.moveTo(0, ys[0]! - 1);
    for (let i = 1; i <= n; i++) ctx.lineTo(i / o.scale, ys[i]! - 1);
    for (let i = n; i >= 0; i--) ctx.lineTo(i / o.scale, bot[i]!);
    ctx.closePath();
    ctx.fillStyle = vgrad(ctx, minY, line + o.amp * 0.3, [
      [0, o.snow.color],
      [0.55, mix(o.snow.color, o.snow.shade, 0.35)],
      [1, mix(o.snow.color, o.snow.shade, 0.8)],
    ]);
    ctx.fill();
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
  return { c, ys };
}

function ridgeLayer(o: RidgeOpts): HTMLCanvasElement {
  return ridge(o).c;
}

/** Точки ложбин хребта: там удобно повесить водопад. */
function gullies(r: Ridge, scale: number, n: number, seed: number, minDepth: number): number[] {
  const ys = r.ys;
  const N = ys.length - 1;
  const out: number[] = [];
  const step = Math.floor(N / n);
  for (let k = 0; k < n; k++) {
    // в каждом секторе — самая глубокая точка, но не совсем у подножия
    let best = -1;
    let by = -1e9;
    const s0 = k * step + Math.floor(hash2(k, 1, seed) * step * 0.3);
    for (let i = s0; i < s0 + step * 0.7 && i < N; i++) {
      const y = ys[i]!;
      const l = ys[Math.max(0, i - 12 * scale)]!;
      const rr = ys[Math.min(N, i + 12 * scale)]!;
      const depth = y - Math.min(l, rr);
      if (depth > minDepth && y > by) {
        by = y;
        best = i;
      }
    }
    if (best >= 0) out.push(best / scale);
  }
  return out;
}

function ridgeY(r: Ridge, x: number, scale: number): number {
  const i = Math.max(0, Math.min(r.ys.length - 1, Math.round(x * scale)));
  return r.ys[i]!;
}

/** Каскад: водопад в несколько уступов, каждый ниже и чуть в стороне; сверху — тонкий ручей с гребня. */
function cascade(x: number, y: number, len: number, w: number, seed: number): Fall[] {
  const out: Fall[] = [{ x, y: y - 5, w: w * 0.35, len: 6 }];
  const tiers = len > 46 ? 3 : 2;
  let yy = y;
  let xx = x;
  for (let k = 0; k < tiers; k++) {
    const rest = y + len - yy;
    const l = k === tiers - 1 ? rest : rest * (0.35 + hash2(k, 1, seed) * 0.2);
    out.push({ x: xx, y: yy, w: w * (0.75 + k * 0.2), len: Math.max(4, l - 2) });
    yy += l;
    xx += (hash2(k, 2, seed) - 0.5) * 5;
  }
  return out;
}

/** Нарисовать неподвижную часть водопада в слое: тёмная мокрая ниша, струя шире книзу, облако брызг. */
function bakeFallStatic(ctx: Ctx, f: Fall, col: string): void {
  const sh = ctx.createLinearGradient(f.x - f.w * 1.6, 0, f.x + f.w * 1.6, 0);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(0.5, 'rgba(0,0,0,0.3)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(f.x - f.w * 1.6, f.y - 3, f.w * 3.2, f.len + 3);
  const g = ctx.createLinearGradient(0, f.y, 0, f.y + f.len);
  g.addColorStop(0, rgba(col, 0.5));
  g.addColorStop(1, rgba(col, 0.9));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(f.x - f.w * 0.3, f.y);
  ctx.lineTo(f.x + f.w * 0.3, f.y);
  ctx.lineTo(f.x + f.w * 0.55, f.y + f.len);
  ctx.lineTo(f.x - f.w * 0.55, f.y + f.len);
  ctx.closePath();
  ctx.fill();
  const r = f.w * 2.4 + 4;
  const m = ctx.createRadialGradient(f.x, f.y + f.len, 0, f.x, f.y + f.len, r);
  m.addColorStop(0, rgba(col, 0.75));
  m.addColorStop(0.5, rgba(col, 0.25));
  m.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = m;
  ctx.fillRect(f.x - r, f.y + f.len - r, r * 2, r * 2);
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
  /** Доля высоток со шпилем, светодиодные ленты по углам, рекламные щиты на крышах. */
  spires?: number;
  strips?: number;
  boards?: number;
  /** Телебашня-ориентир (x в слое). */
  landmark?: number;
}

interface CityBld {
  x: number;
  w: number;
  top: number;
  kind: number;
}

interface City {
  c: HTMLCanvasElement;
  bs: CityBld[];
  /** Тёмные окна, которые могут зажечься: x, y, w, h. */
  wins: Float32Array;
  /** Места под голографическую рекламу. */
  boards: { x: number; y: number; w: number; h: number }[];
}

const NEON = ['#ff3d8b', '#3fe0d0', '#ffd23f', '#a46bff', '#ff7a2a', '#5ab8ff'];
const WORDS = ['ЧОЙХОНА', 'ДОРУХОНА', 'САВДО', 'НОН', 'ОШ', 'ТАКСИ', 'КИНО', 'ҲАММОМ', 'ЧАРОҒ', 'ШИР', 'БОЗОР', 'МЕҲМОНХОНА', 'САМБӮСА', 'МЕТРО'];

function cityLayer(o: CityOpts, blinks: Blink[]): City {
  const [c, ctx] = layerCanvas(o.h, o.scale);
  const emit = makeCanvas(c.width, c.height);
  const ec = emit.getContext('2d')!;
  ec.scale(o.scale, o.scale);
  const rng = new Rng(o.seed);
  const bs: CityBld[] = [];
  const wins: number[] = [];
  const boardSpots: { x: number; y: number; w: number; h: number }[] = [];
  let x = 0;
  while (x < LW - o.minW) {
    const w = Math.min(rng.int(o.minW, o.maxW), LW - x);
    const hgt = rng.int(o.minH, o.maxH) * (rng.chance(0.12) ? 1.35 : 1);
    bs.push({ x, w, top: o.base - hgt, kind: rng.int(0, 5) });
    x += w + (rng.chance(0.5) ? 0 : rng.int(0, o.gap));
  }
  // силуэты одним контуром — общий градиент до дымки внизу
  ctx.beginPath();
  const spireTips: [number, number][] = [];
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
    if (o.spires && b.kind !== 1 && o.base - b.top > o.maxH * 0.75 && rng.chance(o.spires)) {
      // высотка со шпилем: сужающийся верх и игла
      const cx = b.x + b.w / 2;
      const sh = rng.range(16, 34);
      ctx.moveTo(b.x + b.w * 0.15, b.top);
      ctx.lineTo(cx - 2, b.top - sh * 0.45);
      ctx.lineTo(cx + 2, b.top - sh * 0.45);
      ctx.lineTo(b.x + b.w * 0.85, b.top);
      ctx.rect(cx - 0.5, b.top - sh, 1, sh * 0.6);
      spireTips.push([cx, b.top - sh]);
    }
    if (o.detail && b.kind !== 1) {
      for (let k = 0; k < 2; k++) if (rng.chance(0.5)) ctx.rect(b.x + rng.int(3, Math.max(4, b.w - 10)), b.top - 4, rng.int(4, 7), 4);
      if (rng.chance(0.25)) {
        // спутниковая тарелка
        const dx = b.x + rng.int(4, Math.max(5, b.w - 6));
        ctx.moveTo(dx + 4, b.top - 5);
        ctx.ellipse(dx, b.top - 5, 4, 2.2, -0.6, 0, Math.PI * 2);
        ctx.rect(dx - 0.4, b.top - 4, 0.8, 4);
      }
    }
    if (rng.chance(o.detail ? 0.45 : 0.25)) {
      // мачта с огоньком
      const mx = b.x + rng.int(4, b.w - 4);
      const mh = rng.int(10, 26);
      ctx.rect(mx, b.top - mh, 0.8, mh);
      if (o.detail) ctx.rect(mx - 3, b.top - mh + 4, 6.8, 0.7);
      blinks.push({ layer: o.layer, x: mx + 0.4, y: b.top - mh, color: '#ff4a6a', period: rng.int(70, 160), phase: rng.int(0, 160), r: o.detail ? 5 : 3.5 });
    }
    if (o.boards && b.w >= 34 && b.kind !== 1 && b.kind !== 2 && rng.chance(o.boards)) {
      // каркас рекламного щита на крыше: две опоры и рама
      const bw = Math.min(46, b.w - 4);
      const bh = Math.round(bw * 0.5);
      const bx = b.x + (b.w - bw) / 2;
      const by = b.top - bh - 6;
      ctx.rect(bx + bw * 0.2, by + bh, 1.5, 6);
      ctx.rect(bx + bw * 0.8 - 1.5, by + bh, 1.5, 6);
      ctx.rect(bx - 1, by - 1, bw + 2, bh + 2);
      boardSpots.push({ x: bx, y: by, w: bw, h: bh });
    }
  }
  if (o.landmark !== undefined) {
    // телебашня: тонкий ствол, «капсула» с кольцом огней, антенна
    const tx = o.landmark;
    const th = o.base - 6;
    ctx.moveTo(tx - 7, o.h);
    ctx.lineTo(tx - 1.6, o.base - th * 0.62);
    ctx.lineTo(tx + 1.6, o.base - th * 0.62);
    ctx.lineTo(tx + 7, o.h);
    ctx.moveTo(tx + 9, o.base - th * 0.66);
    ctx.ellipse(tx, o.base - th * 0.66, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.rect(tx - 5, o.base - th * 0.72, 10, 4);
    ctx.rect(tx - 1.2, o.base - th * 0.9, 2.4, th * 0.2);
    ctx.rect(tx - 0.4, o.base - th, 0.8, th * 0.1);
    for (let k = -4; k <= 4; k++) {
      ec.fillStyle = rgba(k % 2 ? '#3fe0d0' : '#ff3d8b', 0.9);
      ec.fillRect(tx + k * 2 - 0.5, o.base - th * 0.66 - 0.5, 1, 1);
    }
    blinks.push({ layer: o.layer, x: tx, y: o.base - th, color: '#ff4a6a', period: 90, phase: 0, r: 6 });
  }
  ctx.fillStyle = vgrad(ctx, o.base - o.maxH, o.h, [
    [0, o.top],
    [0.55, mix(o.top, o.bottom, 0.45)],
    [1, o.bottom],
  ]);
  ctx.fill();
  for (const [sx, sy] of spireTips) blinks.push({ layer: o.layer, x: sx, y: sy, color: '#ff4a6a', period: rng.int(80, 140), phase: rng.int(0, 140), r: o.detail ? 5 : 3.5 });
  // ряд освещённых окон и неоновые ленты
  const warm = ['#ffd27a', '#ffb060', '#ff9a5a', '#ffe9b0'];
  const cold = ['#7ad8ff', '#9ab8ff', '#c87aff', '#ff7ac0'];
  for (const b of bs) {
    const sx = o.detail ? 6 : 4.5;
    const sy = o.detail ? 7.5 : 5.5;
    const ww = o.detail ? 2.5 : 1.6;
    const wh = o.detail ? 3.5 : 2.2;
    const lit = o.windows * rng.range(0.4, 1.5);
    const tint = rng.chance(0.75) ? warm : cold;
    // офисный этаж: светится целиком
    const office = rng.chance(0.18) ? rng.int(0, 6) : -1;
    let floor = 0;
    for (let wy = b.top + 5; wy < o.h - 3; wy += sy, floor++) {
      // у земли — дымка, окна гаснут
      const fade = Math.max(0, 1 - Math.pow(Math.max(0, wy - o.base + 40) / 70, 1.5));
      for (let wx = b.x + 3.5; wx < b.x + b.w - 4; wx += sx) {
        if (floor !== office && !rng.chance(lit)) {
          if (fade > 0.6 && wins.length < 4 * 70 && rng.chance(0.08)) wins.push(wx, wy, ww, wh);
          continue;
        }
        const col = floor === office ? '#cfe8ff' : rng.pick(tint);
        const a = (0.35 + rng.next() * 0.65) * o.winA * fade;
        ctx.fillStyle = rgba(col, a);
        ctx.fillRect(wx, wy, ww, wh);
        ec.fillStyle = rgba(col, a * 0.9);
        ec.fillRect(wx - 0.5, wy - 0.5, ww + 1, wh + 1);
      }
    }
    if (o.strips && b.w > 20 && rng.chance(o.strips)) {
      // светодиодная лента: по углу здания или поясом под крышей
      const col = rng.pick(NEON);
      const vertical = rng.chance(0.55);
      for (const cc of [ctx, ec]) {
        cc.fillStyle = rgba(col, cc === ctx ? 0.9 : 1);
        if (vertical) {
          const lx = rng.chance(0.5) ? b.x + 0.5 : b.x + b.w - 1.3;
          cc.fillRect(lx, b.top + 2, 0.8, Math.min(o.h - b.top - 2, (o.base - b.top) * 0.8));
        } else cc.fillRect(b.x + 1, b.top + 1.5, b.w - 2, 0.8);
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
  // рамы щитов — тёмные, внутри светится голограмма (в кадре)
  for (const s of boardSpots) {
    ctx.fillStyle = '#05020c';
    ctx.fillRect(s.x, s.y, s.w, s.h);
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
  return { c, bs, wins: new Float32Array(wins), boards: boardSpots };
}

/** Эстакада: полотно на опорах, отбойник, фонари; по ней в кадре едут огни машин. */
function highwayLayer(seed: number, scale: number, h: number, deck: number, top: string, bottom: string, lamp: string): HTMLCanvasElement {
  const [c, ctx] = layerCanvas(h, scale);
  const emit = makeCanvas(c.width, c.height);
  const ec = emit.getContext('2d')!;
  ec.scale(scale, scale);
  const rng = new Rng(seed);
  ctx.beginPath();
  // полотно чуть изгибается: дорога идёт над городом не по линейке
  const dy = (x: number): number => Math.sin((x / LW) * Math.PI * 2) * 4 + Math.sin((x / LW) * Math.PI * 6 + 1) * 1.5;
  ctx.moveTo(0, deck + dy(0));
  for (let x = 0; x <= LW; x += 8) ctx.lineTo(x, deck + dy(x));
  for (let x = LW; x >= 0; x -= 8) ctx.lineTo(x, deck + 5 + dy(x));
  ctx.closePath();
  let x = rng.range(20, 60);
  while (x < LW - 10) {
    // опора: расширяется книзу, сверху ригель
    const y0 = deck + 5 + dy(x);
    ctx.moveTo(x - 3, y0);
    ctx.lineTo(x + 3, y0);
    ctx.lineTo(x + 4.5, h);
    ctx.lineTo(x - 4.5, h);
    ctx.closePath();
    ctx.rect(x - 8, y0, 16, 2.5);
    x += rng.range(90, 150);
  }
  ctx.fillStyle = vgrad(ctx, deck, h, [
    [0, top],
    [1, bottom],
  ]);
  ctx.fill();
  // отбойник и столбики
  ctx.fillStyle = mix(top, '#ffffff', 0.12);
  for (let xx = 0; xx < LW; xx += 3) ctx.fillRect(xx, deck - 1.6 + dy(xx), 0.6, 1.6);
  ctx.fillRect(0, deck - 2, LW, 0);
  ctx.strokeStyle = mix(top, '#ffffff', 0.15);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let xx = 0; xx <= LW; xx += 8) {
    if (xx === 0) ctx.moveTo(xx, deck - 1.8 + dy(xx));
    else ctx.lineTo(xx, deck - 1.8 + dy(xx));
  }
  ctx.stroke();
  // фонари над дорогой
  for (let xx = 20; xx < LW; xx += 46) {
    const y = deck + dy(xx);
    ctx.fillStyle = top;
    ctx.fillRect(xx, y - 11, 0.8, 11);
    ctx.fillRect(xx, y - 11, 4, 0.8);
    ctx.fillStyle = lamp;
    ctx.fillRect(xx + 3, y - 10.6, 1.5, 0.9);
    ec.fillStyle = rgba(lamp, 0.9);
    ec.fillRect(xx + 1.5, y - 12, 4.5, 3.5);
    ec.fillStyle = rgba(lamp, 0.25);
    ec.fillRect(xx - 1, y - 9, 9, 9);
  }
  // зелёные указатели
  for (let xx = rng.range(80, 200); xx < LW - 30; xx += rng.range(260, 400)) {
    const y = deck + dy(xx);
    ctx.fillStyle = top;
    ctx.fillRect(xx - 1, y - 16, 0.8, 16);
    ctx.fillRect(xx + 18, y - 16, 0.8, 16);
    ctx.fillStyle = '#1a7a4a';
    ctx.fillRect(xx - 2, y - 22, 22, 7);
    ctx.fillStyle = 'rgba(230,255,240,0.8)';
    ctx.fillRect(xx, y - 20, 9, 0.8);
    ctx.fillRect(xx, y - 18, 14, 0.8);
    ec.fillStyle = 'rgba(60,200,130,0.5)';
    ec.fillRect(xx - 2, y - 22, 22, 7);
  }
  const glow = blurred(emit, 5 * scale);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(glow, 0, 0);
  ctx.drawImage(emit, 0, 0);
  ctx.restore();
  return c;
}

// ───────────── руины и крепость ─────────────

function ruinsLayer(seed: number, h: number, scale: number, base: number, top: string, bottom: string, big: boolean, lit?: string): HTMLCanvasElement {
  const [c, ctx] = layerCanvas(h, scale);
  const rng = new Rng(seed);
  const k = big ? 1.5 : 1;
  const cuts: (() => void)[] = [];
  const rims: (() => void)[] = [];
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
      const x0 = x;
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
      rims.push(() => {
        // солнце сзади: светлая кромка по верху пилона и по краю арки
        ctx.fillRect(x0 - 2, base - ht - 3, w + 4, 0.8);
        ctx.fillRect(cx + iw / 2 - 0.8, base - ih * 0.55, 0.8, ih * 0.55);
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
      const x0 = x;
      rims.push(() => ctx.fillRect(x0 + w - 0.8, base - ht, 0.8, ht));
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
      const x0 = x;
      rims.push(() => ctx.fillRect(x0 + w - 0.6, base - ht, 0.8, ht));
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
  if (lit) {
    ctx.fillStyle = rgba(lit, 0.55);
    for (const r of rims) r();
  }
  // проёмы арок: стрельчатые вырезы, сквозь них видно небо
  ctx.globalCompositeOperation = 'destination-out';
  for (const cut of cuts) cut();
  ctx.globalCompositeOperation = 'source-over';
  return c;
}

interface Fortress {
  c: HTMLCanvasElement;
  /** Огни в бойницах (x, y) и верх башен для знамён (x, y). */
  fires: [number, number][];
  tops: [number, number][];
}

function fortressLayer(seed: number, h: number, scale: number, base: number, top: string, bottom: string, blinks: Blink[], layer: number): Fortress {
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
  const tops: [number, number][] = [];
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
    tops.push([x + tw / 2, y0 - 22]);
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
  // закат подсвечивает левый край башен
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,110,60,0.18)';
  for (const [fx, fy] of fires) if (fy > 0) ctx.fillRect(fx - 14, fy - 30, 2, h);
  ctx.restore();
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
      // в глубине ворот — отсвет костра
      const g = ctx.createRadialGradient(fx, h - 10, 0, fx, h - 10, 22);
      g.addColorStop(0, 'rgba(255,120,40,0.4)');
      g.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(fx - 9, gy, 18, h - gy);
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
  return { c, fires: fires.filter((f) => f[1] > 0), tops };
}

// ───────────── пещеры ─────────────

interface Cave {
  c: HTMLCanvasElement;
  /** Кончики кристаллов: x, y, номер цвета. */
  tips: number[];
}

function caveLayer(seed: number, scale: number, top: string, bottom: string, crystals: string[], amp: number, ceil: boolean, giants = 0, worms = 0): Cave {
  const h = UI_H + 60;
  const [c, ctx] = layerCanvas(h, scale);
  const rng = new Rng(seed);
  const emit = makeCanvas(c.width, c.height);
  const ec = emit.getContext('2d')!;
  ec.scale(scale, scale);
  const n = LW;
  const tips: number[] = [];
  const spike = (t: number, s: number): number => Math.pow(pfbm(t, 40, s, 2, 1), 5) * 2.4;
  const ceilY = (t: number): number => 16 + pfbm(t, 7, seed, 3) * amp + spike(t, seed + 5) * amp;
  const floorY = (t: number): number => h - 20 - pfbm(t, 6, seed + 40, 3) * amp * 1.1 - spike(t, seed + 9) * amp * 0.8;
  ctx.beginPath();
  if (ceil) {
    ctx.moveTo(0, 0);
    for (let i = 0; i <= n; i += 1) ctx.lineTo(i, ceilY((i % n) / n));
    ctx.lineTo(LW, 0);
    ctx.closePath();
  }
  ctx.moveTo(0, h);
  for (let i = 0; i <= n; i += 1) ctx.lineTo(i, floorY((i % n) / n));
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
  // исполинские кристаллы: шестигранные столбы, одна грань светится
  for (let g = 0; g < giants; g++) {
    const gx = (g + 0.5) * (LW / giants) + rng.range(-60, 60);
    const gt = gx / LW;
    const by = floorY(((gt % 1) + 1) % 1) + 6;
    const col = rng.pick(crystals);
    const m = rng.int(3, 5);
    for (let j = 0; j < m; j++) {
      const len = rng.range(40, 110) * (j === 0 ? 1.2 : 0.8);
      const w = rng.range(6, 13);
      const lean = rng.range(-0.45, 0.45) + (j - m / 2) * 0.18;
      const bx = gx + (j - m / 2) * w * 0.9;
      const tx = bx + lean * len;
      const ty = by - len;
      const nx = Math.cos(lean) * w;
      // тёмная грань
      ctx.fillStyle = mix(top, '#000000', 0.25);
      ctx.beginPath();
      ctx.moveTo(bx - nx, by);
      ctx.lineTo(tx - nx * 0.9, ty + w * 0.8);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx, by);
      ctx.fill();
      // светлая грань
      for (const [cc, a] of [
        [ctx, 0.5],
        [ec, 0.55],
      ] as const) {
        const gg = cc.createLinearGradient(0, by, 0, ty);
        gg.addColorStop(0, rgba(col, a * 0.35));
        gg.addColorStop(1, rgba(col, a));
        cc.fillStyle = gg;
        cc.beginPath();
        cc.moveTo(bx, by);
        cc.lineTo(tx, ty);
        cc.lineTo(tx + nx * 0.9, ty + w * 0.8);
        cc.lineTo(bx + nx, by);
        cc.fill();
      }
      ctx.strokeStyle = rgba('#ffffff', 0.4);
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      tips.push(tx, ty, crystals.indexOf(col));
    }
  }
  // друзы кристаллов по низу и по своду
  for (let k = 0; k < 22; k++) {
    const cx = rng.range(0, LW);
    const t = cx / LW;
    const up = ceil && rng.chance(0.35);
    const by = up ? ceilY(t) - 2 : floorY(t) + 3;
    const ci = rng.int(0, crystals.length - 1);
    const col = crystals[ci]!;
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
      if (j === 0 && k % 3 === 0) tips.push(bx + lean * Math.abs(len), by + len, ci);
    }
  }
  // светящиеся нити (личинки-светляки) свисают со свода
  for (let k = 0; k < worms && ceil; k++) {
    const cx = rng.range(0, LW);
    const t = cx / LW;
    const y0 = ceilY(t) - 2;
    const cnt = rng.int(3, 7);
    for (let j = 0; j < cnt; j++) {
      const sx = cx + rng.range(-10, 10);
      const len = rng.range(8, 34);
      ctx.fillStyle = rgba('#9af0ff', 0.25);
      ctx.fillRect(sx, y0, 0.4, len);
      for (let d = 3; d < len; d += rng.range(3, 6)) {
        ec.fillStyle = rgba('#7af0ff', 0.9);
        ec.fillRect(sx - 0.3, y0 + d, 1, 1);
        ctx.fillStyle = rgba('#d8ffff', 0.9);
        ctx.fillRect(sx - 0.2, y0 + d, 0.8, 0.8);
      }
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
  return { c, tips };
}

// ───────────── озеро ─────────────

interface Lake {
  c: HTMLCanvasElement;
  ridge: Ridge;
  /** Блёстки лунной дорожки: x, y, длина. */
  glints: Float32Array;
}

/** Дальний берег с отражением в воде: хребет, под ним зеркальная гладь с лунной дорожкой. */
function lakeLayer(o: RidgeOpts, water: number, waterTop: string, waterBottom: string, glitterX: number, glitterCol: string, extra?: (ctx: Ctx, r: Ridge) => void): Lake {
  const r = ridge({ ...o, h: water });
  if (extra) {
    const rc = r.c.getContext('2d')!;
    rc.save();
    extra(rc, r);
    rc.restore();
  }
  const [c, ctx] = layerCanvas(o.h, o.scale);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(r.c, 0, 0, LW, water);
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
  ctx.drawImage(r.c, 0, 0, LW, water);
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
  // лунная дорожка: запечённая основа и блёстки, которые в кадре вспыхивают по очереди
  const gl: number[] = [];
  for (const off of [-LW, 0, LW]) {
    for (let i = 0; i < 130; i++) {
      const k = Math.pow(rng.next(), 0.8);
      const y = water + 1 + k * (o.h - water - 2);
      const spread = 4 + k * 22;
      const w = rng.range(2, 7) * (0.6 + k);
      const gx = glitterX + off + (rng.next() + rng.next() - 1) * spread - w / 2;
      ctx.fillStyle = rgba(glitterCol, 0.14 + rng.next() * 0.36 * (1 - k * 0.5));
      ctx.fillRect(gx, y, w, 0.6);
      if (off === 0 && i % 2 === 0) gl.push(gx, y, w);
    }
  }
  // светлая кромка берега
  ctx.fillStyle = rgba('#ffffff', 0.22);
  ctx.fillRect(0, water - 0.4, LW, 0.8);
  return { c, ridge: r, glints: new Float32Array(gl) };
}

/** Река в долине: извилистая лента с бликами. */
function riverBand(ctx: Ctx, y: number, w: number, top: string, bottom: string, seed: number): Float32Array {
  const pts: number[] = [];
  const yy = (x: number): number => y + (pfbm(x / LW, 4, seed, 3) - 0.5) * 10;
  const ww = (x: number): number => w * (0.6 + pfbm(x / LW, 7, seed + 3, 2) * 0.8);
  ctx.beginPath();
  for (let x = 0; x <= LW; x += 4) ctx.lineTo(x, yy(x) - ww(x) / 2);
  for (let x = LW; x >= 0; x -= 4) ctx.lineTo(x, yy(x) + ww(x) / 2);
  ctx.closePath();
  ctx.fillStyle = vgrad(ctx, y - w, y + w, [
    [0, top],
    [1, bottom],
  ]);
  ctx.fill();
  ctx.strokeStyle = rgba('#ffffff', 0.35);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (let x = 0; x <= LW; x += 4) ctx.lineTo(x, yy(x) - ww(x) / 2 + 0.3);
  ctx.stroke();
  const rng = new Rng(seed);
  for (let i = 0; i < 120; i++) {
    const x = rng.range(0, LW);
    pts.push(x, yy(x) + rng.range(-0.4, 0.4) * ww(x), rng.range(1.5, 4));
  }
  return new Float32Array(pts);
}

/** Зарево лавы далеко внизу: неровная тёплая полоса, бесшовная по X. */
function lavaBand(): HTMLCanvasElement {
  const [c, ctx] = layerCanvas(80, 1);
  for (let x = 0; x < LW; x += 2) {
    const a = 0.12 + Math.pow(pfbm(x / LW, 6, 77, 3), 2) * 0.5;
    const g = ctx.createLinearGradient(0, 0, 0, 80);
    g.addColorStop(0, 'rgba(255,80,20,0)');
    g.addColorStop(0.7, `rgba(255,90,24,${a * 0.6})`);
    g.addColorStop(1, `rgba(255,140,40,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2, 80);
  }
  return stretched(blurred(c, 4), LW, 80);
}

// ───────────── сборка зон ─────────────

const cache = new ByteBudgetCache<ZoneId, Background>('backgrounds', RENDER_CACHE_BUDGET.backgrounds, { maxEntries: 2, track: true });
/** Только числа, без холстов: оценка повторной запечки после вытеснения. */
const knownBytes = new Map<string, number>();

function backgroundBytes(bg: Background): number {
  const textures = bg.fx.flatMap((layer) => layer.flatMap((draw) => draw.textures ?? []));
  return canvasBytes(bg.sky, bg.mist, bg.clouds, ...bg.layers.map((layer) => layer.canvas), ...textures);
}

/** Слой вверх ногами: хребты висят с потолка мира. */
function flipped(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = makeCanvas(src.width, src.height);
  const x = c.getContext('2d')!;
  x.translate(0, src.height);
  x.scale(1, -1);
  x.drawImage(src, 0, 0);
  return c;
}

/** Обломки карты, зависшие в пустоте: клетки «потерянной текстуры» и растянутые вверх грани. */
function debrisLayer(seed: number, h: number, scale: number): HTMLCanvasElement {
  const [c, ctx] = layerCanvas(h, scale);
  const rng = new Rng(seed);
  for (let i = 0; i < 16; i++) {
    const x = Math.floor(rng.range(0, LW - 40));
    const y = Math.floor(rng.range(40, h - 30));
    const cw = rng.int(2, 7);
    const ch = rng.int(1, 3);
    const cell = rng.chance(0.3) ? 6 : 4;
    // грань, утянутая в потолок
    if (rng.chance(0.55)) {
      const g = ctx.createLinearGradient(0, 0, 0, y);
      g.addColorStop(0, rgba('#6a6c7a', 0));
      g.addColorStop(1, rgba('#6a6c7a', 0.32));
      ctx.fillStyle = g;
      ctx.fillRect(x + rng.int(0, cw * cell - 1), 0, 1, y);
    }
    for (let cy = 0; cy < ch; cy++)
      for (let cx = 0; cx < cw; cx++) {
        if (rng.chance(0.12)) continue;
        const odd = (cx + cy) % 2 === 0;
        ctx.fillStyle = rng.chance(0.06) ? '#7a2230' : odd ? '#23242c' : '#0e0e13';
        ctx.fillRect(x + cx * cell, y + cy * cell, cell, cell);
      }
    ctx.fillStyle = rgba('#8d8d9a', 0.5);
    ctx.fillRect(x, y, cw * cell, 0.5);
  }
  return c;
}

function build(zid: ZoneId): Background {
  const BAKE = bakeScale();
  const seed = zid.length * 1337 + zid.charCodeAt(0);
  const layers: BgLayer[] = [];
  const blinks: Blink[] = [];
  const fx: FxDraw[][] = [[]];
  let sky: { canvas: HTMLCanvasElement; stars: Float32Array };
  let mist: HTMLCanvasElement | null;
  let clouds: HTMLCanvasElement | null = null;
  let cloudY = 20;
  let cloudAlpha = 0;
  let starColor = '#c8d0ff';
  /** Добавить слой; вернуть его номер. */
  const L = (canvas: HTMLCanvasElement, scale: number, fx_: number, fy: number, y: number, fill: string | null, m = 0): number => {
    // дальние слои пишутся мельче (они вне фокуса) и один раз растягиваются до рабочего масштаба
    if (scale < BAKE) layers.push({ canvas: stretched(canvas, LW, canvas.height / scale), scale: BAKE, fx: fx_, fy, y, fill, mist: m });
    else layers.push({ canvas, scale, fx: fx_, fy, y, fill, mist: m });
    fx.push([]);
    return layers.length - 1;
  };
  /** Живая деталь поверх слоя (after = -1 — на небе). */
  const F = (after: number, d: FxDraw, ...textures: HTMLCanvasElement[]): void => {
    fx[after + 1]!.push(textures.length ? withTextures(d, ...textures) : d);
  };
  const mistTex = (color: string): HTMLCanvasElement => stretched(softNoise(240, 20, seed + 3, color, 30, 7, 0.3, 2.4, (t) => Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 1.5), 720, 74);
  switch (zid) {
    case 'city': {
      sky = bakeSky(
        {
          stops: [
            [0, '#04020f'],
            [0.4, '#0e0730'],
            [0.7, '#2c0f58'],
            [0.88, '#5a1868'],
            [1, '#8a2470'],
          ],
          stars: 110,
          starsTo: 0.55,
          starColor: '#c8b8ff',
          moon: { x: 384, y: 44, r: 12, color: '#f6ecd8', crescent: 0.42, halo: 1 },
          glow: [
            { color: '#ff3d8b', y: 262, a: 0.4, rx: 440, ry: 130 },
            { color: '#ff8a4a', y: 280, a: 0.22, rx: 260, ry: 70, x: 150 },
            { color: '#3fe0d0', y: 276, a: 0.14, rx: 200, ry: 80, x: 400 },
          ],
          bands: { color: '#7a3a9a', y: 70, h: 80, a: 0.3, seed: seed + 1 },
        },
        seed,
      );
      F(-1, lightning({ seed: seed + 4, period: 900, y: 40, color: '#c890ff', a: 0.4 }));
      // гроза волнами: небо вспыхивает за хребтом и высотками
      F(-1, storm('city', '#7a64d8', '#f4ecff'));
      // Гиссарский хребет за городом: снег в лунном свете
      L(ridgeLayer({ seed, h: 150, scale: 1, base: 62, amp: 44, cells: 5, ridged: 0.7, top: '#2a1658', bottom: '#5a2070', snow: { color: '#7a64b8', line: 0.45, shade: '#3a2478' }, facet: { color: '#12072e', a: 0.45 }, rim: { color: '#c890ff', a: 0.25 } }), 1, 0.03, 0.02, 84, '#5a2070', 0.5);
      // дальние кварталы с телебашней и высотками
      const far = cityLayer({ seed: seed + 1, h: 200, scale: 1, base: 150, minW: 14, maxW: 30, minH: 40, maxH: 112, gap: 8, top: '#1d0f40', bottom: '#431a62', windows: 0.22, winA: 0.6, signs: 0, detail: false, layer: 1, spires: 0.5, landmark: 610 }, blinks);
      const l1 = L(far.c, 1, 0.08, 0.04, 70, '#431a62', 0.5);
      // прожекторы с крыш высоток
      const tall = [...far.bs].sort((a, b) => a.top - b.top).slice(0, 3);
      F(l1, beams(tall.map((b, i) => ({ x: b.x + b.w / 2, y: b.top, ph: i * 2.1, sp: 0.006 + i * 0.002 })), bakeBeam('#b8a0ff'), 0.32));
      F(l1, flyers({ seed: seed + 5, n: 5, y0: 56, y1: 130, par: 0.1 }));
      // эстакада с огнями машин
      const lh = L(highwayLayer(seed + 7, BAKE, 120, 22, '#1a0c34', '#2a1048', '#ffb060'), BAKE, 0.15, 0.07, 140, null, 0.3);
      F(
        lh,
        traffic(
          [
            { y: 20, dir: 1, speed: 0.9, n: 22, color: '#fff2d8' },
            { y: 21.2, dir: -1, speed: 0.75, n: 18, color: '#ff3a4a' },
          ],
          seed,
        ),
      );
      // средний квартал: вывески, ленты, голограммы на крышах
      const mid = cityLayer({ seed: seed + 2, h: 220, scale: BAKE, base: 170, minW: 26, maxW: 54, minH: 50, maxH: 130, gap: 14, top: '#150a30', bottom: '#33134e', windows: 0.26, winA: 0.85, signs: 0.4, detail: true, layer: layers.length, strips: 0.3, boards: 0.35 }, blinks);
      const l2 = L(mid.c, BAKE, 0.24, 0.1, 96, '#33134e', 0.4);
      const words = ['ЧОЙ', 'НОН', 'ОШ', 'КИНО', 'ПАМИР', 'ЧАРОҒ'];
      const icons = ['pom', 'tea', 'note', 'bolt'] as const;
      const bl: Board[] = mid.boards.map((s, i) => {
        const col = NEON[(i * 2 + 1) % NEON.length]!;
        return { ...s, color: col, frames: bakeBoard(s.w, s.h, col, words[i % words.length]!, icons[i % icons.length]!, seed + i), ph: i * 71 };
      });
      F(l2, windows(mid.wins, ['#ffd27a', '#ffb060', '#ffe9b0'], seed + 2));
      F(l2, boards(bl));
      F(l2, rainVeil(bakeRainVeil('#a8a0e8', seed + 9), 0.32, 3.2, 'city'));
      // ближние крыши
      const near = cityLayer({ seed: seed + 3, h: 200, scale: BAKE, base: 150, minW: 40, maxW: 80, minH: 34, maxH: 96, gap: 22, top: '#0c0520', bottom: '#210c3a', windows: 0.3, winA: 1, signs: 0.6, detail: true, layer: layers.length, strips: 0.25 }, blinks);
      const l3 = L(near.c, BAKE, 0.42, 0.18, 150, '#210c3a');
      F(l3, windows(near.wins, ['#ffd27a', '#ff9a5a', '#ffe9b0'], seed + 3));
      mist = mistTex('#c8508a');
      clouds = litClouds(seed + 8, '#3a1a5e', '#ff6aa8', 40, 9, 0.44, true);
      cloudY = 24;
      cloudAlpha = 0.55;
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
      F(-1, meteors({ seed, period: 700, yMax: 60, color: '#e8f0ff', a: 0.8, chance: 0.4 }));
      const l0 = L(ridgeLayer({ seed, h: 190, scale: 1, base: 76, amp: 62, cells: 4, ridged: 0.85, top: '#6a86a4', bottom: '#b0a8ac', facet: { color: '#3a5478', a: 0.5 }, snow: { color: '#fff4ec', line: 0.1, shade: '#9ab0d0' }, strata: { light: '#f0d8d0', dark: '#3a5478', a: 0.16, n: 2 }, haze: { color: '#e0b8a4', a: 0.5, from: 90 } }), 1, 0.03, 0.02, 56, '#b0a8ac', 0.3);
      F(l0, soar({ seed: 1, x: 140, y: 74, rx: 70, ry: 18, speed: 0.006, size: 4, color: '#1a2a40', a: 0.75, par: 0.05 }));
      F(l0, soar({ seed: 4, x: 380, y: 92, rx: 50, ry: 14, speed: -0.008, size: 3, color: '#22324a', a: 0.6, par: 0.05 }));
      // второй хребет: водопады в ложбинах
      const r1 = ridge({ seed: seed + 1, h: 190, scale: 1, base: 84, amp: 54, cells: 5, ridged: 0.75, top: '#3e5c7a', bottom: '#8a98a4', facet: { color: '#1e3450', a: 0.5 }, snow: { color: '#e4ecf4', line: 0.5, shade: '#8aa0c0' }, strata: { light: '#c8d0dc', dark: '#1e3450', a: 0.18, n: 2 }, haze: { color: '#c0b4b4', a: 0.4, from: 100 } });
      const fl1: Fall[] = gullies(r1, 1, 3, seed, 8).flatMap((x, i) => cascade(x, ridgeY(r1, x, 1) + 6, 40 + i * 12, 6 + (i % 2) * 2, seed + i));
      const r1c = r1.c.getContext('2d')!;
      for (const f of fl1) bakeFallStatic(r1c, f, '#dfeaf2');
      const l1 = L(r1.c, 1, 0.08, 0.04, 84, '#8a98a4', 0.4);
      F(l1, falls(fl1, bakeFall(8, 48, '#cfe0ee', seed), 1.1, '#eef4ff', 0.85));
      L(ridgeLayer({ seed: seed + 2, h: 180, scale: BAKE, base: 70, amp: 40, cells: 6, ridged: 0.55, top: '#24405a', bottom: '#5a7684', facet: { color: '#102438', a: 0.45 }, haze: { color: '#9ab0b4', a: 0.35, from: 90 }, trees: { kind: 'juniper', n: 46, size: 9, color: '#1c3448' } }), BAKE, 0.16, 0.08, 118, '#5a7684', 0.45);
      const l3 = L(ridgeLayer({ seed: seed + 3, h: 160, scale: BAKE, base: 62, amp: 30, cells: 7, ridged: 0.4, top: '#15293a', bottom: '#2e4a54', facet: { color: '#08141e', a: 0.4 }, trees: { kind: 'poplar', n: 60, size: 26, color: '#11222f' }, rim: { color: '#ffc8a0', a: 0.16 } }), BAKE, 0.3, 0.14, 152, '#2e4a54', 0.35);
      F(l3, birds({ seed: seed + 6, n: 7, y: 120, dy: 12, size: 2, speed: 0.55, gap: 1.6, color: '#0e1c28', a: 0.7, par: 0.2 }));
      L(ridgeLayer({ seed: seed + 4, h: 120, scale: BAKE, base: 50, amp: 22, cells: 8, ridged: 0.3, top: '#0b1822', bottom: '#142a30', trees: { kind: 'pine', n: 80, size: 30, color: '#09141c' } }), BAKE, 0.5, 0.22, 200, '#142a30');
      mist = mistTex('#e8d8d0');
      clouds = litClouds(seed + 8, '#8a90a8', '#ffd0b0', 44, 8, 0.46, true);
      cloudY = 18;
      cloudAlpha = 0.34;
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
          stars: 200,
          starsTo: 0.62,
          starColor: '#c8f0ff',
          moon: { x: 318, y: 50, r: 13, color: '#f2f8ec', halo: 1.2 },
          glow: [{ color: '#7ae8d8', y: 215, a: 0.3, rx: 400, ry: 70 }],
          bands: { color: '#5ab0b8', y: 96, h: 56, a: 0.22, seed: seed + 1 },
        },
        seed,
      );
      F(-1, meteors({ seed: seed + 2, period: 520, yMax: 80, color: '#d8fff8', a: 0.85 }));
      L(ridgeLayer({ seed, h: 170, scale: 1, base: 80, amp: 58, cells: 4, ridged: 0.85, top: '#3a7a90', bottom: '#6ab8b4', facet: { color: '#12405a', a: 0.5 }, snow: { color: '#e8faf6', line: 0.2, shade: '#8ac8d0' }, strata: { light: '#c8f0ec', dark: '#12405a', a: 0.14, n: 1 }, haze: { color: '#8ad8cc', a: 0.5, from: 90 } }), 1, 0.03, 0.02, 56, '#6ab8b4', 0.4);
      // дальний берег: с утёса в озеро падает водопад
      const lakeFalls: Fall[] = [];
      const lake = lakeLayer(
        { seed: seed + 1, h: 190, scale: BAKE, base: 60, amp: 44, cells: 5, ridged: 0.7, top: '#164a60', bottom: '#2a7a84', facet: { color: '#062a3c', a: 0.5 }, snow: { color: '#d0eef0', line: 0.55, shade: '#6aa8b8' }, trees: { kind: 'juniper', n: 30, size: 7, color: '#0e3848' } },
        96,
        '#3aa4a4',
        '#0e4a5c',
        640,
        '#f2fff0',
        (ctx, r) => {
          for (const x of gullies(r, BAKE, 2, seed + 1, 6)) {
            const y = ridgeY(r, x, BAKE) + 4;
            if (y > 88) continue;
            for (const f of cascade(x, y, 96 - y, 7, seed + x)) {
              lakeFalls.push(f);
              bakeFallStatic(ctx, f, '#d8f4f0');
            }
          }
        },
      );
      const l1 = L(lake.c, BAKE, 0.07, 0.04, 92, '#0e4a5c', 0.3);
      F(l1, falls(lakeFalls, bakeFall(8, 48, '#c8f0ec', seed + 1), 1, '#e8fffa', 0.8));
      F(l1, glitter(lake.glints, '#ffffff', 0.9));
      L(ridgeLayer({ seed: seed + 3, h: 150, scale: BAKE, base: 58, amp: 30, cells: 6, ridged: 0.4, top: '#0a2c3a', bottom: '#134852', facet: { color: '#041620', a: 0.4 }, trees: { kind: 'poplar', n: 40, size: 24, color: '#082430' }, rim: { color: '#a0fff0', a: 0.14 } }), BAKE, 0.26, 0.13, 168, '#134852', 0.3);
      L(ridgeLayer({ seed: seed + 4, h: 110, scale: BAKE, base: 46, amp: 20, cells: 8, ridged: 0.3, top: '#061a24', bottom: '#0a2a34', trees: { kind: 'juniper', n: 50, size: 16, color: '#05161e' } }), BAKE, 0.46, 0.2, 212, '#0a2a34');
      mist = mistTex('#a8f0e4');
      clouds = litClouds(seed + 8, '#0e3a4a', '#a8f0e0', 52, 7, 0.52, false);
      cloudY = 26;
      cloudAlpha = 0.4;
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
      F(-1, rays(bakeRays(330, 172, '#ffd890', 26, 300, seed), 0.6));
      F(-1, birds({ seed: seed + 3, n: 9, y: 70, dy: 16, size: 1.8, speed: 0.9, gap: 1.2, color: '#3a1a20', a: 0.65, par: 0.05, flap: 0.35 }));
      L(ridgeLayer({ seed, h: 150, scale: 1, base: 70, amp: 34, cells: 3, ridged: 0.3, top: '#a8583e', bottom: '#eeaa62', facet: { color: '#7a3430', a: 0.35, dir: -1 }, strata: { light: '#ffc890', dark: '#7a3430', a: 0.14, n: 1 }, haze: { color: '#ffc880', a: 0.6, from: 70 } }), 1, 0.03, 0.02, 100, '#eeaa62', 0.5);
      L(ruinsLayer(seed + 1, 190, 1, 120, '#7c3c34', '#d08a52', false, '#ffd890'), 1, 0.1, 0.05, 76, '#d08a52', 0.6);
      const l2 = L(ruinsLayer(seed + 2, 200, BAKE, 124, '#4e2428', '#96583a', false, '#ffb060'), BAKE, 0.2, 0.1, 102, '#96583a', 0.5);
      F(l2, birds({ seed: seed + 7, n: 4, y: 110, dy: 8, size: 2.4, speed: 0.7, gap: 2.4, color: '#2a1218', a: 0.75, par: 0.15, flap: 0.3 }));
      L(ruinsLayer(seed + 3, 220, BAKE, 136, '#2a1218', '#54281e', true, '#ff9a50'), BAKE, 0.38, 0.17, 128, '#54281e');
      mist = mistTex('#ffc888');
      clouds = litClouds(seed + 8, '#c07060', '#ffe0a0', 50, 7, 0.48, true);
      cloudY = 60;
      cloudAlpha = 0.4;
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
            { color: '#5a3ad0', y: 150, a: 0.22, rx: 300, ry: 150, x: 130 },
            { color: '#2a8ad0', y: 100, a: 0.15, rx: 220, ry: 120, x: 380 },
            { color: '#ff6a2a', y: 300, a: 0.2, rx: 380, ry: 90 },
          ],
        },
        seed,
      );
      const crystals0 = ['#a88cff', '#7ae8ff'];
      const c0 = caveLayer(seed, 1, '#3a2e7a', '#4a3088', crystals0, 30, true, 5, 0);
      const l0 = L(c0.c, 1, 0.06, 0.04, -20, null, 0.5);
      F(l0, pulses(new Float32Array(c0.tips), crystals0, { r: 14, a: 0.5, speed: 0.021, sharp: 3 }));
      // лава далеко внизу: зарево дышит
      const lava = lavaBand();
      F(l0, (ctx, t, ox, y) => {
        const k = 0.75 + 0.25 * Math.sin(t * 0.017) * Math.sin(t * 0.0071 + 1);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.8 * k;
        wrapImg(ctx, lava, ox * 0.5 + t * 0.03, y + VIEW_H - 30, LW, 80);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }, lava);
      const crystals1 = ['#c0a8ff', '#5ef0e0'];
      const c1 = caveLayer(seed + 5, 1, '#281e5a', '#322066', crystals1, 44, true, 3, 10);
      const l1 = L(c1.c, 1, 0.14, 0.08, -24, null, 0.45);
      F(l1, pulses(new Float32Array(c1.tips), crystals1, { r: 10, a: 0.55, speed: 0.027, sharp: 4 }));
      const crystals2 = ['#d8c8ff', '#7af0e8', '#ffb07a'];
      const c2 = caveLayer(seed + 9, BAKE, '#18123a', '#1e1444', crystals2, 56, true, 2, 14);
      const l2 = L(c2.c, BAKE, 0.28, 0.14, -30, null);
      F(l2, pulses(new Float32Array(c2.tips), crystals2, { r: 9, a: 0.5, speed: 0.033, sharp: 4 }));
      F(l1, motes({ seed: seed + 3, n: 46, colors: ['#9af0ff', '#c0a8ff', '#ffb07a'], par: 0.12, rise: 0.12, glow: 12, a: 0.7 }));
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
          stars: 680,
          starsTo: 0.86,
          starColor: '#d0dcff',
          milky: true,
          moon: { x: 96, y: 54, r: 11, color: '#f0f4ff', halo: 1.3 },
          glow: [
            { color: '#5a8aff', y: 240, a: 0.3, rx: 460, ry: 80 },
            { color: '#3ad8a0', y: 130, a: 0.1, rx: 320, ry: 50, x: 330 },
          ],
        },
        seed,
      );
      F(-1, aurora(bakeAurora(seed + 11), 8, 0.55));
      F(-1, meteors({ seed: seed + 2, period: 420, yMax: 90, color: '#e8f0ff', a: 0.9 }));
      const r0 = ridge({ seed, h: 210, scale: 1, base: 92, amp: 84, cells: 4, ridged: 0.95, top: '#3c4e8a', bottom: '#7088c0', facet: { color: '#141c4a', a: 0.6 }, snow: { color: '#f4f8ff', line: 0.25, shade: '#8aa0e0' }, strata: { light: '#d8e4ff', dark: '#141c4a', a: 0.16, n: 2 }, haze: { color: '#7a94d0', a: 0.5, from: 120 } });
      const l0 = L(r0.c, 1, 0.03, 0.02, 30, '#7088c0', 0.5);
      // снежные флаги: ветер срывает снег с вершин
      const peaks: number[] = [];
      for (let i = 1; i < r0.ys.length - 1; i += 2) {
        const y = r0.ys[i]!;
        let top = true;
        for (let k = -40; k <= 40 && top; k += 4) if (r0.ys[(i + k + LW) % LW]! < y) top = false;
        if (top && y < 70) peaks.push(i, y);
      }
      const plume = stretched(softNoise(64, 12, seed + 21, '#eef4ff', 14, 4, 0.3, 2, (t) => Math.sin(t * Math.PI)), 72, 14);
      F(l0, (ctx, t, ox, y) => {
        for (let i = 0; i < peaks.length; i += 2) {
          let sx = peaks[i]! - ox;
          sx -= Math.floor(sx / LW) * LW;
          if (sx > VIEW_W + 10) sx -= LW;
          if (sx < -80) continue;
          const k = 0.5 + 0.5 * Math.sin(t * 0.011 + i);
          ctx.globalAlpha = 0.25 + 0.3 * k;
          ctx.drawImage(plume, sx - 2, y + peaks[i + 1]! - 6, 50 + k * 30, 12);
        }
        ctx.globalAlpha = 1;
      }, plume);
      // в метель дальние хребты тонут в белой мгле, ближние — меньше
      F(l0, whiteout('pamir', '#b8c8e4', 0.55));
      const l1p = L(ridgeLayer({ seed: seed + 1, h: 200, scale: BAKE, base: 92, amp: 66, cells: 5, ridged: 0.9, top: '#28366a', bottom: '#5068a0', facet: { color: '#0c1236', a: 0.6 }, snow: { color: '#e8f0ff', line: 0.2, shade: '#7a90d0' }, strata: { light: '#b8c8f0', dark: '#0c1236', a: 0.16, n: 2 }, haze: { color: '#6880b8', a: 0.4, from: 110 } }), BAKE, 0.08, 0.04, 72, '#5068a0', 0.5);
      F(l1p, whiteout('pamir', '#aabcdc', 0.35));
      L(ridgeLayer({ seed: seed + 2, h: 170, scale: BAKE, base: 74, amp: 44, cells: 6, ridged: 0.8, top: '#182450', bottom: '#30467c', facet: { color: '#060a26', a: 0.55 }, snow: { color: '#d0dcf8', line: 0.15, shade: '#6078b8' }, rim: { color: '#c8dcff', a: 0.2 } }), BAKE, 0.18, 0.09, 124, '#30467c', 0.4);
      L(ridgeLayer({ seed: seed + 3, h: 120, scale: BAKE, base: 50, amp: 26, cells: 8, ridged: 0.6, top: '#0c1430', bottom: '#162248', facet: { color: '#03051a', a: 0.5 }, snow: { color: '#b0c0e8', line: 0.3, shade: '#5068a8' } }), BAKE, 0.36, 0.17, 196, '#162248');
      mist = mistTex('#c8d8ff');
      clouds = litClouds(seed + 8, '#4a5a98', '#d8e4ff', 60, 6, 0.5, false);
      cloudY = 150;
      cloudAlpha = 0.4;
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
      F(-1, birds({ seed: seed + 4, n: 5, y: 64, dy: 10, size: 3.2, speed: 0.4, gap: 1.8, color: '#2a3020', a: 0.7, par: 0.04, flap: 0.12 }));
      L(ridgeLayer({ seed, h: 150, scale: 1, base: 70, amp: 26, cells: 4, ridged: 0.3, top: '#7a8a6a', bottom: '#c8b070', facet: { color: '#4a5a4a', a: 0.4 }, haze: { color: '#f0d080', a: 0.5, from: 70 } }), 1, 0.03, 0.02, 96, '#c8b070', 0.4);
      // пойма: протока блестит между холмами
      const r1 = ridge({ seed: seed + 1, h: 160, scale: 1, base: 60, amp: 20, cells: 6, ridged: 0.2, top: '#5a6a44', bottom: '#9a9258', haze: { color: '#d8c070', a: 0.4, from: 80 }, trees: { kind: 'poplar', n: 50, size: 16, color: '#4a5a38' } });
      const riv = riverBand(r1.c.getContext('2d')!, 92, 5, '#f8e0a0', '#c8b070', seed + 2);
      const l1 = L(r1.c, 1, 0.08, 0.04, 112, '#9a9258', 0.4);
      F(l1, glitter(riv, '#fff8e0', 0.8, 12));
      const l2 = L(ridgeLayer({ seed: seed + 2, h: 170, scale: BAKE, base: 62, amp: 16, cells: 7, ridged: 0.15, top: '#34442a', bottom: '#5a6234', haze: { color: '#a8a058', a: 0.3, from: 90 }, trees: { kind: 'poplar', n: 64, size: 30, color: '#2a3a22' } }), BAKE, 0.18, 0.08, 132, '#5a6234', 0.4);
      F(l2, birds({ seed: seed + 9, n: 11, y: 120, dy: 14, size: 1.6, speed: 0.8, gap: 1.4, color: '#1e2616', a: 0.6, par: 0.15, flap: 0.4 }));
      L(ridgeLayer({ seed: seed + 3, h: 150, scale: BAKE, base: 54, amp: 12, cells: 8, ridged: 0.1, top: '#18220f', bottom: '#2a3018', trees: { kind: 'poplar', n: 44, size: 46, color: '#131b0c' }, rim: { color: '#ffd880', a: 0.18 } }), BAKE, 0.36, 0.16, 176, '#2a3018');
      mist = mistTex('#f0e0a0');
      clouds = litClouds(seed + 8, '#a89060', '#ffe8a8', 44, 8, 0.44, true);
      cloudY = 22;
      cloudAlpha = 0.36;
      starColor = '#fff0c8';
      break;
    }
    case 'asht': {
      // ясный день в предгорьях: красные холмы Курамы, белая полоса соли, сады в цвету
      sky = bakeSky(
        {
          stops: [
            [0, '#3070b8'],
            [0.34, '#62a0d8'],
            [0.66, '#a8d0ec'],
            [0.88, '#f0e4d4'],
            [1, '#ffecd0'],
          ],
          stars: 0,
          starsTo: 0,
          starColor: '#ffffff',
          sun: { x: 372, y: 62, r: 12, color: '#fffdf0', halo: '#ffd890' },
          glow: [
            { color: '#ffd8b0', y: 232, a: 0.4, rx: 440, ry: 90 },
            { color: '#fff0b0', x: 372, y: 62, a: 0.22, rx: 170, ry: 110 },
          ],
          bands: { color: '#ffffff', y: 44, h: 60, a: 0.3, seed: seed + 1 },
        },
        seed,
      );
      F(-1, rays(bakeRays(372, 62, '#fff4d0', 22, 230, seed), 0.45, 0.006));
      F(-1, soar({ seed: 2, x: 200, y: 56, rx: 60, ry: 16, speed: 0.007, size: 4.2, color: '#4a3a3a', a: 0.7, par: 0.03 }));
      F(-1, birds({ seed: seed + 5, n: 6, y: 90, dy: 14, size: 1.7, speed: 0.95, gap: 1.5, color: '#3a3040', a: 0.6, par: 0.06, flap: 0.4 }));
      L(ridgeLayer({ seed, h: 190, scale: 1, base: 88, amp: 58, cells: 4, ridged: 0.7, top: '#a87a78', bottom: '#e0b8a0', facet: { color: '#6a4a5a', a: 0.4 }, snow: { color: '#fffaf6', line: 0.12, shade: '#d8b8c0' }, strata: { light: '#ffe0d0', dark: '#6a4a5a', a: 0.14, n: 2 }, haze: { color: '#f4d8c0', a: 0.55, from: 96 } }), 1, 0.03, 0.02, 52, '#e0b8a0', 0.45);
      L(ridgeLayer({ seed: seed + 1, h: 170, scale: 1, base: 70, amp: 34, cells: 5, ridged: 0.45, top: '#b06a4a', bottom: '#d89a6a', facet: { color: '#7a4030', a: 0.4 }, strata: { light: '#f0b888', dark: '#7a4030', a: 0.16, n: 1 }, haze: { color: '#f0c8a0', a: 0.45, from: 84 } }), 1, 0.08, 0.04, 96, '#d89a6a', 0.4);
      L(ridgeLayer({ seed: seed + 2, h: 160, scale: BAKE, base: 60, amp: 20, cells: 6, ridged: 0.2, top: '#9a8a48', bottom: '#c8b468', haze: { color: '#f4e8c0', a: 0.35, from: 86 }, trees: { kind: 'poplar', n: 38, size: 22, color: '#5a7a3a' } }), BAKE, 0.18, 0.08, 136, '#c8b468', 0.4);
      L(ridgeLayer({ seed: seed + 3, h: 140, scale: BAKE, base: 50, amp: 12, cells: 8, ridged: 0.1, top: '#5a6a2c', bottom: '#7a7a38', trees: { kind: 'poplar', n: 26, size: 40, color: '#3a5226' }, rim: { color: '#fff0c0', a: 0.2 } }), BAKE, 0.36, 0.16, 182, '#7a7a38');
      mist = mistTex('#fff0e0');
      // кучевые облака: белые макушки, сизое брюхо
      clouds = litClouds(seed + 8, '#c8d4e4', '#ffffff', 34, 9, 0.42, false);
      cloudY = 30;
      cloudAlpha = 0.75;
      break;
    }
    case 'under': {
      // изнанка карты: мир висит над головой вверх ногами, под ногами сетка уходит в пустоту
      sky = bakeSky(
        {
          stops: [
            [0, '#030304'],
            [0.5, '#0b0b10'],
            [0.68, '#1c1217'],
            [1, '#060608'],
          ],
          stars: 34,
          starsTo: 0.62,
          starColor: '#8d8d9a',
          glow: [{ color: '#e23a4b', y: 180, a: 0.2, rx: 440, ry: 40 }],
        },
        seed,
      );
      starColor = '#a8a8b6';
      // чёрная дыра: диск в белой короне и наклонные кольца — дальняя половина за диском, ближняя поверх
      const RINGS: readonly (readonly [number, number, number, number, string])[] = [
        [33, 5, 0.95, 1.6, '#fff4e8'],
        [43, 6.5, 0.7, 1.2, '#ffc9b0'],
        [55, 8.5, 0.5, 1, '#e23a4b'],
        [70, 11, 0.3, 0.8, '#e23a4b'],
        [88, 14, 0.14, 0.8, '#8d8d9a'],
      ];
      F(-1, (ctx, t, _ox, _y, camX) => {
        const x = VIEW_W * 0.6 - camX * 0.012;
        const y = 108;
        const k = 0.8 + 0.2 * Math.sin(t * 0.021);
        const tilt = -0.2;
        const half = (near: boolean): void => {
          for (let i = 0; i < RINGS.length; i++) {
            const [rx, ry, a, w, col] = RINGS[i]!;
            ctx.strokeStyle = rgba(col, a * (0.82 + 0.18 * Math.sin(t * 0.033 + i * 1.7)));
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, tilt, near ? 0 : Math.PI, near ? Math.PI : Math.PI * 2);
            ctx.stroke();
          }
        };
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.45 * k;
        drawGlow(ctx, '#e23a4b', x, y, 70);
        ctx.globalAlpha = 1;
        drawGlow(ctx, '#f0f0f6', x, y, 34);
        drawGlow(ctx, '#f0f0f6', x - 6, y - 5, 26);
        half(false);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#030304';
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
        // корона: тонкое кольцо, сверху ярче — свет дальней стороны, загнутый над диском
        ctx.strokeStyle = rgba('#f0f0f6', 0.55 + 0.25 * k);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(x, y, 18.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = rgba('#ffe9d8', 0.75);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x, y, 20, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        half(true);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#030304';
        // раз в несколько секунд диск «рвёт» по строке
        const g = t % 430;
        if (g < 6) {
          const sy = y - 12 + ((t / 430) | 0) * 7 % 20;
          ctx.fillRect(x - 18 + (g < 3 ? 7 : -5), sy, 36, 3);
        }
      });
      const far = ridgeLayer({ seed, h: 130, scale: 1, base: 56, amp: 38, cells: 5, ridged: 0.7, top: '#24252e', bottom: '#101014', facet: { color: '#000000', a: 0.45, dir: -1 }, strata: { light: '#5a5c6a', dark: '#000000', a: 0.14, n: 1 } });
      const l0 = L(flipped(far), 1, 0.04, 0.02, -34, null, 0);
      F(l0, (ctx, _t, _ox, y) => {
        ctx.fillStyle = '#101014';
        ctx.fillRect(0, -FRAME.oy - 1, VIEW_W, y + FRAME.oy + 1.5);
      });
      // сетка пола: линии сходятся к горизонту и медленно едут на зрителя
      F(l0, (ctx, t, _ox, _y, camX, camUp) => {
        const hy = 180 + camUp * 0.05;
        const bot = VIEW_H + 24;
        const vx = VIEW_W / 2;
        const g = ctx.createLinearGradient(0, hy, 0, bot);
        g.addColorStop(0, rgba('#e23a4b', 0));
        g.addColorStop(0.12, rgba('#b85a66', 0.3));
        g.addColorStop(1, rgba('#8d8d9a', 0.42));
        ctx.strokeStyle = g;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        const D = bot - hy;
        const f = 1 - ((t * 0.006) % 1);
        for (let i = 0; i < 14; i++) {
          const yy = hy + D / (i + f);
          if (yy > bot) continue;
          ctx.moveTo(0, yy);
          ctx.lineTo(VIEW_W, yy);
        }
        const S = 64;
        const off = (((camX * 0.3) / S) % 1 + 1) % 1;
        const n = Math.ceil(VIEW_W / S) + 6;
        for (let j = -n; j <= n; j++) {
          ctx.moveTo(vx, hy);
          ctx.lineTo(vx + (j - off) * S * 2.2, bot);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rgba('#e23a4b', 0.5);
        ctx.fillRect(0, hy - 0.4, VIEW_W, 0.8);
        ctx.globalCompositeOperation = 'source-over';
      });
      const near = ridgeLayer({ seed: seed + 4, h: 110, scale: BAKE, base: 52, amp: 30, cells: 7, ridged: 0.5, top: '#0c0c11', bottom: '#050507', rim: { color: '#c9c9d4', a: 0.16 } });
      const l1 = L(flipped(near), BAKE, 0.12, 0.06, -52, null, 0.3);
      F(l1, (ctx, _t, _ox, y) => {
        ctx.fillStyle = '#050507';
        ctx.fillRect(0, -FRAME.oy - 1, VIEW_W, y + FRAME.oy + 1.5);
      });
      const l2 = L(debrisLayer(seed + 7, 200, BAKE), BAKE, 0.22, 0.1, 0, null);
      F(l2, motes({ seed: seed + 5, n: 40, colors: ['#e8e8f0', '#c9c9d4', '#e23a4b'], par: 0.14, rise: 0.2, glow: 6, a: 0.55 }));
      mist = mistTex('#4a4a56');
      break;
    }
    case 'hisor':
    default: {
      // кровавый закат за крепостью
      sky = bakeSky(
        {
          stops: [
            [0, '#08040f'],
            [0.36, '#221030'],
            [0.64, '#5e1a30'],
            [0.86, '#b84a30'],
            [1, '#f0943c'],
          ],
          stars: 50,
          starsTo: 0.3,
          starColor: '#ffd0c0',
          moon: { x: 112, y: 62, r: 15, color: '#ff8a5a', halo: 1.4 },
          glow: [{ color: '#ff6a2a', y: 240, a: 0.34, rx: 460, ry: 100 }],
          bands: { color: '#160818', y: 60, h: 110, a: 0.75, seed: seed + 1 },
        },
        seed,
      );
      F(-1, soar({ seed: 3, x: 300, y: 80, rx: 80, ry: 22, speed: 0.009, size: 3, color: '#12040a', a: 0.8, par: 0.04 }));
      F(-1, soar({ seed: 7, x: 330, y: 96, rx: 60, ry: 18, speed: -0.011, size: 2.6, color: '#12040a', a: 0.75, par: 0.04 }));
      L(ridgeLayer({ seed, h: 150, scale: 1, base: 64, amp: 40, cells: 4, ridged: 0.6, top: '#4a1a34', bottom: '#94402e', facet: { color: '#220818', a: 0.5, dir: -1 }, strata: { light: '#ff9a6a', dark: '#220818', a: 0.12, n: 1 }, haze: { color: '#d8704a', a: 0.5, from: 70 } }), 1, 0.03, 0.02, 100, '#94402e', 0.5);
      const fort = fortressLayer(seed + 1, 210, BAKE, 140, '#1a0814', '#32101c', blinks, layers.length);
      const lf = L(fort.c, BAKE, 0.14, 0.07, 78, '#32101c', 0.22);
      const sm: number[] = [];
      fort.fires.forEach(([x, y], i) => {
        if (i % 2 === 0) sm.push(x, y - 18, 0.7 + (i % 3) * 0.15);
      });
      F(lf, smoke(new Float32Array(sm), bakePlume('#6a3030', seed), 0.45));
      F(lf, flags(new Float32Array(fort.tops.flat()), '#7a1020'));
      F(lf, motes({ seed: seed + 5, n: 26, colors: ['#ffb060', '#ff7a3a'], par: 0.14, rise: 0.25, glow: 8, a: 0.6 }));
      L(ridgeLayer({ seed: seed + 2, h: 120, scale: BAKE, base: 46, amp: 22, cells: 6, ridged: 0.3, top: '#12040e', bottom: '#260a16', trees: { kind: 'poplar', n: 26, size: 28, color: '#0e030a' }, rim: { color: '#ff8a5a', a: 0.14 } }), BAKE, 0.34, 0.16, 196, '#260a16');
      mist = mistTex('#a84c44');
      clouds = litClouds(seed + 8, '#160614', '#c0583a', 50, 8, 0.4, true);
      cloudY = 30;
      cloudAlpha = 0.75;
      starColor = '#ffd8c8';
    }
  }
  const made = lastSky;
  const resky = made ? () => bakeSky(made.o, made.seed) : null;
  return { zid, sky: sky.canvas, layers, mist, clouds, cloudY, cloudAlpha, stars: sky.stars, starColor, blinks, fx, k: BAKE, epoch: FRAME.epoch, effectsEpoch: FRAME.epoch, resky, dim: DIM[zid] ?? ['#000000', 0] };
}

export function getBackground(zid: ZoneId): Background {
  const k = bakeScale();
  if (cache.peek(zid)?.k !== k) cache.delete(zid);
  const hit = cache.get(zid);
  if (hit) return hit;
  const sizeKey = `${zid}:${k}`;
  const estimated = knownBytes.get(sizeKey) ?? rgbaBytes(VIEW_W * k, VIEW_H * k) + rgbaBytes(LW * k, 240 * k) * 4 + rgbaBytes(720 * k, 130 * k);
  cache.prepare(estimated);
  const bg = build(zid);
  const bytes = backgroundBytes(bg);
  knownBytes.set(sizeKey, bytes);
  cache.set(zid, bg, bytes);
  return bg;
}

/**
 * Нарисовать фон. camUp отсчитывается от низа комнаты (0 — камера у пола).
 * inPlay — фон под игрой: он чуть притушен, чтобы герой и враги читались (в меню — во всю силу).
 */
export function drawBackground(ctx: Ctx, bg: Background, camX: number, camUp: number, time: number, inPlay = false): void {
  const detail = graphics();
  const full = detail.background === 2;
  if (!detail.parallax) camX = camUp = 0;
  const resized = bg.epoch !== FRAME.epoch;
  const effectsResized = full && bg.effectsEpoch !== FRAME.epoch;
  if (resized) {
    // кадр стал другого размера (окно, поворот телефона): небо перепекается, слои гор остаются
    bg.epoch = FRAME.epoch;
    const s = bg.resky?.();
    if (s) {
      bg.sky = s.canvas;
      bg.stars = s.stars;
    }
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bg.sky, 0, 0, VIEW_W, VIEW_H);
  // мерцание крупных звёзд
  const st = bg.stars;
  if (full && st.length) {
    ctx.fillStyle = bg.starColor;
    // лучики в полпикселя на 1× почти не видны — там их не рисуем
    const rays = HD.s >= 2;
    for (let i = 0; i < st.length; i += 4) {
      const tw = 0.55 + 0.45 * Math.sin(time * 0.045 + st[i + 2]!);
      const s = st[i + 3]!;
      const x = st[i]!;
      const y = st[i + 1]!;
      ctx.globalAlpha = tw;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
      if (s > 1 && rays) {
        // лучики у самых ярких
        ctx.globalAlpha = tw * 0.4;
        ctx.fillRect(x - 2.5, y - 0.25, 5, 0.5);
        ctx.fillRect(x - 0.25, y - 2.5, 0.5, 5);
      }
    }
    ctx.globalAlpha = 1;
  }
  // слои свёрстаны под высоту 270: в высоком кадре они стоят напротив комнаты, сверху добавляется небо
  const oy = FRAME.oy;
  ctx.save();
  ctx.translate(0, oy);
  if (full && bg.clouds) {
    ctx.globalAlpha = bg.cloudAlpha;
    wrapImg(ctx, bg.clouds, camX * 0.015 + time * 0.02, bg.cloudY + camUp * 0.015, 720, 56);
    ctx.globalAlpha = bg.cloudAlpha * 0.6;
    wrapImg(ctx, bg.clouds, camX * 0.025 - time * 0.012 + 300, bg.cloudY + 26 + camUp * 0.02, 720, 56);
    ctx.globalAlpha = 1;
  }
  if (full) for (const d of bg.fx[0]!) d(ctx, time, 0, 0, camX, camUp);
  const n = detail.background === 0 ? 0 : bg.layers.length;
  for (let i = 0; i < n; i++) {
    const l = bg.layers[i]!;
    const y = snap(l.y + camUp * l.fy);
    const h = l.canvas.height / l.scale;
    const ox = (((camX * l.fx) % LW) + LW) % LW;
    wrapImg(ctx, l.canvas, camX * l.fx, y, LW, h);
    if (l.fill && y + h < VIEW_H - oy) {
      ctx.fillStyle = l.fill;
      ctx.fillRect(0, y + h - 0.5, VIEW_W, VIEW_H - oy - y - h + 1);
    }
    if (!full) continue;
    // огоньки на мачтах и в бойницах
    for (const b of bg.blinks) {
      if (b.layer !== i) continue;
      const on = b.period === 0 ? 0.6 + 0.4 * Math.sin(time * 0.2 + b.phase) * Math.sin(time * 0.13 + b.phase * 2) : (time + b.phase) % b.period < b.period * 0.45 ? 1 : 0;
      if (on <= 0) continue;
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
    for (const d of bg.fx[i + 1]!) d(ctx, time, ox, y, camX, camUp);
    // дымка поверх слоя: медленно плывёт, прячет подножия
    if (bg.mist && l.mist > 0) {
      const next = bg.layers[i + 1];
      const my = next ? snap(next.y + camUp * next.fy) - 34 : y + 40;
      ctx.globalAlpha = l.mist;
      wrapImg(ctx, bg.mist, camX * (l.fx + 0.03) + time * (0.05 + i * 0.03), my, 720, 74);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
  if (inPlay && bg.dim[1] > 0) {
    ctx.globalAlpha = bg.dim[1];
    ctx.fillStyle = bg.dim[0];
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
  }
  ctx.imageSmoothingEnabled = false;
  if (full) bg.effectsEpoch = FRAME.epoch;
  // Лучи в FxDraw тоже обновляются при смене epoch, поэтому считаем после их отрисовки.
  if ((resized || effectsResized) && cache.peek(bg.zid) === bg) {
    const bytes = backgroundBytes(bg);
    knownBytes.set(`${bg.zid}:${bg.k}`, bytes);
    cache.resize(bg.zid, bytes);
  }
}
