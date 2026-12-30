import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {acceptedTouch,D,J,U} from './fixtures/well-native';
import {verifyBlocked} from './fixtures/flume-native';
import {ASH,CLAY,DARK,DYE,IMPRINT,PUBLIC,clayBoot,clayInventory,known} from './fixtures/clay-native';
import {MARK,ashExit,ashFallToWorkbench,ashRead,ashToSamples,ashUp,clayFloorToAshRoof,enterAsh,safeAsh,samplesToLowerAsh} from './fixtures/ash-native';

test.use({serviceWorkers:'block'});
test.setTimeout(230_000);
const clayKnown=[...known,CLAY],ashKnown=[...clayKnown,ASH];
const localWords={wrong:'The impression crumbles with the ash. Burnt fibers lie underneath.',marked:'The gray clay held the seal. The cord groove is visible.',
  saved:'The sherd already bears the seal.',cord:/cord groove survived.*shared jug.*water to travelers/i,
  hands:/two palms.*one holds it.*other pours water.*travelers/i};

test('160 Ash: genuine old Public boolean, no abilities, both actual mouths and dry return without stamping',async({page},info)=>{
  const j=await clayBoot(page,CLAY,{visited:clayKnown,abilities:[],flags:{[PUBLIC]:true as unknown as number}});await j.boot();
  const original=await j.save();expect(original.flags[PUBLIC]).toBe(true);
  await clayFloorToAshRoof(j);
  expect(await ashRead(page)).toMatchObject({room:CLAY,feet:3,...safeAsh,abilities:[],validClayMouth:true,ashSeparate:true,dyeMouth:true,previewDye:false});
  expect((await ashRead(page)).visited).not.toContain(ASH);
  await j.capture(info,'160-real-public-Clay-roof-before-Ash-is-visited');
  await enterAsh(j);
  expect(await ashRead(page)).toMatchObject({room:ASH,feet:31,...safeAsh,abilities:[],shape:'11/10',validAshMouth:true,mark:0});
  await j.capture(info,'160-actual-upward-arrival-on-the-Ash-footboard');
  await ashToSamples(j);await j.walk(40.5,.21);await j.drive([],65);
  expect(await ashRead(page)).toMatchObject({room:ASH,feet:11,...safeAsh,mark:0,rejected:0});
  await j.capture(info,'160-real-separate-Ash-sample-tables-before-any-stamp');
  await samplesToLowerAsh(j);await ashExit(j);await ashFallToWorkbench(j);
  expect(await ashUp(j,52.5)).toMatchObject({room:CLAY,feet:11,...safeAsh,mark:0,modal:false,ashSeparate:true,dyeMouth:true,previewDye:false});
  const returned=await j.save();
  expect(clayInventory(returned)).toEqual(clayInventory(original));
  for(const k of [MARK,DARK,IMPRINT])expect(returned.flags[k]).toBeUndefined();
  expect((await ashRead(page)).visited).not.toContain(DYE);
  await j.capture(info,'160-real-return-without-a-stamp-or-workbench-spoiler');
});

test('160 Ash: no Public blocks both physical hatches despite Dark, two prior witnesses, old matrix and an Ash counter',async({page},info)=>{
  const j=await clayBoot(page,CLAY,{visited:ashKnown,abilities:['swim','light','double'],bosses:['nahang','bronze','dark'],
    flags:{[PUBLIC]:-1,[DARK]:1,[IMPRINT]:1,[MARK]:2,'sogd_cloth:open':1,'sogd_edict:open':1}});
  await j.boot();expect((await ashRead(page)).room).not.toBe(CLAY);
  // Staged positions are only negative collision fixtures; the positive journeys use real prior rooms and stairs.
  await verifyBlocked(j,{room:CLAY,x:44.5,feet:3,input:[J],side:'up',gate:[43,0,4,1],other:ASH});
  await verifyBlocked(j,{room:ASH,x:14.5,feet:31,input:[D,J],side:'down',gate:[13,33,4,1],other:CLAY});
  await j.capture(info,'160-closed-Ash-return-cannot-be-opened-by-stamp-or-claims');
  expect((await j.save()).flags[PUBLIC]).not.toBe(1);
});

