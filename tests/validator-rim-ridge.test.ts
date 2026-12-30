import {expect,test} from 'vitest';
import {makeAvalancheRibs} from '../src/world/expedition-avalanche-ribs';
import {makeRimRidgeRoad} from '../src/world/expedition-rim-ridge-road';
import {makeRimRidgeEnd} from '../src/world/expedition-rim-ridge-end';
import {RIM_RIDGE_APPROACH,RIM_RIDGE_GATE,RIM_RIDGE_LAYOUT as R} from '../src/world/ridge-route';
import {RIM_RIDGE_PAYOFF,RIM_RIDGE_END_GATE,RIM_RIDGE_END_LAYOUT as E} from '../src/world/ridge-end-route';
import {replayRidge,replayRidgeReturn} from '../src/world/ridge-replay';
import {replayRidgeEnd,replayRidgeEndReturn} from '../src/world/ridge-end-replay';
import {ridgeCrossing,ridgeLinked} from '../src/story/expedition-ridge-route';
import {ridgeEndCrossing,ridgeEndLinked} from '../src/story/expedition-ridge-end-route';
import {parseRoom,type RoomDef} from '../src/world/room';
import {validateWorld} from '../src/world/validator';
import type {Ability} from '../src/game/player';

const rooms=()=>({ribs:makeAvalancheRibs(false,false,false,false,true),road:makeRimRidgeRoad(true,true),end:makeRimRidgeEnd(true)});
const change=(d:RoomDef,x:number,y:number,c:string)=>{d.rows[y]=d.rows[y]!.slice(0,x)+c+d.rows[y]!.slice(x+1);};
const start=(d:RoomDef,x:number,y:number)=>{
 const ent=d.ents!.find(e=>e.type==='start')!;ent.x=x;ent.y=y;d.ents!.push({type:'save',x,y});
};
const key=(id:string,room:string)=>'flag:'+id+' ('+room+')';

