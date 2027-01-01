import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {verifyBlocked} from './fixtures/flume-native';
import {isApparentCollision} from './fixtures/salt-step-native';
import {D,J,L,R,U} from './fixtures/well-native';
import {
  bodySnapshot,CLOUD,GAUGE,HISTORIC_KIT,ROCK,SATCHEL,SHEARS,SHEARS_MOUTHS,SPUR,STEP,STEP_KIT,WEST,WHEEL,
  quietUntil,satchelWholeAscent,SETTLED,shearsBoot,shearsRead,shearsReturn,stepAt,stepRead,toStation,
} from './fixtures/shears-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(200_000);

for(const missing of ['west','wall'] as const)test('169 Shears: native both sides deny missing '+missing+' proof despite fabricated flag or old local actions',async({page},info)=>{
  const j=await shearsBoot(page,SATCHEL,{
    abilities:missing==='wall'?['swim','double']:HISTORIC_KIT,visited:[GAUGE,ROCK,SPUR,STEP,SATCHEL,SHEARS],
    flags:{[WEST]:missing==='west'?'1' as unknown as number:1,'ab:wall':1,a_satchel_freed:1,a_shears_settled:1,
      'lambs:reward':1,'boss:khurshed':1},
  });
  await j.boot();
  // Negatives only: closed side probes don't substitute for real positive travel.
  await verifyBlocked(j,{room:SATCHEL,x:164.5,feet:4,gate:SHEARS_MOUTHS.satchel,side:'up',input:[J],other:SHEARS});
  await j.capture(info,'169-closed-real-Satchel-roof-without-'+missing);
  await verifyBlocked(j,{room:SHEARS,x:14.5,feet:14,gate:SHEARS_MOUTHS.shears,side:'down',input:[D,J],other:SATCHEL});
  const s=await stepRead(page,[SHEARS_MOUTHS.shears],true);
  expect(s.tiles).toEqual([Array(4).fill(T.EMPTY)]);
  expect(s.preview).not.toBe(SATCHEL);
  expect(s.flags.a_shears_settled).toBe(1);
  await j.capture(info,'169-closed-real-Shears-floor-without-'+missing);
});

test('169 Shears: raw archived address without known real visit falls back to its legitimate previously recorded Satchel',async({page},info)=>{
  const j=await shearsBoot(page,SHEARS,{saveId:SATCHEL,visited:[GAUGE,ROCK,SPUR,STEP,SATCHEL],flags:{a_shears_settled:1}});
  await j.boot();
  expect(await stepAt(j,SATCHEL,79)).toMatchObject({abilities:STEP_KIT});
  expect((await stepRead(page)).visits).not.toContain(SHEARS);
  await j.capture(info,'169-stale-unvisited-Shears-recovers-to-dry-Satchel');
});

test('169 Shears: Cloud remains strictly guarded without Wall, Nomad Wheel now independently accepts West',async({page},info)=>{
  const j=await shearsBoot(page,SHEARS,{visited:[GAUGE,ROCK,STEP,SATCHEL,SHEARS],saveId:SATCHEL,
    abilities:['double','dash','swim','pogo','light','hook'],flags:{[WEST]:1,'ab:wall':1,'boss:khurshed':1,a_shears_settled:1}});
  await j.boot();
  await verifyBlocked(j,{room:SHEARS,x:114.5,feet:11,gate:SHEARS_MOUTHS.cloud,side:'right',input:[R],other:CLOUD});
  const s=await stepRead(page,[SHEARS_MOUTHS.cloud,SHEARS_MOUTHS.wheel],true);
  expect(s.tiles).toEqual([Array(5).fill(T.EMPTY),Array(4).fill(T.EMPTY)]);
  expect(s.gates).toContainEqual(expect.objectContaining({flag:WEST,x:103,y:50,w:4,h:1,closed:false}));
  for(const x of [103,104,105,106])expect(await isApparentCollision(page,[x,50,1,1])).toBe(false);
  expect(s.visits).not.toContain(CLOUD);expect(s.visits).not.toContain(WHEEL);
  expect([CLOUD,WHEEL]).not.toContain(s.preview);
  await j.capture(info,'169-old-Cloud-shutter-real-and-new-West-only-Wheel');
});

test('169 Shears: complete real first old Step → Satchel → tall owned spine → Shears → Step before any rhythm or bag repair',async({page},info)=>{
  const {upperStep,crossIntoSatchel,returnToStep,stepFromUpper}=await import('./fixtures/satchel-native');
  const j=await shearsBoot(page,STEP,{visited:[GAUGE,ROCK,SPUR,STEP]});
  await j.boot();const original=await stepAt(j,STEP,45);
  await upperStep(j);await crossIntoSatchel(j);
  const entered=await satchelWholeAscent(j,name=>j.capture(info,name));
  expect(entered.visits).toContain(SHEARS);expect(entered.abilities).toEqual(['wall']);
  await j.capture(info,'169-real-Shears-arrival-before-rhythm');
  await toStation(j);
  await j.capture(info,'169-station-before-any-local-task');
  await shearsReturn(j);await returnToStep(j);await stepFromUpper(j);
  expect(bodySnapshot(await stepAt(j,STEP,45))).toEqual(bodySnapshot(original));
  await j.capture(info,'169-exact-old-Step-return-before-local-task');
});

