/**
 * Атмосфера комнаты: тёмные силуэты переднего плана (параллакс быстрее камеры),
 * косые лучи света и туман у пола. Всё запекается один раз на зону — в кадре только drawImage.
 */
import { VIEW_H, VIEW_W } from '../config';
import { hash2, hashStr, noise2, Rng } from '../engine/rng';
import { ZONES, type ZoneId } from '../world/zones';
import { makeCanvas, mix, rgba } from './canvas';

const FW = 960;
const FH = 96;
/** Во сколько раз передний план быстрее камеры. */
export const FG_PAR = 1.35;

export interface Atmos {
  /** Силуэты у пола и у потолка (FW×FH, по краю — вплотную). */
  bottom: HTMLCanvasElement;
  top: HTMLCanvasElement;
  shaft: HTMLCanvasElement | null;
  shaftColor: string;
  fog: HTMLCanvasElement | null;
}

type Ctx = CanvasRenderingContext2D;

function rect(c: Ctx, x: number, y: number, w: number, h: number): void {
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Провисающий провод между двумя точками. */
function wire(c: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number): void {
  const n = Math.abs(x1 - x0);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag;
    rect(c, x0 + (x1 - x0) * t, y, 1, 1);
  }
}

/** Пучок травы/камыша: стебли разной высоты, наклон. */
function tuft(c: Ctx, x: number, base: number, h: number, n: number, rng: Rng, lean = 0): void {
  for (let i = 0; i < n; i++) {
    const sx = x + rng.range(-6, 6);
    const sh = h * rng.range(0.5, 1);
    const l = lean + rng.range(-0.25, 0.25);
    for (let y = 0; y < sh; y++) rect(c, sx + l * y, base - y, y < sh * 0.6 ? 2 : 1, 1);
  }
}

/** Валун: эллипс с неровным краем. */
function boulder(c: Ctx, cx: number, base: number, w: number, h: number, rng: Rng): void {
  for (let y = 0; y < h; y++) {
    const t = y / h;
    const half = (w / 2) * Math.sqrt(1 - t * t) + rng.range(-1, 1);
    rect(c, cx - half, base - y, half * 2, 1);
  }
}

/** Сосулька / сталактит: сужающийся вниз клин. */
function spike(c: Ctx, cx: number, top: number, w: number, h: number, down: boolean): void {
  for (let y = 0; y < h; y++) {
    const half = (w / 2) * (1 - y / h);
    rect(c, cx - half, down ? top + y : top - y, Math.max(1, half * 2), 1);
  }
}

