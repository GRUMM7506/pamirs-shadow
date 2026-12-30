/** 126: actual Reeds–Grove travel and read-only historical cache probes. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {healthy,oldAfterDark} from './camp-native';
import {oldParcel} from './glacier-native';
import {hopToward,laterMadina,roadBoot} from './road-native';
import {stepDown,straightUp} from './measure-native';
import {D,J,L,R,type WellNative} from './well-native';

export const reeds='t_reeds',poplars='t_poplars',camp='t_camp',den='t_den',swamp='t_swamp',oxbow='t_oxbow';
export const survey='q:tugai_survey',postal='design:post',oldReedCache='coins:t_reeds:42,9';
export const oldPouches=['coins:t_poplars:41,5','coins:t_poplars:51,7'] as const;
export const LIGHT='KeyV',DASH='KeyC',ATTACK='KeyX';
export const inlet={rearX:141.5,lowerX:142.65,reedX:104.5,poplarX:74.5};
export const edges126={
  reeds:[103,67,4,1],grove:[73,0,4,1],
  den:[0,23,1,5],swamp:[119,6,1,5],oxbow:[43,50,4,1],
  reedFoliage:[149,40,1,5],reedCity:[73,0,4,1],
} as const;
type W=Window&{__game:Game;__dripSaveWrites:number};

export async function readPoplars(page:Page){
  return page.evaluate(({edges,stone,water,keys,reedPurse})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    type HintEntity={key:string;amount?:number;revealed?:(s:Play)=>boolean;dead:boolean;cx:number;cy:number;concealSense?:boolean};
    const pouches=p.ents.filter(e=>'key'in e&&keys.includes(String(e.key))) as unknown as HintEntity[];
    const threats=p.ents.filter(e=>e.enemy&&'mobLook'in e) as unknown as
      {mobLook:string;cx:number;cy:number;vx:number;vy:number;state:number;stateT:number;windup:number;hp:number;dead:boolean}[];
    const glimpse=(x:number,y:number)=>x>=p.cam.x&&x<=p.cam.x+p.cam.viewW&&y>=p.cam.y&&y<=p.cam.y+p.cam.viewH;
    const glimpseCache=pouches.some(e=>!e.dead&&glimpse(e.cx,e.cy));
    const closed=(box:readonly [number,number,number,number])=>{
      const [x,y,a,b]=box;
      return Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(t=>t===stone);
    };
    const adjacent=(p as unknown as {adjacent?:{current?:{room:{id:string}}}}).adjacent;
    const hiddenZones=p.ents.filter(e=>'key'in e&&String(e.key).startsWith('secret:t_poplars:')) as unknown as HintEntity[];
    return {room:p.def.id,checkpoint:p.save.saveId,x:z.cx/16,y:z.cy/16,feet:z.bottom/16,grounded:z.onGround,mode:z.state,
      deaths:p.save.deaths,hp:p.hp,wet:z.inWater,headWater:p.map.at(z.cx,z.body.y+2)===water,air:z.air,
      cameraLocked:!!p.cam.lock,hits:p.hitsTaken,dashCooldown:z.dashCd,light:p.light,lighting:p.lighting,sense:p.perk('sense')||p.save.equipped.includes('sense'),
      flags:{...p.save.flags},abilities:[...p.save.abilities],coins:p.save.coins,writes:w.__dripSaveWrites,
      visits:[...p.save.visited],collected:[...p.save.collected],preview:adjacent?.current?.room.id??null,
      toast:p.toast?.raw??p.toast?.text??null,fakeAlpha:p.fakeAlpha,glimpseCache,
      whisperGate:p.ents.filter(e=>'flag'in e&&'solid'in e&&typeof e.solid==='object'&&e.solid!==null&&'active'in e.solid&&e.flag==='all:ab:double,ab:swim'&&e.x===149*16&&e.y===40*16).map(e=>({flag:(e as unknown as {flag:string}).flag,closed:(e as unknown as {solid:{active:boolean}}).solid.active})),
      oldReedPurseExists:p.ents.some(e=>'key'in e&&e.key===reedPurse&&!e.dead),
      pouches:pouches.map(e=>({key:e.key,amount:e.amount,x:e.cx/16,y:e.cy/16,dead:e.dead,concealed:e.revealed?!e.revealed(p):false})),
      hiddenZones:hiddenZones.map(e=>({key:e.key,senseConcealed:!!e.concealSense})),
      enemies:threats.map(e=>({x:e.cx/16,y:e.cy/16,vx:e.vx,vy:e.vy,kind:e.mobLook,state:e.state,t:e.stateT,tell:e.windup,hp:e.hp,dead:e.dead,visible:glimpse(e.cx,e.cy)})),
      stones:Object.fromEntries(Object.entries(edges).map(([key,rect])=>[key,closed(rect)])),
    };
  },{edges:edges126,stone:T.SOLID,water:T.WATER,keys:[...oldPouches] as string[],reedPurse:oldReedCache});
}

export async function poplarsBoot(page:Page,room:string=reeds,options:Partial<SaveData>={},lang:Lang='en'){
  return roadBoot(page,room,{...oldParcel,abilities:[],bosses:[...oldAfterDark,'leopard'],...options,
    flags:{...laterMadina,[postal]:1,[survey]:1,...options.flags}},lang);
}
export async function campIntoReeds(j:WellNative){
  await j.stand(camp,11);
  await j.walk(2.8,.24);
  await j.through([L],reeds,160);
  await j.drive([],14);
  return j.stand(reeds,28);
}

/** Provisional measured Reeds older first shaft, then the new dry connector below the separate old purse. */
export async function reedsDownToGroveMouth(j:WellNative,picture?:()=>Promise<unknown>){
  await j.walk(inlet.rearX,.23);
  for(const floor of [31,34,37,40,43])await stepDown(j,reeds,floor);
  await j.walk(inlet.lowerX,.23);
  for(const floor of [46,49,52,55,58]){
    await stepDown(j,reeds,floor);
    if(floor===52&&picture)await picture();
  }
  await j.walk(134.5,.23);
  await j.drive([],22);
  await j.stand(reeds,61);
  await j.walk(inlet.reedX,.25);
  await j.drive([],20);
  await j.stand(reeds,64);
}
export async function reedsIntoGrove(j:WellNative,picture?:()=>Promise<unknown>){
  await reedsDownToGroveMouth(j,picture);
  await j.through([D,J],poplars,85);
  await j.drive([],24);
  const s=await j.state();
  expect(s).toMatchObject({room:poplars,grounded:true,wet:false,air:600,hp:5,deaths:0});
  expect(s.bottom).toBe(2);
  return s;
}

