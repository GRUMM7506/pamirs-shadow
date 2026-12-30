import {expect,test} from 'vitest';
import {makeRimNeonRoad} from '../src/world/expedition-rim-neon-road';
import {replayNeonRoad,replayNeonRoadEntrance,replayNeonRoadReturn,replayNeonRoadReadReturn,replayNeonRoadBlocked} from '../src/world/neon-road-replay';
import {parseRoom} from '../src/world/room';
import {newSave} from '../src/game/save';
import type {Ability} from '../src/game/player';
import {neonRoadAllows,neonRoadLinked,neonRoadCrossing,neonRoadArchive} from '../src/story/expedition-neon-road-route';
import {EXPEDITION} from '../src/world/expedition';
const kit=()=>new Set<Ability>(['dash','double']);
const rooms=()=>[EXPEDITION.find(r=>r.id==='c_last_call')!,makeRimNeonRoad(true)] as const;
test.each([1,.5,.125])('actual native dash then consumed double and true read at wind scale %s',scale=>{
 const road=makeRimNeonRoad(true);expect(replayNeonRoad(road,parseRoom(road).map,kit(),scale)).toBe(true);
});
test('normal one-time receipt after three real failures and retry',()=>{
 const road=makeRimNeonRoad(true);expect(replayNeonRoad(road,parseRoom(road).map,kit(),1,['noDash','noDouble','earlyDouble'],false)).toBe(true);
});
test('native Hoodie horizontal blink replacement then owned double',()=>{
 const road=makeRimNeonRoad(true);expect(replayNeonRoad(road,parseRoom(road).map,kit(),1,[],true,true)).toBe(true);
});
test('actual old crank/brackets to entry and both no-kit physical reverse paths',()=>{
 const [call,road]=rooms();expect(neonRoadLinked(road,call)).toBe(true);
 expect(replayNeonRoadEntrance(call,road,kit())).toBe(true);expect(replayNeonRoadReturn(road,call)).toBe(true);expect(replayNeonRoadReadReturn(road,call)).toBe(true);
});
test('missing double or canonical dispatch cannot cross exact physical gate',()=>{
 const [call,road]=rooms();expect(replayNeonRoadBlocked(call,road,new Set(['dash']))).toBe(true);
 expect(replayNeonRoadBlocked(call,road,kit(),0)).toBe(true);expect(replayNeonRoadBlocked(call,road,kit(),'1')).toBe(true);
});
test('strict scoped route and save archive, reverse no kit',()=>{
 const [call,road]=rooms(),s=newSave();s.visited=[call.id,road.id];expect(neonRoadAllows(s)).toBe(false);
 s.abilities=['double'];s.flags.c_dispatch_done=1;expect(neonRoadAllows(s)).toBe(true);
 expect(neonRoadCrossing(call,road,s,'r',60,8)).toBe(true);expect(neonRoadArchive(s,road,call)).toBe(true);
 s.flags.c_dispatch_done=true as unknown as number;expect(neonRoadCrossing(call,road,s,'r',60,8)).toBe(false);
 s.abilities=[];expect(neonRoadCrossing(road,call,s,'l',-1,8)).toBe(true);expect(neonRoadArchive(s,road,call)).toBe(false);
});
