/** Card 177 actual reciprocal routes; all observations read-only after legal Continue. */
import {type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {frameBoot,oldHall,hall,frame,purse,keep,D,J,L,R,U} from './under-frame-native';
import {chalk} from './under-chalk-native';
import {stageBoot,stage,win} from './under-stage-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from './road-native';
import type {HallNative} from './under-hall-native';

export {hall,frame,chalk,stage,win,purse,keep,D,J,L,R,U,stageBoot};
export const retake='x_retake',dash='KeyC';
export const dry={ground:true,hp:5,deaths:0,wet:false,air:600,clip:false};
export function chalkOldBoot(page:Page,kit:SaveData['abilities']=['double'],extra:Partial<SaveData>={}){
 return frameBoot(page,{room:chalk,saveId:chalk,visited:[...oldHall.visited,frame,chalk],abilities:kit,...extra});
}
export function retakeRead(page:Page){
 return page.evaluate(({retake,chalk,stage,T})=>{
  const p=(window as unknown as {__game:Game}).__game.scene as Play,z=p.player;
  const gate=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
    [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active}]:[]);
  const actor=p.ents.find(e=>'cycle'in e&&'returning'in e&&'ghostX'in e&&'solved'in e) as unknown as
   {cycle:number;returning:boolean;ghostX:number|null;solved:boolean}|undefined;
  const row=(x:number,y:number)=>Array.from({length:4},(_,i)=>p.map.get(x+i,y));
  const col=(x:number,y:number)=>Array.from({length:5},(_,i)=>p.map.get(x,y+i));
  return {room:p.def.id,x:z.cx/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
   hp:p.hp,deaths:p.save.deaths,mode:z.state,dashDir:z.dashDir,velocity:z.body.vx,coins:p.save.coins,flags:{...p.save.flags},
   bosses:[...p.save.bosses],abilities:[...p.save.abilities],collected:[...p.save.collected],visits:[...p.save.visited],
   saveRoom:p.save.room,saveId:p.save.saveId,stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
   actor:actor?{cycle:actor.cycle,returning:actor.returning,ghostX:actor.ghostX===null?null:actor.ghostX/16,solved:actor.solved}:null,
   toast:p.toast?.raw??p.toast?.text??null,boss:!!p.bossActive,locked:p.lockedDoors,gates:gate,
   west:p.def.id===retake?col(0,23):p.def.id===chalk?col(89,6):null,
   roof:p.def.id===retake?row(103,0):p.def.id===stage?row(103,33):null,
   future:p.def.id===retake?row(103,50).every(v=>v===T.SOLID):null,
   preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
 },{retake,chalk,stage,T});
}
export async function chalkToEast(j:HallNative){
 await j.walk(45.5,.22);await j.stand(chalk,13);
 await hopToward(j.page,j,chalk,50.5,11);
 await j.walk(85.5,.22);await j.stand(chalk,11);
}
export async function chalkToRetake(j:HallNative){
 await chalkToEast(j);await j.through([R],retake,120);await j.drive([],18);await j.stand(retake,28);
}
export async function riseWest(j:HallNative){
 await j.walk(14.5,.22);
 for(const f of [26,23,20,17,14,11])await straightUp(j,retake,f);
}
export async function westToLeftLip(j:HallNative){
 await j.walk(35.5,.22);await j.stand(retake,13);
 await hopToward(j.page,j,retake,38.5,11);
 await j.walk(53.5,.22);await j.stand(retake,11);
}
export async function leftLipToWest(j:HallNative){
 await j.walk(30.5,.22);await j.stand(retake,13);
 await hopToward(j.page,j,retake,26.5,11);
 await j.walk(14.5,.22);
 for(const f of [14,17,20,23,26,28])await stepDown(j,retake,f);
 await j.walk(3.5,.22);await j.stand(retake,28);
}
export async function retakeToChalk(j:HallNative){
 await leftLipToWest(j);await j.through([L],chalk,100);await j.drive([],18);await j.stand(chalk,11);
}
export async function gap(j:HallNative,east=true){
 await j.walk(east?53.5:58.5,.22);await j.stand(retake,11);
 await hopToward(j.page,j,retake,east?58.5:53.5,11);
}
export async function miss(j:HallNative,east=true){
 await j.walk(east?53.5:58.5,.22);await j.stand(retake,11);
 await j.drive([east?R:L],12);await j.drive([],55);await j.stand(retake,14);
}
export async function retry(j:HallNative,east=true){
 await hopToward(j.page,j,retake,east?58.5:53.5,11);
}
export async function lower(j:HallNative){
 await j.walk(104.5,.22);
 for(const f of [14,17,20,23,26,29])await stepDown(j,retake,f);
 await j.walk(95.5,.22);
 for(const f of [32,35,38,41,44,47])await stepDown(j,retake,f);
 await j.walk(108.5,.22);await j.stand(retake,47);
}
export async function lowerReturn(j:HallNative){
 await j.walk(95.5,.22);
 for(const f of [44,41,38,35,32,29])await straightUp(j,retake,f);
 await j.walk(104.5,.22);
 for(const f of [26,23,20,17,14,11])await straightUp(j,retake,f);
}
export async function stageToRetake(j:HallNative){
 await j.walk(104.5,.22);await j.stand(stage,15);
 for(const f of [18,21,24,27,30])await stepDown(j,stage,f);
 await j.through([D,J],retake,100);await j.drive([],25);await j.stand(retake,3);
}
export async function downRoof(j:HallNative){
 await j.walk(104.5,.22);
 for(const f of [6,8,11])await stepDown(j,retake,f);
}
export async function roofApproach(j:HallNative){
 await j.walk(104.5,.22);
 for(const f of [8,6,3])await straightUp(j,retake,f);
}
export async function retakeToStage(j:HallNative){
 await roofApproach(j);await j.through([J],stage,60);await j.drive([],25);await j.stand(stage,30);
 await j.walk(104.5,.22);
 for(const f of [27,24,21,18,15])await straightUp(j,stage,f);
}
export async function waitTrace(j:HallNative,lo:number,hi:number){
 for(let i=0;i<285;i++){
  const a=(await retakeRead(j.page)).actor;if(a&&a.cycle>=lo&&a.cycle<=hi)return a;
  await j.drive([],1);
 }
 throw Error('No actual trace cycle');
}
export async function traceDash(j:HallNative,lo:number,hi:number){
 await j.walk(58.05,.12);await j.stand(retake,11);await waitTrace(j,lo,hi);
 await j.drive([L,dash],1);
 const started=await retakeRead(j.page);
 await j.drive([L],12);await j.drive([],30);
 return {started,after:await retakeRead(j.page)};
}
export async function readPanel(j:HallNative){
 await j.drive([],3);await j.drive([U],1);await j.drive([],3);return retakeRead(j.page);
}
