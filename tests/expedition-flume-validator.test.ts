import {expect,test} from 'vitest';
import {makeFlume} from '../src/world/expedition-flume';
import {FLUME_LAYOUT as L} from '../src/world/flume-route';
import type {RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';

const auditedNodes=/^v_flume \((14,49|70,104)\) \[g\]$/;

function isolatedFlume():RoomDef{
  const room=makeFlume();
  // Exercise both cages from the dry bank before either gear or a shortcut
  // has been earned. The four reciprocal seams are covered on actual world.
  return {...room,ents:(room.ents??[]).map(e=>e.type==='start'?{...e,x:60,y:114}:e)};
}
function inspect(room:RoomDef){
  return validateWorld([room],{start:room.id,final:room.id,debugNode:auditedNodes});
}
function destinations(warnings:readonly string[],from:string){
  return warnings.find(s=>s.startsWith('edges v_flume ('+from+') [g] -> '))?.split(' -> ')[1]?.split(' | ');
}

test('stock graph can ride both native Flume cages from midway to either dock',()=>{
  const r=inspect(isolatedFlume());
  expect(r.errors).toEqual([]);
  expect(r.reachableRooms).toBe(1);
  expect(destinations(r.warnings,'14,49')).toEqual(expect.arrayContaining(['v_flume (14,4) [g]','v_flume (14,56) [g]']));
  expect(destinations(r.warnings,'70,104')).toEqual(expect.arrayContaining(['v_flume (70,61) [g]','v_flume (70,112) [g]']));
});

test('a solid obstruction across the lower cage shaft is still a softlock',()=>{
  const room=isolatedFlume();
  const rows=room.rows.map((row,y)=>y===90?row.slice(0,L.lower.x)+'#'.repeat(L.lower.w)+row.slice(L.lower.x+L.lower.w):row);
  const r=inspect({...room,rows});
  expect(r.errors.some(s=>s.startsWith('Софтлок')&&s.includes('v_flume'))).toBe(true);
  expect(destinations(r.warnings,'70,104')).toBeDefined();
  expect(destinations(r.warnings,'70,104')).not.toContain('v_flume (70,61) [g]');
});

test('wall or platform artwork alone never supplies an absent cage',()=>{
  const room=isolatedFlume();
  const ents=(room.ents??[]).filter(e=>e.type!=='platform'||e.x!==L.upper.x);
  const r=inspect({...room,ents});
  expect(destinations(r.warnings,'14,49')).toBeUndefined();
  expect(destinations(r.warnings,'70,104')).toContain('v_flume (70,61) [g]');
});
