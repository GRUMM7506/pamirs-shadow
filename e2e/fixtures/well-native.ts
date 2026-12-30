/** Stage 103: real browser input through the Expedition Continue entry. */
import {expect,type Page,type TestInfo} from '@playwright/test';
import {TILE,MOVE} from '../../src/config';
import {BIT} from '../../src/engine/input';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang,Settings} from '../../src/game/settings';
import type {Loop} from '../../src/engine/loop';
import {auditTouches,FannTouch,type FannWindow} from '../fann-input';
import {caissonNative,type CaissonNative} from './caisson-native';

export const shrine='r_shrine',well='r_well',arena='r_boss';
export const open='well:open',daylight='r_sogd_shutters',lampKey='lamp:r_well:24,13';
export const oldVictories=['serpent','dev','nahang','bronze','dark','leopard'];
export const core=['dash','pogo','swim'] as const;
export const L='ArrowLeft',R='ArrowRight',U='ArrowUp',D='ArrowDown',J='Space',V='KeyV';
export const dry={wet:false,air:MOVE.airMax,hp:5,deaths:0};
const preserved=['crypt:open','r_sogd_rail','r_sogd_daylight','r_threshold_witnessed','r_threshold_lifted','boss:nahang'];
const cacheKeys=['secret:r_well:28,13'];
type W=Window & {__game:Game;__loop:Loop};
type Step=(j:WellNative)=>Promise<unknown>;

export interface WellCourse {
  shrineStartToApproach:Step;
  /** Leave the old shrine light alcove without teleporting or granting Light. */
  shrineGiftToApproach:Step;
  lightGiftFromShrineStart:Step;
  shrineApproachToMouth:Step;
  wellMouthToDry:Step;
  wellReturnToMouth:Step;
  shrineArrivalToSafe:Step;
  wellToBowlShadowed:Step;
  wellShadowedToBowl:Step;
  wellBowlToBronzeGate:Step;
  bronzeStartToWellGate:Step;
  /** Reach the safe side of the Bronze arena, or a real visible barrier. */
  bronzeWellToArenaShoulder:Step;
  bronzeShoulderToWellGate:Step;
  wellToCacheEntry:Step;
  wellGetCache:Step;
  wellCacheToBowl:Step;
  cacheAmount:number;
}

export const readWell=(page:Page)=>page.evaluate(({tile,keys,open,daylight,lampKey,solid,cacheKeys})=>{
  const p=(window as unknown as W).__game.scene as Play;
  const lamp=p.ents.find(e=>'flag' in e&&e.flag==='well'&&'charge' in e) as unknown as
    {cx:number,cy:number,charge:number,lit:boolean,key:string}|undefined;
  const rayBlocked=lamp&&Array.from({length:17},(_,i)=>{
    const t=(i+1)/18;
    return p.map.at(p.player.cx+(lamp.cx-p.player.cx)*t,p.player.cy+(lamp.cy-p.player.cy)*t);
  }).some(n=>n===solid);
  const rock=(x:number,y:number,w:number,h:number)=>Array.from({length:w*h},(_,i)=>p.map.get(x+i%w,y+Math.floor(i/w)))
    .every(v=>v===solid);
  return {room:p.def.id,checkpoint:p.save.saveId,x:p.player.cx/tile,y:p.player.bottom/tile,
    grounded:p.player.onGround,wet:p.player.inWater,air:p.player.air,hp:p.hp,deaths:p.save.deaths,coins:p.save.coins,
    abilities:[...p.save.abilities],bosses:[...p.save.bosses],locked:p.lockedDoors,cameraLocked:!!p.cam.lock,
    boss:p.bossActive&&'bossId' in p.bossActive?p.bossActive.bossId:null,
    lighting:p.lighting,light:p.light,star:p.perk('starjump'),modal:!!p.modal,playerMode:p.player.state,rayBlocked,
    wellFlag:p.save.flags[open]??0,daylight:p.save.flags[daylight]??0,litKey:p.save.flags[lampKey]??0,
    savedCache:cacheKeys.filter(k=>p.save.collected.includes(k)),
    savedWalls:[13,14].filter(y=>p.save.collected.includes('wall:r_well:28,'+y)),
    shelfWall:[13,14].map(y=>p.map.get(28,y)),
    separate:Object.fromEntries(keys.map(k=>[k,p.save.flags[k]??0])),
    futureStone:[rock(p.map.w-1,6,1,5),rock(43,p.map.h-1,4,1)],
    futureVisited:['h_tower','h_open_ledger'].filter(id=>p.save.visited.includes(id)),
    waterRoom:p.def.rows.some(row=>row.includes('~')),
    lamp:lamp?{x:lamp.cx/tile,y:lamp.cy/tile,charge:lamp.charge,lit:lamp.lit,key:lamp.key}:null,
    concealedCache:p.ents.some(e=>'key' in e&&e.key===cacheKeys[0]&&'concealSense' in e&&e.concealSense===true),
    gate:p.map.solids.find(s=>s.w===tile&&s.h===5*tile&&s.x===(p.def.id==='r_well'?0:p.map.w*tile-tile))?.active??null,
    toast:p.toast?.raw??p.toast?.text??null,
  };
},{tile:TILE,keys:preserved,open,daylight,lampKey,solid:T.SOLID,cacheKeys});

