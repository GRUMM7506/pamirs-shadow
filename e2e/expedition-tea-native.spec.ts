import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {verifyBlocked} from './fixtures/flume-native';
import {TRUE} from './fixtures/line-native';
import {D,J,U} from './fixtures/well-native';
import {bodySnapshot,CLOUD,HORN,TEA,THREADS,WEST,CALLED,MOUTHS,hornBoot,cloudToHorn,hornToCloud,stepAt,stepRead} from './fixtures/horn-native';
import {FREED,SERVED,TEA_FACE,hornRoof,hornToTea,teaUpper,teaDown,teaToHorn,hornFromRoof,teaStation,teaRead,waitTea,teaArchive} from './fixtures/tea-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(240_000);

test('172 Tea: native Cloud-to-Horn-to-Tea and back before any local service or extra skill',async({page},info)=>{
  const j=await hornBoot(page,CLOUD,{visited:[CLOUD],flags:{[WEST]:TRUE}});
  await j.boot();const before=await stepRead(page),anchor=await teaRead(page);
  await cloudToHorn(j);await hornRoof(j);
  expect((await stepRead(page,[],true)).preview).not.toBe(TEA);
  await hornToTea(j);await j.drive([],12);const arrival=await stepAt(j,TEA,31);
  expect(arrival.visits).toContain(TEA);expect(arrival.abilities).toEqual(['wall']);
  expect(bodySnapshot(arrival)).toEqual(bodySnapshot(before));
  await j.capture(info,'172-real-Tea-first-entry-dry-floor');
  await teaUpper(j);await teaStation(j,34.5);await j.capture(info,'172-actual-upper-windy-porch');
  expect(await teaRead(page)).toMatchObject({served:0,phase:'idle',saveId:anchor.saveId,maxHp:anchor.maxHp});
  const archive=await teaArchive(page);
  expect(archive.visited).toContain(TEA);
  await teaDown(j);await teaToHorn(j);await hornFromRoof(j);await hornToCloud(j);
  expect(bodySnapshot(await stepAt(j,CLOUD,11))).toEqual(bodySnapshot(before));
  await j.capture(info,'172-direct-return-to-old-Cloud');
  // The address here is from genuine visited history, not a forged traversal.
  await page.evaluate(save=>localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({...save,room:'a_tea'})),archive);
  await j.boot();await j.drive([],20);await stepAt(j,TEA,31);
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(before));
  expect((await teaRead(page)).saveId).toBe(anchor.saveId);
});
for(const missing of ['wall','west','string-west'] as const)test('172 Tea: both true seam colliders deny '+missing,async({page},info)=>{
  const j=await hornBoot(page,CLOUD,{visited:[CLOUD,HORN,TEA],
    abilities:missing==='wall'?['swim','double','dash','light','hook']:['wall','swim','double','dash','light','hook'],
    flags:{[WEST]:missing==='wall'?1:missing==='west'?0:'1' as unknown as number,'ab:wall':1,[CALLED]:1,[FREED]:1,[SERVED]:1}});
  await j.boot();
  await verifyBlocked(j,{room:HORN,x:44.5,feet:3,gate:MOUTHS.tea,side:'up',input:[J],other:TEA});
  await verifyBlocked(j,{room:TEA,x:14.5,feet:31,gate:TEA_FACE,side:'down',input:[D,J],other:HORN});
  await j.capture(info,'172-actual-shut-both-Tea-faces-'+missing);
});

test('172 Tea: actual hot, sill cooling, elapsed and collected, serve once; old paid Umed unchanged',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[CLOUD,HORN],flags:{[FREED]:1,[CALLED]:1,
    'lamb:trail':1,'lamb:salt':1,'lamb:fold':1,'lamb:orchard':1,'lamb:pasture':1,'lambs:reward':1}});
  await j.boot();await hornRoof(j);await hornToTea(j);await teaUpper(j);
  const prior=await stepRead(page),anchor=await teaRead(page);
  await teaStation(j,46.5);await j.drive([U],1);expect(await teaRead(page)).toMatchObject({phase:'idle',served:0});
  await teaStation(j,18.5);await j.drive([J],3);await j.drive([U],1);await j.drive([],45);
  expect(await teaRead(page)).toMatchObject({phase:'idle',served:0});
  await teaStation(j,18.5);await j.drive([U],14);expect(await teaRead(page)).toMatchObject({phase:'hot',served:0});
  await j.capture(info,'172-hot-piyala-at-kettle');
  await teaStation(j,46.5);await j.drive([U],1);expect(await teaRead(page)).toMatchObject({phase:'hot',served:0});
  await teaStation(j,34.5);await j.drive([U],1);const cooling=await teaRead(page);expect(cooling.phase).toBe('cooling');
  await j.drive([],40);const mid=await teaRead(page);expect(mid.phase).toBe('cooling');expect(mid.age).toBeGreaterThan(cooling.age??-1);
  expect(mid.served).toBe(0);await j.capture(info,'172-real-visible-steam-during-cooling');
  await j.drive([U],1);expect((await teaRead(page)).phase).toBe('cooling');
  // Actual pause menu ticks do not cool the vessel.
  await j.drive(['Escape'],1);await page.waitForFunction(()=>!!(window as unknown as {__game:{scene:{modal:unknown}}}).__game.scene.modal);
  const paused=await teaRead(page);await j.drive([],130);expect(await teaRead(page)).toMatchObject({phase:'cooling',age:paused.age,modal:true});
  await j.drive(['Escape'],1);await j.drive([],5);expect((await teaRead(page)).modal).toBe(false);
  // Holding Up across the ready threshold is not a separate pickup edge.
  await j.drive([U],150);expect((await teaRead(page)).phase).toBe('ready');
  await j.drive([],1);await waitTea(j,'ready');expect((await stepRead(page)).writes).toBe(prior.writes);
  await teaStation(j,34.5);await j.capture(info,'172-cooled-piyala-visible-on-sill');
  await j.drive([U],1);expect((await teaRead(page)).phase).toBe('cooled');
  await teaStation(j,46.5);await j.drive([U],1);expect(await teaRead(page)).toMatchObject({phase:'served',served:1});
  const end=await stepRead(page),actual=await teaRead(page);
  expect(bodySnapshot(end)).toEqual({...bodySnapshot(prior),flags:{...prior.flags,[SERVED]:1}});
  expect(end.writes).toBe(prior.writes+1);expect(actual.saveId).toBe(anchor.saveId);expect(actual.maxHp).toBe(anchor.maxHp);
  expect(actual.words).toMatch(/Marjona.*Bahrom.*Navruz/i);
  await teaStation(j,47.5);await j.drive([],8);await j.capture(info,'172-elder-full-family-memory');
  await j.drive([U],30);await j.drive([],4);await j.drive([U],1);
  expect((await stepRead(page)).writes).toBe(end.writes);
  await j.boot();await j.drive([],12);await stepAt(j,HORN,11);
  expect(await teaRead(page)).toMatchObject({phase:null,served:1,saveId:anchor.saveId});
  await hornRoof(j);await hornToTea(j);await j.drive([],8);
  expect(await teaRead(page)).toMatchObject({phase:'served',served:1});
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(end));
});

