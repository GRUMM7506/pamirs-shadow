import {test} from '@playwright/test';
import {basin,basinGate,basinTowerClosed,basinTouch,basinUngated,book,five,type BasinProofPlan} from './fixtures/basin-plan';
import {sitoraPayoff} from './fixtures/basin-payoff';
import {latch,type CaissonNative} from './fixtures/caisson-native';
import {spillway,spillwayLatch} from './fixtures/spillway-plan';

test.use({serviceWorkers:'block'});
const U='ArrowUp',R='ArrowRight';

async function reachLowerChannel(j:CaissonNative){
  // The hoods are refuges on the actual column and give a fresh full breath
  // before the next landing; never run the whole vertical sector in one dive.
  await j.waterLeg('Left forebay to the middle hood collar',basin,[
    [31.5,11.4,.36,.23],[44.6,11.4,.4,.23],[44.6,31.45,.36,.23,215],[38.8,31.45,.34,.23],
  ],true);
  await j.axes('Middle amber A head above water',basin,[[U,'y','less',28.35,72,true]]);
  await j.pocket('Basin middle amber A full refill');
  await j.waterLeg('Middle A to the next arm of the column',basin,[
    [38.8,31.45,.37,.23],[43.5,31.45,.42,.23],[43.5,46.23,.36,.21,210],[51.6,46.23,.4,.21],
  ],true);
  await j.axes('Middle amber B head above water',basin,[[U,'y','less',43.35,72,true]]);
  await j.pocket('Basin middle amber B full refill');
  return j.waterLeg('Turn below the B hood into the deep left channel',basin,[
    [51.6,46.23,.34,.21],[40,46.23,.4,.21],[40,49.2,.36,.23],[33.3,49.2,.37,.22],
    [33.3,64.25,.34,.23,210],[39.6,64.25,.4,.23],
  ],true);
}

const route:BasinProofPlan={
  galleryAirToMouth:async j=>{
    await j.waterLeg('Gallery east air to the inspection hood bend',spillway,[
      [81.85,17.65,.35,.23],[75,17.65,.37,.23],[75,29.2,.38,.23,170],[80.6,29.2,.36,.23],
    ],true);
    await j.axes('Surface in inspection hood before the longer dive',spillway,[[U,'y','less',26.35,90,true]]);
    await j.pocket('Gallery inspection hood departure breath');
    return j.waterLeg('Inspection hood to the wet Basin collar',spillway,[
      [80.6,29.2,.36,.23],[75,29.2,.37,.23],[75,31.8,.38,.23],
    ],true);
  },
  basinEntryToAir:async j=>{
    await j.waterLeg('Down the first throat and along westward air markers',basin,[
      [44.8,14.6,.38,.23],[31.2,14.6,.43,.23],
    ],true);
    return j.waterLeg('First Basin amber air',basin,[[31.3,8.12,.34,.23,150]],true);
  },
  basinAirToMouth:j=>j.waterLeg('Use east current under the first hood then turn up',basin,[
    [31.5,11.4,.35,.23],[44.5,11.4,.4,.23],[44.5,1.9,.35,.23,140],
  ],true),
  galleryMouthToServiceAir:async j=>{
    await j.waterLeg('Gallery ascent from the wet seam to service hood mouth',spillway,[
      [75,29.2,.38,.23],[80.6,29.2,.37,.23],
    ],true);
    return j.axes('Surface in Gallery service hood',spillway,[[U,'y','less',26.35,85,true]]);
  },
  galleryServiceToEastAir:async j=>{
    await j.waterLeg('Service hood via original east air',spillway,[
      [80.6,29.2,.36,.23],[75,29.2,.37,.23],[75,17.65,.4,.23,185],[81.85,17.65,.37,.23],
    ],true);
    return j.axes('Old east air after service hood',spillway,[[U,'y','less',7.35,150,true]]);
  },
  entryAirToBookGrille:async j=>{
    await reachLowerChannel(j);
    await j.axes('Reach the vault surface with feet still in water',basin,[[U,'y','less',61.81,85]]);
    await j.drive([R,'Space'],16);
    await j.axes('Land on the real record shelf',basin,[[R,'x','more',43.1,90]]);
    await j.drive([],20);
    await j.pocket('Refill on unblocked side of the ledger grille');
    return j.waterLeg('Left side of real dry grille',basin,[[47.55,61.375,.25,.24]],true);
  },
  crossBookLane:j=>j.drive([R],87),
  bookShelfToEntryAir:async j=>{
    await j.waterLeg('Record shelf back to the B hood',basin,[
      [39.6,64.25,.38,.24],[33.3,63.75,.4,.24],[33.3,50.2,.36,.23,210],
      [40,47.8,.37,.23],[40,46.23,.41,.21],[51.6,46.23,.4,.21],
    ],true);
    await j.axes('Surface at the B hood on return',basin,[[U,'y','less',43.35,72,true]]);
    await j.pocket('B hood renewed air after the book');
    await j.waterLeg('The B hood back to the A hood',basin,[
      [51.6,46.23,.34,.21],[43.5,46.23,.37,.21],[43.5,31.45,.4,.23,200],[38.8,31.45,.4,.23],
    ],true);
    await j.axes('Surface at the A hood on return',basin,[[U,'y','less',28.35,72,true]]);
    await j.pocket('A hood renewed air after the book');
    return j.waterLeg('The A hood back to amber entrance air',basin,[
      [38.8,31.45,.37,.23],[44.55,31.45,.42,.23],[44.55,14.6,.38,.23,210],
      [31.25,14.6,.46,.23],[31.3,8.12,.34,.23,150],
    ],true);
  },
  deepestAirToTowerFace:async j=>{
    await reachLowerChannel(j);
    await j.axes('First take air before testing the deep stone face',basin,[[U,'y','less',61.35,85,true]]);
    await j.pocket('Lowest real amber hood before trying the Tower face');
    return j.waterLeg('Sink under the lowest amber hood',basin,[[39.6,64.25,.36,.23]],true);
  },
  towerFaceToAir:async j=>{
    // A dash can move along the floor to x45 without opening the face.
    // Return to the actual x38–41 air mouth before swimming upward.
    await j.waterLeg('Line up the real bottom air mouth after contact',basin,[[39.6,64.25,.36,.23]],true);
    return j.axes('Nearest real air after reading the sealed Tower wall',basin,[[U,'y','less',61.35,85,true]]);
  },
  towerMouth:[44,67],
  bookGrilleX:49,
};

