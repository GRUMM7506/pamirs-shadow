import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {D,J,L,R,V} from './fixtures/well-native';
import {verifyBlocked} from './fixtures/flume-native';
import {readOiler} from './fixtures/oiler-native';
import {CLAY,GATE,PUBLIC,DARK,IMPRINT,clayRead,clayBoot,clayInventory,clayEastToUpper,clayUpperToEast,
  clayShaftToUpper,enterClayFromGate,enterClayFromLift,leaveClayViaGate,leaveClayViaLift,liftOldCallToClayRoof,
  liftRoofToOldCall,liftGates,brake,lift,realUpperLift,dryClay,known,standAtMatrix,turnClay,upperClayToD437} from './fixtures/clay-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(260_000);
const oldBosses=['nahang','bronze','dark'] as const;
const westFlags={[PUBLIC]:1};
const linkedWorld={ashMouth:true,dyeMouth:true,ashSeparate:true};
const wallKeys=['wall:r_clay:26,9','wall:r_clay:26,10'];

test('159 Clay: actual old list-only Dark and Public, upper native Lift right-bank route then both genuine Clay exits',async({page},info)=>{
  const j=await realUpperLift(page),before=await j.save();
  expect(before.bosses).toContain('dark');expect(before.flags[DARK]).toBeUndefined();
  expect(before.flags[PUBLIC]).toBe(1);expect(before.flags[brake]).toBe(1);
  const structure=await readOiler(page);
  expect(structure).toMatchObject({room:lift,feet:42,oldScale:Array(4).fill(T.EMPTY),oldBucket:Array(4).fill(T.EMPTY),oil:0,...dryClay});
  await liftOldCallToClayRoof(j);
  expect(await clayRead(page,true)).toMatchObject({room:lift,feet:3,...dryClay});
  expect(liftGates(await clayRead(page))).toEqual(expect.arrayContaining([expect.objectContaining({closed:false,face:[163,0,4,1]})]));
  await j.capture(info,'159-lift-real-upper-shaft-arch-at-f3-before-first-visit');
  await enterClayFromLift(j);
  expect(await clayRead(page)).toMatchObject({room:CLAY,...dryClay,...linkedWorld,shape:'111/001/011',imprint:0});
  await j.capture(info,'159-genuine-d436-safe-first-Clay-floor');
  await clayShaftToUpper(j);
  await clayUpperToEast(j);await leaveClayViaGate(j);await enterClayFromGate(j);
  await clayEastToUpper(j);
  await leaveClayViaLift(j);await liftRoofToOldCall(j);
  expect(await readOiler(page)).toMatchObject({room:lift,feet:42,oldScale:structure.oldScale,oldBucket:structure.oldBucket,
    hatch:structure.hatch,oil:0,brake:1,...dryClay});
  expect(clayInventory(await j.save())).toEqual(clayInventory(before));
  expect((await j.save()).flags[IMPRINT]).toBeUndefined();
  await j.capture(info,'159-genuine-d437-and-old-Lift-bank-return');
});

test('159 Clay: Public alone opens both West Gate faces, yet its actual Lift solid blocks descent',async({page},info)=>{
  const j=await clayBoot(page,GATE,{flags:westFlags});await j.boot();
  await enterClayFromGate(j);
  expect(await clayRead(page)).toMatchObject({room:CLAY,feet:28,...dryClay,...linkedWorld,imprint:0});
  await j.capture(info,'159-real-west-gate-to-Clay-before-Dark-or-matrix');
  await clayEastToUpper(j);await upperClayToD437(j);
  await j.drive([D,J],2);await j.drive([],32);
  const closed=await clayRead(page,true);
  expect(closed).toMatchObject({room:CLAY,...dryClay,imprint:0});
  expect(closed.feet).toBe(16);expect(closed.preview).not.toBe(lift);
  expect(liftGates(closed)).toEqual(expect.arrayContaining([expect.objectContaining({closed:true,face:[13,16,4,1]})]));
  await j.capture(info,'159-gated-Lift-is-a-solid-despite-Public');
  await clayShaftToUpper(j);
  await clayUpperToEast(j);await leaveClayViaGate(j);
  expect(await clayRead(page)).toMatchObject({room:GATE,...dryClay,flags:{[PUBLIC]:1}});
  expect((await j.save()).flags[DARK]).toBeUndefined();
});