test('authored directed doors and native zero-kit reverse escape, including receipt-only End travel',()=>{
 const {ribs,road,end}=rooms();
 const wall:Ability[]=['wall'];
 const cold={abilities:[] as Ability[],bosses:[],flags:{}},warm={abilities:wall,bosses:['dev'],flags:{}};
 expect(ridgeLinked(road,ribs)).toBe(true);
 expect(ridgeCrossing(ribs,road,cold,'u',74,0)).toBe(false);
 expect(ridgeCrossing(ribs,road,{...warm,abilities:[]},'u',74,0)).toBe(false);
 expect(ridgeCrossing(ribs,road,{...warm,bosses:[]},'u',74,0)).toBe(false);
 expect(ridgeCrossing(ribs,road,warm,'u',74,0)).toBe(true);
 expect(ridgeCrossing(road,ribs,cold,'d',44,33)).toBe(true);
 expect(replayRidgeReturn(road,ribs)).toBe(true);
 expect(ridgeEndLinked(end,road)).toBe(true);
 for(const malformed of [undefined,true,'1',2,-1,0,NaN])expect(ridgeEndCrossing(road,end,{flags:{[RIM_RIDGE_APPROACH]:malformed} as never},'u',74,0)).toBe(false);
 expect(ridgeEndCrossing(road,end,{flags:{[RIM_RIDGE_APPROACH]:1}},'u',74,0)).toBe(true);
 expect(ridgeEndCrossing(end,road,cold,'d',74,33)).toBe(true);
 expect(replayRidgeEndReturn(end,road)).toBe(true);
});
test('approach and end production replays reject missing, duplicated, shifted actor and sabotaged foothold',()=>{
 const {road,end}=rooms(),wall=new Set<Ability>(['wall']);
 expect(replayRidge(road,parseRoom(road).map,wall)).toBe(true);
 expect(replayRidge(road,parseRoom(road).map,new Set())).toBe(false);
 expect(replayRidgeEnd(end,parseRoom(end).map)).toBe(true);
 for(const [room,actor,replay] of [[road,'rimRidgeTrial',(d:RoomDef)=>replayRidge(d,parseRoom(d).map,wall)],[end,'rimRidgeBoss',(d:RoomDef)=>replayRidgeEnd(d,parseRoom(d).map)]] as const){
  const ent=room.ents!.find(e=>e.type===actor)!;
  for(const mode of ['missing','duplicate','shifted']){
   const d=structuredClone(room);d.ents=d.ents!.filter(e=>e.type!==actor);
   if(mode==='duplicate')d.ents.push({...ent},{...ent});
   if(mode==='shifted')d.ents.push({...ent,x:ent.x+1});
   expect(replay(d),mode+' '+actor).toBe(false);
  }
 }
 const badRoad=structuredClone(road);change(badRoad,R.read[0],R.read[1]+1,'.');expect(replayRidge(badRoad,parseRoom(badRoad).map,wall)).toBe(false);
 const badEnd=structuredClone(end);change(badEnd,E.claim[0],E.claim[1]+1,'.');expect(replayRidgeEnd(badEnd,parseRoom(badEnd).map)).toBe(false);
});
test('gate replacement and destroyed inward tread invalidate actual reciprocal replay',()=>{
 const {ribs,road,end}=rooms();
 const badRibs=structuredClone(ribs);badRibs.ents!.find(e=>e.flag===RIM_RIDGE_GATE)!.w=3;
 expect(ridgeLinked(road,badRibs)).toBe(false);expect(replayRidgeReturn(road,badRibs)).toBe(false);
 const badRoad=structuredClone(road);badRoad.ents!.find(e=>e.flag===RIM_RIDGE_END_GATE)!.flag='unrelated';
 expect(ridgeEndLinked(end,badRoad)).toBe(false);expect(replayRidgeEndReturn(end,badRoad)).toBe(false);
 const badEnd=structuredClone(end);change(badEnd,E.bottom[0],E.bottom[2]-1,'#');expect(replayRidgeEndReturn(badEnd,road)).toBe(false);
});
test('small-world real graph: Wall and Dev enable approach receipt and voluntary End payoff, cold does not',()=>{
 const {ribs,road,end}=rooms();start(ribs,75,18);
 ribs.ents!.push({type:'shrine',x:75,y:18,ability:'wall'},{type:'lever',x:75,y:18,flag:'boss:dev'});
 const rep=validateWorld([ribs,road,end],{start:ribs.id,final:end.id});
 expect(rep.reachableRooms).toBe(3);
 expect(rep.order).toContain(key(RIM_RIDGE_APPROACH,road.id));expect(rep.order).toContain(key(RIM_RIDGE_PAYOFF,end.id));
 expect(rep.errors.filter(e=>e.includes('не подтвержден')||e.includes('Ключ недостижим')&&e.includes('rim_ridge'))).toEqual([]);
 const cold=rooms();start(cold.ribs,75,18);
 const locked=validateWorld([cold.ribs,cold.road,cold.end],{start:cold.ribs.id,final:cold.end.id});
 expect(locked.reachableRooms).toBe(1);expect(locked.order).not.toContain(key(RIM_RIDGE_APPROACH,cold.road.id));expect(locked.order).not.toContain(key(RIM_RIDGE_PAYOFF,cold.end.id));
},90000);
test('small-world graph can reach Road and End from zero-kit End start without granting approach or payoff',()=>{
 const {ribs,road,end}=rooms();start(end,...E.start);
 const rep=validateWorld([ribs,road,end],{start:end.id,final:ribs.id});
 expect(rep.reachableRooms).toBe(3);
 expect(rep.order).not.toContain(key(RIM_RIDGE_APPROACH,road.id));expect(rep.order).not.toContain(key(RIM_RIDGE_PAYOFF,end.id));
},90000);
test('small-world receipt-only Road shelf grants End access and actual payoff, even without Wall/Dev',()=>{
 const {road,end}=rooms();
 const r=makeRimRidgeRoad(false,true);start(r,...R.read);r.ents!.push({type:'lever',x:R.read[0],y:R.read[1],flag:RIM_RIDGE_APPROACH});
 const rep=validateWorld([r,end],{start:r.id,final:end.id});
 expect(rep.reachableRooms).toBe(2);expect(rep.order).toContain(key(RIM_RIDGE_APPROACH,road.id));expect(rep.order).toContain(key(RIM_RIDGE_PAYOFF,end.id));
 const bad=structuredClone(end);bad.ents=bad.ents!.filter(e=>e.type!=='rimRidgeBoss');
 const broken=validateWorld([r,bad],{start:r.id,final:bad.id});
 expect(broken.reachableRooms).toBe(2);expect(broken.order).not.toContain(key(RIM_RIDGE_PAYOFF,bad.id));expect(broken.errors).toContainEqual(expect.stringContaining('победа в добровольном бою не подтверждена реальным вводом'));
},90000);
