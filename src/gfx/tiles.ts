/**
 * Стены и земля комнаты. Комната не складывается из повторяющихся тайлов: вся твёрдая масса
 * пишется попиксельно — кладка или порода по материалу зоны, свет на гранях, толща уходит
 * в черноту, по кромкам растёт трава и лежит снег, под карнизами висят корни и сосульки.
 * Столкновения остаются на сетке тайлов; рисунок отходит от неё не больше чем на 1–2 пикселя.
 */
import { TILE } from '../config';
import { hash2, noise2 } from '../engine/rng';
import { T, type Tilemap } from '../engine/tilemap';
import { ZONES, type ZoneDef, type ZoneId } from '../world/zones';
import { hexRgb, makeCanvas, mix } from './canvas';
import { Pix } from './pixels';
import { paintScenery, type ScenePlan } from './scenery';

/** Светящаяся деталь комнаты (окно, кристалл, неоновая кромка): идёт в слой света. */
export interface RoomGlow {
  x: number;
  y: number;
  r: number;
  color: string;
  a: number;
  flicker: number;
}

export interface RoomLayers {
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** Фальшивые стены — отдельный слой поверх героя, тает при входе. */
  fake: HTMLCanvasElement | null;
  glows: RoomGlow[];
}

const PAD = TILE;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Яркость по глубине: от поверхности к толще. */
const DK = [1, 0.86, 0.72, 0.58, 0.45, 0.34, 0.25, 0.17];

/** Расстояние до ближайшей нулевой клетки (chamfer 3–4, единицы — трети пикселя). */
function chamfer(d: Uint16Array, w: number, h: number): void {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i]!;
      if (v === 0) continue;
      if (x > 0) v = Math.min(v, d[i - 1]! + 3);
      if (y > 0) {
        v = Math.min(v, d[i - w]! + 3);
        if (x > 0) v = Math.min(v, d[i - w - 1]! + 4);
        if (x < w - 1) v = Math.min(v, d[i - w + 1]! + 4);
      }
      d[i] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i]!;
      if (v === 0) continue;
      if (x < w - 1) v = Math.min(v, d[i + 1]! + 3);
      if (y < h - 1) {
        v = Math.min(v, d[i + w]! + 3);
        if (x < w - 1) v = Math.min(v, d[i + w + 1]! + 4);
        if (x > 0) v = Math.min(v, d[i + w - 1]! + 4);
      }
      d[i] = v;
    }
}

/** Ячеистый узор (камни, грани): заранее разбросанные центры, запрос — ближайший и второй. */
class Cells {
  private nx: number;
  private ny: number;
  private px: Float32Array;
  private py: Float32Array;
  private tone: Float32Array;
  f1 = 0;
  f2 = 0;
  dx = 0;
  dy = 0;
  rnd = 0;
  constructor(
    w: number,
    h: number,
    private size: number,
    seed: number,
    private angular: boolean,
  ) {
    this.nx = Math.ceil(w / size) + 3;
    this.ny = Math.ceil(h / size) + 3;
    const n = this.nx * this.ny;
    this.px = new Float32Array(n);
    this.py = new Float32Array(n);
    this.tone = new Float32Array(n);
    for (let j = 0; j < this.ny; j++)
      for (let i = 0; i < this.nx; i++) {
        const k = j * this.nx + i;
        this.px[k] = (i - 1 + 0.12 + 0.76 * hash2(i, j, seed)) * size;
        this.py[k] = (j - 1 + 0.12 + 0.76 * hash2(i, j, seed + 1)) * size;
        this.tone[k] = hash2(i, j, seed + 2);
      }
  }
  query(x: number, y: number): void {
    const cx = Math.floor(x / this.size) + 1;
    const cy = Math.floor(y / this.size) + 1;
    let f1 = 1e9;
    let f2 = 1e9;
    for (let j = cy - 1; j <= cy + 1; j++) {
      if (j < 0 || j >= this.ny) continue;
      for (let i = cx - 1; i <= cx + 1; i++) {
        if (i < 0 || i >= this.nx) continue;
        const k = j * this.nx + i;
        const dx = x - this.px[k]!;
        const dy = y - this.py[k]!;
        const d = this.angular ? Math.max(Math.abs(dx) + Math.abs(dy) * 0.5, Math.abs(dy)) : Math.sqrt(dx * dx + dy * dy);
        if (d < f1) {
          f2 = f1;
          f1 = d;
          this.dx = dx;
          this.dy = dy;
          this.rnd = this.tone[k]!;
        } else if (d < f2) f2 = d;
      }
    }
    this.f1 = f1;
    this.f2 = f2;
  }
}

type ToneFn = (x: number, y: number) => number;

