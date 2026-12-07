import { describe, expect, it } from 'vitest';
import { VIEW_W } from '../src/config';
import { textWidth } from '../src/gfx/font';
import { fitToast } from '../src/ui/toastfit';

const LONG = 'Пробел — удар. В прыжке Стрелка вниз + Пробел — удар вниз, от врага отскочишь';
/** 5 сердец и мини-карта: свободно от 66 до 388. */
const L5 = 8 + 5 * 10 + 8;
const MAP = VIEW_W - 78 - 6 - 8;

describe('всплывающая подсказка', () => {
  it('короткая — одной строкой по центру экрана', () => {
    const f = fitToast('Нужен воздух! Всплывай.', L5, MAP);
    expect(f.lines.length).toBe(1);
    expect(f.cx).toBe(VIEW_W / 2);
    expect(f.y).toBe(12);
  });
  it('длинная переносится и не заходит ни на сердца, ни под мини-карту', () => {
    expect(textWidth(LONG)).toBeGreaterThan(MAP - L5);
    const f = fitToast(LONG, L5, MAP);
    expect(f.lines.length).toBeGreaterThan(1);
    expect(f.lines.join(' ')).toBe(LONG);
    for (const l of f.lines) expect(textWidth(l)).toBeLessThanOrEqual(f.w);
    expect(f.cx - f.w / 2).toBeGreaterThanOrEqual(L5);
    expect(f.cx + f.w / 2).toBeLessThanOrEqual(MAP);
  });
  it('строки примерно поровну, без хвостика в одно слово', () => {
    const f = fitToast(LONG, L5, MAP);
    const ws = f.lines.map((l) => textWidth(l));
    expect(Math.min(...ws)).toBeGreaterThan(Math.max(...ws) * 0.6);
  });
  it('много сердец — сдвигается в свободное место, а когда его нет — строкой ниже и всё равно на экране', () => {
    const many = 8 + 14 * 10 + 8;
    const f = fitToast(LONG, many, MAP);
    expect(f.y).toBe(12);
    expect(f.cx - f.w / 2).toBeGreaterThanOrEqual(many);
    expect(f.cx + f.w / 2).toBeLessThanOrEqual(MAP);
    // сердца крупного интерфейса дошли почти до карты
    const g = fitToast(LONG, 300, MAP);
    expect(g.y).toBeGreaterThan(50);
    expect(g.cx - g.w / 2).toBeGreaterThanOrEqual(10);
    expect(g.cx + g.w / 2).toBeLessThanOrEqual(VIEW_W - 10);
  });
});
