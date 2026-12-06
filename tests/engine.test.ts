import { describe, expect, it } from 'vitest';
import { Rng } from '../src/engine/rng';
import { Body, T } from '../src/engine/tilemap';
import { mapFrom } from './helpers';

describe('Rng', () => {
  it('детерминирован', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it('в диапазоне', () => {
    const r = new Rng(1);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(3, 7);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(7);
    }
  });
});

describe('Коллизии тайлов', () => {
  const m = mapFrom(['..........', '..........', '....#.....', '..........', '##########']);
  it('тело падает и встаёт на пол', () => {
    const b = new Body(10, 20);
    b.x = 10;
    b.y = 0;
    for (let i = 0; i < 60; i++) {
      b.vy = Math.min(b.vy + 0.4, 6);
      if (b.moveY(m, b.vy)) b.vy = 0;
    }
    expect(b.y + b.h).toBe(64);
    expect(b.onGround(m)).toBe(true);
  });
  it('стена останавливает по X', () => {
    const b = new Body(10, 14);
    b.x = 40;
    b.y = 33;
    const hit = b.moveX(m, 40);
    expect(hit).toBe(true);
    expect(b.x + b.w).toBe(64);
  });
  it('односторонняя платформа держит сверху и пропускает снизу', () => {
    const p = mapFrom(['.....', '.....', '=====', '.....', '.....', '#####']);
    const b = new Body(10, 10);
    b.x = 20;
    b.y = 0;
    b.moveY(p, 40);
    expect(b.y + b.h).toBe(32);
    const c = new Body(10, 10);
    c.x = 20;
    c.y = 60;
    c.moveY(p, -40);
    expect(c.y).toBe(20);
    // сброс сквозь платформу
    b.moveY(p, 4, true);
    expect(b.y + b.h).toBeGreaterThan(32);
  });
  it('за краем комнаты тайлы продолжаются', () => {
    const p = mapFrom(['#...', '#...', '....', '####']);
    expect(p.get(-1, 0)).toBe(T.SOLID);
    expect(p.get(-1, 2)).toBe(T.EMPTY);
    expect(p.get(10, 3)).toBe(T.SOLID);
  });
  it('шипы ранят только по центру тайла', () => {
    const p = mapFrom(['....', '....', '.^..', '####']);
    expect(p.spikeHit(16, 32, 16, 16)).toBe(true);
    expect(p.spikeHit(0, 0, 10, 10)).toBe(false);
  });
});