/** Тон материала в пикселе: 0 — шов/трещина … 4 — блик. */
function materialTone(z: ZoneDef, w: number, h: number, seed: number): ToneFn {
  switch (z.material) {
    case 'brick': {
      // кирпич 8×4 со сдвигом рядов, у каждого кирпича свой оттенок; редкие бетонные пояса
      return (x, y) => {
        const row = Math.floor(y / 4);
        const belt = ((row % 24) + 24) % 24 === 0;
        if (belt) return y % 4 === 3 ? 0.6 : 2.7 + (hash2(x >> 2, row, seed) > 0.8 ? -0.5 : 0);
        const off = row % 2 ? 4 : 0;
        const bx = Math.floor((x + off) / 8);
        if (((y % 4) + 4) % 4 === 3 || (((x + off) % 8) + 8) % 8 === 7) return 0.5;
        const t = hash2(bx, row, seed);
        let s = 1.5 + t * 1.6;
        if (((y % 4) + 4) % 4 === 0) s += 0.5;
        if (t > 0.93) s = 3.4;
        return s;
      };
    }
    case 'sandstone': {
      // тёсаные блоки: ряды по 8, длина блока своя в каждом ряду, фаска сверху-слева
      return (x, y) => {
        const row = Math.floor(y / 8);
        const ry = ((y % 8) + 8) % 8;
        const len = 14 + Math.floor(hash2(row, 5, seed) * 3) * 4;
        const off = Math.floor(hash2(row, 9, seed) * len);
        const bx = Math.floor((x + off) / len);
        const rx = (((x + off) % len) + len) % len;
        if (ry === 7 || rx === len - 1) return 0.4;
        const t = hash2(bx, row, seed + 3);
        let s = 1.7 + t * 1.3 + (noise2(x / 3, y / 3, seed) - 0.5) * 0.9;
        if (ry === 0 || rx === 0) s += 0.8;
        if (ry === 6 || rx === len - 2) s -= 0.6;
        // выщербины
        if (noise2(x / 5 + 40, y / 5, seed + 7) > 0.8) s -= 1;
        return s;
      };
    }
    case 'adobe': {
      // сырцовый кирпич 12×6: мягкие края, соломинки
      return (x, y) => {
        const row = Math.floor(y / 6);
        const ry = ((y % 6) + 6) % 6;
        const off = row % 2 ? 6 : 0;
        const rx = (((x + off) % 12) + 12) % 12;
        if (ry === 5 || rx === 11) return 0.5 + noise2(x / 2, y / 2, seed) * 0.6;
        const t = hash2(Math.floor((x + off) / 12), row, seed);
        let s = 1.6 + t * 1.2 + (noise2(x / 4, y / 4, seed + 2) - 0.5) * 1.2;
        if (ry === 0) s += 0.6;
        if (hash2(x, y, seed + 5) > 0.975) s = 3.8;
        return s;
      };
    }
    case 'pebble': {
      const c = new Cells(w, h, 9, seed, false);
      return (x, y) => {
        c.query(x, y);
        if (c.f2 - c.f1 < 1.3) return 0.3;
        // окатыш: блик сверху-слева, тень снизу-справа
        const bev = (-c.dx * 0.6 - c.dy * 0.8) / 4.5;
        return 2 + (c.rnd - 0.5) * 1.3 + Math.max(-1.1, Math.min(1.3, bev));
      };
    }
    case 'crystal': {
      const c = new Cells(w, h, 17, seed, true);
      return (x, y) => {
        c.query(x, y);
        if (c.f2 - c.f1 < 1) return 0.2;
        const bev = (-c.dx * 0.5 - c.dy * 0.85) / 9;
        let s = 1.6 + (c.rnd - 0.5) * 1.2 + Math.max(-0.9, Math.min(1.1, bev));
        if (hash2(x, y, seed + 9) > 0.992) s = 4;
        return s;
      };
    }
    case 'granite': {
      const c = new Cells(w, h, 19, seed, true);
      return (x, y) => {
        c.query(x, y);
        if (c.f2 - c.f1 < 1.1) return 0.4;
        const bev = (-c.dx * 0.6 - c.dy * 0.8) / 10;
        let s = 2 + (c.rnd - 0.5) * 1.4 + Math.max(-1, Math.min(1.2, bev));
        // слоистость и крапины
        if ((((y + Math.floor(noise2(x / 14, y / 30, seed) * 9)) % 7) + 7) % 7 === 0) s -= 0.5;
        const sp = hash2(x, y, seed + 4);
        if (sp > 0.955) s += 1;
        else if (sp < 0.04) s -= 0.8;
        return s;
      };
    }
    case 'rock':
    default: {
      const c = new Cells(w, h, 13, seed, false);
      return (x, y) => {
        c.query(x, y);
        if (c.f2 - c.f1 < 1.2) return 0.3;
        const bev = (-c.dx * 0.6 - c.dy * 0.8) / 6.5;
        return 2 + (c.rnd - 0.5) * 1.5 + Math.max(-1.1, Math.min(1.3, bev)) + (noise2(x / 3, y / 3, seed) - 0.5) * 0.5;
      };
    }
  }
}

const tileCache = new Map<string, HTMLCanvasElement>();

