/** Игровые подсказки из реальных механизмов остаются при выключенных декоративных частицах. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Rng } from '../src/engine/rng';
import { Bubbles, HotSpring, Whisper } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { configureGraphics, defaultGraphics, type EffectLevel } from '../src/gfx/graphics';
import { HD } from '../src/gfx/hd';
import { Particles } from '../src/gfx/particles';

// Импорт механизмов подтягивает процедурные рамки; в node графика текстур уходит в sink.
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true,
    apply: () => sink,
    construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
});

const initialHd = { ...HD };
afterEach(() => {
  Object.assign(HD, initialHd);
  configureGraphics(0, defaultGraphics());
});

const cues = [
  { name: 'направленная искра Чуткого фитиля', make: () => new Whisper(4, 2, 1, 2, 'secret:fixture'), tick: 10, drag: 0.96 },
  { name: 'пузыри над ложным дном', make: () => new Bubbles(4, 4, 2), tick: 11, drag: 0.995 },
  { name: 'пар лечебного ключа', make: () => new HotSpring(4, 4, 2, 2), tick: 4, drag: 0.98 },
] as const;

describe('обязательные подсказки механизмов', () => {
  for (const cue of cues) it(`${cue.name}: уровни 0/1/2 сохраняют эмиссию, движение, рисунок и RNG`, () => {
    const results = ([0, 1, 2] as const).map((level: EffectLevel) => {
      Object.assign(HD, { s: 1, lite: false });
      configureGraphics(5, { ...defaultGraphics(), particles: level, weather: 0 });
      const parts = new Particles();
      const rng = new Rng(7319);
      const host = {
        parts, rng,
        save: { equipped: ['sense'], collected: [] },
        player: { cx: 32, cy: 32, y: 20, bottom: 40, inWater: false },
        hp: 5, maxHearts: 5,
      } as unknown as Play;
      const entity = cue.make();
      entity.t = cue.tick;
      entity.update(host);
      const alive = Array.from(parts.life, (life, index) => life > 0 ? index : -1).filter((i) => i >= 0);
      expect(alive).toHaveLength(1);
      const i = alive[0]!;
      expect(parts.drag[i]).toBeCloseTo(cue.drag, 6);
      const before = [parts.x[i], parts.y[i], parts.vx[i], parts.vy[i], parts.life[i], parts.kind[i]];
      for (let step = 0; step < 5; step++) parts.update();
      const draws: number[][] = [];
      const ctx = {
        imageSmoothingEnabled: false, globalAlpha: 1, globalCompositeOperation: 'source-over',
        fillStyle: '', strokeStyle: '', lineWidth: 1,
        fillRect: (...rect: number[]) => { draws.push(rect); },
        drawImage: (_image: CanvasImageSource, ...rect: number[]) => { draws.push(rect); },
      } as unknown as CanvasRenderingContext2D;
      parts.render(ctx, 0, 0, false);
      parts.render(ctx, 0, 0, true);
      expect(draws).toHaveLength(1);
      expect(ctx.globalAlpha).toBe(1);
      expect(ctx.globalCompositeOperation).toBe('source-over');
      return {
        before,
        after: [parts.x[i], parts.y[i], parts.vx[i], parts.vy[i], parts.life[i]],
        rngState: rng.state,
        nextRng: rng.next(),
        draws,
      };
    });
    expect(results[0]).toEqual(results[2]);
    expect(results[1]).toEqual(results[2]);
  });
});
