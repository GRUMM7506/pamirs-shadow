import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {SaveData} from '../src/game/save';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {healthy} from './fixtures/camp-native';
import {dome} from './fixtures/road-native';
import {
  beacon,eaves,eavesCatchToDome,gallery,lit,lens,openActualShutterJournal,closeShutterJournal,
  lookoutBackToWorkingShelf,quest,returnToEaves,shutter,toFarhod,shutterBoot,realKit,
} from './fixtures/shutter-native';
import {
  LIGHT,LAMP_TICKS,beaconToGallery,farhodFinalLine,firstGalleryVisit,galleryToBeacon,lampStand,
  latchActualGallery,readBeacon,stageImpossibleReverseNegative,upperGallery,saddle,rear,oldRearToMiddle,
  beaconLowerShoulder,beaconLowerToLens,beaconToRear,rearToBeacon,farhodFromEasternApron,
} from './fixtures/beacon-native';
import {L,R,J,U} from './fixtures/well-native';
quietPassages();

const receipt='talk:q_observatory_done';
test.use({serviceWorkers:'block'});

test('Pass Beacon • real Observatory order, actual wind window, sustained Charog, dry reciprocal and final reward',async({page},info)=>{
  test.setTimeout(300_000);
  const j=await firstGalleryVisit(page,{},'en',true);
  await latchActualGallery(page,j);
  await upperGallery(page,j);
  await galleryToBeacon(j);
  await j.capture(info,'124-real-gallery-to-beacon-arrival');
  await beaconLowerShoulder(j,f=>(f===17||f===26)?j.capture(info,'124-stair-actual-stone-anchors-from-f'+f):Promise.resolve());
  await beaconToRear(j);
  expect(await readBeacon(page)).toMatchObject({room:rear,feet:113,gates:{rear:{bar:false}},markers:[[36,112]],...healthy});
  expect((await readBeacon(page)).flags[lit]??0).toBe(0);
  await j.capture(info,'124-real-watch-rear-gate-with-unlit-lamp');
  await rearToBeacon(j);
  await beaconLowerToLens(page,j);
  await j.axes('back away from the lens to start its cold trial',beacon,[[L,'x','less',18,150,true]]);
  await j.drive([],15);
  // Lamp cannot warm from an otherwise safe, dry and visibly out-of-reach
  // stretch of its real approach deck, even with actual owned Charog.
  await j.axes('watch path at safe range from the lens',beacon,[[R,'x','more',18.0,200,true]]);
  await j.drive([],13);
  await j.drive([LIGHT],LAMP_TICKS+4);
  expect(await readBeacon(page)).toMatchObject({room:beacon,grounded:true,lamp:{warm:0},...healthy});
  await j.drive([],4);
  await lampStand(j);
  const before=await readBeacon(page);
  expect(before).toMatchObject({room:beacon,feet:11,grounded:true,lamp:{x:24,y:10,warm:0,count:1},...healthy});
  expect(before.flags[lit]??0).toBe(0);
  expect(before.flags[lens]??0).toBe(0);
  expect(before.visited).not.toContain(saddle);
  await j.capture(info,'124-native-cold-lens-before-charog');
  await j.drive([LIGHT],LAMP_TICKS-1);
  expect(await readBeacon(page)).toMatchObject({lamp:{warm:LAMP_TICKS-1},coins:before.coins,writes:before.writes,lighting:true});
  await j.drive([],2);
  expect(await readBeacon(page)).toMatchObject({lamp:{warm:0},flags:{[quest]:1,[shutter]:1},writes:before.writes});
  await j.drive([LIGHT],LAMP_TICKS-1);
  const warming=await readBeacon(page);
  expect(warming.flags[lit]??0).toBe(0);
  expect(warming.writes).toBe(before.writes);
  await j.capture(info,'124-visible-warming-lens-one-tick-short');
  await j.drive([LIGHT],1);
  const litBeacon=await readBeacon(page);
  expect(litBeacon).toMatchObject({flags:{[lit]:1,[quest]:1,[shutter]:1},coins:before.coins,writes:before.writes+1});
  await j.drive([],16);
  expect((await readBeacon(page)).toast).toMatch(/flashes answered from below/i);
  await j.capture(info,'124-true-fire-visible-on-the-dry-trail');
  await j.drive([],6);
  await j.capture(info,'124-first-answering-flash-from-the-trail');
  await j.drive([],28);
  await j.capture(info,'124-second-answering-flash-from-the-trail');
  await beaconLowerShoulder(j);
  await beaconToRear(j);
  expect(await readBeacon(page)).toMatchObject({room:rear,feet:113,flags:{[lit]:1},markers:[[36,112]],...healthy});
  await j.capture(info,'124-true-old-watch-marker-shows-lit-state');
  await rearToBeacon(j);
  await beaconLowerToLens(page,j);
  await beaconToGallery(j);
  await lookoutBackToWorkingShelf(page,j);
  await returnToEaves(j);
  expect((await readBeacon(page)).room).toBe(eaves);
  await eavesCatchToDome(page,j);
  await farhodFromEasternApron(page,j);
  const journal=await openActualShutterJournal(page,j);
  expect(journal).toMatchObject({id:'observatory',done:false,progress:[2,2],text:expect.stringMatching(/Farhod/i)});
  await closeShutterJournal(page,j);
  const interrupted=await farhodFinalLine(page,j);
  expect(interrupted.story?.length).toBe(3);
  expect(interrupted.coins).toBe(before.coins);
  expect(interrupted.flags[receipt]??0).toBe(0);
  expect((await j.save()).flags[quest]).toBe(1);
  await j.capture(info,'124-return-farhod-before-final-acknowledgement');
  // No new save is triggered by opening or reading the reward dialogue.
  await j.boot();
  await toFarhod(j);
  const replay=await farhodFinalLine(page,j);
  await j.drive(['Enter'],1);
  await j.drive([],18);
  expect(await readBeacon(page)).toMatchObject({room:dome,coins:before.coins+60,
    flags:{[quest]:2,[lit]:1,[receipt]:1},writes:replay.writes+1,...healthy});
  await j.boot();
  await toFarhod(j);
  expect(await readBeacon(page)).toMatchObject({coins:before.coins+60,flags:{[quest]:2,[lit]:1,[receipt]:1}});
});