function platformTile(zid: ZoneId, left: boolean, right: boolean): HTMLCanvasElement {
  const key = `${zid}|plat|${left ? 1 : 0}${right ? 1 : 0}`;
  let c = tileCache.get(key);
  if (c) return c;
  const z = ZONES[zid];
  const p = new Pix(TILE, TILE);
  if (zid === 'city' || zid === 'hisor') {
    // металлическая балка с заклёпками и раскосами
    p.rect(0, 0, TILE, 1, z.top[0]);
    p.rect(0, 1, TILE, 1, mix(z.rock[4], '#ffffff', 0.15));
    p.rect(0, 2, TILE, 2, z.rock[3]);
    for (let x = 0; x < TILE; x += 4) p.set(x + 1, 2, z.rock[0]);
    p.rect(0, 4, TILE, 1, z.rock[1]);
    p.rect(0, 5, TILE, 1, z.rock[0]);
    if (left) {
      p.line(1, 6, 6, 11, z.rock[2], 1);
      p.line(1, 7, 5, 11, z.rock[0], 1);
    }
    if (right) {
      p.line(14, 6, 9, 11, z.rock[2], 1);
      p.line(14, 7, 10, 11, z.rock[0], 1);
    }
  } else {
    // настил из досок: светлая кромка, щели, торцы, подпорки
    const wood = zid === 'pamir' ? ['#b0a090', '#84705c', '#5a4838', '#33261c'] : zid === 'caves' ? ['#8a6a58', '#644a40', '#40302c', '#22181a'] : ['#d09a5e', '#a06c3a', '#6a4220', '#3a2010'];
    p.rect(0, 0, TILE, 1, wood[0]!);
    p.rect(0, 1, TILE, 3, wood[1]!);
    p.rect(0, 4, TILE, 1, wood[2]!);
    p.rect(0, 5, TILE, 1, wood[3]!);
    for (let x = 5; x < TILE; x += 8) p.rect(x, 1, 1, 3, wood[2]!);
    p.set(2, 2, wood[2]!);
    p.set(10, 3, wood[0]!);
    if (left) {
      p.rect(0, 0, 1, 5, wood[2]!);
      p.rect(2, 6, 2, 5, wood[2]!);
      p.rect(2, 6, 1, 5, wood[1]!);
      p.line(4, 9, 7, 6, wood[2]!, 1);
    }
    if (right) {
      p.rect(15, 0, 1, 5, wood[2]!);
      p.rect(12, 6, 2, 5, wood[2]!);
      p.rect(12, 6, 1, 5, wood[1]!);
      p.line(11, 9, 8, 6, wood[2]!, 1);
    }
  }
  c = p.toCanvas();
  tileCache.set(key, c);
  return c;
}

function spikeTile(zid: ZoneId, dir: 'up' | 'down' | 'left' | 'right', v: number): HTMLCanvasElement {
  const key = `${zid}|spike|${dir}|${v}`;
  let c = tileCache.get(key);
  if (c) return c;
  const z = ZONES[zid];
  const p = new Pix(TILE, TILE);
  // материал шипов по зоне: кристалл, лёд, бронза, сталь
  const pal =
    zid === 'caves'
      ? ['#3a2a80', z.accent, '#e8dcff']
      : zid === 'pamir'
        ? ['#5a88c0', '#b8e0ff', '#ffffff']
        : zid === 'ruins' || zid === 'hisor'
          ? ['#6a4418', '#d8a04a', '#fff0b0']
          : zid === 'city'
            ? ['#4a4468', '#b8b0d8', '#ffffff']
            : ['#4a4a44', '#c8c8b8', '#ffffff'];
  for (let i = 0; i < 4; i++) {
    const bx = i * 4;
    const len = 9 + Math.floor(hash2(i, v, 31) * 4);
    for (let hh = 0; hh < len; hh++) {
      const half = Math.floor(((len - hh) / len) * 1.9);
      for (let dx = -half; dx <= half; dx++) {
        const px = bx + 2 + dx;
        const col = hh > len - 3 ? pal[2]! : dx < 0 || half === 0 ? pal[1]! : pal[0]!;
        if (dir === 'up') p.set(px, 15 - hh - 1, col);
        else if (dir === 'down') p.set(px, hh + 1, col);
        else if (dir === 'right') p.set(hh + 1, px, col);
        else p.set(15 - hh - 1, px, col);
      }
    }
  }
  if (dir === 'up') p.rect(0, 15, 16, 1, z.rock[1]);
  if (dir === 'down') p.rect(0, 0, 16, 1, z.rock[1]);
  if (dir === 'right') p.rect(0, 0, 1, 16, z.rock[1]);
  if (dir === 'left') p.rect(15, 0, 1, 16, z.rock[1]);
  p.outline('#07040c');
  c = p.toCanvas();
  tileCache.set(key, c);
  return c;
}

type C2 = CanvasRenderingContext2D;
const px = (c: C2, x: number, y: number, col: string, w = 1, h = 1): void => {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
};

