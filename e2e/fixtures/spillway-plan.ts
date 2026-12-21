/** Stage 099 native checks. Coordinate adapter comes only from the authored candidate. */
import { expect, type Page, type TestInfo } from '@playwright/test';
import { MOVE, TILE } from '../../src/config';
import { BIT } from '../../src/engine/input';
import { T } from '../../src/engine/tilemap';
import type { Game } from '../../src/game/game';
import type { Play } from '../../src/game/play';
import { auditTouches, FannTouch, type FannWindow } from '../fann-input';
import { caisson,caissonNative,latch,wreck,type CaissonNative } from './caisson-native';
import { caissonRoute,prepareWreckIntake } from './caisson-plan';

export const spillway='l_pier_spillway';
export const spillwayLatch='lake_spillway_latch';
const purse=['coins:l_pier_caissons:54,12','secret:l_pier_caissons:54,12'];

const U='ArrowUp', D='ArrowDown', L='ArrowLeft', R='ArrowRight';
// Real collision coordinates of the drafted 099 d149/d151 collar. Keyboard
// paths begin at the Wreck checkpoint, and no path parks at a destination.
export const spillwayRoute:SpillwayProofPlan={
  caissonToMouth:j=>j.waterLeg('Around Caissons first bell',caisson,[
    [9.5,11.85,.34,.23],[1.8,11.85,.34,.23],[1.8,8.45,.34,.23],
  ],true),
  entryToDryRefuge:async j=>{
    await j.waterLeg('Wet collar below Gallery first bell',spillway,[[82,9.8,.4,.23]],true);
    return j.axes('First Gallery air',spillway,[[U,'y','less',7.35,70,true]]);
  },
  dryRefugeToMouth:j=>j.waterLeg('Under Gallery first bell to its eastern collar',spillway,[
    [82,9.75,.34,.23],[87,9.65,.34,.23],
  ],true),
  caissonMouthToDryRefuge:async j=>{
    await j.waterLeg('Under Caissons bell on return',caisson,[[1.75,8.5,.34,.23],[1.75,11.85,.34,.23],[9.5,11.85,.34,.23]],true);
    return j.axes('First Caissons air on return',caisson,[[U,'y','less',8.35,65,true]]);
  },
  refugeToUpper:async j=>{
    await j.waterLeg('Descend under the entrance rim',spillway,[[82,9.8,.34,.23]],true);
    return j.axes('Travel in the west-flowing upper lane',spillway,[[L,'x','less',75.55,120]]);
  },
  upperToWorkingFall:j=>j.axes('Drop through the wide gap with, not against, the current',spillway,[
    [L,'x','less',64.35,100],[[R,D],'y','more',13.55,80],[R,'x','more',72.8,110],
  ]),
  latchDryApproach:async j=>{
    await j.waterLeg('From entrance to middle breather',spillway,[[82,9.75,.34,.23],[54.7,9.75,.42,.23]],true);
    await j.axes('Surface before continuing west',spillway,[[U,'y','less',7.35,70,true]]);
    await j.pocket('Central hood before the working bell');
    await j.axes('Drop below the middle hood before riding west',spillway,[[D,'y','more',9.65,125]]);
    await j.waterLeg('From middle breather to workbell',spillway,[[22.5,9.75,.34,.23,250]],true);
    // Surface jump is intentionally initiated while the head is dry but
    // feet still touch water. Waiting until fully airborne loses the stroke.
    await j.axes('Workbell just at the swimming surface',spillway,[[U,'y','less',7.76,80]]);
    await j.drive([R,'Space'],14);
    await j.axes('Reach the solid workbench right of the lever',spillway,[[R,'x','more',26.55,65]]);
    await j.drive([],12);
    return j.drive([L],1);
  },
  latchStrike:['KeyX'],
  latchToEntranceAir:async j=>{
    await j.axes('Return from the right work shelf to the mouth',spillway,[[L,'x','less',23.9,60]]);
    await j.waterLeg('Forward return on the unaffected lower lane',spillway,[
      [23.1,9.85,.34,.23],[26.3,13.65,.34,.23],[82,13.65,.5,.23,355],
    ],true);
    return j.axes('Fill at entrance after the lower lane',spillway,[[U,'y','less',7.35,120,true]]);
  },
  upperSpot:[75,9.75],lowerSpot:[73.5,13.5],
};


