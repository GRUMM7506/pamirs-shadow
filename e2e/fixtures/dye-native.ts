/** Card 161: ordinary real controls except explicitly staged closed-face counterexamples. */
import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {T} from '../../src/engine/tilemap';
import {CLAY,DYE,clayUpperToEast,type ClayKeys} from './clay-native';
import {straightUp,stepDown} from './measure-native';
import {D,J,L,R,U} from './well-native';

type W=Window&{__game:Game};
export const INSIDE='r_sogd_gate_inside',COPY='r_dye_lining_copy';
export const dryDye={ground:true,wet:false,hp:5,air:600,deaths:0,clip:false};
export const dyeBasin=26.5,dyeFront=38.5,dyeRear=42.5,dyeRack=44.5;

export function dyeRead(page:Page,capture=false){
  return page.evaluate(({capture,dye,clay,inside,copy,t})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
    if(capture)g.render(1);
    const table=p.ents.find((e):e is typeof e&{damp:boolean}=>'damp' in e&&typeof e.damp==='boolean');
    const modal=p.modal as null|{script?:{text:string}[]};
    const note=p.ents.find(e=>'activeSign' in e&&typeof e.activeSign==='function') as
      (typeof p.ents[number]&{activeSign(p:Play):{text:string;show:number}})|undefined;
    const actualNote=note?.activeSign(p);

    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const row=(x:number,y:number)=>[0,1,2,3].map(i=>p.map.get(x+i,y));
    const side=(x:number)=>[6,7,8,9,10].map(y=>p.map.get(x,y));
    const gate=p.ents.flatMap(e=>'flag'in e&&typeof e.flag==='string'&&'solid'in e&&e.solid&&typeof e.solid==='object'&&
      'active'in e.solid&&'w'in e.solid&&'h'in e.solid?[{key:e.flag,x:e.x/16,y:e.y/16,w:Number(e.solid.w)/16,
        h:Number(e.solid.h)/16,active:e.solid.active}]:[]);
    return {room:p.def.id,x:q.cx/16,feet:q.bottom/16,ground:q.onGround,facing:q.facing,wet:q.inWater,air:q.air,hp:p.hp,deaths:p.save.deaths,
      clip:p.map.solidRect(q.body.x,q.body.y,q.body.w,q.body.h),checkpoint:p.save.saveId,shape:p.def.footprint?.join('/'),damp:table?.damp??null,
      copy:p.save.flags[copy]??0,coins:p.save.coins,heartShards:p.save.heartShards,flags:{...p.save.flags},collected:[...p.save.collected],visited:[...p.save.visited],
      abilities:[...p.save.abilities],gate,hud:p.toast?.raw??p.toast?.text??null,modal:!!modal,words:modal?.script?.map(l=>l.text).join(' ')??null,
      preview:adjacent?.current?.room.id??null,westText:actualNote?.text??null,westVisible:actualNote?.show??0,
      claySpine:p.def.id===clay?row(43,11).every(tile=>tile===t.SOLID):false,
      clayFace:p.def.id===clay?row(43,50):null,roof:p.def.id===dye?row(13,0):null,
      east:p.def.id===dye?side(59):null,insideWest:p.def.id===inside?side(0):null};
  },{capture,dye:DYE,clay:CLAY,inside:INSIDE,copy:COPY,t:T});
}

export async function clayToLowerHatch(j:ClayKeys){
  if((await dyeRead(j.page)).feet===11)await clayUpperToEast(j);
  await j.walk(73.5,.24);await j.stand(CLAY,28);
  for(const f of [31,34,37,40,43,46])await stepDown(j,CLAY,f);
  await j.walk(68.5,.24);await j.drive([],18);await j.stand(CLAY,47);
  await j.walk(44.5,.22);await j.stand(CLAY,47);
}
export async function clayHatchToOldEast(j:ClayKeys){
  await j.walk(73.5,.23);await j.stand(CLAY,47);
  await straightUp(j,CLAY,46);
  for(const f of [43,40,37,34,31,28])await straightUp(j,CLAY,f);
  await j.walk(85.5,.23);await j.stand(CLAY,28);
}
export async function enterDyeFromClay(j:ClayKeys){
  await j.drive([D,J],2);await j.through([],DYE,80);await j.drive([],17);await j.stand(DYE,3);
}
export async function dyeRoofToWorkroom(j:ClayKeys){
  await j.walk(14.5,.21);await j.stand(DYE,3);
  for(const f of [5,8,11])await stepDown(j,DYE,f);
  await j.walk(18.5,.23);await j.stand(DYE,11);
}
export async function dyeToClay(j:ClayKeys){
  await j.walk(14.5,.22);await j.stand(DYE,11);
  for(const f of [8,5,3])await straightUp(j,DYE,f);
  await j.through([J],CLAY,90);await j.drive([],20);
  await j.stand(CLAY,47);
}
export async function dyeIntoGateCourt(j:ClayKeys){
  await j.walk(55.5,.22);await j.stand(DYE,11);
  await j.through([R],INSIDE,90);await j.drive([],16);await j.stand(INSIDE,11);
}
export async function gateCourtIntoDye(j:ClayKeys){
  await j.walk(4.5,.22);await j.stand(INSIDE,11);
  await j.through([L],DYE,90);await j.drive([],16);await j.stand(DYE,11);
}
export async function nearDye(j:ClayKeys,x:number,face?:-1|1){
  if(face)await j.walk(x-face*.85,.22);
  await j.walk(x,.20);await j.drive([],6);await j.stand(DYE,11);
}
export async function tapDye(j:ClayKeys,x:number,face?:-1|1){
  await nearDye(j,x,face);await j.drive([U],1);await j.drive([],4);
  return dyeRead(j.page,true);
}
