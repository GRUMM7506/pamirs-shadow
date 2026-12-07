import { beforeEach, describe, expect, it } from 'vitest';
import { VIEW_H, VIEW_W } from '../src/config';
import { clearZones, hitZone, overlap, place, reserve } from '../src/ui/layout';
import { fitToast } from '../src/ui/toastfit';

const LONG = 'Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь';

describe('сетка экрана', () => {
  beforeEach(() => clearZones());

  it('свободное место не трогает', () => {
    reserve(0, 0, 60, 40);
    const p = place(200, 120, 80, 13);
    expect([p.x, p.y, p.moved]).toEqual([200, 120, false]);
  });

  it('прижимает подпись внутрь экрана', () => {
    const p = place(VIEW_W - 10, -20, 80, 13);
    expect(p.x + 80).toBeLessThanOrEqual(VIEW_W - 4);
    expect(p.y).toBeGreaterThanOrEqual(4);
  });

  it('уводит подпись из-под HUD и не кладёт её на другую занятую зону', () => {
    reserve(0, 0, 70, 44); // блок здоровья
    reserve(VIEW_W - 86, 4, 82, 48); // мини-карта
    reserve(150, 8, 180, 26); // подсказка
    for (const [x, y] of [
      [10, 10],
      [VIEW_W - 60, 20],
      [200, 12],
    ] as const) {
      const p = place(x, y, 90, 16);
      expect(hitZone(p.x, p.y, 90, 16)).toBe(-1);
      expect(p.moved).toBe(true);
      expect(p.x).toBeGreaterThanOrEqual(4);
      expect(p.y + 16).toBeLessThanOrEqual(VIEW_H - 4);
    }
  });

  it('уступает тач-кнопкам внизу справа', () => {
    reserve(316, 171, VIEW_W - 316, VIEW_H - 171);
    const p = place(330, 200, 100, 13);
    expect(overlap(p.x, p.y, 100, 13, 316, 171, VIEW_W - 316, VIEW_H - 171)).toBe(false);
    // ближе всего — сдвиг вверх, а не через весь экран
    expect(p.y).toBeLessThan(171);
  });
});

describe('подсказка с полосой стража наверху и крупным интерфейсом', () => {
  it('верх полосы задаётся: под полосой стража', () => {
    const f = fitToast('Тяжёлый удар — два сердца.', 66, 360, 34);
    expect(f.y).toBe(34);
  });
  it('тесно — уходит ниже всех верхних блоков', () => {
    const f = fitToast(LONG, 240, 362, 12, 72);
    expect(f.y).toBe(72);
    expect(f.cx - f.w / 2).toBeGreaterThanOrEqual(10);
    expect(f.cx + f.w / 2).toBeLessThanOrEqual(VIEW_W - 10);
  });
});
