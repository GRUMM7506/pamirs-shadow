/** Card 171: actual native movement through independent reciprocal pairs. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Entity} from '../../src/game/entity';
import {HORN_LAYOUT,HORN_ROOM} from '../../src/world/horn-route';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {dropLine,riseLine,untilPhysical,type LineJourney} from './line-native';
import {CLOUD,HORN,ROCK,STEP,SATCHEL,SHEARS,WEST,cloudBoot,crossGap,lookout,walkCloud,stepAt,stepRead,bodySnapshot} from './cloud-native';
import {D,J,L,R} from './well-native';
import {hopToward} from './road-native';
export {CLOUD,HORN,ROCK,STEP,SATCHEL,SHEARS,WEST,stepAt,stepRead,bodySnapshot};
export const THREADS='l_threads',TEA='a_tea';
export const MOUTHS={cloud:[149,6,1,5],hornCloud:[0,6,1,5],threads:[103,0,4,1],hornThreads:[43,84,4,1],tea:[43,0,4,1]} as const;
export type HornJourney=LineJourney;
const history=[ROCK,STEP,SATCHEL,SHEARS,CLOUD];
export async function hornBoot(page:Page,room:string,extra:Partial<SaveData>={},lang:Lang='en'){
  return cloudBoot(page,room,{visited:history,abilities:['wall'],...extra,flags:{[WEST]:1,...extra.flags}},lang);
}
export async function cloudToHorn(j:HornJourney){
  await stepAt(j,CLOUD,28);
  await crossGap(j);await lookout(j);
  await walkCloud(j,145.5,.23);
  await stepAt(j,CLOUD,11);
  const before=await stepRead(j.page,[],true);
  if(!before.visits.includes(HORN))expect(before.preview).not.toBe(HORN);
  await j.through([R],HORN,150);
  return untilPhysical(j,[],HORN,11);
}
export async function hornToCloud(j:HornJourney){
  await j.through([L],CLOUD,650);
  return untilPhysical(j,[],CLOUD,11);
}
export const upperSpine=[14,17,20,23,26,29,32,35,38,41,43,45] as const;
export const lowerSpine=[48,51,54,57,60,63,66,69,72,75,78,81] as const;
export async function descendHornUpper(j:HornJourney,stop=45){
  await j.walk(74.5,.22);
  for(const f of upperSpine){
    await dropLine(j,HORN,f);
    if(f===stop)return stepAt(j,HORN,f);
  }
  throw Error('No such Horn upper descent landing '+stop);
}
export async function lowerHornFromTurn(j:HornJourney){
  await j.walk(44.5,.22);await stepAt(j,HORN,45);
  for(const f of lowerSpine)await dropLine(j,HORN,f);
}
export async function riseHornLower(j:HornJourney){
  await j.walk(44.5,.22);await stepAt(j,HORN,81);
  for(const f of [...lowerSpine].reverse().slice(1))await riseLine(j,HORN,f);
  return riseLine(j,HORN,45);
}
export async function riseHornUpper(j:HornJourney){
  await j.walk(74.5,.22);await stepAt(j,HORN,45);
  for(const f of [...upperSpine].reverse().slice(1))await riseLine(j,HORN,f);
  return riseLine(j,HORN,11);
}
export async function threadsRoof(j:HornJourney){
  await j.walk(100.5,.23);await stepAt(j,THREADS,11);
  await hopToward(j.page,j,THREADS,104.5,9);
  for(const f of [6,3])await riseLine(j,THREADS,f);
}
export async function threadsFromRoof(j:HornJourney){
  await j.walk(104.5,.23);
  for(const f of [6,9,11,13])await dropLine(j,THREADS,f);
  return hopToward(j.page,j,THREADS,101.5,11);
}
export async function hornToThreads(j:HornJourney){
  await j.walk(44.5,.23);await stepAt(j,HORN,81);
  await j.through([D,J],THREADS,105);
  return untilPhysical(j,[],THREADS,3);
}
export async function threadsToHorn(j:HornJourney){
  await j.through([J],HORN,105);
  return untilPhysical(j,[],HORN,81);
}
export const CALLED='a_horn_called',THREADS_ENTERED='horn_threads_entered';
export function calls(page:Page){
  return page.evaluate(({called,entered,room,mounts})=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    // Both sources have distinct authored mounts and real live parts. The
    // production constructor names are minified; measure their actual signal
    // state, never infer a call or arrival from a toast/receipt.
    type Call=Entity&{part:string;phase:string;age:number;span:number;arrived:boolean;lambX:number;mounted(p:Play):boolean};
    const actor=p.def.id===room?mounts.flatMap(([part,[x,y]])=>{
      const authored=p.def.ents?.filter(e=>e.type==='hornCall'&&e.part===part&&e.x===x&&e.y===y).length??0;
      const live=p.ents.filter(e=>e.x===(x+.5)*16&&e.y===(y+1)*16&&e.w===16&&e.h===14&&!e.dead&&!e.enemy&&
        'part'in e&&e.part===part&&'phase'in e&&typeof e.phase==='string'&&'age'in e&&typeof e.age==='number'&&
        'span'in e&&typeof e.span==='number'&&'arrived'in e&&typeof e.arrived==='boolean'&&
        'lambX'in e&&typeof e.lambX==='number'&&'mounted'in e&&typeof e.mounted==='function') as Call[];
      return authored===1&&live.length===1&&live[0]!.mounted(p)?[live[0]!]:[];
    }):[];
    return {actors:actor.map(a=>({part:a.part,phase:a.phase,age:a.age,span:a.span,arrived:a.arrived,lamb:a.lambX/16})),
      called:p.save.flags[called]??0,entered:p.save.flags[entered]??0,words:p.toast?.raw??p.toast?.text??null,
      generic:p.def.ents?.filter(e=>e.type==='lamb'||e.type==='sheep').length??0};
  },{called:CALLED,entered:THREADS_ENTERED,room:HORN_ROOM,mounts:[['upper',HORN_LAYOUT.upperCall],['lower',HORN_LAYOUT.lowerCall]] as const});
}
export const lowerCall=async(page:Page)=>(await calls(page)).actors.find(a=>a.part==='lower')!;
export const upperCall=async(page:Page)=>(await calls(page)).actors.find(a=>a.part==='upper')!;
export async function waitCall(j:HornJourney,condition:()=>Promise<boolean>,frames=125){
  for(let i=0;i<=frames;i++){if(await condition())return;await j.drive([],1);}
  throw Error('Real horn signal did not complete '+JSON.stringify(await calls(j.page)));
}
