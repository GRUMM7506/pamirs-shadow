import {expect,test} from '@playwright/test';
import type {CaissonNative} from './fixtures/caisson-native';
import {kitchen,L,R,stairs,U} from './fixtures/kitchen-native';
import {kitchenEastToMiddle,kitchenMiddleToEastAir} from './fixtures/kitchen-plan';
import type {StairCourse} from './fixtures/stairs-native';
import {registerStairsTests} from './fixtures/stairs-scenarios';

test.use({serviceWorkers:'block'});

async function kitchenMiddleToWest(j:CaissonNative){
  await j.pocket('Kitchen middle air before the new west hall');
  await j.waterLeg('Dry middle hood to the wet west air mouth',kitchen,[
    [47.75,10.05,.4,.18],[16.15,9.98,.35,.15,340],
  ],true);
  return j.pocket('Kitchen west air reservoir beside the Stairs seam');
}

async function stairsWorkLip(j:CaissonNative){
  const s=await j.state();
  if(s.grounded&&!s.wet&&s.x>=42.4&&s.x<=44.4&&Math.abs(s.bottom-29)<.10)return s;
  if(s.grounded&&s.x>35&&s.x<40&&Math.abs(s.bottom-27)<.08){
    await j.axes('Step off the settled raft onto the old threshold',stairs,[[R,'x','more',43.3,90]]);
    return j.drive([],16);
  }
  await j.waterLeg('Stairs east flooded cheek below the separated dry landing',stairs,[
    [49.65,10.05,.36,.22],[49.55,31.05,.35,.23,240],[40.85,31.05,.33,.23],
  ],true);
  await j.axes('Reach the lip with head above water and feet still wet',stairs,[[U,'y','less',28.85,115]]);
  await j.drive([R,'Space'],16);
  await j.axes('Land on the fixed threshold beside the shutter',stairs,[[R,'x','more',43.15,95]]);
  await j.drive([],15);
  const onLip=await j.state();
  expect(onLip,'the only dry approach must remain the real raised f29 work lip').toMatchObject({room:stairs,wet:false,grounded:true,hp:5});
  expect(onLip.bottom).toBeCloseTo(29,1);
  return onLip;
}
async function stairsEastAirFromDry(j:CaissonNative){
  await j.waterLeg('Leave the mid-room dry stairwell below its cheek',stairs,[
    [41.05,30.65,.36,.21],[49.55,30.65,.36,.22],[49.55,9.8,.36,.18,240],
  ],true);
  return j.pocket('Stairs east hood before returning to Kitchen');
}

const route:StairCourse={
  kitchenEastToWestAir:async j=>{
    await kitchenEastToMiddle(j);
    return kitchenMiddleToWest(j);
  },
  kitchenStoveToWestAir:async j=>{
    await j.waterLeg('Direct stove-to-west refuge route used by the new room',kitchen,[
      [16.85,30.05,.37,.13],[25.2,30.05,.36,.14],[25.2,10.45,.37,.22,235],[15.75,10.45,.35,.22],
    ],true);
    return j.pocket('Refill Kitchen west air after the stove course');
  },
  kitchenWestAirToSeam:j=>j.waterLeg('Kitchen west air to the wet gated edge',kitchen,
    [[15.75,9.95,.35,.14],[2.2,9.85,.32,.16]],true),
  kitchenSeamToWestAir:j=>j.waterLeg('Return to west Kitchen air before crossing the whole original room',kitchen,
    [[10.4,10.7,.36,.18],[15.75,10.65,.36,.18]],true),
  kitchenWestAirToEastAir:async j=>{
    await j.pocket('Full west Kitchen air before a long traverse');
    await j.waterLeg('West Kitchen hood back to middle',kitchen,[
      [16.15,9.98,.35,.15],[47.75,10.05,.4,.19,340],
    ],true);
    await j.pocket('Kitchen middle air for the old sea-wall route to Bell');
    return kitchenMiddleToEastAir(j);
  },
  stairsSeamToAir:j=>j.waterLeg('Stairs east wet approach to the first air mouth',stairs,[[49.55,9.98,.37,.16]],true),
  stairsAirToSeam:j=>j.waterLeg('First Stairs air to the physical east grille',stairs,
    [[49.55,9.98,.35,.14],[57.7,9.85,.34,.18]],true),
  dryPinAttempt:stairsWorkLip,
  airToWetPin:async j=>{
    await j.waterLeg('Dive beneath the dry lip onto the sunken shutter right edge',stairs,
      [[40.85,31.05,.33,.23],[39.3,41.75,.29,.19]],true);
    return j.axes('Feet settle onto the submerged shutter before pulling the catch',stairs,[
      ['ArrowDown','y','more',42.35,65],
    ]);
  },
  rideToDry:j=>j.drive([],94),
  airToRaftLaunch:stairsWorkLip,
  airToRaft:async j=>{
    const s=await j.state();
    if(s.grounded&&s.x>35&&s.x<40&&Math.abs(s.bottom-27)<.08)return s;
    await stairsWorkLip(j);
    await j.drive([],6);
    await j.drive([L,'Space'],23);
    await j.axes('Short leap from the fixed lip onto the raised shutter',stairs,[[L,'x','less',37.7,75]]);
    return j.drive([],26);
  },
  raftToRubbing:async j=>{
    const s=await j.state();
    // Walk only horizontally. Sending Up near x37 would itself read
    // the marks and hide whether simply landing earns the reward.
    if(s.x>38.15)await j.axes('Walk left under the marked jamb without interacting',stairs,[[L,'x','less',38.15,55]]);
    if(s.x<37.1)await j.axes('Walk right under the marked jamb without interacting',stairs,[[R,'x','more',37.2,55]]);
    return j.drive([],8);
  },
  rubbingToAir:stairsEastAirFromDry,
};

registerStairsTests(route);
