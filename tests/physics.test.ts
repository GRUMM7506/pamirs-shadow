import { describe, expect, it } from 'vitest';
import { MOVE } from '../src/config';
import { Player } from '../src/game/player';
import { mapFrom, mask, run, TestHost } from './helpers';

function flat(w = 80, h = 30): string[] {
  const rows: string[] = [];
  for (let y = 0; y < h; y++) rows.push(y >= h - 2 ? '#'.repeat(w) : '.'.repeat(w));
  return rows;
}

function setup(abilities: Parameters<typeof TestHost.prototype.has>[0][] = []): { p: Player; h: TestHost; floor: number } {
  const map = mapFrom(flat());
  const h = new TestHost(map, abilities);
  const p = new Player();
  const floor = (30 - 2) * 16;
  p.place(200, floor - MOVE.hitboxH);
  run(p, h, 5, () => 0);
  return { p, h, floor };
}

function apex(p: Player, h: TestHost, frames: number, inp: (f: number) => number): number {
  let minY = p.y;
  for (let f = 0; f < frames; f++) {
    h.input.feed(inp(f));
    p.update(h);
    minY = Math.min(minY, p.y);
  }
  return minY;
}

describe('Физика прыжка', () => {
  it('полный прыжок ≈ 3.3 тайла', () => {
    const { p, h, floor } = setup();
    const top = apex(p, h, 60, () => mask('jump'));
    const height = floor - MOVE.hitboxH - top;
    expect(height).toBeGreaterThan(48);
    expect(height).toBeLessThan(64);
  });
  it('короткий прыжок ниже полного (переменная высота)', () => {
    const { p, h, floor } = setup();
    const top = apex(p, h, 60, (f) => (f < 4 ? mask('jump') : 0));
    const height = floor - MOVE.hitboxH - top;
    expect(height).toBeLessThan(30);
    expect(height).toBeGreaterThan(8);
  });
  it('двойной прыжок выше', () => {
    const { p, h, floor } = setup(['double']);
    const top = apex(p, h, 80, (f) => (f < 18 ? mask('jump') : f < 20 ? 0 : mask('jump')));
    const height = floor - MOVE.hitboxH - top;
    expect(height).toBeGreaterThan(80);
  });
  it('дальность прыжка с разбега ≥ 4 тайлов', () => {
    const { p, h, floor } = setup();
    run(p, h, 30, () => mask('right'));
    const x0 = p.x;
    run(p, h, 1, () => mask('right', 'jump'));
    let f = 0;
    while (f < 120) {
      h.input.feed(mask('right', 'jump'));
      p.update(h);
      f++;
      if (p.onGround && f > 5) break;
    }
    expect(p.bottom).toBe(floor);
    expect(p.x - x0).toBeGreaterThan(64);
  });
  it('койот-тайм: прыжок через несколько кадров после края', () => {
    const rows = flat();
    // яма справа от x=240
    for (let y = 28; y < 30; y++) rows[y] = '#'.repeat(15) + '.'.repeat(65);
    const map = mapFrom(rows);
    const h = new TestHost(map);
    const p = new Player();
    p.place(200, 28 * 16 - MOVE.hitboxH);
    run(p, h, 3, () => 0);
    let jumped = false;
    let wasOff = 0;
    for (let f = 0; f < 80; f++) {
      const off = !p.onGround;
      if (off) wasOff++;
      const press = wasOff === 3 && !jumped;
      h.input.feed(press ? mask('right', 'jump') : mask('right'));
      p.update(h);
      if (press) jumped = true;
      if (jumped && p.body.vy < -3) {
        expect(true).toBe(true);
        return;
      }
    }
    throw new Error('Койот-прыжок не сработал');
  });
  it('буфер прыжка: нажал до приземления — прыгнул', () => {
    const { p, h, floor } = setup();
    run(p, h, 30, () => mask('jump'));
    // падаем; нажимаем прыжок за 4 кадра до земли
    let pressed = false;
    let jumpedAgain = false;
    for (let f = 0; f < 100; f++) {
      let m = 0;
      if (!pressed && !p.onGround && p.body.vy > 2 && floor - p.bottom < 14) {
        m = mask('jump');
        pressed = true;
      } else if (pressed) m = mask('jump');
      h.input.feed(m);
      const prevVy = p.body.vy;
      p.update(h);
      if (pressed && p.body.vy < -3) jumpedAgain = true;
      void prevVy;
      if (jumpedAgain) break;
    }
    expect(jumpedAgain).toBe(true);
  });
  it('рывок сдвигает на ~3–5 тайлов', () => {
    const { p, h } = setup(['dash']);
    const x0 = p.x;
    run(p, h, 1, () => mask('dash'));
    run(p, h, 20, () => 0);
    const d = p.x - x0;
    expect(d).toBeGreaterThan(50);
    expect(d).toBeLessThan(90);
  });
  it('без способности рывок не работает', () => {
    const { p, h } = setup();
    const x0 = p.x;
    run(p, h, 1, () => mask('dash'));
    run(p, h, 20, () => 0);
    expect(Math.abs(p.x - x0)).toBeLessThan(2);
  });
});