test('Basin real route: wet seam and two real air stops in return without either latch',async({page},info)=>{
  await basinUngated(page,route,info);
});
test('Basin real route: none cannot cross the book grille with five wins on a small touch viewport',async({browser},info)=>{
  const mobile=await browser.newContext({
    serviceWorkers:'block',viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,
  });
  try{await basinGate(await mobile.newPage(),route,'none',info);}
  finally{await mobile.close();}
});
for(const mode of ['caisson','spillway'] as const){
  test(`Basin real route: ${mode} cannot cross the book grille with five wins`,async({page},info)=>{
    await basinGate(page,route,mode,info);
  });
}
test('Basin real route: both latches plus five wins yield the book and Sitora restores the real board',async({page,browser},info)=>{
  const artifact=await basinGate(page,route,'both',info);
  const pierContext=await browser.newContext({serviceWorkers:'block'});
  try {
    // Use real game-saved book ownership. The isolated payoff fixture starts
    // from the legal Pier checkpoint to keep the delivery and prize auditable.
    await sitoraPayoff(await pierContext.newPage(),'ru',artifact,info,{interrupt:true});
  } finally { await pierContext.close(); }
});
test('Basin real route: Tower remains unreachable with all six wins and both stops',async({page},info)=>{
  await basinTowerClosed(page,route,info);
});
test('Basin real route: d152 and d153 on trusted Chromium touch',async({browser},info)=>{
  const mobile=await browser.newContext({
    serviceWorkers:'block',viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,
  });
  try{await basinTouch(await mobile.newPage(),route,info);}
  finally{await mobile.close();}
});
for(const lang of ['tg','en'] as const){
  test(`Basin payoff: imported marker replays at Sitora and restores ${lang} board without extra coins`,async({page},info)=>{
    await sitoraPayoff(page,lang,{coins:41,bosses:five,flags:{[book]:1,[latch]:1,[spillwayLatch]:1}},info,{importedMarker:true});
  });
}
