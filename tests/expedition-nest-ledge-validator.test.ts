import {expect,test} from 'vitest';
import {makeNestLedge} from '../src/world/expedition-nest-ledge';
import {LOW_LAYOUT as L,LOW_ROOM} from '../src/world/low-route';
import {validateWorld,WIND_CHECKS} from '../src/world/validator';
import {makeMillRoof} from '../src/world/expedition-mill-roof';
import {makeCloudWheel} from '../src/world/expedition-cloud-wheel';
import {makeAvalancheRibs} from '../src/world/expedition-avalanche-ribs';
import type {EntDef} from '../src/world/room';

const points=/^v_low \((38,40|50,90)\) \[g\]$/;

test('the validator rides both exact dry Nest Ledge cages without granting abilities',()=>{
  const r=validateWorld([makeNestLedge()],{start:LOW_ROOM,final:LOW_ROOM,debugNode:points});
  expect(r.errors).toEqual([]);
  expect(r.reachableRooms).toBe(1);
  expect(r.order).toEqual([]);
  for(const [x,y,cab] of [[38,40,L.upper],[50,90,L.lower]] as const){
    const w=r.warnings.find(line=>line.startsWith('edges v_low ('+x+','+y+') [g] -> '));
    expect(w).toContain('v_low ('+x+','+(cab.y+cab.dy-1)+') [g]');
    expect(w).toContain('v_low ('+x+','+(cab.y-1)+') [g]');
  }
});

test('rock crossing the upper stroke still blocks a synthetic ride',()=>{
  const r=makeNestLedge();
  const rows=r.rows.map((row,y)=>y===37?row.slice(0,L.upper.x)+'#'.repeat(L.upper.w)+row.slice(L.upper.x+L.upper.w):row);
  const result=validateWorld([{...r,rows}],{start:LOW_ROOM,final:LOW_ROOM,debugNode:points});
  const warning=result.warnings.find(line=>line.startsWith('edges v_low (38,40) [g] -> '));
  expect(warning).toBeDefined();
  expect(warning).not.toContain('v_low (38,13) [g]');
});

test('early Ribs access still permits a return from the Roof and Wheel without Double Jump',()=>{
  const ribs=makeAvalancheRibs(true,false);
  const skills:EntDef[]=['swim','wall','dash','pogo'].map(ability=>({type:'shrine',ability,x:4,y:27}));
  const fixture=[{...ribs,ents:[...(ribs.ents??[]),...skills]},makeMillRoof(true,true),makeCloudWheel(false,true,false)];
  for(const wind of WIND_CHECKS){
    const r=validateWorld(fixture,{start:ribs.id,final:'l_wheel',gust:wind.gust,debugNode:/^v_roof \((67,15)\) \[g\]$/});
    expect(r.reachableRooms,wind.name).toBe(3);
    expect(r.order.some(k=>k.startsWith('ab:double')),wind.name).toBe(false);
    expect(r.errors,wind.name).toEqual([]);
    expect(r.warnings.some(l=>l.startsWith('edges v_roof (67,15) [g] -> v_roof (73,7) [g]')),wind.name).toBe(true);
  }
});
