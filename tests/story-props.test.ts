import { expect, test, vi } from 'vitest';
import { drawStoryProp, type StoryProp } from '../src/gfx/story-props';

vi.mock('../src/gfx/canvas', async (original) => {
  const canvas = await original<typeof import('../src/gfx/canvas')>();
  return {
    ...canvas,
    makeCanvas: (width: number, height: number) => ({
      width, height,
      getContext: () => ({
        createImageData: () => ({ data: new Uint8ClampedArray(width * height * 4) }),
        putImageData: () => undefined,
      }),
    }),
  };
});

test('Lake and Pamir props keep separate art in the shared cache', () => {
  const drawImage = vi.fn();
  const ctx = { drawImage } as unknown as CanvasRenderingContext2D;
  const draw = (kind: StoryProp, state: number) => {
    drawStoryProp(ctx, kind, 80, 110, state);
    return drawImage.mock.lastCall![0];
  };
  const lake = ['diverStation', 'signalBell', 'diveLines', 'drownedKitchen'] as const;
  const pamir = ['rescueDrum', 'rescueSled', 'shelterStove', 'shelterGuard'] as const;
  const rendered = new Map<string, HTMLCanvasElement>();
  for (const state of [0, 1]) {
    const order = state === 0 ? [...lake, ...pamir] : [...pamir, ...lake];
    for (const kind of order) rendered.set(`${kind}:${state}`, draw(kind, state));
    for (const kind of order.reverse()) expect(draw(kind, state)).toBe(rendered.get(`${kind}:${state}`));
  }
  expect(new Set(rendered.values()).size).toBe(16);
});
