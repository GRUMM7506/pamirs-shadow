import { expect, type TestInfo } from '@playwright/test';
import { MOVE } from '../../src/config';
import { caisson, latch, wreck, type CaissonNative, type WetPoint, type SwimAxis } from './caisson-native';

// Values are accepted from the integrated authored room and then verified with
// native Player; the card/atlas has no collision-scale coordinates.
export interface CaissonProofPlan {
  cabinMouth: readonly WetPoint[];
  wreckToCentralBell: readonly WetPoint[];
  wreckBellToIntake: readonly WetPoint[];
  wreckIntakeToBell: readonly WetPoint[];
  wreckBellToCabin: readonly WetPoint[];
  caissonToRefuge: readonly SwimAxis[];
  caissonRefugeToRoof: readonly SwimAxis[];
  refugeToUpperCurrent: readonly WetPoint[];
  upperToLowerCurrent: readonly WetPoint[];
  refugeToLatch: readonly SwimAxis[];
  latchToRefuge: readonly SwimAxis[];
  refugeToWestWall: readonly WetPoint[];
  attemptWestDash: readonly string[];
  westWallToRefuge: readonly WetPoint[];
  strike: readonly string[];
}

const unchanged = {hp:5,coins:41,deaths:0,collected:[]};

export async function prepareWreckIntake(j:CaissonNative, p:CaissonProofPlan) {
  await j.waterLeg('Samovar cabin hatch',wreck,p.cabinMouth);
  await j.waterLeg('Wreck central air bell',wreck,p.wreckToCentralBell);
  await j.pocket('Breath before the Wreck keel');
  const dive=await j.waterLeg('Wreck keel intake',wreck,p.wreckBellToIntake);
  expect(dive.minimumAir).toBeGreaterThan(0);
}

async function enter(j:CaissonNative, p:CaissonProofPlan, info?:TestInfo) {
  await prepareWreckIntake(j,p);
  if(info)await j.capture(info,'caissons-wreck-bubbled-intake');
  const entered=await j.through(['ArrowDown'],caisson);
  expect(entered).toMatchObject(unchanged);
  expect(entered.air,'wet seam should preserve breath, not refill it').toBeLessThan(MOVE.airMax);
  await j.axes('First dry Caissons refuge',caisson,p.caissonToRefuge);
  return j.pocket('Caissons dry refuge');
}

async function leave(j:CaissonNative, p:CaissonProofPlan) {
  await j.axes('Back up to the Caissons roof',caisson,p.caissonRefugeToRoof);
  expect(await j.through(['ArrowUp'],wreck)).toMatchObject(unchanged);
  await j.waterLeg('Wreck keel bank and central bell on return',wreck,p.wreckIntakeToBell);
  await j.pocket('Breath on Wreck return');
  await j.waterLeg('Wreck return to the Samovar cabin',wreck,p.wreckBellToCabin);
  return j.pocket('Cabin safe return');
}

export async function earlyCaissonReturn(j:CaissonNative,p:CaissonProofPlan,info:TestInfo) {
  expect(await j.boot()).toMatchObject({...unchanged,room:wreck,latch:0,won:1});
  expect(await enter(j,p,info)).toMatchObject({...unchanged,room:caisson,latch:0});
  await j.capture(info,'caissons-entry-before-lock');
  expect(await leave(j,p)).toMatchObject({...unchanged,room:wreck,latch:0});
  expect((await j.save()).flags[latch]??0).toBe(0);
  await j.capture(info,'caissons-early-return-to-wreck');
  // Existing forward story exit remains available from the same physical
  // cabin; the little elbow down, then up, still requires real swimming.
  const west = await j.waterLeg('Existing Wreck west route',wreck,[
    [17.5,11.375,.1875,.25],[17.5,18.85,.1875,.25],[8.5,18.95,.1875,.25],
    [6.48,18.95,.1875,.25],[6.48,16.4,.1875,.25],[5.2,9.3,.1875,.25],
  ],true);
  expect(west.minimumAir).toBeGreaterThan(150);
  const tunnel=await j.through(['ArrowLeft'],'l_tunnel',120);
  expect(tunnel).toMatchObject({...unchanged,latch:0});
  expect(tunnel.air).toBeGreaterThan(150);
  console.log(`Caissons actual return left through the existing Wreck west seam with ${tunnel.air}/600 air.`);
}

