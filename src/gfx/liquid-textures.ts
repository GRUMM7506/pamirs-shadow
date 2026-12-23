/** Статические пиксели жидкости: небольшие обрезанные участки вместо холста на всю комнату. */
import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { isSolid, T, Tilemap } from '../engine/tilemap';

/** Максимум 256×256 пикселей: один временный RGBA-буфер переиспользуется для всех участков. */
export const LIQUID_CHUNK_TILES = 16;

export interface LiquidRect {
  x: number;
  y: number;
  w: number;
  h: number;
  water: boolean;
}

/** Only floor-mounted teeth directly below real water receive the wet finish. */
export function isSubmergedFloorSpike(map: Tilemap, x: number, y: number): boolean {
  return map.raw(x,y)===T.SPIKE && map.raw(x,y-1)===T.WATER && isSolid(map.raw(x,y+1,T.EMPTY));
}

/** The water bake gets a temporary visual copy; the gameplay map is never changed. */
export function submergedSpikeWater(map: Tilemap, enabled: boolean): Tilemap {
  if (!enabled) return map;
  let pixels: Uint8Array | undefined;
  for (let i = 0; i < map.data.length; i++) {
    if (map.data[i] !== T.SPIKE || !isSubmergedFloorSpike(map,i % map.w,Math.floor(i / map.w))) continue;
    pixels ??= map.data.slice();
    pixels[i] = T.WATER;
  }
  return pixels ? new Tilemap(map.w, map.h, pixels) : map;
}

/** Каждый непустой участок дополнительно обрезается до занятых тайлов. */
export function liquidRects(map: Tilemap): LiquidRect[] {
  const cols = Math.ceil(map.w / LIQUID_CHUNK_TILES);
  const bounds = new Map<number, { x0: number; y0: number; x1: number; y1: number; water: boolean }>();
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      const t = map.data[y * map.w + x];
      if (t !== T.WATER && t !== T.LAVA) continue;
      const key = Math.floor(y / LIQUID_CHUNK_TILES) * cols + Math.floor(x / LIQUID_CHUNK_TILES);
      const b = bounds.get(key);
      if (b) {
        b.x0 = Math.min(b.x0, x);
        b.y0 = Math.min(b.y0, y);
        b.x1 = Math.max(b.x1, x + 1);
        b.y1 = Math.max(b.y1, y + 1);
        b.water ||= t === T.WATER;
      } else bounds.set(key, { x0: x, y0: y, x1: x + 1, y1: y + 1, water: t === T.WATER });
    }
  }
  return [...bounds.values()].map((b) => ({
    x: b.x0 * TILE,
    y: b.y0 * TILE,
    w: (b.x1 - b.x0) * TILE,
    h: (b.y1 - b.y0) * TILE,
    water: b.water,
  }));
}

/**
 * Заполнить переиспользуемый буфер. Все расчёты идут в координатах комнаты: границы
 * участков не меняют глубину воды, рисунок лавы и цвет под затопленными навесами.
 */
export function paintLiquidPixels(
  map: Tilemap,
  tops: Int32Array,
  rect: LiquidRect,
  rgb: readonly [number, number, number],
  dark: readonly [number, number, number],
  pixels: Uint8ClampedArray,
  stride: number,
  back: boolean,
): void {
  if (stride < rect.w || pixels.length < stride * rect.h * 4) throw new Error('Маленький буфер жидкости');
  pixels.fill(0);
  const tx0 = rect.x / TILE;
  const ty0 = rect.y / TILE;
  const tx1 = (rect.x + rect.w) / TILE;
  const ty1 = (rect.y + rect.h) / TILE;
  for (let tx = tx0; tx < tx1; tx++) {
    let lavaTop = ty0;
    // Полоса лавы может начинаться выше текущего участка.
    while (
      lavaTop > 0 &&
      map.data[lavaTop * map.w + tx] === T.LAVA &&
      map.data[(lavaTop - 1) * map.w + tx] === T.LAVA
    )
      lavaTop--;
    for (let ty = ty0; ty < ty1; ty++) {
      const kind = map.data[ty * map.w + tx];
      if (kind !== T.WATER && kind !== T.LAVA) continue;
      if (kind === T.LAVA) {
        if (back) continue;
        if (ty > ty0 && map.data[(ty - 1) * map.w + tx] !== T.LAVA) lavaTop = ty;
      }
      const top = kind === T.WATER ? tops[ty * map.w + tx]! : lavaTop;
      for (let yy = 0; yy < TILE; yy++) {
        const y = ty * TILE + yy;
        const dep = Math.max(0, y - top * TILE);
        for (let xx = 0; xx < TILE; xx++) {
          const x = tx * TILE + xx;
          const o = ((y - rect.y) * stride + x - rect.x) * 4;
          if (kind === T.WATER) {
            const k = Math.min(1, dep / 150);
            pixels[o] = rgb[0] + (dark[0] - rgb[0]) * k;
            pixels[o + 1] = rgb[1] + (dark[1] - rgb[1]) * k;
            pixels[o + 2] = rgb[2] + (dark[2] - rgb[2]) * k;
            pixels[o + 3] = (back ? 0.62 + Math.min(0.3, dep / 200) : 0.4 + Math.min(0.42, dep / 190)) * 255;
          } else {
            const k = Math.min(1, dep / 60);
            const n = hash2(x >> 1, y >> 1, 7) * 18;
            pixels[o] = 255 - k * 60;
            pixels[o + 1] = 150 - k * 90 + n;
            pixels[o + 2] = 40 - k * 30;
            pixels[o + 3] = 255;
          }
        }
      }
    }
  }
}
