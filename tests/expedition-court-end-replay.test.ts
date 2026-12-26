import {expect,test} from 'vitest';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {makeRimCourtEnd} from '../src/world/expedition-rim-court-end';
import {parseRoom,type RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {replayCourtRoad} from '../src/world/court-road-replay';
import {replayCourtEnd,replayCourtEndEntrance,replayCourtEndReturn,replayCourtEndRetreat} from '../src/world/court-end-replay';
import {courtEndMounted,courtEndOpticsClear,COURT_END_REFLECTION_ANGLE,COURT_END_REST_ANGLE} from '../src/game/entities/rim-court-end';
import {courtEndLinked,courtEndCrossing,courtEndArchive,courtEndPaid,courtEndHasCharm} from '../src/story/expedition-court-end-route';
import {RIM_COURT_ROAD_RECEIPT as approach} from '../src/world/court-rim-road-route';
import {RIM_COURT_END_LAYOUT as L,RIM_COURT_END_RECEIPT as receipt} from '../src/world/court-rim-end-route';
import {COPPER_GLINT_ID} from '../src/game/amulets';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['hook']);
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('authentic native Hook released pop and true hard shelf, fixed physical mirror-angle and both actual LOS segments, old two rings stay native',()=>{
 const road=makeRimCourtRoad(true,true),end=makeRimCourtEnd(true),map=parseRoom(end).map;expect(courtEndMounted({def:end,map})).toBe(true);expect(courtEndOpticsClear({map},COURT_END_REST_ANGLE)).toBe(false);expect(courtEndOpticsClear({map},COURT_END_REFLECTION_ANGLE)).toBe(true);expect(replayCourtEnd(end,map,kit)).toBe(true);expect(replayCourtEnd(end,parseRoom(end).map,new Set())).toBe(false);expect(replayCourtRoad(road,parseRoom(road).map,kit)).toBe(true);
 for(const [x,y] of [[89,20],[101,22]]){const testMap=parseRoom(end).map;testMap.set(x!,y!,T.SOLID);expect(courtEndOpticsClear({map:testMap},COURT_END_REFLECTION_ANGLE)).toBe(false);expect(replayCourtEnd(end,testMap,kit)).toBe(false);}
 for(const mutate of [(d:RoomDef)=>d.ents!.push({type:'anchor',x:90,y:23}),(d:RoomDef)=>change(d,...L.ringRoof,'.'),(d:RoomDef)=>change(d,L.claim[0],L.claim[1]+1,'.')]){const bad=structuredClone(end);mutate(bad);expect(replayCourtEnd(bad,parseRoom(bad).map,kit)).toBe(false);}
});
test('only strict raw approach on e769, independent actual no-kit reverse/retreat, correct independently supplied archive and malformed receipt no charm',()=>{
 const road=makeRimCourtRoad(true,true),end=makeRimCourtEnd(true),s=newSave();expect(courtEndLinked(end,road)).toBe(true);for(const bad of [0,true,2,'1']){s.flags[approach]=bad as number;expect(courtEndCrossing(road,end,s,'u',44,-1)).toBe(false);}s.flags[approach]=1;expect(courtEndCrossing(road,end,s,'u',44,-1)).toBe(true);expect(replayCourtEndEntrance(road,end)).toBe(true);s.flags[approach]=0;expect(courtEndCrossing(end,road,s,'d',74,34)).toBe(true);expect(replayCourtEndReturn(end,road)).toBe(true);expect(replayCourtEndRetreat(end,parseRoom(end).map)).toBe(true);
 const blocked=structuredClone(road);change(blocked,43,1,'#');expect(replayCourtEndEntrance(blocked,end)).toBe(false);expect(replayCourtEndReturn(end,blocked)).toBe(false);
 s.flags[approach]=1;s.visited=[road.id,end.id];expect(courtEndArchive(s,end,road,true)).toBe(true);expect(courtEndArchive(s,end,road,false)).toBe(false);s.visited=[end.id];expect(courtEndArchive(s,end,road,true)).toBe(false);
 s.amulets=[COPPER_GLINT_ID];for(const bad of [0,true,2,'1']){s.flags[receipt]=bad as number;expect(courtEndPaid(s)).toBe(false);expect(courtEndHasCharm(s)).toBe(false);}s.flags[receipt]=1;expect(courtEndHasCharm(s)).toBe(true);s.amulets=[];expect(courtEndHasCharm(s)).toBe(false);
});
