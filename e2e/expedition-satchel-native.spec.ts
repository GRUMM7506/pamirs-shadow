import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {verifyBlocked} from './fixtures/flume-native';
import {riseLine,TRUE} from './fixtures/line-native';
import {advanceTo,backDownToOldRockCatch,climbStepShaft,leaveStepToRock,realRockWallEntry} from './fixtures/salt-step-native';
import {J,L,R,U} from './fixtures/well-native';
import {
  backToLowerSatchelMouth,bodySnapshot,crossIntoSatchel,doorAt,FREED,GAUGE,HISTORIC_KIT,MOUTHS,readBag,reachShelf,reachStrap,returnToStep,ROCK,SATCHEL,satchelBoot,
  shapeRead,SHEARS,SPUR,STEP,STEP_KIT,stepAt,stepFromUpper,stepRead,toStrap,toToe,upperStep,WEST,
} from './fixtures/satchel-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(180_000);

test('168 Satchel: old Stone → actual Wall grip → Step spine → fresh Satchel → old Stone',async({page},info)=>{
  const j=await satchelBoot(page,ROCK,{abilities:HISTORIC_KIT,visited:[ROCK,GAUGE]});
  await j.boot();
  const old=await stepAt(j,ROCK,30);
  expect(old.visits).not.toContain(STEP);expect(old.visits).not.toContain(SATCHEL);
  await realRockWallEntry(j);await climbStepShaft(j);await upperStep(j);
  // Real eligible seam in view but a secret room cannot show itself before entry.
  await j.walk(34.5,.24);await j.drive([],24);
  const before=await stepRead(page,[MOUTHS.step],true);
  expect(before).toMatchObject({room:STEP,feet:11,grounded:true,hp:5,wet:false});
  expect(before.tiles).toEqual([Array(5).fill(T.EMPTY)]);
  expect(before.gates).toContainEqual(doorAt(MOUTHS.step,false));
  expect(before.visits).not.toContain(SATCHEL);expect(before.preview).not.toBe(SATCHEL);
  await j.capture(info,'168-actual-upper-Step-approach-before-secret-discovery');
  const entered=await crossIntoSatchel(j);
  expect(entered.visits).toContain(SATCHEL);expect(entered.gates).toContainEqual(doorAt(MOUTHS.satchel,false));
  expect(await stepRead(page,[],true)).toMatchObject({room:SATCHEL,preview:STEP,feet:79});
  await j.capture(info,'168-settled-Satchel-first-entry-from-actual-Stone');
  await returnToStep(j);
  expect(await stepRead(page,[],true)).toMatchObject({room:STEP,preview:SATCHEL,feet:11});
  expect(await readBag(page)).toMatchObject({room:STEP,bag:false,flag:0});
  await j.capture(info,'168-Step-actual-seam-scenery-only-after-both-real-visits');
  await stepFromUpper(j);
  await leaveStepToRock(j);
  expect(bodySnapshot(await backDownToOldRockCatch(j))).toEqual(bodySnapshot(old));
});

test('168 Satchel: real lower-eastern pair both ways with Wall alone and compatible old true West',async({page},info)=>{
  const j=await satchelBoot(page,STEP,{abilities:STEP_KIT,flags:{[WEST]:TRUE}});
  await j.boot();const original=await stepAt(j,STEP,45);
  expect(original.abilities).toEqual(['wall']);
  await upperStep(j);await crossIntoSatchel(j);
  await returnToStep(j);await stepFromUpper(j);
  const last=await stepAt(j,STEP,45);
  expect(bodySnapshot(last)).toEqual(bodySnapshot(original));
  expect(last.visits).toContain(SATCHEL);expect(last.visits).not.toContain(SHEARS);
  await j.capture(info,'168-reciprocal-wall-only-return-to-ordinary-Step');
});

