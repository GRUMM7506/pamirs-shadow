import {expect,test,vi} from 'vitest';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {makeRimMirrorCache} from '../src/world/expedition-rim-mirror-cache';
import {RIM_MIRROR_ROAD_RECEIPT} from '../src/world/mirror-road-route';
import {RIM_MIRROR_END_RECEIPT} from '../src/world/mirror-end-route';
import {RIM_MIRROR_CACHE_GATE,RIM_MIRROR_CACHE_LAYOUT as L,RIM_MIRROR_CACHE_RECEIPT} from '../src/world/mirror-cache-route';
import {mirrorCacheCrossing,mirrorCacheLinked} from '../src/story/expedition-mirror-cache-route';
import {replayMirrorCache,replayMirrorCacheReturn} from '../src/world/mirror-cache-replay';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const rooms=()=>({road:makeRimMirrorRoad(false,false,true),cache:makeRimMirrorCache(true)});
const receipt='flag:'+RIM_MIRROR_CACHE_RECEIPT;
const start=(r:RoomDef,x:number,y:number)=>{const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(kit:Ability[]=['swim','double'],boss=true,mutation?:(road:RoomDef,cache:RoomDef)=>void){
 const {road,cache}=rooms();start(road,9,10);
 // Independent secret does not need approach/amulet: remove old challenge proof only in fixture.
 road.ents=road.ents!.filter(e=>e.type!=='rimMirrorRoadTrial');
 for(const ability of kit)road.ents!.push({type:'shrine',x:9,y:10,ability});
 if(boss)road.ents!.push({type:'lever',x:9,y:10,flag:'boss:nahang'});
 mutation?.(road,cache);
 return {road,cache,rep:validateWorld([road,cache],{start:road.id,final:cache.id})};
}
test('strict own Swim Double Nahang and exact dry hidden seam; free no-kit return before receipt',()=>{
 const {road,cache}=rooms(),cold={abilities:[] as Ability[],bosses:[] as string[],flags:{}},warm={abilities:['swim','double'] as Ability[],bosses:['nahang'],flags:{}};
 expect(mirrorCacheLinked(cache,road)).toBe(true);expect(mirrorCacheCrossing(road,cache,warm,'l',-1,8)).toBe(true);
 for(const s of [cold,{...warm,abilities:['double'] as Ability[]},{...warm,abilities:['swim'] as Ability[]},{...warm,bosses:[]},{...warm,bosses:[],flags:{'boss:nahang':'1'} as never},{...warm,bosses:[],flags:{'boss:nahang':NaN}}])
  expect(mirrorCacheCrossing(road,cache,s,'l',-1,8)).toBe(false);
 expect(mirrorCacheCrossing(cache,road,cold,'r',60,25)).toBe(true);expect(replayMirrorCacheReturn(cache,road)).toBe(true);
 expect(replayMirrorCacheReturn(cache,road,new Set(['dash']))).toBe(true);
 const bad=structuredClone(road);bad.ents!.find(e=>e.flag===RIM_MIRROR_CACHE_GATE)!.h=4;
 expect(mirrorCacheLinked(cache,bad)).toBe(false);expect(replayMirrorCacheReturn(cache,bad)).toBe(false);
});
test('native opposed current and real air pocket then grounded payout proof; wrong current/actor/mount denied',()=>{
 const {cache}=rooms(),ab=new Set<Ability>(['swim','double']),replay=(d:RoomDef,kit=ab)=>replayMirrorCache(d,parseRoom(d).map,kit);
 expect(replay(cache)).toBe(true);expect(replay(cache,new Set(['double']))).toBe(false);expect(replay(cache,new Set(['swim']))).toBe(false);
 for(const mode of ['missing','duplicate','shifted','missing-current','wrong-surface','wrong-deep','wrong-period','open-sill','dry','filled-pocket','claim']){
  const d=structuredClone(cache),a=d.ents!.find(e=>e.type==='rimMirrorCacheTrial')!,fields=d.ents!.filter(e=>e.type==='current');
  if(mode==='missing')d.ents=d.ents!.filter(e=>e!==a);
  if(mode==='duplicate')d.ents!.push({...a});
  if(mode==='shifted')a.x++;
  if(mode==='missing-current')d.ents=d.ents!.filter(e=>e!==fields[0]);
  if(mode==='wrong-surface')fields[0]!.flow=-L.surfaceFlow;
  if(mode==='wrong-deep')fields[1]!.flow=-L.deepFlow;
  if(mode==='wrong-period')fields[1]!.period=L.period+1;
  if(mode==='open-sill')change(d,L.sill[0],L.sill[1],'.');
  if(mode==='dry')change(d,L.water[0],L.water[1],'.');
  if(mode==='filled-pocket')change(d,L.airPocket[0],L.airPocket[1],'#');
  if(mode==='claim')change(d,L.claim[0],L.claim[1]+1,'.');
  expect(replay(d),mode).toBe(false);
 }
});
test('small-world own full kit earns Cache proof independently of old approach and amulet',()=>{
 const {rep,cache}=slice();expect(rep.reachableRooms).toBe(2);expect(rep.order).toContain(receipt+' ('+cache.id+')');
 expect(rep.order.some(k=>k.startsWith('flag:'+RIM_MIRROR_ROAD_RECEIPT)||k.startsWith('flag:'+RIM_MIRROR_END_RECEIPT))).toBe(false);
 expect(rep.errors.some(e=>e.includes('скрытый водный маршрут')||e.includes('Ключ недостижим: '+receipt))).toBe(false);
},90000);
test('small-world each missing required proof and malformed linked gate deny access rather than generic seam bypass',()=>{
 for(const [kit,boss] of [[['double'],true],[['swim'],true],[['double','swim'],false]] as [Ability[],boolean][]){
  const {rep}=slice(kit,boss);expect(rep.reachableRooms,JSON.stringify({kit,boss,order:rep.order})).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
 const {rep}=slice(['double','swim'],true,r=>{r.ents!.find(e=>e.flag===RIM_MIRROR_CACHE_GATE)!.h=4;});
 expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
test('small-world lawful entry but altered field or removed actual actor cannot award Cache receipt',()=>{
 for(const mutation of [(_r:RoomDef,c:RoomDef)=>{c.ents=c.ents!.filter(e=>e.type!=='rimMirrorCacheTrial');},(_r:RoomDef,c:RoomDef)=>{c.ents!.find(e=>e.type==='current')!.flow=0;}]){
  const {rep}=slice(['swim','double'],true,mutation);expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
  expect(rep.errors).toContainEqual(expect.stringContaining('скрытый водный маршрут и настоящая сухая посадка не подтверждены реальным вводом'));
 }
},90000);
test('small-world no-kit Cache start reaches Road before payout',()=>{
 const {road,cache}=rooms();start(cache,...L.start);
 const rep=validateWorld([road,cache],{start:cache.id,final:road.id});expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
