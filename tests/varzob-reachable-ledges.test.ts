import { describe, expect, it } from 'vitest';
import { EXPEDITION } from '../src/world/expedition';
import { parseRoom } from '../src/world/room';
import { isSolid } from '../src/engine/tilemap';

const varzob = EXPEDITION.filter((r) => r.zone === 'varzob');
const map = (id: string) => parseRoom(EXPEDITION.find((r) => r.id === id)!).map;

describe('Варзоб: уступы не обманывают', () => {
  it('на каждом дощатом настиле есть место, где герой встанет в полный рост', () => {
    const cramped: string[] = [];
    for (const r of varzob) {
      const m = parseRoom(r).map;
      r.rows.forEach((row, y) => {
        for (const deck of row.matchAll(/=+/g)) {
          const l = deck.index!;
          const cells = Array.from(deck[0], (_, i) => l + i);
          if (y > 1 && !cells.some((x) => !isSolid(m.raw(x, y - 1)) && !isSolid(m.raw(x, y - 2)))) cramped.push(`${r.id} x${l} y${y}`);
        }
      });
    }
    expect(cramped).toEqual([]);
  });

  it.each([
    ['v_river', 84, 14, 88, 16],
    ['v_upper_beacon', 72, 18, 72, 20],
    ['v_upper_beacon', 88, 18, 88, 23],
    ['v_spring', 83, 1, 88, 19],
    ['v_ribs', 88, 17, 88, 20],
    ['v_ribs', 95, 15, 99, 15],
    ['v_ribs', 108, 15, 117, 15],
  ])('%s: пустая ниша x%i y%i заложена камнем', (id, l, t, r, b) => {
    const m = map(id);
    for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) expect(isSolid(m.raw(x, y)), `${id} ${x},${y}`).toBe(true);
  });
});
