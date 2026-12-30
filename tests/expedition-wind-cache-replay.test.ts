import {T} from '../src/engine/tilemap';
import {windCacheSeamMounted} from '../src/game/entities/rim-wind-cache';
import {expect,test} from 'vitest';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {makeRimWindCache} from '../src/world/expedition-rim-wind-cache';
import {parseRoom,type RoomDef} from '../src/world/room';
import {windRoadMounted} from '../src/game/entities/rim-wind-road';
import {replayWindRoad} from '../src/world/wind-road-replay';
import {replayWindCache,replayWindCacheReturn,replayWindCacheGalleryReturn} from '../src/world/wind-cache-replay';
import {RIM_WIND_CACHE_LAYOUT as L,RIM_WIND_CACHE_RECEIPT as receipt} from '../src/world/wind-rim-cache-route';
import {windCacheLinked,windCacheCrossing,windCachePaid,windCacheHasPatch,windCacheDiscovered,windCachePassKey,windCacheArchive,WIND_CACHE_PATCH_KEY} from '../src/story/expedition-wind-cache-route';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['hook']);
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('both old rings unchanged with exact supplied third only, all profiles; rejects absent, altered or extra physical rings',()=>{
 const road=makeRimWindRoad(true,true,true),cache=makeRimWindCache(true),old=makeRimWindRoad(true,true);expect(windCacheLinked(cache,road)).toBe(true);expect(windRoadMounted({def:road,map:parseRoom(road).map},cache)).toBe(true);expect(windRoadMounted({def:road,map:parseRoom(road).map})).toBe(false);expect(windRoadMounted({def:old,map:parseRoom(old).map})).toBe(true);
 for(const scale of [0,.25,1,1.5])expect(replayWindRoad(road,parseRoom(road).map,kit,scale,cache),String(scale)).toBe(true);
 for(const mutate of [(d:RoomDef)=>{d.ents!.push({type:'anchor',x:48,y:4});},(d:RoomDef)=>{d.ents!.find(e=>e.type==='anchor'&&e.x===L.ring[0])!.y++;},(d:RoomDef)=>change(d,...L.ringRoof,'.'),(d:RoomDef)=>change(d,L.ring[0],L.ring[1]-1,'#')]){const bad=structuredClone(road);mutate(bad);expect(windCacheLinked(cache,bad)).toBe(false);expect(windRoadMounted({def:bad,map:parseRoom(bad).map},cache)).toBe(false);expect(replayWindRoad(bad,parseRoom(bad).map,kit,1,cache)).toBe(false);expect(replayWindCache(bad,cache,kit)).toBe(false);}
});
test('native third-ring actual transfer and cache claim, each profile, actual no-kit return and exact strict gate',()=>{
 const road=makeRimWindRoad(true,true,true),cache=makeRimWindCache(true),s=newSave();s.abilities=['hook'];s.bosses=['leopard'];
 expect(windCacheCrossing(road,cache,s,'u',44,-1,false)).toBe(false);expect(windCacheCrossing(road,cache,s,'u',44,-1,true)).toBe(true);expect(windCacheCrossing(road,cache,s,'u',47,-1,true)).toBe(false);expect(windCacheCrossing(road,cache,s,'d',44,-1,true)).toBe(false);
 for(const scale of [0,.25,1,1.5])expect(replayWindCache(road,cache,kit,scale),String(scale)).toBe(true);s.abilities=[];expect(windCacheCrossing(road,cache,s,'u',44,-1,true)).toBe(false);expect(windCacheCrossing(cache,road,s,'d',14,34,false)).toBe(true);expect(replayWindCache(road,cache,new Set())).toBe(false);expect(replayWindCacheReturn(cache,road)).toBe(true);expect(replayWindCacheGalleryReturn(cache,road)).toBe(true);
 const blocked=structuredClone(cache);change(blocked,L.bottom[0],L.bottom[2],'#');expect(replayWindCache(road,blocked,kit)).toBe(false);expect(replayWindCacheReturn(blocked,road)).toBe(false);
});
test('strict passage, raw numeric receipt, actual collected key and rooted archive independently required',()=>{
 const road=makeRimWindRoad(true,true,true),cache=makeRimWindCache(true),s=newSave();s.abilities=['hook'];s.bosses=['leopard'];s.visited=[road.id,cache.id];s.flags[windCachePassKey()]=true as unknown as number;expect(windCacheDiscovered(s)).toBe(false);s.flags[windCachePassKey()]=1;expect(windCacheDiscovered(s)).toBe(true);
 for(const bad of [true,2,'1']){s.flags[receipt]=bad as number;s.collected=[WIND_CACHE_PATCH_KEY];expect(windCachePaid(s)).toBe(false);expect(windCacheHasPatch(s)).toBe(false);expect(windCacheArchive(s,cache,road,true)).toBe(false);}
 s.flags[receipt]=1;s.collected=[];expect(windCachePaid(s)).toBe(true);expect(windCacheHasPatch(s)).toBe(false);expect(windCacheArchive(s,cache,road,true)).toBe(false);s.collected=[WIND_CACHE_PATCH_KEY];expect(windCacheHasPatch(s)).toBe(true);expect(windCacheArchive(s,cache,road,true)).toBe(true);expect(windCacheArchive(s,cache,road,false)).toBe(false);s.visited=[cache.id];expect(windCacheArchive(s,cache,road,true)).toBe(false);
});

test('actual mutable map of exact paired Road must retain the real roof, empty chain and both one-way shelves even when authored rows remain valid',()=>{
 const road=makeRimWindRoad(true,true,true),cache=makeRimWindCache(true),map=parseRoom(road).map,p={def:road,map};
 expect(windCacheLinked(cache,road)).toBe(true);expect(windCacheSeamMounted(p,cache)).toBe(true);expect(windRoadMounted(p,cache)).toBe(true);
 for(const [x,y,v] of [[...L.ringRoof,T.EMPTY],[L.ring[0],L.ring[1]-1,T.SOLID],[L.shelf[0],L.shelf[2],T.EMPTY],[L.roadTread[0],L.roadTread[2],T.SOLID]]){const original=map.raw(x!,y!);map.set(x!,y!,v!);expect(windCacheLinked(cache,road)).toBe(true);expect(windCacheSeamMounted(p,cache)).toBe(false);expect(windRoadMounted(p,cache)).toBe(false);map.set(x!,y!,original);expect(windCacheSeamMounted(p,cache)).toBe(true);}
});
