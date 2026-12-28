/** Card 152: native Observatory control, exact route and read-only optical telemetry. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import {TILE} from '../../src/config';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Settings} from '../../src/game/settings';
import {oldAfterDark} from './camp-native';
import {dome,laterMadina,hopToward} from './road-native';
import {realKit} from './shutter-native';
import {stepDown,straightUp} from './measure-native';
import {waitLowCage,catchToCabin,watchDryLanding} from './low-native';
import {D,J,L,R,wellBoot,type WellNative} from './well-native';

export const SHAFT='p_lens',WHISTLE='p_whistle',STAR=dome,PEAK='p_peak',SAIL='p_sail';
export const LENS='design:lens',LEOPARD='boss:leopard';
export const LENS_MASK='11/01/01/01/01/01';
const flags={...laterMadina,[LEOPARD]:0,'sogd_public:open':1,'crypt:open':1,
  r_threshold_witnessed:1,r_sogd_shutters:1};

export async function opticsBoot(page:Page,room:string=PEAK,save:Partial<SaveData>={},settings:Partial<Settings>={}){
  const j=await wellBoot(page,{room,saveId:room,coins:73,maxHp:5,heartShards:1,abilities:[...realKit],
    collected:['coins:k_root:31,14'],bosses:[...oldAfterDark,'leopard'],
    visited:['l_cave','r_sogd_names','l_crown','l_beach','l_wheel','p_shrine',room],
    routeGuidance:'explore',...save,flags:{...flags,...save.flags}},'en',false,
    {sfx:0,music:0,flashes:true,...settings});
  return {...j,page};
}
export type OpticsNative=Awaited<ReturnType<typeof opticsBoot>>;

type W=Window&{__game:Game;__lensSlotWrites?:number};
export function readOptics(page:Page){
  return page.evaluate(({tile,key})=>{
    const w=(window as unknown as W),p=w.__game.scene as Play;
    type Actor={signaled:number;signaling:boolean;signalVisible(p:Play):boolean};
    const control=p.ents.find(e=>'signaled'in e&&'signalVisible'in e) as unknown as Actor|undefined;
    const grip=p.player;
    const signal=control&&{pulses:control.signaled,active:control.signaling,visible:control.signalVisible(p)};
    return {room:p.def.id,x:grip.cx/tile,feet:grip.bottom/tile,ground:grip.onGround,hp:p.hp,
      wet:grip.inWater,deaths:p.save.deaths,air:grip.air,frescoes:[...p.save.frescoes],signal:signal??null,flash:p.flash,
      opt:p.game.settings.flashes,receipt:p.save.flags[key]??0,flags:{...p.save.flags},
      toast:p.toast?.text??null,visits:[...p.save.visited],writes:w.__lensSlotWrites??0,
      floorClip:p.map.solidRect(grip.body.x,grip.body.y,grip.body.w,grip.body.h)};
  },{tile:TILE,key:LENS});
}

export async function auditOpticsWrites(page:Page){
  await page.addInitScript(()=>{
    const w=window as unknown as W,original=Storage.prototype.setItem;
    w.__lensSlotWrites=0;
    Storage.prototype.setItem=function(key,value){
      if(key==='expedition4:pamir_shadow_slot_0')w.__lensSlotWrites=(w.__lensSlotWrites??0)+1;
      return original.call(this,key,value);
    };
  });
}

export const opticInventory=(s:SaveData)=>({coins:s.coins,collected:s.collected,abilities:s.abilities,
  frescoes:s.frescoes,heartShards:s.heartShards,bosses:s.bosses,
  farhod:s.flags['q:observatory']??0,shutter:s.flags.p_observatory_shutter??0,beacon:s.flags.p_observatory_beacon??0});

/** Actual route from the existing ordinary Peak Continue, not a staged f11 edge. */
export async function overPeakToStar(j:WellNative){
  await j.stand(PEAK,14);
  await j.walk(191.5,.32);
  await j.drive([J],35);await j.drive([],12);await j.stand(PEAK,12);
  await j.walk(193.5,.30);await j.hop(R,6,27,35);
  await j.stand(PEAK,11);await j.walk(206.8,.29);
  await j.through([R],STAR,90);await j.drive([],15);await j.stand(STAR,45);
}


