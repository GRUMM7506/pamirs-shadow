import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { lake } from '../src/world/expedition-lake';
import { parseRoom } from '../src/world/room';

test('the dry Aqueduct climb clears the shutter slab without blocking the lantern chute', () => {
  const { map } = parseRoom(lake.find(r => r.id === 'l_aqueduct')!);
  expect(map.get(42,16)).toBe(T.ONEWAY);
  expect(map.get(50,13)).toBe(T.ONEWAY);
  for (const x of [46,47,48,49]) {
    expect(map.get(x,15)).toBe(T.ONEWAY);
    expect(map.get(x,14)).toBe(T.EMPTY);
    expect(map.get(x,13)).toBe(T.EMPTY);
  }
  for (const x of [43,44,45]) for (const y of [10,11,12,13,14,15])
    expect(map.get(x,y)).toBe(T.EMPTY);
});
