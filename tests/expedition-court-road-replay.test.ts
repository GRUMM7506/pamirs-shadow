import {expect,test} from 'vitest';
import {makeHisorWatchChange} from '../src/world/expedition-hisor-watch-change';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {parseRoom,type RoomDef} from '../src/world/room';
import {replayCourtRoad,replayCourtRoadEntrance,replayCourtRoadReturn,replayCourtRoadRetreat} from '../src/world/court-road-replay';
import {courtRoadAllows,courtRoadLinked,courtRoadCrossing,courtRoadArchive,courtRoadEarned} from '../src/story/expedition-court-road-route';
import {RIM_COURT_ROAD_LAYOUT as L,RIM_COURT_ROAD_RECEIPT as receipt} from '../src/world/court-rim-road-route';
import {HISOR_THRONE_HATCH,HISOR_THRONE_READY} from '../src/game/hisor-throne-ending';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['hook']);
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('actual two native rings with supported intermediate stop and final read',()=>{
 const road=makeRimCourtRoad(true);expect(replayCourtRoad(road,parseRoom(road).map,kit)).toBe(true);expect(replayCourtRoad(road,parseRoom(road).map,new Set())).toBe(false);
 for(const mutate of [(d:RoomDef)=>d.ents!.push({type:'anchor',x:26,y:17}),(d:RoomDef)=>d.ents!.find(e=>e.type==='anchor'&&e.x===L.second[0])!.y++,(d:RoomDef)=>change(d,...L.firstRoof,'.'),(d:RoomDef)=>change(d,...L.secondRoof,'.'),(d:RoomDef)=>change(d,L.stop[0],L.stop[1]+1,'.')]){const bad=structuredClone(road);mutate(bad);expect(replayCourtRoad(bad,parseRoom(bad).map,kit)).toBe(false);}
});
test('canonical own Hook + raw old hatch only, no Shadow or READY substitute, actual free reverse independent of kit and new approach',()=>{
 const watch=makeHisorWatchChange(true,true,true),road=makeRimCourtRoad(true),s=newSave();s.abilities=['hook'];s.bosses=['shadow'];s.flags[HISOR_THRONE_READY]=1;expect(courtRoadLinked(road,watch)).toBe(true);expect(courtRoadAllows(s)).toBe(false);expect(courtRoadCrossing(watch,road,s,'u',14,-1)).toBe(false);
 for(const bad of [0,true,2,'1']){s.flags[HISOR_THRONE_HATCH]=bad as number;expect(courtRoadAllows(s)).toBe(false);}
 s.flags[HISOR_THRONE_HATCH]=1;expect(courtRoadCrossing(watch,road,s,'u',14,-1)).toBe(true);expect(courtRoadCrossing(watch,road,s,'u',17,-1)).toBe(false);expect(replayCourtRoadEntrance(watch,road,kit)).toBe(true);s.abilities=[];s.flags[HISOR_THRONE_HATCH]=0;expect(courtRoadCrossing(watch,road,s,'u',14,-1)).toBe(false);expect(courtRoadCrossing(road,watch,s,'d',14,34)).toBe(true);expect(replayCourtRoadReturn(road,watch)).toBe(true);expect(replayCourtRoadRetreat(road,parseRoom(road).map)).toBe(true);
 const bad=structuredClone(watch);change(bad,13,1,'#');expect(replayCourtRoadEntrance(bad,road,kit)).toBe(false);expect(replayCourtRoadReturn(road,bad)).toBe(false);
 s.abilities=['hook'];s.flags[HISOR_THRONE_HATCH]=1;s.visited=[watch.id,road.id];expect(courtRoadArchive(s,road,watch,true)).toBe(true);expect(courtRoadArchive(s,road,watch,false)).toBe(false);s.visited=[road.id];expect(courtRoadArchive(s,road,watch,true)).toBe(false);
 for(const bad of [0,true,2,'1']){s.flags[receipt]=bad as number;expect(courtRoadEarned(s)).toBe(false);}s.flags[receipt]=1;expect(courtRoadEarned(s)).toBe(true);
});
