import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { decorationIssues } from '../src/gfx/scenery';
import { EXPEDITION } from '../src/world/expedition';
import { canWakeOnDevBridge, DEV_BRIDGE, onDevBridgeDeck } from '../src/world/expedition-dev-bridge';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { CLIFF as C } from '../src/world/varzob-cliff';
import { DEV_WALL_GATE } from '../src/world/expedition-wall';

const room = (id: string) => EXPEDITION.find(r => r.id === id)!;
const bridge = room('v_bridge'), ledge = room('v_ledge'), spray = room('v_spray');
const { map, ents } = parseRoom(bridge);

test('d090/d095 face each other on dry footing; unreleased sectors remain rock in both states', () => {
  for (const [source, target, x, y] of [[bridge, ledge, 5, 0], [ledge, bridge, -1, 1]] as const) {
    const routes = previewPassages(source, target, x, y);
    expect(routes).toHaveLength(4);
    expect(routes.every(r => r.length === 1 && r[0] === C.crossing)).toBe(true);
  }
  expect(map.get(149,11)).toBe(T.SOLID);
  const fissure = room('v_wall');
  expect(bridge.rows.flatMap((row, y) => row[0] === '.' ? [y] : [])).toEqual([6,7,8,9,10]);
  expect(fissure.rows.flatMap((row, y) => row[29] === '.' && y >= 34 && y < 51 ? [y] : [])).toEqual([40,41,42,43,44]);
  expect(ents.find(e => e.type === 'gate' && e.x === 0)?.flag).toBe(DEV_WALL_GATE);
  expect(fissure.ents?.find(e => e.type === 'gate')?.flag).toBe(DEV_WALL_GATE);
  for (const routes of [previewPassages(fissure, bridge, 1, 2), previewPassages(bridge, fissure, -1, 0)]) {
    expect(routes).toHaveLength(4);
    expect(routes.every(r => r.length === 1 && r[0] === DEV_WALL_GATE)).toBe(true);
  }
  expect(decorationIssues(fissure)).toEqual([]);
  expect(fissure.rows[0]).toBe('#'.repeat(60));
  expect(EXPEDITION.some(r => r.id === 'v_pass')).toBe(false);
  expect(bridge.rows[16].slice(42, 48)).toBe('######');
  expect(spray.rows[0].slice(42, 48)).toBe('######');
  expect(previewPassages(bridge, spray, 1, 1)).toEqual([]);
  expect(previewPassages(spray, bridge, 1, -1)).toEqual([]);
});

test('Dev wakes only on the combat floor, clear of both fight grilles; supply niche has ordinary return steps', () => {
  const f = DEV_BRIDGE.deck * TILE;
  const pose = (x: number, bottom = f, onGround = true) => onDevBridgeDeck({ cx: x*TILE, bottom, onGround });
  expect(pose(110.5)).toBe(false);
  expect(pose(114.5)).toBe(false);
  expect(pose(130.5)).toBe(false);
  expect(pose(76.5)).toBe(false);
  expect(pose(77)).toBe(true);
  expect(pose(110)).toBe(true);
  expect(pose(106, f - 20, false)).toBe(false);
  expect(pose(106, 29*TILE)).toBe(false);
  const onDeck = { cx: 106*TILE, bottom: f, onGround: true };
  expect(canWakeOnDevBridge(onDeck, undefined)).toBe(false);
  expect(canWakeOnDevBridge(onDeck, 0)).toBe(false);
  expect(canWakeOnDevBridge(onDeck, 1)).toBe(true);
  expect(canWakeOnDevBridge(onDeck, undefined, true)).toBe(true); // Atlas author preview.


  // Fight grilles respond to battle state (boss:dev), not the saved
  // co-ordinate seam gate's actual deck flag. Browser input tests the switch.
  expect(ents.filter(e => e.type === 'gate').map(e => [e.x, e.flag])).toEqual([
    [DEV_BRIDGE.westGrille, 'boss:dev'], [DEV_BRIDGE.eastGrille, 'boss:dev'], [149, C.crossing], [0, DEV_WALL_GATE],
  ]);
  expect(ents.filter(e => e.type === 'boss')).toEqual([{ type: 'boss', boss: 'dev', x: 99, y: 10 }]);
  const prize = ents.find(e => e.type === 'coins')!;
  expect(prize).toMatchObject({ x: 143, y: 28, key: 'coins:v_bridge:abutment', purse: true });
  expect(map.get(prize.x, prize.y)).toBe(T.FAKE);
  expect(map.get(prize.x, prize.y + 1)).toBe(T.SOLID);
  expect([11,14,17,20,23,26].every(y => map.get(131, y) === T.ONEWAY)).toBe(true);
  expect(decorationIssues(bridge)).toEqual([]);
});