test('172 Tea: reload interrupts unfinished tea; neutral serving is optional and old short roster remains short',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[CLOUD,HORN],flags:{'lamb:trail':1,'lamb:salt':1,'lamb:fold':1,'lamb:orchard':1,'lamb:pasture':0}});
  await j.boot();await hornRoof(j);await hornToTea(j);await teaUpper(j);
  const before=await stepRead(page);
  await teaStation(j,18.5);await j.drive([U],1);await teaStation(j,34.5);await j.drive([U],1);
  expect((await teaRead(page)).phase).toBe('cooling');
  await j.boot();await j.drive([],12);await stepAt(j,HORN,11);
  expect(await teaRead(page)).toMatchObject({phase:null,served:0});
  await hornRoof(j);await hornToTea(j);await j.drive([],8);
  expect(await teaRead(page)).toMatchObject({phase:'idle',served:0});
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(before));
  await teaUpper(j);await teaStation(j,18.5);await j.drive([U],1);
  await teaStation(j,34.5);await j.drive([U],1);await waitTea(j,'ready');await teaStation(j,34.5);await j.drive([U],1);
  await teaStation(j,46.5);await j.drive([U],1);expect(await teaRead(page)).toMatchObject({phase:'served',served:1});
  expect((await teaRead(page)).words).not.toMatch(/Marjona.*Bahrom.*Navruz/i);
  const done=await stepRead(page);expect(bodySnapshot(done)).toEqual({...bodySnapshot(before),flags:{...before.flags,[SERVED]:1}});
  await teaStation(j,47.5);await j.drive([],8);await j.capture(info,'172-neutral-elder-thanks-no-old-reward');
  const archive=await j.save();
  // Archive compatibility: older optional receipts earned later reveal context, not another reward.
  await page.evaluate(({save,freed,called})=>localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({...save,room:'a_tea',flags:{...save.flags,[freed]:1,[called]:1}})),{save:archive,freed:FREED,called:CALLED});
  await j.boot();await j.drive([],8);await teaUpper(j);await teaStation(j,46.5);
  const resumed=await stepRead(page);await j.drive([U],1);expect((await teaRead(page)).words).toMatch(/Marjona.*Bahrom.*Navruz/i);
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(resumed));
  expect((await stepRead(page)).writes).toBe(resumed.writes);
});

test('172 Tea: stale unvisited address never creates visit; West-only legal Horn still continues low',async({page})=>{
  const j=await hornBoot(page,TEA,{saveId:HORN,visited:[HORN,THREADS],abilities:[],flags:{[WEST]:TRUE}});
  await j.boot();const s=await stepAt(j,HORN,81);
  expect(s.visits).not.toContain(TEA);expect(s.abilities).toEqual([]);expect(s.flags[SERVED]??0).toBe(0);
});

test('172 Tea: owned heavy boots damp native wind, ordinary ascent and return still work',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[HORN],amulets:['anchor'],equipped:['anchor']});
  await j.boot();await hornRoof(j);expect((await teaRead(page)).wind).toBe(0);
  await hornToTea(j);await teaUpper(j);await teaStation(j,34.5);
  expect(Math.abs((await teaRead(page)).wind)).toBeLessThan(.05);
  await j.capture(info,'172-native-damped-wind-with-owned-boots');
  await teaDown(j);await teaToHorn(j);await hornFromRoof(j);
  expect((await stepAt(j,HORN,11)).abilities).toEqual(['wall']);
});