test('168 Satchel: string West never opens or previews either real side even with a native Wall kit',async({page},info)=>{
  const j=await satchelBoot(page,STEP,{abilities:HISTORIC_KIT,flags:{[WEST]:'1' as unknown as number},
    visited:[GAUGE,ROCK,SPUR,STEP,SATCHEL]});
  await j.boot();
  // Explicit closed test probes. None of the affirmative route tests uses set-position.
  const left=await verifyBlocked(j,{room:STEP,x:34.5,feet:11,gate:MOUTHS.step,side:'left',input:[L],other:SATCHEL});
  const right=await verifyBlocked(j,{room:SATCHEL,x:144.5,feet:79,gate:MOUTHS.satchel,side:'right',input:[R],other:STEP});
  expect(left.onStop.x).toBeCloseTo(31.3125,3);expect(right.onStop.x).toBeCloseTo(148.6875,3);
  expect((await stepRead(page,[MOUTHS.satchel],true)).tiles).toEqual([Array(5).fill(T.EMPTY)]);
  expect((await stepRead(page)).flags[WEST]).toBe('1');
  await j.capture(info,'168-raw-West-physical-closed-and-no-lower-Step-preview');
});

test('168 Satchel: mere legacy ab:wall flag fails, old Step still safe below both ways',async({page},info)=>{
  const j=await satchelBoot(page,STEP,{abilities:['swim','double'],flags:{[WEST]:1,'ab:wall':1}});
  await j.boot();const original=await stepAt(j,STEP,45);
  await upperStep(j);await j.walk(34.5,.23);await j.drive([L],65);
  const closed=await stepAt(j,STEP,11);
  expect(closed.x).toBeCloseTo(31.3125,3);expect(closed.gates).toContainEqual(doorAt(MOUTHS.step,true));
  expect(closed).toMatchObject({abilities:['swim','double'],preview:null});
  expect(closed.visits).not.toContain(SATCHEL);
  await j.capture(info,'168-actual-Step-approach-stopped-by-missing-owned-Wall');
  await stepFromUpper(j);expect(bodySnapshot(await stepAt(j,STEP,45))).toEqual(bodySnapshot(original));
  await verifyBlocked(j,{room:SATCHEL,x:144.5,feet:79,gate:MOUTHS.satchel,side:'right',input:[R],other:STEP});
});

test('168 Satchel: unknown archived address does not create a legal visit or teleport past its solid proof',async({page},info)=>{
  const j=await satchelBoot(page,SATCHEL,{abilities:STEP_KIT,visited:[STEP,ROCK,GAUGE],saveId:STEP});
  await j.boot();
  const recovered=await stepAt(j,STEP,45);
  expect(recovered.visits).not.toContain(SATCHEL);expect(recovered.abilities).toEqual(['wall']);
  await j.capture(info,'168-stale-Satchel-recovers-to-actually-known-Step');
});

test('168 Satchel: real Shears roof remains physically guarded without owned Wall and unvisited view stays private',async({page},info)=>{
  const j=await satchelBoot(page,SATCHEL,{visited:[STEP,SPUR,SATCHEL],saveId:STEP,
    abilities:['double','dash','pogo','swim','light','hook'],flags:{[WEST]:TRUE,'ab:wall':1,'boss:khurshed':1,a_water_flowing:1}});
  await j.boot();
  expect((await stepRead(page)).visits).not.toContain(SHEARS);
  await verifyBlocked(j,{room:SATCHEL,x:164.5,feet:4,gate:MOUTHS.shears,side:'up',input:[J],other:SHEARS});
  const s=await stepRead(page,[MOUTHS.shears],true);
  expect(s.tiles).toEqual([Array(4).fill(T.EMPTY)]);
  expect(s.gates).toContainEqual(doorAt(MOUTHS.shears,true));
  expect(s.visits).not.toContain(SHEARS);expect(s.preview).not.toBe(SHEARS);
  expect((await shapeRead(page)).footprint).toEqual(['011111','010000','010000','010000','011110']);
  await j.capture(info,'168-Shears-now-linked-but-actual-owned-Wall-still-required');
});

