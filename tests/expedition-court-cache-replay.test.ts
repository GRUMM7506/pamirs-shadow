import {expect,test} from 'vitest';
import {makeRimCourtRoad} from '../src/world/expedition-rim-court-road';
import {makeRimCourtCache} from '../src/world/expedition-rim-court-cache';
import {parseRoom,type RoomDef} from '../src/world/room';
import {replayCourtRoad,replayCourtRoadRetreat} from '../src/world/court-road-replay';
import {replayCourtCache,replayCourtCacheReturn,replayCourtCacheGalleryReturn} from '../src/world/court-cache-replay';
import {courtCacheLinked,courtCacheCrossing,courtCacheDiscovered,courtCachePassKey,courtCacheArchive} from '../src/story/expedition-court-cache-route';
import {courtCacheSeamMounted,courtCacheClaimMounted} from '../src/game/entities/rim-court-cache';
import {COURT_CACHE_SLIP_KEY,courtCacheHasSlip} from '../src/story/expedition-court-cache-reward';
import {RIM_COURT_CACHE_LAYOUT as L,RIM_COURT_CACHE_RECEIPT as receipt} from '../src/world/court-rim-cache-route';
import {HISOR_THRONE_HATCH} from '../src/game/hisor-throne-ending';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['hook','light']);
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('only exact supplied linked third ring, two old rings still native and independent, genuine fresh Hook then Charog and supported read; no-kit reverse and dry retreat',()=>{
 const road=makeRimCourtRoad(true,true,true),cache=makeRimCourtCache(true);
 expect(courtCacheLinked(cache,road)).toBe(true);
 expect(courtCacheSeamMounted({def:road,map:parseRoom(road).map},cache)).toBe(true);
 expect(courtCacheClaimMounted({def:cache,map:parseRoom(cache).map},road)).toBe(true);
 expect(replayCourtRoad(road,parseRoom(road).map,new Set(['hook']),cache)).toBe(true);
 expect(replayCourtRoad(road,parseRoom(road).map,new Set(['hook']))).toBe(false);
 expect(replayCourtRoadRetreat(road,parseRoom(road).map,cache)).toBe(true);
 expect(replayCourtCache(road,cache,kit)).toBe(true);
 for(const missing of [new Set<Ability>(['hook']),new Set<Ability>(['light']),new Set<Ability>()])expect(replayCourtCache(road,cache,missing)).toBe(false);
 expect(replayCourtCacheReturn(cache,road)).toBe(true);
 expect(replayCourtCacheGalleryReturn(cache,road)).toBe(true);
 for(const mutate of [(d:RoomDef)=>d.ents!.push({type:'anchor',x:6,y:5}),(d:RoomDef)=>change(d,...L.ringRoof,'.'),(d:RoomDef)=>change(d,...L.rivetBack,'.'),(d:RoomDef)=>change(d,L.shelf[0],L.shelf[2],'.')]){
  const bad=structuredClone(road);mutate(bad);expect(courtCacheLinked(cache,bad)).toBe(false);expect(replayCourtCache(bad,cache,kit)).toBe(false);expect(replayCourtRoad(bad,parseRoom(bad).map,new Set(['hook']),cache)).toBe(false);
 }
});
test('strict raw hatch, both true own abilities, directional witness and independent hidden discovery/slip archive',()=>{
 const road=makeRimCourtRoad(true,true,true),cache=makeRimCourtCache(true),s=newSave();s.abilities=['hook','light'];
 for(const bad of [0,true,2,'1']){s.flags[HISOR_THRONE_HATCH]=bad as number;expect(courtCacheCrossing(road,cache,s,'l',-1,10,true)).toBe(false);}
 s.flags[HISOR_THRONE_HATCH]=1;
 expect(courtCacheCrossing(road,cache,s,'l',-1,10)).toBe(false);expect(courtCacheCrossing(road,cache,s,'l',-1,10,true)).toBe(true);
 s.abilities=['hook'];expect(courtCacheCrossing(road,cache,s,'l',-1,10,true)).toBe(false);s.abilities=[];s.flags[HISOR_THRONE_HATCH]=0;expect(courtCacheCrossing(cache,road,s,'r',60,27)).toBe(true);
 s.visited=[road.id,cache.id];s.flags[courtCachePassKey()]=true as unknown as number;expect(courtCacheDiscovered(s)).toBe(false);
 s.flags[courtCachePassKey()]=1;expect(courtCacheDiscovered(s)).toBe(true);s.flags[receipt]=1;expect(courtCacheHasSlip(s)).toBe(false);expect(courtCacheArchive(s,cache,road,true)).toBe(false);
 s.collected=[COURT_CACHE_SLIP_KEY];expect(courtCacheHasSlip(s)).toBe(true);expect(courtCacheArchive(s,cache,road,true)).toBe(true);expect(courtCacheArchive(s,cache,road,false)).toBe(false);s.flags[receipt]=2;expect(courtCacheHasSlip(s)).toBe(false);
});