export async function caissonFlowAndLatch(j:CaissonNative,p:CaissonProofPlan,info:TestInfo) {
  expect(await j.boot()).toMatchObject({...unchanged,room:wreck,latch:0,won:1});
  await enter(j,p);
  expect(await j.state()).toMatchObject({hp:5,air:MOVE.airMax});
  await j.axes('Reach physical latch',caisson,p.refugeToLatch);
  expect((await j.save()).flags[latch]??0).toBe(0);
  await j.capture(info,'caissons-latch-before');
  await j.drive([...p.strike],1);
  await j.drive([],11);
  expect(await j.state()).toMatchObject({...unchanged,latch:1});
  expect((await j.save()).flags[latch]).toBe(1);
  await j.capture(info,'caissons-latch-after');
  await j.pocket('Fill in the latch bell for return');
  await j.axes('Reverse the deep latch route',caisson,p.latchToRefuge);
  await j.pocket('Fill after the deep latch return');
  // Same wet coordinates as the physical drift test; query the runtime
  // channels after the strike and actual return, without another deep dive.
  expect(await j.flowLanes()).toEqual([{wet:true,flow:0},{wet:true,flow:-1.15}]);
  await j.waterLeg('Approach the future spillway seal',caisson,p.refugeToWestWall);
  await j.drive(['ArrowLeft'],20);
  expect(await j.state()).toMatchObject({room:caisson,hp:5,latch:1});
  await j.waterLeg('Return from west seal',caisson,p.westWallToRefuge);
  expect((await j.state()).wet).toBe(false); // native dash starts on dry boards, not underwater
  await j.drive([],4);
  await j.drive([...p.attemptWestDash],12);
  expect(await j.state()).toMatchObject({room:caisson,hp:5,latch:1});
  await j.waterLeg('Align with the entry refuge opening after testing the wall',caisson,[[9.55,8.38]]);
  await leave(j,p);
  expect((await j.save()).flags[latch]).toBe(1);
  expect(await j.boot()).toMatchObject({...unchanged,room:wreck,latch:1}); // real reload + Continue
  expect(await enter(j,p)).toMatchObject({...unchanged,latch:1});
  expect(await j.flowLanes()).toEqual([{wet:true,flow:0},{wet:true,flow:-1.15}]);
}

export async function caissonCurrentProbes(j:CaissonNative,p:CaissonProofPlan,info:TestInfo) {
  expect(await j.boot()).toMatchObject({...unchanged,room:wreck,latch:0,won:1});
  await enter(j,p);
  await j.waterLeg('Approach positive upper stream',caisson,p.refugeToUpperCurrent);
  const upper=await j.state();
  expect(upper).toMatchObject({wet:true,latch:0});
  expect(upper.flow).toBeGreaterThan(0);
  await j.capture(info,'caissons-active-upper-stream');
  await j.drive([],26);
  expect((await j.state()).x,'upper current moves a resting swimmer to the right').toBeGreaterThan(upper.x+.25);
  await j.waterLeg('Reach negative lower stream',caisson,p.upperToLowerCurrent);
  const lower=await j.state();
  expect(lower).toMatchObject({wet:true,latch:0});
  expect(lower.flow).toBeLessThan(0);
  await j.drive([],26);
  expect((await j.state()).x,'lower current moves a resting swimmer to the left').toBeLessThan(lower.x-.25);
  expect(await j.state()).toMatchObject({...unchanged,latch:0});
}