test('Pass Beacon • actual Gallery body cannot leave through its cold closed east shutter',async({page},info)=>{
  const j=await firstGalleryVisit(page,{flags:{[quest]:1,[lit]:6,[shutter]:0}});
  await upperGallery(page,j);
  await j.drive([R],220);
  const s=await readBeacon(page);
  expect(s).toMatchObject({room:gallery,gates:{gallery:{bar:true},galleryCopper:{stone:false,bar:true}},...healthy});
  expect(s.visited).not.toContain(beacon);
  expect(s.visited).not.toContain(saddle);
  await j.capture(info,'124-near-side-physical-closed-shutter-with-old-beacon-only');
});

test('Pass Beacon • archived old shutter and already-lit signal open the true western route without another save',async({page},info)=>{
  const j=await shutterBoot(page,beacon,{flags:{[quest]:2,[lit]:7,[shutter]:8,[receipt]:1}});
  await j.boot();
  await j.stand(beacon,11);
  await lampStand(j);
  const before=await readBeacon(page);
  await j.drive([LIGHT],50);
  expect(await readBeacon(page)).toMatchObject({flags:{[quest]:2,[lit]:7,[shutter]:8,[receipt]:1},writes:before.writes,
    room:beacon,coins:before.coins,...healthy});
  await j.drive([],190);
  await j.capture(info,'124-historical-already-lit-lens-no-new-writes');
  await beaconToGallery(j);
  await galleryToBeacon(j);
  expect(await readBeacon(page)).toMatchObject({room:beacon,flags:{[quest]:2,[lit]:7,[shutter]:8,[receipt]:1},...healthy});
});

test('Pass Beacon • unproved old Beacon address recovers and its isolated reverse shutter is physical',async({page})=>{
  const j=await shutterBoot(page,beacon,{flags:{[quest]:1,[shutter]:-3,[lit]:6}});
  await j.boot();
  const recovered=await readBeacon(page);
  expect(recovered.room).not.toBe(beacon);
  expect(recovered.flags[shutter]).toBe(-3);
  await stageImpossibleReverseNegative(page,beacon,3.5,11);
  await j.drive([],12);
  await j.drive([L],105);
  expect(await readBeacon(page)).toMatchObject({room:beacon,gates:{west:{bar:true}},...healthy});
});

test('Pass Beacon • trusted landscape Tajik Light holds on the actual lens',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await firstGalleryVisit(page,{flags:{[quest]:1,[shutter]:1}},'tg');
    await upperGallery(page,j);
    await galleryToBeacon(j);
    await lampStand(j);
    // Jump and release before the touch interval. Airborne keyboard charge is
    // negative only; game keyboard is not used during the trusted touch phase.
    await j.drive([LIGHT,J],8);
    expect((await readBeacon(page)).lamp?.warm).toBe(0);
    await j.drive([],40);
    const readAudit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const audit0=await readAudit();
    const before=await readBeacon(page);
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    await t.button('light');
    await t.mask(BIT.light);
    await j.drive([],LAMP_TICKS-1);
    expect((await readBeacon(page)).flags[lit]??0).toBe(0);
    await j.drive([],1);
    await t.release(false,n=>j.drive([],n));
    await j.drive([],14);
    expect(await readBeacon(page)).toMatchObject({room:beacon,flags:{[lit]:1},coins:before.coins,writes:before.writes+1,...healthy});
    const audit=await readAudit();
    expect(audit).toMatchObject({synthetic:0,maxActive:1,keyboard:audit0.keyboard});
    expect(audit.trusted.pointerdown??0).toBeGreaterThan(audit0.trusted.pointerdown??0);
    await j.capture(info,'124-trusted-667-tajik-real-light');
  }finally{await ctx.close();}
});

