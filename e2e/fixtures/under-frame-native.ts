/** Frame 175: actual historical Hall Continue, no post-boot mutation. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {D,J,L,R,U} from './well-native';
import {stepDown} from './measure-native';
import {doubleToward,hopToward} from './road-native';
import {hallBoot,hall,frame,roots,drop,discovery,purse,keep,type HallNative} from './under-hall-native';

export {hall,frame,purse,keep};
export const oldHall={visited:[roots,drop,hall],flags:{[discovery]:1}};
export const good={ground:true,hp:5,deaths:0,wet:false,air:600,clip:false};
export async function frameBoot(page:Page,extra:Partial<SaveData>={},lang:Lang='en'){
  return hallBoot(page,hall,{...oldHall,coins:56,collected:[keep,purse],abilities:['double'],...extra,
    flags:{...oldHall.flags,...extra.flags}},lang);
}
export function frameRead(page:Page){
  return page.evaluate(({frame,hall,T})=>{
    const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play,z=p.player;
    const guards=p.ents.flatMap(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid?
      [{flag:e.flag,x:e.x/16,y:e.y/16,w:e.w/16,h:e.h/16,closed:e.solid.active}]:[]);
    const rock=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w))).every(v=>v===T.SOLID);
    const modal=p.modal as {i?:number;script?:{who:string;text:string}[]}|null;
    return {room:p.def.id,x:z.cx/16,f:z.bottom/16,ground:z.onGround,air:z.air,wet:z.inWater,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
      hp:p.hp,deaths:p.save.deaths,double:z.doubleAvail,vy:z.body.vy,
      abilities:[...p.save.abilities],coins:p.save.coins,collected:[...p.save.collected],flags:{...p.save.flags},bosses:[...p.save.bosses],
      visits:[...p.save.visited],saveId:p.save.saveId,saveRoom:p.save.room,
      future:p.def.id===frame?[rock(43,0,4,1),rock(30,6,1,5),rock(89,23,1,5),rock(43,50,4,1)]:null,
      hallFloor:p.def.id===hall?Array.from({length:4},(_,i)=>p.map.get(13+i,33)):null,
      frameRoof:p.def.id===frame?Array.from({length:4},(_,i)=>p.map.get(73+i,0)):null,
      adjacent:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null,
      guards,viewActor:p.ents.filter(e=>e.constructor.name==='FrameView').map(e=>[e.cx/16,e.cy/16]),
      stops:p.ents.filter(e=>'saveId'in e&&'sitting'in e).length,
      toast:p.toast?.raw??p.toast?.text??null,dialog:modal?.script?.[modal.i??0]?.text??null,
      boss:!!p.bossActive,light:p.light,mode:z.state};
  },{frame,hall,T});
}
export async function hallCollar(j:HallNative){
  await j.walk(14.5,.22);
  for(const f of [14,17,20,23,26,28,31])await stepDown(j,hall,f);
  await j.stand(hall,31);
}
export async function enterFrame(j:HallNative){
  await hallCollar(j);
  await j.through([D,J],frame,65);await j.drive([],28);
  await j.stand(frame,3);
}
export async function frameUpper(j:HallNative){
  await j.walk(74.5,.22);
  for(const f of [7,11])await stepDown(j,frame,f);
  await j.walk(60.5,.22);await j.stand(frame,11);
}
export async function midGallery(j:HallNative){
  await j.walk(52.5,.22);
  for(const f of [15,19,23,26,28])await stepDown(j,frame,f);
  await j.walk(63.5,.22);await j.stand(frame,28);
}
/** Match native terrain timing: fresh second press at tick 18 (17 released). */
async function frameDouble(j:HallNative,x:number,f:number,second=18){
  await j.drive([],2);let spent=false;
  try{
    for(let i=0;i<95;i++){
      const s=await frameRead(j.page),dx=x-s.x;
      if(i>0&&s.ground&&s.f===f&&Math.abs(dx)<.21){await j.drive([],8);break;}
      if(i<second-1||i>=second&&i<second+19)await j.page.keyboard.down(J);
      else await j.page.keyboard.up(J);
      await j.drive(Math.abs(dx)<.2?[]:[dx<0?L:R],1);
      if(!(await frameRead(j.page)).double)spent=true;
    }
  }finally{await j.page.keyboard.up(J);}
  await j.drive([],2);
  return {spent,landed:await j.stand(frame,f)};
}
export async function crossGap(j:HallNative,east=true){
  const {spent,landed}=await frameDouble(j,east?69.5:63.5,28,22);
  expect(spent,'actual fresh second jump consumed').toBe(true);
  return landed;
}
export async function lowerView(j:HallNative){
  await j.walk(74.5,.22);
  for(const f of [32,36,40,44,47])await stepDown(j,frame,f);
  await j.walk(60.5,.22);await j.stand(frame,47);
}
export async function riseFrame(j:HallNative,x:number,floors:number[]){
  await j.walk(x,.22);
  for(const f of floors){
    if((await frameRead(j.page)).f-f<=3){await hopToward(j.page,j,frame,x,f);}
    else expect((await frameDouble(j,x,f)).spent).toBe(true);
  }
}
export async function returnFrame(j:HallNative,capture?:(label:string)=>Promise<unknown>){
  await riseFrame(j,74.5,[44,40,36,32,28]);
  await j.walk(69.5,.22);await missGap(j,false);await capture?.('175-real-west-early-miss-f32-catch');
  await retryGap(j,false);await capture?.('175-real-west-double-retry');
  await riseFrame(j,52.5,[26,23,19,15,11]);
  await riseFrame(j,74.5,[7,3]);
  await j.through([J],hall,38);await j.drive([],28);await j.stand(hall,31);
}
export async function returnHall(j:HallNative){
  await j.walk(14.5,.22);
  const above=(await frameRead(j.page)).f;
  for(const f of [31,28,26,23,20,17,14,11].filter(f=>f<above)){
    if((await frameRead(j.page)).f-f<=3)await hopToward(j.page,j,hall,14.5,f);
    else expect((await doubleToward(j.page,j,hall,14.5,f)).spent).toBe(true);
  }
  await j.walk(20.5,.22);await j.stand(hall,11);
}
export async function missGap(j:HallNative,east=true){
  // Deliberately release the first jump early; this tests the physical safety catch,
  // not arbitrary relocation or a jump guessed to touch the lip.
  const dir=east?R:L;
  await j.drive([dir,J],6);await j.drive([dir],18);await j.drive([],55);await j.stand(frame,32);
}
export async function retryGap(j:HallNative,east=true){
  const {spent}=await frameDouble(j,east?69.5:63.5,28);
  expect(spent).toBe(true);
}
export async function pressView(j:HallNative){
  await j.drive([],3);await j.drive([U],1);await j.drive([],3);
  return frameRead(j.page);
}
export async function airView(j:HallNative){
  await j.drive([J],9);await j.drive([U],1);return frameRead(j.page);
}
export {D,J,L,R,U};
