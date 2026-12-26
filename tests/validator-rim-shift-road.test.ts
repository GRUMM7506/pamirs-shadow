import {expect,test,vi} from 'vitest';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {RIM_SHIFT_ROAD_GATE,RIM_SHIFT_ROAD_LAYOUT as L,RIM_SHIFT_ROAD_RECEIPT} from '../src/world/shift-rim-road-route';
import {replayShiftRoad,replayShiftRoadReturn} from '../src/world/shift-road-replay';
import {shiftRoadLinked,shiftRoadCrossing} from '../src/story/expedition-shift-road-route';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';
const receipt='flag:'+RIM_SHIFT_ROAD_RECEIPT;
const rooms=()=>({tools:makeFannTools(false,false,true),road:makeRimShiftRoad(true)});
const start=(r:RoomDef,x:number,y:number)=>{const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(kit:Ability[]=['light','double'],echo=true,mutation?:(road:RoomDef,tools:RoomDef)=>void,reverse=false){
 const {tools,road}=rooms();
 if(reverse)start(road,...L.start);else{
  start(tools,18,10);
  for(const ability of kit)tools.ents!.push({type:'shrine',x:18,y:10,ability});
  if(echo)tools.ents!.push({type:'lever',x:18,y:10,flag:'fann_echo_addressed'});
 }
 mutation?.(road,tools);
 return {tools,road,rep:validateWorld([tools,road],{start:reverse?road.id:tools.id,final:reverse?tools.id:road.id})};
}
test('explicit normal graph enters with three independent proofs and earns only the native bridge receipt',()=>{
 const {rep,road}=slice();
 expect(rep.reachableRooms,JSON.stringify(rep.errors)).toBe(2);
 expect(rep.order).toContain(receipt+' ('+road.id+')');
},90000);
test('each cold prerequisite prevents entry, while true no-kit return remains available',()=>{
 for(const [kit,echo] of [[['light'],true],[['double'],true],[['light','double'],false]] as [Ability[],boolean][]){
  const {rep}=slice(kit,echo);expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
 const {rep}=slice([],false,undefined,true);expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
test('missing actor never grants receipt and mutated hatch cannot borrow a live registry',()=>{
 const missing=slice(['light','double'],true,d=>{d.ents=d.ents!.filter(e=>e.type!=='rimShiftRoadTrial');}).rep;
 expect(missing.reachableRooms).toBe(2);expect(missing.order.some(k=>k.startsWith(receipt))).toBe(false);
 const plugged=slice(['light','double'],true,(_d,t)=>change(t,L.tools[0],L.tools[2],'#')).rep;
 expect(plugged.reachableRooms).toBe(1);expect(plugged.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
test.each(['classic','expedition'])('native replay cannot borrow registry: %s',async mode=>{
 vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();
 try{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {getRoom}=await import('../src/world/world');
  const {replayShiftRoad:run,replayShiftRoadReturn:back}=await import('../src/world/shift-road-replay');
  const road=EXPEDITION.find(r=>r.id==='rim_shift_road')!,tools=EXPEDITION.find(r=>r.id==='k_tools')!;
  const end=EXPEDITION.find(r=>r.id==='rim_shift_end')!;
  expect(!!getRoom(road.id)).toBe(mode==='expedition');
  const kit=new Set<Ability>(['light','double']);
  expect(run(road,parseRoom(road).map,kit,end)).toBe(true);
  // The old bridge catch has exactly four intentional soft tiles only with
  // the supplied End; never borrow the intact active registry.
  expect(run(road,parseRoom(road).map,kit)).toBe(false);
  const blocked=structuredClone(end);change(blocked,43,0,'#');
  expect(run(road,parseRoom(road).map,kit,blocked)).toBe(false);
  expect(back(road,tools)).toBe(true);
  const bad=structuredClone(tools);bad.ents!.find(e=>e.flag===RIM_SHIFT_ROAD_GATE)!.w=3;
  expect(shiftRoadLinked(road,bad)).toBe(false);expect(back(road,bad)).toBe(false);
 }finally{vi.unstubAllEnvs();vi.resetModules();}
},90000);
test('strict raw gate and mount mutations',()=>{
 const {tools,road}=rooms(),kit=['light','double'] as Ability[];
 for(const raw of [true,'1',NaN,Infinity,0])expect(shiftRoadCrossing(tools,road,{abilities:kit,flags:{fann_echo_addressed:raw} as never},'d',14,16)).toBe(false);
 expect(shiftRoadCrossing(tools,road,{abilities:kit,flags:{fann_echo_addressed:1}},'d',14,16)).toBe(true);
 expect(shiftRoadCrossing(road,tools,{abilities:[],flags:{}},'u',44,0)).toBe(true);
 expect(replayShiftRoadReturn(road,tools)).toBe(true);
 const bad=structuredClone(road);change(bad,L.read[0],L.read[1]+1,'.');
 expect(replayShiftRoad(bad,parseRoom(bad).map,new Set(kit))).toBe(false);
});
