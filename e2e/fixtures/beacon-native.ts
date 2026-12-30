/** 124: input-only Lamp over the Pass helpers, grounded in existing Observatory/Eaves travel. */
import {expect,type Page} from '@playwright/test';
import {T} from '../../src/engine/tilemap';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {SaveData} from '../../src/game/save';
import type {Lang} from '../../src/game/settings';
import {healthy} from './camp-native';
import {dome,hopToward} from './road-native';
import {
  beacon,domeToEaves,enterShutterGallery,finishFarhodTalk,gallery,galleryToControl,galleryToLookout,
  quest,readShutter,shutter,shutterBoot,throughBothRings,toFarhod,waitGalleryGust,
} from './shutter-native';
import {D,J,L,R,U,type WellNative} from './well-native';

export const rear='p_back',saddle='p_watch_saddle';
export const LIGHT='KeyV',LAMP_TICKS=30;
export const edges124={
  gallery:[89,6,1,5],west:[0,6,1,5],east:[59,23,1,5],rear:[30,108,1,5],
  galleryCopper:[13,33,4,1],
} as const;
type W=Window&{__game:Game;__dripSaveWrites:number};

export async function readBeacon(page:Page){
  return page.evaluate(({edges,TILE})=>{
    const w=window as unknown as W,p=w.__game.scene as Play,z=p.player;
    const lamps=p.ents.filter(e=>!e.dead&&'part'in e&&e.part==='beacon');
    const lamp=lamps[0] as typeof lamps[number]&{warm?:number}|undefined;
    const modal=p.modal as {i?:number;shown?:number;lines?:string[][];script?:{who:string;text:string}[]}|null;
    const gate=(box:readonly [number,number,number,number])=>{
      const [x,y,a,b]=box;
      const stone=Array.from({length:a*b},(_,i)=>p.map.get(x+i%a,y+Math.floor(i/a))).every(tile=>tile===TILE);
      const bar=p.map.solids.some(s=>s.active&&!s.oneWay&&s.x/16<x+a&&(s.x+s.w)/16>x&&s.y/16<y+b&&(s.y+s.h)/16>y);
      return {stone,bar};
    };
    return {room:p.def.id,x:z.cx/16,feet:z.bottom/16,hp:p.hp,deaths:p.save.deaths,wet:z.inWater,air:z.air,grounded:z.onGround,cameraLocked:!!p.cam.lock,
      light:p.light,lighting:p.lighting,star:p.perk('starjump'),holding:p.input.down('light'),coins:p.save.coins,collected:[...p.save.collected],
      abilities:[...p.save.abilities],visited:[...p.save.visited],flags:{...p.save.flags},checkpoint:p.save.saveId,writes:w.__dripSaveWrites,
      lamp:lamp?{x:lamp.x/16,y:lamp.y/16,warm:lamp.warm,count:lamps.length}:null,
      markers:p.ents.filter(e=>!e.dead&&'part'in e&&e.part==='marker').map(e=>[e.x/16,e.y/16]),
      toast:p.toast?.raw??p.toast?.text??null,story:modal?.script??null,line:modal?.i??null,
      lineFullyShown:modal?.i!=null&&!!modal.lines&&(modal.shown??0)>=modal.lines[modal.i]!.join(' ').length,
      gates:Object.fromEntries(Object.entries(edges).map(([name,box])=>[name,gate(box)])),
    };
  },{edges:edges124,TILE:T.SOLID});
}

export async function firstGalleryVisit(page:Page,options:Partial<SaveData>={},lang:Lang='en',accept=false){
  const j=await shutterBoot(page,dome,options,lang);
  await j.boot();
  await toFarhod(j);
  if(accept){
    const first=await finishFarhodTalk(page,j);
    expect(first.record[quest]).toBe(1);
  }
  await domeToEaves(j);
  await throughBothRings(page,j);
  await enterShutterGallery(j);
  await galleryToControl(page,j);
  return j;
}

export async function latchActualGallery(page:Page,j:WellNative){
  const before=await waitGalleryGust(page,j,'calm');
  expect(before.record[shutter]??0).toBe(0);
  await j.drive([U],1);
  await j.drive([],18);
  expect(await readShutter(page)).toMatchObject({room:gallery,writes:before.writes+1,record:{[shutter]:1},...healthy});
}

export async function upperGallery(page:Page,j:WellNative){
  await galleryToLookout(page,j);
  return j.stand(gallery,11);
}
export async function galleryToBeacon(j:WellNative){
  await j.through([R],beacon,270);
  await j.drive([],27);
  return j.stand(beacon,11);
}
export async function lampStand(j:WellNative){
  await j.axes('real f11 approach to lens',beacon,[[R,'x','more',23.6,230,true]]);
  await j.drive([],14);
  return j.stand(beacon,11);
}
export async function beaconToGallery(j:WellNative){
  await j.through([L],gallery,270);
  await j.drive([],23);
  return j.stand(gallery,11);
}

