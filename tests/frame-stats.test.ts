import { describe, expect, it } from 'vitest';
import { frameStats } from '../src/engine/loop';

describe('Статистика времени кадров', () => {
  it('возвращает редкий длинный кадр в p99, не скрывая его средним', () => {
    const values = new Float32Array(100).fill(10);
    values[99] = 150;
    const stats = frameStats(values, 100, 100);
    expect(stats).toEqual({ avg: 11.4, p50: 10, p95: 10, p99: 150, max: 150, frames: 100 });
  });
  it('берёт последние значения после оборота кольцевого буфера', () => {
    const values = new Float32Array([50, 60, 30, 40]);
    expect(frameStats(values, 6, 3)).toEqual({ avg: 50, p50: 50, p95: 60, p99: 60, max: 60, frames: 3 });
  });
  it('корректен до первого кадра и при ошибочном размере выборки', () => {
    const values = new Float32Array(4);
    for (const n of [0, -1, NaN, Infinity]) expect(frameStats(values, 0, n).frames).toBe(0);
  });
});
