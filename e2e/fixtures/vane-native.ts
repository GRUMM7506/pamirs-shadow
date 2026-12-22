/** Focused card 150 browser controls; no room load on any successful path. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import {RIBS,OLD_VISITS,riseRibs,bootBrake,type BrakeNative} from './brake-native';
import {BEACON,readFlume,walkUntil} from './flume-native';
import {D,J,R} from './well-native';
import {stepDown,straightUp} from './measure-native';
import {hopToward} from './road-native';

export const VANE='v_vane',SHELTER='p_shelter',LOW='v_low',MARK='v_shepherd_weight';
export const VANE_GATE='all:ab:swim,v_upper_lantern';
const NORTH=[3,6,9,12,15,18] as const;

export function bootVane(page:Page,room:string=RIBS,extra:Partial<SaveData>={}){
  return bootBrake(page,room,{abilities:['swim','double','dash','wall'],visited:[...OLD_VISITS,room],
    ...extra,flags:{[BEACON]:1,...extra.flags}});
}

export async function ribsToVaneMouth(j:BrakeNative){
  await riseRibs(j);
  await j.walk(98.8,.4);
  await j.drive([R,J],14);await j.drive([R],1);await j.drive([R,'KeyC'],12);
  await j.drive([R],12);await j.drive([R,J],16);await j.drive([],30);
  await j.stand(RIBS,11);
  await walkUntil(j,R,134.25,280);await j.drive([],12);
  await j.stand(RIBS,11);
  expect((await readFlume(j.page)).x).toBeGreaterThan(133.35);
  expect((await readFlume(j.page)).x).toBeLessThan(136.7);
}

export async function ribsToVane(j:BrakeNative){
  await ribsToVaneMouth(j);
  await stepDown(j,RIBS,14);
  await j.through([D,J],VANE,100);await j.drive([],15);
  await j.stand(VANE,3);
}

export async function vaneToWeight(j:BrakeNative){
  await j.walk(14.5,.32);
  for(const floor of NORTH.slice(1))await stepDown(j,VANE,floor);
  await j.walk(22.5,.30);await j.stand(VANE,20);
}

export async function vaneToRoof(j:BrakeNative){
  await j.walk(17.5,.26);await j.stand(VANE,20);
  await hopToward(j.page,j,VANE,14.5,18);
  for(const floor of [...NORTH].reverse().slice(1))await straightUp(j,VANE,floor);
}

export async function vaneToRibs(j:BrakeNative){
  await vaneToRoof(j);
  await j.through([J],RIBS,90);await j.drive([],35);
  return readFlume(j.page,true);
}

type W=Window&{__game:Game};

export function vaneProof(page:Page,render=false){
  return page.evaluate(({tile,mark,low,solid,render})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    if(render)g.render(1);
    type Actor={x:number;carrying:boolean;bridge:{active:boolean}};
    const part=p.ents.find(e=>'carrying'in e&&'bridge'in e) as unknown as Actor|undefined;
    const {player:b}=p;
    return {feet:b.bottom/tile,room:p.def.id,x:b.cx/tile,air:b.air,ground:b.onGround,hp:p.hp,wet:b.inWater,
      phase:p.roomTime%168,pull:b.pullX,carrying:part?.carrying??false,sheltered:part?.bridge.active??false,stamp:p.save.flags[mark]??0,
      kit:[...p.save.abilities],futureStone:p.def.id==='v_vane'&&[13,14,15,16].every(x=>p.map.get(x,101)===solid),
      knownLow:p.save.visited.includes(low),knownVane:p.save.visited.includes('v_vane')};
  },{tile:TILE,mark:MARK,low:LOW,solid:T.SOLID,render});
}

export async function seekVanePhase(j:BrakeNative,target:number){
  const actual=await vaneProof(j.page);
  await j.drive([],(target-actual.phase+168)%168);
  expect((await vaneProof(j.page)).phase).toBe(target);
}

/** Each simulated frame runs Game.update with real held keyboard keys; stop on native position or native tether release. */
export async function vaneHeld(j:BrakeNative,keys:string[],x:number,max:number,untilMiss=false){
  for(const key of keys)await j.page.keyboard.down(key);
  try{
    return await j.page.evaluate(({x,max,untilMiss,tile})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      const carry=p.ents.find(e=>'carrying'in e&&'bridge'in e) as unknown as {carrying:boolean}|undefined;
      let ticks=0;
      const more=()=>p.def.id==='v_vane'&&(untilMiss?!!carry?.carrying:p.player.cx/tile<x)&&p.hp===5;
      const trace:number[][]=[];
      while(ticks<max&&more()){
        if(ticks%6===0)trace.push([ticks,p.roomTime%168,p.player.cx/tile,p.player.bottom/tile]);
        g.update();ticks++;
      }
      return {ticks,x:p.player.cx/tile,feet:p.player.bottom/tile,carrying:carry?.carrying??false,
        phase:p.roomTime%168,pull:p.player.pullX,hp:p.hp,trace};
    },{x,max,untilMiss,tile:TILE});
  }finally{for(const key of keys)await j.page.keyboard.up(key);}
}
