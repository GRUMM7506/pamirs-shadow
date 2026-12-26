import {expect,test} from 'vitest';
import {T} from '../src/engine/tilemap';
import {parseRoom} from '../src/world/room';
import {makeRimKilnCache} from '../src/world/expedition-rim-kiln-cache';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {replayKilnCache,replayKilnCacheReturn} from '../src/world/kiln-cache-replay';
import {kilnCacheLinked,kilnCacheTraversal,kilnCacheCrossing,kilnCacheDiscovered,kilnCachePaid,kilnCacheArchive,kilnCachePassKey} from '../src/story/expedition-kiln-cache-route';
import {RIM_KILN_CACHE_ROOM as cache,RIM_KILN_CACHE_RECEIPT as receipt} from '../src/world/kiln-rim-cache-route';
import {RIM_KILN_ROAD_ROOM as road} from '../src/world/kiln-rim-road-route';
import {newSave} from '../src/game/save';
const def=()=>makeRimKilnCache(true),rd=()=>makeRimKilnRoad(true,true,true);
test('real native actor reveal, two separate slab removals, supported claim; physical mutation and missing Light denied',()=>{
 const r=def();expect(replayKilnCache(r,parseRoom(r).map,new Set(['light']))).toBe(true);
 expect(replayKilnCache(r,parseRoom(r).map,new Set())).toBe(false);
 const m=parseRoom(r).map;m.set(13,9,T.SOLID);expect(replayKilnCache(r,m,new Set(['light']))).toBe(false);
 const m2=parseRoom(r).map;m2.set(10,7,T.SOLID);expect(replayKilnCache(r,m2,new Set(['light']))).toBe(false);
 const missing={...r,ents:r.ents?.filter(e=>e.type!=='rimKilnCacheTrial')};expect(replayKilnCache(missing,parseRoom(missing).map,new Set(['light']))).toBe(false);
});
test('strict real directed link, own Light and canonical Bronze, physical free return independent of kit',()=>{
 const c=def(),r=rd(),s=newSave();
 expect(kilnCacheLinked(c,r)).toBe(true);expect(kilnCacheLinked(c,makeRimKilnRoad(true,true))).toBe(false);
 expect(kilnCacheTraversal(r,c,s)).toBe(false);expect(kilnCacheTraversal(c,r,s)).toBe(true);expect(replayKilnCacheReturn(c,r)).toBe(true);
 s.abilities=['light'];s.flags['boss:bronze']='1' as unknown as number;expect(kilnCacheTraversal(r,c,s)).toBe(false);
 s.bosses=['bronze'];expect(kilnCacheTraversal(r,c,s)).toBe(true);expect(kilnCacheCrossing(r,c,s,'l',0,8)).toBe(true);expect(kilnCacheCrossing(r,c,s,'r',0,8)).toBe(false);
});
test('strict independent pass and reward, old rooted archive only, malformed receipt cannot restore',()=>{
 const s=newSave(),c=def(),r=rd();s.visited=[road,cache];s.flags[receipt]=1;
 expect(kilnCachePaid(s)).toBe(true);expect(kilnCacheDiscovered(s)).toBe(false);expect(kilnCacheArchive(s,c,r,true)).toBe(false);
 s.flags[kilnCachePassKey()]=1;expect(kilnCacheDiscovered(s)).toBe(true);expect(kilnCacheArchive(s,c,r,true)).toBe(true);expect(kilnCacheArchive(s,c,r,false)).toBe(false);
 s.flags[receipt]=2;expect(kilnCachePaid(s)).toBe(false);expect(kilnCacheArchive(s,c,r,true)).toBe(false);
});
