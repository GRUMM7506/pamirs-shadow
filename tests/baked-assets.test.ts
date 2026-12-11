import { describe, expect, it } from 'vitest';
import { readBakedManifest, type BakedManifest } from '../src/gfx/baked-format';

function fixture(): BakedManifest {
  const f = { x: 0, y: 0, w: 8, h: 8, ax: 4, ay: 8, fx: 9, fy: 0, wx: 18, wy: 0 };
  return {
    format: 1, revision: 'test-revision',
    atlas: { file: 'atlas-abc123.png', width: 128, height: 64, bytes: 100 },
    tint: { file: 'tint-def456.png', width: 64, height: 32, bytes: 80 },
    frames: [['ui_heart', { ...f }], ['chirog0', { ...f }], ['hero_idle0', { ...f }]],
    animations: [['hero_idle', { frames: ['hero_idle0'], durs: [10], loop: true }], ['hero_run', { frames: ['hero_idle0'], durs: [4], loop: true }]],
    hero: {
      frames: [['hero_idle0', { nx: 0, ny: -6, lamp: 1, lx: 2, ly: -4, hx: 4, hy: -3 }]],
      animations: ['hero_idle', 'hero_run'], tintHeight: 9,
      positions: [['hero_idle0', { x: 0, y: 0 }]], scarf: { color: '#ff0000', shade: '#550000', accent: '#ffaaaa' },
    },
  };
}

describe('запечённые спрайты: манифест проверяется до установки атласа', () => {
  it('сохраняет анимации, точки привязки и соответствие кадров послеобразам', () => {
    const data = fixture();
    const parsed = readBakedManifest(JSON.parse(JSON.stringify(data)), 'test-revision');
    expect(parsed).toEqual(data);
  });

  it('отклоняет несовместимую версию, источник и пути за пределами пакета', () => {
    for (const bad of [
      { ...fixture(), format: 2 },
      { ...fixture(), revision: 'old-code' },
      { ...fixture(), atlas: { ...fixture().atlas, file: '../elsewhere.png' } },
      { ...fixture(), atlas: { ...fixture().atlas, width: 65536 } },
    ]) expect(() => readBakedManifest(bad, 'test-revision')).toThrow();
  });

  it('не допускает кадры за краем PNG, включая белую зеркальную копию', () => {
    const data = fixture();
    data.frames[0]![1].wx = 116;
    expect(() => readBakedManifest(data, 'test-revision')).toThrow();
    data.frames[0]![1].wx = 18;
    data.frames[0]![1].y = 63;
    expect(() => readBakedManifest(data, 'test-revision')).toThrow();
  });

  it('не принимает дубликаты, отсутствующие кадры анимаций и некорректные длительности', () => {
    const duplicate = fixture();
    duplicate.frames.push(duplicate.frames[0]!);
    expect(() => readBakedManifest(duplicate, 'test-revision')).toThrow();
    const missing = fixture();
    missing.animations[0]![1].frames[0] = 'missing';
    expect(() => readBakedManifest(missing, 'test-revision')).toThrow();
    for (const duration of [0, -1, NaN, Infinity]) {
      const data = fixture();
      data.animations[0]![1].durs[0] = duration;
      expect(() => readBakedManifest(data, 'test-revision')).toThrow();
    }
  });

  it('отклоняет потерянные метаданные героя и послеобразы за границей листа', () => {
    const data = fixture();
    data.hero.positions[0]![0] = 'chirog0';
    expect(() => readBakedManifest(data, 'test-revision')).toThrow();
    data.hero.positions[0]![0] = 'hero_idle0';
    data.hero.positions[0]![1].y = 30;
    expect(() => readBakedManifest(data, 'test-revision')).toThrow();
  });
});
