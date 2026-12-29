/**
 * Попиксельная часть запечки стен: порода, кладка, свет на гранях, кайма у сводов, крупный рельеф.
 * Чистый расчёт по данным — ни холстов, ни сохранения. Поэтому его можно выполнить и в фоновом
 * потоке, пока игрок ещё бежит к выходу (room-forecast.ts), и сразу на месте, если заготовки нет:
 * результат одинаков до байта.
 */
import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { T } from '../engine/tilemap';
import { ZONES, type ZoneId } from '../world/zones';
import { hexRgb } from './canvas';
import { fannBackAlpha } from './fann-visual';
import { sculptWalls } from './terrain-relief';
import { accentColors, accentFn, backMaterialTone, frontMaterialTone, lattice } from './wallart';

/** Всё, от чего зависят пиксели стен. */
export interface PixelJob {
  /** Размер в тайлах. */
  w: number;
  h: number;
  /** Тайлы; прикрытые камнем ступени уже записаны как FAKE. */
  rock: Uint8Array;
  back: Uint8Array | null;
  zid: ZoneId;
  seed: number;
  soften: boolean;
}

export interface RoomPixels {
  front: Uint8ClampedArray<ArrayBuffer>;
  /** Нет задней стены и каймы — слой пустой. */
  back?: Uint8ClampedArray<ArrayBuffer>;
  fake?: Uint8ClampedArray<ArrayBuffer>;
  /** Глубина твёрдого в третях пикселя, с полем PAD по краям. */
  din: Uint16Array<ArrayBuffer>;
}

export const PAD = TILE;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16);
/** Яркость по глубине: от поверхности к толще. */
const DK = [1, .94, .81, .68, .54, .40, .29, .18];
const FAR = 60000;

export const solidish = (t: number): boolean => t === T.SOLID || t === T.BREAK || t === T.ICE || t === T.FAKE;

/** Глубина каймы задней породы вокруг твёрдого (px); 0 — зона без каймы. */
const FRINGE: Partial<Record<ZoneId, number>> = { caves: 46, varzob: 20, lake: 20, tugai: 20, asht: 20, pamir: 22 };

/** Расстояние до ближайшей нулевой клетки (chamfer 3–4, единицы — трети пикселя). */
function chamfer(d: Uint16Array, w: number, h: number): void {
  const last = w - 1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const i = row + x;
      let v = d[i]!;
      if (v === 0) continue;
      let q: number;
      if (x > 0 && (q = d[i - 1]! + 3) < v) v = q;
      if (y > 0) {
        if ((q = d[i - w]! + 3) < v) v = q;
        if (x > 0 && (q = d[i - w - 1]! + 4) < v) v = q;
        if (x < last && (q = d[i - w + 1]! + 4) < v) v = q;
      }
      d[i] = v;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    const row = y * w;
    for (let x = last; x >= 0; x--) {
      const i = row + x;
      let v = d[i]!;
      if (v === 0) continue;
      let q: number;
      if (x < last && (q = d[i + 1]! + 3) < v) v = q;
      if (y < h - 1) {
        if ((q = d[i + w]! + 3) < v) v = q;
        if (x < last && (q = d[i + w + 1]! + 4) < v) v = q;
        if (x > 0 && (q = d[i + w - 1]! + 4) < v) v = q;
      }
      d[i] = v;
    }
  }
}

/** Оценка памяти под готовые пиксели — до расчёта, чтобы не заказывать лишнего. */
export function pixelBytes(job: PixelJob): number {
  const px = job.w * job.h * TILE * TILE;
  const rear = !!FRINGE[job.zid] || !!job.back?.includes(1);
  return px * 4 * (1 + (rear ? 1 : 0) + (job.rock.includes(T.FAKE) ? 1 : 0)) + (job.w * TILE + PAD * 2) * (job.h * TILE + PAD * 2) * 2;
}

