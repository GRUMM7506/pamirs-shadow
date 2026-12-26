import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {parseRoom} from '../src/world/room';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {replayShiftRoad,replayShiftRoadReturn} from '../src/world/shift-road-replay';
import {shiftRoadLinked,shiftRoadTraversal,shiftRoadCrossing,shiftRoadAllows,shiftRoadEarned,shiftRoadArchive} from '../src/story/expedition-shift-road-route';
import {RIM_SHIFT_ROAD_ROOM as road,RIM_SHIFT_ROAD_RECEIPT as receipt} from '../src/world/shift-rim-road-route';
import {FANN_TOOLS_ROOM as tools} from '../src/world/fann-tools';
import {FANN_ECHO_FLAG as echo} from '../src/world/fann-echo';
import {newSave} from '../src/game/save';

test('actual native echo then owned Double on each physical beam, genuine far landing and fresh read, no writes',()=>{
 const r=makeRimShiftRoad(true);
 expect(replayShiftRoad(r,parseRoom(r).map,new Set(['light','double']))).toBe(true);
 const extra={...r,ents:[...r.ents??[],{type:'rimShiftRoadTrial',x:47,y:22}]};expect(replayShiftRoad(extra,parseRoom(extra).map,new Set(['light','double']))).toBe(false);
 for(const ab of [new Set<'light'|'double'>(['light']),new Set<'light'|'double'>(['double']),new Set<'light'|'double'>()])expect(replayShiftRoad(r,parseRoom(r).map,ab)).toBe(false);
 const m=parseRoom(r).map;m.set(41,22,T.SOLID);expect(replayShiftRoad(r,m,new Set(['light','double']))).toBe(false);
 const m2=parseRoom(r).map;m2.set(36,23,T.SOLID);expect(replayShiftRoad(r,m2,new Set(['light','double']))).toBe(false);
 const missing={...r,ents:r.ents?.filter(e=>e.type!=='rimShiftRoadTrial')};expect(replayShiftRoad(missing,parseRoom(missing).map,new Set(['light','double']))).toBe(false);
});
test('actual authored directed seam and no-kit native return, malformed supplied pair rejected',()=>{
 const r=makeRimShiftRoad(true),t=makeFannTools(true,true,true),s=newSave();
 expect(shiftRoadLinked(r,t)).toBe(true);expect(shiftRoadLinked(r,makeFannTools(true,true))).toBe(false);
 expect(shiftRoadTraversal(t,r,s)).toBe(false);expect(shiftRoadTraversal(r,t,s)).toBe(true);expect(replayShiftRoadReturn(r,t)).toBe(true);
 s.abilities=['light','double'];s.flags[echo]=1;expect(shiftRoadTraversal(t,r,s)).toBe(true);expect(shiftRoadCrossing(t,r,s,'d',14,16)).toBe(true);expect(shiftRoadCrossing(r,t,s,'u',44,-1)).toBe(true);expect(shiftRoadCrossing(t,r,s,'u',14,16)).toBe(false);
 for(const v of [0,-1,'1',true,NaN,Infinity]){s.flags[echo]=v as number;expect(shiftRoadAllows(s)).toBe(false);}
 s.flags[echo]=9;expect(shiftRoadAllows(s)).toBe(true);s.abilities='light double' as unknown as typeof s.abilities;expect(shiftRoadAllows(s)).toBe(false);
});
test('archive rooted actual Tools and real visited pair, payoff strict raw1 and no forged historical root',()=>{
 const r=makeRimShiftRoad(true),t=makeFannTools(true,true,true),s=newSave();s.abilities=['light','double'];s.flags[echo]=1;s.visited=[tools,road];
 expect(shiftRoadArchive(s,r,t,true)).toBe(true);expect(shiftRoadArchive(s,r,t,false)).toBe(false);
 s.flags[receipt]=2;expect(shiftRoadEarned(s)).toBe(false);s.flags[receipt]=1;expect(shiftRoadEarned(s)).toBe(true);
 s.visited=[road];expect(shiftRoadArchive(s,r,t,true)).toBe(false);
});
