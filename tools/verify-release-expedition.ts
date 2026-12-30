/** Checked-in 4.0 release contract, measured on the accepted map. Intentional world changes
 * require a reviewed fixture update, not a higher timeout or a weaker success predicate. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allRooms } from '../src/world/world';
import { worldProfile } from '../src/world/world-selection';
import { validateWorld, WIND_CHECKS } from '../src/world/validator';

const expected = JSON.parse(readFileSync(new URL('./release-fixtures/expedition-4.0-order.json', import.meta.url), 'utf8')) as string[];
assert.equal(worldProfile, 'expedition', 'Set PAMIR_WORLD=expedition; never substitute the archive profile');
assert.equal(expected.length, 163);
assert.equal(WIND_CHECKS.length, 3);
const rooms = allRooms();
assert.equal(rooms.length, 292);
for (const { name, gust } of WIND_CHECKS) {
  let stages = 0;
  const result = validateWorld(rooms, { start: 'c_roof', final: 'h_throne', gust, onReach: () => { stages++; } });
  assert.deepEqual(result.errors, [], name + ': errors');
  assert.deepEqual(result.warnings, [], name + ': warnings');
  assert.equal(result.totalRooms, 292, name + ': total');
  assert.equal(result.reachableRooms, 292, name + ': reachable');
  assert.equal(stages, 44, name + ': stages');
  assert.deepEqual(result.order, expected, name + ': key order');
  console.log(name + ': 292/292 rooms; 44 stages; 163 keys in release order; no errors or warnings');
}
