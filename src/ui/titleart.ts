/**
 * Арт титульного экрана: логотип «ТЕНЬ ПАМИРА» (рубленые буквы с зарёй, объёмом и неоновым ореолом),
 * солнце-ретро за ним, орнамент, искры и светлячки, миниатюры зон для карточек слотов.
 * Всё тяжёлое запекается один раз; в кадре — несколько drawImage.
 */
import { makeCanvas } from '../gfx/canvas';
import { drawText, textWidth } from '../gfx/font';
import { blurred } from '../gfx/backgrounds';
import { drawGlow } from '../gfx/light';
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { ZONES, type ZoneId } from '../world/zones';

const LOGO_TEXT = 'ТЕНЬ ПАМИРА';
/** Логических пикселей на пиксель шрифта. */
const SC = 4;
/** Глубина «выдавленных» букв. */
const DEPTH = 4;
const PAD = 2;

export interface Logo {
  face: HTMLCanvasElement;
  glow: HTMLCanvasElement;
  /** Белая маска лица букв (для блика). */
  mask: HTMLCanvasElement;
  w: number;
  h: number;
  /** Отступ ореола вокруг логотипа. */
  gm: number;
}

let logo: Logo | null = null;

function lerpHex(a: string, b: string, t: number): [number, number, number] {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const c = (s: number): number => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return [c(16), c(8), c(0)];
}

function grad(stops: [number, string][], t: number): [number, number, number] {
  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i]!;
    const [t0, c0] = stops[i - 1]!;
    if (t <= t1) return lerpHex(c0, c1, (t - t0) / Math.max(1e-6, t1 - t0));
  }
  return lerpHex(stops[stops.length - 1]![1], stops[stops.length - 1]![1], 0);
}

export function getLogo(): Logo {
  if (logo) return logo;
  // 1. буквы в масштабе 1 → маска
  const tw = textWidth(LOGO_TEXT);
  const small = makeCanvas(tw + 2, 11);
  const sc = small.getContext('2d')!;
  drawText(sc, LOGO_TEXT, 0, 0, { color: '#ffffff', shadow: null });
  const sd = sc.getImageData(0, 0, small.width, 11).data;
  const W = tw * SC + PAD * 2;
  const H = 7 * SC + PAD * 2 + DEPTH;
  const M = new Uint8Array(W * H);
  for (let y = 2; y <= 8; y++)
    for (let x = 0; x < tw; x++) {
      if (sd[(y * small.width + x) * 4 + 3]! < 128) continue;
      for (let j = 0; j < SC; j++) for (let i = 0; i < SC; i++) M[(PAD + (y - 2) * SC + j) * W + PAD + x * SC + i] = 1;
    }
  const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H && M[y * W + x] === 1;
  // 2. объём: тень букв вниз, к низу темнее; контур вокруг всего
  const face = makeCanvas(W, H);
  const fc = face.getContext('2d')!;
  const img = fc.createImageData(W, H);
  const d = img.data;
  const put = (x: number, y: number, [r, g, b]: [number, number, number], a = 255): void => {
    const i = (y * W + x) * 4;
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = a;
  };
  const solid = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let k = 0;
      for (let s = 1; s <= DEPTH; s++) if (on(x, y - s)) k = k || s;
      if (on(x, y)) solid[y * W + x] = 2;
      else if (k) {
        solid[y * W + x] = 1;
        put(x, y, lerpHex('#8a1a5a', '#2a0830', (k - 1) / (DEPTH - 1)));
      }
    }
  // контур
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (solid[y * W + x]) continue;
      let near = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < W && yy < H && solid[yy * W + xx]) near = true;
      }
      if (near) put(x, y, [16, 3, 22]);
    }
  // 3. лицо: заря сверху вниз — розовый неон → коралл → золото; блик сверху, тень снизу, «хромовые» полосы
  const top = PAD;
  const bot = PAD + 7 * SC - 1;
  const stops: [number, string][] = [
    [0, '#ff6ab4'],
    [0.45, '#ff7a6a'],
    [0.75, '#ffb25a'],
    [1, '#ffe08a'],
  ];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!on(x, y)) continue;
      const t = (y - top) / (bot - top);
      let c = grad(stops, t);
      const band = y - top;
      if (band === 16 || band === 21) c = lerpHex(rgbHex(c), '#8a2a6a', 0.45);
      if (!on(x, y - 1)) c = lerpHex(rgbHex(c), '#ffffff', 0.7);
      else if (!on(x - 1, y)) c = lerpHex(rgbHex(c), '#ffffff', 0.25);
      else if (!on(x, y + 1)) c = lerpHex(rgbHex(c), '#6a1040', 0.45);
      else if (!on(x + 1, y)) c = lerpHex(rgbHex(c), '#6a1040', 0.2);
      put(x, y, c);
    }
  fc.putImageData(img, 0, 0);
  // маска лица — для блика
  const mask = makeCanvas(W, H);
  const mc = mask.getContext('2d')!;
  const mi = mc.createImageData(W, H);
  for (let i = 0; i < W * H; i++)
    if (M[i]) {
      mi.data[i * 4] = mi.data[i * 4 + 1] = mi.data[i * 4 + 2] = 255;
      mi.data[i * 4 + 3] = 255;
    }
  mc.putImageData(mi, 0, 0);
  // 4. ореол: силуэт розовым, дважды размыт
  const gm = 28;
  const gsrc = makeCanvas(W + gm * 2, H + gm * 2);
  const gc = gsrc.getContext('2d')!;
  gc.drawImage(face, gm, gm);
  gc.globalCompositeOperation = 'source-in';
  gc.fillStyle = '#ff3d8b';
  gc.fillRect(0, 0, gsrc.width, gsrc.height);
  const glow = blurred(blurred(gsrc, 4), 3);
  logo = { face, glow, mask, w: W, h: H, gm };
  return logo;
}

