import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { decorationIssues } from '../src/gfx/scenery';
import { EXPEDITION } from '../src/world/expedition';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { validateWorld } from '../src/world/validator';
import { UPPER_BEACON } from '../src/world/varzob-cliff';

const beacon = EXPEDITION.find(r => r.id === 'v_upper_beacon')!;
const channel = EXPEDITION.find(r => r.id === 'v_upper_channel')!;
const pass = EXPEDITION.find(r => r.id === 'v_pass')!;
const shore = EXPEDITION.find(r => r.id === 'l_shore')!;

test('the Beacon and Channel mouths are dry and open while the new descent is signal gated', () => {
  expect([beacon.x,beacon.y,beacon.footprint]).toEqual([4,-13,['010','011','110','010']]);
  for (let y=23;y<=27;y++) expect([parseRoom(channel).map.get(89,y),parseRoom(beacon).map.get(0,y+17)]).toEqual([T.EMPTY,T.EMPTY]);
  const b = parseRoom(beacon);
  expect(b.map.get(0,45)).toBe(T.SOLID);
  for (const [a,c,x,y] of [[channel,beacon,3,1],[beacon,channel,-1,2]] as const) {
    const routes = previewPassages(a,c,x,y);
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.every(keys => keys.length===0)).toBe(true);
  }
  expect(beacon.rows[67]).toBe('#'.repeat(42)+'.'.repeat(6)+'#'.repeat(42));
  expect(b.ents.filter(e => e.type==='gate')).toEqual([{type:'gate',x:42,y:67,w:6,h:1,flag:UPPER_BEACON,style:'shutter'}]);
  expect(b.ents.some(e => e.type === 'lever')).toBe(false);
  expect(b.ents.filter(e => e.type === 'riverSignal')).toEqual([{type:'riverSignal',x:67,y:27,part:'beacon'}]);
  expect([b.map.get(67,26),b.map.get(67,27),b.map.get(67,28)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(decorationIssues(beacon)).toEqual([]);
});

test('the existing signal also opens the actual Pass-Shore shortcut symmetrically', () => {
  for (const [a,b,x,y] of [[pass,shore,-1,0],[shore,pass,3,1]] as const) {
    const routes = previewPassages(a,b,x,y);
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.every(keys => keys.length===1 && keys[0]===UPPER_BEACON)).toBe(true);
  }
});

test('the live torch signal is reachable only as a key with the actual wall gift', () => {
  const fixture = structuredClone(beacon);
  for (let y=40; y<=44; y++) fixture.rows[y] = '#'+fixture.rows[y]!.slice(1);
  fixture.ents!.push({type:'start',x:6,y:44},{type:'shrine',x:7,y:44,ability:'wall'});
  const trace: boolean[] = [];
  const r = validateWorld([fixture], {
    start:beacon.id,final:beacon.id,onReach: (keys) => {
      if (keys.has('flag:'+UPPER_BEACON)) expect(keys.has('ab:wall')).toBe(true);
      trace.push(keys.has('flag:'+UPPER_BEACON));
    },
  });
  expect(trace[0]).toBe(false);
  expect(trace.at(-1)).toBe(true);
  expect(r.errors).toEqual([]);
  expect(r.warnings).toEqual([]);
});
