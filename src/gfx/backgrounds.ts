/** Процедурные фоны с параллаксом: небо, звёзды, хребты, город, руины, сталактиты, туман. */
import { VIEW_H, VIEW_W } from '../config';
import { fbm1, hash2, Rng } from '../engine/rng';
import { ZONES, type ZoneId } from '../world/zones';
import { makeCanvas, mix, rgba } from './canvas';
import { drawText } from './font';

export interface BgLayer {
  canvas: HTMLCanvasElement;
  fx: number;
  fy: number;
  /** y верхнего края при камере внизу комнаты. */
  y: number;
  fill: string | null;
  drift?: number;
}

export interface Background {
  sky: HTMLCanvasElement;
  layers: BgLayer[];
  fog: HTMLCanvasElement;
  fogColor: string;
}

const LW = 960;

function tileableHeight(x: number, seed: number, scale: number, oct = 5): number {
  const t = x / LW;
  const a = fbm1(x * scale, seed, oct);
  const b = fbm1((x - LW) * scale, seed, oct);
  return a * (1 - t) + b * t;
}

function skyCanvas(zid: ZoneId, seed: number): HTMLCanvasElement {
  const z = ZONES[zid];
  const c = makeCanvas(VIEW_W, VIEW_H);
  const ctx = c.getContext('2d')!;
  // ступенчатый градиент (дизеринг полосами) — пиксельный вид
  const bands = 24;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const col = t < 0.6 ? mix(z.sky[0], z.sky[1], t / 0.6) : mix(z.sky[1], z.sky[2], (t - 0.6) / 0.4);
    ctx.fillStyle = col;
    const y0 = Math.floor((i * VIEW_H) / bands);
    ctx.fillRect(0, y0, VIEW_W, Math.ceil(VIEW_H / bands) + 1);
    // дизеринг границы
    if (i > 0) {
      const prev = t < 0.6 ? mix(z.sky[0], z.sky[1], (i - 1) / (bands - 1) / 0.6) : col;
      ctx.fillStyle = prev;
      for (let x = (i % 2) * 2; x < VIEW_W; x += 4) ctx.fillRect(x, y0, 1, 1);
    }
  }
  const rng = new Rng(seed);
  if (zid !== 'caves') {
    const n = zid === 'pamir' ? 260 : zid === 'city' ? 70 : 130;
    for (let i = 0; i < n; i++) {
      const x = rng.int(0, VIEW_W - 1);
      const y = rng.int(0, Math.floor(VIEW_H * (zid === 'pamir' ? 0.8 : 0.55)));
      const b = rng.next();
      ctx.fillStyle = b > 0.9 ? '#ffffff' : b > 0.6 ? '#c8d0ff' : rgba('#c8d0ff', 0.5);
      ctx.fillRect(x, y, 1, 1);
      if (b > 0.97) {
        ctx.fillStyle = rgba('#ffffff', 0.4);
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
      }
    }
    if (zid === 'pamir') {
      // млечный путь
      for (let i = 0; i < 900; i++) {
        const t = rng.next();
        const x = t * VIEW_W;
        const y = 30 + t * 90 + (rng.next() - 0.5) * 40 * (1 + Math.sin(t * 7));
        ctx.fillStyle = rgba(rng.chance(0.3) ? '#ffd8f0' : '#c8d8ff', 0.25 + rng.next() * 0.3);
        ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
    // луна
    const mx = zid === 'city' ? 380 : zid === 'hisor' ? 120 : 330;
    const my = zid === 'hisor' ? 60 : 46;
    const mcol = zid === 'hisor' ? '#ff8a6a' : zid === 'ruins' ? '#ffd8a0' : '#f4ecd8';
    ctx.fillStyle = rgba(mcol, 0.08);
    for (let r = 26; r > 14; r -= 4) {
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = -12; y <= 12; y++)
      for (let x = -12; x <= 12; x++) {
        if (x * x + y * y > 144) continue;
        const crater = hash2(x >> 1, y >> 1, 5) > 0.82;
        ctx.fillStyle = crater ? mix(mcol, '#7a7088', 0.35) : mcol;
        if (zid === 'city' && x + 6 > Math.sqrt(Math.max(0, 144 - y * y)) - 4) continue; // серп
        ctx.fillRect(mx + x, my + y, 1, 1);
      }
  }
  return c;
}

function ridge(zid: ZoneId, seed: number, color: string, baseY: number, amp: number, scale: number, snow: string | null): HTMLCanvasElement {
  const h = 200;
  const c = makeCanvas(LW, h);
  const ctx = c.getContext('2d')!;
  for (let x = 0; x < LW; x++) {
    const v = tileableHeight(x, seed, scale);
    const top = Math.round(baseY - v * amp);
    ctx.fillStyle = color;
    ctx.fillRect(x, top, 1, h - top);
    if (snow) {
      const sn = Math.round(6 + 10 * tileableHeight(x, seed + 3, scale * 3, 2));
      if (top < baseY - amp * 0.45) {
        ctx.fillStyle = snow;
        ctx.fillRect(x, top, 1, sn);
        ctx.fillStyle = mix(snow, color, 0.5);
        ctx.fillRect(x, top + sn, 1, 2);
      }
    }
    // светлый край
    ctx.fillStyle = mix(color, '#ffffff', 0.12);
    ctx.fillRect(x, top, 1, 1);
  }
  void zid;
  return c;
}

function cityLayer(seed: number, color: string, windows: number, baseY: number, tall: number, signs: boolean): HTMLCanvasElement {
  const h = 230;
  const c = makeCanvas(LW, h);
  const ctx = c.getContext('2d')!;
  const rng = new Rng(seed);
  let x = 0;
  const neon = ['#ff3d8b', '#3fe0d0', '#ffd23f', '#a46bff', '#ff7a2a'];
  const words = ['ЧОЙХОНА', 'ДОРУХОНА', 'САВДО', 'НОН', 'ОШ', 'ТАКСИ', 'КИНО', 'ҲАММОМ', 'ЧАРОҒ'];
  while (x < LW) {
    const bw = rng.int(28, 64);
    const bh = rng.int(40, tall);
    const top = baseY - bh;
    ctx.fillStyle = color;
    ctx.fillRect(x, top, bw, h - top);
    // крыша
    if (rng.chance(0.4)) ctx.fillRect(x + 4, top - 6, rng.int(4, 10), 6);
    if (rng.chance(0.3)) {
      ctx.fillRect(x + bw / 2, top - 14, 1, 14);
      ctx.fillStyle = '#ff3d8b';
      ctx.fillRect(x + bw / 2, top - 15, 1, 1);
    }
    // окна
    for (let wy = top + 6; wy < h - 4; wy += 7)
      for (let wx = x + 4; wx < x + bw - 4; wx += 6) {
        if (!rng.chance(windows)) continue;
        const r = rng.next();
        ctx.fillStyle = r > 0.8 ? '#ffd27a' : r > 0.55 ? '#ff9a5a' : r > 0.3 ? '#7ad8ff' : '#c87aff';
        ctx.globalAlpha = 0.5 + rng.next() * 0.5;
        ctx.fillRect(wx, wy, 2, 3);
        ctx.globalAlpha = 1;
      }
    if (signs && rng.chance(0.45) && bw > 34) {
      const word = rng.pick(words);
      const col = rng.pick(neon);
      const sy = top + rng.int(8, 30);
      ctx.fillStyle = '#0a0618';
      ctx.fillRect(x + 2, sy - 2, bw - 4, 14);
      drawText(ctx, word.length * 5 > bw - 6 ? word.slice(0, 3) : word, x + bw / 2, sy, { color: col, shadow: null, align: 'center' });
    }
    x += bw + rng.int(0, 6);
  }
  return c;
}

function ruinsLayer(seed: number, color: string, baseY: number): HTMLCanvasElement {
  const h = 200;
  const c = makeCanvas(LW, h);
  const ctx = c.getContext('2d')!;
  const rng = new Rng(seed);
  ctx.fillStyle = color;
  let x = 0;
  while (x < LW) {
    const kind = rng.int(0, 2);
    if (kind === 0) {
      // арка
      const w = rng.int(40, 70);
      const ht = rng.int(50, 90);
      ctx.fillRect(x, baseY - ht, 8, ht + 100);
      ctx.fillRect(x + w - 8, baseY - ht, 8, ht + 100);
      for (let i = 0; i <= w; i++) {
        const t = i / w;
        const yy = baseY - ht - Math.sin(t * Math.PI) * w * 0.35;
        ctx.fillRect(x + i, yy - 6, 1, 8);
      }
      x += w + rng.int(10, 30);
    } else if (kind === 1) {
      // колонна
      const ht = rng.int(30, 100);
      ctx.fillRect(x, baseY - ht, 10, ht + 100);
      ctx.fillRect(x - 2, baseY - ht - 4, 14, 4);
      x += rng.int(20, 40);
    } else {
      // стена с зубцами
      const w = rng.int(30, 60);
      const ht = rng.int(20, 50);
      ctx.fillRect(x, baseY - ht, w, ht + 100);
      for (let i = 0; i < w; i += 8) ctx.fillRect(x + i, baseY - ht - 4, 4, 4);
      x += w + rng.int(4, 20);
    }
  }
  return c;
}

function stalactites(seed: number, color: string, fromTop: boolean): HTMLCanvasElement {
  const h = 270;
  const c = makeCanvas(LW, h);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = color;
  for (let x = 0; x < LW; x++) {
    const v = tileableHeight(x, seed, 0.02, 4);
    const spike = Math.pow(Math.abs(Math.sin(x * 0.11 + seed) * Math.sin(x * 0.037)), 3) * 60;
    const len = Math.round(20 + v * 40 + spike);
    if (fromTop) ctx.fillRect(x, 0, 1, len);
    const bl = Math.round(14 + tileableHeight(x, seed + 9, 0.03, 3) * 50 + spike * 0.5);
    ctx.fillRect(x, h - bl, 1, bl);
  }
  // кристаллы
  const rng = new Rng(seed);
  for (let i = 0; i < 26; i++) {
    const x = rng.int(0, LW - 8);
    const y = h - rng.int(30, 70);
    ctx.fillStyle = rgba(rng.chance(0.5) ? '#a88cff' : '#5ef0e0', 0.35);
    ctx.fillRect(x, y, 2, rng.int(4, 10));
  }
  return c;
}

function fortressLayer(seed: number, color: string, baseY: number): HTMLCanvasElement {
  const h = 220;
  const c = makeCanvas(LW, h);
  const ctx = c.getContext('2d')!;
  const rng = new Rng(seed);
  ctx.fillStyle = color;
  ctx.fillRect(0, baseY - 40, LW, h);
  for (let x = 0; x < LW; x += 8) ctx.fillRect(x, baseY - 46, 5, 6);
  let x = 20;
  while (x < LW - 40) {
    const tw = rng.int(26, 40);
    const th = rng.int(70, 110);
    // круглая башня с сужением
    for (let i = 0; i < tw; i++) {
      const k = Math.sin((i / tw) * Math.PI);
      ctx.fillRect(x + i, baseY - th + (1 - k) * 8, 1, th);
    }
    for (let i = 0; i < tw; i += 6) ctx.fillRect(x + i, baseY - th - 5, 4, 6);
    ctx.fillStyle = '#ff8a4a';
    ctx.fillRect(x + tw / 2 - 1, baseY - th + 20, 2, 4);
    ctx.fillStyle = color;
    x += tw + rng.int(60, 140);
  }
  return c;
}

function fogCanvas(color: string): HTMLCanvasElement {
  const c = makeCanvas(LW, 60);
  const ctx = c.getContext('2d')!;
  for (let x = 0; x < LW; x++) {
    const v = tileableHeight(x, 77, 0.01, 3);
    const top = Math.round(10 + v * 30);
    for (let y = top; y < 60; y++) {
      const a = Math.min(1, (y - top) / 30) * 0.22;
      if (hash2(x, y, 3) < a * 3) {
        ctx.fillStyle = rgba(color, a);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}

const cache = new Map<string, Background>();

export function getBackground(zid: ZoneId): Background {
  const hit = cache.get(zid);
  if (hit) return hit;
  const z = ZONES[zid];
  const seed = zid.length * 1337 + zid.charCodeAt(0);
  const layers: BgLayer[] = [];
  const [h0, h1, h2] = z.hills as [string, string, string];
  switch (zid) {
    case 'city':
      layers.push({ canvas: ridge(zid, seed, mix(h0, z.sky[1], 0.5), 120, 70, 0.006, null), fx: 0.05, fy: 0.02, y: 90, fill: mix(h0, z.sky[1], 0.5) });
      layers.push({ canvas: cityLayer(seed + 1, h0, 0.12, 200, 120, false), fx: 0.15, fy: 0.05, y: 60, fill: h0 });
      layers.push({ canvas: cityLayer(seed + 2, h1, 0.22, 210, 150, true), fx: 0.3, fy: 0.1, y: 80, fill: h1 });
      layers.push({ canvas: cityLayer(seed + 3, h2, 0.3, 220, 110, true), fx: 0.5, fy: 0.18, y: 130, fill: h2 });
      break;
    case 'ruins':
      layers.push({ canvas: ridge(zid, seed, h0, 130, 80, 0.005, null), fx: 0.06, fy: 0.03, y: 60, fill: h0 });
      layers.push({ canvas: ruinsLayer(seed + 1, h1, 140), fx: 0.2, fy: 0.08, y: 80, fill: h1 });
      layers.push({ canvas: ruinsLayer(seed + 2, h2, 150), fx: 0.4, fy: 0.15, y: 120, fill: h2 });
      break;
    case 'caves':
      layers.push({ canvas: stalactites(seed, h0, true), fx: 0.1, fy: 0.05, y: 0, fill: null });
      layers.push({ canvas: stalactites(seed + 5, h1, true), fx: 0.25, fy: 0.12, y: 0, fill: null });
      layers.push({ canvas: stalactites(seed + 9, h2, false), fx: 0.45, fy: 0.2, y: 0, fill: null });
      break;
    case 'hisor':
      layers.push({ canvas: ridge(zid, seed, h0, 120, 80, 0.005, null), fx: 0.05, fy: 0.03, y: 70, fill: h0 });
      layers.push({ canvas: fortressLayer(seed + 1, h1, 170), fx: 0.18, fy: 0.08, y: 60, fill: h1 });
      layers.push({ canvas: ridge(zid, seed + 2, h2, 150, 30, 0.02, null), fx: 0.4, fy: 0.15, y: 140, fill: h2 });
      break;
    default: {
      const snow = zid === 'pamir' ? '#e8f0ff' : zid === 'varzob' ? '#c8d0d8' : zid === 'lake' ? '#d8f0f0' : null;
      layers.push({ canvas: ridge(zid, seed, mix(h0, z.sky[2], 0.35), 150, 120, 0.004, snow), fx: 0.04, fy: 0.02, y: 40, fill: mix(h0, z.sky[2], 0.35) });
      layers.push({ canvas: ridge(zid, seed + 1, h0, 150, 90, 0.007, snow ? mix(snow, h0, 0.3) : null), fx: 0.12, fy: 0.05, y: 70, fill: h0 });
      layers.push({ canvas: ridge(zid, seed + 2, h1, 150, 60, 0.012, null), fx: 0.25, fy: 0.1, y: 100, fill: h1 });
      layers.push({ canvas: ridge(zid, seed + 3, h2, 150, 40, 0.025, null), fx: 0.45, fy: 0.18, y: 140, fill: h2 });
    }
  }
  const bg: Background = { sky: skyCanvas(zid, seed), layers, fog: fogCanvas(z.fog), fogColor: z.fog };
  cache.set(zid, bg);
  return bg;
}

/** Нарисовать фон. camY отсчитывается от низа комнаты (0 — камера у пола). */
export function drawBackground(ctx: CanvasRenderingContext2D, bg: Background, camX: number, camUp: number, time: number): void {
  ctx.drawImage(bg.sky, 0, 0);
  for (let i = 0; i < bg.layers.length; i++) {
    const l = bg.layers[i]!;
    const ox = Math.floor((camX * l.fx) % LW);
    const y = Math.round(l.y + camUp * l.fy);
    const w = l.canvas.width;
    let x = -ox;
    while (x > 0) x -= w;
    for (; x < VIEW_W; x += w) ctx.drawImage(l.canvas, x, y);
    if (l.fill && y + l.canvas.height < VIEW_H) {
      ctx.fillStyle = l.fill;
      ctx.fillRect(0, y + l.canvas.height, VIEW_W, VIEW_H - y - l.canvas.height);
    }
    // туман между слоями
    if (i === bg.layers.length - 2) {
      const fx = Math.floor((camX * (l.fx + 0.05) + time * 0.15) % LW);
      const fy = Math.round(y + 60 + camUp * l.fy);
      for (let xx = -fx; xx < VIEW_W; xx += LW) ctx.drawImage(bg.fog, xx, fy);
      if (fy + 60 < VIEW_H) {
        ctx.fillStyle = rgba(bg.fogColor, 0.08);
        ctx.fillRect(0, fy + 60, VIEW_W, VIEW_H - fy - 60);
      }
    }
  }
}
