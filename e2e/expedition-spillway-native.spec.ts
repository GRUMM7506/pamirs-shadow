import {test} from '@playwright/test';
import {caisson} from './fixtures/caisson-native';
import {spillway,spillwayAct,spillwayDrifts,spillwayTouch,spillwayUngated,type SpillwayProofPlan} from './fixtures/spillway-plan';

test.use({serviceWorkers:'block'});
const U='ArrowUp', D='ArrowDown', L='ArrowLeft', R='ArrowRight';
// Real collision coordinates of the drafted 099 d149/d151 collar. Keyboard
// paths begin at the Wreck checkpoint, and no path parks at a destination.
const route:SpillwayProofPlan={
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
  refugeToBasinFace:j=>j.waterLeg('Reach visible stone below the renewed east air',spillway,[
    [82,9.8,.35,.23],[82,13.65,.35,.23],[77.7,16.25,.4,.24],[77.7,20.25,.35,.23],
  ],true),
  basinFaceToRefuge:async j=>{
    await j.waterLeg('East return bend under first bell',spillway,[[77.75,17.4,.4,.23],[82,13.65,.4,.23],[82,9.8,.4,.23]],true);
    return j.axes('Surface at the first bell before taking d151',spillway,[[U,'y','less',7.35,70,true]]);
  },
  upperSpot:[75,9.75],lowerSpot:[73.5,13.5],basinWall:[75,33],
};

test('Spillway real route: both directions and air before either latch',async({page},info)=>{
  await spillwayUngated(page,route,info);
});
test('Spillway real route: actual lever, independent persistent currents, Basin face remains stone',async({page},info)=>{
  await spillwayAct(page,route,info);
});
test('Spillway real route: opposite native drift through both lanes',async({page},info)=>{
  await spillwayDrifts(page,route,info);
});
test('Spillway real route: reciprocal wet collar on trusted Chromium touch',async({browser},info)=>{
  const mobile=await browser.newContext({
    serviceWorkers:'block',viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,
  });
  try{await spillwayTouch(await mobile.newPage(),route,info);}
  finally{await mobile.close();}
});