test('159 Clay: even canonical old Dark, raw substitute puzzle and owned Light cannot force any unpublic face',async({page},info)=>{
  const j=await clayBoot(page,GATE,{bosses:[...oldBosses],abilities:['swim','double','light','dash'],flags:{[PUBLIC]:0,[IMPRINT]:1}});await j.boot();
  await verifyBlocked(j,{room:GATE,x:4.5,feet:28,input:[L],side:'left',other:CLAY,gate:[0,23,1,5]});
  await verifyBlocked(j,{room:CLAY,x:85.5,feet:28,input:[R],side:'right',other:GATE,gate:[89,23,1,5]});
  // Inaccessible faces are staged only for this negative collider check, never to establish a real route.
  await verifyBlocked(j,{room:CLAY,x:14.5,feet:14,input:[D,J],side:'down',other:lift,gate:[13,16,4,1]});
  await verifyBlocked(j,{room:lift,x:164.5,feet:3,input:[J],side:'up',other:CLAY,gate:[163,0,4,1]});
  await j.capture(info,'159-No-Public-Dark-and-light-still-physically-blocked');
});

test('159 Clay: authentic archive with public-only enters safe east, stale proof cannot bootstrap the room',async({page,browser,baseURL},info)=>{
  const good=await clayBoot(page,CLAY,{visited:[...known,CLAY],flags:westFlags});await good.boot();
  expect(await clayRead(page)).toMatchObject({room:CLAY,x:85.5,feet:28,...dryClay,...linkedWorld});
  await jNeutral(good);
  await good.capture(info,'159-public-only-valid-archive-no-mandatory-puzzle');
  const context=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const other=await context.newPage(),bad=await clayBoot(other,CLAY,{flags:{...westFlags,[IMPRINT]:1}});await bad.boot();
    expect(await clayRead(other)).toMatchObject({room:GATE,feet:28,...dryClay});
    expect((await clayRead(other)).visited).not.toContain(CLAY);
  }finally{await context.close();}
});
async function jNeutral(j:Awaited<ReturnType<typeof clayBoot>>){
  await j.drive([],100);expect(await clayRead(j.page)).toMatchObject(dryClay);
}

test('159 Clay: wrong detents and a released beam stay unfinished, then actual sustained correct light saves only the imprint',async({page},info)=>{
  const j=await clayBoot(page,CLAY,{visited:[...known,CLAY],abilities:['swim','light']});await j.boot();
  const before=await j.save();
  // The imported v3 fixture omits heartShards; the genuine save codec supplies
  // zero in memory, then persists it on the first real imprint save.
  expect(before.heartShards).toBeUndefined();
  const expectedInventory={...clayInventory(before),heartShards:0};
  await clayEastToUpper(j);await standAtMatrix(j);
  const native=await clayRead(page);
  expect(native).toMatchObject({matrix:{detent:0,warm:0},imprint:0});expect(native.charge).toBeGreaterThan(1);
  await j.drive([V],43);
  expect(await clayRead(page)).toMatchObject({matrix:{detent:0,warm:0},imprint:0,lighting:true});
  expect(await turnClay(j)).toMatchObject({detent:1,warm:0});
  await j.drive([V],35);
  expect(await clayRead(page)).toMatchObject({matrix:{detent:1,warm:0},imprint:0});
  expect(await turnClay(j)).toMatchObject({detent:2,warm:0});
  await j.walk(29.2,.22);await j.drive([V],32);
  expect(await clayRead(page)).toMatchObject({matrix:{detent:2,warm:0},imprint:0,lighting:true});
  await standAtMatrix(j);
  expect((await j.save()).flags[IMPRINT]).toBeUndefined();
  await j.drive([V],15);
  const mid=await clayRead(page,true);
  expect(mid).toMatchObject({matrix:{detent:2},imprint:0,lighting:true});
  expect(mid.matrix!.warm).toBeGreaterThan(0);expect(mid.matrix!.warm).toBeLessThan(28);
  await j.capture(info,'159-half-illuminated-matrix-before-any-payout');
  await j.drive([],3);
  expect(await clayRead(page)).toMatchObject({matrix:{detent:2,warm:0},imprint:0});
  await j.drive([V],34);await j.drive([],8);
  expect(await clayRead(page)).toMatchObject({imprint:1,...dryClay,...linkedWorld});
  await j.capture(info,'159-correct-matrix-imprint-uses-actual-light');
  await j.walk(37.5,.24);await j.drive([],16);await j.stand(CLAY,11);
  await j.capture(info,'159-visible-imprint-without-hero-or-reading-label-over-it');
  const done=await j.save();expect(done.flags[IMPRINT]).toBe(1);
  expect(clayInventory(done)).toEqual(expectedInventory);
  for(const k of Object.keys(done.flags).filter(k=>k.startsWith('r_clay')))expect(k).toBe(IMPRINT);
  await j.boot();
  expect(await clayRead(page)).toMatchObject({room:CLAY,feet:28,imprint:1,...dryClay});
  await clayEastToUpper(j);await j.drive([V],65);await j.drive([],5);
  expect((await j.save()).flags[IMPRINT]).toBe(1);
  expect(clayInventory(await j.save())).toEqual(expectedInventory);
});

