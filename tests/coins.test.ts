import { describe, expect, it } from 'vitest';
import { Coin } from '../src/game/entities/items';
import type { Play } from '../src/game/play';
import { mapFrom } from './helpers';

/** Комната 20×12: настил на строке 6, под ним пусто, шипы и пол. Герой далеко слева наверху. */
function world(rows: string[], hero = { cx: 24, cy: 40 }): Play {
  return {
    player: hero,
    map: mapFrom(rows),
    save: { equipped: [] },
    has: () => false,
    parts: { spawn: () => undefined },
  } as unknown as Play;
}

const BRIDGE = [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '.....==========.....',
  '....................',
  '....................',
  '....................',
  '####^^^^^^^^^^^^####',
  '####################',
];

describe('Монеты', () => {
  it('не проваливаются сквозь настил при любой дробной скорости', () => {
    const p = world(BRIDGE);
    for (let i = 0; i < 60; i++) {
      // россыпь как из врага: разный разлёт и высота
      const c = new Coin(150 + (i % 5) * 4, 20 + i * 0.37, ((i % 7) - 3) * 0.3, -4 + (i % 9) * 0.31);
      for (let f = 0; f < 240; f++) c.update(p);
      expect(c.back, `монета ${i} ушла в шипы`).toBe(false);
      expect(c.y + c.h).toBe(6 * 16);
    }
  });
  it('упавшая в шипы возвращается к герою', () => {
    const p = world(BRIDGE);
    const c = new Coin(70, 150, 0, 0); // левее моста — прямо в шипы
    for (let f = 0; f < 200 && !(Math.abs(c.cx - 24) < 6 && Math.abs(c.cy - 40) < 6); f++) c.update(p);
    expect(c.back).toBe(true);
    expect(Math.hypot(c.cx - 24, c.cy - 40)).toBeLessThan(8);
  });
  it('улетевшая в провал пола возвращается, а не исчезает', () => {
    const rows = BRIDGE.map((r, y) => (y >= 10 ? '####....############' : r.replace(/=/g, '.')));
    const p = world(rows);
    const c = new Coin(80, 100, 0, 0);
    for (let f = 0; f < 60; f++) c.update(p);
    expect(c.dead).toBe(false);
    expect(c.back).toBe(true);
  });
  it('на ровном полу лежит и ждёт, пока её подберут', () => {
    const rows = BRIDGE.map((r) => r.replace(/\^/g, '#'));
    const p = world(rows);
    const c = new Coin(200, 100, 0.5, -2);
    for (let f = 0; f < 600; f++) c.update(p);
    expect(c.back).toBe(false);
    expect(c.dead).toBe(false);
  });
});
