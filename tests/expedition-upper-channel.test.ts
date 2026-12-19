import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { decorationIssues } from '../src/gfx/scenery';
import { EXPEDITION } from '../src/world/expedition';
import { parseRoom } from '../src/world/room';
import { validateWorld } from '../src/world/validator';

const def = EXPEDITION.find(r => r.id === 'v_upper_channel')!;

test('the dry Channel preserves return boards, original crystal, sealed Mill, and the Beacon approach', () => {
  expect([def.x,def.y,def.footprint]).toEqual([1,-12,['111','001']]);
  const { map, ents } = parseRoom(def);
  expect(def.rows[33]).toBe('#'.repeat(72)+'.'.repeat(6)+'#'.repeat(12));
  for (let x=72; x<=77; x++) {
    expect(map.get(x,30)).toBe(T.ONEWAY);
    expect([map.get(x,31),map.get(x,32),map.get(x,33)]).toEqual([T.EMPTY,T.EMPTY,T.EMPTY]);
  }
  expect(def.rows.every(row => row[0] === '#')).toBe(true);
  expect(def.rows.flatMap((row,y) => row[89]=== '.' ? [y] : [])).toEqual([23,24,25,26,27]);
  expect(def.rows.some(row => row.includes('~') || row.includes('w'))).toBe(false);
  expect(ents.some(e => ['gate','lamp','lever','current','spring','save','shrine'].includes(e.type))).toBe(false);
  expect(ents.filter(e => e.type === 'crystal')).toEqual([{type:'crystal',x:48,y:11}]);
  expect(map.get(48,12)).toBe(T.SOLID);
  expect(decorationIssues(def)).toEqual([]);
  expect(ents.filter(e => e.type === 'coins')).toEqual([
    {type:'coins',key:'coins:v_upper_channel:seal_tools',x:17,y:6,amount:24,purse:true},
  ]);
  expect([map.get(17,5),map.get(17,6),map.get(17,7)]).toEqual([T.FAKE,T.FAKE,T.SOLID]);
});

test('existing dash and wall jumps turn both dry shaft landings into real reachable destinations', () => {
  const fixture = structuredClone(def);
  fixture.rows[33] = '#'.repeat(90);
  for (let y=23; y<=27; y++) fixture.rows[y] = fixture.rows[y]!.slice(0,89)+'#';
  fixture.ents!.push(
    {type:'start',x:75,y:29},
    {type:'shrine',x:76,y:29,ability:'dash'},
    {type:'shrine',x:77,y:29,ability:'wall'},
  );
  const graph = validateWorld([fixture], {
    start: def.id, final: def.id,
    onReach: (keys, rooms) => {
      const positions = rooms.get(def.id)!;
      expect(positions.has('75,29')).toBe(true);
      for (const pos of ['76,23','72,17','86,27','17,6'])
        expect(positions.has(pos),pos).toBe(keys.has('ab:dash') && keys.has('ab:wall'));
    },
  });
  expect(graph.errors).toEqual([]);
  expect(graph.warnings).toEqual([]);
});
