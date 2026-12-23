/** Card 151. Read-only body/stone probes and true held controls on the Low Ledge. */
import {expect,type Page} from '@playwright/test';
import {TILE} from '../../src/config';
import {T} from '../../src/engine/tilemap';
import type {Play} from '../../src/game/play';
import type {Game} from '../../src/game/game';
import type {SaveData} from '../../src/game/save';
import {BRAKE,OLD_VISITS,bootBrake,type BrakeNative} from './brake-native';
import {BEACON,readFlume,rewardState,walkUntil} from './flume-native';
import {VANE} from './vane-native';
import {D,J,L,R} from './well-native';
import {stepDown,straightUp} from './measure-native';

export const LOW='v_low',EAGLE='v_eagle',CRAGS='v_top',RED='v_low_red_lantern';
export const LOW_MASK='11/01/01/11/01/01/11/10';
const LANES=[[13,16,0],[43,46,0],[13,16,135]] as const;

export function bootLow(page:Page,room:string=BRAKE,extra:Partial<SaveData>={}){
  return bootBrake(page,room,{abilities:['swim'],visited:[...OLD_VISITS,BRAKE,VANE,EAGLE,room],
    ...extra,flags:{[BEACON]:1,...extra.flags}});
}

type W=Window&{__game:Game};
export function verifyLowShell(page:Page){
  return page.evaluate(({solid,lanes})=>{
    const p=(window as unknown as W).__game.scene as Play,mask=p.def.footprint??[];
    const cell=(col:number,row:number)=>row>=0&&col>=0&&mask[row]?.[col]==='1';
    const owned=(x:number,y:number)=>cell(Math.floor(x/30),Math.floor(y/17));
    const falseOpenings:number[][]=[],actualFace:number[][]=[];
    for(let y=0;y<p.map.h;y++)for(let x=0;x<p.map.w;x++){
      if(!owned(x,y)||[[0,-1],[0,1],[-1,0],[1,0]].every(([dx,dy])=>owned(x+dx,y+dy)))continue;
      const proper=lanes.some(([a,b,f])=>x>=a&&x<=b&&y===f);
      const rock=p.map.get(x,y)===solid;
      if(proper)actualFace.push([x,y,Number(rock)]);
      else if(!rock)falseOpenings.push([x,y]);
    }
    return {room:p.def.id,shape:mask.join('/'),falseOpenings,actualFace};
  },{solid:T.SOLID,lanes:LANES});
}

export function dryLowerProgress(save:SaveData){
  return {...rewardState(save),vane:save.flags.v_shepherd_weight??0,brake:save.flags.v_dryer_shortcut??0,
    red:save.flags[RED]??0,beacon:save.flags[BEACON]??0,bosses:save.bosses,deaths:save.deaths};
}

export async function followTreads(j:BrakeNative,room:string,x:number,floors:readonly number[],up=false){
  await j.walk(x,.24);
  for(const floor of floors)await (up?straightUp:stepDown)(j,room,floor);
}

export async function verticalBoundary(j:BrakeNative,side:'up'|'down',other:string,settle=18){
  return j.through(side==='up'?[J]:[D,J],other,150).then(async()=>{
    await j.drive([],settle);
    return readFlume(j.page,true);
  });
}

/** Require a real planted body for each lane. Immutable flags are observed, never written after Continue. */
export async function onlySwim(j:BrakeNative,room:string,feet:number){
  const p=await readFlume(j.page,true);
  expect(p).toMatchObject({room,feet,hp:5,deaths:0,air:600,ground:true,wet:false,clip:false,abilities:['swim']});
  return p;
}

export async function ordinaryCanWait(j:BrakeNative,room:string,feet:number){
  const was=await onlySwim(j,room,feet);
  await j.drive([],70);
  const still=await onlySwim(j,room,feet);
  expect(still.x).toBeCloseTo(was.x,1);
}

export function lowRope(page:Page){
  return page.evaluate(({tile,key})=>{
    const p=(window as unknown as W).__game.scene as Play,pl=p.player;
    const a=p.ents.find(e=>'catches'in e&&'nearRope'in e) as unknown as {catches:number;nearRope(p:Play):boolean}|undefined;
    return {room:p.def.id,x:pl.cx/tile,feet:pl.bottom/tile,vy:pl.body.vy,hp:p.hp,ground:pl.onGround,
      wet:pl.inWater,catches:a?.catches??null,ropeReachable:a?.nearRope(p)??false,red:p.save.flags[key]??0};
  },{tile:TILE,key:RED});
}