type W=Window & {__game:Game};
type Leg=(j:CaissonNative)=>Promise<unknown>;
type Point=readonly [x:number,y:number];

export interface SpillwayProofPlan {
  /** Reach d149 within y6..10 from below the first Caissons bell. */
  caissonToMouth:Leg;
  entryToDryRefuge:Leg;
  dryRefugeToMouth:Leg;
  caissonMouthToDryRefuge:Leg;
  /** Both probes are on the route, rather than an arbitrary oxygen-draining detour. */
  refugeToUpper:Leg;
  upperToWorkingFall:Leg;
  latchDryApproach:Leg;
  latchStrike:readonly string[];
  latchToEntranceAir:Leg;
  upperSpot:Point;
  lowerSpot:Point;
}

const state=(page:Page)=>page.evaluate(({key,caissonKey,tile})=>{
  const p=(window as unknown as W).__game.scene as Play;
  return {room:p.def.id, hp:p.hp, deaths:p.save.deaths, air:p.player.air, x:p.player.cx/tile, y:p.player.cy/tile,
    caissonLatch:p.save.flags[caissonKey]??0, spillwayLatch:p.save.flags[key]??0,
    coins:p.save.coins, collected:[...p.save.collected]};
},{key:spillwayLatch,caissonKey:latch,tile:TILE});

const lane=(page:Page,[x,y]:Point)=>page.evaluate(({x,y,tile,water})=>{
  const p=(window as unknown as W).__game.scene as Play;
  return {wet:p.map.at(x*tile,y*tile)===water,flow:p.current(x*tile,y*tile)};
},{x,y,tile:TILE,water:T.WATER});

export async function startCaissons(j:CaissonNative) {
  const start=await j.boot();
  expect(start).toMatchObject({room:wreck,checkpoint:wreck,hp:5,won:1,deaths:0});
  await prepareWreckIntake(j,caissonRoute);
  expect(await j.through([D],caisson)).toMatchObject({hp:5,deaths:0});
  await j.axes('First Caissons air',caisson,caissonRoute.caissonToRefuge);
  const ready=await j.pocket('Refill before facing the new west collar');
  expect(ready).toMatchObject({room:caisson,hp:5,air:MOVE.airMax,wet:false,flow:0});
  return ready;
}

export async function enterGallery(j:CaissonNative,p:SpillwayProofPlan) {
  await p.caissonToMouth(j);
  expect(await j.through([L],spillway)).toMatchObject({hp:5,deaths:0});
  await p.entryToDryRefuge(j);
  return j.pocket('Dry air on Gallery entry');
}

async function leaveGallery(j:CaissonNative,p:SpillwayProofPlan) {
  await p.dryRefugeToMouth(j);
  expect(await j.through([R],caisson)).toMatchObject({hp:5,deaths:0});
  await p.caissonMouthToDryRefuge(j);
  return j.pocket('Dry air after return to Caissons');
}

export async function spillwayUngated(page:Page,p:SpillwayProofPlan,info:TestInfo) {
  const j=await caissonNative(page,'history');
  await startCaissons(j);
  const clean={hp:5,deaths:0,caissonLatch:0,spillwayLatch:0,coins:41,collected:[]};
  expect(await state(page)).toMatchObject({...clean,room:caisson});
  expect(await enterGallery(j,p)).toMatchObject({hp:5,air:MOVE.airMax});
  expect(await state(page)).toMatchObject({...clean,room:spillway});
  await j.capture(info,'spillway-first-air-before-both-latches');
  await leaveGallery(j,p);
  expect(await state(page)).toMatchObject({...clean,room:caisson,air:MOVE.airMax});
  await j.capture(info,'spillway-return-before-both-latches');
}

