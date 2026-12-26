import {expect,test} from 'vitest';
import {makeRimRiverRoad} from '../src/world/expedition-rim-river-road';
import {makeTugaiMoor} from '../src/world/expedition-tugai-moor';
import {parseRoom,type RoomDef} from '../src/world/room';
import {replayRiverRoad,replayRiverRoadEntrance,replayRiverRoadReturn,replayRiverRoadRetreat} from '../src/world/river-road-replay';
import {riverRoadLinked,riverRoadAllows,riverRoadCrossing,riverRoadArchive,riverRoadEarned} from '../src/story/expedition-river-road-route';
import {riverRoadTrialMounted} from '../src/game/entities/rim-river-road-trial';
import {RIM_RIVER_ROAD_LAYOUT as L,RIM_RIVER_ROAD_RECEIPT as receipt} from '../src/world/river-rim-road-route';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['swim']);
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('two actual continuous submerged root crossings and real pocket refill, surface leap, dry ladder read with owned Swim only; actual free reverse',()=>{
 const road=makeRimRiverRoad(true),moor=makeTugaiMoor(true,true,true),map=parseRoom(road).map;
 expect(riverRoadLinked(road,moor)).toBe(true);expect(riverRoadTrialMounted({def:road,map})).toBe(true);
 expect(replayRiverRoad(road,map,kit)).toBe(true);expect(replayRiverRoad(road,parseRoom(road).map,new Set())).toBe(false);
 expect(replayRiverRoadEntrance(moor,road,kit)).toBe(true);expect(replayRiverRoadReturn(road,moor)).toBe(true);expect(replayRiverRoadRetreat(road,parseRoom(road).map)).toBe(true);
 for(const mutate of [(d:RoomDef)=>change(d,L.firstRoot[0],L.firstRoot[1],'.'),(d:RoomDef)=>change(d,L.secondRoot[0],L.secondRoot[1],'.'),(d:RoomDef)=>change(d,L.pocket[0],L.pocket[1],'~'),(d:RoomDef)=>change(d,L.under[0],L.under[1],'.'),(d:RoomDef)=>d.ents!.push({type:'rimRiverRoadTrial',x:19,y:24})]){
  const bad=structuredClone(road);mutate(bad);expect(replayRiverRoad(bad,parseRoom(bad).map,kit)).toBe(false);
 }
});
test('strict own Swim and canonical Boar only, truthful directed gate, no fare/Double, exact raw approach/linked old archive',()=>{
 const road=makeRimRiverRoad(true),moor=makeTugaiMoor(true,true,true),s=newSave();s.abilities=['swim'];
 for(const bad of [0,false,-1,NaN,Infinity,'1']){s.flags['boss:boar']=bad as number;expect(riverRoadAllows(s)).toBe(false);expect(riverRoadCrossing(moor,road,s,'u',14,-1)).toBe(false);}
 s.flags['boss:boar']=1;expect(riverRoadAllows(s)).toBe(true);expect(riverRoadCrossing(moor,road,s,'u',14,-1)).toBe(true);expect(riverRoadCrossing(moor,road,s,'u',17,-1)).toBe(false);
 s.flags['boss:boar']=0;s.bosses=['boar'];expect(riverRoadAllows(s)).toBe(true);s.abilities='swim' as unknown as typeof s.abilities;expect(riverRoadAllows(s)).toBe(false);
 s.abilities=['swim'];s.visited=[moor.id,road.id];expect(riverRoadArchive(s,road,moor,true)).toBe(true);expect(riverRoadArchive(s,road,moor,false)).toBe(false);
 s.flags[receipt]=true as unknown as number;expect(riverRoadEarned(s)).toBe(false);s.flags[receipt]=1;expect(riverRoadEarned(s)).toBe(true);
 s.abilities=[];s.bosses=[];expect(riverRoadCrossing(road,moor,s,'d',14,34)).toBe(true);expect(riverRoadCrossing(moor,road,s,'u',14,-1)).toBe(false);
 const blocked=structuredClone(moor);change(blocked,13,1,'#');expect(riverRoadLinked(road,blocked)).toBe(false);expect(replayRiverRoadReturn(road,blocked)).toBe(false);
});
