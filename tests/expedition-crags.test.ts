import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { EXPEDITION } from '../src/world/expedition';
import { decorationIssues } from '../src/gfx/scenery';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { UPPER_BEACON } from '../src/world/varzob-cliff';

const room = (id: string) => EXPEDITION.find(r => r.id === id)!;
const crags = room('v_top'), beacon = room('v_upper_beacon'), spring = room('v_spring');

test('the Crags have the exact reciprocal signal hatch and independent Spring doors', () => {
  expect([crags.x,crags.y,crags.footprint]).toEqual([5,-9,['11','10','11','01']]);
  const p=parseRoom(crags).map, b=parseRoom(beacon).map, s=parseRoom(spring).map;
  for (let x=12;x<=17;x++) {
    expect([p.get(x,0),b.get(x+30,67)]).toEqual([T.EMPTY,T.EMPTY]);
    expect(p.get(x,2)).toBe(T.ONEWAY);
  }
  for (let y=6;y<=10;y++) expect([p.get(0,y),s.get(89,y+17)]).toEqual([T.EMPTY,T.EMPTY]);
  expect([p.get(0,11),s.get(89,28)]).toEqual([T.SOLID,T.SOLID]);
  for (const [a,z,x,y,keys] of [
    [beacon,crags,1,4,[UPPER_BEACON]], [crags,beacon,0,-1,[UPPER_BEACON]],
    [spring,crags,3,1,[]], [crags,spring,-1,0,[]],
  ] as const) {
    const routes=previewPassages(a,z,x,y);
    expect(routes.length).toBeGreaterThan(0);
    for (const r of routes) expect(r).toEqual(keys);
  }
  expect(crags.rows.every(row => row[59]==='#')).toBe(true);
  expect(EXPEDITION.some(r=>r.id==='v_eagle')).toBe(false);
});

test('the original heart key and two enemies occupy the two distinct optional terraces', () => {
  const {map,ents}=parseRoom(crags);
  expect(ents.filter(e=>e.type==='enemy').map(e=>e.kind)).toEqual(['eagle','hopper']);
  expect(ents.filter(e=>e.type==='heart')).toEqual([{type:'heart',key:'heart:v_top:13,7',x:55,y:44}]);
  expect([map.get(55,43),map.get(55,44),map.get(55,45)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.some(e=>e.type==='lever'||e.type==='save')).toBe(false);
  expect(decorationIssues(crags)).toEqual([]);
});
