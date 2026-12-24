/** Chalk 176: real inputs from legal Hall/Frame, observable local cue only. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {HallNative} from './under-hall-native';
import {frame,frameBoot,enterFrame,frameUpper,midGallery,crossGap,D,J,L,R,U} from './under-frame-native';
import {stepDown} from './measure-native';
import {hopToward} from './road-native';

export const chalk='x_chalk';
export {frame,frameBoot,D,J,L,R,U};
export const dry={ground:true,hp:5,deaths:0,wet:false,air:600,clip:false};
export function chalkRead(page:Page){
  return page.evaluate(({T,chalk,frame})=>{
    const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play,z=p.player;
    const rock=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w))).every(v=>v===T.SOLID);
    const actor=p.ents.find(e=>'cycle'in e&&'watching'in e&&'quietTicks'in e&&'observed'in e&&'solved'in e&&'firstPulse'in e&&'secondPulse'in e) as unknown as
      {phase?:string;age?:number;cycle?:number;quietTicks?:number;watching?:boolean;observed?:boolean;solved?:boolean;firstPulse?:boolean;secondPulse?:boolean;step?:number}|undefined;
    const gates=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
      [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active}]:[]);
    return {room:p.def.id,x:z.cx/16,f:z.bottom/16,ground:z.onGround,wet:z.inWater,air:z.air,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
      hp:p.hp,deaths:p.save.deaths,double:z.doubleAvail,vy:z.body.vy,abilities:[...p.save.abilities],coins:p.save.coins,
      flags:{...p.save.flags},bosses:[...p.save.bosses],collected:[...p.save.collected],visits:[...p.save.visited],
      saveId:p.save.saveId,saveRoom:p.save.room,stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
      future:p.def.id===chalk?[rock(89,6,1,5),rock(73,33,4,1)]:null,
      mouth:p.def.id===chalk?Array.from({length:5},(_,i)=>p.map.get(0,6+i)):p.def.id===frame?Array.from({length:5},(_,i)=>p.map.get(89,23+i)):null,
      gates,actor:actor?{phase:actor.phase,cycle:actor.cycle,age:actor.age,quietTicks:actor.quietTicks,watching:actor.watching,observed:actor.observed,solved:actor.solved,firstPulse:actor.firstPulse,secondPulse:actor.secondPulse,step:actor.step}:null,
      toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,boss:!!p.bossActive,
      preview:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
  },{T,chalk,frame});
}
export async function approachChalk(j:HallNative){
  await enterFrame(j);await frameUpper(j);await midGallery(j);await crossGap(j);await j.walk(84.5,.22);await j.stand(frame,28);
}
export async function enterChalk(j:HallNative){
  await j.through([R],chalk,110);await j.drive([],18);await j.stand(chalk,11);
}
export async function chalkLower(j:HallNative){
  await j.walk(45.5,.22);await j.stand(chalk,13);
  await hopToward(j.page,j,chalk,50.5,11);
  await j.walk(65.5,.22);
  for(const f of [15,19,23,26,29])await stepDown(j,chalk,f);
  await j.walk(67.5,.22);await j.stand(chalk,29);
}
export async function chalkDouble(j:HallNative,target:number,f:number,second=22){
  await j.drive([],2);let spent=false;
  try{
    for(let i=0;i<95;i++){
      const s=await chalkRead(j.page),dx=target-s.x;
      if(i>0&&s.ground&&s.f===f&&Math.abs(dx)<.21){await j.drive([],8);break;}
      if(i<second-1||i>=second&&i<second+19)await j.page.keyboard.down(J);
      else await j.page.keyboard.up(J);
      await j.drive(Math.abs(dx)<.2?[]:[dx<0?L:R],1);
      if(!(await chalkRead(j.page)).double)spent=true;
    }
  }finally{await j.page.keyboard.up(J);}
  await j.drive([],2);
  expect(spent).toBe(true);return j.stand(chalk,f);
}
export async function chalkGap(j:HallNative,east=true){
  await j.walk(east?71.5:77.5,.22);await j.stand(chalk,29);
  await chalkDouble(j,east?77.5:71.5,29);
}
export async function chalkMiss(j:HallNative,east=true){
  await j.walk(east?71.5:77.5,.22);await j.stand(chalk,29);
  const dir=east?R:L;
  await j.drive([dir,J],6);await j.drive([dir],18);await j.drive([],55);await j.stand(chalk,32);
}
export async function chalkRetry(j:HallNative,east=true){
  await chalkDouble(j,east?77.5:71.5,29,18);
}
export async function leaveChalk(j:HallNative){
  await j.walk(65.5,.22);
  for(const f of [26,23,19,15,11]){
    const before=await chalkRead(j.page);
    if(before.f-f<=3)await hopToward(j.page,j,chalk,65.5,f);
    else await chalkDouble(j,65.5,f,18);
  }
  await j.walk(25.5,.22);await j.stand(chalk,13);
  await hopToward(j.page,j,chalk,20.5,11);
  await j.through([L],frame,190);await j.drive([],18);await j.stand(frame,28);
}
export async function chalkUp(j:HallNative){
  await j.drive([],3);await j.drive([U],1);await j.drive([],3);
  return chalkRead(j.page);
}

export async function waitObserved(j:HallNative,desired=true,limit=250){
  for(let i=0;i<limit;i+=3){
    const s=await chalkRead(j.page);
    if(s.actor?.observed===desired)return s;
    await j.drive([],3);
  }
  const s=await chalkRead(j.page);
  expect(s.actor?.observed,JSON.stringify(s)).toBe(desired);return s;
}

export async function waitCycle(j:HallNative,lo:number,hi:number,limit=245){
  for(let i=0;i<limit;i++){
    const s=await chalkRead(j.page),cycle=s.actor?.cycle;
    if(typeof cycle==='number'&&cycle>=lo&&cycle<=hi&&s.actor?.watching)return s;
    await j.drive([],1);
  }
  throw Error('No actual observed echo cycle '+JSON.stringify(await chalkRead(j.page)));
}
