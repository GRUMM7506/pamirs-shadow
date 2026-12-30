import {expect,test} from 'vitest';
import {makeAvalancheRibs,RIBS_BRAKE_LANDINGS} from '../src/world/expedition-avalanche-ribs';
import {makeMillDrying} from '../src/world/expedition-mill-drying';
import {BRAKE_CANYON_GATE,BRAKE_DRYING_GATE} from '../src/world/brake-route';
import type {RoomDef} from '../src/world/room';

function changed(old:RoomDef,live:RoomDef):[number,number][]{
  return live.rows.flatMap((row,y)=>[...row].flatMap((tile,x)=>tile===old.rows[y]?.[x]?[]:[[x,y] as [number,number]]));
}

test('Ribs branch keeps the old road over the drop and supports a return',()=>{
  const old=makeAvalancheRibs(true,true),live=makeAvalancheRibs(true,true,true);
  const changedTiles=changed(old,live);
  expect(changedTiles.length).toBeGreaterThan(20);
  expect(changedTiles.every(([x,y])=>x>=72&&x<=79&&(y>=24&&y<=49||y===50&&x>=73&&x<=76))).toBe(true);
  expect(live.rows[24]?.slice(75,80)).toBe('=====');
  for(const [l,r,f] of RIBS_BRAKE_LANDINGS)expect(live.rows[f]?.slice(l,r+1)).toBe('='.repeat(r-l+1));
  expect(live.rows[50]?.slice(73,77)).toBe('....');
  expect((live.ents??[]).filter(e=>e.flag!==BRAKE_CANYON_GATE)).toEqual(old.ents);
});

test('Drying route keeps the sacks and original drive connection over unchanged footing',()=>{
  const old=makeMillDrying(),live=makeMillDrying(true);
  expect(changed(old,live)).toHaveLength(25);
  expect(changed(old,live).every(([x,y])=>x>=85&&x<=89&&y>=6&&y<=10)).toBe(true);
  expect(live.rows[11]?.slice(85,90)).toBe('#####');
  expect(live.rows[10]?.slice(75,85)).toBe('##########');
  expect((live.ents??[]).filter(e=>e.flag!==BRAKE_DRYING_GATE)).toEqual(old.ents);
});
