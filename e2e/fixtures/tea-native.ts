/** Card 172: genuine movement, fresh interactions and read-only cooling observations. */
import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {Entity} from '../../src/game/entity';
import {TEA_LAYOUT,TEA_ROOM} from '../../src/world/tea-route';
import {HORN,TEA,stepAt,type HornJourney} from './horn-native';
import {riseLine,dropLine,untilPhysical} from './line-native';
import {D,J,L,R} from './well-native';
import {walkCloud} from './cloud-native';
export const SERVED='a_tea_served',FREED='a_satchel_freed';
export const TEA_FACE=[13,33,4,1] as const;
export async function hornRoof(j:HornJourney){
  await j.walk(44.5,.22);await stepAt(j,HORN,11);
  for(const f of [9,6,3])await riseLine(j,HORN,f);
}
export async function hornToTea(j:HornJourney){
  await j.through([J],TEA,105);return untilPhysical(j,[],TEA,31);
}
export async function teaUpper(j:HornJourney){
  await walkCloud(j,22.5,.23);await stepAt(j,TEA,31);
  for(const f of [28,25,22,19,16,13,11]){
    await j.drive([],2);await j.page.keyboard.down(J);
    try{
      for(let i=0;i<24;i++){const s=await j.state();await j.drive(s.x<25.35?[R]:s.x>25.8?[L]:[],1);}
    }finally{await j.page.keyboard.up(J);}
    for(let i=0;i<60;i++){
      const s=await j.state();if(s.grounded&&s.bottom===f&&Math.abs(s.x-25.5)<.65)break;
      await j.drive(s.x<25.35?[R]:s.x>25.8?[L]:[],1);
    }
    await stepAt(j,TEA,f);
  }
}
export async function teaStation(j:HornJourney,x:number){
  await walkCloud(j,x,.23);await j.drive([],5);return stepAt(j,TEA,11);
}
export async function teaDown(j:HornJourney){
  await teaStation(j,25.5);
  for(const f of [13,16,19,22,25,28,31]){
    await j.drive([D,J],2);
    for(let i=0;i<100;i++){
      const s=await j.state();
      if(s.grounded&&s.bottom===f)break;
      await j.drive(s.x<25.4?[R]:s.x>26.2?[L]:[],1);
    }
    // A held horizontal input cannot replace a physical landing.
    await stepAt(j,TEA,f);
  }
  await walkCloud(j,14.5,.23);await stepAt(j,TEA,31);
}
export async function teaToHorn(j:HornJourney){
  await j.through([D,J],HORN,105);return untilPhysical(j,[],HORN,3);
}
export async function hornFromRoof(j:HornJourney){
  for(const f of [6,9,11])await dropLine(j,HORN,f);
}
export function teaRead(page:Page){
  return page.evaluate(({key,room,mount,stations})=>{
    const g=(window as unknown as {__game:Game}).__game,p=g.scene as Play;
    // The production bundle minifies TeaRest's constructor name. Read the
    // unique live bowl controller at its authored kettle, including actual
    // station mounts; do not infer the phase from the toast or durable flag.
    type Tea=Entity&{phase:string;age:number;mounted(p:Play,station:'kettle'|'sill'|'elder'):boolean};
    const authored=p.def.id===room?p.def.ents?.filter(e=>e.type==='teaRest'&&e.x===mount[0]&&e.y===mount[1]).length??0:0;
    const live=p.def.id===room?p.ents.filter(e=>e.x===(mount[0]+.5)*16&&e.y===(mount[1]+1)*16&&e.w===16&&e.h===16&&!e.dead&&!e.enemy&&
      'phase'in e&&typeof e.phase==='string'&&'age'in e&&typeof e.age==='number'&&
      'mounted'in e&&typeof e.mounted==='function') as Tea[]:[];
    const tea=authored===1&&live.length===1&&stations.every(station=>live[0]!.mounted(p,station))?live[0]:undefined;
    return {room:p.def.id,phase:tea?.phase??null,age:tea?.age??null,served:p.save.flags[key]??0,
      words:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,time:p.time,wind:p.wind(),
      saveId:p.save.saveId,saveRoom:p.save.room,maxHp:p.save.maxHp,light:p.light};
  },{key:SERVED,room:TEA_ROOM,mount:TEA_LAYOUT.kettle,stations:['kettle','sill','elder'] as const});
}
export async function waitTea(j:HornJourney,phase:string,limit=145){
  for(let i=0;i<=limit;i++){
    const s=await teaRead(j.page);if(s.phase===phase)return s;
    await j.drive([],1);
  }
  throw Error('Tea never reached '+phase+' via native elapsed ticks '+JSON.stringify(await teaRead(j.page)));
}
/** Export current in-game visited history; before a local autosave this is
 * intentionally newer than the durable samovar checkpoint. */
export function teaArchive(page:Page){
  return page.evaluate(()=>structuredClone(((window as unknown as {__game:Game}).__game.scene as Play).save));
}