export async function wellBoot(page:Page,options:Partial<SaveData>={},lang:Lang='ru',star=false,settings:Partial<Settings>={}){
  if(star)await page.addInitScript(()=>{
    localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));
    localStorage.setItem('expedition4:pamir_shadow_skin','star');
  });
  const runner=await caissonNative(page,'history',{
    room:shrine,saveId:shrine,coins:41,abilities:[...core],
    visited:['l_pier','l_cave','l_tunnel','r_threshold_yard','r_hall1'],
    ...options,flags:{r_threshold_lifted:1,r_threshold_witnessed:1,...options.flags},
  },lang,settings);

  const walk=async (x:number,tolerance=.22)=>{
    for(let i=0;i<46;i++){
      const s=await runner.state();
      if(Math.abs(x-s.x)<tolerance)return s;
      await runner.drive([s.x<x?R:L],Math.max(1,Math.min(78,Math.floor((Math.abs(s.x-x)-tolerance)*6))));
      await runner.drive([],7);
    }
    throw Error('Cannot physically reach dry x '+x+': '+JSON.stringify(await runner.state()));
  };
  const hop=async(dir:typeof L|typeof R,delay:number,forward:number,rest=22)=>{
    await page.keyboard.down(J);
    try{
      await runner.drive([],delay);
      await runner.drive([dir],forward);
    }finally{await page.keyboard.up(J);}
    await runner.drive([],rest);
    return runner.state();
  };
  const stand=async(room:string,bottom:number)=>{
    const s=await runner.state();
    expect(s,JSON.stringify(s)).toMatchObject({room,...dry,grounded:true,bottom});
    return s;
  };
  return {...runner,walk,hop,stand};
}
export type WellNative=Awaited<ReturnType<typeof wellBoot>>;

export async function dismissGift(page:Page,j:WellNative){
  for(let i=0;i<20;i++){
    if(!(await readWell(page)).modal)return;
    await j.drive([],7);
    await j.drive(['Enter'],1);
  }
  throw Error('Native Light gift modal did not close');
}

/** Use an acquired or legally imported state only to arrange one device gesture. */
export async function acceptedTouch(page:Page,j:CaissonNative,info:TestInfo,label:string,
  kind:'down'|'left'|'jump'|'light',until:()=>Promise<boolean>){
  const c=page.context();
  const t=new FannTouch(page,await c.newCDPSession(page));
  const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const before=await read();
  await j.runLive();
  if(kind==='down')await t.stick(0,43);
  else if(kind==='left')await t.stick(-43,0);
  else await t.button(kind);
  try{
    await t.mask(BIT[kind]);
    await expect.poll(until,{timeout:6000,intervals:[25,45,60]}).toBe(true);
  }finally{
    await t.release();
    await page.evaluate(()=>(window as unknown as W).__loop.stop());
  }
  const after=await read();
  expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0});
  expect(after.trusted.pointerdown).toBeGreaterThan(before.trusted.pointerdown??0);
  await j.capture(info,label);
}
export {auditTouches};
