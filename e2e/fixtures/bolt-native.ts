/** 118: physical inputs and observational probes; no Dev API or saved flags after Continue. */
import type {Page} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {T} from '../../src/engine/tilemap';
import {FANN_DRAIN_LATCH as latch} from '../../src/world/fann-drain';
import {answered,dark,glowBoot,roots,well} from './glow-native';
import {stepDown,straightUp} from './measure-native';
import {D,J,L,R,type WellNative} from './well-native';

export {answered,dark,latch,roots,well};
export const bolt='k_fann_bolt',air='k_fann_air',drain='k_fann_drain',negative='x_negative';
export const dryBolt={room:bolt,grounded:true,headWet:false,wet:false,air:600,hp:5,deaths:0};
export const attack='KeyX';
type Rect=readonly [number,number,number,number];
type W=Window&{__game:Game;__dripSaveWrites:number};
export function boltBoot(page:Page,room=air,save:Partial<SaveData>={},lang:Lang='ru'){
  return glowBoot(page,room,{flags:{[answered]:1},...save},lang);
}

export function readBolt(page:Page,boxes:readonly Rect[]=[]){
  return page.evaluate(({boxes,rock,water,fake,latch,answered,dark,negative,roots})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const gear=p.ents.filter(e=>!e.dead&&e.hittable&&Math.floor(e.x/16)===55&&Math.floor(e.y/16)===13)
      .map(e=>({x:e.x/16,y:e.y/16,cx:e.cx/16,cy:e.cy/16,hittable:e.hittable}));
    const signs=p.ents.filter(e=>!e.dead&&'show'in e&&'text'in e)
      .map(e=>e as unknown as {text:string;show:number}).filter(e=>e.show>.65).map(e=>e.text);
    return {room:p.def.id,x:z.cx/16,y:z.cy/16,feet:z.bottom/16,air:z.air,hp:p.hp,deaths:p.save.deaths,
      playerMode:z.state,grounded:z.onGround,facing:z.facing,vy:z.body.vy,
      strike:p.attack?{dir:p.attack.dir,hit:[...p.attack.hit].map(e=>[Math.floor(e.x/16),Math.floor(e.y/16)])}:null,
      headWet:p.map.at(z.cx,z.body.y+4)===water,
      wet:z.inWater,light:p.light,lighting:p.lighting,coins:p.save.coins,shards:p.save.heartShards,
      flags:{...p.save.flags},latch:p.save.flags[latch]??0,echo:p.save.flags[answered]??0,dark:p.save.flags[dark]??0,
      abilities:[...p.save.abilities],bosses:[...p.save.bosses],visited:[...p.save.visited],hiddenVisited:p.save.visited.includes(negative),
      collected:[...p.save.collected],ch:!!p.cam.lock,toast:p.toast?.raw??p.toast?.text??null,gear,signs,writes:w.__dripSaveWrites,
      prizes:p.def.ents?.filter(e=>['save','coins','heart','vessel','secret','shrine','merchant','chest'].includes(e.type)).map(e=>e.type)??[],
      camera:[p.cam.x/16,p.cam.y/16],
      rootsDropConcealed:p.def.id===roots&&Array.from({length:4},(_,i)=>p.map.get(133+i,50)).every(t=>t===fake),
      negativeGate:p.map.solids.find(s=>s.x===119*16&&s.y===6*16&&s.w===16&&s.h===5*16&&!s.oneWay)?.active??null,
      buffers:boxes.map(([x,y,n,m])=>Array.from({length:n*m},(_,i)=>p.map.get(x+i%n,y+Math.floor(i/n))).every(v=>v===rock)),
      gates:p.map.solids.filter(s=>s.active&&!s.oneWay).map(s=>[s.x/16,s.y/16,s.w/16,s.h/16]),
    };
  },{boxes,rock:T.SOLID,water:T.WATER,fake:T.FAKE,latch,answered,dark,negative,roots});
}

export async function jumpTo(page:Page,j:WellNative,room:string,target:number,floor:number){
  await j.drive([],2);
  await page.keyboard.down(J);
  try{
    for(let i=0;i<24;i++){
      const s=await j.state(),d=target-s.x;
      await j.drive(Math.abs(d)<.19?[]:[d<0?L:R],1);
    }
  }finally{await page.keyboard.up(J);}
  for(let i=0;i<34;i++){
    const s=await j.state(),d=target-s.x;
    if(s.grounded&&s.bottom===floor&&Math.abs(d)<.36){await j.drive([],6);return j.stand(room,floor);}
    await j.drive(Math.abs(d)<.19?[]:[d<0?L:R],1);
  }
  return j.stand(room,floor);
}