function bake(zid: ZoneId, seed: number, which: 'bottom' | 'top'): HTMLCanvasElement {
  const z = ZONES[zid];
  const cv = makeCanvas(FW, FH);
  const c = cv.getContext('2d')!;
  const rng = new Rng(seed + (which === 'top' ? 991 : 17));
  // почти чёрный с оттенком зоны: передний план вне света
  c.fillStyle = mix(z.darkTint, '#000000', 0.25);
  const B = FH; // нижний край
  // кластеры: силуэты группами с пустыми промежутками, чтобы не закрывать игру
  let x = rng.range(20, 120);
  while (x < FW - 40) {
    const kind = rng.next();
    if (which === 'bottom') {
      switch (zid) {
        case 'city':
          if (kind < 0.35) {
            // кондиционер на кронштейне
            // тарелка спутниковой антенны на штанге
            rect(c, x + 14, B - 44, 2, 44);
            for (let i = 0; i < 18; i++) {
              const yy = B - 58 + i;
              const half = Math.round(Math.sqrt(Math.max(0, 81 - (i - 9) * (i - 9))) * 0.55);
              rect(c, x + 6 + (i * 0.4), yy, half + 1, 1);
            }
            rect(c, x + 16, B - 54, 8, 1);
          } else if (kind < 0.7) {
            // антенна и труба
            rect(c, x + 6, B - 76, 2, 76);
            rect(c, x - 2, B - 70, 18, 2);
            rect(c, x, B - 60, 14, 2);
            rect(c, x + 16, B - 30, 12, 30);
          } else {
            // перила крыши
            rect(c, x, B - 36, 60, 2);
            for (let i = 0; i <= 60; i += 12) rect(c, x + i, B - 36, 2, 36);
          }
          break;
        case 'varzob':
          if (kind < 0.5) boulder(c, x, B, rng.range(34, 60), rng.range(24, 32), rng);
          tuft(c, x + rng.range(-10, 20), B, rng.range(34, 54), 8, rng, 0.2);
          break;
        case 'lake':
          // камыш с початками
          for (let i = 0; i < 6; i++) {
            const sx = x + i * rng.range(4, 8);
            const sh = rng.range(40, 80);
            const l = rng.range(-0.12, 0.12);
            for (let y = 0; y < sh; y++) rect(c, sx + l * y, B - y, 1, 1);
            if (rng.chance(0.6)) rect(c, sx + l * sh - 1, B - sh, 3, 7);
          }
          tuft(c, x + 10, B, 12, 6, rng);
          break;
        case 'ruins':
          if (kind < 0.45) {
            // обломок колонны с капителью
            const h = rng.range(26, 34);
            rect(c, x, B - h, 14, h);
            rect(c, x - 3, B - h, 20, 4);
            rect(c, x + 2, B - h - 4, 6, 4);
          } else boulder(c, x, B, rng.range(28, 44), rng.range(22, 30), rng);
          tuft(c, x + 18, B, 10, 4, rng);
          break;
        case 'caves':
          spike(c, x, B, rng.range(10, 16), rng.range(30, 50), false);
          spike(c, x + rng.range(8, 14), B, rng.range(6, 10), rng.range(24, 40), false);
          break;
        case 'pamir':
          boulder(c, x, B, rng.range(36, 64), rng.range(24, 32), rng);
          if (kind < 0.4) {
            // каменный тур (пирамидка) на валуне — знак тропы
            boulder(c, x + 26, B - 18, 14, 8, rng);
            boulder(c, x + 26, B - 26, 10, 7, rng);
            boulder(c, x + 26, B - 32, 6, 5, rng);
          }
          break;
        case 'hisor':
          if (kind < 0.5) {
            // копья в стойке
            for (let i = 0; i < 4; i++) {
              rect(c, x + i * 5, B - 72, 1, 72);
              spike(c, x + i * 5 + 0.5, B - 72, 4, 6, false);
            }
          } else {
            // древко с рваным знаменем
            rect(c, x, B - 80, 2, 80);
            for (let y = 0; y < 22; y++) rect(c, x + 2, B - 78 + y, 12 - (y > 16 ? (y - 16) * 2 : 0), 1);
          }
          break;
      }
    } else {
      switch (zid) {
        case 'city':
          wire(c, x, rng.range(0, 6), x + rng.range(80, 160), rng.range(0, 8), rng.range(10, 24));
          if (kind < 0.4) wire(c, x + 20, 0, x + rng.range(100, 180), rng.range(2, 6), rng.range(16, 30));
          break;
        case 'varzob':
        case 'lake':
          // свисающие ветки с листьями
          for (let i = 0; i < 5; i++) {
            const sx = x + i * rng.range(5, 10);
            const sh = rng.range(10, 34);
            for (let y = 0; y < sh; y++) {
              rect(c, sx + Math.sin(y * 0.2) * 1.5, y, 1, 1);
              if (y % 4 === 0) rect(c, sx + Math.sin(y * 0.2) * 1.5 + (y % 8 ? 1 : -2), y, 2, 2);
            }
          }
          break;
        case 'ruins':
        case 'hisor':
          if (kind < 0.55) {
            // цепь
            const len = rng.range(16, 44);
            for (let y = 0; y < len; y += 4) rect(c, x + (y % 8 ? 0 : -1), y, y % 8 ? 2 : 4, 3);
            if (zid === 'hisor') rect(c, x - 6, len, 14, 18); // знамя / клетка
          } else rect(c, x - 10, 0, 40, 6);
          break;
        case 'caves':
          spike(c, x, 0, rng.range(10, 20), rng.range(20, 46), true);
          spike(c, x + rng.range(10, 16), 0, rng.range(6, 10), rng.range(10, 24), true);
          break;
        case 'pamir':
          rect(c, x - 20, 0, 60, 4);
          for (let i = 0; i < 6; i++) spike(c, x - 16 + i * 9, 4, 4, rng.range(6, 18), true);
          break;
      }
    }
    x += which === 'bottom' ? rng.range(170, 340) : rng.range(110, 260);
  }
  rim(cv, mix(mix(z.darkTint, '#000000', 0.25), z.accent, 0.6), which === 'top');
  return cv;
}

/** Контровой свет: 1 px по краю силуэта, обращённому к свету (у пола — сверху, у потолка — снизу). */
function rim(cv: HTMLCanvasElement, color: string, fromBelow: boolean): void {
  const c = cv.getContext('2d')!;
  const img = c.getImageData(0, 0, cv.width, cv.height);
  const d = img.data;
  const [r, g, b] = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
  const w = cv.width;
  const out = new Uint8Array(w * cv.height);
  for (let y = 0; y < cv.height; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3]! < 128) continue;
      const ny = fromBelow ? y + 1 : y - 1;
      const open = ny < 0 || ny >= cv.height || d[(ny * w + x) * 4 + 3]! < 128;
      if (open) out[y * w + x] = 1;
    }
  for (let k = 0; k < out.length; k++) {
    if (!out[k]) continue;
    d[k * 4] = r;
    d[k * 4 + 1] = g;
    d[k * 4 + 2] = b;
  }
  c.putImageData(img, 0, 0);
}

