/** Observe native mirror state; never write the player, flags or animation. */
import {expect,type Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import {FANN_TRAIL as F} from '../../src/world/fann-trail';
import {crossFault,dropFaultBench,ascendFaultBench,faultBoot,fault,light,reachMarks,surveyStance,westFaultRidge,eastFaultRidge,returnMarks} from './fault-native';
import {stepDown,straightUp} from './measure-native';
import {D,J,type WellNative,U} from './well-native';

export const mirror='k_trail_mirror',ropeRoom='k_trail_rope',resonance='k_resonance_01',sogd='r_sogd_gate_inside';
const flagKeys=[F.quest,F.chalk,F.rim,F.aligned,F.rope,'sogd_public:open','qi:let_spelunker','talk:q_fann_trail_done'];
type W=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];

export function mirrorBoot(page:Page,fixture:Partial<SaveData>={},lang:Lang='ru',star=false){
  return faultBoot(page,{...fixture,flags:{[F.chalk]:1,...fixture.flags}},lang,star);
}
export function inspectMirror(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({tile,solid,water,flags,rooms,rects})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,hero=p.player;
    const a=p.ents.find(e=>!e.dead&&'part' in e&&e.part==='mirror') as unknown as
      {x:number;y:number;angle:number;reflectionT:number;
        mirrorCanUse?:(scene:Play)=>boolean;receiverClear?:(scene:Play,angle:number)=>boolean}|undefined;
    const refill=p.ents.flatMap(e=>!e.dead&&'glow' in e&&'reflector' in e?
      [{x:e.cx/tile,y:e.cy/tile,glow:Number(e.glow)}]:[]);
    return {
      room:p.def.id,x:hero.cx/tile,y:hero.cy/tile,foot:hero.bottom/tile,grounded:hero.onGround,wet:hero.inWater,
      headWet:p.map.at(hero.cx,hero.body.y+4)===water,air:hero.air,hp:p.hp,deaths:p.save.deaths,
      skills:[...p.save.abilities],fuel:p.light,lit:p.lighting,star:p.perk('starjump'),mode:hero.state,
      lang:p.game.settings.lang,coins:p.save.coins,collected:[...p.save.collected],
      flags:Object.fromEntries(flags.map(k=>[k,Number(p.save.flags[k]??0)])),writes:w.__dripSaveWrites,
      visited:rooms.filter(k=>p.save.visited.includes(k)),
      puzzle:a?{x:a.x/tile,y:a.y/tile,angle:a.angle,transient:a.reflectionT,canUse:a.mirrorCanUse?.(p)??null,
        receivers:[0,1,2].map(i=>a.receiverClear?.(p,i)??null)}:null,refill,
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>({x:s.x/tile,y:s.y/tile,w:s.w/tile,h:s.h/tile})),
      rocks:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>
        p.map.get(x+i%a,y+Math.floor(i/a))).every(v=>v===solid)),
      modal:!!p.modal,cameraLocked:!!p.cam.lock,toast:p.toast?.raw??p.toast?.text??null,
    };
  },{tile:TILE,solid:T.SOLID,water:T.WATER,flags:flagKeys,rects,rooms:[fault,mirror,ropeRoom,resonance,sogd]});
}

export async function reachFaultFromCave(j:WellNative){
  await reachMarks(j);
  return crossFault(j);
}
export async function earnRim(page:Page,j:WellNative){
  await ascendFaultBench(j);
  await surveyStance(j);
  await j.drive([light],8);
  expect(await inspectMirror(page)).toMatchObject({room:fault,flags:{[F.rim]:0}});
  await j.walk(38.95,.16);
  expect(await j.save()).toMatchObject({flags:{[F.rim]:1,[F.chalk]:1}});
  await dropFaultBench(j);
  return j.stand(fault,28);
}

export async function turnMirror(j:WellNative){
  await j.drive([U],1);
  await j.drive([],3);
}
export async function verifyMirror(page:Page,j:WellNative){
  // Hold one actual key throughout and issue a physically fresh Up with the other.
  await page.keyboard.down(light);
  try{
    await j.drive([],3);
    await j.drive([U],1);
  }finally{
    await page.keyboard.up(light);
  }
}


export const mirrorFuture=[[0,6,1,5],[89,6,1,5]] as const;
export async function reachDryFaultHatch(j:WellNative){
  await westFaultRidge(j);
  await j.walk(32.6,.21);
  await j.stand(fault,28);
  for(const f of [31,34,37,40,43,46,49])await stepDown(j,fault,f);
  await j.walk(44.6,.22);
  return j.stand(fault,49);
}
export async function faultHatchToMarks(j:WellNative){
  await j.walk(32.6,.22);
  await j.stand(fault,49);
  for(const f of [46,43,40,37,34,31,28])await straightUp(j,fault,f);
  await eastFaultRidge(j);
  return returnMarks(j);
}
export async function enterMirror(j:WellNative){
  await j.stand(fault,49);
  await j.through([D],mirror,115);
  await j.drive([],35);
  return j.stand(mirror,3);
}
export async function mirrorUpperDeck(j:WellNative){
  await j.walk(74.5,.22);
  for(const f of [6,9,11])await stepDown(j,mirror,f);
  return j.stand(mirror,11);
}
export async function exitMirror(j:WellNative){
  await j.walk(74.5,.22);
  await j.stand(mirror,11);
  for(const f of [9,6,3])await straightUp(j,mirror,f);
  await j.through([J],fault,105);
  await j.drive([],33);
  return j.stand(fault,49);
}
export async function mirrorStance(j:WellNative){
  await j.walk(48.4,.20);
  return j.stand(mirror,11);
}


export async function mirrorRefillBench(j:WellNative){
  await j.walk(73.8,.2);
  await j.stand(mirror,11);
  for(const f of [14,17,20,23,26,27])await stepDown(j,mirror,f);
  return j.stand(mirror,27);
}
export async function upperAfterRefill(j:WellNative){
  await j.walk(73.8,.22);
  await j.stand(mirror,27);
  for(const f of [26,23,20,17,14,11])await straightUp(j,mirror,f);
  return j.stand(mirror,11);
}
