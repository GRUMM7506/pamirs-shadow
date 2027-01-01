import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {verifyBlocked} from './fixtures/flume-native';
import {D,J,L,R,U} from './fixtures/well-native';
import {TRUE} from './fixtures/line-native';
import {isApparentCollision} from './fixtures/salt-step-native';
import {crown,net,threads,west} from './fixtures/rigger-native';
import {BIRD,CHIME,HORN,BEACH,WHEEL,MILL,RECEIPT,FACES,at,beachFromRoof,beachRoof,beachToHorn,birdArchive,birdToHorn,bootRigger,cycleAt,echoRead,hornLower,hornRiseLower,hornToBeach,hornToBird,hornToWheel,hornTraverse,hornUpper,hornUpperBack,inventory,missHornGap,readRigger,removeOldWestProof,wheelCageShelf,wheelDropOldDock,wheelToHorn} from './fixtures/lake-horn-native';
quietPassages();

test.use({serviceWorkers:'block'});test.setTimeout(240_000);
const historic=['swim','double'] as const;
const history=[threads,crown,BEACH];

test('174 Lake Horn: lawful old Beach, all three native reciprocal faces and return before any echo',async({page},info)=>{
  const j=await bootRigger(page,{room:BEACH,saveId:BEACH,visited:history,abilities:[...historic],flags:{[net]:TRUE,[MILL]:0}});
  await j.boot();await at(j,BEACH,45);const original=await echoRead(page);
  await beachRoof(j);await beachToHorn(j);await j.drive([],20);await at(j,HORN,48);await j.capture(info,'174-actual-Beach-roof-Horn-arrival');
  await page.setViewportSize({width:960,height:720});await j.drive([],10);await j.capture(info,'174-Horn-bottom-Beach-preview-720');await page.setViewportSize({width:960,height:540});await j.drive([],10);
  await hornRiseLower(j);await hornToBird(j);await j.drive([],18);await at(j,BIRD,11);await j.capture(info,'174-actual-Horn-to-Bird-side');
  await birdToHorn(j);await j.drive([],20);await at(j,HORN,28);await j.capture(info,'174-actual-Bird-to-Horn-side');await page.setViewportSize({width:960,height:720});await j.drive([],10);await j.capture(info,'174-Bird-to-Horn-side-720');await page.setViewportSize({width:960,height:540});await j.drive([],10);
  await hornUpper(j);await missHornGap(j);await j.capture(info,'174-dry-catch-retry-after-actual-missed-gap');await hornTraverse(j);await j.walk(152.5,.23);await j.drive([],10);await at(j,HORN,11);
  expect((await echoRead(page,true)).chime).toEqual(Array(4).fill(T.EMPTY));
  for(const x of [13,14,15,16])expect(await isApparentCollision(page,[x,17,1,1])).toBe(false);
  expect((await echoRead(page)).visited).not.toContain(CHIME);
  await hornToWheel(j);await j.drive([],18);await at(j,WHEEL,28);await j.capture(info,'174-actual-Horn-to-Wheel-shelf-540');
  await page.setViewportSize({width:960,height:720});await j.drive([],10);await j.capture(info,'174-Wheel-shelf-Horn-preview-720');await page.setViewportSize({width:960,height:540});await j.drive([],10);
  expect((await echoRead(page)).flags[RECEIPT]??0).toBe(0); // legal legacy Wheel remains eligible
  await wheelToHorn(j);await j.drive([],18);await at(j,HORN,11);await j.capture(info,'174-actual-Wheel-to-Horn-roof');
  await hornTraverse(j,false);await hornUpperBack(j);await hornLower(j);await hornToBeach(j);await j.drive([],18);
  await j.capture(info,'174-actual-Horn-to-Beach-roof');await beachFromRoof(j);
  expect(inventory(await echoRead(page))).toEqual(inventory(original));
  expect((await echoRead(page)).visited).toEqual(expect.arrayContaining([BEACH,HORN,BIRD,WHEEL]));
});

for(const bad of [0,'1'] as const)test('174 Lake Horn: six physical faces deny false or malformed Net '+bad,async({page},info)=>{
  const j=await bootRigger(page,{visited:[...history,HORN,BIRD,WHEEL],abilities:['swim','double','dash','wall','hook'],flags:{[net]:bad as number,[MILL]:1,[RECEIPT]:1}});
  await j.boot();
  await verifyBlocked(j,{room:BEACH,x:14.5,feet:3,gate:FACES.beach,side:'up',input:[J],other:HORN});
  await verifyBlocked(j,{room:HORN,x:14.5,feet:48,gate:FACES.hornBeach,side:'down',input:[D,J],other:BEACH});
  await verifyBlocked(j,{room:BIRD,x:84.5,feet:11,gate:FACES.bird,side:'right',input:[R],other:HORN});
  await verifyBlocked(j,{room:HORN,x:4.5,feet:28,gate:FACES.hornBird,side:'left',input:[L],other:BIRD});
  await verifyBlocked(j,{room:HORN,x:175.5,feet:11,gate:FACES.hornWheel,side:'right',input:[R],other:WHEEL});
  await verifyBlocked(j,{room:WHEEL,x:4.5,feet:28,gate:FACES.wheel,side:'left',input:[L],other:HORN});
  await j.capture(info,'174-actual-six-closed-Net-faces-'+bad);
});

