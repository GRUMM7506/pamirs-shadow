/**
 * Тайлсеты зон, генерируемые кодом, и авто-тайлинг.
 * Маска 4 соседей (N,E,S,W) + 4 внутренних угла + глубина + вариация ≈ 47-вариантный «блоб».
 */
import { TILE } from '../config';
import { hash2, noise2 } from '../engine/rng';
import { T, type Tilemap } from '../engine/tilemap';
import { ZONES, type ZoneDef, type ZoneId } from '../world/zones';
import { makeCanvas, mix } from './canvas';
import { Pix } from './pixels';

export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;

/** Маска открытых сторон: бит установлен, если сосед НЕ твёрдый. */
export function autotileMask(get: (x: number, y: number) => boolean, x: number, y: number): number {
  let m = 0;
  if (!get(x, y - 1)) m |= N;
  if (!get(x + 1, y)) m |= E;
  if (!get(x, y + 1)) m |= S;
  if (!get(x - 1, y)) m |= W;
  return m;
}

/** Внутренние углы: стороны твёрдые, а диагональ открыта. Биты: NE=1, SE=2, SW=4, NW=8. */
export function innerCorners(get: (x: number, y: number) => boolean, x: number, y: number): number {
  let m = 0;
  const n = get(x, y - 1);
  const e = get(x + 1, y);
  const s = get(x, y + 1);
  const w = get(x - 1, y);
  if (n && e && !get(x + 1, y - 1)) m |= 1;
  if (s && e && !get(x + 1, y + 1)) m |= 2;
  if (s && w && !get(x - 1, y + 1)) m |= 4;
  if (n && w && !get(x - 1, y - 1)) m |= 8;
  return m;
}

/** Номер тени материала 0..4 в пикселе тайла. */
function material(z: ZoneDef, x: number, y: number, v: number, seed: number): number {
  switch (z.material) {
    case 'brick': {
      const row = Math.floor(y / 4);
      const off = row % 2 ? 4 : 0;
      const bx = Math.floor((x + off) / 8);
      if (y % 4 === 3) return 0;
      if ((x + off) % 8 === 7) return 0;
      const t = hash2(bx + v * 7, row, seed);
      let s = t < 0.25 ? 1 : t > 0.85 ? 3 : 2;
      if (y % 4 === 0 && s < 3) s++;
      return s;
    }
    case 'sandstone': {
      const row = Math.floor(y / 8);
      const off = row % 2 ? 8 : 0;
      if (y % 8 === 7 || (x + off) % 16 === 15) return 1;
      const n = noise2((x + v * 16) / 3, y / 3, seed);
      let s = n > 0.72 ? 3 : n < 0.25 ? 1 : 2;
      if (y % 8 === 0) s = 3;
      if (v === 3 && y % 8 > 2 && y % 8 < 6 && Math.abs(((x + off) % 16) - 7) < 3) s = 0; // резьба
      return s;
    }
    case 'adobe': {
      const row = Math.floor(y / 8);
      const off = row % 2 ? 6 : 0;
      if (y % 8 === 7 || (x + off) % 12 === 11) return 0;
      const n = hash2(x + v * 16, y, seed);
      return n > 0.93 ? 4 : n > 0.6 ? 3 : 2;
    }
    case 'pebble': {
      const n = noise2((x + v * 16) / 4, y / 4, seed);
      const n2 = noise2((x + v * 16) / 4 + 9, y / 4 + 3, seed + 1);
      if (Math.abs(n - n2) < 0.06) return 0;
      return n > 0.6 ? 3 : n > 0.35 ? 2 : 1;
    }
    case 'crystal': {
      const n = noise2((x + v * 16) / 5, y / 5, seed);
      if (Math.abs(n - 0.5) < 0.04) return 0;
      if (hash2(x + v * 31, y, seed) > 0.985) return 4;
      return n > 0.62 ? 2 : 1;
    }
    case 'granite': {
      const n = noise2((x + v * 16) / 6, y / 4, seed);
      if (Math.abs(n - 0.45) < 0.035) return 0;
      const sp = hash2(x + v * 13, y, seed);
      if (sp > 0.95) return 4;
      if (sp < 0.04) return 1;
      return n > 0.6 ? 3 : 2;
    }
    case 'rock':
    default: {
      const n = noise2((x + v * 16) / 5, y / 5, seed);
      const c = noise2((x + v * 16) / 9 + 4, y / 9, seed + 7);
      if (Math.abs(c - 0.5) < 0.03) return 0;
      return n > 0.66 ? 3 : n > 0.33 ? 2 : 1;
    }
  }
}

