/** Card 168. All claimed positive routes move the real body with native inputs. */
import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Entity} from '../../src/game/entity';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {riseLine,dropLine,untilPhysical,type LineJourney} from './line-native';
import {hopToward} from './road-native';
import {
  advanceTo,bodySnapshot,doorAt,GAUGE,HISTORIC_KIT,ROCK,SATCHEL,SPUR,STEP,STEP_KIT,stepAt,stepBoot,stepRead,WEST,
} from './salt-step-native';
import {L,R} from './well-native';

export {bodySnapshot,doorAt,GAUGE,HISTORIC_KIT,ROCK,SATCHEL,SPUR,STEP,STEP_KIT,stepAt,stepRead,WEST};
export const SHEARS='a_shears';
export const MOUTHS={step:[30,6,1,5],satchel:[149,74,1,5],shears:[163,0,4,1]} as const;
export const historical={'q:asht_water':0,'qi:let_bobo':1,'lamb:trail':1,'lamb:salt':1,'lamb:fold':1};
export const upSpine=[43,40,37,34,31,28,25,22,19,16,13,11] as const;
const known=[GAUGE,ROCK,SPUR,STEP];
type W=Window&{__game:Game};

export async function satchelBoot(page:Page,room:string,extra:Partial<SaveData>={},lang:Lang='en'){
  return stepBoot(page,room,{abilities:STEP_KIT,visited:known,...extra,
    flags:{[WEST]:1,...historical,...extra.flags}},lang);
}

export async function upperStep(j:LineJourney){
  await j.walk(44.5,.22);await stepAt(j,STEP,45);
  for(const f of upSpine)await riseLine(j,STEP,f);
  return stepAt(j,STEP,11);
}

export async function stepFromUpper(j:LineJourney){
  await j.walk(44.5,.22);
  await stepAt(j,STEP,11);
  for(const f of [...upSpine].reverse().slice(1))await dropLine(j,STEP,f);
  await dropLine(j,STEP,45);
  return stepAt(j,STEP,45);
}

export async function crossIntoSatchel(j:LineJourney){
  await j.through([L],SATCHEL,175);
  await untilPhysical(j,[],SATCHEL,79);
  await j.drive([],28);
  return stepAt(j,SATCHEL,79);
}

export async function returnToStep(j:LineJourney){
  await j.through([R],STEP,180);
  await untilPhysical(j,[],STEP,11);
  await j.drive([],28);
  return stepAt(j,STEP,11);
}

export async function toToe(j:LineJourney){
  await j.walk(142.5,.22);await stepAt(j,SATCHEL,79);
  return hopToward(j.page,j,SATCHEL,139.5,76);
}

export async function toStrap(j:LineJourney){
  await advanceTo(j,[L],s=>s.x<=136.65,'reach the true edge of the solid toe',65,1);
  await j.drive([],10);await stepAt(j,SATCHEL,76);
  return hopToward(j.page,j,SATCHEL,132.5,73);
}

export async function reachStrap(j:LineJourney){
  await j.walk(130.25,.22);await j.drive([],10);
  return stepAt(j,SATCHEL,73);
}

export async function reachShelf(j:LineJourney){
  await j.walk(124.5,.22);await j.drive([],10);
  return stepAt(j,SATCHEL,73);
}

export async function recoverLateMiss(j:LineJourney){
  await advanceTo(j,[L],s=>s.x<=134.65,'late step intentionally misses the outer strap',75,1);
  await j.drive([],30);
  await stepAt(j,SATCHEL,82);
  await j.walk(137.45,.23);
  await riseLine(j,SATCHEL,79);
  return riseLine(j,SATCHEL,76);
}


export async function backToLowerSatchelMouth(j:LineJourney){
  await j.walk(132.45,.23);await stepAt(j,SATCHEL,73);
  await hopToward(j.page,j,SATCHEL,138.5,76);
  await advanceTo(j,[R],s=>s.x>=145.1,'real return to the dry outer Satchel approach',130,2);
  await j.drive([],12);return stepAt(j,SATCHEL,79);
}

export function shapeRead(page:Page){
  return page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    g.render(1);
    return {room:p.def.id,footprint:p.def.footprint,marks:p.def.ents?.map(e=>[e.type,e.x,e.y]),toast:p.toast?.raw??p.toast?.text??null,
      ahead:(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id??null};
  });
}

export const FREED='a_satchel_freed';
export function readBag(page:Page,visual=false){
  return page.evaluate(({key,visual})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
    const b=p.ents.find((e):e is Entity&{slide:number;shelf:number}=>!e.dead&&'shelf'in e&&'slide'in e&&
      typeof e.shelf==='number'&&typeof e.slide==='number'&&e.x===127.5*16&&e.y===73*16);
    let leather:number|null=null;
    if(visual&&b){
      const c=new OffscreenCanvas(160,96).getContext('2d')!;
      b.render(c as unknown as CanvasRenderingContext2D,p,96,62);
      const frame=c.getImageData(0,0,160,96).data;
      for(let i=0;i<frame.length;i+=4)
        if(frame[i]===139&&frame[i+1]===84&&frame[i+2]===66&&frame[i+3]===255)
          leather=Math.min(leather??160,(i/4)%160);
    }
    return {room:p.def.id,bag:!!b,slide:b?.slide??null,shelf:b?.shelf??null,leather,
      flag:p.save.flags[key]??0,hp:p.hp,deaths:p.save.deaths,grounded:z.onGround,x:z.cx/16,feet:z.bottom/16,
      dry:!z.inWater,toast:p.toast?.raw??p.toast?.text??null};
  },{key:FREED,visual});
}
