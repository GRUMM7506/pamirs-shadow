import {expect,test} from 'vitest';
import {makeRimCloudRoad} from '../src/world/expedition-rim-cloud-road';
import {makeRimCloudCache} from '../src/world/expedition-rim-cloud-cache';
import {RIM_CLOUD_CACHE_LAYOUT as L,RIM_CLOUD_CACHE_RECEIPT,RIM_CLOUD_CACHE_NOTE} from '../src/world/cloud-rim-cache-route';
import {cloudCacheAllows,cloudCacheArchive,cloudCacheCrossing,cloudCacheDiscovered,cloudCacheHasNote,cloudCacheLinked,cloudCachePassKey} from '../src/story/expedition-cloud-cache-route';
import {replayCloudCache,replayCloudCacheEntrance,replayCloudCacheReturn,replayCloudCacheGalleryReturn,replayCloudCacheBlocked} from '../src/world/cloud-cache-replay';
import {newSave} from '../src/game/save';
import type {RoomDef} from '../src/world/room';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['double']);
function change(d:RoomDef,x:number,y:number,ch:string){d.rows[y]=d.rows[y]!.slice(0,x)+ch+d.rows[y]!.slice(x+1);}
test('real old Road hidden crossing, late consumed Double, both safe misses and genuine return without kit',()=>{
 const road=makeRimCloudRoad(true,true,true),cache=makeRimCloudCache(true);
 expect(cloudCacheLinked(cache,road)).toBe(true);
 expect(replayCloudCacheEntrance(road,cache,kit)).toBe(true);
 expect(replayCloudCache(road,cache,kit,[18,44])).toBe(true);
 expect(replayCloudCache(road,cache,kit,[],false)).toBe(true);
 expect(replayCloudCacheGalleryReturn(cache,road)).toBe(true);
 expect(replayCloudCacheReturn(cache,road)).toBe(true);
},100000);
test('actual cold gate and strict proof, reverse never requires approach or ability',()=>{
 const road=makeRimCloudRoad(true,true,true),cache=makeRimCloudCache(true),s=newSave();
 expect(replayCloudCacheBlocked(road,cache,new Set())).toBe(true);
 expect(replayCloudCacheBlocked(road,cache,kit,false)).toBe(true);
 s.abilities=['double'];s.flags['boss:khurshed']='1' as unknown as number;expect(cloudCacheAllows(s)).toBe(false);
 s.flags['boss:khurshed']=1;expect(cloudCacheAllows(s)).toBe(true);expect(cloudCacheCrossing(road,cache,s,'l',29,8,false)).toBe(false);expect(cloudCacheCrossing(road,cache,s,'l',29,8,true)).toBe(true);
 expect(cloudCacheCrossing(road,cache,s,'l',29,11,true)).toBe(false);expect(cloudCacheCrossing(road,cache,s,'r',29,8,true)).toBe(false);
 s.abilities=[];s.bosses=[];delete s.flags['boss:khurshed'];expect(cloudCacheCrossing(cache,road,s,'r',60,26)).toBe(true);
});
test('archive pass and note strict, old Road unchanged outside exact face, changed collar denies',()=>{
 const old=makeRimCloudRoad(true,true),road=makeRimCloudRoad(true,true,true),cache=makeRimCloudCache(true),s=newSave();
 for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(x!==L.road[0]||y<L.road[1]||y>L.road[2])expect(road.rows[y]![x]).toBe(old.rows[y]![x]);
 s.visited=[road.id,cache.id];expect(cloudCacheDiscovered(s)).toBe(false);s.flags[cloudCachePassKey()]='1' as unknown as number;expect(cloudCacheDiscovered(s)).toBe(false);s.flags[cloudCachePassKey()]=1;expect(cloudCacheDiscovered(s)).toBe(true);
 s.flags[RIM_CLOUD_CACHE_RECEIPT]=1;expect(cloudCacheHasNote(s)).toBe(false);expect(cloudCacheArchive(s,cache,road,true)).toBe(false);
 s.collected.push(RIM_CLOUD_CACHE_NOTE);expect(cloudCacheHasNote(s)).toBe(true);expect(cloudCacheArchive(s,cache,road,false)).toBe(false);expect(cloudCacheArchive(s,cache,road,true)).toBe(true);
 const bad=structuredClone(road);change(bad,L.road[0],L.road[1],'#');expect(cloudCacheLinked(cache,bad)).toBe(false);expect(replayCloudCacheEntrance(bad,cache,kit)).toBe(false);
});