const cache = new Map<string, HTMLCanvasElement>();

function solidTile(zid: ZoneId, mask: number, inner: number, v: number, depth: number, cracked: boolean): HTMLCanvasElement {
  const key = `${zid}|${mask}|${inner}|${v}|${depth}|${cracked ? 1 : 0}`;
  let c = cache.get(key);
  if (c) return c;
  const z = ZONES[zid];
  const p = new Pix(TILE, TILE);
  const seed = zid.length * 101 + 7;
  const dk = [1, 0.8, 0.58, 0.4, 0.27, 0.18][Math.min(5, depth)]!;
  const pal = z.rock.map((col) => mix('#000000', col, dk));
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) {
      const s = material(z, x, y, v, seed);
      p.set(x, y, pal[s]!);
    }
  // кромки
  if (mask & W) for (let y = 0; y < TILE; y++) {
    p.set(0, y, z.rock[0]);
    p.set(1, y, z.rock[3]);
  }
  if (mask & E) for (let y = 0; y < TILE; y++) {
    p.set(TILE - 1, y, z.rock[0]);
    p.set(TILE - 2, y, pal[1]!);
  }
  if (mask & S) for (let x = 0; x < TILE; x++) {
    p.set(x, TILE - 1, z.rock[0]);
    p.set(x, TILE - 2, pal[1]!);
  }
  if (mask & N) {
    for (let x = 0; x < TILE; x++) {
      const bump = hash2(x + v * 16, 1, seed) > 0.7 ? 1 : 0;
      if (z.material === 'brick') {
        p.set(x, 0, z.top[0]);
        p.set(x, 1, z.top[1]);
        p.set(x, 2, z.rock[0]);
        p.set(x, 3, z.rock[4]);
      } else {
        const depthTop = 3 + bump + (hash2(x, v, seed + 3) > 0.8 ? 1 : 0);
        for (let y = 0; y < depthTop; y++) p.set(x, y, y === 0 ? z.top[2] : y < depthTop - 1 ? z.top[0] : z.top[1]);
        // свисающие капли/травинки
        if (hash2(x + v * 7, 9, seed) > 0.82) p.set(x, depthTop, z.top[1]);
      }
    }
  }
  // скругление внешних углов
  const clear = (x: number, y: number): void => p.set(x, y, '#000000', 0);
  if (mask & N && mask & W) {
    clear(0, 0);
    clear(1, 0);
    clear(0, 1);
  }
  if (mask & N && mask & E) {
    clear(TILE - 1, 0);
    clear(TILE - 2, 0);
    clear(TILE - 1, 1);
  }
  if (mask & S && mask & W) {
    clear(0, TILE - 1);
    clear(1, TILE - 1);
    clear(0, TILE - 2);
  }
  if (mask & S && mask & E) {
    clear(TILE - 1, TILE - 1);
    clear(TILE - 2, TILE - 1);
    clear(TILE - 1, TILE - 2);
  }
  // внутренние углы
  if (inner & 1) p.set(TILE - 1, 0, z.rock[0]);
  if (inner & 2) p.set(TILE - 1, TILE - 1, z.rock[0]);
  if (inner & 4) p.set(0, TILE - 1, z.rock[0]);
  if (inner & 8) p.set(0, 0, z.rock[0]);
  if (cracked) {
    p.line(3, 2, 7, 7, z.rock[0]);
    p.line(7, 7, 5, 12, z.rock[0]);
    p.line(7, 7, 12, 9, z.rock[0]);
    p.line(12, 9, 13, 14, z.rock[0]);
    p.set(8, 7, z.accent);
  }
  c = p.toCanvas();
  cache.set(key, c);
  return c;
}

