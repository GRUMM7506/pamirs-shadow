/** Card 167: real inputs on the new independent Salt Step pairs. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import type {AdjacentCells} from '../../src/gfx/adjacent-cells';
import type {Gate} from '../../src/game/entities/mech';
import {T} from '../../src/engine/tilemap';
import {dropLine,riseLine,untilPhysical,type LineJourney} from './line-native';
import {D,J,L,R} from './well-native';
import {bodySnapshot,doorAt,FANN_KIT,GAUGE,HISTORY,ROCK,SPUR,WEST,WOOL,woolAt,woolBoot,woolRead} from './wool-native';

export {bodySnapshot,doorAt,GAUGE,ROCK,SPUR,WEST,WOOL};
export const STEP='a_step',SATCHEL='a_satchel',SOLID=T.SOLID,OPEN=T.EMPTY;
export const PATH={
  spur:[0,57,1,5],stepSpur:[89,40,1,5],rock:[13,17,4,1],stepRock:[43,67,4,1],
  satchel:[30,6,1,5],
} as const;
export const STEP_KIT=['wall'] satisfies SaveData['abilities'];
export const HISTORIC_KIT=[...FANN_KIT,'wall'] satisfies SaveData['abilities'];
const history=[...HISTORY,SPUR,STEP];
type W=Window&{__game:Game};

export async function stepBoot(page:Page,room:string,extra:Partial<SaveData>={},lang:Lang='en'){
  return woolBoot(page,room,{
    saveId:room,visited:history,abilities:HISTORIC_KIT,...extra,flags:{[WEST]:1,...extra.flags},
  },lang);
}
export async function stepAt(j:LineJourney,room:string,floor:number){return woolAt(j,room,floor);}
export function stepRead(page:Page,tiles:readonly (readonly [number,number,number,number])[]=[],draw=false){
  return woolRead(page,tiles,draw);
}

export function wallSnapshot(page:Page,draw=false){
  return page.evaluate(draw=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,h=p.player;
    if(draw)g.render(1);
    const adjacent=(p as unknown as {adjacent?:AdjacentCells}).adjacent;
    const camera=adjacent?.margin(false,p.save.visited,flag=>p.ents.some(e=>'flag'in e&&e.flag===flag&&
      'isOpen'in e&&(e as Gate).isOpen(p)),h.cx,h.cy);
    return {room:p.def.id,x:h.cx/16,feet:h.bottom/16,hp:p.hp,deaths:p.save.deaths,ground:h.onGround,dry:!h.inWater,
      clip:p.map.solidRect(h.x,h.y,h.body.w,h.body.h),wall:h.wallDir,dx:h.body.vx,dy:h.body.vy,
      holds:h.wallStick,ice:h.onIce,light:p.light,camera:camera?.x??0,guide:camera&&'selected'in camera?camera.selected?.room.id??null:null,
      menu:!!p.modal,toast:p.toast?.raw??p.toast?.text??null};
  },draw);
}

/** Advance repeatable native time; observers only read the loaded Play/Player. */
export async function advanceTo(j:LineJourney,keys:string[],end:(s:Awaited<ReturnType<typeof wallSnapshot>>)=>boolean,
    label:string,max=160,chunk=3) {
  for(let n=0;n<=max;n+=chunk){
    const s=await wallSnapshot(j.page);
    if(end(s)){expect(s,JSON.stringify(s)).toMatchObject({hp:5,deaths:0,clip:false});return s;}
    await j.drive(keys,chunk);
  }
  throw Error(label+': '+JSON.stringify(await wallSnapshot(j.page)));
}

export async function climbStepShaft(j:LineJourney){
  await j.walk(44.5,.23);
  for(const floor of [62,59,56,53,50,47,45])await riseLine(j,STEP,floor);
}
export async function leaveStepToRock(j:LineJourney){
  await j.walk(44.5,.23);await stepAt(j,STEP,45);
  for(const floor of [47,50,53,56,59,62,65])await dropLine(j,STEP,floor);
  await j.through([D,J],ROCK,95);
  return untilPhysical(j,[],ROCK,21);
}

export async function oldSpurCatchToSeam(j:LineJourney) {
  await stepAt(j,SPUR,65);
  await j.walk(45.5,.26);await riseLine(j,SPUR,62);
  await j.through([L],STEP,440);
  return untilPhysical(j,[],STEP,45);
}

export async function returnSpurCatch(j:LineJourney) {
  await j.through([R],SPUR,620);
  await untilPhysical(j,[],SPUR,62);
  await j.walk(45.5,.24);
  await dropLine(j,SPUR,65);
  return stepAt(j,SPUR,65);
}

export async function realRockWallEntry(j:LineJourney,witness?:()=>Promise<unknown>){
  await j.walk(15.5,.24);await stepAt(j,ROCK,30);
  for(const floor of [27,24,21])await riseLine(j,ROCK,floor);
  await advanceTo(j,[L],s=>s.x<=13.55,'native left shoulder of the Stone shaft',70,1);
  await j.drive([],10);await stepAt(j,ROCK,21);
  const first=await advanceTo(j,[L,J],s=>s.wall===-1&&!s.ground,'reach real off-ground left Wall contact',26,1);
  expect(first.room).toBe(ROCK);
  if(witness)await witness();
  await j.drive([L],2);
  await j.through([R,J],STEP,36);
  return untilPhysical(j,[],STEP,65);
}

export async function backDownToOldRockCatch(j:LineJourney) {
  await j.walk(15.5,.23);await stepAt(j,ROCK,21);
  for(const floor of [24,27,30])await dropLine(j,ROCK,floor);
  return stepAt(j,ROCK,30);
}

export const studyNote={
  en:'The sack slid with us. We left this edge rough so we could get a better grip.',
  tg:'Халта ҳамроҳи мо мелағжид. Канорро ноҳамвор мондем, то борро боз маҳкам гирем.',
  ru:'Мешок скользил вместе с нами. Мы оставили край шершавым, чтобы перехватить ношу.',
} as const;

export async function enterSlickStrip(j:LineJourney) {
  await j.walk(34.5,.24);await stepAt(j,STEP,45);
  await advanceTo(j,[L],s=>s.x<=30.7,'real salt ledge takeoff',55,1);
  await j.drive([],10);await stepAt(j,STEP,45);
  await j.drive([L,J],15);
  return advanceTo(j,[],s=>s.ice&&s.ground&&s.feet===43,'land on true native Ice',42,1);
}

export function isApparentCollision(page:Page,box:readonly[number,number,number,number]){
  return page.evaluate(([x,y,w,h])=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.map.solidRect(x*16+1,y*16+1,w*16-2,h*16-2);
  },box);
}
