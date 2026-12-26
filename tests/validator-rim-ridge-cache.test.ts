import {expect,test,vi} from 'vitest';
import {makeRimRidgeRoad} from '../src/world/expedition-rim-ridge-road';
import {makeRimRidgeCache} from '../src/world/expedition-rim-ridge-cache';
import {RIM_RIDGE_CACHE_GATE,RIM_RIDGE_CACHE_LAYOUT as L,RIM_RIDGE_CACHE_RECEIPT} from '../src/world/ridge-cache-route';
import {RIM_RIDGE_APPROACH} from '../src/world/ridge-route';
import {RIM_RIDGE_PAYOFF} from '../src/world/ridge-end-route';
import {ridgeCacheCrossing,ridgeCacheLinked} from '../src/story/expedition-ridge-cache-route';
import {replayRidgeCache,replayRidgeCacheReturn} from '../src/world/ridge-cache-replay';
import {validateWorld} from '../src/world/validator';
import type {RoomDef} from '../src/world/room';
import type {Ability} from '../src/game/player';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const rooms=()=>({road:makeRimRidgeRoad(false,false,true),cache:makeRimRidgeCache(true)});
const receipt='flag:'+RIM_RIDGE_CACHE_RECEIPT;
const start=(r:RoomDef,x:number,y:number)=>{
 const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});
};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(wall=true,dev=true,damageGrip=false,disableApproach=false){
 const {road,cache}=rooms();start(road,...L.control);
 if(wall)road.ents!.push({type:'shrine',x:L.control[0],y:L.control[1],ability:'wall'});
 if(dev)road.ents!.push({type:'lever',x:L.control[0],y:L.control[1],flag:'boss:dev'});
 if(damageGrip)change(road,L.grip[0],L.grip[1],'.');
 if(disableApproach)road.ents=road.ents!.filter(e=>e.type!=='rimRidgeTrial');
 return {road,cache,rep:validateWorld([road,cache],{start:road.id,final:cache.id})};
}

test('actual native outbound launch and zero-kit return; raw lookalikes and unauthorized direction denied',()=>{
 const {road,cache}=rooms(),cold={abilities:[] as Ability[],bosses:[] as string[],flags:{}},warm={abilities:['wall'] as Ability[],bosses:['dev'],flags:{}};
 expect(ridgeCacheLinked(cache,road)).toBe(true);
 expect(ridgeCacheCrossing(road,cache,warm,'l',29,8,false)).toBe(false);
 expect(ridgeCacheCrossing(road,cache,warm,'l',29,8,true)).toBe(true);
 for(const s of [cold,{...warm,abilities:[]},{...warm,bosses:[]},{...warm,bosses:[],flags:{'boss:dev':'1'} as never},{...warm,bosses:[],flags:{'boss:dev':NaN}}])
  expect(ridgeCacheCrossing(road,cache,s,'l',29,8,true)).toBe(false);
 expect(ridgeCacheCrossing(cache,road,cold,'r',60,25)).toBe(true);
 expect(replayRidgeCache(road,cache,new Set(['wall']))).toBe(true);
 expect(replayRidgeCache(road,cache,new Set())).toBe(false);
 expect(replayRidgeCacheReturn(cache,road)).toBe(true);
 expect(replayRidgeCacheReturn(cache,road,new Set(['dash']))).toBe(true);
});
test('real replay denies malformed face, altered grip, missing or shifted proof actor and claim mount',()=>{
 const {road,cache}=rooms(),wall=new Set<Ability>(['wall']);
 const badRoad=structuredClone(road);change(badRoad,L.grip[0],L.grip[1],'.');
 expect(replayRidgeCache(badRoad,cache,wall)).toBe(false);
 const wrongGate=structuredClone(road);wrongGate.ents!.find(e=>e.flag===RIM_RIDGE_CACHE_GATE)!.h=4;
 expect(ridgeCacheLinked(cache,wrongGate)).toBe(false);expect(replayRidgeCache(wrongGate,cache,wall)).toBe(false);expect(replayRidgeCacheReturn(cache,wrongGate)).toBe(false);
 for(const type of ['rimRidgeCacheSeam','rimRidgeCacheClaim']){
  const d=structuredClone(type==='rimRidgeCacheSeam'?road:cache);
  const e=d.ents!.find(e=>e.type===type)!;e.x++;
  expect(replayRidgeCache(type==='rimRidgeCacheSeam'?d:road,type==='rimRidgeCacheClaim'?d:cache,wall)).toBe(false);
 }
 const shelf=structuredClone(cache);change(shelf,L.claim[0],L.claim[1]+1,'.');expect(replayRidgeCache(road,shelf,wall)).toBe(false);
});
test('small-world Wall+Dev hidden native edge earns cache independently of approach and belt',()=>{
 const {rep,cache}=slice(true,true,false,true);
 expect(rep.reachableRooms).toBe(2);expect(rep.order).toContain(receipt+' ('+cache.id+')');
 expect(rep.order.some(k=>k.startsWith('flag:'+RIM_RIDGE_APPROACH)||k.startsWith('flag:'+RIM_RIDGE_PAYOFF))).toBe(false);
 expect(rep.errors.some(e=>e.includes('скрытый отскок')||e.includes('Ключ недостижим: '+receipt))).toBe(false);
},90000);
test('small-world cold Wall-only or Dev-only or broken actual grip cannot use generic hidden boundary',()=>{
 for(const [wall,dev,damaged] of [[true,false,false],[false,true,false],[true,true,true]]){
  const {rep}=slice(wall,dev,damaged);
  expect(rep.reachableRooms,JSON.stringify({wall,dev,damaged,order:rep.order})).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
  if(damaged)expect(rep.errors).toContainEqual(expect.stringContaining('скрытый отскок и награда не подтверждены реальным вводом'));
 }
},90000);
test('small-world actual Cache start independent no-kit free return, receipt not earned by visit',()=>{
 const {road,cache}=rooms();start(cache,...L.start);
 const rep=validateWorld([road,cache],{start:cache.id,final:road.id});
 expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
