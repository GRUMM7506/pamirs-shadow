import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {verifyBlocked} from './fixtures/flume-native';
import {isApparentCollision} from './fixtures/salt-step-native';
import {TRUE,riseLine,dropLine} from './fixtures/line-native';
import {D,J,L,R,U} from './fixtures/well-native';
import {bodySnapshot,CLOUD,HORN,ROCK,SATCHEL,SHEARS,STEP,WEST,stepAt,stepRead,MOUTHS,TEA,THREADS,hornBoot,cloudToHorn,hornToCloud,descendHornUpper,lowerHornFromTurn,riseHornLower,riseHornUpper,threadsRoof,threadsFromRoof,hornToThreads,threadsToHorn,CALLED,THREADS_ENTERED,calls,lowerCall,upperCall,waitCall} from './fixtures/horn-native';
import {enterCloud} from './fixtures/cloud-native';
import {HISTORIC_KIT} from './fixtures/cloud-native';
import {toStation} from './fixtures/shears-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(240_000);

test('171 Horn: genuine old Shears, Cloud, new Horn and back before local call',async({page},info)=>{
  const j=await hornBoot(page,SHEARS,{visited:[ROCK,STEP,SATCHEL,SHEARS],flags:{[WEST]:TRUE}});
  await j.boot();
  await toStation(j);
  await j.walk(114.5,.23);await enterCloud(j);
  const before=await stepRead(page);
  expect(before.visits).not.toContain(HORN);
  await cloudToHorn(j);await j.drive([],25);
  const entered=await stepAt(j,HORN,11);
  expect(entered.visits).toContain(HORN);
  expect(bodySnapshot(entered)).toEqual(bodySnapshot(before));
  await j.capture(info,'171-genuine-first-Horn-arrival-with-Wall-only');
  await descendHornUpper(j);
  await lowerHornFromTurn(j);await j.capture(info,'171-true-dry-Horn-lower-bend');
  expect((await calls(page)).called).toBe(0);
  await hornToThreads(j);
  await threadsFromRoof(j);await j.drive([],40);await j.capture(info,'171-real-Threads-dry-loft-return');
  expect((await j.save()).flags[THREADS_ENTERED]).toBe(1);
  await threadsRoof(j);await threadsToHorn(j);
  await riseHornLower(j);await riseHornUpper(j);
  await hornToCloud(j);await j.drive([],25);
  const after=await stepAt(j,CLOUD,11);
  expect(bodySnapshot(after)).toEqual({...bodySnapshot(before),flags:{...before.flags,[THREADS_ENTERED]:1}});
  await j.capture(info,'171-real-return-to-Cloud-before-local-call');
});
for(const missing of ['wall','west','string-west'] as const)test('171 Horn: both native Cloud pair colliders deny '+missing,async({page},info)=>{
  const j=await hornBoot(page,SHEARS,{visited:[ROCK,STEP,SATCHEL,SHEARS,CLOUD,HORN],
    abilities:missing==='wall'?['swim','double','dash','light','hook']:['wall','swim','double','dash','light','hook'],
    flags:{[WEST]:missing==='wall'?1:missing==='west'?0:'1' as unknown as number,'ab:wall':1,'a_shears_settled':1,'boss:khurshed':1}});
  await j.boot();
  await verifyBlocked(j,{room:CLOUD,x:145.5,feet:11,gate:MOUTHS.cloud,side:'right',input:[R],other:HORN});
  await verifyBlocked(j,{room:HORN,x:4.5,feet:11,gate:MOUTHS.hornCloud,side:'left',input:[L],other:CLOUD});
  await j.capture(info,'171-actual-shut-Horn-Cloud-'+missing);
});
test('171 Horn: built Tea roof is raw open but actual stone without owned Wall',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[CLOUD,HORN],abilities:['double','dash','pogo','swim','hook','light'],flags:{[WEST]:TRUE,'boss:khurshed':1}});
  await j.boot();
  await verifyBlocked(j,{room:HORN,x:44.5,feet:3,gate:MOUTHS.tea,side:'up',input:[J],other:TEA});
  const s=await stepRead(page,[MOUTHS.tea],true);
  expect(s.room).toBe(HORN);expect(s.tiles).toEqual([Array(4).fill(T.EMPTY)]);
  for(let x=43;x<=46;x++)expect(await isApparentCollision(page,[x,0,1,1])).toBe(true);
  expect(s.visits).not.toContain(TEA);expect(s.preview).not.toBe(TEA);
  await j.capture(info,'171-built-Tea-stays-closed-without-Wall');
});