function backTile(zid: ZoneId, v: number, edgeTop: boolean): HTMLCanvasElement {
  const key = `${zid}|back|${v}|${edgeTop ? 1 : 0}`;
  let c = cache.get(key);
  if (c) return c;
  const z = ZONES[zid];
  const p = new Pix(TILE, TILE);
  const seed = 99 + zid.length;
  const pal = z.rock.map((col) => mix('#000000', col, 0.45));
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) {
      const s = material(z, x, y, v, seed);
      p.set(x, y, pal[Math.min(2, s)]!);
    }
  if (zid === 'city' && v === 2) {
    // окно
    p.rect(4, 4, 8, 7, '#0a0618');
    p.rect(5, 5, 6, 5, hash2(v, 3, 1) > 0.5 ? '#ffb85a' : '#3a2a5e');
    p.rect(7, 5, 1, 5, '#0a0618');
  }
  if (edgeTop) for (let x = 0; x < TILE; x++) p.set(x, 0, pal[0]!);
  c = p.toCanvas();
  cache.set(key, c);
  return c;
}

function platformTile(zid: ZoneId, left: boolean, right: boolean): HTMLCanvasElement {
  const key = `${zid}|plat|${left ? 1 : 0}${right ? 1 : 0}`;
  let c = cache.get(key);
  if (c) return c;
  const z = ZONES[zid];
  const p = new Pix(TILE, TILE);
  if (zid === 'city' || zid === 'hisor') {
    // металлическая решётка / балка
    p.rect(0, 0, TILE, 1, z.top[0]);
    p.rect(0, 1, TILE, 3, z.rock[3]);
    for (let x = 0; x < TILE; x += 4) p.set(x + 1, 2, z.rock[0]);
    p.rect(0, 4, TILE, 1, z.rock[0]);
    if (left) p.line(1, 5, 5, 9, z.rock[2], 1);
    if (right) p.line(14, 5, 10, 9, z.rock[2], 1);
  } else {
    // деревянные доски
    p.rect(0, 0, TILE, 4, '#8a5a32');
    p.rect(0, 0, TILE, 1, '#c08a52');
    p.rect(0, 4, TILE, 1, '#3a2010');
    for (let x = 3; x < TILE; x += 6) p.set(x, 2, '#5a3418');
    if (left) {
      p.rect(2, 5, 2, 4, '#5a3418');
    }
    if (right) {
      p.rect(12, 5, 2, 4, '#5a3418');
    }
  }
  c = p.toCanvas();
  cache.set(key, c);
  return c;
}

function spikeTile(zid: ZoneId, dir: 'up' | 'down' | 'left' | 'right'): HTMLCanvasElement {
  const key = `${zid}|spike|${dir}`;
  let c = cache.get(key);
  if (c) return c;
  const z = ZONES[zid];
  const p = new Pix(TILE, TILE);
  const light = zid === 'caves' ? z.accent : '#d8d0e0';
  for (let i = 0; i < 4; i++) {
    const bx = i * 4;
    for (let h = 0; h < 8; h++) {
      const half = Math.floor((8 - h) / 4);
      for (let dx = -half; dx <= half; dx++) {
        const px = bx + 2 + dx;
        const col = dx < 0 ? '#5a5068' : h > 5 ? '#ffffff' : light;
        if (dir === 'up') p.set(px, 15 - h - 2, col);
        else if (dir === 'down') p.set(px, h + 2, col);
        else if (dir === 'right') p.set(h + 2, px, col);
        else p.set(15 - h - 2, px, col);
      }
    }
  }
  // основание
  if (dir === 'up') p.rect(0, 14, 16, 2, z.rock[1]);
  if (dir === 'down') p.rect(0, 0, 16, 2, z.rock[1]);
  if (dir === 'right') p.rect(0, 0, 2, 16, z.rock[1]);
  if (dir === 'left') p.rect(14, 0, 2, 16, z.rock[1]);
  p.outline('#0a0612');
  c = p.toCanvas();
  cache.set(key, c);
  return c;
}

