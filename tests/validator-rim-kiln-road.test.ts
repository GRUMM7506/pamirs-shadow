import {expect,test,vi} from 'vitest';
import {makeKiln} from '../src/world/expedition-kiln';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {RIM_KILN_ROAD_GATE,RIM_KILN_ROAD_LAYOUT as L,RIM_KILN_ROAD_RECEIPT} from '../src/world/kiln-rim-road-route';
import {KILN_STAMP} from '../src/story/expedition-kiln';
import {kilnRoadCrossing,kilnRoadLinked,kilnRoadEarned} from '../src/story/expedition-kiln-road-route';
import {replayKilnRoad,replayKilnRoadReturn} from '../src/world/kiln-road-replay';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
const rooms=()=>({kiln:makeKiln(false,true),road:makeRimKilnRoad(true)});
const receipt='flag:'+RIM_KILN_ROAD_RECEIPT;
const start=(r:RoomDef,x:number,y:number)=>{const e=r.ents!.find(e=>e.type==='start')!;e.x=x;e.y=y;r.ents!.push({type:'save',x,y});};
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(light=true,bronze=true,mutation?:(d:RoomDef)=>void){
 const {kiln,road}=rooms();start(kiln,18,10);
 if(light)kiln.ents!.push({type:'shrine',x:18,y:10,ability:'light'});
 if(bronze)kiln.ents!.push({type:'lever',x:18,y:10,flag:'boss:bronze'});
 mutation?.(road);
 return {kiln,road,rep:validateWorld([kiln,road],{start:kiln.id,final:road.id})};
}
test('exact old Kiln paired hatch requires owned Light plus Bronze; raw receipt and independent dry return',()=>{
 const {kiln,road}=rooms(),cold={abilities:[] as Ability[],bosses:[] as string[],flags:{}},warm={abilities:['light'] as Ability[],bosses:['bronze'],flags:{}};
 expect(kilnRoadLinked(road,kiln)).toBe(true);expect(kilnRoadCrossing(kiln,road,warm,'u',14,0)).toBe(true);
 for(const s of [cold,{...warm,abilities:[]},{...warm,bosses:[]},{...warm,bosses:[],flags:{'boss:bronze':'1'} as never},{...warm,bosses:[],flags:{'boss:bronze':NaN}}])
  expect(kilnRoadCrossing(kiln,road,s,'u',14,0)).toBe(false);
 for(const raw of [undefined,0,true,'1',2,-1,NaN])expect(kilnRoadEarned({flags:{[RIM_KILN_ROAD_RECEIPT]:raw} as never})).toBe(false);
 expect(kilnRoadEarned({flags:{[RIM_KILN_ROAD_RECEIPT]:1}})).toBe(true);
 expect(kilnRoadCrossing(road,kiln,cold,'d',14,33)).toBe(true);expect(replayKilnRoadReturn(road,kiln)).toBe(true);
 expect(replayKilnRoadReturn(road,kiln,new Set(['dash']))).toBe(true);
 const bad=structuredClone(kiln);bad.ents!.find(e=>e.flag===RIM_KILN_ROAD_GATE)!.w=3;expect(replayKilnRoadReturn(road,bad)).toBe(false);
});
test('native true two soot drafts; absent/shifted/duplicated actor, covered vents, blocked columns and altered support deny',()=>{
 const {road}=rooms(),replay=(d:RoomDef,ab=new Set<Ability>(['light']))=>replayKilnRoad(d,parseRoom(d).map,ab);
 expect(replay(road)).toBe(true);expect(replay(road,new Set())).toBe(false);
 for(const mode of ['missing','shifted','duplicate','vent1','vent2','column1','column2','middle','read']){
  const d=structuredClone(road),a=d.ents!.find(e=>e.type==='rimKilnRoadTrial')!;
  if(mode==='missing')d.ents=d.ents!.filter(e=>e!==a);
  if(mode==='shifted')a.x++;
  if(mode==='duplicate')d.ents!.push({...a});
  if(mode==='vent1')change(d,L.vent1[0],L.vent1[1],'#');
  if(mode==='vent2')change(d,L.vent2[0],L.vent2[1],'#');
  if(mode==='column1')change(d,L.column1[0],L.column1[1],'#');
  if(mode==='column2')change(d,L.column2[0],L.column2[1],'#');
  if(mode==='middle')change(d,L.stance2[0],L.stance2[1]+1,'.');
  if(mode==='read')change(d,L.read[0],L.read[1]+1,'.');
  expect(replay(d),mode).toBe(false);
 }
});
test('small-world old Kiln entry and actual receipt only with Light+Bronze, no old stamp',()=>{
 const {rep,road}=slice();
 expect(rep.reachableRooms).toBe(2);expect(rep.order).toContain(receipt+' ('+road.id+')');
 expect(rep.order.some(k=>k.startsWith('flag:'+KILN_STAMP))).toBe(false);
 expect(rep.errors.some(e=>e.includes('две реальные тяги')||e.includes('Ключ недостижим: '+receipt))).toBe(false);
},90000);
test('small-world missing either proof stays Kiln',()=>{
 for(const [light,bronze] of [[true,false],[false,true]]){
  const {rep}=slice(light,bronze);expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
},90000);
test('small-world lawful entrance but covered vent or removed actor denies earned receipt',()=>{
 for(const mutation of [(d:RoomDef)=>change(d,L.vent2[0],L.vent2[1],'#'),(d:RoomDef)=>{d.ents=d.ents!.filter(e=>e.type!=='rimKilnRoadTrial');}]){
  const {rep}=slice(true,true,mutation);
  expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
  expect(rep.errors).toContainEqual(expect.stringContaining('две реальные тяги и сухие посадки не подтверждены вводом'));
 }
},90000);
test('small-world zero-kit Road start returns to Kiln with neither receipt nor old stamp',()=>{
 const {kiln,road}=rooms();start(road,...L.start);
 const rep=validateWorld([kiln,road],{start:road.id,final:kiln.id});expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt)||k.startsWith('flag:'+KILN_STAMP))).toBe(false);
},90000);