function rgbHex([r, g, b]: [number, number, number]): string {
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

let shineC: HTMLCanvasElement | null = null;

/**
 * Нарисовать логотип: центр по x, верх по y. a — проявление (0..1), t — кадр.
 * Ореол дышит, раз в несколько секунд по буквам пробегает блик.
 */
export function drawLogo(ctx: CanvasRenderingContext2D, cx: number, y: number, a: number, t: number): void {
  const L = getLogo();
  const x = Math.round(cx - L.w / 2);
  y = Math.round(y);
  if (a <= 0) return;
  // ореол
  const pulse = 0.55 + 0.25 * Math.sin(t * 0.045) + (a < 1 ? (1 - a) * 0.8 : 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, pulse * a);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(L.glow, x - L.gm, y - L.gm);
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = a;
  ctx.drawImage(L.face, x, y);
  // блик: косая полоса бежит слева направо каждые ~6 с
  const per = 360;
  const ph = (t % per) / 70;
  if (ph < 1 && a >= 1) {
    shineC ??= makeCanvas(L.w, L.h);
    const sc = shineC.getContext('2d')!;
    sc.globalCompositeOperation = 'source-over';
    sc.clearRect(0, 0, L.w, L.h);
    sc.drawImage(L.mask, 0, 0);
    sc.globalCompositeOperation = 'source-in';
    const bx = -40 + ph * (L.w + 80);
    const g = sc.createLinearGradient(bx - 14, 0, bx + 14, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    sc.fillStyle = g;
    sc.setTransform(1, 0, -0.5, 1, 0, 0);
    sc.fillRect(bx - 20, 0, 40 + L.h, L.h);
    sc.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.7;
    ctx.drawImage(shineC, x, y);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}

export function logoSize(): { w: number; h: number } {
  const L = getLogo();
  return { w: L.w, h: L.h };
}

// ───────────── солнце-ретро ─────────────

let sun: HTMLCanvasElement | null = null;
const SUN_R = 46;

/** Полудиск заката с прорезями, как на старых неоновых афишах. */
function getSun(): HTMLCanvasElement {
  if (sun) return sun;
  const D = SUN_R * 2;
  const c = makeCanvas(D, SUN_R + 4);
  const g = c.getContext('2d')!;
  const img = g.createImageData(D, SUN_R + 4);
  for (let y = 0; y < SUN_R + 4; y++) {
    // прорези: чем ниже, тем толще
    const yy = y - 0;
    const t = yy / SUN_R;
    const cut = t > 0.45 && (Math.floor((t - 0.45) * 22) % 3 === 0 || (t > 0.8 && Math.floor(t * 30) % 2 === 0));
    if (cut) continue;
    for (let x = 0; x < D; x++) {
      const dx = x - SUN_R + 0.5;
      const dy = yy - SUN_R + 0.5;
      if (dx * dx + dy * dy > SUN_R * SUN_R || yy > SUN_R) continue;
      const [r, gg, b] = grad(
        [
          [0, '#ffe7a0'],
          [0.5, '#ff9a5a'],
          [1, '#ff3d8b'],
        ],
        Math.max(0, Math.min(1, t)),
      );
      const i = (y * D + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = gg;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  sun = c;
  return c;
}

/** Солнце, встающее за логотипом: низ — на линии base. */
export function drawSun(ctx: CanvasRenderingContext2D, cx: number, base: number, a: number, t: number): void {
  if (a <= 0) return;
  const s = getSun();
  const rise = (1 - a) * 14;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.18 * a;
  drawGlow(ctx, '#ff6a8a', cx, base - SUN_R * 0.4 + rise, 110);
  ctx.globalAlpha = 0.1 * a + 0.03 * Math.sin(t * 0.03);
  drawGlow(ctx, '#ffd46b', cx, base - SUN_R * 0.5 + rise, 70);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.5 * a;
  ctx.drawImage(s, Math.round(cx - SUN_R), Math.round(base - SUN_R + rise));
  // хребет Памира у подножия солнца
  const r = getRidge();
  ctx.globalAlpha = a;
  ctx.drawImage(r, Math.round(cx - r.width / 2), Math.round(base - r.height + 6));
  ctx.globalAlpha = 1;
}

let ridge: HTMLCanvasElement | null = null;
/** Силуэт гор со снежными шапками, подсвеченными зарёй слева. */
function getRidge(): HTMLCanvasElement {
  if (ridge) return ridge;
  const W = 250;
  const H = 30;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d')!;
  const peaks: [number, number][] = [
    [18, 12],
    [52, 20],
    [80, 10],
    [112, 26],
    [138, 16],
    [168, 22],
    [200, 9],
    [228, 14],
  ];
  const hAt = (x: number): number => {
    let h = 0;
    for (const [px, ph] of peaks) h = Math.max(h, ph - Math.abs(x - px) * (0.55 + (px % 3) * 0.12));
    return h + Math.sin(x * 0.9) * 0.6;
  };
  for (let x = 0; x < W; x++) {
    const edge = Math.min(1, Math.min(x, W - 1 - x) / 40);
    const hh = Math.max(0, hAt(x)) * edge;
    const top = Math.round(H - hh);
    const slopeL = hAt(x + 1) > hAt(x - 1);
    for (let y = top; y < H; y++) {
      const d = y - top;
      let col = '#160a26';
      if (d < 3 && hh > 12) col = slopeL ? '#ffd0e0' : '#b07aa8';
      else if (d < 6 && hh > 16) col = slopeL ? '#c87aa8' : '#4a2a5a';
      else if (d < 2) col = '#3a1a4a';
      g.globalAlpha = Math.min(1, 0.35 + (y - top) / 10) * Math.min(1, edge * 1.5);
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  }
  ridge = c;
  return c;
}

// ───────────── орнамент под логотипом ─────────────

let orn: HTMLCanvasElement | null = null;
/** Нить с ромбами и розеткой посередине, 200 px. */
function getOrnament(): HTMLCanvasElement {
  if (orn) return orn;
  const W = 200;
  const c = makeCanvas(W, 9);
  const g = c.getContext('2d')!;
  const cx = W / 2;
  for (let x = 0; x < W; x++) {
    const k = 1 - Math.abs(x - cx) / cx;
    g.globalAlpha = Math.min(1, k * 1.8);
    g.fillStyle = '#d8a84a';
    g.fillRect(x, 4, 1, 1);
    if (Math.abs(x - cx) > 12 && (x - cx + 200) % 8 === 0) {
      g.fillStyle = '#b8283a';
      g.fillRect(x - 1, 3, 3, 3);
      g.fillStyle = '#ffd46b';
      g.fillRect(x, 4, 1, 1);
    }
  }
  g.globalAlpha = 1;
  const pat = ['...g...', '..gRg..', '.gRtRg.', 'gRtwtRg', '.gRtRg.', '..gRg..', '...g...'];
  const pal: Record<string, string> = { g: '#ffd46b', R: '#b8283a', t: '#3fe0d0', w: '#ffffff' };
  pat.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = pal[ch]!;
    g.fillRect(cx - 3 + x, 1 + y, 1, 1);
  }));
  orn = c;
  return c;
}

export function drawOrnament(ctx: CanvasRenderingContext2D, cx: number, y: number, a: number): void {
  const o = getOrnament();
  const w = Math.round(o.width * Math.min(1, a * 1.2));
  if (w <= 0) return;
  // раскрывается от центра
  const sx = Math.round((o.width - w) / 2);
  ctx.globalAlpha = Math.min(1, a * 1.5);
  ctx.drawImage(o, sx, 0, w, o.height, Math.round(cx - w / 2), Math.round(y), w, o.height);
  ctx.globalAlpha = 1;
}

// ───────────── искры и светлячки ─────────────

/** Пул частиц без аллокаций: x, y, vx, vy, жизнь, макс. жизнь, тип/размер. */
const N = 110;
const P = new Float32Array(N * 7);
let seeded = false;
let seed = 1234567;
const rnd = (): number => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

function spawn(i: number, anywhere: boolean): void {
  const o = i * 7;
  const kind = rnd() < 0.28 ? 1 : 0; // 1 — светлячок с ореолом
  P[o] = rnd() * VIEW_W;
  P[o + 1] = anywhere ? rnd() * VIEW_H : VIEW_H + 4 + rnd() * 20;
  P[o + 2] = (rnd() - 0.5) * 0.15;
  P[o + 3] = -(kind ? 0.12 + rnd() * 0.2 : 0.25 + rnd() * 0.5);
  P[o + 5] = 300 + rnd() * 400;
  P[o + 4] = anywhere ? rnd() * P[o + 5]! : P[o + 5]!;
  P[o + 6] = kind + rnd() * 0.99;
}

export function updateMotes(t: number): void {
  if (!seeded) {
    for (let i = 0; i < N; i++) spawn(i, true);
    seeded = true;
  }
  for (let i = 0; i < N; i++) {
    const o = i * 7;
    P[o] += P[o + 2]! + Math.sin((P[o + 1]! + i * 37) * 0.03 + t * 0.01) * 0.18;
    P[o + 1] += P[o + 3]!;
    P[o + 4]--;
    if (P[o + 4]! <= 0 || P[o + 1]! < -8) spawn(i, false);
  }
}

const EMBER = ['#ffd46b', '#ff9a5a', '#ff6ab4', '#3fe0d0'];

export function drawMotes(ctx: CanvasRenderingContext2D, t: number, a = 1): void {
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < N; i++) {
    const o = i * 7;
    const life = P[o + 4]! / P[o + 5]!;
    const fade = Math.min(1, life * 4, (1 - life) * 6 + 0.2);
    const kind = P[o + 6]!;
    const x = P[o]!;
    const y = P[o + 1]!;
    if (kind >= 1) {
      const tw = 0.6 + 0.4 * Math.sin(t * 0.08 + i);
      ctx.globalAlpha = 0.5 * fade * tw * a;
      drawGlow(ctx, i % 3 === 0 ? '#3fe0d0' : '#ffd46b', x, y, 5 + (kind - 1) * 4);
      ctx.globalAlpha = fade * tw * a;
      ctx.fillStyle = i % 3 === 0 ? '#bffff6' : '#fff3c4';
      ctx.fillRect(x - 0.5, y - 0.5, 1, 1);
    } else {
      ctx.globalAlpha = fade * 0.8 * a;
      ctx.fillStyle = EMBER[i & 3]!;
      const s = kind > 0.7 ? 1 : 0.5;
      ctx.fillRect(x, y, s, s);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// ───────────── миниатюры зон для слотов ─────────────

const vignettes = new Map<string, HTMLCanvasElement>();

/** Картинка-окошко зоны: небо, хребты, огоньки. w×h логических пикселей. */
export function zoneVignette(z: ZoneId, w: number, h: number): HTMLCanvasElement {
  const key = `${z}:${w}:${h}`;
  let c = vignettes.get(key);
  if (c) return c;
  const def = ZONES[z];
  c = makeCanvas(w, h);
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, def.sky[0]);
  sky.addColorStop(0.55, def.sky[1]);
  sky.addColorStop(1, def.sky[2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  let s = z.length * 7919;
  const r = (): number => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  g.fillStyle = '#f4ecd8';
  for (let i = 0; i < 14; i++) {
    g.globalAlpha = 0.3 + r() * 0.6;
    g.fillRect(Math.floor(r() * w), Math.floor(r() * h * 0.5), 1, 1);
  }
  g.globalAlpha = 1;
  // хребты: дальние светлее, ближние темнее
  const n = def.hills.length;
  def.hills.forEach((col, k) => {
    const base = h * (0.45 + (k / Math.max(1, n)) * 0.35);
    const amp = h * (0.32 - k * 0.06);
    const f1 = 0.05 + r() * 0.05;
    const f2 = 0.17 + r() * 0.1;
    const p1 = r() * 10;
    g.fillStyle = col;
    for (let x = 0; x < w; x++) {
      const yy = Math.round(base - Math.abs(Math.sin(x * f1 + p1)) * amp - Math.sin(x * f2 + p1 * 2) * amp * 0.25);
      g.fillRect(x, yy, 1, h - yy);
      if (k === 0) {
        g.fillStyle = def.top[0];
        g.globalAlpha = 0.35;
        g.fillRect(x, yy, 1, 1);
        g.globalAlpha = 1;
        g.fillStyle = col;
      }
    }
  });
  // огоньки цвета зоны
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? def.accent : def.accent2;
    g.globalAlpha = 0.7;
    g.fillRect(Math.floor(r() * w), Math.floor(h * 0.7 + r() * h * 0.25), 1, 1);
  }
  g.globalAlpha = 1;
  // дымка внизу
  const fog = g.createLinearGradient(0, h * 0.6, 0, h);
  fog.addColorStop(0, 'rgba(0,0,0,0)');
  fog.addColorStop(1, 'rgba(7,4,13,0.7)');
  g.fillStyle = fog;
  g.fillRect(0, 0, w, h);
  vignettes.set(key, c);
  return c;
}