/** Декор на верхних поверхностях: трава, сосульки, кристаллы, мусор. */
function topDecor(p: CanvasRenderingContext2D, z: ZoneDef, px: number, py: number, h: number): void {
  const k = Math.floor(h * 6);
  p.fillStyle = z.top[0];
  switch (z.material) {
    case 'rock':
    case 'pebble':
      for (let i = 0; i < 4; i++) {
        const gx = px + ((h * 97 + i * 5) % 14) + 1;
        const gh = 1 + ((i + k) % 3);
        p.fillStyle = i % 2 ? z.top[0] : z.top[2];
        p.fillRect(gx, py - gh, 1, gh);
      }
      if (k === 0) {
        p.fillStyle = '#ffe9a8';
        p.fillRect(px + 6, py - 3, 1, 1);
        p.fillStyle = '#ff7aa0';
        p.fillRect(px + 9, py - 2, 1, 1);
      }
      break;
    case 'granite':
      p.fillStyle = '#ffffff';
      p.fillRect(px + 2, py - 1, 11, 1);
      if (k < 2) p.fillRect(px + 5, py - 2, 5, 1);
      break;
    case 'crystal':
      if (k < 2) {
        p.fillStyle = z.accent;
        p.fillRect(px + 6, py - 5, 2, 5);
        p.fillRect(px + 9, py - 3, 2, 3);
        p.fillStyle = '#ffffff';
        p.fillRect(px + 6, py - 5, 1, 2);
      }
      break;
    case 'sandstone':
      if (k === 0) {
        p.fillStyle = '#6a8a3a';
        p.fillRect(px + 4, py - 2, 1, 2);
        p.fillRect(px + 6, py - 3, 1, 3);
      }
      break;
    case 'brick':
      if (k === 0) {
        // кондиционер
        p.fillStyle = '#5a5a70';
        p.fillRect(px + 2, py - 7, 11, 7);
        p.fillStyle = '#2a2a38';
        p.fillRect(px + 3, py - 6, 6, 5);
        p.fillStyle = '#8a8aa0';
        p.fillRect(px + 2, py - 7, 11, 1);
      } else if (k === 1) {
        // антенна
        p.fillStyle = '#4a4060';
        p.fillRect(px + 8, py - 12, 1, 12);
        p.fillRect(px + 5, py - 10, 7, 1);
        p.fillStyle = '#ff3d8b';
        p.fillRect(px + 8, py - 13, 1, 1);
      }
      break;
    case 'adobe':
      if (k < 2) {
        // зубец
        p.fillStyle = z.rock[3];
        p.fillRect(px + 4, py - 5, 8, 5);
        p.fillStyle = z.rock[4];
        p.fillRect(px + 4, py - 5, 8, 1);
      }
      break;
  }
}

/** Карта «расстояния до воздуха» для затемнения толщи стен. */
function depthMap(map: Tilemap, solidAt: (x: number, y: number) => boolean): Uint8Array {
  const d = new Uint8Array(map.w * map.h).fill(9);
  for (let y = 0; y < map.h; y++)
    for (let x = 0; x < map.w; x++) {
      if (!solidAt(x, y)) {
        d[y * map.w + x] = 0;
        continue;
      }
      let best = 6;
      for (let r = 1; r <= 5 && best === 6; r++) {
        for (let j = -r; j <= r && best === 6; j++)
          for (let i = -r; i <= r; i++) {
            const xx = x + i;
            const yy = y + j;
            if (xx < 0 || yy < 0 || xx >= map.w || yy >= map.h) continue;
            if (!solidAt(xx, yy)) {
              best = r;
              break;
            }
          }
      }
      d[y * map.w + x] = best - 1;
    }
  return d;
}

