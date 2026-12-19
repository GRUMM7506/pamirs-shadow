import { describe, expect, it } from 'vitest';
import { Ribbon } from '../src/gfx/cloth';

type Point = [number, number];
function drawing() {
  let path: Point[] = [];
  const fills: { path: Point[]; color: string }[] = [];
  const strokes: { path: Point[]; alpha: number }[] = [];
  const canvas = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    beginPath() { path = []; },
    closePath() {},
    moveTo(x: number, y: number) { path.push([x, y]); },
    lineTo(x: number, y: number) { path.push([x, y]); },
    quadraticCurveTo(x: number, y: number, endX: number, endY: number) { path.push([x, y], [endX, endY]); },
    fill() { fills.push({ path, color: canvas.fillStyle }); },
    stroke() { strokes.push({ path, alpha: canvas.globalAlpha }); },
  };
  return { canvas, context: canvas as unknown as CanvasRenderingContext2D, fills, strokes };
}

const palette = ['#e43c73', '#92264e', '#0b0615', '#f6c277'] as const;
function render(ribbon: Ribbon, back: number, x = 0, y = 0, a = 1, floor = Infinity) {
  const draw = drawing();
  ribbon.render(draw.context, x, y, back, a, floor, ...palette);
  return draw;
}

function advance(ribbon: Ribbon, back: number, vx: number, vy: number, wind = 0, inWater = false, ticks = 24) {
  for (let i = 0; i < ticks; i++) ribbon.update(back, vx, vy, wind, inWater);
}

function bounds(path: Point[]) {
  return {
    left: Math.min(...path.map(([x]) => x)),
    right: Math.max(...path.map(([x]) => x)),
    top: Math.min(...path.map(([, y]) => y)),
    bottom: Math.max(...path.map(([, y]) => y)),
  };
}

describe('courier scarf', () => {
  it('settles as a loose, short drape and extends into a bounded tail on a dash', () => {
    const ribbon = new Ribbon();
    advance(ribbon, -1, 0, 0);
    const rest = bounds(render(ribbon, -1).fills[0]!.path);
    expect(rest.left).toBeLessThan(-6);
    expect(rest.bottom).toBeGreaterThan(7);
    advance(ribbon, -1, 5.6, 0, -0.7);
    const dash = bounds(render(ribbon, -1).fills[0]!.path);
    expect(dash.left).toBeLessThan(rest.left - 1);
    expect(dash.left).toBeGreaterThan(-13);
    expect(dash.bottom).toBeLessThan(rest.bottom - 4);
    expect(dash.right).toBeLessThan(1);
  });

  it('tucks on a snap turn and unfolds entirely on the new rear side', () => {
    const ribbon = new Ribbon();
    advance(ribbon, -1, 5.6, 0);
    advance(ribbon, 1, 5.6, 0, 0, false, 1);
    for (const a of [0, 0.5, 1]) {
      const tucked = bounds(render(ribbon, 1, 0, 0, a).fills[0]!.path);
      expect(tucked.left).toBeGreaterThan(-1);
      expect(tucked.right).toBeLessThan(2.5);
    }
    advance(ribbon, 1, -5.6, 0);
    const rear = bounds(render(ribbon, 1).fills[0]!.path);
    expect(rear.right).toBeGreaterThan(10);
    expect(rear.left).toBeGreaterThan(-1);
  });

  it('follows the current pose, not any position occupied in the previous room', () => {
    const ribbon = new Ribbon();
    advance(ribbon, -1, 2.3, -4);
    const before = render(ribbon, -1, 60, 80, 0.33).fills[0]!.path;
    const after = render(ribbon, -1, 5020, 2060, 0.33).fills[0]!.path;
    expect(after).toHaveLength(before.length);
    for (let i = 0; i < before.length; i++) {
      expect(after[i]![0] - before[i]![0]).toBeCloseTo(4960, 2);
      expect(after[i]![1] - before[i]![1]).toBeCloseTo(1980, 2);
    }
  });

  it('sways with jumping and falling without whipping above the head', () => {
    const ribbon = new Ribbon();
    advance(ribbon, 1, -2.3, -6);
    const jumping = bounds(render(ribbon, 1).fills[0]!.path);
    advance(ribbon, 1, -2.3, 10);
    const falling = bounds(render(ribbon, 1).fills[0]!.path);
    expect(jumping.bottom).toBeGreaterThan(falling.bottom + 4);
    expect(falling.top).toBeGreaterThan(-4);
    advance(ribbon, 1, 0, 0);
    const sitting = bounds(render(ribbon, 1, 0, 0, 1, 4).fills[0]!.path);
    expect(sitting.bottom).toBeLessThan(6);
  });

  it('uses the skin palette, one woven stripe, and a shaded silhouette through fog', () => {
    const ribbon = new Ribbon();
    const d = drawing();
    d.canvas.globalAlpha = 0.5;
    ribbon.render(d.context, 0, 0, -1, 1, Infinity, ...palette);
    expect(d.fills.map((f) => f.color)).toEqual([palette[2], palette[0], palette[1]]);
    expect(d.strokes).toHaveLength(1);
    expect(d.strokes[0]!.alpha).toBeCloseTo(0.33);
    expect(d.canvas.globalAlpha).toBe(0.5);
    ribbon.renderLift(d.context, palette[0], palette[1]);
    expect(d.fills[3]).toEqual(d.fills[1]);
    expect(d.fills[4]).toEqual(d.fills[2]);
    expect(d.strokes).toHaveLength(1);
  });
});