test('Pass Beacon • even a quiet grounded Star aura and fake saved Light cannot start the lens',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('expedition4:pamir_shadow_ach',JSON.stringify(['allstars']));
    localStorage.setItem('expedition4:pamir_shadow_skin','star');
  });
  // Boosted Star jumping is deliberately different; this negative is about
  // the genuine lens, so use its expressly legal positive old restart.
  const j=await shutterBoot(page,beacon,{abilities:realKit.filter(a=>a!=='light'),flags:{[quest]:1,[shutter]:1,'ab:light':8}});
  await j.boot();
  await lampStand(j);
  const before=await readBeacon(page);
  await j.drive([],40);
  expect(await readBeacon(page)).toMatchObject({room:beacon,star:true,lighting:true,holding:false,lamp:{warm:0},...healthy});
  await j.drive([LIGHT],45);
  const after=await readBeacon(page);
  expect(after).toMatchObject({room:beacon,coins:before.coins,writes:before.writes,lamp:{warm:0},...healthy});
  expect(after.flags[lit]??0).toBe(0);
});

test('Pass Beacon • imported opened-Due dialogue replays and pays +60 once, not an already completed slot',async({page})=>{
  const j=await shutterBoot(page,dome,{flags:{[quest]:1,[shutter]:9,[lit]:4,[receipt]:1}});
  await j.boot();
  await toFarhod(j);
  const last=await farhodFinalLine(page,j);
  expect(last.coins).toBe(41);
  expect(last.flags).toMatchObject({[quest]:1,[shutter]:9,[lit]:4,[receipt]:1});
  await j.drive(['Enter'],1);
  await j.drive([],24);
  const claimed=await readBeacon(page);
  expect(claimed).toMatchObject({room:dome,flags:{[quest]:2,[shutter]:9,[lit]:4,[receipt]:1},coins:101,...healthy});
  await j.boot();
  await toFarhod(j);
  await j.drive([U],1);
  await j.drive([],15);
  const after=await readBeacon(page);
  for(let i=0;i<(after.story?.length??0);i++){
    await j.drive(['Enter'],1);
    await j.drive([],15);
  }
  expect(await readBeacon(page)).toMatchObject({room:dome,flags:{[quest]:2,[shutter]:9,[lit]:4,[receipt]:1},coins:101,...healthy});
});

for(const missing of ['leopard','shutter'] as const){
  test('Pass Beacon • both actual Watch Rear door bodies reject missing '+missing,async({page},info)=>{
    // Rear still has an earlier legal Bowl route and starts at its historical
    // upper f11 deck. No Beacon proof is needed to descend its ordinary lane.
    const options:Partial<SaveData>=missing==='leopard'?{bosses:['serpent','dev','nahang','bronze','dark'],
      flags:{[quest]:1,[shutter]:6,[lit]:1,'boss:leopard':-2}}:{flags:{[quest]:1,[shutter]:0,[lit]:1}};
    const j=await shutterBoot(page,rear,options);
    await j.boot();
    await oldRearToMiddle(j);
    await j.axes('genuine upper Watch Rear step into western return branch',rear,[[L,'x','less',38.2,165]]);
    await j.drive([],22);
    await j.stand(rear,113);
    await j.drive([L],70);
    expect(await readBeacon(page)).toMatchObject({room:rear,feet:113,gates:{rear:{bar:true}},...healthy});
    await j.capture(info,'124-real-rear-north-route-denial-'+missing);
    expect((await readBeacon(page)).visited).not.toContain(beacon);
    // Both missing-proof imports lack legal northern Beacon Continue;
    // preserve the genuine old Rear approach above and isolate only the
    // unreachable other gasket in the same actual game state.
    await stageImpossibleReverseNegative(page,beacon,55.5,28);
    await j.drive([],13);
    await j.drive([R],130);
    expect(await readBeacon(page)).toMatchObject({room:beacon,feet:28,gates:{east:{bar:true}},...healthy});
    await j.capture(info,'124-beacon-side-denial-'+missing);
  });
}