function bakeShaft(color: string): HTMLCanvasElement {
  const [r, g, b] = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
  // косой луч: вертикальная полоса со смещением, мягкие края, затухание вниз
  const w = 90;
  const h = VIEW_H + 40;
  const cv = makeCanvas(w + h * 0.35, h);
  const c = cv.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const fall = Math.pow(1 - y / h, 1.4);
    const off = y * 0.35;
    for (let x = 0; x < w; x += 2) {
      const edge = Math.sin((x / w) * Math.PI);
      const a = edge * edge * fall * (0.75 + 0.25 * Math.sin(x * 0.31 + 1.7));
      if (a < 0.02) continue;
      c.fillStyle = `rgba(${r},${g},${b},${(a * 0.22).toFixed(3)})`;
      c.fillRect(Math.round(off + x), y, 2, 1);
    }
  }
  return cv;
}

function bakeFog(zid: ZoneId): HTMLCanvasElement {
  const z = ZONES[zid];
  const h = 56;
  const cv = makeCanvas(FW, h);
  const c = cv.getContext('2d')!;
  const seed = hashStr(zid);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < FW; x += 2) {
      // шум, бесшовный по X
      const t = x / FW;
      const n = noise2(x / 48, y / 14, seed) * (1 - t) + noise2((x - FW) / 48, y / 14, seed) * t;
      const ramp = y / h;
      const a = Math.max(0, n - 0.35) * ramp * 0.9;
      if (a < 0.03) continue;
      c.fillStyle = rgba(z.fog, Math.min(0.5, a));
      c.fillRect(x, y, 2, 2);
    }
  return cv;
}

const cache = new Map<ZoneId, Atmos>();

export function getAtmos(zid: ZoneId): Atmos {
  let a = cache.get(zid);
  if (a) return a;
  const seed = hashStr(zid) & 0xffff;
  const shafts = zid === 'varzob' || zid === 'lake' || zid === 'ruins' || zid === 'hisor' || zid === 'pamir';
  const fogs = zid === 'varzob' || zid === 'lake' || zid === 'caves' || zid === 'pamir' || zid === 'hisor';
  const shaftColor = zid === 'ruins' || zid === 'hisor' ? '#ffcf8a' : zid === 'pamir' ? '#cfe4ff' : '#e8fff0';
  a = {
    bottom: bake(zid, seed, 'bottom'),
    top: bake(zid, seed, 'top'),
    shaft: shafts ? bakeShaft(shaftColor) : null,
    shaftColor,
    fog: fogs ? bakeFog(zid) : null,
  };
  cache.set(zid, a);
  return a;
}

function wrapX(c: Ctx, img: HTMLCanvasElement, ox: number, y: number): void {
  const w = img.width;
  let x = -(((ox % w) + w) % w);
  for (; x < VIEW_W; x += w) c.drawImage(img, Math.round(x), Math.round(y));
}

/**
 * Передний план. Силуэты у пола стоят на «линии пола» комнаты (floorY) и живут в ближнем
 * плане: смещаются быстрее камеры и по X, и по Y. Свисающие — от потолка, видны у верха комнаты.
 */
export function drawForeground(c: Ctx, a: Atmos, worldX: number, camY: number, floorY: number, hasCeil: boolean): void {
  if (floorY > 0) {
    const sf = floorY - camY;
    const yb = sf + (sf - VIEW_H * 0.8) * (FG_PAR - 1) - FH + 22;
    if (yb < VIEW_H && yb + FH > 0) wrapX(c, a.bottom, worldX * FG_PAR, yb);
  }
  if (hasCeil) {
    const yt = -camY * FG_PAR - 6;
    if (yt + FH > 0) wrapX(c, a.top, worldX * FG_PAR + 300, yt);
  }
}

/** Лучи света: 2–3 на комнату, место от хэша комнаты, лёгкое дыхание яркости. */
export function drawShafts(c: Ctx, a: Atmos, roomId: string, roomW: number, camX: number, camY: number, time: number, strength: number): void {
  if (!a.shaft || strength <= 0) return;
  const h = hashStr(roomId);
  const n = 2 + (h % 2);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const wx = hash2(i, 3, h) * Math.max(VIEW_W, roomW - 80);
    const x = wx - camX * 0.9;
    if (x > VIEW_W || x + a.shaft.width < 0) continue;
    const pulse = 0.65 + 0.35 * Math.sin(time * 0.012 + i * 2.1);
    c.globalAlpha = strength * pulse;
    c.drawImage(a.shaft, Math.round(x), Math.round(-20 - camY * 0.9 * 0.15));
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}

/** Туман у пола комнаты, медленно плывёт. */
export function drawFog(c: Ctx, a: Atmos, worldX: number, camY: number, floorY: number, time: number): void {
  if (!a.fog || floorY <= 0) return;
  const y = floorY - camY - a.fog.height + 10;
  if (y > VIEW_H || y + a.fog.height < 0) return;
  c.globalAlpha = 0.8;
  wrapX(c, a.fog, worldX * 1.1 + time * 0.15, y);
  c.globalAlpha = 0.5;
  wrapX(c, a.fog, -worldX * 0.9 - time * 0.1 + 400, y + 10);
  c.globalAlpha = 1;
}
