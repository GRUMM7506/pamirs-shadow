/** Physical Bell/Kitchen route shared by the adjacent household stages. */
import { expect,type TestInfo } from '@playwright/test';
import { MOVE } from '../../src/config';
import type { CaissonNative } from './caisson-native';
import { bell,kitchen,L,R,U,type KitchenRoute } from './kitchen-native';

export const dry={wet:false,flow:0,air:MOVE.airMax,hp:5,deaths:0};
export const kitchenRoute:KitchenRoute={
  // Player-centre waypoints from the native route. Test inputs keep to water
  // between real dry air stops; they never place the player.
  deckToBellAir:async j=>{
    await j.axes('Bell east deck to the existing raised stair',bell,[[L,'x','less',37.55,130]]);
    await j.drive([L,'Space'],16);
    await j.axes('Jump over old Bell stair into its main column',bell,[[L,'x','less',32.3,95]]);
    await j.waterLeg('Approach new west air from the live upper column',bell,
      [[13.65,11.75,.36,.23,235],[13.65,23.85,.34,.23],[5.8,23.85,.34,.23]],true);
    return j.pocket('Bell west dry refuel before Kitchen');
  },
  bellAirToSeam:j=>j.waterLeg('Leave Bell west air after a real breath',bell,[[5.8,25.25,.35,.23],[2.1,25.25,.33,.23]],true),
  bellSeamToAir:async j=>{
    await j.waterLeg('Travel inward from the Guide Bell west seam',bell,[[5.8,25.25,.36,.23]],true);
    return j.pocket('Bell west air after Kitchen return');
  },
  kitchenSeamToAir:async j=>{
    await j.waterLeg('Swim in at east mouth below the first kitchen refuge',kitchen,[[81.75,9.72,.39,.25]],true);
    return j.pocket('First Kitchen dry air');
  },
  kitchenAirToSeam:j=>j.waterLeg('Leave the kitchen air by the wet eastern throat',kitchen,[[81.75,9.98,.36,.13],[87.3,9.98,.34,.14]],true),
  entryToUnderStove:async j=>{
    await kitchenEastToMiddle(j);
    await j.pocket('Kitchen middle amber hood before west leg');
    return j.waterLeg('Descend below the workbench instead of passing through its wall',kitchen,
      [[47.75,10.55,.38,.24],[25.2,10.55,.4,.25,265],[25.2,29.8,.34,.24,225],[16.85,29.8,.4,.24]],true);
  },
  underStoveToShelf:async j=>{
    // Jump with the head dry while feet are still wet. Waiting for
    // inWater=false here misses the legitimate swim-jump window.
    await j.axes('Swim up under the real stove opening',kitchen,[[U,'y','less',27.8,130]]);
    await j.drive([R,'Space'],15);
    await j.axes('Voluntary stove reading from dry floor',kitchen,[[R,'x','more',20.6,115]]);
    await j.drive([],18);
    return j.pocket('Dry stove shelf before touching the prop');
  },
  shelfToEntryAir:async j=>{
    await kitchenStoveToMiddleAir(j);
    return kitchenMiddleToEastAir(j);
  },
};

export function kitchenEastToMiddle(j:CaissonNative){
  return j.waterLeg('Kitchen east air around the lintel to the middle collar',kitchen,
    [[81.75,12.9,.38,.24],[72.15,12.9,.39,.24],[71.25,10.35,.4,.23],[47.75,10.35,.4,.24,285]],true);
}

export async function kitchenStoveToMiddleAir(j:CaissonNative){
  await j.waterLeg('Stove shelf to middle amber hood',kitchen,
    [[16.85,30.05,.37,.13],[25.2,30.05,.36,.14],[25.2,16.1,.38,.24],[41.8,10.45,.4,.24,230],[47.75,10.45,.41,.24]],true);
  return j.pocket('Refill intermediate air before returning east or west');
}

export async function kitchenMiddleToEastAir(j:CaissonNative){
  await j.waterLeg('Middle air around the east lintel',kitchen,[[47.75,10.35,.38,.24],[71.25,10.35,.4,.24,285],[72.15,12.9,.39,.25],[81.75,12.9,.4,.24]],true);
  return j.pocket('Refill fully at departing Kitchen hood');
}

export async function enterKitchenViaBell(j:CaissonNative,info?:TestInfo){
  await kitchenRoute.deckToBellAir(j);
  await kitchenRoute.bellAirToSeam(j);
  expect(await j.state()).toMatchObject({room:bell,wet:true,hp:5,deaths:0});
  await j.through([L],kitchen,76);
  if(info)await j.capture(info,'kitchen-wet-mouth-physical-entry');
  expect(await kitchenRoute.kitchenSeamToAir(j)).toMatchObject({room:kitchen,...dry});
}

export async function returnToGulchehraFromKitchenEast(j:CaissonNative,info?:TestInfo){
  await kitchenRoute.kitchenAirToSeam(j);
  expect(await j.through([R],bell,75)).toMatchObject({room:bell,hp:5,deaths:0});
  expect(await kitchenRoute.bellSeamToAir(j)).toMatchObject({room:bell,...dry});
  if(info)await j.capture(info,'guide-bell-air-after-kitchen-return');
  await j.waterLeg('From the optional west air back to the old guided deck',bell,[
    [5.8,23.85,.34,.24],[13.65,23.85,.34,.24],[13.65,11.75,.35,.23],[31.7,11.65,.38,.24,235],
  ],true);
  await j.axes('Surface with feet wet beside the original main Bell deck',bell,[[U,'y','less',10.15,120]]);
  await j.drive([R,'Space'],19);
  await j.axes('Jump back over old Bell seawall onto the f10 board',bell,[[R,'x','more',36.8,130]]);
  await j.axes('Walk back to Gulchehra along the original deck',bell,[[R,'x','more',50.85,145]]);
  await j.drive([],13);
}