test('174 Lake Horn: old lower Wheel Continue and real timed cage reaches new shelf, returns old dock without Mill',async({page},info)=>{
  const j=await bootRigger(page,{room:WHEEL,saveId:WHEEL,visited:[...history,WHEEL],abilities:[...historic],flags:{[net]:1,[MILL]:0}});
  await j.boot();const start=await at(j,WHEEL,130);expect(start.x).toBeCloseTo(5.5,1);
  const before=await echoRead(page);await wheelCageShelf(j);await j.capture(info,'174-original-cage-real-timed-shelf');
  await wheelToHorn(j);await at(j,HORN,11);await hornToWheel(j);await at(j,WHEEL,28);
  await wheelDropOldDock(j);await j.capture(info,'174-actual-return-old-lower-dock');
  expect(inventory(await echoRead(page))).toEqual(inventory(before));expect((await echoRead(page)).flags[RECEIPT]??0).toBe(0);
  await j.boot();await at(j,WHEEL,130);expect((await readRigger(page)).x).toBeCloseTo(5.5,1);
});

test('174 Lake Horn: true directed arrival writes exceptional Wheel receipt only, imported legal shelf and malformed fallback',async({page},info)=>{
  const j=await bootRigger(page,{room:BEACH,saveId:BEACH,visited:history,abilities:[...historic],flags:{[net]:2,[MILL]:0}});
  await j.boot();await beachRoof(j);await beachToHorn(j);await hornRiseLower(j);await hornUpper(j);await hornTraverse(j);
  // Controlled imported upstream deficiency after actual lawful entry, then genuine directed seam earns the receipt.
  await removeOldWestProof(page);const before=await echoRead(page);expect(before.flags[west]).toBe(0);expect(before.flags[RECEIPT]??0).toBe(0);
  await hornToWheel(j);await at(j,WHEEL,28);const arrived=await echoRead(page);
  expect(inventory(arrived)).toEqual({...inventory(before),flags:{...before.flags,[RECEIPT]:1}});expect((await j.save()).flags[RECEIPT]).toBe(1);
  const archive=await birdArchive(page);expect(archive.visited).toEqual(expect.arrayContaining([HORN,WHEEL]));
  await j.capture(info,'174-true-directed-exceptional-shelf-arrival');
  await page.evaluate(save=>localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({...save,room:'l_wheel'})),archive);
  await j.boot();await at(j,WHEEL,28);expect((await readRigger(page)).x).toBeCloseTo(4.5,1);
  await wheelToHorn(j);await hornToWheel(j);await at(j,WHEEL,28);
  for(const invalid of [true,'1',2,-1]){
    await page.evaluate(({save,invalid,key})=>localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({...save,room:'l_wheel',flags:{...save.flags,[key]:invalid}})),{save:archive,invalid,key:RECEIPT});
    await j.boot();await j.drive([],12);expect((await readRigger(page)).room).not.toBe(WHEEL);
  }
});

test('174 Lake Horn: native vane early refusal, late interrupted echo, complete round trip, no durable progression',async({page},info)=>{
  const j=await bootRigger(page,{room:BEACH,saveId:BEACH,visited:history,abilities:[...historic],flags:{[net]:1,[MILL]:0}});
  await j.boot();await beachRoof(j);await beachToHorn(j);await hornRiseLower(j);await hornUpper(j);await hornTraverse(j);
  await j.walk(152.5,.23);await j.drive([],10);await at(j,HORN,11);const before=await echoRead(page),saved=await j.save();
  await cycleAt(j,60);await j.drive([U],1);expect((await echoRead(page)).actor?.phase).toBe('idle');expect((await echoRead(page)).words).toMatch(/vane interrupts/);
  await j.capture(info,'174-moving-vane-refuses-early-call');
  await cycleAt(j,179);await j.drive([U],1);expect((await echoRead(page)).actor?.phase).toBe('outward');
  await j.drive([],20);expect((await echoRead(page)).actor).toMatchObject({phase:'idle',reflected:false});expect((await echoRead(page)).words).toMatch(/echo was cut short/);
  await j.capture(info,'174-native-late-call-interrupted-by-real-cycle');
  await cycleAt(j,121);await j.drive([U],1);expect((await echoRead(page)).actor?.phase).toBe('outward');
  await j.drive([],10);expect((await echoRead(page)).actor?.travelled).toBeGreaterThan(0);await j.capture(info,'174-real-outward-copper-pulse');
  await j.drive(['Escape'],1);await page.waitForFunction(()=>!!(window as unknown as {__game:{scene:{modal:unknown}}}).__game.scene.modal);
  const paused=await echoRead(page);await j.drive([],90);expect((await echoRead(page)).actor).toEqual(paused.actor);
  await j.drive(['Escape'],1);await j.drive([],5);expect((await echoRead(page)).modal).toBe(false);
  await j.drive([],12);expect((await echoRead(page)).actor).toMatchObject({phase:'returning',reflected:true});await j.capture(info,'174-real-reflected-pulse');
  await j.drive([],25);expect((await echoRead(page)).actor).toMatchObject({phase:'complete',reflected:true});expect((await echoRead(page)).words).toMatch(/The echo returned/);
  await j.capture(info,'174-readable-complete-echo-no-key');
  await cycleAt(j,121);await j.drive([U],60);expect((await echoRead(page)).actor?.phase).toBe('complete');
  expect(inventory(await echoRead(page))).toEqual(inventory(before));expect(await j.save()).toEqual(saved);
  await hornToWheel(j);await wheelToHorn(j);await j.drive([],18);expect((await echoRead(page)).actor).toMatchObject({phase:'idle',reflected:false});
});
