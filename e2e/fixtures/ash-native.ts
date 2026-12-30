/** Card 160 test-only: observed native inputs; no position mutation on real routes. */
import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {T} from '../../src/engine/tilemap';
import {clayEastToUpper,ASH,CLAY,DYE,type ClayKeys} from './clay-native';
import {straightUp,stepDown} from './measure-native';
import {hopToward} from './road-native';
import {D,J,U} from './well-native';

export const MARK='r_ash_potter_mark';
export const safeAsh={ground:true,hp:5,wet:false,air:600,deaths:0,clip:false};
type W=Window&{__game:Game};

export function ashRead(page:Page,draw=false){
  return page.evaluate(({draw,ash,clay,dye,mark,solid,empty})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
    if(draw)g.render(1);
    const samples=p.ents.find(e=>'rejected'in e&&typeof e.rejected==='number') as {rejected:number}|undefined;
    const modal=p.modal as null|{script?:{text:string}[];lines?:string[][]};
    const adj=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const row=(a:number,b:number,y:number)=>(Array.from({length:b-a+1},(_,i)=>p.map.get(a+i,y)));
    return {room:p.def.id,x:h.cx/16,feet:h.bottom/16,ground:h.onGround,wet:h.inWater,air:h.air,hp:p.hp,deaths:p.save.deaths,
      clip:p.map.solidRect(h.body.x,h.body.y,h.body.w,h.body.h),shape:p.def.footprint?.join('/'),checkpoint:p.save.saveId,
      flags:{...p.save.flags},mark:p.save.flags[mark]??0,rejected:samples?.rejected??0,coins:p.save.coins,items:[...p.save.collected],
      abilities:[...p.save.abilities],visited:[...p.save.visited],bosses:[...p.save.bosses],
      modal:!!modal,words:modal?.script?.map(l=>l.text).join(' ')??modal?.lines?.flat().join(' ')??null,
      toast:p.toast?.raw??p.toast?.text??null,preview:adj?.current?.room.id??null,
      validAshMouth:p.def.id===ash&&row(13,16,33).every(t=>t===empty),
      validClayMouth:p.def.id===clay&&row(43,46,0).every(t=>t===empty),
      ashSeparate:p.def.id===clay&&row(43,46,11).every(t=>t===solid),dyeMouth:p.def.id===clay&&row(43,46,50).every(t=>t===empty),previewDye:adj?.current?.room.id===dye};
  },{draw,ash:ASH,clay:CLAY,dye:DYE,mark:MARK,solid:T.SOLID,empty:T.EMPTY});
}
export async function clayFloorToAshRoof(j:ClayKeys){
  if((await ashRead(j.page)).feet===28)await clayEastToUpper(j);
  await j.walk(44.5,.21);await j.stand(CLAY,11);
  for(const floor of [8,5,3])await straightUp(j,CLAY,floor);
}
export async function enterAsh(j:ClayKeys){
  await j.through([J],ASH,95);await j.drive([],20);
  await j.stand(ASH,31);
}
export async function ashToSamples(j:ClayKeys){
  await j.walk(14.5,.22);await j.stand(ASH,31);
  for(const f of [28,25,22,19,16])await straightUp(j,ASH,f);
  await j.walk(15.6,.22);
  await hopToward(j.page,j,ASH,18.8,14);
  await j.walk(21.6,.23);await j.stand(ASH,14);
  await hopToward(j.page,j,ASH,24.5,13);
  await hopToward(j.page,j,ASH,29.2,11);
}
export async function samplesToLowerAsh(j:ClayKeys){
  await j.walk(24.5,.22);await j.drive([],12);await j.stand(ASH,13);
  await j.walk(19.5,.22);await j.drive([],12);await j.stand(ASH,14);
  await j.walk(14.5,.22);await j.drive([],14);await j.stand(ASH,16);
  for(const f of [19,22,25,28,31])await stepDown(j,ASH,f);
}
export async function ashExit(j:ClayKeys){
  await j.stand(ASH,31);await j.drive([D,J],2);await j.through([],CLAY,80);await j.drive([],18);
  await j.stand(CLAY,3);
}
export async function ashFallToWorkbench(j:ClayKeys){
  await j.walk(44.5,.22);
  for(const f of [5,8,11])await stepDown(j,CLAY,f);
  await j.walk(52.5,.22);await j.stand(CLAY,11);
}
export async function ashUp(j:ClayKeys,x:number,floor=11,rest=0){
  const room=(await ashRead(j.page)).room;
  await j.walk(x,.22);await j.drive([],5);await j.stand(room,floor);
  await j.drive([U],1);
  if(rest)await j.drive([],rest);
  return ashRead(j.page,true);
}