test('168 Satchel: bad leap and late slip land dry; only grounded Up from the actual strap frees the bag once',async({page,browser,baseURL},info)=>{
  const j=await satchelBoot(page,STEP);
  await j.boot();await upperStep(j);await crossIntoSatchel(j);
  const now=await stepAt(j,SATCHEL,79),same=bodySnapshot(now);
  const source=await readBag(page,true);
  expect(source).toMatchObject({bag:true,flag:0,slide:0});
  expect(source.leather).not.toBeNull();

  await j.walk(146.5,.22);
  await j.drive([L,J],8);await j.drive([],32);
  await stepAt(j,SATCHEL,79); // an early jump is harmless and doesn't reach the toe
  await j.capture(info,'168-early-short-jump-returns-to-dry-base');
  await toToe(j);
  await j.drive([U],1);await j.drive([],9);
  expect(await readBag(page)).toMatchObject({flag:0,slide:0});
  await j.walk(138.5,.22);await stepAt(j,SATCHEL,76);
  await advanceTo(j,[L],s=>s.x<=134.65,'late toe walk intentionally misses the strap',65,1);
  await j.drive([],31);await stepAt(j,SATCHEL,82);
  await j.drive([U],1);await j.drive([],10);
  expect(await readBag(page)).toMatchObject({flag:0,slide:0,grounded:true,dry:true});
  await j.capture(info,'168-real-late-miss-dry-f82-scree');
  await j.walk(137.45,.23);
  await riseLine(j,SATCHEL,79);await riseLine(j,SATCHEL,76);

  await toStrap(j);
  // Wrong face of the obstacle has a physically reachable dry shelf at the
  // same level, but it is not the one-way strap and must have no effect.
  await j.walk(127.5,.22);await stepAt(j,SATCHEL,73);
  await j.drive([U],1);await j.drive([],12);
  expect(await readBag(page)).toMatchObject({flag:0,slide:0});
  await reachStrap(j);
  await j.drive([J],3);await j.drive([U],1);
  expect(await readBag(page)).toMatchObject({flag:0,slide:0,grounded:false});
  await j.drive([],36);await reachStrap(j);
  await j.drive(['KeyX'],1);await j.drive([],12);
  expect(await readBag(page)).toMatchObject({flag:0,slide:0});
  expect((await stepRead(page)).writes).toBe(now.writes);
  await j.capture(info,'168-bag-remains-on-hook-before-fresh-grounded-Up');

  await j.drive([U],1);
  const just=await readBag(page);
  expect(just).toMatchObject({flag:1,grounded:true,feet:73,hp:5,deaths:0});
  expect(just.slide).toBeGreaterThan(0);
  expect(just.toast).toMatch(/mended the strap with blue thread/i);
  await j.drive([],22);
  const released=await readBag(page,true);
  expect(released).toMatchObject({flag:1,slide:0,bag:true});
  expect(source.leather!-released.leather!).toBe(48); // actual shift of painted leather
  const stored=await j.save(),first=await stepRead(page);
  expect(stored.flags[FREED]).toBe(1);
  expect(first.writes).toBe(now.writes+1);
  expect(bodySnapshot(first)).toEqual({...same,flags:{...same.flags,[FREED]:1}});
  await j.capture(info,'168-actual-satchel-settled-on-shelf');
  await reachShelf(j);
  await j.drive([U],1);await j.drive([],12);
  expect((await readBag(page)).toast).toMatch(/blue thread has faded/i);
  expect((await stepRead(page)).writes).toBe(first.writes);

  await backToLowerSatchelMouth(j);await returnToStep(j);
  expect(await stepRead(page,[],true)).toMatchObject({room:STEP,preview:SATCHEL,feet:11});
  expect(await readBag(page)).toMatchObject({room:STEP,bag:false,flag:1});
  await j.capture(info,'168-freed-state-not-a-prop-or-story-message-in-neighbor-preview');
  const c=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const p=await c.newPage();
    const old=await satchelBoot(p,SATCHEL,{...stored,room:SATCHEL});
    await old.boot();await stepAt(old,SATCHEL,79);
    const stable=await readBag(p,true);
    expect(stable).toMatchObject({flag:1,slide:0,leather:released.leather,bag:true});
    expect(stable.toast??'').not.toMatch(/mended the strap/i);
    await returnToStep(old);
  }finally{await c.close();}
});
