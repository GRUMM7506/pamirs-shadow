import {installPureObservers} from './preview-source-observers';
/** Card 154 proof helpers. Positive room changes are always made by trusted player input. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {L,R,D,J} from './well-native';
import {straightUp} from './measure-native';
import {catchToCabin,waitLowCage,watchDryLanding} from './low-native';
import {walkUntil} from './flume-native';
import {hopToward} from './road-native';
import {REED,reedDrop,reboundToLightReeds,type ReedNative} from './reed-native';

export const SPLIT_ROOM='t_split',NEST='t_nest',SHORE='t_split_shore_mark';
export const SPLIT_SHAPE='111/101';
export const OBSERVED={'q:tugai_survey':1,t_survey_bridge:1,t_survey_reeds:1};
type WB=Window&{__game:Game;__reedWrites?:number};
export function readSplit(page:Page){
  return page.evaluate(({s,n,empty,tile,mark})=>{
    const w=window as unknown as WB,p=w.__game.scene as Play,h=p.player;
    const actor=p.ents.find(e=>'nearMark'in e) as unknown as {cx:number;base:number;nearMark(p:Play):boolean}|undefined;
    return {room:p.def.id,x:h.cx/tile,feet:h.bottom/tile,ground:h.onGround,hp:p.hp,death:p.save.deaths,
      shape:p.def.footprint?.join('/'),wet:h.inWater,wading:h.wading,air:h.air,current:p.current(h.cx,h.cy),
      nestMouth:p.def.id===s&&[23,24,25,26,27].every(y=>p.map.get(0,y)===empty),
      nestKnown:p.save.visited.includes(n),mark:p.save.flags[mark]??0,visits:[...p.save.visited],
      flags:{...p.save.flags},clip:p.map.solidRect(h.body.x,h.body.y,h.body.w,h.body.h),writes:w.__reedWrites??0,
      actor:actor&&{x:actor.cx/tile,feet:actor.base/tile,near:actor.nearMark(p)},toast:p.toast?.text??null,
      abilities:[...p.save.abilities]};
  },{s:SPLIT_ROOM,n:NEST,empty:T.EMPTY,tile:TILE,mark:SHORE});
}

export async function reedToLowerSplitHatch(j:ReedNative){
  await reboundToLightReeds(j);
  await j.drive([R,J],20);await j.drive([R],1);
  await j.drive([R,J],58);await j.drive([],14);await j.stand(REED,8);
  await j.walk(64.5,.2);await j.stand(REED,8);
  await j.drive([],3);await j.drive([D,J],2);await watchDryLanding(j,59,330);
  await j.walk(44.5,.2);await j.stand(REED,59);
  await j.drive([],3);await j.drive([D,J],2);await watchDryLanding(j,82,240);
}

export async function reachSplitFloor(j:ReedNative){
  await j.walk(74.5,.2);await j.stand(SPLIT_ROOM,3);
  for(const f of [6,8,11,14,17,20,23])await reedDrop(j,SPLIT_ROOM,f);
}

export async function toSplitMarkDry(j:ReedNative){
  await j.walk(75.5,.2);await j.stand(SPLIT_ROOM,23);
  for(const [x,f] of [[72,21],[67.5,21],[64.5,23]])await hopToward(j.page,j,SPLIT_ROOM,x,f);
}

export async function splitMarkToRoof(j:ReedNative){
  for(const [x,f] of [[67.5,21],[72,21],[75.5,20]])await hopToward(j.page,j,SPLIT_ROOM,x,f);
  await j.walk(74.5,.2);await j.stand(SPLIT_ROOM,20);
  for(const f of [17,14,11,8,6,3])await straightUp(j,SPLIT_ROOM,f);
}

export async function liftReedBack(j:ReedNative){
  await j.stand(REED,82);
  await j.walk(47.55,.23);
  await catchToCabin(j,330,81,82);
  await waitLowCage(j,330,62,true,.03);
  await walkUntil(j,L,47.04,40);
  await j.drive([L,J],23);await j.drive([],20);await j.stand(REED,59);
  await j.walk(67.55,.23);
  await catchToCabin(j,475,58,59);
  await waitLowCage(j,475,11,true,.03);
  await walkUntil(j,L,67.04,40);
  await j.drive([L,J],23);await j.drive([],20);await j.stand(REED,8);
}

/** View/door discovery is read from runtime; do not activate any map or quest receipt. */
export async function splitTopology(page:Page){
  await installPureObservers(page);return page.evaluate(async()=>{
    const path='/__pamir_e2e_pure_observers.js';
    const {travelStops,roomInfos}:typeof import('../../src/ui/worldmap')=await import(/* @vite-ignore */ path);
    const p=(window as unknown as WB).__game.scene as Play;
    return {doors:roomInfos().get(p.def.id)?.doors.map(d=>d.to)??[],
      travel:travelStops(p.save.visited,p.save.flags,p.save.bosses).map(d=>d.id)};
  });
}

export async function walkSplitWet(j:ReedNative){
  await j.walk(75.5,.2);await j.stand(SPLIT_ROOM,23);
  await walkUntil(j,L,69.5,90);await j.drive([],8);
  const middle=await readSplit(j.page);
  expect(middle).toMatchObject({room:SPLIT_ROOM,wet:true,wading:true,air:600,hp:5,death:0});
  expect(middle.current).toBeGreaterThan(0);
  await walkUntil(j,L,64.75,100);await j.drive([],8);
  await j.stand(SPLIT_ROOM,23);
}
