import {expect,test,vi} from 'vitest';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {makeRimShiftEnd} from '../src/world/expedition-rim-shift-end';
import {RIM_SHIFT_ROAD_RECEIPT} from '../src/world/shift-rim-road-route';
import {RIM_SHIFT_END_GATE,RIM_SHIFT_END_LAYOUT as L,RIM_SHIFT_END_RECEIPT} from '../src/world/shift-rim-end-route';
import {replayShiftEnd,replayShiftEndReturn} from '../src/world/shift-end-replay';
import {shiftEndLinked,shiftEndCrossing} from '../src/story/expedition-shift-end-route';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';
const receipt='flag:'+RIM_SHIFT_END_RECEIPT,approach='flag:'+RIM_SHIFT_ROAD_RECEIPT;
const rooms=()=>({tools:makeFannTools(false,false,true),road:makeRimShiftRoad(true,true),end:makeRimShiftEnd(true)});
const start=(r:RoomDef,x:number,y:number)=>{const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(mutation?:(d:ReturnType<typeof rooms>)=>void,reverse=false){
 const r=rooms();
 if(reverse)start(r.end,...L.start);
 else {
  start(r.tools,18,10);
  for(const ability of ['light','double'] as Ability[])r.tools.ents!.push({type:'shrine',x:18,y:10,ability});
  r.tools.ents!.push({type:'lever',x:18,y:10,flag:'fann_echo_addressed'});
 }
 mutation?.(r);
 return {r,rep:validateWorld([r.tools,r.road,r.end],{start:reverse?r.end.id:r.tools.id,final:reverse?r.tools.id:r.end.id})};
}
test('actual linked old bridge proof precedes optional Gul victory in small explicit world',()=>{
 const {r,rep}=slice();
 expect(rep.reachableRooms,JSON.stringify(rep.errors)).toBe(3);
 const first=rep.order.indexOf(approach+' ('+r.road.id+')'),second=rep.order.indexOf(receipt+' ('+r.end.id+')');
 expect(first).toBeGreaterThanOrEqual(0);expect(second).toBeGreaterThan(first);
},90000);
test('missing prior bridge proof cannot enter Gul; missing fight actor cannot earn payoff',()=>{
 const cold=slice(r=>{r.road.ents=r.road.ents!.filter(e=>e.type!=='rimShiftRoadTrial');}).rep;
 expect(cold.reachableRooms).toBe(2);expect(cold.order.some(k=>k.startsWith(receipt))).toBe(false);
 const missing=slice(r=>{r.end.ents=r.end.ents!.filter(e=>e.type!=='rimShiftGul');}).rep;
 expect(missing.reachableRooms).toBe(3);expect(missing.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
test('no-kit reverse starts in End and returns without receiving either proof',()=>{
 const {rep}=slice(undefined,true);
 expect(rep.reachableRooms).toBe(3);
 expect(rep.order.some(k=>k.startsWith(approach)||k.startsWith(receipt))).toBe(false);
},90000);
test('strict receipt gate, matched collar and real replay reject malformed mounts',()=>{
 const {road,end}=rooms();
 expect(shiftEndLinked(end,road)).toBe(true);
 for(const v of [true,'1',2,NaN,0])expect(shiftEndCrossing(road,end,{flags:{[RIM_SHIFT_ROAD_RECEIPT]:v} as never},'d',14,33)).toBe(false);
 expect(shiftEndCrossing(road,end,{flags:{[RIM_SHIFT_ROAD_RECEIPT]:1}},'d',14,33)).toBe(true);
 expect(shiftEndCrossing(end,road,{flags:{}},'u',44,0)).toBe(true);
 expect(replayShiftEnd(end,parseRoom(end).map)).toBe(true);
 expect(replayShiftEndReturn(end,road)).toBe(true);
 const bad=structuredClone(road);bad.ents!.find(e=>e.flag===RIM_SHIFT_END_GATE)!.w=3;
 expect(replayShiftEndReturn(end,bad)).toBe(false);
 const noRoof=structuredClone(end);change(noRoof,L.ceiling[0],L.ceiling[2],'.');
 expect(replayShiftEnd(noRoof,parseRoom(noRoof).map)).toBe(false);
});
test.each(['classic','expedition'])('native End replay is controlled by explicit supplied room pair: %s',async mode=>{
 vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();
 try{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {getRoom}=await import('../src/world/world');
  const {replayShiftEndReturn:back}=await import('../src/world/shift-end-replay');
  const end=EXPEDITION.find(d=>d.id==='rim_shift_end')!,road=EXPEDITION.find(d=>d.id==='rim_shift_road')!;
  expect(!!getRoom(end.id)).toBe(mode==='expedition');
  expect(back(end,road)).toBe(true);
  const bad=structuredClone(end);change(bad,L.roof[0],L.roof[2],'#');
  expect(back(bad,road)).toBe(false);
 }finally{vi.unstubAllEnvs();vi.resetModules();}
},90000);