export async function watchRope(j:BrakeNative,keys:string[],limit=42){
  for(const key of keys)await j.page.keyboard.down(key);
  try{
    return await j.page.evaluate(({limit,tile})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play;
      const a=p.ents.find(e=>'catches'in e&&'nearRope'in e) as unknown as {catches:number}|undefined;
      const initial=a?.catches;
      let peak=0;
      for(let t=0;t<limit&&a?.catches===initial;t++){peak=Math.max(peak,p.player.body.vy);g.update();}
      return {before:initial,count:a?.catches??null,feet:p.player.bottom/tile,vy:p.player.body.vy,
        hp:p.hp,airborne:!p.player.onGround,peak};
    },{limit,tile:TILE});
  }finally{for(const key of keys)await j.page.keyboard.up(key);}
}

type Lift = {x:number;y:number;w:number;period:number;solid:{dy:number}};
export const TOP_CAGE=490,BOTTOM_CAGE=510,BRAKE_CAGE=400;

/** Observe every actual simulation tick; riding proof must not teleport or pass through stone. */
export async function waitLowCage(j:BrakeNative,period:number,feet:number,aboard:boolean,tolerance=.25){
  const trace=await j.page.evaluate(({tile,period,feet,aboard,tolerance})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    const cave=p.ents.find(e=>'period'in e&&e.period===period) as unknown as Lift|undefined;
    if(!cave)return {good:false,reason:'no native cage at that period'};
    const char=p.player,b=char.body;
    const supported=()=>char.onGround&&char.bottom===cave.y&&char.cx>cave.x&&char.cx<cave.x+cave.w;
    const at=()=>Math.abs(cave.y/tile-feet)<=tolerance;
    const before=cave.y/tile;
    let n=0,clip=false,slipped=false;
    while(n<period+64&&!at()&&!clip&&!slipped){
      if(aboard&&!supported()){slipped=true;break;}
      g.update();n++;
      clip=p.map.solidRect(b.x,b.y,b.w,b.h);
    }
    return {good:at()&&!clip&&!slipped&&(!aboard||supported()),slipped,clip,n,from:before,
      to:cave.y/tile,playerFeet:char.bottom/tile,height:char.y/tile,riding:supported(),hp:p.hp};
  },{tile:TILE,period,feet,aboard,tolerance});
  expect(trace,JSON.stringify(trace)).toMatchObject({good:true,hp:5});
  return trace;
}

export async function waitCatchOrCabin(j:BrakeNative,period:number,catchFloor:number,max=280){
  const trace=await j.page.evaluate(({tile,period,catchFloor,max})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play,b=p.player;
    const cage=p.ents.find(e=>'period'in e&&e.period===period) as unknown as Lift|undefined;
    if(!cage)return {settled:false};
    const riding=()=>b.onGround&&b.bottom===cage.y&&b.cx>cage.x&&b.cx<cage.x+cage.w;
    const atCatch=()=>b.onGround&&b.bottom===catchFloor*tile;
    let n=0;
    while(!riding()&&!atCatch()&&n<max){g.update();n++;}
    return {settled:riding()||atCatch(),riding:riding(),atCatch:atCatch(),feet:b.bottom/tile,
      x:b.cx/tile,ts:n,hp:p.hp,wet:b.inWater};
  },{tile:TILE,period,catchFloor,max});
  expect(trace,JSON.stringify(trace)).toMatchObject({settled:true,hp:5,wet:false});
  return trace;
}

export async function catchToCabin(j:BrakeNative,period:number,low:number,catchFloor:number){
  const start=await waitCatchOrCabin(j,period,catchFloor);
  if(start.riding)return;
  await waitLowCage(j,period,low,false,.6);
  await j.drive([J],29);
  const retry=await waitCatchOrCabin(j,period,catchFloor);
  expect(retry,JSON.stringify(retry)).toMatchObject({riding:true,hp:5,wet:false});
}

export async function fromBrakeToLow(j:BrakeNative){
  await onlySwim(j,BRAKE,28);
  await j.walk(44.5,.22);await ordinaryCanWait(j,BRAKE,28);
  await j.drive([D,J],1);await j.drive([],250);
  await onlySwim(j,BRAKE,65);
  await verticalBoundary(j,'down',LOW);
  return onlySwim(j,LOW,3);
}

export async function fromLowRoofToDeck(j:BrakeNative,x:number){
  await followTreads(j,LOW,x,[6,9,11]);
  return onlySwim(j,LOW,11);
}

