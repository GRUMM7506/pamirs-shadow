import type { SaveData } from './save';

// Explicit QA/import boundary. Never called by menu or localStorage readers.
const aliases: Record<string, string> = {
  'secret:c_roof:38,12': 'secret:c_roof:letter',
  'coins:c_roof:40,13': 'coins:c_roof:letter',
  'coins:c_roof:40,9': 'coins:c_roof:ridge',
  'coins:c_market:40,5': 'coins:c_market:bread',
  'coins:c_shrine:1,4': 'coins:c_shrine:wind',
};
export function copyRoofCheckpoint(source: SaveData): SaveData {
  if (source.room !== 'c_roof') throw Error('Expected a roof checkpoint');
  const copy = structuredClone(source);
  copy.saveId = 'c_roof';
  copy.visited = ['c_roof'];
  copy.collected = [...new Set(copy.collected.map((key) => aliases[key] ?? key))];
  // A dropped purse has obsolete pixel coordinates. Refund only on the copy.
  copy.coins += copy.dropped?.amount ?? 0;
  copy.dropped = null;
  return copy;
}
