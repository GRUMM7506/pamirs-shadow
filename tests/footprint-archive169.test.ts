import './helpers/archive169';
import { it, expect } from 'vitest';
import { mapAnchor } from '../src/world/room';
import { allRooms } from '../src/world/world';

it('places the travel marker on the actual western stop, clear of the nested shop', () => {
  const room = allRooms().find(r => r.id === 'k_sharif_arch')!;
  expect(mapAnchor(room)).toEqual([0.5, 1.5]);
});
