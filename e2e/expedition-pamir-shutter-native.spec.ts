import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {healthy} from './fixtures/camp-native';
import {oldParcel} from './fixtures/glacier-native';
import {dome} from './fixtures/road-native';
import {
  beacon,calmLimit,copper,domeToEaves,eaves,eavesCatchToDome,enterShutterGallery,finishFarhodTalk,
  gallery,galleryToControl,galleryToLookout,lookoutBackToWorkingShelf,lens,lit,placeOnGalleryNegativeStand,prepareGallery,quest,readShutter,realKit,
  returnToEaves,openActualShutterJournal,closeShutterJournal,shutter,shutterBoot,shutterEdge,throughBothRings,toFarhod,untouchedShutter,waitGalleryGust,
} from './fixtures/shutter-native';
import {J,U} from './fixtures/well-native';

const linkedAndFuture=[shutterEdge.copper,shutterEdge.lowerRoot] as const;
const eastAndFutures=[shutterEdge.beacon,...linkedAndFuture] as const;
async function waitCopperPhysical(page:import('@playwright/test').Page,j:import('./fixtures/well-native').WellNative){
  for(let i=0;i<45;i++){const s=await readShutter(page);if(s.copperGate?.allowed&&!s.copperGate.closed&&!s.copperGate.physical)return;await j.drive([],1);}
  expect((await readShutter(page)).copperGate).toEqual({allowed:true,closed:false,physical:false});
}

test.use({serviceWorkers:'block'});

test('Shutter Gallery • real Farhod consent, both Eaves hook targets, gust denial and earned durable latch',async({page},info)=>{
  const j=await shutterBoot(page,dome,{routeGuidance:'hints'});
  await j.boot();
  await toFarhod(j);
  const interrupted=await finishFarhodTalk(page,j,true);
  expect(interrupted.line).toBe(interrupted.story!.length-1);
  const startWords=interrupted.story!.map(line=>line.text).join(' ');
  expect(startWords).toMatch(/shutter/iu);
  expect(startWords).toMatch(/lens/iu);
  expect((await j.save()).flags[quest]??0).toBe(0);
  expect((await j.save()).flags['talk:q_observatory_start']??0).toBe(0);
  await j.drive([],150);
  expect((await readShutter(page)).record[quest]).toBe(0);
  await j.capture(info,'shutter-farhod-partial-route-first-talk-no-beacon-promise');
  await j.boot();
  await toFarhod(j);
  const received=await finishFarhodTalk(page,j);
  expect(received).toMatchObject({room:dome,record:{...untouchedShutter,[quest]:1},coins:41});
  expect((await j.save()).flags).toMatchObject({[quest]:1,'talk:q_observatory_start':1});
  const beforeJournal=await openActualShutterJournal(page,j);
  expect(beforeJournal).toMatchObject({id:'observatory',done:false,progress:[0,2],
    text:expect.stringMatching(/shutter|winch/iu)});
  await j.drive([],30);
  await j.capture(info,'shutter-journal-actual-pending-quest-before-the-winch');
  await closeShutterJournal(page,j);
  await domeToEaves(j);
  await throughBothRings(page,j);
  expect(await readShutter(page,[shutterEdge.eaves,shutterEdge.eavesVane])).toMatchObject({room:eaves,stone:[false,true],...healthy});
  await enterShutterGallery(j);
  expect(await readShutter(page,[shutterEdge.gallery,...eastAndFutures])).toMatchObject({
    room:gallery,feet:28,stone:[false,false,false,true],copperGate:{closed:true,physical:true,allowed:false},...oldParcel,...healthy,record:{...untouchedShutter,[quest]:1},
  });
  await j.capture(info,'shutter-real-eaves-to-gallery-arrival-no-false-neighbor');
  await galleryToControl(page,j);
  const gust=await waitGalleryGust(page,j,'high');
  expect(gust.wind).toBe(0);
  expect(gust.record[shutter]).toBe(0);
  const writes=gust.writes;
  await page.keyboard.down(U);
  try{
    await j.drive([],1);
    const after=await readShutter(page);
    expect(after).toMatchObject({record:{[shutter]:0},writes,wind:0});
    expect(after.toast).toMatch(/gust/iu);
    await j.drive([],14);
    await j.capture(info,'shutter-actual-high-gust-denies-at-grounded-winch');
    const calmHeld=await waitGalleryGust(page,j,'calm');
    expect(calmHeld).toMatchObject({record:{[shutter]:0},writes,wind:0});
    expect(calmHeld.x).toBeCloseTo(gust.x,2);
    // Hold through an entire extra weather cycle so the old denial toast has
    // expired before recording the real calm vane, still without auto-latch.
    await j.drive([],125);
    const calmPhoto=await waitGalleryGust(page,j,'calm');
    expect(calmPhoto).toMatchObject({record:{[shutter]:0},writes,wind:0});
    await j.capture(info,'shutter-real-calm-while-held-no-automatic-latch');
  }finally{await page.keyboard.up(U);}
  await j.drive([],2);
  expect((await readShutter(page)).gust).toBeLessThan(calmLimit);
  await j.drive([U],1);
  await j.drive([],12);
  await waitCopperPhysical(page,j);
  const opened=await readShutter(page,eastAndFutures);
  expect(opened).toMatchObject({room:gallery,record:{...untouchedShutter,[quest]:1,[shutter]:1},writes:writes+1,
    stone:[false,false,true],copperGate:{closed:false,physical:false,allowed:true},...oldParcel,...healthy});
  expect(opened.toast).toMatch(/shutter is secure/iu);
  expect(opened.toast).not.toMatch(/(?:beacon|lamp) (?:opens|is open|ahead)/iu);
  expect(opened.visited).not.toContain(beacon);
  expect(opened.visited).not.toContain(copper);
  await j.capture(info,'shutter-secured-old-latch-opens-copper-without-visiting');
  const journal=await openActualShutterJournal(page,j);
  expect(journal).toMatchObject({id:'observatory',done:false,progress:[1,2],
    text:expect.stringMatching(/beacon|lamp|lantern|lens/iu)});
  expect(journal.text).not.toMatch(/copper|saddle/iu);
  await j.drive([],30);
  await j.capture(info,'shutter-journal-records-closed-future-and-real-return');
  await closeShutterJournal(page,j);
  const save=await j.save();
  expect(save).toMatchObject({saveId:dome,flags:{[quest]:1,[shutter]:1},coins:41,collected:oldParcel.collected});
  expect(save.flags[lit]??0).toBe(0);
  expect(save.flags[lens]??0).toBe(0);
  await returnToEaves(j);
  await eavesCatchToDome(page,j);
  expect(await readShutter(page)).toMatchObject({room:dome,feet:45,...healthy,coins:41});
  await j.capture(info,'shutter-true-lower-eaves-reciprocal-return-to-dome');
  await j.boot();
  await toFarhod(j);
  await domeToEaves(j);
  await throughBothRings(page,j);
  await enterShutterGallery(j);
  await galleryToControl(page,j);
  const beforeRepeat=await waitGalleryGust(page,j,'calm');
  await j.drive([U],1);
  await j.drive([],15);
  await waitCopperPhysical(page,j);
  expect(await readShutter(page,eastAndFutures)).toMatchObject({
    room:gallery,writes:beforeRepeat.writes,record:{...untouchedShutter,[quest]:1,[shutter]:1},stone:[false,false,true],copperGate:{closed:false,physical:false,allowed:true},...oldParcel,...healthy,
  });
});