test('169 Shears: an actual visited Satchel lower archive with old positive West does not need bag delivery and returns with Wall alone',async({page},info)=>{
  const j=await shearsBoot(page,SATCHEL,{flags:{[WEST]:true as unknown as number,a_satchel_freed:1}});
  await j.boot();const original=await stepAt(j,SATCHEL,79);
  await satchelWholeAscent(j);await toStation(j);
  const result=await shearsReturn(j);
  expect(result.abilities).toEqual(['wall']);expect(result.flags.a_satchel_freed).toBe(1);
  expect(bodySnapshot(result)).toEqual(bodySnapshot(original));
  await j.capture(info,'169-wall-only-whole-safe-return-to-lower-Satchel');
});

test('169 Shears: muted two-beat rhythm rejects early, late, held and interrupted attempts; true animal motion before one receipt',async({page},info)=>{
  const j=await shearsBoot(page,SHEARS,{visited:[STEP,SATCHEL,SHEARS],flags:{
    'lamb:trail':1,'lamb:pasture':1,'lamb:salt':1,'lamb:fold':1,'lamb:orchard':0,'lambs:reward':0,
  }},'en');await j.boot();await toStation(j);
  const before=await stepAt(j,SHEARS,11),old=bodySnapshot(before);
  const idle=()=>shearsRead(page);
  expect(await idle()).toMatchObject({phase:'idle',flag:0,flock:[52.5,57.5,63.5],genericSheep:[]});
  const press=async()=>j.drive([U],1);
  const noWrite=async()=>{
    expect(await idle()).toMatchObject({phase:'idle',flag:0,flock:[52.5,57.5,63.5]});
    expect((await stepRead(page)).writes).toBe(before.writes);
  };
  await press();await j.drive([],5);await press();await j.drive([],3);await noWrite(); // early
  await press();await j.drive([],28);await noWrite(); // late
  await j.drive([U],11);await j.drive([],2);await noWrite(); // held
  await press();await j.drive([L],25);await j.drive([],8);await noWrite(); // leave marked station
  await j.walk(43.5,.23);await j.drive([],10);
  await press();await quietUntil(j,async()=>((await idle()).age??0)>=17,30);
  await press();await j.drive([],7);await press();await j.drive([],4);await noWrite(); // false third
  await press();
  expect(await idle()).toMatchObject({phase:'first',flag:0});
  await j.capture(info,'169-muted-first-click-jaws-closed');
  await quietUntil(j,async()=>((await idle()).age??0)>=17,30);
  await j.capture(info,'169-muted-visible-second-beat-ready');
  await press();await j.drive([],10);
  expect(await idle()).toMatchObject({phase:'pause',flag:0,flock:[52.5,57.5,63.5]});
  await j.capture(info,'169-muted-second-click-cloth-down');
  await quietUntil(j,async()=>(await idle()).phase==='moving',75);
  await j.drive([],14);
  const moving=await idle();
  expect(moving).toMatchObject({phase:'moving',flag:0});
  expect(moving.flock[0]).toBeGreaterThan(52.5);expect(moving.flock[0]).toBeLessThan(75.5);
  expect((await stepRead(page)).writes).toBe(before.writes);
  await j.capture(info,'169-flock-actually-walking-no-early-award');
  await j.walk(72.5,.25);await quietUntil(j,async()=>(await idle()).flag===1,240);
  const after=await stepAt(j,SHEARS,11),final=await idle();
  expect(final).toMatchObject({phase:'idle',flag:1,flock:[75.5,78.5,81.5],genericSheep:[]});
  expect(after.writes).toBe(before.writes+1);
  expect(bodySnapshot(after)).toEqual({...old,flags:{...old.flags,[SETTLED]:1}});
  expect((await j.save()).flags[SETTLED]).toBe(1);
  await j.capture(info,'169-all-three-really-arrived-pen-no-lamb-or-coin-payout');
  await j.boot();const restored=await idle();
  expect(restored).toMatchObject({room:SHEARS,phase:'idle',flag:1,flock:[75.5,78.5,81.5]});
  await toStation(j);const readBefore=await stepRead(page);await press();await j.drive([],18);
  expect((await idle()).words).toMatch(/room to stand/i);
  expect((await stepRead(page)).writes).toBe(readBefore.writes);
});

test('169 Shears: reloading before the flock arrives resets the transient ritual; an old paid lamb slot is unaffected',async({page},info)=>{
  const j=await shearsBoot(page,SHEARS,{visited:[STEP,SATCHEL,SHEARS],flags:{
    'lamb:trail':1,'lamb:pasture':1,'lamb:salt':1,'lamb:fold':1,'lamb:orchard':1,'lambs:reward':1,a_satchel_freed:1,
  }});await j.boot();await toStation(j);
  const old=await stepRead(page),snapshot=bodySnapshot(old);
  await j.drive([U],1);await quietUntil(j,async()=>((await shearsRead(page)).age??0)>=17,30);
  await j.drive([U],1);
  await quietUntil(j,async()=>(await shearsRead(page)).phase==='moving',75);
  await j.drive([],13);
  expect(await shearsRead(page)).toMatchObject({phase:'moving',flag:0});
  expect((await stepRead(page)).writes).toBe(old.writes);
  await j.boot();expect(await shearsRead(page)).toMatchObject({room:SHEARS,phase:'idle',flag:0,flock:[52.5,57.5,63.5]});
  expect(bodySnapshot(await stepRead(page))).toEqual(snapshot);
  await toStation(j);
  await j.drive([U],1);await quietUntil(j,async()=>((await shearsRead(page)).age??0)>=17,30);
  await j.drive([U],1);
  await quietUntil(j,async()=>(await shearsRead(page)).flag===1,260);
  expect(bodySnapshot(await stepAt(j,SHEARS,11))).toEqual({...snapshot,flags:{...snapshot.flags,[SETTLED]:1}});
  await j.capture(info,'169-actual-paid-old-Umed-receipt-unchanged');
});