test('159 Clay: deliberate native side cut persists before reading without showing the old note outside',async({page},info)=>{
  const j=await clayBoot(page,GATE,{abilities:['swim','light','dash'],amulets:['sense'],equipped:['sense']});await j.boot();
  const before=await j.save();await enterClayFromGate(j);await clayEastToUpper(j);
  await j.walk(27.7,.2);await j.drive([L],40);await j.drive([],10);
  await j.drive([L,'KeyC'],1);await j.drive([],36);await j.drive([V],40);
  expect(await clayRead(page,true)).toMatchObject({room:CLAY,feet:11,...dryClay,lighting:true,note:{show:0,visible:false},
    plug:[T.BREAK,T.BREAK],coins:before.coins,imprint:0});
  await j.capture(info,'159-intact-silt-with-no-inscription-from-outside-even-under-light');
  await j.drive(['KeyX'],1);await j.drive([],24);
  const saved=await j.save();
  expect(saved.collected.slice(before.collected.length)).toEqual([expect.stringMatching(/^wall:r_clay:26,(?:9|10)$/)]);
  expect(saved.collected.filter(k=>wallKeys.includes(k))).toHaveLength(1);
  expect(await clayRead(page)).toMatchObject({room:CLAY,plug:[T.EMPTY,T.EMPTY],note:{show:0,visible:false},imprint:0});
  await j.capture(info,'159-real-ordinary-sword-saved-before-reading');
  await j.boot();await j.stand(GATE,28);
  await enterClayFromGate(j);await clayEastToUpper(j);
  await j.walk(28.5,.22);
  expect(await clayRead(page)).toMatchObject({plug:[T.EMPTY,T.EMPTY],note:{show:0,visible:false}});
  await j.walk(23.5,.22);await j.drive([],24);
  const inside=await clayRead(page,true);
  expect(inside).toMatchObject({room:CLAY,feet:11,...dryClay,note:{visible:true},coins:before.coins,imprint:0});
  expect(inside.note!.show).toBeGreaterThan(.6);
  expect(inside.note!.text).toMatch(/old notch.*bowls that cracked.*kiln/i);
  await j.capture(info,'159-clay-craft-note-seen-only-after-inside-and-Continue');
  expect((await j.save()).collected).toEqual(saved.collected);
  await clayUpperToEast(j);await leaveClayViaGate(j);
});

for(const equipped of [false,true])test(`159 Clay: aligned matrix with ${equipped?'no stored charge':'no acquired Charog'} cannot make an imprint`,async({page},info)=>{
  const j=await clayBoot(page,CLAY,{visited:[...known,CLAY],abilities:equipped?['swim','light']:['swim']});await j.boot();
  await clayEastToUpper(j);await standAtMatrix(j);
  await turnClay(j);expect(await turnClay(j)).toMatchObject({detent:2,warm:0});
  if(equipped){
    for(let i=0;i<3;i++){await j.drive(['KeyF'],1);await j.drive([],28);}
    expect((await clayRead(page)).charge).toBe(0);
  }
  await j.drive([V],52);
  expect(await clayRead(page)).toMatchObject({matrix:{detent:2,warm:0},imprint:0,lighting:false});
  expect((await j.save()).flags[IMPRINT]).toBeUndefined();
  await j.capture(info,equipped?'159-true-Light-ability-but-no-charge-no-imprint':'159-alignment-alone-without-owned-Light-exposes-no-solutions');
});

test.describe('159 trusted touch',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('159 Clay: two separate trusted thumb taps turn the plate, then held native light exposes it',async({page},info)=>{
    await auditTouches(page);
    const j=await clayBoot(page,CLAY,{visited:[...known,CLAY],abilities:['swim','light']});await j.boot();
    await clayEastToUpper(j);await standAtMatrix(j);
    const t=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    for(const detent of [1,2]){
      await t.stick(0,-43);await j.drive([],4);await t.mask(BIT.up);
      expect(await clayRead(page)).toMatchObject({matrix:{detent,warm:0},imprint:0});
      await t.release(false,j.drive.bind(null,[]));
    }
    await t.button('light');await j.drive([],34);await t.mask(BIT.light);
    expect(await clayRead(page)).toMatchObject({matrix:{detent:2,warm:28},imprint:1});
    await t.release(false,j.drive.bind(null,[]));
    const after=await audit();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect(after.trusted.pointerdown).toBeGreaterThan((before.trusted.pointerdown??0)+2);
    await j.capture(info,'159-real-emulated-touch-matrix-rotation-and-exposure');
  });
});