for(const q of [0,-2]){
  test('Shutter Gallery • no genuine Farhod consent ('+q+') blocks the winch during actual calm without blocking retreat',async({page},info)=>{
    const j=await prepareGallery(page,{flags:{[quest]:q}},'en');
    await galleryToControl(page,j);
    const before=await waitGalleryGust(page,j,'calm');
    expect(before.record[quest]).toBe(q);
    await j.drive([U],1);
    await j.drive([],14);
    const denied=await readShutter(page,eastAndFutures);
    expect(denied).toMatchObject({room:gallery,writes:before.writes,record:{...untouchedShutter,[quest]:q},stone:[false,false,true],copperGate:{closed:true,physical:true,allowed:false},...healthy,...oldParcel});
    expect(denied.toast).toMatch(/Farhod/iu);
    await j.capture(info,'shutter-live-calm-denies-unearned-quest-'+q);
    await returnToEaves(j);
    expect(await readShutter(page)).toMatchObject({room:eaves,feet:11,...oldParcel,...healthy});
  });
}

test('Shutter Gallery • pending old order plus a numeric fake Hook cannot operate the winch',async({page},info)=>{
  const abilities=realKit.filter(a=>a!=='hook');
  const j=await shutterBoot(page,gallery,{abilities,flags:{[quest]:1,'ab:hook':9}},'en');
  await j.boot();
  const restored=await readShutter(page);
  expect(restored).toMatchObject({room:'p_shrine',abilities,record:{...untouchedShutter,[quest]:1},...oldParcel,...healthy});
  // Negative fixture only: the real historical loader has just rejected this room.
  await placeOnGalleryNegativeStand(page);
  await j.drive([],14);
  const before=await waitGalleryGust(page,j,'calm');
  await j.drive([U],1);
  await j.drive([],14);
  expect(await readShutter(page,eastAndFutures)).toMatchObject({
    room:gallery,writes:before.writes,record:{...untouchedShutter,[quest]:1},abilities,stone:[false,false,true],copperGate:{closed:true,physical:true,allowed:false},...oldParcel,...healthy,
  });
  await j.capture(info,'shutter-historical-fake-hook-denied-from-readable-native-winch');
});

