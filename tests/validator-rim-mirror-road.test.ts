import {expect,test,vi} from 'vitest';
import {makeLakeChime} from '../src/world/expedition-lake-chime';
import {makeRimMirrorRoad} from '../src/world/expedition-rim-mirror-road';
import {RIM_MIRROR_ROAD_GATE,RIM_MIRROR_ROAD_LAYOUT as L,RIM_MIRROR_ROAD_RECEIPT} from '../src/world/mirror-road-route';
import {mirrorRoadCrossing,mirrorRoadLinked} from '../src/story/expedition-mirror-road-route';
import {replayMirrorRoad,replayMirrorRoadReturn} from '../src/world/mirror-road-replay';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

const rooms=()=>({chime:makeLakeChime(false,false,true),road:makeRimMirrorRoad(true)});
const receipt='flag:'+RIM_MIRROR_ROAD_RECEIPT;
const start=(r:RoomDef,x:number,y:number)=>{
 const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});
};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(kit:Ability[]=['swim','double'],boss=true,mutation?:(d:RoomDef)=>void){
 const {chime,road}=rooms();start(chime,9,10);
 for(const ability of kit)chime.ents!.push({type:'shrine',x:9,y:10,ability});
 if(boss)chime.ents!.push({type:'lever',x:9,y:10,flag:'boss:nahang'});
 mutation?.(road);
 return {chime,road,rep:validateWorld([chime,road],{start:chime.id,final:road.id})};
}
test('exact owned abilities and Nahang crossing; no kit free return before receipt',()=>{
 const {chime,road}=rooms(),cold={abilities:[] as Ability[],bosses:[] as string[],flags:{}},warm={abilities:['swim','double'] as Ability[],bosses:['nahang'],flags:{}};
 expect(mirrorRoadLinked(road,chime)).toBe(true);
 expect(mirrorRoadCrossing(chime,road,warm,'u',14,0)).toBe(true);
 for(const s of [cold,{...warm,abilities:['double'] as Ability[]},{...warm,abilities:['swim'] as Ability[]},{...warm,bosses:[]},{...warm,bosses:[],flags:{'boss:nahang':'1'} as never},{...warm,bosses:[],flags:{'boss:nahang':NaN}}])
  expect(mirrorRoadCrossing(chime,road,s,'u',14,0)).toBe(false);
 expect(mirrorRoadCrossing(road,chime,cold,'d',14,33)).toBe(true);
 expect(replayMirrorRoadReturn(road,chime)).toBe(true);
 expect(replayMirrorRoadReturn(road,chime,new Set(['dash']))).toBe(true);
 const wrongGate=structuredClone(chime);wrongGate.ents!.find(e=>e.flag===RIM_MIRROR_ROAD_GATE)!.w=3;
 expect(replayMirrorRoadReturn(road,wrongGate)).toBe(false);
});
test('native actual signed current and delayed Double mount rejects missing abilities, current or shelf sabotage',()=>{
 const {road}=rooms(),ab=new Set<Ability>(['swim','double']);
 const replay=(d:RoomDef,kit=ab)=>replayMirrorRoad(d,parseRoom(d).map,kit);
 expect(replay(road)).toBe(true);
 expect(replay(road,new Set(['swim']))).toBe(false);expect(replay(road,new Set(['double']))).toBe(false);
 for(const mode of ['missing','duplicate','shifted','wrong-flow','wrong-period','straightened','dry','read','pocket']){
  const d=structuredClone(road),current=d.ents!.find(e=>e.type==='current')!,actor=d.ents!.find(e=>e.type==='rimMirrorRoadTrial')!;
  if(mode==='missing')d.ents=d.ents!.filter(e=>e!==actor);
  if(mode==='duplicate')d.ents!.push({...actor});
  if(mode==='shifted')actor.x++;
  if(mode==='wrong-flow')current.flow=4.6;
  if(mode==='wrong-period')current.period=100;
  if(mode==='straightened')change(d,L.lip[0],L.lip[1],'.');
  if(mode==='dry')change(d,L.water[0],L.water[1],'.');
  if(mode==='read')change(d,L.read[0],L.read[1]+1,'.');
  if(mode==='pocket')change(d,L.rest[0],L.rest[1]+1,'.');
  expect(replay(d),mode).toBe(false);
 }
});
test('small graph from authored Chime roof earns Mirror receipt only with real full kit and victory',()=>{
 const {rep,road}=slice();
 expect(rep.reachableRooms).toBe(2);expect(rep.order).toContain(receipt+' ('+road.id+')');
 expect(rep.errors.some(e=>e.includes('истинное течение')||e.includes('Ключ недостижим: '+receipt))).toBe(false);
},90000);
test('small graph cold independently missing Swim, Double or Nahang remains in Chime',()=>{
 for(const [kit,boss] of [[['double'],true],[['swim'],true],[['swim','double'],false]] as [Ability[],boolean][]){
  const {rep}=slice(kit,boss);expect(rep.reachableRooms,JSON.stringify({kit,boss,order:rep.order})).toBe(1);
  expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
},90000);
test('small graph missing actor and wrong current still permit lawful entrance but not receipt',()=>{
 for(const mutation of [(d:RoomDef)=>{d.ents=d.ents!.filter(e=>e.type!=='rimMirrorRoadTrial');},(d:RoomDef)=>{d.ents!.find(e=>e.type==='current')!.flow=0;}]){
  const {rep}=slice(['swim','double'],true,mutation);
  expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
  expect(rep.errors).toContainEqual(expect.stringContaining('истинное течение, карман воздуха и поздний прыжок не подтверждены реальным вводом'));
 }
},90000);
test('small graph zero-kit Mirror start can return to Chime without receipt',()=>{
 const {chime,road}=rooms();start(road,...L.start);
 const rep=validateWorld([chime,road],{start:road.id,final:chime.id});
 expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},90000);
