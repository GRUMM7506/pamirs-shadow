/** Card 149, informed by the existing physical Ribs and Flume browser fixtures. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import {bootFlume,readFlume,at,FULL,BEACON,rewardState,walkUntil} from './flume-native';
import {D,J,L,R} from './well-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from './road-native';

export const RIBS='v_ribs', BRAKE='v_brake', DRYING='v_mill_drying', LOW='v_low';
export const OLD_BRAKE='mill_brake',CLUTCH='mill_clutch';
export const RIBS_GATE='all:v_upper_lantern,ab:swim',DRYING_GATE='all:mill_brake,mill_clutch,ab:double';
export const OLD_VISITS=['l_cave','r_sogd_names','l_crown','l_beach','l_wheel','v_wall','v_roof',RIBS];

type W=Window&{__game:Game};
export async function bootBrake(page:Page,room:string=RIBS,extra:Partial<SaveData>={}){
  const j=await bootFlume(page,room,{abilities:FULL,visited:[...OLD_VISITS,room],...extra,
    flags:{[BEACON]:1,...extra.flags}});
  return j;
}
export type BrakeNative=Awaited<ReturnType<typeof bootBrake>>;
export const readBrake=(page:Page,draw=false)=>readFlume(page,draw);

export function readBrakeGeometry(page:Page){
  return page.evaluate(({brake,ribs,low,tile,rock,empty})=>{
    const p=(window as unknown as W).__game.scene as Play,b=p.player.body;
    const wall=(left:number,right:number,y:number)=>Array.from({length:right-left+1},(_,i)=>p.map.get(left+i,y)===rock).every(Boolean);
    return {room:p.def.id,x:p.player.cx/tile,top:p.player.y/tile,feet:p.player.bottom/tile,
      hp:p.hp,deaths:p.save.deaths,air:p.player.air,wet:p.player.inWater,ground:p.player.onGround,
      bodyClear:!p.map.solidRect(b.x,b.y,b.w,b.h),owned:p.def.footprint?.join('/'),
      lowMouth:p.def.id===brake?[43,44,45,46].every(x=>p.map.get(x,p.map.h-1)===empty):null,
      vaneStone:p.def.id===ribs?wall(133,136,16):null,
      lowKnown:p.save.visited.includes(low),
    };
  },{brake:BRAKE,ribs:RIBS,low:LOW,tile:TILE,rock:T.SOLID,empty:T.EMPTY});
}
export const oldMillInventory=(s:SaveData)=>({...rewardState(s),brake:s.flags[OLD_BRAKE]??0,clutch:s.flags[CLUTCH]??0});

/** Existing ordinary west Ribs stairs; addresses are a legitimate Continue,
 * not positions staged beyond a new condition. */
export async function riseRibs(j:BrakeNative,stopAt18=false){
  expect(await readBrake(j.page)).toMatchObject(at(RIBS,28));
  for(const [x,from,to] of [[26.5,28,27],[41.5,27,25],[55.5,25,23],[68.5,23,21],[73.6,21,19],[79.5,19,18]] as const){
    await j.walk(x,.34);await j.stand(RIBS,from);await j.drive([R,J],28);await j.drive([],30);await j.stand(RIBS,to);
  }
  if(stopAt18)return;
  await j.walk(86.8,.32);await j.stand(RIBS,18);
  await j.hop(R,6,30,30);await j.stand(RIBS,15);
  await j.walk(92.2,.33);await j.hop(R,16,12,30);await j.stand(RIBS,13);
  await j.drive([R,J],24);await j.drive([],30);await j.stand(RIBS,11);
}

export async function descendRibsToBrake(j:BrakeNative){
  await j.stand(RIBS,28);
  for(const [x,from,to] of [[26.5,28,27],[41.5,27,25],[55.5,25,23],[68.5,23,21],[73.6,21,19]] as const){
    await j.walk(x,.34);await j.stand(RIBS,from);await j.drive([R,J],28);await j.drive([],30);await j.stand(RIBS,to);
  }
  await j.walk(77.5,.7);await j.stand(RIBS,19);
  const crest=await readBrake(j.page);
  expect(crest.x).toBeGreaterThan(76.4);expect(crest.x).toBeLessThan(78.3);
  await stepDown(j,RIBS,24);
  for(const feet of [30,36,42])await stepDown(j,RIBS,feet);
  await j.drive([D,J,L],1);
  await walkUntil(j,L,75.05,50);await j.drive([],12);
  // Continuous left controls that carry the player off the right-hand tread
  // line up with the native opening despite the outdoor wind.
  if((await readBrake(j.page)).feet===45)await stepDown(j,RIBS,48);
  await j.stand(RIBS,48);
  const throat=await readBrake(j.page);
  expect(throat.x).toBeGreaterThan(73.35);expect(throat.x).toBeLessThan(76.6);
  await j.through([D,J],BRAKE,105);await j.drive([],14);await j.stand(BRAKE,3);
}
export async function brakeBay(j:BrakeNative){
  await j.stand(BRAKE,3);await j.walk(14.5,.23);
  for(const feet of [6,9])await stepDown(j,BRAKE,feet);
  await j.walk(44.5,.25);await j.drive([],18);await j.stand(BRAKE,14);
  for(const feet of [17,20,23,26,28])await stepDown(j,BRAKE,feet);
  await j.walk(41.5,.23);await j.stand(BRAKE,28);
}
export async function brakeToRibs(j:BrakeNative){
  await j.walk(41.5,.23);await j.stand(BRAKE,28);
  await hopToward(j.page,j,BRAKE,44.5,26);
  for(const feet of [23,20,17,14])await straightUp(j,BRAKE,feet);
  await hopToward(j.page,j,BRAKE,38.5,11);
  await j.walk(29.6,.21);await j.stand(BRAKE,11);
  await hopToward(j.page,j,BRAKE,26.4,9);
  await j.walk(14.5,.24);await j.stand(BRAKE,9);
  for(const feet of [6,3])await straightUp(j,BRAKE,feet);
  await j.through([J],RIBS,90);await j.drive([],55);await j.stand(RIBS,48);
}

export function readDryer(page:Page){
  return page.evaluate(tile=>{
    const p=(window as unknown as W).__game.scene as Play;
    const belt=p.ents.find(e=>'direction'in e&&'synchronized'in e) as unknown as
      {direction:number;synchronized:boolean;matchTicks:number}|undefined;
    const ladder=p.ents.find(e=>'steps'in e&&Array.isArray(e.steps)) as unknown as
      {steps:{active:boolean;y:number;w:number}[]}|undefined;
    return {room:p.def.id,feet:p.player.bottom/tile,x:p.player.cx/tile,hp:p.hp,ground:p.player.onGround,
      attack:p.attack?.dir??null,belt:belt?{direction:belt.direction,sync:belt.synchronized,ticks:belt.matchTicks}:null,
      rungs:ladder?.steps.map(s=>({feet:s.y/tile,active:s.active,width:s.w/tile}))??[],
      shortcut:p.save.flags.v_dryer_shortcut??0,flags:{...p.save.flags},toast:p.toast?.raw??p.toast?.text??null};
  },TILE);
}

export async function finishDryerLadder(j:BrakeNative){
  await j.walk(36.5,.23);await j.stand(BRAKE,28);
  for(const feet of [26,23,20,17,14,11])await straightUp(j,BRAKE,feet);
  return j.stand(BRAKE,11);
}
