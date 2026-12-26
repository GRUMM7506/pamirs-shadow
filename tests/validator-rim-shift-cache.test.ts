import {expect,test,vi} from 'vitest';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {makeRimShiftCache} from '../src/world/expedition-rim-shift-cache';
import {RIM_SHIFT_CACHE_GATE,RIM_SHIFT_CACHE_LAYOUT as L,RIM_SHIFT_CACHE_RECEIPT} from '../src/world/shift-rim-cache-route';
import {RIM_SHIFT_ROAD_RECEIPT} from '../src/world/shift-rim-road-route';
import {RIM_SHIFT_END_RECEIPT} from '../src/world/shift-rim-end-route';
import {shiftCacheCrossing,shiftCacheLinked,shiftCacheDiscovered,shiftCachePassKey} from '../src/story/expedition-shift-cache-route';
import {replayShiftCache,replayShiftCacheReturn} from '../src/world/shift-cache-replay';
import {validateWorld} from '../src/world/validator';
import type {RoomDef} from '../src/world/room';
import type {Ability} from '../src/game/player';
const receipt='flag:'+RIM_SHIFT_CACHE_RECEIPT;
const rooms=()=>({road:makeRimShiftRoad(false,false,true),cache:makeRimShiftCache(true)});
const start=(r:RoomDef,x:number,y:number)=>{const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(kit:Ability[]=['light','double'],echo=true,mutation?:(r:ReturnType<typeof rooms>)=>void,reverse=false){
 const r=rooms();
 if(reverse)start(r.cache,...L.start);
 else{
  start(r.road,...L.control);
  for(const ability of kit)r.road.ents!.push({type:'shrine',x:L.control[0],y:L.control[1],ability});
  if(echo)r.road.ents!.push({type:'lever',x:L.control[0],y:L.control[1],flag:'fann_echo_addressed'});
  // The two western bridge beams are a different optional trial.
  r.road.ents=r.road.ents!.filter(e=>e.type!=='rimShiftRoadTrial');
 }
 mutation?.(r);
 return {r,rep:validateWorld([r.road,r.cache],{start:reverse?r.cache.id:r.road.id,final:reverse?r.road.id:r.cache.id})};
}
test('actual hidden cache edge is independent of bridge or Gul victory; only own kit and Echo',()=>{
 const {r,rep}=slice();
 expect(rep.reachableRooms,JSON.stringify(rep.errors)).toBe(2);expect(rep.order).toContain(receipt+' ('+r.cache.id+')');
 expect(rep.order.some(k=>k.startsWith('flag:'+RIM_SHIFT_ROAD_RECEIPT)||k.startsWith('flag:'+RIM_SHIFT_END_RECEIPT))).toBe(false);
},90000);
test('cold each missing prerequisite or actual third-beam alteration cannot borrow generic hidden boundary',()=>{
 for(const [kit,echo] of [[['light'],true],[['double'],true],[['light','double'],false]] as [Ability[],boolean][]){
  const {rep}=slice(kit,echo);expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
 const {rep}=slice(['light','double'],true,r=>change(r.road,L.beam[0],L.beam[2],'.'));
 expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
test('actual cache start can return without kit or earning visit receipt',()=>{
 const {rep}=slice([],false,undefined,true);
 expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
test('strict linked paired gate and locally armed state, explicit replay denies malformed pair',()=>{
 const {road,cache}=rooms(),kit=['light','double'] as Ability[];
 const warm={abilities:kit,flags:{fann_echo_addressed:1}};
 expect(shiftCacheLinked(cache,road)).toBe(true);
 expect(shiftCacheCrossing(road,cache,warm,'d',74,17,false)).toBe(false);
 expect(shiftCacheCrossing(road,cache,warm,'d',74,17,true)).toBe(true);
 for(const raw of [true,'1',0,NaN,Infinity])expect(shiftCacheCrossing(road,cache,{abilities:kit,flags:{fann_echo_addressed:raw} as never},'d',74,17,true)).toBe(false);
 expect(shiftCacheCrossing(cache,road,{abilities:[],flags:{}},'u',14,0)).toBe(true);
 expect(replayShiftCache(road,cache,new Set(kit))).toBe(true);
 expect(replayShiftCacheReturn(cache,road)).toBe(true);
 const gate=structuredClone(road);gate.ents!.find(e=>e.flag===RIM_SHIFT_CACHE_GATE)!.w=3;
 expect(replayShiftCache(gate,cache,new Set(kit))).toBe(false);expect(replayShiftCacheReturn(cache,gate)).toBe(false);
 const pass=shiftCachePassKey();
 for(const raw of [undefined,true,'1',2,0])expect(shiftCacheDiscovered({visited:[road.id,cache.id],flags:{[pass]:raw} as never})).toBe(false);
 expect(shiftCacheDiscovered({visited:[road.id,cache.id],flags:{[pass]:1}})).toBe(true);
});
test.each(['classic','expedition'])('explicit supplied rooms, no live global fallback: %s',async mode=>{
 vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();
 try{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {getRoom}=await import('../src/world/world');
  const {replayShiftCache:run,replayShiftCacheReturn:back}=await import('../src/world/shift-cache-replay');
  const road=EXPEDITION.find(d=>d.id==='rim_shift_road')!,cache=EXPEDITION.find(d=>d.id==='rim_shift_cache')!;
  expect(!!getRoom(cache.id)).toBe(mode==='expedition');
  const kit=new Set<Ability>(['light','double']);
  expect(run(road,cache,kit)).toBe(true);expect(back(cache,road)).toBe(true);
  const bad=structuredClone(cache);change(bad,L.roof[0],L.roof[2],'#');
  expect(run(road,bad,kit)).toBe(false);expect(back(bad,road)).toBe(false);
 }finally{vi.unstubAllEnvs();vi.resetModules();}
},90000);