/** Запечь слои комнаты: задний (стены-фон) и передний (твёрдая масса, платформы, шипы, декор). */
export function bakeRoom(map: Tilemap, zid: ZoneId, backMask: Uint8Array | null, seed: number, scenery: ScenePlan | null = null): RoomLayers {
  const z = ZONES[zid];
  const W = map.pw;
  const H = map.ph;
  const PW = W + PAD * 2;
  const PH = H + PAD * 2;
  const back = makeCanvas(W, H);
  const front = makeCanvas(W, H);
  const bc = back.getContext('2d')!;
  const fc = front.getContext('2d')!;
  const glows: RoomGlow[] = [];
  const solidish = (t: number): boolean => t === T.SOLID || t === T.BREAK || t === T.ICE || t === T.FAKE;
  const tileAt = (x: number, y: number): number => map.data[Math.max(0, Math.min(map.h - 1, y)) * map.w + Math.max(0, Math.min(map.w - 1, x))]!;
  // за краем комнаты тайлы продолжаются — края не обводятся
  const solidAt = (x: number, y: number): boolean => solidish(tileAt(x, y));
  const mseed = zid.length * 101 + 7;

  // ── маска твёрдого в пикселях (с полем в один тайл) и два поля расстояний ──
  const din = new Uint16Array(PW * PH); // для твёрдого: до воздуха
  const dout = new Uint16Array(PW * PH); // для воздуха: до твёрдого
  for (let ty = -1; ty <= map.h; ty++)
    for (let tx = -1; tx <= map.w; tx++) {
      const s = solidAt(tx, ty);
      const x0 = (tx + 1) * TILE;
      const y0 = (ty + 1) * TILE;
      for (let y = 0; y < TILE; y++) {
        const row = (y0 + y) * PW + x0;
        din.fill(s ? 60000 : 0, row, row + TILE);
        dout.fill(s ? 0 : 60000, row, row + TILE);
      }
    }
  chamfer(din, PW, PH);
  chamfer(dout, PW, PH);

  // ── палитры: тон × глубина ──
  const pal = z.rock.map(hexRgb);
  const lut = new Uint8Array(9 * 8 * 3);
  for (let t = 0; t < 9; t++) {
    const f = t / 2;
    const i0 = Math.min(3, Math.floor(f));
    const k = f - i0;
    for (let dpt = 0; dpt < 8; dpt++)
      for (let ch = 0; ch < 3; ch++) lut[(t * 8 + dpt) * 3 + ch] = (pal[i0]![ch]! * (1 - k) + pal[i0 + 1]![ch]! * k) * DK[dpt]!;
  }
  const tintRgb = hexRgb(z.darkTint);
  const blut = new Uint8Array(9 * 8 * 3);
  for (let t = 0; t < 9; t++) {
    const f = 0.6 + (t / 2) * 0.55;
    const i0 = Math.min(3, Math.floor(f));
    const k = f - i0;
    for (let ao = 0; ao < 8; ao++) {
      const br = (zid === 'caves' ? 0.34 : 0.2) + (zid === 'caves' ? 0.36 : 0.26) * (ao / 7);
      for (let ch = 0; ch < 3; ch++) blut[(t * 8 + ao) * 3 + ch] = (pal[i0]![ch]! * (1 - k) + pal[i0 + 1]![ch]! * k) * br + tintRgb[ch]! * 0.25;
    }
  }

  const tone = materialTone(z, W, H, mseed);
  const backTone = materialTone(z, W, H, mseed + 50);
  /** Глубина каймы задней породы вокруг твёрдого (px); 0 — зона без каймы. */
  const fringe = zid === 'caves' ? 46 : zid === 'varzob' || zid === 'lake' || zid === 'tugai' || zid === 'asht' ? 20 : zid === 'pamir' ? 22 : 0;
  const rough = z.material === 'rock' || z.material === 'pebble' || z.material === 'granite' || z.material === 'crystal';
  const fImg = fc.createImageData(W, H);
  const fd = fImg.data;
  const hasFake = map.data.includes(T.FAKE);
  const kImg = hasFake ? fc.createImageData(W, H) : null;
  const kd = kImg?.data;
  const bImg = bc.createImageData(W, H);
  const bd = bImg.data;

  for (let ty = 0; ty < map.h; ty++)
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.data[ty * map.w + tx]!;
      const sol = solidish(t);
      const isBack = !sol && backMask !== null && backMask[ty * map.w + tx] === 1;
      if (!sol && !isBack && fringe === 0) continue;
      const out = sol ? (t === T.FAKE && kd ? kd : fd) : bd;
      for (let yy = 0; yy < TILE; yy++) {
        const y = ty * TILE + yy;
        for (let xx = 0; xx < TILE; xx++) {
          const x = tx * TILE + xx;
          const pi = (y + PAD) * PW + x + PAD;
          const o = (y * W + x) * 4;
          if (!sol) {
            // задняя стена: тот же материал, но приглушённый; у твёрдого — тень
            const d = dout[pi]! / 3;
            if (!isBack) {
              // кайма породы за стенами и под сводами: неровная, тает в фон
              if (d > fringe * 1.4) continue;
              const fgy = dout[pi + PW]! - dout[pi - PW]!;
              const thr = fringe * (0.45 + 0.95 * noise2(x / 23, y / 23, seed + 40)) * (fgy < -2 ? 0.3 : 1);
              if (d > thr || (d > thr - 4 && BAYER[(y & 3) * 4 + (x & 3)]! / 16 > (thr - d) / 4)) continue;
            }
            let tn = backTone(x, y);
            tn = Math.max(0, Math.min(8, Math.round(tn * 2)));
            const aoF = Math.min(7, (d / 22) * 7 + BAYER[(y & 3) * 4 + (x & 3)]! / 16);
            const li = (tn * 8 + Math.floor(aoF)) * 3;
            out[o] = blut[li]!;
            out[o + 1] = blut[li + 1]!;
            out[o + 2] = blut[li + 2]!;
            out[o + 3] = 255;
            continue;
          }
          const d = din[pi]! / 3;
          const gx = din[pi + 1]! - din[pi - 1]!;
          const gy = din[pi + PW]! - din[pi - PW]!;
          // природный камень: кромка сбоку и снизу чуть выщерблена
          if (rough && d < 1.6 && gy <= 0 && hash2(x >> 1, y >> 1, seed + 3) > 0.62) continue;
          const dl = Math.min(7, Math.max(0, (d - 5) / 8) + BAYER[(y & 3) * 4 + (x & 3)]! / 16);
          const di = Math.floor(dl);
          let tn: number;
          if (di >= 7) tn = 1.5;
          else {
            tn = tone(x, y);
            if (d < 4.5) {
              // свет сверху-слева: верхние и левые грани светлее, нижние и правые — в тени
              const bev = Math.max(-1, Math.min(1, (0.6 * gx + 0.8 * gy) / 5));
              tn += bev * (1 - d / 4.5) * 1.5;
              if (d < 1.4) tn = bev > 0.25 ? tn + 0.7 : 0.2;
            }
          }
          const ti = Math.max(0, Math.min(8, Math.round(tn * 2)));
          const li = (ti * 8 + di) * 3;
          out[o] = lut[li]!;
          out[o + 1] = lut[li + 1]!;
          out[o + 2] = lut[li + 2]!;
          out[o + 3] = 255;
        }
      }
    }
  bc.putImageData(bImg, 0, 0);
  fc.putImageData(fImg, 0, 0);
  let fake: HTMLCanvasElement | null = null;
  if (kImg) {
    fake = makeCanvas(W, H);
    fake.getContext('2d')!.putImageData(kImg, 0, 0);
  }

  // глубина в пикселях в точке (для окон и декора)
  const depthAt = (x: number, y: number): number => din[(Math.max(-PAD, Math.min(H + PAD - 1, y)) + PAD) * PW + Math.max(-PAD, Math.min(W + PAD - 1, x)) + PAD]! / 3;
  const openAt = (x: number, y: number): number => dout[(Math.max(-PAD, Math.min(H + PAD - 1, y)) + PAD) * PW + Math.max(-PAD, Math.min(W + PAD - 1, x)) + PAD]! / 3;

  // ── окна домов в толще стен (город) ──
  if (z.material === 'brick') {
    const lit = ['#ffd27a', '#ffb060', '#7ad8ff', '#ff7ac0', '#c8a0ff'];
    for (let gy = 0; gy * 14 < H; gy++)
      for (let gx = 0; gx * 12 < W; gx++) {
        const x = gx * 12 + 3;
        const y = gy * 14 + 4;
        const h1 = hash2(gx, gy, seed + 21);
        if (h1 > 0.62) continue;
        const dmin = Math.min(depthAt(x - 1, y - 1), depthAt(x + 6, y - 1), depthAt(x - 1, y + 8), depthAt(x + 6, y + 8));
        const dmax = Math.max(depthAt(x + 2, y + 3), dmin);
        if (dmin < 5 || dmax > 46) continue;
        const k = Math.max(0.25, 1 - dmax / 60);
        const isLit = h1 < 0.13;
        px(fc, x - 1, y - 1, mix('#000000', z.rock[4], 0.75 * k), 7, 9);
        if (isLit) {
          const col = lit[Math.floor(hash2(gx, gy, seed + 22) * lit.length)]!;
          px(fc, x, y, mix('#000000', col, 0.85 * k), 5, 7);
          px(fc, x, y, mix('#000000', mix(col, '#ffffff', 0.5), 0.9 * k), 5, 1);
          px(fc, x + 2, y, mix('#000000', z.rock[1], k), 1, 7);
          if (hash2(gx, gy, seed + 23) > 0.5) px(fc, x, y + 4, mix('#000000', z.rock[1], k), 5, 1);
          glows.push({ x: x + 2.5, y: y + 3.5, r: 20, color: col, a: 0.26 * k, flicker: hash2(gx, gy, 5) > 0.85 ? 0.4 : 0 });
        } else {
          px(fc, x, y, mix('#000000', z.rock[0], 0.8), 5, 7);
          px(fc, x, y, mix('#000000', z.rock[3], 0.5 * k), 2, 1);
          px(fc, x + 2, y, mix('#000000', z.rock[2], 0.6 * k), 1, 7);
        }
        px(fc, x - 1, y + 8, mix('#000000', z.rock[4], k), 7, 1);
      }
  }

  // ── окна и ниши на задней стене ──
  if (backMask && (z.material === 'brick' || z.material === 'sandstone' || z.material === 'adobe')) {
    const isB = (tx: number, ty: number): boolean => tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && backMask[ty * map.w + tx] === 1 && !solidish(map.data[ty * map.w + tx]!);
    for (let ty = 1; ty < map.h - 2; ty += 3)
      for (let tx = 1 + ((ty / 3) & 1); tx < map.w - 1; tx += 4) {
        if (!(isB(tx, ty) && isB(tx, ty + 1) && isB(tx, ty - 1) && isB(tx - 1, ty) && isB(tx + 1, ty) && isB(tx, ty + 2))) continue;
        const h1 = hash2(tx, ty, seed + 31);
        if (h1 > 0.7) continue;
        const x = tx * TILE + 3;
        const y = ty * TILE + 2;
        if (z.material === 'brick') {
          // окно во двор: рама, переплёт, иногда свет
          px(bc, x - 1, y - 1, mix('#000000', z.rock[2], 0.6), 12, 16);
          const on = h1 < 0.2;
          const col = on ? (h1 < 0.1 ? '#ffb85a' : '#7ad8ff') : '#0a0618';
          px(bc, x, y, on ? mix('#000000', col, 0.75) : col, 10, 14);
          px(bc, x + 4, y, mix('#000000', z.rock[1], 0.7), 2, 14);
          px(bc, x, y + 6, mix('#000000', z.rock[1], 0.7), 10, 1);
          px(bc, x - 2, y + 15, mix('#000000', z.rock[3], 0.6), 14, 1);
          if (on) glows.push({ x: x + 5, y: y + 7, r: 30, color: col, a: 0.3, flicker: 0 });
        } else {
          // стрельчатая ниша
          const dk = mix('#000000', z.rock[0], 0.55);
          for (let i = 0; i < 14; i++) {
            const half = i < 5 ? Math.round(Math.sqrt(Math.max(0, 25 - (5 - i) * (5 - i)))) : 5;
            px(bc, x + 5 - half, y + i, dk, half * 2, 1);
          }
          px(bc, x - 1, y + 14, mix('#000000', z.rock[3], 0.5), 12, 1);
          if (h1 < 0.16) {
            // светильник в нише
            px(bc, x + 4, y + 10, '#ffb050', 2, 3);
            px(bc, x + 4, y + 9, '#fff0b0', 2, 1);
            glows.push({ x: x + 5, y: y + 10, r: 36, color: '#ffa040', a: 0.4, flicker: 0.25 });
          }
        }
      }
  }

  // ── средний план: деревья, фонари, колонны позади героя ──
  if (scenery) paintScenery(bc, scenery, glows);

  // ── кромки: трава, снег, карнизы; низ: корни, сосульки, натёки ──
  const top0 = z.top[0];
  const top1 = z.top[1];
  const top2 = z.top[2];
  for (let ty = 0; ty < map.h; ty++)
    for (let tx = 0; tx < map.w; tx++) {
      const t = map.data[ty * map.w + tx]!;
      const X = tx * TILE;
      const Y = ty * TILE;
      if (!solidish(t)) {
        if (t === T.ONEWAY) {
          const l = map.raw(tx - 1, ty, T.EMPTY) !== T.ONEWAY;
          const r = map.raw(tx + 1, ty, T.EMPTY) !== T.ONEWAY;
          fc.drawImage(platformTile(zid, l, r), X, Y);
        } else if (t === T.SPIKE) {
          let dir: 'up' | 'down' | 'left' | 'right' = 'up';
          if (solidAt(tx, ty + 1)) dir = 'up';
          else if (solidAt(tx, ty - 1)) dir = 'down';
          else if (solidAt(tx - 1, ty)) dir = 'right';
          else if (solidAt(tx + 1, ty)) dir = 'left';
          fc.drawImage(spikeTile(zid, dir, Math.floor(hash2(tx, ty, seed) * 3)), X, Y);
        }
        continue;
      }
      const dc = t === T.FAKE && fake ? fake.getContext('2d')! : fc;
      const above = ty > 0 ? map.data[(ty - 1) * map.w + tx]! : t;
      const below = ty < map.h - 1 ? map.data[(ty + 1) * map.w + tx]! : t;
      const openTop = ty > 0 && !solidish(above);
      const openBot = ty < map.h - 1 && !solidish(below);
      const openL = tx > 0 && !solidAt(tx - 1, ty);
      const openR = tx < map.w - 1 && !solidAt(tx + 1, ty);
      const wet = above === T.WATER || above === T.LAVA;
      if (t === T.ICE) {
        fc.fillStyle = 'rgba(150,215,255,0.5)';
        fc.fillRect(X, Y, TILE, TILE);
        px(fc, X + 2, Y + 1, '#e8f8ff', 5, 1);
        px(fc, X + 10, Y + 3, '#e8f8ff', 3, 1);
        px(fc, X + 4, Y + 9, 'rgba(232,248,255,0.5)', 1, 4);
        if (openTop) px(fc, X, Y, '#f4fcff', TILE, 1);
      }
      if (t === T.BREAK) {
        // волосяная трещина: стену можно разбить, но в глаза она не бросается — заметит тот, кто смотрит
        const P = new Pix(TILE, TILE);
        const v = hash2(tx, ty, seed + 77) < 0.5;
        if (v) {
          P.line(6, 3, 8, 7, z.rock[0]);
          P.line(8, 7, 7, 11, z.rock[0]);
        } else {
          P.line(9, 4, 7, 8, z.rock[0]);
          P.line(7, 8, 9, 12, z.rock[0]);
        }
        fc.globalAlpha = 0.55;
        fc.drawImage(P.toCanvas(), X, Y);
        fc.globalAlpha = 1;
      }
      if (openTop && t !== T.ICE) {
        for (let c = 0; c < TILE; c++) {
          const x = X + c;
          const h1 = hash2(x, ty, seed + 5);
          const h2 = hash2(x, ty, seed + 6);
          const n = noise2(x / 5, ty * 3.1, seed);
          switch (z.material) {
            case 'rock':
            case 'pebble': {
              if (wet) {
                // дно: ил и редкие водоросли
                px(dc, x, Y, mix(z.rock[2], z.water, 0.4), 1, 2);
                if (h1 > 0.86) px(dc, x, Y - 2 - Math.floor(h2 * 4), mix(top1, z.water, 0.3), 1, 2 + Math.floor(h2 * 4));
                break;
              }
              const th = 2 + Math.floor(n * 2.6);
              px(dc, x, Y, h1 > 0.35 ? top2 : top0);
              px(dc, x, Y + 1, top0, 1, th - 1);
              px(dc, x, Y + th, top1);
              if (h2 > 0.78) px(dc, x, Y + th + 1, top1, 1, 1 + Math.floor(h1 * 3));
              if (above === T.EMPTY) {
                if (h1 > 0.45) {
                  const bh = 1 + Math.floor(h2 * 3);
                  px(fc, x, Y - bh, top0, 1, bh);
                  if (bh > 1) px(fc, x, Y - bh, top2);
                }
                if (h1 > 0.972) {
                  // цветок
                  const fcol = h2 > 0.6 ? '#ffe9a8' : h2 > 0.3 ? '#ff8ab0' : '#b8a0ff';
                  px(fc, x, Y - 4, top1, 1, 4);
                  px(fc, x - 1, Y - 5, fcol, 3, 1);
                  px(fc, x, Y - 6, fcol, 1, 3);
                  px(fc, x, Y - 5, '#ffffff');
                }
              }
              break;
            }
            case 'granite': {
              if (wet) break;
              // снег: пухлая шапка
              const th = 3 + Math.floor(n * 3.4);
              const up = n > 0.55 ? 1 : 0;
              px(dc, x, Y - up, top2, 1, 2 + up);
              px(dc, x, Y + 2, top0, 1, th - 2);
              px(dc, x, Y + th, (x + ty) & 1 ? top1 : top0);
              px(dc, x, Y + th + 1, top1, 1, h2 > 0.7 ? 2 : 1);
              break;
            }
            case 'crystal': {
              px(dc, x, Y, h1 > 0.5 ? z.rock[4] : z.rock[3]);
              if (h1 > 0.9 && above === T.EMPTY) px(fc, x, Y - 1, top0);
              break;
            }
            case 'sandstone': {
              // плита пола и резной пояс под ней
              px(dc, x, Y, top2);
              px(dc, x, Y + 1, top0);
              px(dc, x, Y + 2, top1);
              px(dc, x, Y + 3, z.rock[0]);
              if (!openBot && (x >> 1) % 4 !== 3) {
                const m = (x >> 1) % 4;
                px(dc, x, Y + 5 + (m === 1 ? 2 : 0), top1, 1, m === 1 ? 1 : 3);
              }
              if (h1 > 0.93 && above === T.EMPTY) px(fc, x, Y - 1 - Math.floor(h2 * 3), '#8a9a4a', 1, 1 + Math.floor(h2 * 3));
              break;
            }
            case 'brick': {
              // парапет с неоновой кромкой
              px(dc, x, Y, top0);
              px(dc, x, Y + 1, top1);
              px(dc, x, Y + 2, z.rock[0]);
              px(dc, x, Y + 3, z.rock[4]);
              px(dc, x, Y + 4, z.rock[3]);
              break;
            }
            case 'adobe': {
              px(dc, x, Y, z.rock[4]);
              px(dc, x, Y + 1, mix(z.rock[4], top0, 0.35));
              px(dc, x, Y + 2, z.rock[1]);
              if (h1 > 0.95) px(dc, x, Y, top0);
              break;
            }
          }
        }
        // свесы травы и снега с краёв уступа
        if ((z.material === 'rock' || z.material === 'pebble' || z.material === 'granite') && !wet) {
          const hang = z.material === 'granite' ? top0 : top1;
          if (openL) {
            px(fc, X - 1, Y, top0, 1, 3);
            px(fc, X - 2, Y + 1, top0, 1, 2);
            px(fc, X - 1, Y + 3, hang, 1, 2 + Math.floor(hash2(tx, ty, seed + 8) * 4));
          }
          if (openR) {
            px(fc, X + TILE, Y, top0, 1, 3);
            px(fc, X + TILE + 1, Y + 1, top0, 1, 2);
            px(fc, X + TILE, Y + 3, hang, 1, 2 + Math.floor(hash2(tx, ty, seed + 9) * 4));
          }
        }
        // предметы на поверхности
        if (above === T.EMPTY) topDecor(fc, z, tx, ty, X, Y, seed, glows, solidAt);
        if (z.material === 'brick' && tx % 5 === 2) glows.push({ x: X + 8, y: Y + 1, r: 34, color: top0, a: 0.17, flicker: 0 });
      }
      if (openBot && below === T.EMPTY) {
        for (let c = 0; c < TILE; c++) {
          const x = X + c;
          const h1 = hash2(x, ty, seed + 15);
          const h2 = hash2(x, ty, seed + 16);
          const yb = Y + TILE;
          switch (z.material) {
            case 'rock':
            case 'pebble':
              // мох и висячие корни
              if (h1 > 0.6) px(fc, x, yb - 1, mix(top1, z.rock[1], 0.4), 1, 1 + (h2 > 0.6 ? 1 : 0));
              if (h1 > 0.93) {
                const len = 4 + Math.floor(h2 * 12);
                for (let k = 0; k < len; k++) px(fc, x + Math.round(Math.sin(k * 0.6 + h2 * 9) * 0.8), yb + k, k % 4 === 3 ? top0 : mix(top1, z.rock[1], 0.5));
              }
              break;
            case 'granite':
              // сосульки
              if (h1 > 0.8) {
                const len = 3 + Math.floor(h2 * 8);
                px(fc, x, yb, '#9ac8f0', 1, len);
                px(fc, x, yb, '#e8f6ff', 1, Math.max(1, len - 3));
                if (len > 6) px(fc, x + 1, yb, '#9ac8f0', 1, len - 4);
              }
              break;
            case 'crystal':
              // натёки
              if (h1 > 0.7) {
                const len = 2 + Math.floor(h2 * 8);
                px(fc, x, yb, z.rock[2], 1, len);
                if (len > 4) {
                  px(fc, x + 1, yb, z.rock[1], 1, len - 3);
                  px(fc, x, yb, z.rock[3], 1, 2);
                }
              }
              break;
            case 'brick':
              // потёки под карнизом и свисающие кабели
              if (h1 > 0.95) {
                const len = 4 + Math.floor(h2 * 9);
                px(fc, x, yb, z.rock[0], 1, len);
                px(fc, x - 1, yb + len, z.rock[1], 3, 2);
                if (h2 > 0.6) {
                  px(fc, x, yb + len + 1, '#ffd27a');
                  glows.push({ x: x + 0.5, y: yb + len + 2, r: 18, color: '#ffc060', a: 0.3, flicker: 0.2 });
                }
              }
              break;
            case 'sandstone':
            case 'adobe':
              if (h1 > 0.96) {
                const len = 3 + Math.floor(h2 * 7);
                for (let k = 0; k < len; k++) px(fc, x + Math.round(Math.sin(k * 0.8 + h2 * 5) * 0.7), yb + k, mix(z.rock[1], '#3a4a20', 0.4));
              }
              break;
          }
        }
      }
    }
  void openAt;
  return { back, front, fake, glows };
}

