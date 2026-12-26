import {expect,test,vi} from 'vitest';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {makeRimWindEnd} from '../src/world/expedition-rim-wind-end';
import {RIM_WIND_ROAD_LAYOUT as P,RIM_WIND_ROAD_RECEIPT} from '../src/world/wind-rim-road-route';
import {RIM_WIND_END_LAYOUT as L,RIM_WIND_END_GATE,RIM_WIND_END_RECEIPT} from '../src/world/wind-rim-end-route';
import {replayWindEnd,replayWindEndEntrance,replayWindEndReturn,replayWindEndTeaToStart} from '../src/world/wind-end-replay';
import {windEndCrossing,windEndLinked,windEndPaid,windEndSaveMounted} from '../src/story/expedition-wind-end-route';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';
const receipt='flag:'+RIM_WIND_END_RECEIPT;
const rooms=()=>({prior:makePamirTrack07(false,false,true),road:makeRimWindRoad(true,true),end:makeRimWindEnd(true)});
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(kit:Ability[]=['hook'],approach=true,mutation?:(r:ReturnType<typeof rooms>)=>void,reverse=false){
 const r=rooms(),d=reverse?r.end:r.road,[x,y]=reverse?L.start:P.start;
 // Start at a genuine supported rest in the previous room; inject only an
 // isolated proof item to test separate alias-free graph requirements.
 d.ents!.push({type:'save',x,y});
 if(!reverse){for(const ability of kit)d.ents!.push({type:'shrine',x,y,ability});if(approach)d.ents!.push({type:'lever',x,y,flag:RIM_WIND_ROAD_RECEIPT});}
 // An additional rescue save in End would violate the unique native samovar;
 // use the actual previous supported node as the rescue instead.
 if(reverse)d.ents!.pop();
 mutation?.(r);
 return {r,rep:validateWorld([r.prior,r.road,r.end],{start:d.id,final:reverse?r.road.id:r.end.id})};
}
test('raw approach reaches true end, separate real last Hook, actual ladder and native rest earn payoff',()=>{
 const {rep,r}=slice();expect(rep.reachableRooms,JSON.stringify(rep.errors)).toBe(3);expect(rep.order).toContain(receipt+' ('+r.end.id+')');
},120000);
test('no prior approach denies physical e763; approach alone can enter but no Hook cannot mint payoff; free reverse',()=>{
 const cold=slice(['hook'],false);expect(cold.rep.reachableRooms).toBeLessThan(3);expect(cold.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 const kitless=slice([],true);expect(kitless.rep.reachableRooms).toBe(3);expect(kitless.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 const reverse=slice([],false,undefined,true);expect(reverse.rep.reachableRooms).toBe(3);expect(reverse.rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
test('exact native last Hook/actual SavePoint rest and dry upper escape; malformed seam, ring mount or save denied',()=>{
 const {road,end}=rooms(),kit=new Set<Ability>(['hook']);
 expect(windEndLinked(end,road)).toBe(true);expect(windEndSaveMounted(end)).toBe(true);
 expect(replayWindEndEntrance(road,end)).toBe(true);expect(replayWindEndReturn(end,road)).toBe(true);
 expect(replayWindEndTeaToStart(end,parseRoom(end).map)).toBe(true);
 expect(replayWindEnd(end,parseRoom(end).map,kit)).toBe(true);expect(replayWindEnd(end,parseRoom(end).map,new Set())).toBe(false);
 const gate=structuredClone(road);gate.ents!.find(e=>e.flag===RIM_WIND_END_GATE)!.h=4;
 expect(replayWindEndEntrance(gate,end)).toBe(false);expect(replayWindEndReturn(end,gate)).toBe(false);
 const cracked=structuredClone(end);change(cracked,L.ringRoof[0],L.ringRoof[1],'.');expect(replayWindEnd(cracked,parseRoom(cracked).map,kit)).toBe(false);
 const save=structuredClone(end);save.ents!.find(e=>e.type==='save')!.x++;expect(windEndSaveMounted(save)).toBe(false);expect(replayWindEnd(save,parseRoom(save).map,kit)).toBe(false);
 for(const raw of [true,2,'1',NaN,0,-1])expect(windEndCrossing(road,end,{flags:{[RIM_WIND_ROAD_RECEIPT]:raw} as never},'r',60,27)).toBe(false);
 expect(windEndCrossing(road,end,{flags:{[RIM_WIND_ROAD_RECEIPT]:1}},'r',60,27)).toBe(true);
 expect(windEndCrossing(end,road,{flags:{}},'l',-1,44)).toBe(true);
 for(const raw of [true,2,'1',0,-1])expect(windEndPaid({flags:{[RIM_WIND_END_RECEIPT]:raw} as never})).toBe(false);
},120000);
test.each(['classic','expedition'])('explicit native pair independent of live world registry: %s',async mode=>{
 vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();
 try{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {getRoom}=await import('../src/world/world');
  const {replayWindEndEntrance:enter,replayWindEndReturn:back}=await import('../src/world/wind-end-replay');
  const road=EXPEDITION.find(r=>r.id==='rim_wind_road')!,end=EXPEDITION.find(r=>r.id==='rim_wind_end')!;
  expect(!!getRoom(end.id)).toBe(mode==='expedition');
  expect(enter(road,end)).toBe(true);expect(back(end,road)).toBe(true);
  const bad=structuredClone(end);change(bad,L.west[0],L.west[2],'#');expect(enter(road,bad)).toBe(false);expect(back(bad,road)).toBe(false);
 }finally{vi.unstubAllEnvs();vi.resetModules();}
},90000);
