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
const L='ArrowLeft',R='ArrowRight',D='ArrowDown';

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
  refugeToBasinFace:Leg;
  /** Validated reverse lane with a real air stop before d151 if needed. */
  basinFaceToRefuge:Leg;
  upperSpot:Point;
  lowerSpot:Point;
  basinWall:Point;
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

async function startCaissons(j:CaissonNative) {
  const start=await j.boot();
  expect(start).toMatchObject({room:wreck,checkpoint:wreck,hp:5,won:1,deaths:0});
  await prepareWreckIntake(j,caissonRoute);
  expect(await j.through([D],caisson)).toMatchObject({hp:5,deaths:0});
  await j.axes('First Caissons air',caisson,caissonRoute.caissonToRefuge);
  const ready=await j.pocket('Refill before facing the new west collar');
  expect(ready).toMatchObject({room:caisson,hp:5,air:MOVE.airMax,wet:false,flow:0});
  return ready;
}

async function enterGallery(j:CaissonNative,p:SpillwayProofPlan) {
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

  // Check the separate settling pocket from renewed east air, not by
  // adding an artificial deep detour to the one-breath lower return.
  await p.refugeToBasinFace(j);
  const tile=await page.evaluate(({point})=>
    ((window as unknown as W).__game.scene as Play).map.get(point[0],point[1]),{point:p.basinWall});
  expect(tile,'future Basin face stays real stone, even with both latches').toBe(T.SOLID);
  await j.drive([D],15);
  await j.drive([D,'KeyC'],1);
  await j.drive([D],8);
  expect(await state(page)).toMatchObject({room:spillway,hp:5,spillwayLatch:1});
  await p.basinFaceToRefuge(j);
  expect(await j.pocket('Gallery air after reading the sealed Basin face')).toMatchObject({hp:5,air:MOVE.airMax});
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
