import {expect,test} from 'vitest';
import {makeRimRiverRoad} from '../src/world/expedition-rim-river-road';
import {makeRimRiverCache} from '../src/world/expedition-rim-river-cache';
import {riverCacheLinked,riverCacheCrossing,riverCacheDiscovered,riverCachePassKey,riverCacheHasBird} from '../src/story/expedition-river-cache-route';
import {replayRiverCache,replayRiverCacheShortTap,replayRiverCacheReturn,replayRiverCacheGalleryReturn} from '../src/world/river-cache-replay';
import {riverRoadCurrentDef} from '../src/game/entities/rim-river-road-trial';
import {RIM_RIVER_CACHE_BIRD,RIM_RIVER_CACHE_RECEIPT} from '../src/world/river-rim-cache-route';
import {newSave} from '../src/game/save';
import type {RoomDef} from '../src/world/room';
const change=(d:RoomDef,x:number,y:number,ch:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);};
test('authored physical swim below root, refill, surface jump, true hidden crossing, claim and no-kit descent & reverse',()=>{
 const road=makeRimRiverRoad(true,true,true),cache=makeRimRiverCache(true);expect(riverCacheLinked(cache,road)).toBe(true);expect(riverRoadCurrentDef({def:road})).toBe(true);
 expect(replayRiverCache(road,cache,new Set(['swim']))).toBe(true);expect(replayRiverCache(road,cache,new Set())).toBe(false);
 expect(replayRiverCacheReturn(cache,road)).toBe(true);expect(replayRiverCacheGalleryReturn(cache,road)).toBe(true);
});
test('releasing the fresh surface jump too early cannot reach the lip or claim the secret',()=>{
 const road=makeRimRiverRoad(true,true,true),cache=makeRimRiverCache(true);
 expect(replayRiverCacheShortTap(road,cache,new Set(['swim']))).toBe(false);expect(replayRiverCache(road,cache,new Set(['swim']))).toBe(true);
});
test('only authored current pair and actual face; strict owned Swim, canonical Boar and fresh real seam',()=>{
 const road=makeRimRiverRoad(true,true,true),cache=makeRimRiverCache(true),s=newSave();s.abilities=['swim'];s.bosses=['boar'];
 expect(riverCacheCrossing(road,cache,s,'l',-1,9,false)).toBe(false);expect(riverCacheCrossing(road,cache,s,'l',-1,9,true)).toBe(true);expect(riverCacheCrossing(road,cache,s,'l',-1,11,true)).toBe(false);
 s.abilities=[];expect(riverCacheCrossing(road,cache,s,'l',-1,9,true)).toBe(false);s.bosses=[];expect(riverCacheCrossing(cache,road,s,'r',60,26,false)).toBe(true);
 for(const mutate of [(d:RoomDef)=>change(d,4,16,'~'),(d:RoomDef)=>change(d,4,17,'#'),(d:RoomDef)=>change(d,2,11,'.'),(d:RoomDef)=>d.ents!.push({type:'current',x:1,y:17,w:7,h:3,flow:-.35,readable:true})]){const bad=structuredClone(road);mutate(bad);expect(riverCacheLinked(cache,bad)).toBe(false);expect(replayRiverCache(bad,cache,new Set(['swim']))).toBe(false);}
 const old=makeRimRiverRoad(true,true);expect(riverRoadCurrentDef({def:old})).toBe(true);old.ents!.push({type:'current',x:1,y:17,w:7,h:3,flow:-.35,readable:true});expect(riverRoadCurrentDef({def:old})).toBe(false);
 s.visited=[road.id,cache.id];s.flags[riverCachePassKey()]=true as unknown as number;expect(riverCacheDiscovered(s)).toBe(false);s.flags[riverCachePassKey()]=1;expect(riverCacheDiscovered(s)).toBe(true);s.flags[RIM_RIVER_CACHE_RECEIPT]=1;expect(riverCacheHasBird(s)).toBe(false);s.collected.push(RIM_RIVER_CACHE_BIRD);expect(riverCacheHasBird(s)).toBe(true);
});