export async function spillwayAct(page:Page,p:SpillwayProofPlan,info:TestInfo) {
  const j=await caissonNative(page,'flag',{coins:81,flags:{[latch]:1},collected:purse});
  await startCaissons(j);
  await enterGallery(j,p);
  expect(await lane(page,p.upperSpot)).toEqual({wet:true,flow:-3});
  expect(await lane(page,p.lowerSpot)).toEqual({wet:true,flow:3});
  await p.latchDryApproach(j);
  expect((await j.save()).flags[spillwayLatch]??0).toBe(0);
  await j.capture(info,'spillway-intact-stop-and-shelf');
  await j.drive([...p.latchStrike],1);
  await j.drive([],11);
  expect(await state(page)).toMatchObject({
    room:spillway,hp:5,deaths:0,caissonLatch:1,spillwayLatch:1,coins:81,collected:purse,
  });
  expect((await j.save()).flags).toMatchObject({[latch]:1,[spillwayLatch]:1});
  expect(await lane(page,p.upperSpot)).toEqual({wet:true,flow:0});
  expect(await lane(page,p.lowerSpot)).toEqual({wet:true,flow:3});
  await j.capture(info,'spillway-native-strike-confirmed');

  await p.latchToEntranceAir(j);
  expect(await j.pocket('Air after the actual long lower return')).toMatchObject({hp:5,air:MOVE.airMax});
  await leaveGallery(j,p);
  await startCaissons(j); // reload real saved Wreck and retrace, no injected victory/flag.
  await enterGallery(j,p);
  expect(await state(page)).toMatchObject({room:spillway,hp:5,caissonLatch:1,spillwayLatch:1,coins:81,collected:purse});
  expect(await lane(page,p.upperSpot)).toEqual({wet:true,flow:0});
  expect(await lane(page,p.lowerSpot)).toEqual({wet:true,flow:3});


}

export async function spillwayDrifts(page:Page,p:SpillwayProofPlan,info:TestInfo) {
  const j=await caissonNative(page,'flag');
  await startCaissons(j);
  await enterGallery(j,p);
  await p.refugeToUpper(j);
  const upper=await j.state();
  expect(upper).toMatchObject({room:spillway,hp:5,wet:true,flow:-3});
  await j.drive([],14);
  expect((await j.state()).x).toBeLessThan(upper.x-.35);
  await j.capture(info,'spillway-westbound-upper-current');
  await p.upperToWorkingFall(j);
  const lower=await j.state();
  expect(lower).toMatchObject({room:spillway,hp:5,wet:true,flow:3});
  await j.drive([],14);
  expect((await j.state()).x).toBeGreaterThan(lower.x+.35);
  expect(await state(page)).toMatchObject({room:spillway,hp:5,deaths:0,caissonLatch:0,spillwayLatch:0});
}

export async function spillwayTouch(page:Page,p:SpillwayProofPlan,info:TestInfo) {
  await auditTouches(page);
  const j=await caissonNative(page,'history');
  await startCaissons(j);
  await p.caissonToMouth(j);
  const first=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
  const touch=new FannTouch(page,await page.context().newCDPSession(page));
  await touch.stick(-40,0);
  await touch.mask(BIT.left);
  await j.runLive();
  await expect.poll(async()=>(await j.state()).room,{timeout:15000}).toBe(spillway);
  await touch.release();
  await j.capture(info,'spillway-live-touch-arrival');
  // The first hood lip is solid near y8.5. A thumb stroke downward
  // before turning is the same readable submerged bend the keys use.
  await touch.stick(0,40);
  await touch.mask(BIT.down);
  await expect.poll(async()=>(await j.state()).y,{timeout:4000}).toBeGreaterThan(9.55);
  await touch.release();
  await touch.stick(40,0);
  await touch.mask(BIT.right);
  await expect.poll(async()=>(await j.state()).room,{timeout:15000}).toBe(caisson);
  await touch.release();
  expect(await state(page)).toMatchObject({room:caisson,hp:5,deaths:0,caissonLatch:0,spillwayLatch:0});
  const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  expect(audit).toMatchObject({keyboard:first,synthetic:0,maxActive:1});
  expect(audit.trusted.pointermove).toBeGreaterThanOrEqual(2);
}
