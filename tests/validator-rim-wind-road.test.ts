import {expect,test,vi} from 'vitest';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {RIM_WIND_ROAD_GATE,RIM_WIND_ROAD_LAYOUT as L,RIM_WIND_ROAD_RECEIPT} from '../src/world/wind-rim-road-route';
import {PAMIR_TRACK07_LAYOUT as P} from '../src/world/pamir-track07-route';
import {replayWindRoad,replayWindRoadEntrance,replayWindRoadReturn} from '../src/world/wind-road-replay';
import {windRoadCrossing,windRoadLinked} from '../src/story/expedition-wind-road-route';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld,WIND_CHECKS} from '../src/world/validator';
import type {Ability} from '../src/game/player';
const receipt='flag:'+RIM_WIND_ROAD_RECEIPT;
const rooms=()=>({prior:makePamirTrack07(false,false,true),road:makeRimWindRoad(true)});
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
function slice(kit:Ability[]=['hook'],boss=true,mutation?:(r:ReturnType<typeof rooms>)=>void,reverse=false,gust=1){
 const r=rooms();
 // The native old continuous chain belongs to the previous card; its real route is unchanged.
 // This isolated slice starts at its existing roof rest, not a new shortcut or fixture door.
 const [x,y]=reverse?L.start:P.start;
 const d=reverse?r.road:r.prior;
 d.ents!.push({type:'save',x,y});
 if(!reverse){for(const ability of kit)d.ents!.push({type:'shrine',x,y,ability});if(boss)d.ents!.push({type:'lever',x,y,flag:'boss:leopard'});}
 mutation?.(r);
 return {r,rep:validateWorld([r.prior,r.road],{start:d.id,final:reverse?r.prior.id:r.road.id,gust})};
}
test('old roof lawful Hook and Leopard reaches true new two-ring mark at all three wind profiles',()=>{
 for(const {gust} of WIND_CHECKS){
  const {rep,r}=slice(['hook'],true,undefined,false,gust);
  expect(rep.reachableRooms,JSON.stringify(rep.errors)).toBe(2);
  expect(rep.order).toContain(receipt+' ('+r.road.id+')');
 }
},120000);
test('no Hook or no Leopard cannot borrow a generic crossing; free no-kit reverse remains',()=>{
 for(const [kit,boss] of [[[],true],[['hook'],false]] as [Ability[],boolean][]){
  const {rep}=slice(kit,boss);expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
 const {rep}=slice([],false,undefined,true);expect(rep.reachableRooms).toBe(2);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
test('missing actual actor or ring cannot award a receipt; plugged old gate denies both ways',()=>{
 for(const type of ['rimWindRoadTrial','anchor']){
  const {rep}=slice(['hook'],true,r=>{r.road.ents=r.road.ents!.filter(e=>e.type!==type);});
  expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
 }
 const {rep}=slice(['hook'],true,r=>change(r.prior,L.prior[0],L.prior[2],'#'));
 expect(rep.reachableRooms).toBe(1);expect(rep.order.some(k=>k.startsWith(receipt))).toBe(false);
},120000);
test('strict exact physical seam, own Hook/Leopard, explicit native replays and retreat',()=>{
 const {road,prior}=rooms(),kit=new Set<Ability>(['hook']),warm={flags:{},abilities:['hook'] as Ability[],bosses:['leopard']};
 expect(windRoadLinked(road,prior)).toBe(true);
 expect(windRoadCrossing(prior,road,warm,'r',90,10)).toBe(true);
 expect(windRoadCrossing(prior,road,{...warm,abilities:[]},'r',90,10)).toBe(false);
 expect(windRoadCrossing(prior,road,{...warm,bosses:[]},'r',90,10)).toBe(false);
 expect(windRoadCrossing(prior,road,warm,'d',89,10)).toBe(false);
 expect(windRoadCrossing(road,prior,{flags:{},abilities:[],bosses:[]},'l',-1,10)).toBe(true);
 expect(replayWindRoadEntrance(prior,road,kit)).toBe(true);
 expect(replayWindRoadReturn(road,prior)).toBe(true);
 for(const {gust} of WIND_CHECKS)expect(replayWindRoad(road,parseRoom(road).map,kit,gust)).toBe(true);
 for(const [x,y] of [L.firstRoof,L.secondRoof]){const unsupported=structuredClone(road);change(unsupported,x,y,'.');expect(replayWindRoad(unsupported,parseRoom(unsupported).map,kit)).toBe(false);}
 const bad=structuredClone(prior);bad.ents!.find(e=>e.flag===RIM_WIND_ROAD_GATE)!.h=4;
 expect(replayWindRoadEntrance(bad,road,kit)).toBe(false);expect(replayWindRoadReturn(road,bad)).toBe(false);
});
test.each(['classic','expedition'])('explicit pair replays independently of world registry: %s',async mode=>{
 vi.stubEnv('PAMIR_WORLD',mode);vi.resetModules();
 try{
  const {EXPEDITION}=await import('../src/world/expedition');
  const {getRoom}=await import('../src/world/world');
  const {replayWindRoadEntrance:enter,replayWindRoadReturn:back}=await import('../src/world/wind-road-replay');
  const prior=EXPEDITION.find(r=>r.id==='p_track_07')!,road=EXPEDITION.find(r=>r.id==='rim_wind_road')!;
  expect(!!getRoom(road.id)).toBe(mode==='expedition');
  expect(enter(prior,road,new Set<Ability>(['hook']))).toBe(true);expect(back(road,prior)).toBe(true);
  const bad=structuredClone(road);change(bad,L.west[0],L.west[2],'#');
  expect(enter(prior,bad,new Set<Ability>(['hook']))).toBe(false);expect(back(bad,prior)).toBe(false);
 }finally{vi.unstubAllEnvs();vi.resetModules();}
},90000);
