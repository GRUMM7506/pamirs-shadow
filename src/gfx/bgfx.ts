/**
 * Живые детали фонов: птицы, падающие звёзды, водопады, северное сияние, прожекторы, машины,
 * голографическая реклама, дым, споры, зарницы. Всё тяжёлое (текстуры) запекается при сборке
 * фона зоны, а в кадре остаются несколько drawImage и коротких контуров. Числа для «случайностей»
 * берутся из хэша времени: игровой генератор не трогается, реплеи не меняются.
 */
import { FRAME, UI_H, UI_W, VIEW_H, VIEW_W } from '../config';
import { hash2, Rng } from '../engine/rng';
import { hexRgb, makeCanvas, mix, rgba } from './canvas';
import { drawText, textWidth } from './font';
import { bakeScale, HD, snap } from './hd';
import { graphics } from './graphics';
import { drawGlow } from './light';

/** Ширина слоя фона в логических пикселях (слой повторяется по X). */
export const LW = 960;

type Ctx = CanvasRenderingContext2D;

/**
 * Живая деталь фона. ox — сдвиг слоя по X (0..LW), y — верх слоя на экране; для деталей неба
 * (до первого слоя) ox = 0, y = 0. camX/camUp — камера, как у drawBackground.
 */
export type FxDraw = ((ctx: Ctx, t: number, ox: number, y: number, camX: number, camUp: number) => void) & {
  /** Холсты, удерживаемые замыканием: для учёта памяти фона, без новых копий. */
  textures?: readonly HTMLCanvasElement[];
};

export function withTextures(draw: FxDraw, ...textures: HTMLCanvasElement[]): FxDraw {
  draw.textures = textures;
  return draw;
}

/** Периодический по x шум: x01 ∈ [0,1), cells — число узлов решётки на период. */
export function pfbm(x01: number, cells: number, seed: number, oct: number, ridged = 0): number {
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

/** Экранный x точки слоя (слой повторяется с периодом LW); m — запас за краем экрана. */
export function lsx(lx: number, ox: number, m = 0): number {
  let x = lx - ox;
  x -= Math.floor(x / LW) * LW;
  if (x > VIEW_W + m) x -= LW;
  return x;
}

/** Положить бесшовную по X картинку на всю ширину экрана. */
export function wrapImg(ctx: Ctx, img: HTMLCanvasElement, ox: number, y: number, w: number, h: number): void {
  let x = -(((ox % w) + w) % w);
  x = snap(x);
  for (; x < VIEW_W; x += w) ctx.drawImage(img, x, y, w, h);
}

function bakeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const k = bakeScale();
  const c = makeCanvas(w * k, h * k);
  const ctx = c.getContext('2d')!;
  ctx.scale(k, k);
  return [c, ctx];
}

// ───────────── птицы ─────────────

export interface BirdOpts {
  seed: number;
  n: number;
  /** Высота полёта на экране и разброс стаи по высоте. */
  y: number;
  dy: number;
  size: number;
  /** Скорость (px за кадр) и пауза между пролётами в долях ширины экрана. */
  speed: number;
  gap: number;
  color: string;
  a: number;
  /** Параллакс по камере. */
  par: number;
  flap?: number;
}