test('160 Ash: wrong live sample then real dry gray stamp, actual return advances only its local mark and offers the cord reading',async({page},info)=>{
  const j=await clayBoot(page,CLAY,{visited:clayKnown,abilities:[]});await j.boot();
  const initial=await j.save(),canonical=(await ashRead(page)).flags;
  // The old raw slot remains incomplete until the first earned local save.
  expect(initial.heartShards).toBeUndefined();
  const expectedInventory={...clayInventory(initial),heartShards:0};
  await clayFloorToAshRoof(j);await enterAsh(j);await ashToSamples(j);
  await j.walk(30.5,.22);await j.drive([J],5);await j.drive([U],1);
  expect(await ashRead(page)).toMatchObject({mark:0,rejected:0,ground:false});
  await j.drive([],46);
  const retry=await ashUp(j,30.5);
  expect(retry).toMatchObject({room:ASH,feet:11,...safeAsh,mark:0,toast:localWords.wrong});
  expect(retry.rejected).toBeGreaterThan(0);expect((await j.save()).flags[MARK]).toBeUndefined();
  await j.capture(info,'160-burnt-tie-actually-rejects-with-no-currency-or-flag');
  const stamp=await ashUp(j,40.5);
  expect(stamp).toMatchObject({room:ASH,feet:11,...safeAsh,mark:1,toast:localWords.marked});
  expect((await j.save()).flags).toEqual({...canonical,[MARK]:1});
  expect(clayInventory(await j.save())).toEqual(expectedInventory);
  await j.capture(info,'160-actual-gray-shard-seal-and-unchanged-coins');
  expect((await ashUp(j,40.5)).toast).toBe(localWords.saved);
  expect((await j.save()).flags[MARK]).toBe(1);
  await samplesToLowerAsh(j);await ashExit(j);
  expect((await j.save()).flags).toEqual({...canonical,[MARK]:2});
  await ashFallToWorkbench(j);
  const reading=await ashUp(j,52.5,11,20);
  expect(reading).toMatchObject({room:CLAY,feet:11,...safeAsh,mark:2,modal:true,ashSeparate:true,dyeMouth:true,previewDye:false});
  expect(reading.words).toMatch(localWords.cord);expect(reading.words).not.toMatch(localWords.hands);
  await j.capture(info,'160-real-return-unlocks-only-cord-gloss-without-prior-matrix');
  await j.boot();
  expect(await ashRead(page)).toMatchObject({room:CLAY,checkpoint:CLAY,...safeAsh,mark:2,modal:false});
  await clayFloorToAshRoof(j);await ashFallToWorkbench(j);
  expect((await ashUp(j,52.5,11,24)).words).toMatch(localWords.cord);
  expect((await j.save()).flags).toEqual({...canonical,[MARK]:2});
  expect(clayInventory(await j.save())).toEqual(expectedInventory);
});

test('160 Ash: archived first mark cannot forge an answered gloss; real stamped return recognizes the already-known two palms',async({page},info)=>{
  const j=await clayBoot(page,CLAY,{visited:ashKnown,abilities:[],flags:{[IMPRINT]:1,[MARK]:1}});await j.boot();
  await clayFloorToAshRoof(j);await ashFallToWorkbench(j);
  expect(await ashUp(j,52.5)).toMatchObject({room:CLAY,feet:11,...safeAsh,mark:1,modal:false,words:null});
  expect((await j.save()).flags[MARK]).toBe(1);
  await clayFloorToAshRoof(j);await enterAsh(j);
  expect(await ashRead(page)).toMatchObject({room:ASH,feet:31,...safeAsh,mark:1});
  expect((await j.save()).flags[MARK]).toBe(1);
  await j.walk(14.5,.21);await ashExit(j);await ashFallToWorkbench(j);
  const rich=await ashUp(j,52.5,11,22);
  expect(rich).toMatchObject({room:CLAY,mark:2,modal:true});
  expect(rich.words).toMatch(localWords.hands);expect(rich.words).not.toMatch(localWords.cord);
  expect((await j.save()).flags[IMPRINT]).toBe(1);
  await j.capture(info,'160-known-matrix-gives-meaningful-two-hands-reading-only-after-real-return');
});

test('160 Ash: proven old Ash visit restores dry with Public, but a stamped unvisited address does not grant a visit',async({page,browser,baseURL},info)=>{
  const j=await clayBoot(page,ASH,{visited:ashKnown,abilities:[],flags:{[MARK]:1}});await j.boot();
  expect(await ashRead(page)).toMatchObject({room:ASH,x:20.5,feet:31,...safeAsh,mark:1});
  await j.drive([],110);expect(await ashRead(page)).toMatchObject({room:ASH,x:20.5,feet:31,...safeAsh,mark:1});
  await j.capture(info,'160-old-proved-Ash-address-safe-with-no-kit');
  const context=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const other=await context.newPage(),bad=await clayBoot(other,ASH,{visited:clayKnown,abilities:[],flags:{[MARK]:1}});await bad.boot();
    const state=await ashRead(other);expect(state).toMatchObject({room:CLAY,mark:1,...safeAsh});
    expect(state.visited).not.toContain(ASH);
  }finally{await context.close();}
});

test.describe('160 trusted touch',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('160 Ash: actual trusted Jump through Clay roof, Up applies seal, held Down reverses Ash mouth',async({page},info)=>{
    await auditTouches(page);
    const j=await clayBoot(page,CLAY,{visited:clayKnown,abilities:[]});await j.boot();
    await clayFloorToAshRoof(j);
    await acceptedTouch(page,j,info,'160-trusted-Jump-through-the-real-Clay-roof','jump',async()=>{
      const body=await ashRead(page);return body.room===ASH&&body.ground&&body.feet===31;
    });
    await ashToSamples(j);await j.walk(40.5,.22);await j.stand(ASH,11);
    const t=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await t.stick(0,-43);await j.drive([],4);await t.mask(BIT.up);
    expect((await j.save()).flags[MARK]).toBe(1);
    await t.release(false,j.drive.bind(null,[]));
    const after=await audit();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect(after.trusted.pointerdown).toBeGreaterThan(before.trusted.pointerdown??0);
    await j.capture(info,'160-trusted-Up-on-the-dry-gray-sherd');
    await samplesToLowerAsh(j);
    await acceptedTouch(page,j,info,'160-trusted-held-Down-through-the-real-Ash-hatch','down',async()=>{
      const body=await ashRead(page);return body.room===CLAY&&body.ground&&body.feet===3;
    });
    expect((await j.save()).flags[MARK]).toBe(2);
    expect(await ashRead(page)).toMatchObject({room:CLAY,feet:3,...safeAsh,mark:2,abilities:[]});
  });
});
