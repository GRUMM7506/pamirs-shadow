import { describe, expect, it, vi } from 'vitest';
import { drawTiledImage, reserveTiledImage, tiledImageBytes } from '../src/gfx/tiled-image';

const made = vi.hoisted(() => [] as { width: number; height: number }[]);
vi.mock('../src/gfx/canvas', () => ({
  makeCanvas(width: number, height: number) {
    const canvas = {
      width,
      height,
      getContext: () => ({ drawImage: () => undefined, imageSmoothingEnabled: false }),
    };
    made.push(canvas);
    return canvas;
  },
}));

type Draw = [HTMLCanvasElement, number, number, number, number, number, number, number, number];

function recorder(): { ctx: CanvasRenderingContext2D; draws: Draw[] } {
  const draws: Draw[] = [];
  const ctx = { drawImage: (...args: Draw) => draws.push(args) } as unknown as CanvasRenderingContext2D;
  return { ctx, draws };
}

const tile = (): HTMLCanvasElement => ({ width: 96, height: 96 }) as HTMLCanvasElement;

describe('Повторение CPU-текстуры без CanvasPattern', () => {
  it('рисует дробный прямоугольник одним вызовом, без внутренних швов, с отрицательной мировой фазой', () => {
    const { ctx, draws } = recorder();
    const image = tile();
    drawTiledImage(ctx, image, -13.25, 7.5, 173.75, 41.25, -8.3, -91.7, 62.4, 38.4);
    expect(draws).toHaveLength(1);
    const [source, sx, sy, sw, sh, ...dest] = draws[0]!;
    expect(dest).toEqual([-13.25, 7.5, 173.75, 41.25]);
    expect(sx).toBeCloseTo(88.3846153846, 9);
    expect(sy).toBeCloseTo(56, 9);
    expect(sw / 96).toBeCloseTo(173.75 / 62.4, 9);
    expect(sh / 96).toBeCloseTo(41.25 / 38.4, 9);
    expect(sx + sw).toBeLessThanOrEqual(source.width);
    expect(sy + sh).toBeLessThanOrEqual(source.height);
  });

  it('сохраняет фазу после целого числа периодов и возвращает тот же атлас', () => {
    const { ctx, draws } = recorder();
    const image = tile();
    drawTiledImage(ctx, image, 1.25, 7.5, 120, 16, -3.5, 5.25, 48, 38.4);
    drawTiledImage(ctx, image, 1.25, 7.5, 120, 16, -3.5 + 48 * 13, 5.25 - 38.4 * 9, 48, 38.4);
    expect(draws[1]![0]).toBe(draws[0]![0]);
    for (let i = 1; i < 9; i++) expect(draws[1]![i] as number).toBeCloseTo(draws[0]![i] as number, 9);
  });

  it('резервирует ограниченный backing один раз и учитывает его пиксельные байты', () => {
    const { ctx } = recorder();
    const image = tile();
    const before = made.length;
    reserveTiledImage(image, 15, 2);
    for (const width of [1, 47, 112, 320, 642])
      drawTiledImage(ctx, image, 0, 0, width, 16, -11, -7, 48, 38.4);
    expect(made.length - before).toBe(1);
    expect(tiledImageBytes(image)).toBe(96 * 15 * 96 * 2 * 4);
    expect(tiledImageBytes(tile())).toBe(0);
  });

  it('не трогает alpha, композицию и сглаживание принимающего ctx', () => {
    const { ctx, draws } = recorder();
    Object.assign(ctx, {
      globalAlpha: 0.04,
      globalCompositeOperation: 'lighter',
      imageSmoothingEnabled: false,
    });
    drawTiledImage(ctx, tile(), -48, 0, 96, 48, 0, 0, 48, 48);
    expect(draws[0]!.slice(1)).toEqual([0, 0, 192, 96, -48, 0, 96, 48]);
    expect(ctx.globalAlpha).toBe(0.04);
    expect(ctx.globalCompositeOperation).toBe('lighter');
    expect(ctx.imageSmoothingEnabled).toBe(false);
  });

  it('не рисует пустые и вырожденные размеры', () => {
    const { ctx, draws } = recorder();
    const image = tile();
    for (const invalid of [0, -1, NaN, Infinity]) {
      drawTiledImage(ctx, image, 0, 0, invalid, 10, 0, 0, 48, 48);
      drawTiledImage(ctx, image, 0, 0, 10, 10, 0, 0, invalid, 48);
    }
    drawTiledImage(ctx, image, 0, 0, 10, 10, NaN, 0, 48, 48);
    drawTiledImage(ctx, { width: 0, height: 0 } as HTMLCanvasElement, 0, 0, 10, 10, 0, 0, 48, 48);
    expect(draws).toHaveLength(0);
  });
});
