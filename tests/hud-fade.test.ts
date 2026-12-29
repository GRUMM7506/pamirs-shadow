import { describe, expect, it } from 'vitest';
import { CAPTION_T, FADE_LOW, captionAlpha, captionMem, fadeStep } from '../src/ui/hudfade';

describe('уход блоков HUD перед героем', () => {
  it('плавно бледнеет до предела и так же плавно возвращается', () => {
    let a = 1;
    const down: number[] = [];
    for (let i = 0; i < 20; i++) down.push((a = fadeStep(a, true, 1)));
    expect(down[0]).toBeLessThan(1);
    expect(down[0]).toBeGreaterThan(0.9);
    expect(a).toBe(FADE_LOW);
    expect(fadeStep(a, false, 1)).toBeGreaterThan(FADE_LOW);
    for (let i = 0; i < 20; i++) a = fadeStep(a, false, 1);
    expect(a).toBe(1);
  });
  it('мир стоит — не меняется; время пошло назад — блок на месте', () => {
    expect(fadeStep(0.7, true, 0)).toBe(0.7);
    expect(fadeStep(0.4, true, -500)).toBe(1);
  });
});

describe('подпись комнаты', () => {
  const save = {};
  it('не показывается при загрузке и при входе в новую зону', () => {
    const m = captionMem();
    expect(captionAlpha(m, save, 'c_roof', 'city', 10)).toBe(0);
    expect(captionAlpha(m, save, 'v_gorge', 'varzob', 20)).toBe(0);
    expect(captionAlpha(m, save, 'v_gorge', 'varzob', 40)).toBe(0);
  });
  it('появляется при переходе внутри зоны и гаснет сама', () => {
    const m = captionMem();
    captionAlpha(m, save, 'c_roof', 'city', 10);
    expect(captionAlpha(m, save, 'c_metro', 'city', 20)).toBeGreaterThan(0);
    expect(captionAlpha(m, save, 'c_metro', 'city', 60)).toBe(1);
    expect(captionAlpha(m, save, 'c_metro', 'city', 20 + CAPTION_T - 5)).toBeLessThan(1);
    expect(captionAlpha(m, save, 'c_metro', 'city', 20 + CAPTION_T)).toBe(0);
    expect(captionAlpha(m, save, 'c_metro', 'city', 500)).toBe(0);
  });
  it('другая игра не наследует подпись прошлой', () => {
    const m = captionMem();
    captionAlpha(m, save, 'c_roof', 'city', 10);
    captionAlpha(m, save, 'c_metro', 'city', 20);
    expect(captionAlpha(m, {}, 'c_market', 'city', 30)).toBe(0);
  });
});
