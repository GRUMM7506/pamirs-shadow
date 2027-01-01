import { describe, expect, it } from 'vitest';
import { Coin } from '../src/game/entities/items';
import type { Play } from '../src/game/play';
import { mapFrom } from './helpers';

/** Комната 20×12: настил на строке 6, под ним пусто, шипы и пол. Герой далеко слева наверху. */
function world(rows: string[], hero = { cx: 24, cy: 40 }, equipped: string[] = []): Play {
  return {
    player: hero,
    map: mapFrom(rows),
    save: { equipped },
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
  it('упавшая на шипы остаётся там: ни вблизи, ни со временем к герою не летит', () => {
    const p = world(BRIDGE, { cx: 80, cy: 142 }); // герой в паре шагов, над самыми шипами
    const c = new Coin(70, 150, 0, 0);
    for (let f = 0; f < 60 * 25; f++) c.update(p);
    expect(c.back).toBe(false);
    expect(c.dead).toBe(false);
    expect(Math.abs(c.cx - 73)).toBeLessThan(2);
    expect(c.y).toBeGreaterThan(150);
  });
  it('с «Магнитом курьера» та же монета снимается с шипов', () => {
    const hero = { cx: 110, cy: 130 };
    const p = world(BRIDGE, hero, ['magnet']);
    const c = new Coin(70, 150, 0, 0);
    let best = 1e9;
    for (let f = 0; f < 240; f++) {
      c.update(p);
      best = Math.min(best, Math.hypot(c.cx - hero.cx, c.cy - hero.cy));
    }
    expect(best).toBeLessThan(10);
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
