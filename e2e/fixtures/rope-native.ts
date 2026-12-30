/** Stage 114: the browser's real Continue, player, keys and touch. Probes only read. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import {FANN_TRAIL as F} from '../../src/world/fann-trail';
import {stepDown,straightUp} from './measure-native';
import {earnRim,enterMirror,inspectMirror,mirror,mirrorStance,mirrorUpperDeck,reachDryFaultHatch,reachFaultFromCave,ropeRoom,turnMirror,verifyMirror} from './mirror-native';
import {descendToMark,marks} from './chalk-native';
import {D,J,L,R,U,type WellNative} from './well-native';

type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];
const keys=[F.quest,F.chalk,F.rim,F.aligned,F.rope,'qi:let_spelunker','talk:q_fann_trail_done','song:dark'];
export const mirrorMouth=[89,6,1,5] as const;
export const ropeWestMouth=[0,23,1,5] as const;
export const marksHatch=[13,33,4,1] as const;
export const ropeHatch=[43,17,4,1] as const;

export function inspectRope(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({tile,stone,water,keys,rects,rooms})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,actor=p.player;
    const anchor=p.ents.find(e=>!e.dead&&'part' in e&&e.part==='rope');
    return {room:p.def.id,x:actor.cx/tile,foot:actor.bottom/tile,y:actor.cy/tile,grounded:actor.onGround,
      wet:actor.inWater,headWet:p.map.at(actor.cx,actor.body.y+4)===water,air:actor.air,hp:p.hp,deaths:p.save.deaths,
      skills:[...p.save.abilities],coins:p.save.coins,collected:[...p.save.collected],writes:w.__dripSaveWrites,
      flags:Object.fromEntries(keys.map(k=>[k,Number(p.save.flags[k]??0)])),
      visited:rooms.filter(k=>p.save.visited.includes(k)),anchor:anchor?{x:anchor.x/tile,y:anchor.y/tile}:null,
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/tile,s.y/tile,s.w/tile,s.h/tile]),
      stone:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(v=>v===stone)),
      cameraLocked:!!p.cam.lock,lang:p.game.settings.lang,toast:p.toast?.raw??p.toast?.text??null,modal:!!p.modal,
    };
  },{tile:TILE,stone:T.SOLID,water:T.WATER,keys,rects,rooms:[marks,mirror,ropeRoom,'r_sogd_gate_inside','k_resonance_01','k_glow']});
}

export async function actualMirrorApproach(page:Page,j:WellNative,earnDryRim=false){
  await reachFaultFromCave(j);
  if(earnDryRim)await earnRim(page,j);
  await reachDryFaultHatch(j);
  await enterMirror(j);
  return mirrorUpperDeck(j);
}
export async function trulyAlign(page:Page,j:WellNative){
  await mirrorStance(j);
  expect(await inspectMirror(page)).toMatchObject({room:mirror,flags:{[F.aligned]:0,[F.rope]:0}});
  await turnMirror(j);
  await turnMirror(j);
  await verifyMirror(page,j);
  expect(await j.save()).toMatchObject({flags:{[F.aligned]:1}});
}

export async function mirrorSeam(j:WellNative){
  await j.walk(85.5,.22);
  return j.stand(mirror,11);
}
export async function crossFromMirror(j:WellNative){
  await mirrorSeam(j);
  await j.through([R],ropeRoom,125);
  await j.drive([],36);
  return j.stand(ropeRoom,28);
}
async function ropeJump(page:Page,j:WellNative,x:number,floor:number){
  await page.keyboard.down(J);
  try{
    for(let f=0;f<50;){
      const s=await j.state(),dx=x-s.x;
      if(f>=24&&s.grounded&&s.bottom===floor&&Math.abs(dx)<.35)break;
      const step=f<40&&Math.abs(dx)>.65?3:1;
      await j.drive(Math.abs(dx)>.20?[dx>0?R:L]:[],step);
      f+=step;
    }
  }finally{
    await page.keyboard.up(J);
  }
  await j.drive([],10);
  return j.stand(ropeRoom,floor);
}
export async function ropeWestShelf(page:Page,j:WellNative){
  await j.walk(38,.19);
  await j.stand(ropeRoom,25);
  await ropeJump(page,j,34.7,23);
  await ropeJump(page,j,31.4,20);
  await j.walk(23.6,.21);
  for(const f of [23,26,29,32,35])await stepDown(j,ropeRoom,f);
  await j.walk(11.4,.20);
  for(const f of [33,31])await ropeJump(page,j,10.1,f);
  return ropeJump(page,j,6.5,28);
}
export async function exitToMirror(page:Page,j:WellNative){
  await ropeWestShelf(page,j);
  await j.through([L],mirror,370);
  await j.drive([],36);
  return j.stand(mirror,11);
}
export async function ropeAnchor(j:WellNative){
  if((await j.state()).x<14){
    await j.walk(9.6,.21);
    await j.stand(ropeRoom,31);
    for(const f of [33,35])await stepDown(j,ropeRoom,f);
    await j.walk(23.6,.22);
    await j.stand(ropeRoom,35);
    for(const f of [32,29,26,23,20])await straightUp(j,ropeRoom,f);
  }
  await j.walk(39.7,.19);
  return j.stand(ropeRoom,25);
}
export async function tieRope(j:WellNative){
  await j.drive([U],1);
  await j.drive([],12);
}
export async function toRopeRoof(j:WellNative){
  await ropeAnchor(j);
  await j.walk(44.5,.22);
  await j.stand(ropeRoom,25);
  for(const f of [22,19])await straightUp(j,ropeRoom,f);
  return j.stand(ropeRoom,19);
}
export async function roofToMarks(j:WellNative){
  await j.stand(ropeRoom,19);
  await j.through([J],marks,110);
  await j.drive([],36);
  await j.stand(marks,30);
  return straightUp(j,marks,27);
}
export async function marksSideApproach(j:WellNative){
  await descendToMark(j);
  await j.walk(14.5,.20);
  return j.stand(marks,27);
}
export async function marksToRope(j:WellNative){
  await stepDown(j,marks,30);
  await j.drive([D,J],2);
  if((await j.state()).room!==ropeRoom)await j.through([D],ropeRoom,135);
  await j.drive([],36);
  return j.stand(ropeRoom,19);
}
export async function lowerRopeRoof(j:WellNative){
  await j.walk(44.5,.22);
  for(const f of [22,25])await stepDown(j,ropeRoom,f);
  return j.stand(ropeRoom,25);
}