test('171 Horn: West-only archive reaches real Threads and comes back without Wall, old chain or call',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[HORN],abilities:[],flags:{[WEST]:TRUE,'design:lift':0}});
  await j.boot();const start=await stepAt(j,HORN,81);
  expect(start.x).toBeCloseTo(50.5,1);expect(start.abilities).toEqual([]);
  expect(start.flags[THREADS_ENTERED]??0).toBe(0);
  await hornToThreads(j);await threadsFromRoof(j);
  const earned=await j.save();
  expect(earned.flags[THREADS_ENTERED]).toBe(1);
  expect(earned.visited).toEqual(expect.arrayContaining([THREADS,HORN]));
  expect(earned.flags['design:lift']).toBe(0);
  expect(earned.flags[CALLED]??0).toBe(0);
  await j.capture(info,'171-no-Wall-old-chain-independent-Threads');
  await threadsRoof(j);await threadsToHorn(j);
  const end=await stepAt(j,HORN,81);
  expect(bodySnapshot(end)).toEqual({...bodySnapshot(start),flags:{...start.flags,[THREADS_ENTERED]:1}});
  // This second boot is an archive-address test, using the actual earned snapshot,
  // not a manufactured receipt or supposed physical traversal.
  await page.evaluate(save=>localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({...save,room:'l_threads'})),earned);
  await j.boot();await j.drive([],24);
  const restored=await stepAt(j,THREADS,11);
  expect(restored.x).toBeCloseTo(100.5,1);
  expect(bodySnapshot(restored)).toEqual(bodySnapshot(end));
  await j.capture(info,'171-actual-earned-Threads-history-restores-safe-loft');
});

test('171 Horn: old legitimate Threads history keeps its original dry start without new receipt',async({page},info)=>{
  const j=await hornBoot(page,THREADS,{visited:[THREADS,'l_spur','l_weight'],abilities:HISTORIC_KIT});
  await j.boot();await j.drive([],24);
  const s=await stepAt(j,THREADS,11);
  expect(s.x).toBeCloseTo(8.5,1);expect(s.flags[THREADS_ENTERED]??0).toBe(0);
  expect(s.visits).not.toContain(HORN);
  await j.capture(info,'171-old-Threads-address-preserved');
});

for(const west of [0,'1'] as const)test('171 Horn: real vertical Threads pair stays blocked on false/malformed West '+west,async({page},info)=>{
  const j=await hornBoot(page,SHEARS,{visited:[HORN,THREADS],abilities:['wall','double','swim','light'],flags:{[WEST]:west as number,[CALLED]:1}});
  await j.boot();
  await verifyBlocked(j,{room:HORN,x:44.5,feet:81,gate:MOUTHS.hornThreads,side:'down',input:[D,J],other:THREADS});
  await j.drive([],6);await riseLine(j,HORN,81);
  await verifyBlocked(j,{room:THREADS,x:104.5,feet:3,gate:MOUTHS.threads,side:'up',input:[J],other:HORN});
  await j.drive([],6);await dropLine(j,THREADS,6);
  await j.capture(info,'171-blocked-Threads-roof-has-ordinary-retry-'+west);
});