test('Shutter Gallery • old positive latch and completion remain literal; Copper exact linked hatch opens while unrelated lower stone stays sealed',async({page},info)=>{
  const j=await prepareGallery(page,{flags:{[quest]:2,[shutter]:7,[lit]:1,[lens]:1}},'ru');
  await galleryToControl(page,j);
  const before=await waitGalleryGust(page,j,'calm');
  await j.drive([U],1);
  await j.drive([],18);
  await waitCopperPhysical(page,j);
  expect(await readShutter(page,eastAndFutures)).toMatchObject({
    room:gallery,writes:before.writes,record:{[quest]:2,[shutter]:7,[lit]:1,[lens]:1},stone:[false,false,true],copperGate:{closed:false,physical:false,allowed:true},...oldParcel,...healthy,
  });
  await j.capture(info,'shutter-legacy-open-without-false-beacon-or-copper-visit');
  await galleryToLookout(page,j,()=>j.capture(info,'shutter-real-f11-tread-and-anchored-rail-before-lookout'));
  await j.capture(info,'shutter-real-supported-north-lookout');
  expect(await readShutter(page,eastAndFutures)).toMatchObject({room:gallery,feet:11,stone:[false,false,true],...healthy});
  await lookoutBackToWorkingShelf(page,j);
  await returnToEaves(j);
  await eavesCatchToDome(page,j);
  await j.boot();
  expect(await readShutter(page)).toMatchObject({room:dome,record:{[quest]:2,[shutter]:7,[lit]:1,[lens]:1},...oldParcel});
});

test('Shutter Gallery • trusted emulated thumb press earns the latch in real calm',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await prepareGallery(page,{flags:{[quest]:2}},'tg');
    await galleryToControl(page,j);
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    const calm=await waitGalleryGust(page,j,'calm');
    await t.stick(0,-42);
    await t.mask(BIT.up);
    await advance(3);
    await t.release(false,advance);
    await waitCopperPhysical(page,j);
    expect(await readShutter(page,eastAndFutures)).toMatchObject({record:{...untouchedShutter,[quest]:2,[shutter]:1},writes:calm.writes+1,
      stone:[false,false,true],copperGate:{closed:false,physical:false,allowed:true},room:gallery,...healthy});
    expect((await readShutter(page)).toast).toContain('Парда маҳкам шуд');
    const after=await audit();
    expect(after).toMatchObject({synthetic:0,maxActive:1,keyboard:before.keyboard});
    expect(after.trusted.pointerdown??0).toBeGreaterThan(before.trusted.pointerdown??0);
    await j.drive([],16);
    await j.capture(info,'shutter-trusted-667-mobile-tajik-calm-latch');
  }finally{await ctx.close();}
});

test('Shutter Gallery • even in calm a real Up away from the latch or in the air is not a latch stroke',async({page},info)=>{
  const j=await prepareGallery(page,{flags:{[quest]:1}},'en');
  await galleryToControl(page,j);
  await j.walk(38,.2);
  const distant=await waitGalleryGust(page,j,'calm');
  await j.drive([U],1);
  await j.drive([],14);
  expect(await readShutter(page)).toMatchObject({record:{[quest]:1,[shutter]:0},writes:distant.writes,...healthy});
  await j.walk(40.5,.2);
  const calm=await waitGalleryGust(page,j,'calm');
  await j.drive([J],5);
  expect(await readShutter(page)).toMatchObject({grounded:false,record:{[quest]:1,[shutter]:0}});
  await j.drive([U],1);
  await j.drive([],35);
  expect(await readShutter(page)).toMatchObject({grounded:true,record:{[quest]:1,[shutter]:0},writes:calm.writes,...healthy});
  await waitGalleryGust(page,j,'calm');
  await j.drive([U],1);
  await j.drive([],13);
  await waitCopperPhysical(page,j);
  expect(await readShutter(page,eastAndFutures)).toMatchObject({
    room:gallery,record:{[quest]:1,[shutter]:1},writes:calm.writes+1,stone:[false,false,true],copperGate:{closed:false,physical:false,allowed:true},...oldParcel,...healthy,
  });
  await j.capture(info,'shutter-same-grounded-short-ray-and-calm-first-success');
});
