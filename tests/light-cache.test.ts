import { afterEach, describe, expect, it, vi } from 'vitest';
import { HD } from '../src/gfx/hd';
import { drawGlow } from '../src/gfx/light';
import { renderCacheSnapshot } from '../src/gfx/resource-cache';

const made = vi.hoisted(() => [] as { width: number; height: number }[]);
vi.mock('../src/gfx/canvas', async (importOriginal) => {
  const original = await importOriginal<typeof import('../src/gfx/canvas')>();
  return {
    ...original,
    makeCanvas: (width: number, height: number) => {
      const canvas = {
        width,
        height,
        getContext: () => ({
          createRadialGradient: () => ({ addColorStop: () => undefined }),
          fillRect: () => undefined,
        }),
      };
      made.push(canvas);
      return canvas;
    },
  };
});

const originalScale = HD.s;
afterEach(() => {
  HD.s = originalScale;
});

describe('Ореолы света на высоком разрешении', () => {
  it('сохраняет радиус, повторно использует большой градиент и возвращает состояние сглаживания', () => {
    HD.s = 4;
    const draws: {
      image: { width: number; height: number };
      x: number;
      y: number;
      w: number;
      h: number;
      smooth: boolean;
    }[] = [];
    const ctx = {
      imageSmoothingEnabled: false,
      drawImage(image: { width: number; height: number }, x: number, y: number, w: number, h: number) {
        draws.push({ image, x, y, w, h, smooth: ctx.imageSmoothingEnabled });
      },
    } as unknown as CanvasRenderingContext2D;
    const before = made.length;
    drawGlow(ctx, '#f0e6a0', 300, 300, 300);
    drawGlow(ctx, '#f0e6a0', 300, 300, 301);
    expect(made.length - before).toBe(1);
    expect(draws[0]).toMatchObject({ x: 0, y: 0, w: 600, h: 600, smooth: true });
    expect(draws[0].image.width).toBeLessThanOrEqual(1024);
    expect(draws[1].image).toBe(draws[0].image);
    expect(ctx.imageSmoothingEnabled).toBe(false);
  });

  it('много цветов не переполняют бюджет и не стирают уже переданный в drawImage холст', () => {
    HD.s = 4;
    const sources: { width: number; height: number }[] = [];
    const ctx = {
      imageSmoothingEnabled: false,
      drawImage(image: { width: number; height: number }) {
        sources.push(image);
      },
    } as unknown as CanvasRenderingContext2D;
    for (let i = 0; i < 20; i++) drawGlow(ctx, '#' + (0x102030 + i).toString(16), 0, 0, 300);
    const cache = renderCacheSnapshot().caches.find((entry) => entry.name === 'light-sprites')!;
    expect(cache.bytes).toBeLessThanOrEqual(cache.budgetBytes);
    expect(cache.evictions).toBeGreaterThan(0);
    expect(cache.rejected).toBe(0);
    expect(sources[0]).toMatchObject({ width: 1024, height: 1024 });
    expect(sources[sources.length - 1]).toMatchObject({ width: 1024, height: 1024 });
  });
});
