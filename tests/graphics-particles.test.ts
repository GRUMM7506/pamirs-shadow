import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Rng } from '../src/engine/rng';
import { configureGraphics, defaultGraphics, type EffectLevel } from '../src/gfx/graphics';
import { HD } from '../src/gfx/hd';
import { Particles, PK } from '../src/gfx/particles';

const initialHd = { ...HD };

beforeEach(() => {
  Object.assign(HD, { s: 1, lite: false });
  quality(2, 2);
});
afterEach(() => {
  Object.assign(HD, initialHd);
  configureGraphics(0, defaultGraphics());
});

function quality(particles: EffectLevel, weather: EffectLevel): void {
  configureGraphics(5, { ...defaultGraphics(), particles, weather });
}

function active(pool: Particles): number[] {
  return Array.from(pool.life, (life, index) => life > 0 ? index : -1).filter((index) => index >= 0);
}

/** Достаточно реальных вызовов Canvas2D для квадратов, полос и пакетного дождя. */
function canvas() {
  const squares: number[][] = [];
  const rain: number[][] = [];
  let strokes = 0;
  const ctx = {
    imageSmoothingEnabled: false, globalAlpha: 1, globalCompositeOperation: 'source-over',
    fillStyle: '', strokeStyle: '', lineWidth: 1,
    fillRect: (...rect: number[]) => squares.push(rect),
    beginPath: () => {},
    moveTo: (...point: number[]) => rain.push(point),
    lineTo: () => {},
    stroke: () => { strokes++; },
  } as unknown as CanvasRenderingContext2D;
  return { ctx, squares, rain, strokes: () => strokes };
}

describe('качество частиц сохраняет игровую случайность и подсказки', () => {
  it('разная плотность одного взрыва оставляет RNG в одном состоянии', () => {
    const results = [2, 1, 0].map((level) => {
      quality(level as EffectLevel, 2);
      const rng = new Rng(5419);
      const pool = new Particles();
      pool.burst(40, 50, 20, '#ffffff', 3, rng);
      const indices = active(pool);
      return {
        indices,
        motion: indices.map((i) => [pool.vx[i], pool.vy[i], pool.life[i]]),
        state: rng.state,
        following: Array.from({ length: 8 }, () => rng.next()),
      };
    });
    expect(results.map((result) => result.indices.length)).toEqual([20, 10, 0]);
    expect(results[1]!.motion).toEqual(results[0]!.motion.filter((_motion, index) => index % 2 === 0));
    expect(results.map((result) => result.state)).toEqual(Array(3).fill(results[0]!.state));
    expect(results[1]!.following).toEqual(results[0]!.following);
    expect(results[2]!.following).toEqual(results[0]!.following);
  });

  it('погода и искры независимы, обязательная подсказка ветра остаётся при обоих нулях', () => {
    for (const [particles, weather, expected] of [
      [0, 2, [20, 30]], [2, 0, [10, 30]], [0, 0, [30]],
    ] as const) {
      quality(particles, weather);
      const pool = new Particles();
      pool.spawn(10, 10, 0, 0, 60, '#ffffff');
      pool.channel = 1;
      pool.spawn(20, 10, 0, 0, 60, '#ffffff');
      pool.spawn(30, 10, 1, 0, 60, '#ffffff', 1, 0, PK.STREAK, 1, 2);
      expect(active(pool).map((i) => pool.x[i])).toEqual(expected);
      pool.update();
      expect(active(pool).map((i) => pool.x[i])).toContain(31);
    }
  });

  it('уже летящие частицы сразу скрываются и возвращаются без пересоздания', () => {
    const pool = new Particles();
    for (let i = 0; i < 4; i++) pool.spawn(20 + i, 30, 0, 0, 60, '#ffffff');
    pool.channel = 1;
    for (let i = 0; i < 4; i++) pool.spawn(40 + i, 30, 0, 0, 60, '#ffffff');
    const before = Array.from(pool.life);
    for (const [particles, weather, expected] of [
      [2, 2, [20, 21, 22, 23, 40, 41, 42, 43]],
      [1, 0, [20, 22]], [0, 1, [40, 42]], [0, 0, []],
      [2, 2, [20, 21, 22, 23, 40, 41, 42, 43]],
    ] as const) {
      quality(particles, weather);
      const target = canvas();
      pool.render(target.ctx, 0, 0, false);
      expect(target.squares.map((rect) => rect[0])).toEqual(expected);
      expect(Array.from(pool.life)).toEqual(before);
    }
  });

  it('пакетный дождь подчиняется погоде, а не общему количеству частиц', () => {
    const pool = new Particles();
    pool.channel = 1;
    for (let i = 0; i < 4; i++) pool.spawn(50 + i, 40, 0, 3, 50, '#ffffff', 1, 0, PK.RAIN);
    for (const [weather, expected] of [[2, [50, 51, 52, 53]], [1, [50, 52]], [0, []]] as const) {
      quality(0, weather);
      const target = canvas();
      pool.render(target.ctx, 0, 0, false);
      expect(target.rain.map((point) => point[0])).toEqual(expected);
      expect(target.strokes()).toBe(expected.length > 0 ? 1 : 0);
      expect(target.ctx.globalAlpha).toBe(1);
      expect(target.ctx.globalCompositeOperation).toBe('source-over');
    }
  });
});
