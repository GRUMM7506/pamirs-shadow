/** 120: use native keyboard/touch dispatch, observe movement without editing world or body state. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {hopToward,ice,road,roadBoot,roadFromVillage,village,villageRoadApproach} from './road-native';
import {straightUp} from './measure-native';
import {D,J,L,R,type WellNative} from './well-native';

type WindowGame=Window&{__game:Game;__dripSaveWrites:number};
type Rect=readonly [number,number,number,number];
export const wind='p_wind',glacier='p_glacier';
export const doubleOnly=['double'] satisfies SaveData['abilities'];
export const iceKit=['dash','pogo','swim','wall','light','double','hook'] satisfies SaveData['abilities'];
export const dryIce={room:ice,grounded:true,wet:false,air:600,hp:5,deaths:0};
export const previousLedger=['old-pamir-unrelated','heart:c_tower:24,6'];

export function readIce(page:Page,rects:readonly Rect[]=[]){
  return page.evaluate(({rects,solid,icy})=>{
    const w=window as unknown as WindowGame,p=w.__game.scene as Play,z=p.player;
    const near=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const wolves=p.ents.filter(e=>!e.dead&&'mobLook' in e&&e.mobLook==='wolf')
      .map(e=>e as unknown as {cx:number;cy:number;state:number;stateT:number;windup:number;facing:number});
    return {room:p.def.id,shape:p.def.footprint?.join('/')??null,checkpoint:p.save.saveId,x:z.cx/16,feet:z.bottom/16,
      hp:p.hp,deaths:p.save.deaths,grounded:z.onGround,wet:z.inWater,air:z.air,
      vx:z.body.vx,vy:z.body.vy,onIce:z.onIce,mode:z.state,double:z.doubleAvail,frame:p.input.frame,time:p.time,
      actions:p.input.cur,touch:p.input.touchMask,abilities:[...p.save.abilities],
      coins:p.save.coins,flags:{...p.save.flags},collected:[...p.save.collected],visited:[...p.save.visited],
      writes:w.__dripSaveWrites,preview:near?.current?.room.id??null,
      stone:rects.map(([x,y,a,b])=>Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(t=>t===solid)),
      iceTiles:p.map.touches(z.body.x,z.bottom,z.body.w,1,icy),
      wolves:wolves.map(e=>({x:e.cx/16,y:e.cy/16,state:e.state,t:e.stateT,tell:e.windup,facing:e.facing})),
      signs:p.ents.filter(e=>!e.dead&&'show' in e&&'text' in e).map(e=>e as unknown as {show:number;text:string})
        .filter(e=>e.show>.6).map(e=>e.text),
    };
  },{rects,solid:T.SOLID,icy:T.ICE});
}

export async function stageEstablishedTract(page:Page,abilities:SaveData['abilities']=[...doubleOnly],lang:Lang='ru',saved:Partial<SaveData>={}){
  const driver=await roadBoot(page,village,{collected:[...previousLedger],abilities,...saved},lang);
  await driver.boot();
  await driver.stand(village,8);
  await villageRoadApproach(driver);
  await roadFromVillage(driver);
  expect(await readIce(page)).toMatchObject({room:road,feet:11,hp:5,deaths:0,wet:false,abilities});
  return driver;
}

/** For an equal-position/equal-speed A/B comparison: repeat the actual walk and ice runup in two slots. */
export async function measureIceBrake(page:Page,driver:WellNative,direction:typeof L|typeof R,mode:'release'|'counter',ticks:number){
  const before=await readIce(page);
  expect(before).toMatchObject({...dryIce,onIce:true,iceTiles:true});
  expect(Math.abs(before.vx)).toBeGreaterThan(.5);
  const reverse=direction===R?L:R;
  const sign=direction===R?1:-1;
  await driver.drive(mode==='counter'?[reverse]:[],ticks);
  const after=await readIce(page);
  expect(after).toMatchObject({...dryIce,onIce:true,iceTiles:true,feet:before.feet});
  return {before,after,travel:(after.x-before.x)*sign,forwardSpeed:after.vx*sign};
}

export const iceEdge={road:[43,0,4,1],ice:[13,50,4,1],wind:[149,23,1,5],glacier:[133,17,4,1]} as const;

export async function roadIceApproach(j:WellNative){
  await j.stand(road,11);
  await j.walk(44.5,.20);
  for(const f of [8,5,2])await straightUp(j,road,f);
}

export async function roadToIce(j:WellNative){
  await roadIceApproach(j);
  await j.through([J],ice,50);
  await j.drive([],28);
  return j.stand(ice,48);
}

export async function dropIceToRoad(j:WellNative){
  await j.drive([D,J],1);
  await j.through([],road,55);
  await j.drive([],24);
  return j.stand(road,2);
}

export async function iceToRoad(j:WellNative){
  await j.walk(14.5,.20);
  await j.stand(ice,48);
  return dropIceToRoad(j);
}

export async function lowerIceSchool(page:Page,j:WellNative){
  await j.stand(ice,48);
  await j.walk(17.55,.20);
  await hopToward(page,j,ice,20.8,45);
  await j.walk(22.0,.18);
  await j.drive([],12);
  return j.stand(ice,45);
}

/** Keep a real direction held across actual game updates and stop reading at a waypoint. */
export async function runIceUntil(page:Page,direction:typeof L|typeof R,x:number,maxTicks=155){
  await page.keyboard.down(direction);
  try{
    const result=await page.evaluate(({x,right,maxTicks})=>{
      const g=(window as unknown as WindowGame).__game;
      const p=g.scene as Play;
      const z=p.player;
      for(let i=0;i<maxTicks&&g.scene===p&&p.hp===5&&(right?z.cx/16<x:z.cx/16>x);i++)g.update();
      return {room:p.def.id,x:z.cx/16,feet:z.bottom/16,onIce:z.onIce,hp:p.hp,ok:right?z.cx/16>=x:z.cx/16<=x};
    },{x,right:direction===R,maxTicks});
    expect(result,JSON.stringify(result)).toMatchObject({ok:true,room:ice,hp:5});
    return result;
  }finally{await page.keyboard.up(direction);}
}


export async function overPracticeLedge(page:Page,j:WellNative){
  await lowerIceSchool(page,j);
  await runIceUntil(page,R,34.8);
  return hopToward(page,j,ice,41.7,45);
}

export async function toUpperIceShelf(page:Page,j:WellNative){
  await j.walk(44.5,.20);
  await hopToward(page,j,ice,45.6,42);
  await j.walk(62.15,.20);
  await hopToward(page,j,ice,62.6,39);
  await j.walk(68.4,.20);
  for(const [x,f] of [[69.5,36],[69.5,33],[73.15,30]] as const)await hopToward(page,j,ice,x,f);
}

export async function overUpperWolf(page:Page,j:WellNative){
  await j.walk(78.6,.22);
  await hopToward(page,j,ice,81.1,27);
  await j.walk(91.05,.22);
  await hopToward(page,j,ice,97.0,30);
}