/** Established 117 land routes, not a direct teleport to the new shaft. */
export async function crossWellDeck(j:WellNative){
  await j.walk(27.3,.22);
  await j.hop(R,8,22,24);
  await j.stand(well,9);
  await j.walk(57.32,.23);
  await j.hop(R,7,20,24);
  await j.stand(well,10);
  await j.walk(75.5,.23);
  return j.stand(well,11);
}
export async function wellToDryBranch(j:WellNative){
  await crossWellDeck(j);
  for(const f of [14,17,20,23,25,28])await stepDown(j,well,f);
  return j.stand(well,28);
}
export async function fromWellToAir(j:WellNative){
  await wellToDryBranch(j);
  for(const f of [31,34,36,39])await stepDown(j,well,f);
  await j.walk(47.7,.23);
  await j.stand(well,42);
  await j.walk(44.5,.23);
  await j.drive([],24);
  await j.stand(well,44);
  await stepDown(j,well,47);
  await j.through([D,J],drain,135);
  await j.drive([],28);
  await j.stand(drain,2);
  await j.walk(14.55,.23);
  for(const f of [5,8])await stepDown(j,drain,f);
  await j.walk(35.4,.22);
  await j.stand(drain,9);
  await j.walk(37.6,.22);
  await j.drive([],18);
  await j.stand(drain,12);
  for(const f of [15,18,21,24,27])await stepDown(j,drain,f);
  await j.through([R],air,190);
  await j.drive([],25);
  return j.stand(air,11);
}
export async function airRoof(page:Page,j:WellNative){
  for(const [x,f] of [[22.2,11],[25.4,9],[48.35,11],[51.3,10],[71.1,11],[74.45,9]] as const){
    if(f===11){await j.walk(x,.22);await j.stand(air,11);}
    else await jumpTo(page,j,air,x,f);
  }
  await j.walk(104.55,.22);
  for(const f of [8,5,2])await straightUp(j,air,f);
  return j.stand(air,2);
}
export async function fromAir(j:WellNative){
  await j.through([J],bolt,110);
  await j.drive([],30);
  return j.stand(bolt,65);
}
export async function backToAir(j:WellNative){
  await j.through([D,J],air,110);
  await j.drive([],30);
  return j.stand(air,2);
}

export const edge={
  airRoof:[103,0,4,1],airNegative:[119,6,1,5],boltSouth:[103,67,4,1],boltWest:[0,23,1,5],boltRoof:[43,0,4,1],
  wellEast:[89,23,1,5],rootsBottom:[13,50,4,1],rootsOther:[133,50,4,1],
} as const;


const lowerRuns=[
  [104.45,[62,59,56,53]],
  [96.65,[50,47,44,41,38]],
  [104.45,[35,32,29,26,23]],
  [99.8,[20,17,14]],
] as const;

export async function workDeck(j:WellNative){
  await j.stand(bolt,65);
  for(const [x,steps] of lowerRuns){
    await j.walk(x,.22);
    for(const f of steps)await straightUp(j,bolt,f);
  }
  return j.stand(bolt,14);
}
export async function downBolt(j:WellNative){
  const down=[
    [99.8,[17,20,23]],
    [104.45,[26,29,32,35,38]],
    [96.65,[41,44,47,50,53]],
    [104.45,[56,59,62,65]],
  ] as const;
  for(const [x,steps] of down){
    await j.walk(x,.22);
    for(const f of steps)await stepDown(j,bolt,f);
  }
  return j.stand(bolt,65);
}
export async function besideBolt(j:WellNative,fromEast=true){
  await j.walk(fromEast?57.35:53.65,.21);
  await j.walk(fromEast?56.15:54.3,.20);
  await j.drive([fromEast?L:R],1);
  await j.drive([],8);
  return j.stand(bolt,14);
}
export async function dryWestOut(j:WellNative){
  await j.walk(49.45,.23);
  for(const f of [17,20,23,26,28])await stepDown(j,bolt,f);
  return j.stand(bolt,28);
}
export async function workFromWest(j:WellNative){
  await j.walk(49.45,.23);
  for(const f of [26,23,20,17,14])await straightUp(j,bolt,f);
  return j.stand(bolt,14);
}
export async function rootsMouth(j:WellNative,open=true){
  await j.walk(44.5,.22);
  for(const f of (open?[11,8,5,2]:[11,8,5]))await straightUp(j,bolt,f);
  return j.stand(bolt,open?2:5);
}
export async function workFromRoof(j:WellNative){
  await j.walk(44.5,.22);
  const f=(await j.state()).bottom;
  for(const y of [5,8,11,14].filter(y=>y>f))await stepDown(j,bolt,y);
  return j.stand(bolt,14);
}
export async function northToRoots(j:WellNative){
  await rootsMouth(j);
  await j.through([J],roots,110);
  await j.drive([],26);
  return j.state();
}
/** Historical samovar to the old grounded west branch (not a spawn at a gate). */
export async function rootsToLower(page:Page,j:WellNative){
  await j.walk(80.55,.23);
  await j.hop(L,9,18,24);
  await j.stand(roots,26);
  await j.walk(23.55,.22);
  for(const f of [31,34,37,40,43])await stepDown(j,roots,f);
  // Cross above the old crystal beetle before committing to the lower grate.
  await jumpTo(page,j,roots,14.57,46);
  await j.walk(14.55,.22);
  return stepDown(j,roots,48);
}
export async function backFromRoots(j:WellNative){
  await j.walk(14.55,.22);
  const f=(await j.state()).bottom;
  if(f===46)await stepDown(j,roots,48);
  await j.through([D,J],bolt,105);
  await j.drive([],30);
  return j.stand(bolt,2);
}
