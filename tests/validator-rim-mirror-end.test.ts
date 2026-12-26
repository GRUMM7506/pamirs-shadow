import {expect,test,vi} from 'vitest';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {makeRimMirrorEnd} from '../src/world/expedition-rim-mirror-end';
import {RIM_MIRROR_ROAD_RECEIPT} from '../src/world/mirror-road-route';
import {RIM_MIRROR_END_GATE,RIM_MIRROR_END_LAYOUT as L,RIM_MIRROR_END_RECEIPT} from '../src/world/mirror-end-route';
import {mirrorEndCrossing,mirrorEndLinked} from '../src/story/expedition-mirror-end-route';
import {replayMirrorEnd,replayMirrorEndReturn} from '../src/world/mirror-end-replay';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const rooms=()=>({road:makeRimMirrorRoad(false,true),end:makeRimMirrorEnd(true)});
const receipt='flag:'+RIM_MIRROR_END_RECEIPT;
const start=(r:RoomDef,x:number,y:number)=>{const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(approach=true,double=true,mutation?:(d:RoomDef)=>void){
 const {road,end}=rooms();start(road,44,14);
 if(approach)road.ents!.push({type:'lever',x:44,y:14,flag:RIM_MIRROR_ROAD_RECEIPT});
 if(double)road.ents!.push({type:'shrine',x:44,y:14,ability:'double'});
 mutation?.(end);
 return {road,end,rep:validateWorld([road,end],{start:road.id,final:end.id})};
}
test('strict raw receipt only exact paired entrance and authentic free no kit return',()=>{
 const {road,end}=rooms();expect(mirrorEndLinked(end,road)).toBe(true);
 for(const raw of [undefined,0,true,'1',2,-1,NaN])expect(mirrorEndCrossing(road,end,{flags:{[RIM_MIRROR_ROAD_RECEIPT]:raw} as never},'u',44,0)).toBe(false);
 expect(mirrorEndCrossing(road,end,{flags:{[RIM_MIRROR_ROAD_RECEIPT]:1}},'u',44,0)).toBe(true);
 expect(mirrorEndCrossing(end,road,{flags:{}},'d',104,33)).toBe(true);expect(replayMirrorEndReturn(end,road)).toBe(true);
 expect(replayMirrorEndReturn(end,road,new Set(['dash']))).toBe(true);
 const bad=structuredClone(road);bad.ents!.find(e=>e.flag===RIM_MIRROR_END_GATE)!.w=3;
 expect(mirrorEndLinked(end,bad)).toBe(false);expect(replayMirrorEndReturn(end,bad)).toBe(false);
});
test('native true airborne reverse and owned Double, mutated actor roof or claim denied',()=>{
 const {end}=rooms(),ab=new Set<Ability>(['double']),replay=(d:RoomDef,kit=ab)=>replayMirrorEnd(d,parseRoom(d).map,kit);
 expect(replay(end)).toBe(true);expect(replay(end,new Set())).toBe(false);
 for(const mode of ['missing','shifted','duplicate','roof','ledge','floor']){
  const d=structuredClone(end),a=d.ents!.find(e=>e.type==='rimMirrorEndTrial')!;
  if(mode==='missing')d.ents=d.ents!.filter(e=>e!==a);
  if(mode==='shifted')a.x++;
  if(mode==='duplicate')d.ents!.push({...a});
  if(mode==='roof')change(d,L.roof[0],L.roof[2],'.');
  if(mode==='ledge')change(d,L.claim[0],L.claim[1]+1,'.');
  if(mode==='floor')change(d,L.control[0],L.control[1]+1,'.');
  expect(replay(d),mode).toBe(false);
 }
});
test('small-world receipt-only entrance without Swim or Nahang; Double genuinely required for payoff',()=>{
 const ok=slice();expect(ok.rep.reachableRooms).toBe(2);expect(ok.rep.order).toContain(receipt+' ('+ok.end.id+')');
 const noDouble=slice(true,false);expect(noDouble.rep.reachableRooms).toBe(2);expect(noDouble.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 const cold=slice(false,true);expect(cold.rep.reachableRooms).toBe(1);expect(cold.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
test('small-world removed actual trial cannot award amulet even with entrance receipt and Double',()=>{
 const {rep}=slice(true,true,d=>{d.ents=d.ents!.filter(e=>e.type!=='rimMirrorEndTrial');});
 expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 expect(rep.errors).toContainEqual(expect.stringContaining('разворот после полного выхода и свежий двойной прыжок не подтверждены реальным вводом'));
},90000);
test('small-world actual zero-kit End start reaches Road without either receipt',()=>{
 const {road,end}=rooms();start(end,...L.start);
 const rep=validateWorld([road,end],{start:end.id,final:road.id});
 expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt)||k.startsWith('flag:'+RIM_MIRROR_ROAD_RECEIPT))).toBe(false);
},90000);