/* The upper and middle Watch Rear lane has been live since 062. These
 * inputs use its real drop braces from a positive historic Watch Rear save.
 * Final 112→new throat approach is intentionally owned by the measured 124 fixture.
 */
export async function oldRearToMiddle(j:WellNative){
  await j.stand(rear,11);
  await j.walk(20.9);
  await j.drive([],14);
  await j.stand(rear,16);
  const drop=async(f:number)=>{await j.drive([D,J],2);await j.drive([],40);await j.stand(rear,f);};
  for(const f of [22,28,34,40,46,52,58])await drop(f);
  await j.walk(32.5);
  await j.drive([],20);
  await j.stand(rear,65);
  await j.walk(46.6);
  await j.drive([],18);
  await j.stand(rear,70);
  for(const f of [76,82,88,94,100,106,112])await drop(f);
}

export async function beaconLowerShoulder(j:WellNative,capture?:(floor:number)=>Promise<unknown>){
  for(const [x,f] of [[44.5,14],[47.5,17],[50.5,20],[52.5,23],[54.5,26],[56.5,28]] as const){
    await j.axes('descend the true grounded lookout-side steps',beacon,[[R,'x','more',x,355]]);
    await j.drive([],18);
    await j.stand(beacon,f);
    if(capture)await capture(f);
  }
}
export async function beaconToRear(j:WellNative){
  await j.through([R],rear,150);
  await j.drive([],24);
  return j.stand(rear,113);
}
export async function rearToBeacon(j:WellNative){
  await j.through([L],beacon,165);
  await j.drive([],24);
  return j.stand(beacon,28);
}
export async function beaconLowerToLens(page:Page,j:WellNative){
  await j.walk(56.5,.24);
  for(const [x,f] of [[54.5,26],[52.5,23],[50.5,20],[48.5,17],[45.5,14],[42.5,11]] as const)
    await hopToward(page,j,beacon,x,f);
  await j.axes('walk west to the lens from full lower loop',beacon,[[L,'x','less',25.5,180,true]]);
  await j.drive([],15);
  return j.stand(beacon,11);
}

/** Test only, and only for a reverse face whose absence of prerequisites makes a real entry impossible:
 * the normal Continue fallback must already be proven. This cannot count toward any positive route.
 */
export async function stageImpossibleReverseNegative(page:Page,room:string,x:number,floor:number){
  await page.evaluate(({room,x,floor})=>{
    const p=(window as unknown as W).__game.scene as Play;
    p.loadRoom(room,{x:x*16-p.player.body.w/2,y:floor*16-p.player.body.h});
  },{room,x,floor});
}

export async function farhodFromEasternApron(page:Page,j:WellNative){
  await j.stand(dome,45);
  await j.walk(80.65,.23);
  await hopToward(page,j,dome,80.55,43);
  await hopToward(page,j,dome,76.55,42);
  await j.walk(56.5,.23);
  return j.stand(dome,42);
}

/** Read-only progress of the native Observatory dialogue, before its actual final press. */
export async function startFarhodDelivery(page:Page,j:WellNative){
  await j.drive([U],1);
  await j.drive([],18);
  const first=await readBeacon(page);
  expect(first.story?.some(line=>line.who==='astronom')).toBe(true);
  expect(first.story?.length).toBeGreaterThanOrEqual(2);
  return first;
}
export async function farhodFinalLine(page:Page,j:WellNative){
  const first=await startFarhodDelivery(page,j);
  for(let i=0;i<15;i++){
    const s=await readBeacon(page);
    expect(s.story?.length).toBe(first.story?.length);
    expect(s.coins).toBe(first.coins);
    expect(s.flags[quest]).toBe(1);
    if(s.line===s.story!.length-1){
      if(s.lineFullyShown)return s;
      // On a partially typed last line the first Enter only reveals text.
      // The next fresh Enter acknowledges the actual final line and pays.
      await j.drive([],12);
      if(!(await readBeacon(page)).lineFullyShown)await j.drive(['Enter'],1);
      await j.drive([],2);
      const revealed=await readBeacon(page);
      expect(revealed).toMatchObject({line:s.line,lineFullyShown:true,coins:first.coins,flags:{[quest]:1}});
      return revealed;
    }
    await j.drive(['Enter'],1);
    await j.drive([],17);
  }
  throw new Error('Native Farhod receipt did not reach its final line');
}