export function bakePixels({ w: mw, h: mh, rock, back: backMask, zid, seed, soften }: PixelJob): RoomPixels {
  const z = ZONES[zid];
  const W = mw * TILE;
  const H = mh * TILE;
  const PW = W + PAD * 2;
  const PH = H + PAD * 2;
  const mseed = zid.length * 101 + 7;
  const fringe = FRINGE[zid] ?? 0;

  // ── маска твёрдого в пикселях (с полем в один тайл) и два поля расстояний ──
  const din = new Uint16Array(PW * PH); // для твёрдого: до воздуха
  // Без каймы и без задней стены наружное поле расстояний никому не нужно.
  const needsRear = fringe > 0 || !!backMask?.includes(1);
  const dout = new Uint16Array(needsRear ? PW * PH : 0);
  for (let ty = -1; ty <= mh; ty++)
    for (let tx = -1; tx <= mw; tx++) {
      // за краем комнаты тайлы продолжаются — края не обводятся
      const s = solidish(rock[Math.max(0, Math.min(mh - 1, ty)) * mw + Math.max(0, Math.min(mw - 1, tx))]!);
      if (!s && !needsRear) continue;
      const x0 = (tx + 1) * TILE;
      const y0 = (ty + 1) * TILE;
      const field = s ? din : dout;
      for (let y = 0; y < TILE; y++) {
        const row = (y0 + y) * PW + x0;
        field.fill(FAR, row, row + TILE);
      }
    }
  chamfer(din, PW, PH);
  if (needsRear) chamfer(dout, PW, PH);

  // ── палитры: тон × глубина ──
  const pal = z.rock.map(hexRgb);
  const lut = new Uint8Array(17 * 8 * 3);
  for (let t = 0; t < 17; t++) {
    const f = t / 4;
    const i0 = Math.min(3, Math.floor(f));
    const k = f - i0;
    for (let dpt = 0; dpt < 8; dpt++)
      for (let ch = 0; ch < 3; ch++) lut[(t * 8 + dpt) * 3 + ch] = (pal[i0]![ch]! * (1 - k) + pal[i0 + 1]![ch]! * k) * DK[dpt]!;
  }
  const tintRgb = hexRgb(z.darkTint);
  const blut = new Uint8Array(17 * 8 * 3);
  for (let t = 0; t < 17; t++) {
    const f = 0.45 + (t / 4) * 0.71;
    const i0 = Math.min(3, Math.floor(f));
    const k = f - i0;
    for (let ao = 0; ao < 8; ao++) {
      const br = (zid === 'caves' ? .38 : .24) + (zid === 'caves' ? .39 : .30) * (ao / 7);
      for (let ch = 0; ch < 3; ch++) blut[(t * 8 + ao) * 3 + ch] = (pal[i0]![ch]! * (1 - k) + pal[i0 + 1]![ch]! * k) * br + tintRgb[ch]! * 0.25;
    }
  }

  // вкрапления зоны: мох, наледь, жилы, штукатурка — своя таблица цвет × глубина
  const accent = accentFn(zid, W, H, mseed + 7);
  const ac = accentColors(zid, z);
  const alut = new Uint8Array(Math.max(1, ac.cols.length) * 8 * 3);
  ac.cols.forEach((col, i) => {
    const rgb = hexRgb(col);
    for (let dpt = 0; dpt < 8; dpt++) {
      const k = ac.glow[i] ? Math.max(DK[dpt]!, 0.62) : DK[dpt]!;
      for (let ch = 0; ch < 3; ch++) alut[(i * 8 + dpt) * 3 + ch] = rgb[ch]! * k;
    }
  });
  const tone = frontMaterialTone(z, W, H, mseed, seed);
  const backTone = needsRear ? backMaterialTone(z, W, H, mseed + 50, seed) : null;
  // низ ближайшего твёрдого над клеткой (px). Кайма тает с высотой открытого воздуха над пикселем: у свода она
  // есть, а под открытым небом не рисуется — на светлом фоне зоны она ложилась тёмными зубчатыми «крыльями»
  // у столбов и читалась как шипы. В пещерах кайма остаётся везде — там она и даёт глубину.
  const ceilY = new Int32Array(mw * mh);
  for (let tx = 0; tx < mw; tx++) {
    let last = -100000;
    for (let ty = 0; ty < mh; ty++) {
      const i = ty * mw + tx;
      if (solidish(rock[i]!) || (backMask !== null && backMask[i] === 1)) last = (ty + 1) * TILE;
      ceilY[i] = last;
    }
  }
  // Only the eight mine rooms: extend the authored background mask in pixel space.
  // A tile-sized hole is covered, larger openings merge smoothly into the grotto.
  const backDistance = soften && backMask ? new Uint16Array(W * H) : null;
  if (backDistance && backMask) {
    backDistance.fill(FAR);
    for (let ty = 0; ty < mh; ty++)
      for (let tx = 0; tx < mw; tx++) {
        if (backMask[ty * mw + tx] !== 1) continue;
        for (let yy = 0; yy < TILE; yy++) {
          const start = (ty * TILE + yy) * W + tx * TILE;
          backDistance.fill(0, start, start + TILE);
        }
      }
    chamfer(backDistance, W, H);
  }
  const fringeN = lattice(seed + 40, W, H, 23, 23);
  const rough = z.material === 'rock' || z.material === 'pebble' || z.material === 'granite' || z.material === 'crystal';
  const front = new Uint8ClampedArray(W * H * 4);
  const fake = rock.includes(T.FAKE) ? new Uint8ClampedArray(W * H * 4) : undefined;
  const back = needsRear ? new Uint8ClampedArray(W * H * 4) : undefined;

  for (let ty = 0; ty < mh; ty++)
    for (let tx = 0; tx < mw; tx++) {
      const cell = ty * mw + tx;
      const t = rock[cell]!;
      const sol = solidish(t);
      const isBack = !sol && backMask !== null && backMask[cell] === 1;
      if (!sol && !isBack) {
        if (fringe === 0) continue;
        // Клетка целиком дальше каймы: от середины до угла поле меняется не больше чем на 11 px.
        if (!backDistance && dout[(ty * TILE + 8 + PAD) * PW + tx * TILE + 8 + PAD]! / 3 > fringe * 1.4 + 11) continue;
      }
      const out = sol ? (t === T.FAKE && fake ? fake : front) : back!;
      for (let yy = 0; yy < TILE; yy++) {
        const y = ty * TILE + yy;
        for (let xx = 0; xx < TILE; xx++) {
          const x = tx * TILE + xx;
          const pi = (y + PAD) * PW + x + PAD;
          const o = (y * W + x) * 4;
          const bayer = BAYER[(y & 3) * 4 + (x & 3)]!;
          if (!sol) {
            // задняя стена: тот же материал, но приглушённый; у твёрдого — тень
            const d = dout[pi]! / 3;
            let alpha = 255;
            if (!isBack && backDistance) {
              const n = fringeN(x / 23, y / 23);
              const fgy = dout[pi + PW]! - dout[pi - PW]!;
              const rim = fringe * (0.45 + 0.95 * n) * (fgy < -2 ? 0.3 : 1);
              alpha = fannBackAlpha(backDistance[y * W + x]! / 3, d, rim, n);
              if (alpha === 0) continue;
            } else if (!isBack) {
              // кайма породы за стенами и под сводами: неровная, тает в фон
              if (d > fringe * 1.4) continue;
              let air = 1;
              if (zid !== 'caves') {
                air = Math.min(1, (88 - (y - ceilY[cell]!)) / 40);
                // рядом столбец под открытым небом — кайма сходит на нет к нему, без резкого среза по клетке
                if (tx + 1 < mw && y - ceilY[cell + 1]! > 88) air = Math.min(air, (TILE - xx) / 12);
                if (tx > 0 && y - ceilY[cell - 1]! > 88) air = Math.min(air, (xx + 1) / 12);
              }
              if (air <= 0) continue;
              const fgy = dout[pi + PW]! - dout[pi - PW]!;
              const thr = fringe * air * (0.45 + 0.95 * fringeN(x / 23, y / 23)) * (fgy < -2 ? 0.3 : 1);
              if (d > thr || (d > thr - 4 && bayer > (thr - d) / 4)) continue;
            }
            const tn = Math.max(0, Math.min(16, Math.round(backTone!(x, y) * 4)));
            const aoF = Math.min(7, (d / 22) * 7 + bayer);
            const li = (tn * 8 + Math.floor(aoF)) * 3;
            out[o] = blut[li]!;
            out[o + 1] = blut[li + 1]!;
            out[o + 2] = blut[li + 2]!;
            out[o + 3] = alpha;
            continue;
          }
          const d = din[pi]! / 3;
          const gx = din[pi + 1]! - din[pi - 1]!;
          const gy = din[pi + PW]! - din[pi - PW]!;
          // природный камень: кромка сбоку и снизу чуть выщерблена
          if (rough && d < 1.6 && gy <= 0 && hash2(x >> 1, y >> 1, seed + 3) > 0.62) continue;
          const di = Math.floor(Math.min(7, Math.max(0, (d - 5) / 8) + bayer));
          if (accent && di < 7) {
            const a = accent(x, y, d, gx, gy);
            if (a > 0) {
              // свет граней ложится и на вкрапление
              const ai = ((a - 1) * 8 + Math.min(7, d < 1.4 && gy + gx < 0 ? di + 1 : di)) * 3;
              out[o] = alut[ai]!;
              out[o + 1] = alut[ai + 1]!;
              out[o + 2] = alut[ai + 2]!;
              out[o + 3] = 255;
              continue;
            }
          }
          let tn: number;
          if (di >= 7) tn = 1.35 + (fringeN(x / 23, y / 23) - .5) * .7;
          else {
            tn = tone(x, y);
            if (d < 4.5) {
              // свет сверху-слева: верхние и левые грани светлее, нижние и правые — в тени
              const bev = Math.max(-1, Math.min(1, (0.6 * gx + 0.8 * gy) / 5));
              tn += bev * (1 - d / 4.5) * 1.5;
              if (d < 1.4) tn = bev > 0.25 ? tn + 0.7 : 0.2;
            }
          }
          const ti = Math.max(0, Math.min(16, Math.round(tn * 4)));
          const li = (ti * 8 + di) * 3;
          out[o] = lut[li]!;
          out[o + 1] = lut[li + 1]!;
          out[o + 2] = lut[li + 2]!;
          out[o + 3] = 255;
        }
      }
    }
  // Relief spans many tiles; the fake-wall buffer is included without exposing its borders.
  sculptWalls(W, H, z, seed, front, back, fake);
  return { front, back, fake, din };
}
