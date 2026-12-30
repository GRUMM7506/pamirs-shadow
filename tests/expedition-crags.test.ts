import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { Player } from '../src/game/player';
import { EXPEDITION } from '../src/world/expedition';
import { decorationIssues } from '../src/gfx/scenery';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { UPPER_BEACON } from '../src/world/varzob-cliff';
import { mask, run, TestHost } from './helpers';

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
  expect(crags.rows.every((row,y)=>row[59]===(y>=40&&y<=44?'.':'#'))).toBe(true);
  expect(previewPassages(crags,room('v_eagle'),2,2)).toEqual([[],[],[],[]]);
});

test('the original heart key and two enemies occupy the two distinct optional terraces', () => {
  const {map,ents}=parseRoom(crags);
  expect(ents.filter(e=>e.type==='enemy').map(e=>e.kind)).toEqual(['eagle','hopper']);
  expect(ents.filter(e=>e.type==='heart')).toEqual([{type:'heart',key:'heart:v_top:13,7',x:55,y:44}]);
  expect([map.get(55,43),map.get(55,44),map.get(55,45)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.some(e=>e.type==='lever'||e.type==='save')).toBe(false);
  expect(decorationIssues(crags)).toEqual([]);
});


test('the ribs close both false slits without obstructing the braces or cache', () => {
  const {map,ents}=parseRoom(crags);
  for (let x=26;x<=29;x++) {
    expect([map.get(x,33),map.get(x,34),map.get(x,35)]).toEqual([T.SOLID,T.SOLID,T.SOLID]);
  }
  for (let x=52;x<=58;x++) {
    expect([map.get(x,61),map.get(x,62),map.get(x,63)]).toEqual([T.SOLID,T.SOLID,T.SOLID]);
  }
  for (let x=52;x<=57;x++) {
    expect([map.get(x,59),map.get(x,60)]).toEqual([T.FAKE,T.FAKE]);
  }
  expect(ents.filter(e=>e.key==='coins:v_top:watch_sill')).toEqual([
    {type:'coins',key:'coins:v_top:watch_sill',purse:true,x:55,y:60,amount:26},
  ]);

  const player = new Player();
  const host = new TestHost(map,['dash','pogo','wall']);
  const place = (x: number, f: number) => player.place(x*16-player.body.w/2,f*16-player.body.h);
  const floor = () => [player.bottom/16,player.onGround];
  place(22.5,32);
  run(player,host,3,() => 0);
  run(player,host,21,() => mask('down'));
  run(player,host,14,() => 0);
  expect(floor()).toEqual([35,true]);
  run(player,host,39,() => mask('jump'));
  run(player,host,12,() => 0);
  expect(floor()).toEqual([32,true]);

  place(50.5,62);
  run(player,host,3,() => 0);
  run(player,host,8,() => mask('right','jump'));
  run(player,host,32,() => mask('right'));
  run(player,host,22,() => 0);
  expect(floor()).toEqual([61,true]);
  for (let n=0; n<20 && player.cx/16<55.25; n++) run(player,host,1,() => mask('right'));
  run(player,host,7,() => 0);
  expect(player.cx/16).toBeGreaterThan(55);
  expect(player.cx/16).toBeLessThan(57);
  run(player,host,90,() => mask('left'));
  run(player,host,10,() => 0);
  expect(floor()).toEqual([63,true]);
  expect(host.events.filter(e => ['drown','deep','hazard'].includes(e))).toEqual([]);
});