export async function lowerCages(j:BrakeNative){
  await j.walk(40.75,.25);await onlySwim(j,LOW,11);
  await j.drive([D,J],1);
  const top=await waitCatchOrCabin(j,TOP_CAGE,62);
  if(top.riding)await waitLowCage(j,TOP_CAGE,61,true,.01);
  await j.walk(47.7,.22);await onlySwim(j,LOW,62);
  await j.drive([D,J],1);
  const bottom=await waitCatchOrCabin(j,BOTTOM_CAGE,113);
  if(bottom.riding)await waitLowCage(j,BOTTOM_CAGE,112,true,.01);
  await j.walk(32.5,.24);await onlySwim(j,LOW,114);
  return {top,bottom};
}

export async function climbLowerCages(j:BrakeNative){
  const {hopToward}=await import('./road-native');
  await j.walk(44.2,.21);await onlySwim(j,LOW,114);
  await heldJumpToX(j,R,47.6);await j.drive([],10);
  await catchToCabin(j,BOTTOM_CAGE,112,113);
  await waitLowCage(j,BOTTOM_CAGE,65,true,.01);
  await hopToward(j.page,j,LOW,48.4,62);
  await j.walk(40.8,.24);await onlySwim(j,LOW,62);
  await catchToCabin(j,TOP_CAGE,61,62);
  await waitLowCage(j,TOP_CAGE,14,true,.01);
  await hopToward(j.page,j,LOW,40.7,11);
  return onlySwim(j,LOW,11);
}

export async function climbFromEagleMouth(j:BrakeNative){
  const {hopToward}=await import('./road-native');
  await followTreads(j,LOW,14.5,[130,127,124,121,118,115],true);
  await hopToward(j.page,j,LOW,18.4,114);
  return onlySwim(j,LOW,114);
}

export async function lowToOriginalBrakeFloor(j:BrakeNative){
  await followTreads(j,LOW,14.5,[9,6,3],true);
  await verticalBoundary(j,'up',BRAKE);
  await onlySwim(j,BRAKE,65);
  await j.walk(47.55,.24);await onlySwim(j,BRAKE,65);
  await catchToCabin(j,BRAKE_CAGE,64,65);
  await waitLowCage(j,BRAKE_CAGE,31,true,.01);
  await walkUntil(j,L,47.04,28);
  await j.drive([L,J],22);await j.drive([],22);
  await j.walk(41,.23);
  return onlySwim(j,BRAKE,28);
}

export async function heldJumpToX(j:BrakeNative,dir:typeof L|typeof R,to:number){
  await j.page.keyboard.down(J);
  try{await walkUntil(j,dir,to,65);}finally{await j.page.keyboard.up(J);}
}

const lowerVaneFloors=[82,85,88,91,94,97,99] as const;
const upperVaneFloors=Array.from({length:18},(_,i)=>25+i*3);
export async function fromVaneWorkbank(j:BrakeNative){
  await followTreads(j,VANE,43.5,upperVaneFloors);
  await stepDown(j,VANE,79);
  await followTreads(j,VANE,14.5,lowerVaneFloors);
  await verticalBoundary(j,'down',LOW);
  return onlySwim(j,LOW,3);
}
export async function toVaneWorkbank(j:BrakeNative){
  await followTreads(j,LOW,44.5,[9,6,3],true);
  await verticalBoundary(j,'up',VANE);
  const arrived=await readFlume(j.page);
  // Native seam momentum can catch the next honest tread straight away.
  expect([97,99]).toContain(arrived.feet);
  await onlySwim(j,VANE,arrived.feet);
  await followTreads(j,VANE,14.5,[97,94,91,88,85,82,79].filter(f=>f<arrived.feet),true);
  await followTreads(j,VANE,43.5,[...upperVaneFloors].reverse().concat(22),true);
  return onlySwim(j,VANE,22);
}

export async function watchDryLanding(j:BrakeNative,floor:number,timeout=115){
  const measured=await j.page.evaluate(({tile,floor,timeout})=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    let ticks=0;
    const char=p.player;
    const done=()=>char.onGround&&char.bottom===floor*tile;
    while(ticks<timeout&&!done()&&p.hp===5){g.update();ticks++;}
    return {done:done(),feet:char.bottom/tile,hp:p.hp,wet:char.inWater,ticks};
  },{tile:TILE,floor,timeout});
  expect(measured,JSON.stringify(measured)).toMatchObject({done:true,hp:5,wet:false});
  return measured;
}
