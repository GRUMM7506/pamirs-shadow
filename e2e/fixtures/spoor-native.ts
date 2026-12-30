/** 157: observed real travel from a legally known predecessor, never a positive position injection. */
import {expect,type Page} from '@playwright/test';
import {T,isSolid} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {WILLOW,NEST_PAYOFF} from './empty-nest-native';
import {REED,POST,reedBoot,reedDrop,type ReedNative} from './reed-native';
import {NEST,OBSERVED,SPLIT_ROOM} from './split-native';
import {straightUp} from './measure-native';
import {hopToward} from './road-native';
import {L,R,J} from './well-native';

export const SPOOR='t_spoor',NET='t_net',WAVES='t_waves';
export const safeSpoor={hp:5,ground:true,wet:false,air:600,deaths:0,clip:false};
const previous=[POST,REED,SPLIT_ROOM,NEST,WILLOW];
export const spoorArchive={visited:previous,bosses:['nahang','bronze','dark','leopard'] as ('nahang'|'bronze'|'dark'|'leopard')[],
  flags:{...OBSERVED,t_survey_route:0,[NEST_PAYOFF]:1}};
type W=Window&{__game:Game};

export async function bootAtWillow(page:Page){
  const j=await reedBoot(page,WILLOW,{...spoorArchive,abilities:['double']});await j.boot();
  await j.stand(WILLOW,10);return j;
}
export function readSpoor(page:Page){
  return page.evaluate(({room,net,empty,solid})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
    const col=(a:number,b:number)=>Array.from({length:b-a+1},(_,i)=>p.map.get(0,a+i));
    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null;
    const track=p.ents.find(e=>'text' in e&&Math.abs(e.cx/16-43.5)<.85) as unknown as {show:number;text:string}|undefined;
    const sketch=p.ents.find(e=>'text' in e&&Math.abs(e.cx/16-8.5)<.85) as unknown as {show:number;text:string;isVisible?:(p:Play)=>boolean}|undefined;
    const boar=p.ents.find(e=>!e.dead&&'phase' in e&&'bounds' in e&&'body' in e) as unknown as
      {phase:string;cx:number;touchDamage:number}|undefined;
    return {room:p.def.id,x:h.cx/16,feet:h.bottom/16,hp:p.hp,ground:h.onGround,wet:h.inWater,
      air:h.air,clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),deaths:p.save.deaths,
      shape:p.def.footprint?.join('/'),abilities:[...p.save.abilities],coins:p.save.coins,
      collected:[...p.save.collected],flags:{...p.save.flags},bosses:[...p.save.bosses],visited:[...p.save.visited],
      adjacent,netRock:p.def.id===room&&col(6,10).every(t=>t===solid),
      netMouth:p.def.id===room&&col(6,10).every(t=>t===empty),
      netShutter:p.def.id===room&&p.map.solidRect(1,6*16+1,14,5*16-2),
      wavesMouth:p.def.id===room&&col(40,44).every(t=>t===empty),
      falseMark:p.ents.some(e=>'to'in e&&e.to===net),
      plug:p.def.id===room?[p.map.get(12,26),p.map.get(12,27)]:[],
      boar:boar?{phase:boar.phase,x:boar.cx/16,touch:boar.touchDamage}:null,
      track:track?{show:track.show,text:track.text}:null,sketch:sketch?{show:sketch.show,text:sketch.text,visible:sketch.isVisible?.(p)??true}:null,modal:p.modal!==null,toast:p.toast?.text??null};
  },{room:SPOOR,net:NET,empty:T.EMPTY,solid:T.SOLID});
}
export async function willowWest(j:ReedNative){
  await j.walk(20.5,.23);
  for(const f of [13,16,19,22,25])await reedDrop(j,WILLOW,f);
  await j.walk(5.5,.24);await j.drive([],18);await j.stand(WILLOW,28);
}
export async function enterSpoor(j:ReedNative){
  await j.through([L],SPOOR,115);await j.drive([],18);await j.stand(SPOOR,11);
}
export async function reachSpoorTracks(j:ReedNative){
  await j.walk(53,.22);await j.stand(SPOOR,13);
  await hopToward(j.page,j,SPOOR,50,11);
  await j.walk(43.5,.23);await j.drive([],14);await j.stand(SPOOR,11);
}
export async function returnFromSpoor(j:ReedNative){
  await j.walk(69,.22);await j.stand(SPOOR,13);
  await hopToward(j.page,j,SPOOR,74,11);
  await j.through([R],WILLOW,170);await j.drive([],18);await j.stand(WILLOW,28);
}
export async function returnFromWillowWest(j:ReedNative,proveMiss=false){
  await j.walk(9.6,.22);
  if(proveMiss){
    await j.drive([R,J],1);await j.drive([R],16);await j.drive([],25);
    await j.stand(WILLOW,28);
  }
  await j.walk(9.6,.22);
  await hopToward(j.page,j,WILLOW,11.8,25);
  await j.walk(20.5,.22);
  for(const f of [22,19,16,13,10])await straightUp(j,WILLOW,f);
}
export async function toOptionalPlug(j:ReedNative){
  await j.walk(25.5,.22);await j.stand(SPOOR,11);
  for(const f of [14,17,20,23,26,28])await reedDrop(j,SPOOR,f);
  await j.walk(13.7,.2);await j.stand(SPOOR,28);
}
export async function assertSpoorPlugOpened(j:ReedNative){
  const now=await readSpoor(j.page);
  expect(now.room).toBe(SPOOR);
  expect(now.plug.some(isSolid)).toBe(false);
  return now;
}