test('171 Horn: two real calls differ, true grounded lower signal moves local lamb before one durable receipt',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[CLOUD,HORN],flags:{
    'lamb:trail':1,'lamb:salt':1,'lamb:fold':1,'lamb:orchard':1,'lamb:pasture':0,
  }});
  await j.boot();const before=await stepRead(page);
  await descendHornUpper(j,38);
  await j.walk(81.5,.22);await j.drive([],12);await stepAt(j,HORN,38);
  await j.drive([U],1);
  const top=await upperCall(page);
  expect(top).toMatchObject({phase:'calling',arrived:false});
  expect(top.span).toBeGreaterThan(0);expect(top.span).toBeLessThanOrEqual(64);
  expect((await calls(page)).words).toMatch(/rock muffles the call/);
  await j.drive([],Math.min(8,Math.floor(top.span/4)));
  await j.capture(info,'171-upper-real-muted-short-call');
  await waitCall(j,async()=>(await upperCall(page)).phase==='idle');
  expect((await calls(page)).called).toBe(0);
  expect((await stepRead(page)).writes).toBe(before.writes);
  await j.walk(74.5,.22);
  for(const f of [41,43,45])await dropLine(j,HORN,f);
  await j.walk(53.5,.22);await j.drive([],12);await stepAt(j,HORN,45);
  await j.drive([J],3);await j.drive([U],1);await j.drive([],35);
  expect((await lowerCall(page)).phase).toBe('idle');expect((await calls(page)).called).toBe(0);
  await stepAt(j,HORN,45);
  await j.drive([U],1);
  const low=await lowerCall(page);
  expect(low).toMatchObject({phase:'calling',arrived:true});
  expect(low.span).toBeGreaterThan(top.span);
  expect((await calls(page)).words).toMatch(/call carries along the trail/);
  await j.drive([],10);await j.capture(info,'171-grounded-lower-visible-long-call');
  await waitCall(j,async()=>(await lowerCall(page)).phase==='moving');
  const mid=await lowerCall(page);expect(mid.lamb).toBeLessThan(70.5);
  expect((await calls(page)).called).toBe(0);
  expect((await stepRead(page)).writes).toBe(before.writes);
  await waitCall(j,async()=>(await calls(page)).called===1,140);
  expect(await lowerCall(page)).toMatchObject({phase:'idle',lamb:70.5});
  expect((await calls(page)).generic).toBe(0);
  const done=await stepAt(j,HORN,45);
  expect(bodySnapshot(done)).toEqual({...bodySnapshot(before),flags:{...before.flags,[CALLED]:1}});
  expect(done.writes).toBe(before.writes+1);
  expect((await j.save()).flags[CALLED]).toBe(1);
  await j.walk(67.5,.24);await j.capture(info,'171-actual-lamb-arrived-in-pen');
  await j.boot();expect(await lowerCall(page)).toMatchObject({phase:'idle',lamb:70.5});
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(done));
});

test('171 Horn: old paid lamb slot, held call then actual reload before arrival leaves prior rewards untouched',async({page},info)=>{
  const j=await hornBoot(page,HORN,{visited:[HORN],abilities:[],flags:{
    'lamb:trail':1,'lamb:salt':1,'lamb:fold':1,'lamb:orchard':1,'lamb:pasture':1,'lambs:reward':1,
  }});
  await j.boot();
  await riseHornLower(j);
  await j.walk(53.5,.23);await j.drive([],12);
  const before=await stepAt(j,HORN,45);
  // At a distinct real point, Up has no source to call.
  await j.walk(61.5,.23);await j.drive([U],20);await j.drive([],4);
  expect(await lowerCall(page)).toMatchObject({phase:'idle',lamb:62.5});
  await j.walk(53.5,.23);await j.drive([],12);await j.drive([U],14);
  expect(await lowerCall(page)).toMatchObject({phase:'calling',arrived:true});
  expect((await calls(page)).called).toBe(0);
  await j.boot();expect(await lowerCall(page)).toMatchObject({phase:'idle',lamb:62.5});
  expect((await calls(page)).called).toBe(0);
  expect(bodySnapshot(await stepRead(page))).toEqual(bodySnapshot(before));
  await riseHornLower(j);await j.walk(53.5,.22);await j.drive([],12);await j.drive([U],1);
  await waitCall(j,async()=>(await calls(page)).called===1,160);
  const done=await stepRead(page);
  expect(bodySnapshot(done)).toEqual({...bodySnapshot(before),flags:{...before.flags,[CALLED]:1}});
  const savedWrites=done.writes;
  await j.drive([U],30);await j.drive([],4);
  expect((await stepRead(page)).writes).toBe(savedWrites);
  await j.capture(info,'171-paid-old-roster-unchanged-local-success');
});

test('171 Horn: stale unvisited address with old West cannot fabricate new receipt or visit',async({page})=>{
  const j=await hornBoot(page,HORN,{saveId:CLOUD,visited:[SHEARS,CLOUD]});
  await j.boot();
  const s=await stepAt(j,CLOUD,28);
  expect(s.visits).not.toContain(HORN);expect(s.flags[THREADS_ENTERED]??0).toBe(0);
  expect(s.flags[CALLED]??0).toBe(0);
});

for(const malformed of [true,'1',2,-1] as const)test('171 Horn: malformed arrival receipt '+typeof malformed+':'+malformed+' cannot redirect a legal old Threads slot',async({page})=>{
  const j=await hornBoot(page,THREADS,{visited:[HORN,THREADS,'l_spur','l_weight'],abilities:HISTORIC_KIT,
    flags:{[THREADS_ENTERED]:malformed as unknown as number}});
  await j.boot();await j.drive([],24);
  const s=await stepAt(j,THREADS,11);
  expect(s.x).toBeCloseTo(8.5,1);
  expect(s.abilities).toEqual(HISTORIC_KIT);
});