export const STAR_ROOF=[20,23,26,29,32,35,38,40] as const;
export async function whistleMouth(j:OpticsNative){
  await j.stand(WHISTLE,6);
  await j.walk(11.3,.22);await stepDown(j,WHISTLE,10);
  await j.walk(10.5,.2);
  for(const f of [13,19,25,28])await stepDown(j,WHISTLE,f);
}

export async function highToWhistle(j:OpticsNative){
  await j.stand(SHAFT,11);
  await j.through([R],WHISTLE,150);await j.drive([],15);
  await j.stand(WHISTLE,28);
}

export async function backToOldWhistle(j:OpticsNative){
  await j.walk(10.5,.2);await straightUp(j,WHISTLE,25);
  for(const [x,f] of [[12.7,22],[10.8,19],[12.7,16],[10.8,13],[11.7,10]] as const)
    await hopToward(j.page,j,WHISTLE,x,f);
  await j.walk(20.5,.28);await j.stand(WHISTLE,10);
  // The published Sail continuation retains its usual Double jump.
  await j.drive([L,J],19);await j.drive([L],1);await j.drive([L,J],13);await j.drive([],43);
  await j.stand(WHISTLE,6);
}

export async function outerFrameDown(j:OpticsNative){
  await j.walk(47.1,.23);await j.stand(SHAFT,11);
  for(const f of [32,53,74,95]){
    await j.drive([],2);await j.drive([D,J],1);await watchDryLanding(j,f,167);
  }
  await j.walk(50.5,.24);await j.stand(SHAFT,95);
}

export async function lowToStar(j:OpticsNative){
  await j.walk(44.5,.24);
  for(const f of [97,99])await stepDown(j,SHAFT,f);
  await j.through([D,J],STAR,95);await j.drive([],17);
  await j.stand(STAR,20);
  for(const f of STAR_ROOF.slice(1))await stepDown(j,STAR,f);
  await j.walk(49.4,.22);await j.stand(STAR,42);
}

export async function starToShaft(j:OpticsNative){
  await j.walk(44.5,.24);await j.stand(STAR,43);
  for(const f of [...STAR_ROOF].reverse())await straightUp(j,STAR,f);
  await j.through([J],SHAFT,90);
  for(let t=0;t<16&&!(await j.state()).grounded;t++)await j.drive([],5);
  const received=await j.state();
  expect(received.x).toBeCloseTo(42.5,1);
  await j.stand(SHAFT,96);
}

export async function ascendOpticsCradle(j:OpticsNative,midRide?:()=>Promise<void>){
  await j.walk(40.6,.25);
  const catchPose=await j.state();
  if(catchPose.bottom===96)await j.stand(SHAFT,96);
  await catchToCabin(j,680,95,96);
  const midpoint=await waitLowCage(j,680,54,true,.27);
  expect(midpoint).toMatchObject({good:true,clip:false,slipped:false,riding:true,hp:5});
  expect(midpoint.from).toBeGreaterThan(70);
  await midRide?.();
  const ride=await waitLowCage(j,680,14,true,.01);
  expect(ride).toMatchObject({good:true,clip:false,slipped:false,riding:true,hp:5});
  await hopToward(j.page,j,SHAFT,40.5,11);
}

export function onlyRealOpticsFaces(page:Page){
  return page.evaluate(({solid})=>{
    const p=(window as unknown as W).__game.scene as Play,mask=p.def.footprint??[];
    const owns=(x:number,y:number)=>x>=0&&y>=0&&mask[Math.floor(y/17)]?.[Math.floor(x/30)]==='1';
    const holes:number[][]=[];
    for(let y=0;y<p.map.h;y++)for(let x=0;x<p.map.w;x++){
      if(!owns(x,y)||[[0,-1],[0,1],[-1,0],[1,0]].every(([dx,dy])=>owns(x+dx,y+dy)))continue;
      if(p.map.get(x,y)!==solid)holes.push([x,y]);
    }
    return {room:p.def.id,mask:mask.join('/'),holes};
  },{solid:T.SOLID});
}
