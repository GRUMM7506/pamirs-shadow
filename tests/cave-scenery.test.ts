import { describe, expect, it } from 'vitest';
import { caveCrystal, caveRock } from '../src/gfx/cave-scenery';
import { hash2 } from '../src/engine/rng';
import type { Stamp } from '../src/gfx/scenery';

const rock = ['#5a4a9e', '#32286a', '#181238'] as const;
const crystal = ['#e8dcff', '#a88cff', '#5a3ab8'] as const;
type Row = [string, number, number, number, number];

function render(stamp: Stamp, seed: number): Row[] {
  const rows: Row[] = [];
  const ctx = {
    fillStyle: '',
    fillRect(x: number, y: number, w: number, h: number) {
      rows.push([this.fillStyle, x, y, w, h]);
    },
  };
  stamp.draw(ctx as unknown as CanvasRenderingContext2D, i => hash2(217+i,221+i*7,seed+310), () => {});
  return rows;
}

describe('procedural cave scenery', () => {
  const stamps = [
    ...[28,30,36,44,52].flatMap(h => [caveRock(h, rock), caveRock(h, rock, true)]),
    ...[.8,1,1.5].map(k => caveCrystal(crystal,'#9a7aff',k)),
  ];
  it('keeps all seeded scanlines inside their declared footprint and anchored', () => {
    for (const stamp of stamps) for(let seed=0;seed<48;seed++){
      const rows = render(stamp, seed);
      expect(rows.length).toBeGreaterThan(15);
      expect(rows.some(([, ,y]) => y === (stamp.hang ? 0 : -1))).toBe(true);
      expect(rows.every(([,x,y,w,h]) => Number.isInteger(x) && Number.isInteger(y) &&
        w > 0 && h === 1 && x >= -stamp.hw && x+w <= stamp.hw &&
        y >= (stamp.hang ? 0 : -stamp.h) && y+h <= (stamp.hang ? stamp.h : 0))).toBe(true);
    }
  });
  it('is stable for a given seed but changes the shapes between seeds', () => {
    for(const stamp of stamps) {
      expect(render(stamp,123)).toEqual(render(stamp,123));
      expect(render(stamp,123)).not.toEqual(render(stamp,124));
    }
  });
});