/** Стая, пролетающая через экран; между пролётами — пауза, каждый раз новая высота и сторона. */
export function birds(o: BirdOpts): FxDraw {
  const rng = new Rng(o.seed);
  const ox: number[] = [];
  const oy: number[] = [];
  const ph: number[] = [];
  for (let i = 0; i < o.n; i++) {
    ox.push(i === 0 ? 0 : (Math.ceil(i / 2) * rng.range(5, 8) + rng.range(-2, 2)) * o.size * 0.5);
    oy.push(i === 0 ? 0 : (i % 2 ? -1 : 1) * Math.ceil(i / 2) * o.size * rng.range(0.4, 0.9) + rng.range(-o.dy, o.dy) * 0.4);
    ph.push(rng.range(0, 6.28));
  }
  const flap = o.flap ?? 0.22;
  return (ctx, t, _ox, _y, camX, camUp) => {
    const span = VIEW_W + 200 + o.n * o.size * 4;
    const period = span * (1 + o.gap);
    const tt = t * o.speed + camX * o.par + o.seed * 977;
    const k = Math.floor(tt / period);
    const p = tt - k * period;
    if (p > span) return;
    const dir = hash2(k, 7, o.seed) < 0.5 ? 1 : -1;
    const hx = dir > 0 ? p - 100 : VIEW_W + 100 - p;
    const hy = o.y + (hash2(k, 3, o.seed) - 0.5) * o.dy * 2 + camUp * o.par;
    ctx.beginPath();
    const s = o.size;
    for (let i = 0; i < o.n; i++) {
      const bx = hx - dir * ox[i]!;
      const by = hy + oy[i]! + Math.sin(t * 0.03 + ph[i]!) * 1.2;
      // взмах: кончики крыльев то выше тела, то ниже
      const f = Math.sin(t * flap + ph[i]!);
      const wy = s * 0.18 + f * s * 0.5;
      ctx.moveTo(bx - s, by - wy);
      ctx.quadraticCurveTo(bx - s * 0.4, by - wy * 0.15 - s * 0.18, bx, by);
      ctx.quadraticCurveTo(bx + s * 0.4, by - wy * 0.15 - s * 0.18, bx + s, by - wy);
    }
    ctx.globalAlpha = o.a;
    ctx.strokeStyle = o.color;
    ctx.lineWidth = Math.max(0.55, s * 0.26);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
}

/** Парящая птица (орёл, ворон): медленные круги, крылья почти не машут. */
export function soar(o: { seed: number; x: number; y: number; rx: number; ry: number; speed: number; size: number; color: string; a: number; par: number }): FxDraw {
  return (ctx, t, _ox, _y, camX, camUp) => {
    const an = t * o.speed + o.seed;
    const span = VIEW_W + 120;
    let x = o.x + Math.cos(an) * o.rx - camX * o.par;
    x = (((x + 60) % span) + span) % span - 60;
    const y = o.y + Math.sin(an) * o.ry + camUp * o.par;
    const s = o.size * (0.9 + 0.1 * Math.sin(an));
    const tilt = Math.cos(an) * s * 0.2;
    const fl = Math.sin(t * 0.05 + o.seed) > 0.85 ? Math.sin(t * 0.4) * s * 0.3 : 0;
    ctx.beginPath();
    ctx.moveTo(x - s, y - s * 0.22 + tilt - fl);
    ctx.quadraticCurveTo(x - s * 0.45, y - s * 0.42 - fl * 0.5, x, y);
    ctx.quadraticCurveTo(x + s * 0.45, y - s * 0.42 - fl * 0.5, x + s, y - s * 0.22 - tilt - fl);
    ctx.globalAlpha = o.a;
    ctx.strokeStyle = o.color;
    ctx.lineWidth = Math.max(0.7, s * 0.2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
}

// ───────────── небо ─────────────

/** Падающие звёзды: редкие, каждая — в своём «окне» времени. */
export function meteors(o: { seed: number; period: number; yMax: number; color: string; a: number; chance?: number }): FxDraw {
  const L = 30;
  const chance = o.chance ?? 0.6;
  return (ctx, t) => {
    const k = Math.floor(t / o.period);
    if (hash2(k, 1, o.seed) > chance) return;
    const start = hash2(k, 2, o.seed) * (o.period - L);
    const p = t - k * o.period - start;
    if (p < 0 || p > L) return;
    const x0 = 60 + hash2(k, 3, o.seed) * (VIEW_W - 120);
    const y0 = 6 + hash2(k, 4, o.seed) * o.yMax;
    const dir = hash2(k, 5, o.seed) < 0.5 ? -1 : 1;
    const sp = 4 + hash2(k, 6, o.seed) * 2;
    const vx = dir * sp;
    const vy = sp * 0.38;
    const hx = x0 + vx * p;
    const hy = y0 + vy * p;
    const d = Math.hypot(vx, vy);
    const len = Math.min(p * 1.6, 12) * 3.4;
    const fade = p < L * 0.65 ? Math.min(1, p / 3) : (L - p) / (L * 0.35);
    const tx = hx - (vx / d) * len;
    const ty = hy - (vy / d) * len;
    const g = ctx.createLinearGradient(tx, ty, hx, hy);
    g.addColorStop(0, rgba(o.color, 0));
    g.addColorStop(1, rgba(o.color, o.a * fade));
    ctx.strokeStyle = g;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = fade * o.a;
    drawGlow(ctx, o.color, hx, hy, 4);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}

/** Зарница в облаках: двойная вспышка где-то над горизонтом раз в несколько секунд. */
export function lightning(o: { seed: number; period: number; y: number; color: string; a: number }): FxDraw {
  return (ctx, t, _ox, _y, _camX, camUp) => {
    const detail = graphics();
    if (detail.weather === 0 || !detail.flashes) return;
    const strength = detail.weather === 1 ? 0.5 : 1;
    const k = Math.floor(t / o.period);
    if (hash2(k, 1, o.seed) < 0.35) return;
    const start = hash2(k, 2, o.seed) * (o.period - 50);
    const p = t - k * o.period - start;
    if (p < 0 || p > 40) return;
    const i = p < 3 ? 1 : p < 7 ? 0.25 : p < 10 ? 0.85 : Math.max(0, 1 - (p - 10) / 30) * 0.55;
    const x = 50 + hash2(k, 3, o.seed) * (VIEW_W - 100);
    const y = o.y + hash2(k, 4, o.seed) * 30 + camUp * 0.015;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = i * o.a * strength;
    drawGlow(ctx, o.color, x, y, 120);
    ctx.globalAlpha = i * o.a * 0.7 * strength;
    drawGlow(ctx, '#ffffff', x, y, 36);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}

/** Северное сияние: занавесы из вертикальных лучей, низ ярче и зеленее, верх уходит в фиолет. */
export function bakeAurora(seed: number, w = 960, h = 150): HTMLCanvasElement {
  const tw = 320;
  const th = 64;
  const c = makeCanvas(tw, th);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(tw, th);
  const d = img.data;
  const c1 = hexRgb('#46ffa8');
  const c2 = hexRgb('#3ac8ff');
  const c3 = hexRgb('#b070ff');
  for (let x = 0; x < tw; x++) {
    const t = x / tw;
    const base = 0.7 + (pfbm(t, 3, seed, 3) - 0.5) * 0.46;
    const I = Math.pow(pfbm(t, 5, seed + 1, 3), 1.7) * 2.2;
    const ray = 0.45 + 0.55 * Math.pow(pfbm(t, 70, seed + 2, 2), 1.5);
    for (let y = 0; y < th; y++) {
      const v = y / (th - 1);
      const dd = base - v;
      const a = (dd < 0 ? Math.exp(dd * 45) : Math.exp(-dd * 2.6)) * I * ray;
      const m = Math.min(1, Math.max(0, dd / base));
      const r = m < 0.35 ? c1[0] + (c2[0] - c1[0]) * (m / 0.35) : c2[0] + (c3[0] - c2[0]) * ((m - 0.35) / 0.65);
      const g = m < 0.35 ? c1[1] + (c2[1] - c1[1]) * (m / 0.35) : c2[1] + (c3[1] - c2[1]) * ((m - 0.35) / 0.65);
      const b = m < 0.35 ? c1[2] + (c2[2] - c1[2]) * (m / 0.35) : c2[2] + (c3[2] - c2[2]) * ((m - 0.35) / 0.65);
      const o = (y * tw + x) * 4;
      d[o] = r;
      d[o + 1] = g;
      d[o + 2] = b;
      d[o + 3] = Math.min(1, a) * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const [out, oc] = bakeCanvas(w, h);
  oc.imageSmoothingEnabled = true;
  oc.imageSmoothingQuality = 'high';
  oc.drawImage(c, 0, 0, w, h);
  return out;
}

/** Сияние в кадре: два занавеса плывут навстречу и «дышат» яркостью. */
export function aurora(tex: HTMLCanvasElement, y: number, a: number): FxDraw {
  const h = tex.height / bakeScale();
  const draw: FxDraw = (ctx, t, _ox, _y, camX, camUp) => {
    const yy = y + camUp * 0.02;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * (0.7 + 0.3 * Math.sin(t * 0.009));
    wrapImg(ctx, tex, camX * 0.02 + t * 0.04, yy, LW, h);
    ctx.globalAlpha = a * (0.45 + 0.4 * Math.sin(t * 0.013 + 2));
    wrapImg(ctx, tex, camX * 0.025 - t * 0.07 + 410, yy - 12, LW * 0.8, h * 1.1);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
  return withTextures(draw, tex);
}

/**
 * Лучи от низкого солнца (запекаются под размер кадра, в кадре только «дышат»). Солнце на небе стоит
 * в координатах кадра, поэтому и лучи пекутся во весь кадр — иначе на широком экране они уезжали от диска.
 */
export function bakeRays(cx: number, cy: number, color: string, n: number, len: number, seed: number): () => HTMLCanvasElement {
  return () => bakeRaysNow(cx, cy, color, n, len, seed);
}
function bakeRaysNow(cx: number, cy: number, color: string, n: number, len: number, seed: number): HTMLCanvasElement {
  const [c, ctx] = bakeCanvas(VIEW_W, VIEW_H);
  const rng = new Rng(seed);
  for (let i = 0; i < n; i++) {
    const an = (i / n) * Math.PI * 2 + rng.range(-0.12, 0.12);
    const w = rng.range(0.025, 0.07);
    const l = len * rng.range(0.6, 1.1);
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, l);
    const a = rng.range(0.1, 0.22);
    g.addColorStop(0, rgba(color, a));
    g.addColorStop(0.4, rgba(color, a * 0.45));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, l, an - w, an + w);
    ctx.closePath();
    ctx.fill();
  }
  return softened(c, 3);
}

export function rays(bake: () => HTMLCanvasElement, a: number, speed = 0.008): FxDraw {
  let tex = bake();
  let epoch = FRAME.epoch;
  const draw: FxDraw = (ctx, t, _ox, _y, _camX, camUp) => {
    if (epoch !== FRAME.epoch) {
      // кадр стал другого размера — лучи перепекаются вместе с небом
      epoch = FRAME.epoch;
      tex = bake();
      draw.textures = [tex];
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * (0.65 + 0.35 * Math.sin(t * speed));
    // слои сдвинуты на FRAME.oy, а солнце — нет: возвращаем лучи к нему
    ctx.drawImage(tex, 0, camUp * 0.01 - FRAME.oy, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
  return withTextures(draw, tex);
}

/** Размыть холст (уменьшить и растянуть) — без ctx.filter. */
export function softened(src: HTMLCanvasElement, k: number): HTMLCanvasElement {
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

// ───────────── вода в фоне ─────────────

/** Текстура падающей воды: светлые струи, бесшовная по вертикали, края прозрачнее. */
export function bakeFall(w: number, h: number, col: string, seed: number): HTMLCanvasElement {
  const [c, ctx] = bakeCanvas(w, h);
  const rng = new Rng(seed);
  ctx.fillStyle = rgba(col, 0.35);
  ctx.fillRect(0, 0, w, h);
  const n = Math.round(w * h * 0.07);
  for (let i = 0; i < n; i++) {
    const x = rng.range(0, w);
    const len = rng.range(5, 20);
    const y = rng.range(0, h);
    ctx.fillStyle = rgba(rng.chance(0.45) ? '#ffffff' : mix(col, '#ffffff', 0.55), rng.range(0.25, 0.85));
    const ww = rng.range(0.35, 1);
    ctx.fillRect(x, y, ww, len);
    if (y + len > h) ctx.fillRect(x, y - h, ww, len);
  }
  ctx.globalCompositeOperation = 'destination-in';
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.1)');
  g.addColorStop(0.3, 'rgba(0,0,0,1)');
  g.addColorStop(0.7, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0.1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  return c;
}

export interface Fall {
  /** Точка слоя: x середины, y верха, ширина и длина струи. */
  x: number;
  y: number;
  w: number;
  len: number;
}

/** Водопады на слое: струи бегут вниз, у подножия — облако брызг. */
export function falls(list: Fall[], tex: HTMLCanvasElement, speed: number, mist: string, a: number): FxDraw {
  const th = tex.height / bakeScale();
  const tw = tex.width / bakeScale();
  const draw: FxDraw = (ctx, t, ox, ly) => {
    for (const f of list) {
      const sx = lsx(f.x, ox, f.w + 30);
      if (sx < -f.w - 30) continue;
      const top = ly + f.y;
      if (top > VIEW_H || top + f.len < 0) continue;
      // плитка текстуры режется по исходнику — без clip/save/restore; струя едет вниз
      const H = (th * f.w) / tw;
      let p = H - ((t * speed * (f.w / tw)) % H);
      if (p >= H) p -= H;
      let y = top;
      let rem = f.len;
      ctx.globalAlpha = a;
      while (rem > 0.01) {
        const seg = Math.min(H - p, rem);
        ctx.drawImage(tex, 0, (p / H) * tex.height, tex.width, (seg / H) * tex.height, sx - f.w / 2, y, f.w, seg);
        y += seg;
        rem -= seg;
        p = 0;
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (0.32 + 0.1 * Math.sin(t * 0.07 + f.x)) * a;
      drawGlow(ctx, mist, sx, top + f.len - 1, f.w * 1.6 + 5);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  };
  return withTextures(draw, tex);
}

/** Блёстки на воде (лунная дорожка, река): короткие штрихи вспыхивают по очереди. */
export function glitter(pts: Float32Array, color: string, a: number, rate = 9): FxDraw {
  return (ctx, t, ox, ly) => {
    ctx.fillStyle = color;
    const n = pts.length / 3;
    const k = Math.floor(t / rate);
    const step = HD.s < 2 ? 2 : 1;
    for (let i = 0; i < n; i += step) {
      const h = hash2(i, k + i * 3, 71);
      if (h < 0.55) continue;
      const sx = lsx(pts[i * 3]!, ox, 8);
      if (sx < -8) continue;
      ctx.globalAlpha = a * (h - 0.55) * 2.2;
      ctx.fillRect(sx, ly + pts[i * 3 + 1]!, pts[i * 3 + 2]!, 0.6);
    }
    ctx.globalAlpha = 1;
  };
}

// ───────────── город ─────────────

/** Конус прожектора: узкий у основания, тает к вершине. */
export function bakeBeam(color: string): HTMLCanvasElement {
  const w = 48;
  const h = 260;
  const [c, ctx] = bakeCanvas(w, h);
  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, rgba(color, 0.55));
  g.addColorStop(0.35, rgba(color, 0.22));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 1.5, h);
  ctx.lineTo(4, 0);
  ctx.lineTo(w - 4, 0);
  ctx.lineTo(w / 2 + 1.5, h);
  ctx.closePath();
  ctx.fill();
  return softened(c, 4);
}

/** Прожекторы над городом: качаются из стороны в сторону. */
export function beams(list: { x: number; y: number; ph: number; sp: number }[], tex: HTMLCanvasElement, a: number): FxDraw {
  const draw: FxDraw = (ctx, t, ox, ly) => {
    ctx.globalCompositeOperation = 'lighter';
    const m = ctx.getTransform();
    for (const b of list) {
      const sx = lsx(b.x, ox, 200);
      if (sx < -200) continue;
      const an = Math.sin(t * b.sp + b.ph) * 0.5 + Math.sin(t * b.sp * 0.37 + b.ph * 2) * 0.12;
      ctx.globalAlpha = a * (0.75 + 0.25 * Math.sin(t * 0.03 + b.ph));
      const c = Math.cos(an);
      const s = Math.sin(an);
      const px = sx;
      const py = ly + b.y;
      ctx.setTransform(m.a * c + m.c * s, m.b * c + m.d * s, m.c * c - m.a * s, m.d * c - m.b * s, m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f);
      ctx.drawImage(tex, -24, -260, 48, 260);
    }
    ctx.setTransform(m);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
  return withTextures(draw, tex);
}

export interface Lane {
  /** Высота полосы в слое, направление, скорость, машин на период слоя. */
  y: number;
  dir: number;
  speed: number;
  n: number;
  /** Фары (едут к нам) или стоп-сигналы (от нас). */
  color: string;
}

/** Поток машин по эстакаде: огоньки фар и стоп-сигналов. */
export function traffic(lanes: Lane[], seed: number): FxDraw {
  return (ctx, t, ox, ly) => {
    ctx.globalCompositeOperation = 'lighter';
    for (let li = 0; li < lanes.length; li++) {
      const L = lanes[li]!;
      const step = LW / L.n;
      ctx.fillStyle = L.color;
      // на 1× — одна точка на машину без ореола: втрое меньше вызовов
      const cheap = HD.s < 2;
      if (cheap) ctx.globalAlpha = 0.95;
      for (let i = 0; i < L.n; i++) {
        let x = (i + hash2(i, li, seed) * 0.7) * step + L.dir * t * L.speed * (0.85 + hash2(i, li + 9, seed) * 0.3);
        x -= Math.floor(x / LW) * LW;
        const sx = lsx(x, ox, 6);
        if (sx < -6) continue;
        const y = ly + L.y;
        if (cheap) {
          ctx.fillRect(sx - 1.4, y - 0.5, 3.1, 1);
          continue;
        }
        ctx.globalAlpha = 0.95;
        ctx.fillRect(sx - 1.4, y - 0.5, 1.1, 0.9);
        ctx.fillRect(sx + 0.6, y - 0.5, 1.1, 0.9);
        ctx.globalAlpha = 0.45;
        drawGlow(ctx, L.color, sx, y, 4.5);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}

/** Летающие машины: тёмный корпус, белая фара, красный огонь сзади, мигалка. */
export function flyers(o: { seed: number; n: number; y0: number; y1: number; par: number }): FxDraw {
  const rng = new Rng(o.seed);
  const list = Array.from({ length: o.n }, () => ({ y: rng.range(o.y0, o.y1), sp: rng.range(0.25, 0.8) * (rng.chance(0.5) ? 1 : -1), x: rng.range(0, 2000), s: rng.range(0.7, 1.15) }));
  return (ctx, t, _ox, _y, camX, camUp) => {
    const span = VIEW_W + 160;
    for (const f of list) {
      let x = f.x + t * f.sp - camX * o.par * f.s;
      x = ((x % span) + span) % span - 80;
      const y = f.y + Math.sin(t * 0.02 + f.x) * 2 + camUp * o.par;
      const d = f.sp > 0 ? 1 : -1;
      const s = f.s;
      ctx.fillStyle = '#1c1030';
      ctx.fillRect(x - 3.5 * s, y - 0.8 * s, 7 * s, 1.6 * s);
      ctx.fillRect(x - 1.8 * s, y - 1.8 * s, 3.6 * s, 1.2 * s);
      const cheap = HD.s < 2;
      if (!cheap) {
        ctx.fillStyle = 'rgba(255,90,170,0.6)';
        ctx.fillRect(x - 3.5 * s, y + 0.6 * s, 7 * s, 0.4 * s);
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.85;
      drawGlow(ctx, '#e8f4ff', x + d * 3.6 * s, y, 6 * s);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + d * 3.6 * s - 0.6, y - 0.4, 1.2, 0.8);
      ctx.globalAlpha = 0.7;
      if (cheap) {
        ctx.fillStyle = '#ff3a5a';
        ctx.fillRect(x - d * 3.6 * s - 0.6, y - 0.4, 1.2, 0.8);
      } else drawGlow(ctx, '#ff3a5a', x - d * 3.6 * s, y, 4 * s);
      if ((t + f.x) % 50 < 6) {
        ctx.globalAlpha = 0.9;
        drawGlow(ctx, '#3fe0d0', x, y - 2.4 * s, 4 * s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  };
}

/** Окна, которые зажигаются и гаснут; часть — синий отсвет телевизора. */
export function windows(list: Float32Array, warm: string[], seed: number): FxDraw {
  return (ctx, t, ox, ly) => {
    const n = list.length / 4;
    // на 1× живёт только половина окон: остальные и так горят в запечённом слое
    const step = HD.s < 2 ? 2 : 1;
    for (let i = 0; i < n; i += step) {
      const per = 300 + ((i * 97) % 500);
      const st = hash2(i, Math.floor((t + i * 131) / per), seed);
      if (st > 0.42) continue;
      const sx = lsx(list[i * 4]!, ox, 4);
      if (sx < -4) continue;
      const tv = i % 5 === 0;
      if (tv) {
        ctx.fillStyle = '#7ab8ff';
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t * 0.37 + i) * Math.sin(t * 0.11 + i * 2);
      } else {
        ctx.fillStyle = warm[i % warm.length]!;
        ctx.globalAlpha = 0.75;
      }
      ctx.fillRect(sx, ly + list[i * 4 + 1]!, list[i * 4 + 2]!, list[i * 4 + 3]!);
    }
    ctx.globalAlpha = 1;
  };
}

export interface Board {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  frames: HTMLCanvasElement[];
  ph: number;
}

/** Кадры голографической рекламы: надпись, значок и «эквалайзер», поверх — строки развёртки. */
export function bakeBoard(w: number, h: number, color: string, word: string, icon: 'pom' | 'tea' | 'note' | 'bolt', seed: number): HTMLCanvasElement[] {
  const frames: HTMLCanvasElement[] = [];
  const rng = new Rng(seed);
  const pale = mix(color, '#ffffff', 0.55);
  for (let f = 0; f < 3; f++) {
    const [c, ctx] = bakeCanvas(w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, rgba(color, 0.28));
    g.addColorStop(1, rgba(color, 0.1));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (f === 0) {
      const sc = textWidth(word, 2) + 4 <= w ? 2 : 1;
      drawText(ctx, word, w / 2, h / 2 - 3.5 * sc, { color: pale, shadow: null, align: 'center', scale: sc });
    } else if (f === 1) {
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = pale;
      ctx.strokeStyle = pale;
      ctx.lineWidth = 1;
      if (icon === 'pom') {
        ctx.beginPath();
        ctx.arc(cx, cy + 1, h * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx - 2, cy - h * 0.3 - 2, 4, 3);
        ctx.fillStyle = rgba(color, 0.9);
        ctx.beginPath();
        ctx.arc(cx - h * 0.1, cy - h * 0.05, h * 0.08, 0, Math.PI * 2);
        ctx.fill();
      } else if (icon === 'tea') {
        ctx.beginPath();
        ctx.moveTo(cx - h * 0.4, cy);
        ctx.quadraticCurveTo(cx, cy + h * 0.55, cx + h * 0.4, cy);
        ctx.closePath();
        ctx.fill();
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(cx + k * 3, cy - 2);
          ctx.quadraticCurveTo(cx + k * 3 + 2, cy - 5, cx + k * 3, cy - 8);
          ctx.stroke();
        }
      } else if (icon === 'note') {
        ctx.fillRect(cx + 1, cy - h * 0.32, 1.4, h * 0.55);
        ctx.beginPath();
        ctx.ellipse(cx - 1, cy + h * 0.22, 3, 2.2, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx + 1, cy - h * 0.32, 5, 1.4);
      } else {
        ctx.beginPath();
        ctx.moveTo(cx + 2, cy - h * 0.38);
        ctx.lineTo(cx - 4, cy + 1);
        ctx.lineTo(cx, cy + 1);
        ctx.lineTo(cx - 2, cy + h * 0.38);
        ctx.lineTo(cx + 4, cy - 1);
        ctx.lineTo(cx, cy - 1);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // «эквалайзер»
      const n = Math.floor((w - 4) / 3);
      for (let i = 0; i < n; i++) {
        const bh = rng.range(0.2, 0.85) * (h - 4);
        ctx.fillStyle = i % 2 ? pale : rgba(color, 0.95);
        ctx.fillRect(2 + i * 3, h - 2 - bh, 2, bh);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = 0; y < h; y += 2) ctx.fillRect(0, y, w, 0.7);
    ctx.strokeStyle = rgba(pale, 0.9);
    ctx.lineWidth = 0.7;
    ctx.strokeRect(0.35, 0.35, w - 0.7, h - 0.7);
    frames.push(c);
  }
  return frames;
}

/** Голографическая реклама: кадры сменяются со сбоем развёртки, вокруг — цветной ореол. */
export function boards(list: Board[]): FxDraw {
  const draw: FxDraw = (ctx, t, ox, ly) => {
    for (const b of list) {
      const sx = lsx(b.x, ox, b.w + 20);
      if (sx < -b.w - 20) continue;
      const per = 200;
      const tt = t + b.ph;
      const fi = Math.floor(tt / per) % b.frames.length;
      const loc = tt % per;
      const glitch = loc < 10;
      const y = ly + b.y;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = glitch ? 0.12 : 0.24;
      drawGlow(ctx, b.color, sx + b.w / 2, y + b.h / 2, b.w * 0.9);
      ctx.globalAlpha = glitch ? (hash2(Math.floor(tt), 1, 5) > 0.5 ? 0.9 : 0.25) : 0.92;
      const dx = glitch ? (hash2(Math.floor(tt / 2), 2, 5) - 0.5) * 4 : 0;
      ctx.drawImage(b.frames[fi]!, snap(sx + dx), y, b.w, b.h);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  };
  return withTextures(draw, ...list.flatMap((board) => board.frames));
}

/** Мигающие огоньки (мачты, бойницы, кристаллы): мягкий ореол с пульсом. */
export function pulses(list: Float32Array, colors: string[], o: { r: number; a: number; speed: number; sharp?: number }): FxDraw {
  const sharp = o.sharp ?? 1;
  return (ctx, t, ox, ly) => {
    ctx.globalCompositeOperation = 'lighter';
    const n = list.length / 3;
    const step = HD.s < 2 ? 2 : 1;
    for (let i = 0; i < n; i += step) {
      const sx = lsx(list[i * 3]!, ox, o.r * 2);
      if (sx < -o.r * 2) continue;
      const s = 0.5 + 0.5 * Math.sin(t * o.speed + i * 2.39);
      const k = Math.pow(s, sharp);
      if (k < 0.04) continue;
      ctx.globalAlpha = o.a * k;
      drawGlow(ctx, colors[list[i * 3 + 2]!]!, sx, ly + list[i * 3 + 1]!, o.r);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}

// ───────────── дым и споры ─────────────

/** Столб дыма: расширяется кверху, рваные края. */
export function bakePlume(color: string, seed: number): HTMLCanvasElement {
  const w = 48;
  const h = 140;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const [r, g, b] = hexRgb(color);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1);
    const up = 1 - v;
    const hw = 2.5 + up * up * 20;
    const cx = w / 2 + Math.sin(up * 3.2 + seed) * up * 7;
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - cx) / hw;
      const n = pfbm(((x / w) * 0.4 + seed * 0.1) % 1, 8, seed, 3) * 0.5 + pfbm(((y / h) * 0.9 + 0.3) % 1, 12, seed + 3, 3) * 0.5;
      let a = Math.max(0, 1 - dx * dx) * (0.45 + n * 0.8);
      a *= Math.min(1, v * 6) * Math.min(1, up * 1.6 + 0.15);
      const o = (y * w + x) * 4;
      d[o] = r;
      d[o + 1] = g;
      d[o + 2] = b;
      d[o + 3] = Math.min(1, a) * 210;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Дым над огнями: столбы гнёт ветром, они медленно колышутся. */
export function smoke(list: Float32Array, tex: HTMLCanvasElement, a: number): FxDraw {
  const draw: FxDraw = (ctx, t, ox, ly) => {
    const n = list.length / 3;
    const m = ctx.getTransform();
    for (let i = 0; i < n; i++) {
      const sx = lsx(list[i * 3]!, ox, 60);
      if (sx < -60) continue;
      const s = list[i * 3 + 2]!;
      const by = ly + list[i * 3 + 1]!;
      const k = Math.sin(t * 0.008 + i * 1.7) * 0.18 + 0.22;
      // сдвиг (наклон ветром) вокруг основания столба
      ctx.setTransform(m.a, m.b, m.a * k + m.c, m.b * k + m.d, m.e - m.a * k * by, m.f - m.b * k * by);
      ctx.globalAlpha = a * (0.8 + 0.2 * Math.sin(t * 0.013 + i));
      ctx.drawImage(tex, sx - 24 * s, by - 140 * s, 48 * s, 140 * s);
    }
    ctx.setTransform(m);
    ctx.globalAlpha = 1;
  };
  return withTextures(draw, tex);
}

/** Светящиеся споры и искры: медленно всплывают, мерцают. */
export function motes(o: { seed: number; n: number; colors: string[]; par: number; rise: number; glow: number; a: number }): FxDraw {
  const rng = new Rng(o.seed);
  const n = o.n;
  const xs = new Float32Array(n);
  const ys = new Float32Array(n);
  const sp = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = rng.range(0, UI_W + 40);
    ys[i] = rng.range(0, UI_H + 20);
    sp[i] = rng.range(0.5, 1.5);
  }
  return (ctx, t, _ox, _y, camX, camUp) => {
    // искры раскиданы по опорному кадру; в широком кадре их поле растягивается вместе с ним
    const W = VIEW_W + 40;
    const H = VIEW_H + 20;
    const kx = W / (UI_W + 40);
    const ky = H / (UI_H + 20);
    ctx.globalCompositeOperation = 'lighter';
    const step = HD.s < 2 ? 2 : 1;
    for (let i = 0; i < n; i += step) {
      let x = xs[i]! * kx + Math.sin(t * 0.009 * sp[i]! + i) * 14 - camX * o.par * sp[i]!;
      x = ((x % W) + W) % W - 20;
      let y = ys[i]! * ky - t * o.rise * sp[i]! + camUp * o.par;
      y = ((y % H) + H) % H - 10;
      const tw = 0.5 + 0.5 * Math.sin(t * 0.05 * sp[i]! + i * 1.9);
      ctx.globalAlpha = o.a * tw;
      const col = o.colors[i % o.colors.length]!;
      if (i < o.glow) drawGlow(ctx, col, x, y, i % 2 ? 4 : 5.5);
      else {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 0.8, 0.8);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}

/** Флажки на башнях: полотнище волнуется. */
export function flags(list: Float32Array, color: string): FxDraw {
  return (ctx, t, ox, ly) => {
    // все древки и полотнища — один путь и одна заливка
    ctx.fillStyle = color;
    ctx.beginPath();
    const n = list.length / 2;
    for (let i = 0; i < n; i++) {
      const sx = lsx(list[i * 2]!, ox, 16);
      if (sx < -16) continue;
      const y = ly + list[i * 2 + 1]!;
      ctx.rect(sx, y, 0.8, 10);
      ctx.moveTo(sx + 0.8, y);
      for (let k = 1; k <= 4; k++) ctx.lineTo(sx + 0.8 + k * 2.2, y + Math.sin(t * 0.12 + k * 0.9 + i) * 0.9 * (k / 4));
      for (let k = 4; k >= 0; k--) ctx.lineTo(sx + 0.8 + k * 2.2, y + 4 + Math.sin(t * 0.12 + k * 0.9 + i + 0.4) * 0.9 * (k / 4));
      ctx.closePath();
    }
    ctx.fill();
  };
}

/** Пелена дождя вдали: бесшовная текстура косых струй. */
export function bakeRainVeil(color: string, seed: number): HTMLCanvasElement {
  const w = 240;
  const h = 135;
  const [c, ctx] = bakeCanvas(w, h);
  const rng = new Rng(seed);
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 260; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const len = rng.range(5, 12);
    ctx.globalAlpha = rng.range(0.15, 0.6);
    for (const [dx, dy] of [
      [0, 0],
      [-w, 0],
      [w, 0],
      [0, -h],
      [0, h],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x + dx - len * 0.17, y + dy + len);
      ctx.stroke();
    }
  }
  return c;
}

export function rainVeil(tex: HTMLCanvasElement, a: number, speed: number, zid = ''): FxDraw {
  const draw: FxDraw = (ctx, t, _ox, _y, camX) => {
    const detail = graphics().weather;
    if (detail === 0 || !graphics().rainVeil) return;
    const off = (t * speed) % 135;
    // в грозу пелена гуще
    ctx.globalAlpha = Math.min(1, a * (1 + 1.4 * weatherAt(zid, t).k)) * (detail === 1 ? 0.5 : 1);
    for (let y = -135 + off; y < VIEW_H; y += 135) wrapImg(ctx, tex, camX * 0.3 + t * speed * 0.17, y, 240, 135);
    ctx.globalAlpha = 1;
  };
  return withTextures(draw, tex);
}

// ───────────── погода-события ─────────────

const smooth = (a: number, b: number, x: number): number => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Погода в момент времени: сила события 0..1, вспышка молнии 0..1, где ударило и номер удара. */
export interface Wx {
  k: number;
  flash: number;
  x: number;
  bolt: number;
}

interface Cycle {
  period: number;
  chance: number;
  seed: number;
  bolts: boolean;
}

/** Гроза над городом и метель на Памире: накатывают волнами, между ними — затишье. */
const CYCLES: Partial<Record<string, Cycle>> = {
  city: { period: 2700, chance: 0.75, seed: 91, bolts: true },
  pamir: { period: 3300, chance: 0.7, seed: 57, bolts: false },
};

function cycleK(w: Cycle, t: number): number {
  const c = Math.floor(t / w.period);
  if (hash2(c, 7, w.seed) >= w.chance) return 0;
  const u = t / w.period - c;
  return smooth(0.04, 0.2, u) * (1 - smooth(0.6, 0.85, u));
}

const wxOut: Wx = { k: 0, flash: 0, x: 0, bolt: 0 };

/**
 * Погода зоны — чистая функция времени (без генераторов): фон, передний план и частицы
 * видят одну и ту же грозу. Возвращает общий объект — не хранить.
 */
export function weatherAt(zid: string, t: number): Wx {
  const o = wxOut;
  o.k = 0;
  o.flash = 0;
  const w = CYCLES[zid];
  if (!w) return o;
  o.k = cycleK(w, t);
  if (w.bolts && o.k > 0) {
    const B = 150;
    const b = Math.floor(t / B);
    const kb = cycleK(w, b * B);
    if (hash2(b, 3, w.seed) < 0.6 * kb) {
      const p = t - b * B - hash2(b, 4, w.seed) * 80;
      if (p >= 0 && p < 40) {
        // двойная вспышка и медленное угасание
        o.flash = (p < 3 ? 1 : p < 6 ? 0.3 : p < 9 ? 0.85 : Math.max(0, 1 - (p - 9) / 31) * 0.45) * Math.min(1, kb * 1.5);
        o.x = 40 + hash2(b, 5, w.seed) * (VIEW_W - 80);
        o.bolt = b;
      }
    }
  }
  return o;
}

/** Молния в грозу: небо вспыхивает за силуэтами, ломаный разряд с ветвью бьёт за горизонт. */
export function storm(zid: string, glow: string, bolt: string): FxDraw {
  return (ctx, t, _ox, _y, _camX, camUp) => {
    const detail = graphics();
    if (detail.weather === 0 || !detail.flashes) return;
    const strength = detail.weather === 1 ? 0.5 : 1;
    const w = weatherAt(zid, t);
    if (w.flash <= 0) return;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = w.flash * 0.42 * strength;
    ctx.fillStyle = glow;
    // слои сдвинуты вниз на FRAME.oy: вспышка должна накрыть и небо над ними
    ctx.fillRect(0, -FRAME.oy, VIEW_W, VIEW_H);
    if (w.flash > 0.5) {
      const top = 14 + camUp * 0.015;
      ctx.globalAlpha = Math.min(1, w.flash) * strength;
      drawGlow(ctx, glow, w.x, top + 10, 70);
      ctx.strokeStyle = bolt;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      let x = w.x;
      let y = top;
      let bx = 0;
      let by = 0;
      ctx.moveTo(x, y);
      for (let i = 1; i <= 10; i++) {
        x += (hash2(w.bolt, i, 17) - 0.5) * 20;
        y += 8 + hash2(w.bolt, i, 23) * 7;
        ctx.lineTo(x, y);
        if (i === 4) {
          bx = x;
          by = y;
        }
      }
      // ветвь
      ctx.moveTo(bx, by);
      const side = hash2(w.bolt, 0, 29) < 0.5 ? -1 : 1;
      for (let i = 1; i <= 4; i++) {
        bx += side * (6 + hash2(w.bolt, i, 31) * 8);
        by += 5 + hash2(w.bolt, i, 37) * 6;
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}

/** Белая мгла в метель: прячет дальние хребты, ближние проступают. */
export function whiteout(zid: string, color: string, a: number): FxDraw {
  return (ctx, t) => {
    const detail = graphics().weather;
    if (detail === 0) return;
    const k = weatherAt(zid, t).k;
    if (k < 0.02) return;
    ctx.globalAlpha = a * k * (detail === 1 ? 0.5 : 1);
    ctx.fillStyle = color;
    ctx.fillRect(0, -FRAME.oy, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
  };
}

/** Позёмка и снежные струи для метели: бесшовная по обеим осям текстура косых штрихов. */
export function bakeBlizzard(seed: number): HTMLCanvasElement {
  const w = 256;
  const h = 135;
  const [c, ctx] = bakeCanvas(w, h);
  const rng = new Rng(seed);
  ctx.strokeStyle = '#f4f8ff';
  ctx.lineCap = 'round';
  for (let i = 0; i < 190; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const len = rng.range(6, 34);
    ctx.lineWidth = rng.range(0.5, 1.3);
    ctx.globalAlpha = rng.range(0.08, 0.4);
    for (const [dx, dy] of [
      [0, 0],
      [-w, 0],
      [w, 0],
      [0, -h],
      [0, h],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x + dx - len, y + dy - len * 0.12);
      ctx.stroke();
    }
  }
  return c;
}
