/** Card 164: no-kit native controls through the witnessed recessed Vault mouth. */
import {expect,type Page} from '@playwright/test';
import type {Play} from '../../src/game/play';
import type {FannWindow} from '../fann-input';
import {T} from '../../src/engine/tilemap';
import {D,J,U} from './well-native';
import {VAULT,dropLine,lineAt,riseLine,untilPhysical,type LineJourney} from './line-native';
import {REST} from './vault-native';
import {expeditionSourceWorldmap,expeditionSnapshotTravelIds} from './preview-worldmap-source';

export const CLAY_PRINT='r_clay_imprint',DYE_PRINT='r_dye_lining_copy';
export const WEST_MOUTH=[13,33,4,1] as const,REST_ROOF=[13,0,4,1] as const;
export const eastGrille={x:93,y:6,w:1,h:5},lowGrille={x:24,y:12,w:4,h:1};
export const emptyMouth=[Array(4).fill(T.EMPTY)];
export const restBench=22.5;

export async function restNativeRead(page:Page){
  const {travelProof,shape,...live}=await page.evaluate(()=>{
    const p=(window as unknown as FannWindow).__game.scene as Play;
    const modal=p.modal as null|{i:number;tapAdvance?:boolean;script?:{text:string}[]};
    return {room:p.def.id,x:p.player.cx/16,feet:p.player.bottom/16,hp:p.hp,light:p.light,state:p.player.state,
      saveId:p.save.saveId,saveRoom:p.save.room,bench:p.def.ents?.filter(e=>e.type==='potterRest').length??0,
      service:p.def.ents?.some(e=>['save','npc','merchant','coins','secret'].includes(e.type))??false,
      shape:p.def.footprint?.join('/'),
      travelProof:{visited:[...p.save.visited],flags:{...p.save.flags},bosses:[...p.save.bosses],abilities:[...p.save.abilities],collected:[...p.save.collected]},
      modal:modal?{page:modal.i,tap:!!modal.tapAdvance,words:modal.script?.map(l=>l.text)??[]}:null,
    };
  });
  // This room intentionally has no samovar; do not fabricate a rest or open
  // a travel modal just to ask about its negative eligibility. The source
  // query observes the exact live snapshot and the real canonical room table.
  const map=await expeditionSourceWorldmap();
  const info=map.roomInfos().get(live.room);
  expect(info?.def.footprint?.join('/')).toBe(shape);
  return {...live,doors:info?.doors.map(d=>d.to)??[],travel:await expeditionSnapshotTravelIds(travelProof)};
}
export async function restServiceWest(j:LineJourney){
  await j.walk(110.5,.20);await lineAt(j,VAULT,11);
  for(const f of [14,17,20,23,26])await dropLine(j,VAULT,f);
  await j.walk(91.5,.20);await lineAt(j,VAULT,26);
  for(const f of [24,22,19,16])await riseLine(j,VAULT,f);
  await j.walk(55.5,.20);await lineAt(j,VAULT,16);
  for(const f of [19,22,25,28,31])await dropLine(j,VAULT,f);
  await j.walk(14.5,.20);return lineAt(j,VAULT,31);
}
export async function restServiceEast(j:LineJourney){
  await j.walk(55.5,.20);await lineAt(j,VAULT,31);
  for(const f of [28,25,22,19,16])await riseLine(j,VAULT,f);
  await j.walk(91.5,.20);await lineAt(j,VAULT,16);
  for(const f of [19,22,24,26])await dropLine(j,VAULT,f);
  await j.walk(110.5,.20);await lineAt(j,VAULT,26);
  for(const f of [23,20,17,14,11])await riseLine(j,VAULT,f);
  await j.walk(114.5,.20);return lineAt(j,VAULT,11);
}
export async function enterRest(j:LineJourney){
  await j.drive([D,J],2);
  await untilPhysical(j,[],REST,3,14.5,160);await j.drive([],24);
  for(const f of [5,8,11])await dropLine(j,REST,f);
  await j.walk(18.5,.21);return lineAt(j,REST,11);
}
export async function restRoof(j:LineJourney){
  await j.walk(14.5,.20);await lineAt(j,REST,11);
  for(const f of [8,5,3])await riseLine(j,REST,f);
}
export async function leaveRest(j:LineJourney){
  await restRoof(j);
  await j.through([J],VAULT,90);await untilPhysical(j,[],VAULT,31,14.5);
  await j.drive([],24);return lineAt(j,VAULT,31);
}
export async function lowerWorkshopApproach(j:LineJourney){
  await j.walk(25.5,.20);await lineAt(j,VAULT,31);
  for(const f of [29,26,23,20,17])await riseLine(j,VAULT,f);
}
export async function sitAtRest(j:LineJourney){
  await j.walk(restBench,.20);await lineAt(j,REST,11);
  await j.drive([U],1);await j.drive([],12);
  const s=await restNativeRead(j.page);
  expect(s).toMatchObject({room:REST,feet:11,state:'sit',x:22.125,modal:{page:0,tap:true}});
  return s;
}
export async function finishRestReading(j:LineJourney){
  for(let i=0;i<8&&(await restNativeRead(j.page)).modal;i++){
    await j.drive(['Enter'],1);await j.drive([],13);
  }
  expect(await restNativeRead(j.page)).toMatchObject({state:'normal',modal:null,feet:11});
}