/** Предметы на верхних поверхностях: кристаллы, кондиционеры, антенны, зубцы, камни. */
function topDecor(c: C2, z: ZoneDef, tx: number, ty: number, X: number, Y: number, seed: number, glows: RoomGlow[], solidAt: (x: number, y: number) => boolean): void {
  const h = hash2(tx, ty, seed + 11);
  const h2 = hash2(tx, ty, seed + 12);
  switch (z.material) {
    case 'crystal':
      if (h < 0.16) {
        // друза: три кристалла разной высоты, светится
        const col = h2 > 0.7 ? z.accent2 : h2 > 0.35 ? z.accent : '#5ef0e0';
        const shard = (x: number, len: number, lean: number): void => {
          for (let k = 0; k < len; k++) {
            const w = k > len - 3 ? 1 : 2 + (len > 8 && k < 3 ? 1 : 0);
            const xx = x + Math.round((lean * k) / len);
            px(c, xx, Y - 1 - k, mix(col, '#000000', 0.25), w, 1);
            px(c, xx, Y - 1 - k, mix(col, '#ffffff', 0.45), 1, 1);
          }
          px(c, x + Math.round(lean), Y - 1 - len, '#ffffff');
        };
        shard(X + 6, 7 + Math.floor(h2 * 6), -1);
        shard(X + 9, 4 + Math.floor(h * 30), 2);
        shard(X + 3, 3 + Math.floor(h2 * 3), -2);
        glows.push({ x: X + 8, y: Y - 6, r: 44, color: col, a: 0.5, flicker: 0.12 });
      } else if (h > 0.9) {
        // светящийся грибок
        px(c, X + 7, Y - 3, '#3a2a5a', 1, 3);
        px(c, X + 5, Y - 5, '#5ef0e0', 5, 2);
        px(c, X + 6, Y - 6, '#b8fff4', 3, 1);
        glows.push({ x: X + 7.5, y: Y - 4, r: 24, color: '#5ef0e0', a: 0.4, flicker: 0.1 });
      }
      break;
    case 'brick':
      if (h < 0.1 && solidAt(tx + 1, ty)) {
        // кондиционер
        px(c, X + 2, Y - 8, '#6a6a88', 12, 8);
        px(c, X + 2, Y - 8, '#9a9ab8', 12, 1);
        px(c, X + 3, Y - 6, '#22222e', 7, 5);
        px(c, X + 4, Y - 5, '#3a3a4e', 5, 1);
        px(c, X + 4, Y - 3, '#3a3a4e', 5, 1);
        px(c, X + 11, Y - 6, '#3fe0d0', 1, 1);
      } else if (h > 0.9) {
        // антенна
        px(c, X + 8, Y - 14, '#4a4266', 1, 14);
        px(c, X + 5, Y - 11, '#4a4266', 7, 1);
        px(c, X + 6, Y - 8, '#4a4266', 5, 1);
        px(c, X + 8, Y - 15, '#ff3d8b');
        glows.push({ x: X + 8.5, y: Y - 14.5, r: 12, color: '#ff3d8b', a: 0.5, flicker: 0.6 });
      } else if (h > 0.82) {
        // вентиляционный грибок
        px(c, X + 6, Y - 4, '#4a4266', 4, 4);
        px(c, X + 4, Y - 6, '#6a6288', 8, 2);
        px(c, X + 4, Y - 6, '#8a82a8', 8, 1);
      }
      break;
    case 'adobe':
      if (h < 0.3) {
        // зубец стены
        px(c, X + 3, Y - 6, z.rock[3], 10, 6);
        px(c, X + 3, Y - 6, z.rock[4], 10, 1);
        px(c, X + 3, Y - 5, z.rock[4], 1, 5);
        px(c, X + 12, Y - 5, z.rock[1], 1, 5);
        px(c, X + 7, Y - 4, z.rock[1], 2, 3);
      }
      break;
    case 'sandstone':
      if (h < 0.07) {
        // осколок плиты
        px(c, X + 4, Y - 3, z.rock[3], 7, 3);
        px(c, X + 5, Y - 4, z.rock[4], 4, 1);
        px(c, X + 4, Y - 3, z.rock[4], 6, 1);
        px(c, X + 10, Y - 2, z.rock[1], 1, 2);
      }
      break;
    case 'granite':
      if (h < 0.08) {
        // заснеженный камень
        px(c, X + 4, Y - 4, z.rock[2], 8, 4);
        px(c, X + 5, Y - 5, z.rock[3], 6, 1);
        px(c, X + 4, Y - 6, '#ffffff', 7, 2);
        px(c, X + 5, Y - 7, '#ffffff', 4, 1);
        px(c, X + 11, Y - 3, z.rock[1], 1, 3);
      }
      break;
    case 'rock':
    case 'pebble':
      if (h < 0.07) {
        // валун во мху
        px(c, X + 3, Y - 4, z.rock[2], 9, 4);
        px(c, X + 4, Y - 6, z.rock[3], 7, 2);
        px(c, X + 5, Y - 7, z.rock[4], 4, 1);
        px(c, X + 4, Y - 6, z.top[1], 3, 1);
        px(c, X + 11, Y - 4, z.rock[1], 1, 4);
      } else if (h > 0.93) {
        // куст
        px(c, X + 4, Y - 5, z.top[1], 8, 5);
        px(c, X + 5, Y - 7, z.top[1], 6, 2);
        px(c, X + 5, Y - 6, z.top[0], 4, 3);
        px(c, X + 6, Y - 7, z.top[2], 2, 1);
        px(c, X + 9, Y - 4, z.top[0], 2, 2);
        if (h2 > 0.5) px(c, X + 7, Y - 5, '#ff8ab0');
      }
      break;
  }
}
