import {expect,test} from 'vitest';
import {makeRimNeonRoad} from '../src/world/expedition-rim-neon-road';
import {makeRimNeonCache} from '../src/world/expedition-rim-neon-cache';
import {replayNeonCache,replayNeonCacheEntrance,replayNeonCacheReturn,replayNeonCacheClaimReturn,replayNeonCacheNegative,replayNeonCacheBlocked} from '../src/world/neon-cache-replay';
import {neonCacheLinked,neonCacheCrossing,neonCacheHasPlate,neonCacheDiscovered,neonCachePassKey} from '../src/story/expedition-neon-cache-route';
import {RIM_NEON_CACHE_RECEIPT,RIM_NEON_CACHE_PLATE,RIM_NEON_CACHE_LAYOUT as L} from '../src/world/neon-rim-cache-route';
import {RIM_NEON_ROAD_RECEIPT} from '../src/world/neon-rim-road-route';
import {RIM_NEON_END_RECEIPT} from '../src/world/neon-rim-end-route';
import {neonCacheJournalEntry} from '../src/ui/neon-cache-journal';
import type {Ability} from '../src/game/player';
import {newSave} from '../src/game/save';
const rooms=()=>[makeRimNeonRoad(true,true,true),makeRimNeonCache(true)] as const;
const kit=()=>new Set<Ability>(['double']);
test('genuine hidden reflection, reversal, owned Double landing and one-time plate without bridge or tea',()=>{
 const [r,c]=rooms();expect(neonCacheLinked(c,r)).toBe(true);
 expect(replayNeonCache(r,c,kit())).toBe(true);expect(replayNeonCache(r,c,kit(),false)).toBe(true);
 expect(replayNeonCacheEntrance(r,c,kit())).toBe(true);expect(replayNeonCacheReturn(c,r)).toBe(true);expect(replayNeonCacheClaimReturn(c,r)).toBe(true);
});
test.each(['single','early','late','no-reflection','false-entry']as const)('actual invalid attempts and false entry deny reward %s',k=>{
 const [r,c]=rooms();expect(replayNeonCacheNegative(r,c,k)).toBe(true);
});
test.each([true,2,'1',0,-1,NaN])('strict canonical dispatch %j denies physical gate',flag=>{
 const [r,c]=rooms();expect(replayNeonCacheBlocked(r,c,kit(),flag)).toBe(true);
});
test('owned Double is required, free return and exact internal face',()=>{
 const [r,c]=rooms(),s=newSave();s.flags.c_dispatch_done=1;s.abilities=['double'];
 expect(replayNeonCacheBlocked(r,c,new Set())).toBe(true);
 expect(neonCacheCrossing(r,c,s,'r',30,9,true)).toBe(true);expect(neonCacheCrossing(r,c,s,'r',30,9,false)).toBe(false);expect(neonCacheCrossing(r,c,s,'r',60,9,true)).toBe(false);
 s.abilities=[];expect(neonCacheCrossing(r,c,s,'r',30,9,true)).toBe(false);expect(neonCacheCrossing(c,r,s,'l',-1,26)).toBe(true);
 expect(neonCacheCrossing(c,r,s,'r',-1,26)).toBe(false);expect(neonCacheCrossing(c,r,s,'l',-1,28)).toBe(false);
});
test('strict hidden discovery and independent actual plate in all languages, old rewards not minted',()=>{
 const [r,c]=rooms(),s=newSave();s.visited=[r.id,c.id];s.flags[RIM_NEON_CACHE_RECEIPT]=1;s.collected.push(RIM_NEON_CACHE_PLATE);
 expect(neonCacheDiscovered(s)).toBe(false);expect(neonCacheHasPlate(s)).toBe(false);expect(neonCacheJournalEntry(s,true,'ru')).toBeNull();
 s.flags[neonCachePassKey()]=1;expect(neonCacheDiscovered(s)).toBe(true);expect(neonCacheHasPlate(s)).toBe(true);
 expect(neonCacheJournalEntry(s,true,'ru')?.title).toBe('Сменная пластина');expect(neonCacheJournalEntry(s,true,'tg')?.title).toBe('Лавҳаи ивазӣ');expect(neonCacheJournalEntry(s,true,'en')?.title).toBe('Spare sign plate');expect(neonCacheJournalEntry(s,false,'en')).toBeNull();
 expect(s.flags[RIM_NEON_ROAD_RECEIPT]).toBeUndefined();expect(s.flags[RIM_NEON_END_RECEIPT]).toBeUndefined();expect(s.collected).toEqual([RIM_NEON_CACHE_PLATE]);s.flags[neonCachePassKey()]=2;expect(neonCacheHasPlate(s)).toBe(false);
});
test('malformed exact high ledge, gate or claim mount fails closed',()=>{
 const [r,c]=rooms();const slat={...r,rows:r.rows.map((row,y)=>y===L.high[2]?row.substring(0,L.high[0])+'.'+row.substring(L.high[0]+1):row)};expect(neonCacheLinked(c,slat)).toBe(false);
 const gate={...r,ents:r.ents?.map(e=>e.flag==='rim_neon_cache:shutter'?{...e,w:2}:e)};expect(neonCacheLinked(c,gate)).toBe(false);
 const duplicate={...r,ents:[...r.ents!,r.ents!.find(e=>e.type==='rimNeonCacheSeam')!]};expect(neonCacheLinked(c,duplicate)).toBe(false);
 const claim={...c,ents:c.ents?.map(e=>e.type==='rimNeonCacheClaim'?{...e,x:e.x+1}:e)};expect(neonCacheLinked(claim,r)).toBe(false);
});
