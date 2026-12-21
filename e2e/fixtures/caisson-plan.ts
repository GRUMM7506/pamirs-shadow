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
  strike: readonly string[];
}

const L='ArrowLeft',R='ArrowRight',U='ArrowUp',D='ArrowDown';
// Local centroids, not map points. The one-axis steps reproduce the headless
// input trace of authored 6505145; every test starts via Continue at a samovar.
export const caissonRoute:CaissonProofPlan={
  cabinMouth:[[17.5,11.38],[17.5,18.85]],
  wreckToCentralBell:[[17.5,23.45],[28.8,23.45],[28.8,26.2],[42.1,26.2],[42.1,23.15],[38.5,23.38]],
  wreckBellToIntake:[[42.2,23.38],[42.2,27.25],[44.3,27.25],[44.3,49.5]],
  wreckIntakeToBell:[[44.3,44.35],[41.88,44.35],[41.88,23.25],[38.5,23.38]],
  wreckBellToCabin:[[42,23.38],[42,26.1],[28.8,26.1],[28.8,23.45],[17.5,23.45],[17.5,11.35],[19.7,11.38]],
  caissonToRefuge:[[D,'y','more',10.45,100],[L,'x','less',10.3,65],[U,'y','less',8.35,52,true]],
  caissonRefugeToRoof:[[D,'y','more',10.55,86],[R,'x','more',14.05,64],[U,'y','less',1.8,140]],
  refugeToUpperCurrent:[[9.6,11.65],[19.6,11.65]],
  upperToLowerCurrent:[[18.7,11.7],[18.7,15.32],[20.4,15.32]],
  refugeToLatch:[
    [D,'y','more',10.6,87],[R,'x','more',13.4,65],[D,'y','more',30.45,245],
    [R,'x','more',16.5,57],[D,'y','more',37.25,85],[R,'x','more',19.35,52],
    [U,'y','less',34.25,74,true],[R,'x','more',21.15,44],
  ],
  latchToRefuge:[
    [D,'y','more',36.7,90],[L,'x','less',16.65,68],[U,'y','less',34.9,64],
    [L,'x','less',14.9,58],[U,'y','less',12.55,270],[L,'x','less',10.25,67],
    [U,'y','less',8.4,58,true],
  ],
  strike:['KeyX'],
};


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
