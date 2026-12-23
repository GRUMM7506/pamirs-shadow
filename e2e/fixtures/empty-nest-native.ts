/** Card 155 physical travel and actor observations; test code never changes a body or room. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import {L,R,U} from './well-native';
import {straightUp} from './measure-native';
import {hopToward} from './road-native';
import {walkUntil} from './flume-native';
import {NEST,SPLIT_ROOM} from './split-native';
import {reedDrop,type ReedNative} from './reed-native';

export const WILLOW='t_willow',OXBOW='t_oxbow',NEST_PAYOFF='t_nest_perch_repaired';
export const NEST_SHAPE='100/111/001';
type Browser=Window&{__game:Game;__reedWrites?:number};
export function readNest(page:Page){
  return page.evaluate(({n,willow,oxbow,key,tile,stone})=>{
    const w=window as unknown as Browser,p=w.__game.scene as Play,h=p.player;
    const carry=p.ents.find(e=>'carrying'in e&&'losses'in e) as unknown as {carrying:boolean;arrival:number;losses:number}|undefined;
    const boar=p.ents.find(e=>'phase'in e&&'body'in e&&'bounds'in e&&'timer'in e) as unknown as
      {phase:string;cx:number;x:number;y:number;touchDamage:number}|undefined;
    const look=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent?.current?.room.id;
    return {room:p.def.id,x:h.cx/tile,feet:h.bottom/tile,ground:h.onGround,hp:p.hp,deaths:p.save.deaths,wet:h.inWater,
      air:h.air,shape:p.def.footprint?.join('/'),abilities:[...p.save.abilities],mode:h.state,flags:{...p.save.flags},
      willowStone:p.def.id===n&&[6,7,8,9,10].every(y=>p.map.get(0,y)===stone),
      unrelated:[willow,oxbow].filter(id=>look===id),
      visits:[...p.save.visited],claim:p.save.flags[key]??0,carry:carry&&{carrying:carry.carrying,losses:carry.losses,arrival:carry.arrival},
      boar:boar&&{phase:boar.phase,x:boar.cx/tile,touch:boar.touchDamage},toast:p.toast?.raw??p.toast?.text??null,
      clip:p.map.solidRect(h.body.x,h.body.y,h.body.w,h.body.h),writes:w.__reedWrites??0};
  },{n:NEST,willow:WILLOW,oxbow:OXBOW,key:NEST_PAYOFF,tile:TILE,stone:T.SOLID});
}
const SPLIT_WEST_TREADS=[13,16,19,22,25,28] as const;

export async function splitHighToWest(j:ReedNative){
  await j.stand(SPLIT_ROOM,8);
  await j.walk(63.5,.26);await j.stand(SPLIT_ROOM,8);
  await j.walk(49.5,.26);await j.stand(SPLIT_ROOM,10);
  await j.walk(26.5,.26);await j.stand(SPLIT_ROOM,12);
  await hopToward(j.page,j,SPLIT_ROOM,21.5,11);
  await j.walk(15.2,.24);
  await hopToward(j.page,j,SPLIT_ROOM,10.1,10);
  await j.walk(9.5,.22);
  for(const f of SPLIT_WEST_TREADS)await reedDrop(j,SPLIT_ROOM,f);
}

export async function splitHighToNest(j:ReedNative){
  await splitHighToWest(j);
  await j.through([L],NEST,130);await j.drive([],12);await j.stand(NEST,28);
}

export async function nestIntoSplit(j:ReedNative){
  await j.through([R],SPLIT_ROOM,160);await j.drive([],12);await j.stand(SPLIT_ROOM,28);
}

export async function climbSplitWest(j:ReedNative){
  await j.walk(9.5,.23);await j.stand(SPLIT_ROOM,28);
  for(const f of [25,22,19,16,13,10])await straightUp(j,SPLIT_ROOM,f);
  await j.walk(16.5,.23);await j.stand(SPLIT_ROOM,11);
  await j.walk(40.5,.23);await j.stand(SPLIT_ROOM,12);
  await hopToward(j.page,j,SPLIT_ROOM,44.5,10);
  await j.walk(56.5,.23);await hopToward(j.page,j,SPLIT_ROOM,61.5,8);
  await j.walk(81.5,.21);await j.stand(SPLIT_ROOM,8);
}

export async function eastToTwigs(j:ReedNative){
  await j.walk(74.5,.23);await j.stand(NEST,28);
  await hopToward(j.page,j,NEST,70.5,25);
  await j.walk(67.5,.22);await j.stand(NEST,25);
}

export async function twigToPerch(j:ReedNative){
  await j.walk(64.3,.21);await j.stand(NEST,25);
  await hopToward(j.page,j,NEST,61,22);
  await j.walk(50.4,.22);await hopToward(j.page,j,NEST,46.8,21);
  await j.walk(20.5,.22);await j.stand(NEST,21);
  await hopToward(j.page,j,NEST,20,20);
  await j.walk(19.8,.18);
  for(const f of [17,14,11])await straightUp(j,NEST,f);
  await j.walk(21.5,.21);await j.stand(NEST,11);
}

export async function perchToEast(j:ReedNative){
  // The perch itself is solid; retreat through the two actual adjacent one-way tiles.
  await j.walk(19.8,.18);await j.stand(NEST,11);
  for(const f of [14,17,20,21])await reedDrop(j,NEST,f);
  await j.walk(53.5,.23);await j.stand(NEST,22);
  await j.walk(67.5,.23);await j.stand(NEST,25);
  await j.walk(82.5,.25);await j.stand(NEST,28);
}

export async function takeRealTwigs(j:ReedNative){
  await eastToTwigs(j);
  await j.drive([],3);await j.drive([U],1);await j.drive([],3);
  expect(await readNest(j.page)).toMatchObject({claim:0,carry:{carrying:true,arrival:0}});
}

export async function returnFromLowerNest(j:ReedNative){
  await j.walk(74.5,.21);await j.stand(NEST,43);
  for(const f of [40,37,34,31,28])await straightUp(j,NEST,f);
  await walkUntil(j,R,81.5,100);await j.drive([],10);await j.stand(NEST,28);
}

export async function pickBoarPhase(j:ReedNative,phase:string,keys:string[]=[],max=80){
  for(let t=0;t<max;t++){
    const s=await readNest(j.page);
    if(s.boar?.phase===phase)return s;
    await j.drive(keys,1);
  }
  throw Error('Native boar never reached '+phase+': '+JSON.stringify(await readNest(j.page)));
}

export async function retreatFromBoarWarning(j:ReedNative){
  // A fresh ordinary jump back above the warning is not a dash or a boss-state edit.
  await j.drive([],3);await straightUp(j,NEST,43);
}
