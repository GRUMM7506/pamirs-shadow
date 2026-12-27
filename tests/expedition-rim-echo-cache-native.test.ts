import {expect,test} from 'vitest';
import {makeRimEchoRoad} from '../src/world/expedition-rim-echo-road';
import {makeRimEchoCache} from '../src/world/expedition-rim-echo-cache';
import {replayEchoCache,replayEchoCacheEntrance,replayEchoCacheReturn,replayEchoCacheClaimReturn,replayEchoCacheBlocked,replayEchoCacheNegative} from '../src/world/echo-cache-replay';
import type {Ability} from '../src/game/player';
import {newSave} from '../src/game/save';
import {echoCacheArchive,echoCacheDiscovered,echoCacheHasFrame,echoCachePassKey,echoCacheLinked,echoCacheCrossing} from '../src/story/expedition-echo-cache-route';
import {RIM_ECHO_CACHE_FRAME,RIM_ECHO_CACHE_RECEIPT,RIM_ECHO_CACHE_INNER_GATE} from '../src/world/echo-rim-cache-route';
const rooms=()=>[makeRimEchoRoad(true,true,true),makeRimEchoCache(true)] as const;
const kit=()=>new Set<Ability>(['light','hook']);
test('actual old Road route, true hidden entry, turn with held light, native crossing, once-only album',()=>{
 const [road,cache]=rooms();expect(replayEchoCacheEntrance(road,cache,kit())).toBe(true);
 expect(replayEchoCache(road,cache,kit())).toBe(true);expect(replayEchoCache(road,cache,kit(),false)).toBe(true);
});
test('no-kit dry return from both entry and real album floor',()=>{
 const [road,cache]=rooms();expect(replayEchoCacheReturn(cache,road)).toBe(true);expect(replayEchoCacheClaimReturn(cache,road)).toBe(true);
});
test.each([{ab:[]},{ab:['light']},{ab:['hook']}] as {ab:Ability[]}[])('missing kit cannot open concealed seam $ab',({ab})=>{
 const [road,cache]=rooms();expect(replayEchoCacheBlocked(road,cache,new Set(ab))).toBe(true);
});
test.each(['right-only','left-only','released','false-entry'] as const)('native optical failure %s cannot open or award',kind=>{
 const [road,cache]=rooms();expect(replayEchoCacheNegative(road,cache,kind)).toBe(true);
});
test('strict discovery, archive and local album, independent prior receipts',()=>{
 const [road,cache]=rooms(),s=newSave();s.abilities=['light','hook'];s.visited=[road.id,cache.id];
 expect(echoCacheDiscovered(s)).toBe(false);expect(echoCacheArchive(s,cache,road,true)).toBe(false);
 s.flags[echoCachePassKey()]=true as unknown as number;expect(echoCacheDiscovered(s)).toBe(false);
 s.flags[echoCachePassKey()]=1;expect(echoCacheDiscovered(s)).toBe(true);expect(echoCacheHasFrame(s)).toBe(false);
 s.collected.push(RIM_ECHO_CACHE_FRAME);expect(echoCacheHasFrame(s)).toBe(false);
 s.flags[RIM_ECHO_CACHE_RECEIPT]='1' as unknown as number;expect(echoCacheHasFrame(s)).toBe(false);
 s.flags[RIM_ECHO_CACHE_RECEIPT]=1;expect(echoCacheHasFrame(s)).toBe(true);expect(echoCacheArchive(s,cache,road,true)).toBe(true);expect(echoCacheArchive(s,cache,road,false)).toBe(false);
 expect(echoCacheCrossing(road,cache,s,'r',60,25,false)).toBe(false);expect(echoCacheCrossing(road,cache,s,'r',60,25,true)).toBe(true);
 s.abilities=[];expect(echoCacheCrossing(cache,road,s,'l',-1,8)).toBe(true);
 cache.ents=cache.ents?.filter(e=>e.flag!==RIM_ECHO_CACHE_INNER_GATE);expect(echoCacheLinked(cache,road)).toBe(false);
});
