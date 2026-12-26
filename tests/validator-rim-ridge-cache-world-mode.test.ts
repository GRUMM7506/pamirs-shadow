import {expect,test,vi} from 'vitest';
import type {RoomDef} from '../src/world/room';

// tools/validate.ts --expedition and staged validator tools pass an explicit world
// even when the default registry remains Classic. Native proof must use that slice.
test.each(['classic','expedition'])('registered Ridge Cache native replay is independent of the active %s registry', async mode=>{
 vi.stubEnv('PAMIR_WORLD',mode);
 vi.resetModules();
 try {
  const {EXPEDITION}=await import('../src/world/expedition');
  const {getRoom}=await import('../src/world/world');
  const {RIM_RIDGE_ROOM}=await import('../src/world/ridge-route');
  const {RIM_RIDGE_CACHE_ROOM,RIM_RIDGE_CACHE_GATE,RIM_RIDGE_CACHE_LAYOUT:L}=await import('../src/world/ridge-cache-route');
  const {replayRidgeCache,replayRidgeCacheReturn}=await import('../src/world/ridge-cache-replay');
  const road=EXPEDITION.find(d=>d.id===RIM_RIDGE_ROOM)!;
  const cache=EXPEDITION.find(d=>d.id===RIM_RIDGE_CACHE_ROOM)!;
  expect([!!getRoom(road.id),!!getRoom(cache.id)]).toEqual(mode==='classic'?[false,false]:[true,true]);
  const wall=new Set(['wall'] as const);
  expect(replayRidgeCache(road,cache,wall)).toBe(true);
  expect(replayRidgeCache(road,cache,new Set())).toBe(false);
  expect(replayRidgeCacheReturn(cache,road)).toBe(true);
  expect(replayRidgeCacheReturn(cache,road,new Set(['dash']))).toBe(true);
  const changed=(def:RoomDef,x:number,y:number,c:string)=>{
   const d=structuredClone(def);d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);return d;
  };
  expect(replayRidgeCache(changed(road,L.grip[0],L.grip[1],'.'),cache,wall)).toBe(false);
  expect(replayRidgeCache(road,changed(cache,L.claim[0],L.claim[1]+1,'.'),wall)).toBe(false);
  // An actual malformed passed-pair gate cannot borrow the intact live registry.
  const badRoad=structuredClone(road);
  badRoad.ents!.find(e=>e.flag===RIM_RIDGE_CACHE_GATE)!.h=4;
  expect(replayRidgeCache(badRoad,cache,wall)).toBe(false);
  expect(replayRidgeCacheReturn(cache,badRoad)).toBe(false);
 } finally {vi.unstubAllEnvs();vi.resetModules();}
},90000);
