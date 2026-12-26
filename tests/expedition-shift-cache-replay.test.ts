import {expect,test} from 'vitest';
import {makeRimShiftCache} from '../src/world/expedition-rim-shift-cache';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {makeRimShiftEnd} from '../src/world/expedition-rim-shift-end';
import {replayShiftCache,replayShiftCacheReturn} from '../src/world/shift-cache-replay';
import {replayShiftRoad} from '../src/world/shift-road-replay';
import {shiftCacheLinked,shiftCacheTraversal,shiftCacheCrossing,shiftCacheDiscovered,shiftCachePassKey,shiftCachePaid,shiftCacheArchive} from '../src/story/expedition-shift-cache-route';
import {RIM_SHIFT_CACHE_RECEIPT as receipt} from '../src/world/shift-rim-cache-route';
import {FANN_ECHO_FLAG} from '../src/world/fann-echo';
import {newSave} from '../src/game/save';
import {parseRoom} from '../src/world/room';
import type {Ability} from '../src/game/player';
const kit=new Set<Ability>(['light','double']);
const pair=()=>[makeRimShiftRoad(true,true,true),makeRimShiftCache(true)] as const;
test('actual native echo tap, Light, owned Double from quiet mark, actual downward passage and fresh crew sheet',()=>{
 const [r,c]=pair();expect(shiftCacheLinked(c,r)).toBe(true);expect(replayShiftCache(r,c,kit)).toBe(true);
 expect(replayShiftCache(r,c,new Set(['light']))).toBe(false);expect(replayShiftCache(r,c,new Set(['double']))).toBe(false);
 expect(replayShiftCache({...r,ents:[...(r.ents??[]),{type:'rimShiftCacheSeam',x:80,y:11}]},c,kit)).toBe(false);
 expect(replayShiftCache(r,{...c,ents:[...(c.ents??[]),{type:'rimShiftCacheClaim',x:40,y:29}]},kit)).toBe(false);
});
test('strict passage and owned gates, free reciprocal physical return with no kit',()=>{
 const [r,c]=pair(),s=newSave();s.abilities=['light','double'];s.flags[FANN_ECHO_FLAG]=1;
 expect(shiftCacheTraversal(r,c,s)).toBe(false);expect(shiftCacheTraversal(r,c,s,true)).toBe(true);
 expect(shiftCacheCrossing(r,c,s,'d',74,17,true)).toBe(true);expect(shiftCacheCrossing(r,c,s,'d',72,17,true)).toBe(false);
 expect(shiftCacheLinked(c,makeRimShiftRoad(true,true))).toBe(false);expect(shiftCacheLinked({...c,x:c.x+1},r)).toBe(false);
 for(const v of [NaN,Infinity,0,-1,true,'1']){s.flags[FANN_ECHO_FLAG]=v as number;expect(shiftCacheTraversal(r,c,s,true)).toBe(false);}
 s.abilities=[];expect(shiftCacheTraversal(c,r,s)).toBe(true);expect(replayShiftCacheReturn(c,r)).toBe(true);
});
test('previous real bridge remains after independent exact secret, malformed discovery and unclaimed archive denied',()=>{
 const [r,c]=pair();expect(replayShiftRoad(r,parseRoom(r).map,kit,makeRimShiftEnd(true))).toBe(true);
 const s=newSave();s.visited=[r.id,c.id];expect(shiftCacheDiscovered(s)).toBe(false);
 s.flags[shiftCachePassKey()]=true as unknown as number;expect(shiftCacheDiscovered(s)).toBe(false);
 s.flags[shiftCachePassKey()]=1;expect(shiftCacheDiscovered(s)).toBe(true);expect(shiftCacheArchive(s,c,r,true)).toBe(false);
 s.flags[receipt]='1' as unknown as number;expect(shiftCachePaid(s)).toBe(false);s.flags[receipt]=1;expect(shiftCacheArchive(s,c,r,true)).toBe(true);expect(shiftCacheArchive(s,c,r,false)).toBe(false);
});
