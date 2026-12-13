import { expect, test } from 'vitest';
import type { EntDef } from '../src/world/room';
import { validateWorld } from '../src/world/validator';
import { getRoom } from '../src/world/world';

test('a short jump and dash can reach the antenna press under the low beam', () => {
  const antenna = getRoom('c_antenna')!;
  const rows = [...antenna.rows];
  rows[0] = '#'.repeat(30); // Isolate the local geometry from Podnozhie.
  for (const i of [11, 12, 13, 14]) rows[i] = '#' + rows[i]!.slice(1, -1) + '#';
  const floor: EntDef[] = [{ type: 'start', x: 23, y: 14 }, { type: 'save', x: 21, y: 14 }];
  const run = (extra: EntDef[] = []) => validateWorld([{ ...antenna, rows, ents: [...antenna.ents!, ...floor, ...extra] }]);
  const without = run();
  expect(without.errors).toEqual([]);
  expect(without.warnings).toContain('Предмет недостижим: coins@c_antenna (7,5)');
  const withDash = run([{ type: 'shrine', ability: 'dash', x: 19, y: 14 }]);
  expect(withDash.errors).toEqual([]);
  expect(withDash.warnings).toEqual([]);
});