export async function groveBackAcrossRoof(j:WellNative){
  await j.walk(inlet.poplarX,.23);
  while((await j.state()).bottom>2)await straightUp(j,poplars,(await j.state()).bottom-3);
  await j.through([J],reeds,70);
  await j.drive([],22);
  const returned=await j.state();
  expect(returned).toMatchObject({room:reeds,grounded:true,wet:false,air:600,hp:5,deaths:0});
  expect([61,64]).toContain(returned.bottom);
  return returned;
}
export async function reedsShaftBack(page:Page,j:WellNative){
  if((await j.state()).bottom===64){
    await j.walk(inlet.reedX,.23);
    await hopToward(page,j,reeds,108.5,61);
  }
  await j.walk(inlet.lowerX,.23);
  for(const floor of [58,55,52,49,46,43])await straightUp(j,reeds,floor);
  await j.walk(inlet.rearX,.23);
  for(const floor of [40,37,34,31,28])await straightUp(j,reeds,floor);
}
export async function reedsBackToCamp(page:Page,j:WellNative){
  await reedsShaftBack(page,j);
  await j.through([R],camp,180);
  await j.drive([],22);
  return j.stand(camp,11);
}

export async function groveLowerBank(j:WellNative,picture?:()=>Promise<unknown>){
  await j.walk(inlet.poplarX,.23);
  await stepDown(j,poplars,5);
  await stepDown(j,poplars,8);
  for(const [x,f] of [[65.5,11],[51.5,14],[45.5,17]] as const){
    await j.walk(x,.23);
    await j.drive([],20);
    await j.stand(poplars,f);
    if(f===17&&picture)await picture();
  }
  await j.walk(42.5,.23);
  await j.drive([],20);
  if((await j.state()).bottom===20)await stepDown(j,poplars,23);
  await j.stand(poplars,23);
  await j.walk(40.5,.23);
  await stepDown(j,poplars,26);
  return j.stand(poplars,26);
}
export async function groveQuietBankToRoof(page:Page,j:WellNative){
  await j.walk(41.7,.25);
  await straightUp(j,poplars,23);
  for(const [x,f] of [[44.0,20],[46.5,17],[49.5,14]] as const)
    await hopToward(page,j,poplars,x,f);
  await j.walk(54.7,.23);
  await straightUp(j,poplars,11);
  await j.walk(74.5,.23);
  return straightUp(j,poplars,8);
}
export async function groveCacheOuter(j:WellNative){
  await j.walk(40.6,.23);
  // Walk down from the old undercut instead of jumping onto the new crown.
  await j.walk(38.5,.22);
  await j.drive([],22);
  await j.stand(poplars,28);
  await j.walk(24.55,.22);
  return j.stand(poplars,28);
}
export async function groveCacheBack(j:WellNative){
  await j.walk(40.5,.23);
  await j.stand(poplars,28);
  return straightUp(j,poplars,26);
}
export async function actualHopperTell(page:Page,j:WellNative){
  await j.walk(40.5,.23);
  await j.drive([],70);
  const still=await readPoplars(page);
  expect(still.enemies.find(e=>e.kind==='hopper')).toMatchObject({state:0,tell:0,dead:false});
  for(let i=0;i<55&&(await readPoplars(page)).enemies.find(e=>e.kind==='hopper')?.state!==1;i++)await j.drive([R],1);
  const warned=await readPoplars(page);
  expect(warned.enemies.find(e=>e.kind==='hopper')).toMatchObject({state:1,tell:expect.any(Number),visible:true,dead:false});
  expect(warned).toMatchObject({room:poplars,feet:26,...healthy});
  return warned;
}
export async function retreatHopper(page:Page,j:WellNative){
  await j.axes('controlled retreat from visible actual native warning',poplars,[[L,'x','less',40.6,115,true]]);
  let leap=false;
  for(let i=0;i<52;i++){
    const mob=(await readPoplars(page)).enemies.find(e=>e.kind==='hopper');
    if(mob?.state===2&&mob.vy<0)leap=true;
    if(leap&&i>33)break;
    await j.drive([],1);
  }
  expect(leap,'native warning leads to the live hopper movement rather than a decorative flash').toBe(true);
  const safe=await readPoplars(page);
  expect(safe).toMatchObject({room:poplars,feet:26,...healthy});
  expect(safe.enemies.find(e=>e.kind==='hopper')?.x??0).toBeGreaterThanOrEqual(43);
  return safe;
}

/** Deliberately slip below the dry board before the local Hopper's telegraph can turn into a leap. */
export async function mudSlipAndDryRight(page:Page,j:WellNative,captureWet?:()=>Promise<unknown>){
  await j.axes('reach a real dry point above the shallow mud',poplars,[[R,'x','more',45.1,90,true]]);
  expect((await readPoplars(page)).feet).toBe(26);
  await j.drive([D,J],2);
  await j.drive([],38);
  const wet=await readPoplars(page);
  expect(wet).toMatchObject({room:poplars,feet:32,wet:true,headWater:false,air:600,hp:5,deaths:0,grounded:true});
  if(captureWet)await captureWet();
  await j.axes('take an ordinary step through the shallow mud toward the dry toe',poplars,[[R,'x','more',52.45,155]]);
  await j.drive([],9);
  await hopToward(page,j,poplars,54.5,30);
  await hopToward(page,j,poplars,56.5,28);
  expect(await readPoplars(page)).toMatchObject({room:poplars,feet:28,...healthy});
  return wet;
}
