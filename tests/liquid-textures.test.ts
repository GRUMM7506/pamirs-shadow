import { describe, expect, it } from 'vitest';
import { TILE } from '../src/config';
import { T, Tilemap } from '../src/engine/tilemap';
import { LIQUID_CHUNK_TILES, liquidRects, paintLiquidPixels } from '../src/gfx/liquid-textures';
import { waterTops } from '../src/gfx/water';

const rgb = [70, 140, 190] as const;
const dark = [10, 20, 30] as const;

describe('Обрезанные текстуры жидкости', () => {
  it('не выделяет прямоугольники в сухой комнате', () => {
    expect(liquidRects(new Tilemap(80, 60))).toEqual([]);
  });

  it('маленький водоём занимает только свои тайлы, не размер всей комнаты', () => {
    const map = new Tilemap(100, 80);
    for (let y = 11; y < 14; y++) for (let x = 7; x < 9; x++) map.set(x, y, T.WATER);
    expect(liquidRects(map)).toEqual([{ x: 7 * TILE, y: 11 * TILE, w: 2 * TILE, h: 3 * TILE, water: true }]);
  });

  it('пересечение четырёх участков не дублирует пиксели и соблюдает максимальный размер', () => {
    const map = new Tilemap(40, 40);
    for (let y = 15; y <= 16; y++) for (let x = 15; x <= 16; x++) map.set(x, y, T.WATER);
    const rects = liquidRects(map);
    expect(rects).toHaveLength(4);
    expect(rects.reduce((n, r) => n + r.w * r.h, 0)).toBe(4 * TILE * TILE);
    for (const r of rects) {
      expect(r.w).toBeLessThanOrEqual(LIQUID_CHUNK_TILES * TILE);
      expect(r.h).toBeLessThanOrEqual(LIQUID_CHUNK_TILES * TILE);
    }
  });

  it('не создаёт подложку для чистой лавы и очищает переиспользуемый буфер', () => {
    const map = new Tilemap(4, 4);
    map.set(0, 1, T.WATER);
    map.set(2, 1, T.LAVA);
    const rect = liquidRects(map)[0]!;
    const pixels = new Uint8ClampedArray(rect.w * rect.h * 4).fill(123);
    paintLiquidPixels(map, waterTops(map), rect, rgb, dark, pixels, rect.w, true);
    expect(pixels[3]).toBe(158);
    expect(pixels[2 * TILE * 4 + 3]).toBe(0);
    expect(pixels[TILE * 4 + 3]).toBe(0);
    map.set(0, 1, T.EMPTY);
    expect(liquidRects(map)[0]!.water).toBe(false);
  });

  it('продолжает глубину лавы через границу участков', () => {
    const map = new Tilemap(4, 36);
    for (let y = 14; y < 19; y++) map.set(1, y, T.LAVA);
    const rect = liquidRects(map).find((r) => r.y === 16 * TILE)!;
    const pixels = new Uint8ClampedArray(rect.w * rect.h * 4);
    paintLiquidPixels(map, waterTops(map), rect, rgb, dark, pixels, rect.w, false);
    // Первая строка второго участка уже на глубине 32 px, не начало новой лавы.
    expect(pixels[0]).toBe(223);
    expect(pixels[3]).toBe(255);
  });

  it('под островом и на границе участков вода сохраняет глубину своего водоёма', () => {
    const map = new Tilemap(20, 24);
    for (let y = 10; y < 22; y++) for (let x = 10; x < 19; x++) map.set(x, y, T.WATER);
    map.set(16, 10, T.SOLID);
    map.set(16, 11, T.SOLID);
    const tops = waterTops(map);
    expect(tops[16 * map.w + 16]).toBe(10);
    const rect = liquidRects(map).find((r) => r.x === 16 * TILE && r.y === 16 * TILE)!;
    const pixels = new Uint8ClampedArray(rect.w * rect.h * 4);
    paintLiquidPixels(map, tops, rect, rgb, dark, pixels, rect.w, false);
    expect([...pixels.slice(0, 4)]).toEqual([32, 63, 88, 209]);
  });
});
