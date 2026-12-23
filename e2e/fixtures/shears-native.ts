/** Card 169: actual controls and read-only room/actor observations. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {dropLine,riseLine,untilPhysical,type LineJourney} from './line-native';
import {advanceTo} from './salt-step-native';
import {hopToward} from './road-native';
import {D,J,L,R} from './well-native';
import {bodySnapshot,doorAt,FREED,GAUGE,HISTORIC_KIT,ROCK,SATCHEL,SHEARS,SPUR,STEP,STEP_KIT,satchelBoot,stepAt,stepRead,WEST} from './satchel-native';
export {bodySnapshot,doorAt,FREED,GAUGE,HISTORIC_KIT,ROCK,SATCHEL,SHEARS,SPUR,STEP,STEP_KIT,stepAt,stepRead,WEST};
export const SETTLED='a_shears_settled',CLOUD='a_cloud',WHEEL='a_wheel';
export const SHEARS_MOUTHS={satchel:[163,0,4,1],shears:[13,16,4,1],cloud:[119,6,1,5],wheel:[103,50,4,1]} as const;
export type J169=LineJourney;
type W=Window&{__game:Game};
const known=[GAUGE,ROCK,SPUR,STEP,SATCHEL];
export async function shearsBoot(page:Page,room:string,extra:Partial<SaveData>={},lang:Lang='en'){
  return satchelBoot(page,room,{visited:known,abilities:STEP_KIT,...extra,flags:{[WEST]:1,...extra.flags}},lang);
}
export function shearsRead(page:Page){
  return page.evaluate(key=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,z=p.player;
    const local=p.ents.find(e=>'phase'in e&&'positions'in e&&'held'in e) as
      undefined|{phase:string;age:number;held:number;positions:number[]};
    return {phase:local?.phase??null,age:local?.age??null,held:local?.held??null,
      flock:local?.positions.map(x=>x/16)??[],
      room:p.def.id,hp:p.hp,x:z.cx/16,feet:z.bottom/16,wall:z.wallDir,grounded:z.onGround,
      deaths:p.save.deaths,wet:z.inWater,flag:p.save.flags[key]??0,words:p.toast?.raw??p.toast?.text??null,
      genericSheep:p.def.ents?.filter(e=>e.type==='lamb'||e.type==='sheep').map(e=>[e.type,e.x,e.y]),
      discovered:[...p.save.visited]};
  },SETTLED);
}
export async function quietUntil(j:J169,ok:()=>Promise<boolean>,limit=240) {
  for(let i=0;i<=limit;i+=2){if(await ok())return;await j.drive([],2);}
  throw Error('No expected physical/local rhythm state: '+JSON.stringify(await shearsRead(j.page)));
}

export const longRungs=[80,78,75,73,70,67,64,61,58,55,52,49,46,43,40,37,34,31,28,25,22,19,16,14,11] as const;

export async function satchelWholeAscent(j:J169,witness?:(name:string)=>Promise<unknown>){
  await j.walk(137.45,.23);await stepAt(j,SATCHEL,79);
  await dropLine(j,SATCHEL,82);
  await j.walk(50.5,.25);await stepAt(j,SATCHEL,82);
  for(const f of longRungs){
    await riseLine(j,SATCHEL,f);
    if(f===55||f===34){await j.walk(43.5,.23);await stepAt(j,SATCHEL,f);
      if(witness)await witness('169-rested-bend-f'+f);
      await j.walk(50.5,.23);}
  }
  await j.walk(95.5,.25);await stepAt(j,SATCHEL,13);
  await j.walk(131.5,.25);await stepAt(j,SATCHEL,14);
  await hopToward(j.page,j,SATCHEL,136.5,11);
  await j.walk(164.5,.22);
  for(const f of [9,7,4])await riseLine(j,SATCHEL,f);
  await advanceTo(j,[L],s=>s.x<=163.55,'native roof Wall approach',45,1);
  await j.drive([],10);
  await stepAt(j,SATCHEL,4);
  const wall=await advanceTo(j,[L,J],s=>s.wall===-1&&!s.ground,'real roof left Wall contact',28,1);
  expect(wall.room).toBe(SATCHEL);
  if(witness)await witness('169-actual-Wall-grip-at-roof');
  await j.drive([L],2);await j.through([R,J],SHEARS,48);
  await untilPhysical(j,[],SHEARS,14);await j.drive([],25);
  return stepAt(j,SHEARS,14);
}

export async function toStation(j:J169){
  await j.walk(20.5,.24);await stepAt(j,SHEARS,14);
  await hopToward(j.page,j,SHEARS,25.5,12);
  await hopToward(j.page,j,SHEARS,29.5,11);
  await j.walk(43.5,.23);return stepAt(j,SHEARS,11);
}

export async function shearsReturn(j:J169){
  await j.walk(25.5,.24);await stepAt(j,SHEARS,12);
  await j.walk(15.5,.23);await stepAt(j,SHEARS,14);
  await j.through([D,J],SATCHEL,95);
  await untilPhysical(j,[],SATCHEL,4);
  for(const f of [7,9,11])await dropLine(j,SATCHEL,f);
  await j.walk(108.5,.24);await stepAt(j,SATCHEL,14);
  await hopToward(j.page,j,SATCHEL,104.5,13);
  await j.walk(85.5,.24);await hopToward(j.page,j,SATCHEL,81.5,11);
  await j.walk(50.5,.23);await stepAt(j,SATCHEL,11);
  for(const f of [...[...longRungs].reverse().slice(1),82])await dropLine(j,SATCHEL,f);
  await j.walk(137.45,.23);await riseLine(j,SATCHEL,79);
  await j.walk(145.5,.23);
  return stepAt(j,SATCHEL,79);
}