export interface RoomLayers {
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** Фальшивые стены — отдельный слой поверх героя, тает при входе. */
  fake: HTMLCanvasElement | null;
}

/** Запечь слои комнаты: задний (стены-фон) и передний (твёрдые тайлы, платформы, шипы). */
export function bakeRoom(map: Tilemap, zid: ZoneId, backMask: Uint8Array | null, seed: number): RoomLayers {
  const z = ZONES[zid];
  const back = makeCanvas(map.pw, map.ph);
  const front = makeCanvas(map.pw, map.ph);
  const bc = back.getContext('2d')!;
  const fc = front.getContext('2d')!;
  const solidish = (t: number): boolean => t === T.SOLID || t === T.BREAK || t === T.ICE || t === T.FAKE;
  const solidAt = (x: number, y: number): boolean => {
    if (x < 0 || x >= map.w || y < 0 || y >= map.h) {
      // за краем — продолжаем соседний тайл, чтобы края комнаты не обводились
      const cx = Math.max(0, Math.min(map.w - 1, x));
      const cy = Math.max(0, Math.min(map.h - 1, y));
      return solidish(map.data[cy * map.w + cx]!);
    }
    return solidish(map.data[y * map.w + x]!);
  };
  const depth = depthMap(map, solidAt);
  let fake: HTMLCanvasElement | null = null;
  let fkc: CanvasRenderingContext2D | null = null;
  if (map.data.includes(T.FAKE)) {
    fake = makeCanvas(map.pw, map.ph);
    fkc = fake.getContext('2d')!;
  }
  // задний слой
  if (backMask) {
    for (let y = 0; y < map.h; y++)
      for (let x = 0; x < map.w; x++) {
        if (!backMask[y * map.w + x]) continue;
        const v = Math.floor(hash2(x, y, seed) * 4);
        const edgeTop = y > 0 && !backMask[(y - 1) * map.w + x] && !solidAt(x, y - 1);
        bc.drawImage(backTile(zid, v, edgeTop), x * TILE, y * TILE);
      }
  }
  for (let y = 0; y < map.h; y++)
    for (let x = 0; x < map.w; x++) {
      const t = map.data[y * map.w + x]!;
      const px = x * TILE;
      const py = y * TILE;
      if (solidish(t)) {
        const mask = autotileMask(solidAt, x, y);
        const inner = innerCorners(solidAt, x, y);
        const h = hash2(x, y, seed);
        const v = Math.floor(h * 4);
        const tile = solidTile(zid, mask, inner, v, depth[y * map.w + x]!, t === T.BREAK);
        if (t === T.ICE) {
          fc.drawImage(tile, px, py);
          fc.fillStyle = 'rgba(160,220,255,0.55)';
          fc.fillRect(px, py, TILE, TILE);
          fc.fillStyle = '#e8f8ff';
          fc.fillRect(px + 2, py + 1, 5, 1);
          fc.fillRect(px + 10, py + 3, 3, 1);
        } else (t === T.FAKE && fkc ? fkc : fc).drawImage(tile, px, py);
        if (mask & N && y > 0 && map.data[(y - 1) * map.w + x] === T.EMPTY && hash2(x, y, seed + 5) > 0.55) {
          topDecor(fc, z, px, py, hash2(x, y, seed + 11));
        }
      } else if (t === T.ONEWAY) {
        const l = map.raw(x - 1, y, T.EMPTY) !== T.ONEWAY;
        const r = map.raw(x + 1, y, T.EMPTY) !== T.ONEWAY;
        fc.drawImage(platformTile(zid, l, r), px, py);
      } else if (t === T.SPIKE) {
        let dir: 'up' | 'down' | 'left' | 'right' = 'up';
        if (solidAt(x, y + 1)) dir = 'up';
        else if (solidAt(x, y - 1)) dir = 'down';
        else if (solidAt(x - 1, y)) dir = 'right';
        else if (solidAt(x + 1, y)) dir = 'left';
        fc.drawImage(spikeTile(zid, dir), px, py);
      }
    }
  return { back, front, fake };
}
