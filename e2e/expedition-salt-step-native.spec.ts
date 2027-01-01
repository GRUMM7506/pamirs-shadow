import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {verifyBlocked} from './fixtures/flume-native';
import {dropLine,riseLine,TRUE} from './fixtures/line-native';
import {D,J,L,R,U} from './fixtures/well-native';
import {
  advanceTo,backDownToOldRockCatch,bodySnapshot,climbStepShaft,doorAt,enterSlickStrip,GAUGE,HISTORIC_KIT,leaveStepToRock,oldSpurCatchToSeam,OPEN,PATH,
  realRockWallEntry,returnSpurCatch,ROCK,SATCHEL,SOLID,SPUR,STEP,STEP_KIT,stepAt,stepBoot,stepRead,studyNote,wallSnapshot,WEST,
} from './fixtures/salt-step-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(170_000);

test('167 Step: a real old Spur lower catch reaches the western salt seam and returns below all wind',async({page},info)=>{
  const j=await stepBoot(page,SPUR,{abilities:['swim','double'],visited:[GAUGE,ROCK,SPUR],flags:{[WEST]:TRUE}});
  await j.boot();
  const before=await stepAt(j,SPUR,65),snapshot=bodySnapshot(before);
  expect(before.x).toBeCloseTo(45.5,0);expect(before.visits).not.toContain(STEP);
  const entered=await oldSpurCatchToSeam(j);
  expect(entered.room).toBe(STEP);
  expect(await stepRead(page)).toMatchObject({abilities:['swim','double'],visits:expect.arrayContaining([STEP])});
  await j.drive([],28);await stepAt(j,STEP,45);
  await j.capture(info,'167-native-Spur-lower-approach-into-Salt-Step');
  expect(bodySnapshot(await returnSpurCatch(j))).toEqual(snapshot);
  await j.capture(info,'167-reciprocal-Salt-Step-to-old-low-Spur-without-gust');
});

test('167 Step: an archived known visit with authentic West works in both Spur directions with no skills',async({page},info)=>{
  const j=await stepBoot(page,STEP,{abilities:[],flags:{[WEST]:TRUE}});
  await j.boot();
  const before=await stepAt(j,STEP,45);
  expect(before.x).toBeCloseTo(81.5,0);
  expect(before.gates).toEqual(expect.arrayContaining([doorAt(PATH.stepSpur,false),doorAt(PATH.stepRock,true)]));
  await returnSpurCatch(j);
  await oldSpurCatchToSeam(j);
  const end=await stepAt(j,STEP,45);
  expect(bodySnapshot(end)).toEqual(bodySnapshot(before));
  expect(end.visits).not.toContain(SATCHEL);
  expect(end).toMatchObject({locked:false,modal:false,hp:5,deaths:0});
  await j.capture(info,'167-native-zero-kit-West-loop-not-a-story-payout');
});

test('167 Step: a truthy raw West string cannot open or preview any physical seam',async({page},info)=>{
  const j=await stepBoot(page,SPUR,{abilities:HISTORIC_KIT,flags:{[WEST]:'1' as unknown as number}});
  await j.boot();
  // Closed-body samples are explicitly isolated, not successful routes.
  const spur=await verifyBlocked(j,{room:SPUR,x:4.5,feet:62,gate:PATH.spur,side:'left',input:[L],other:STEP});
  expect(spur.onStop.x).toBeCloseTo(1.3125,4);
  expect(spur.onStop.lookahead?.room).not.toBe(STEP);
  await verifyBlocked(j,{room:STEP,x:84.5,feet:45,gate:PATH.stepSpur,side:'right',input:[R],other:SPUR});
  await j.capture(info,'167-raw-West-real-backboard-and-no-Spur-preview');
  await verifyBlocked(j,{room:STEP,x:44.5,feet:65,gate:PATH.stepRock,side:'down',input:[D,J],other:ROCK});
  const block=await stepRead(page,[PATH.stepRock],true);
  expect(block.tiles).toEqual([Array(4).fill(OPEN)]);
  expect(block.flags[WEST]).toBe('1');
  expect(block.preview).not.toBe(ROCK);
  await verifyBlocked(j,{room:ROCK,x:14.5,feet:21,gate:PATH.rock,side:'up',input:[J],other:STEP});
});

test('167 Step: genuine West cannot substitute a fake Wall receipt for the separate Stone branch',async({page},info)=>{
  const j=await stepBoot(page,STEP,{abilities:['swim','double'],flags:{[WEST]:1,'ab:wall':1}});
  await j.boot();
  const before=await stepAt(j,STEP,45);
  expect(before.gates).toEqual(expect.arrayContaining([doorAt(PATH.stepSpur,false),doorAt(PATH.stepRock,true)]));
  expect(before.abilities).not.toContain('wall');
  // Real descent from the Step side, not a spawned pose.
  await j.walk(44.5,.22);
  for(const floor of [47,50,53,56,59,62,65])await dropLine(j,STEP,floor);
  await j.drive([D,J],42);await j.drive([],16);
  const denied=await stepAt(j,STEP,67);
  expect(denied.gates).toContainEqual(doorAt(PATH.stepRock,true));
  expect(denied.preview).not.toBe(ROCK);
  await riseLine(j,STEP,65);await climbStepShaft(j);
  expect(bodySnapshot(await stepAt(j,STEP,45))).toEqual(bodySnapshot(before));
  await verifyBlocked(j,{room:ROCK,x:14.5,feet:21,gate:PATH.rock,side:'up',input:[J],other:STEP});
  await j.capture(info,'167-old-Stone-does-not-accept-spoofed-Wall-flag');
});

test('167 Step: forged old address falls back dry while a valid recorded Step visit restores to its own deck',async({page,browser,baseURL})=>{
  const j=await stepBoot(page,STEP,{visited:[GAUGE,ROCK,SPUR],saveId:SPUR,flags:{[WEST]:1}});
  await j.boot();
  const recovered=await stepRead(page);
  expect(recovered.room).not.toBe(STEP);expect([SPUR,ROCK,GAUGE]).toContain(recovered.room);
  expect(recovered).toMatchObject({grounded:true,wet:false,hp:5,deaths:0,clip:false});
  expect(recovered.visits).not.toContain(STEP);
  const c=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const other=await c.newPage();
    const good=await stepBoot(other,STEP,{abilities:[],visited:[STEP,SPUR],flags:{[WEST]:TRUE}});
    await good.boot();expect(await stepAt(good,STEP,45)).toMatchObject({abilities:[],visits:expect.arrayContaining([STEP])});
  }finally{await c.close();}
});

test('167 Step: the new Satchel mouth stays physically shut without owned Wall and does not reveal its room',async({page},info)=>{
  const j=await stepBoot(page,STEP,{abilities:['double','dash','swim','light','pogo','hook'],
    flags:{[WEST]:1,'ab:wall':1,'boss:khurshed':1,a_water_flowing:1,a_wool_canopy:1}});
  await j.boot();
  const s=await stepRead(page,[PATH.satchel],true);
  expect(s.tiles).toEqual([Array(5).fill(OPEN)]);
  expect(s.gates).toContainEqual(doorAt(PATH.satchel,true));
  expect(s.visits).not.toContain(SATCHEL);expect(s.preview).not.toBe(SATCHEL);
  await verifyBlocked(j,{room:STEP,x:34.5,feet:11,gate:PATH.satchel,side:'left',input:[L],other:SATCHEL});
  await j.capture(info,'167-Satchel-now-linked-but-real-missing-Wall-shutter');
});

test('167 Step: from the old dry Gauge berth at Stone, genuinely grip the wall and return to the old catch',async({page},info)=>{
  const j=await stepBoot(page,ROCK,{abilities:HISTORIC_KIT,visited:[GAUGE,ROCK]});
  await j.boot();
  const before=await stepAt(j,ROCK,30);expect(before.visits).not.toContain(STEP);
  await realRockWallEntry(j,()=>j.capture(info,'167-genuine-Wall-contact-under-the-old-Stone-roof'));
  await j.drive([],27);await stepAt(j,STEP,65);
  expect((await stepRead(page)).visits).toContain(STEP);
  await j.capture(info,'167-live-Stone-Wall-entry-not-a-Double-or-Swim-input');
  await climbStepShaft(j);
  expect(await stepAt(j,STEP,45)).toMatchObject({hp:5,deaths:0});
  await leaveStepToRock(j);
  expect(bodySnapshot(await backDownToOldRockCatch(j))).toEqual(bodySnapshot(before));
  await j.capture(info,'167-old-dry-Gauge-berth-after-real-reciprocal-hatch');
});

test('167 Step: the dry Stone pair works with only genuine Wall and West, no Double or Swimming',async({page},info)=>{
  const j=await stepBoot(page,STEP,{abilities:STEP_KIT,flags:{[WEST]:TRUE}});
  await j.boot();
  const before=await stepAt(j,STEP,45);
  await leaveStepToRock(j);
  await backDownToOldRockCatch(j);
  await realRockWallEntry(j);
  await climbStepShaft(j);
  const final=await stepAt(j,STEP,45);
  expect(bodySnapshot(final)).toEqual(bodySnapshot(before));
  expect(final.abilities).toEqual(['wall']);
  await j.capture(info,'167-only-Wall-both-directions-all-dry');
});

test('167 Step: real ice, a controlled rough stop, late overshoot and dry repeat; fresh Up only',async({page},info)=>{
  const j=await stepBoot(page,STEP,{abilities:[]},'en');
  await j.boot();
  const before=await stepAt(j,STEP,45);
  expect((await stepRead(page,[[20,43,8,1],[13,43,7,1]])).tiles).toEqual([Array(8).fill(T.ICE),Array(7).fill(SOLID)]);
  const sliding=await enterSlickStrip(j);
  expect(sliding).toMatchObject({ice:true,dry:true,ground:true});
  await j.drive([U],1);await j.drive([],10);
  expect((await wallSnapshot(page)).toast).not.toBe(studyNote.en);
  await j.capture(info,'167-salt-glaze-before-the-rough-edge');
  await j.walk(17.5,.24);await stepAt(j,STEP,43);
  expect(await wallSnapshot(page)).toMatchObject({ice:false,dry:true,ground:true});
  await j.walk(14.5,.22);await j.drive([],14);
  expect((await wallSnapshot(page)).toast).not.toBe(studyNote.en);
  await j.drive([U],1);await j.drive([],12);
  expect(await wallSnapshot(page)).toMatchObject({toast:studyNote.en,menu:false});
  await j.capture(info,'167-actual-dry-grounded-notches-no-story-write');
  // Past the last icy edge the real lower tread catches the overshoot;
  // deliberately inspect the f47 catch and jump back, not resort to Continue.
  const movingIce=await advanceTo(j,[R],s=>s.x>=25.4,'accelerate on the actual glazed salt',150,1);
  expect(movingIce).toMatchObject({ice:true,ground:true,feet:43});
  const late=await advanceTo(j,[R],s=>s.x>=27.7,'release near the end of real ice',80,1);
  expect(late).toMatchObject({ice:true,ground:true});
  expect(late.dx).toBeGreaterThan(.7);
  const caught=await advanceTo(j,[],s=>s.ground&&(s.feet===45||s.feet===47),'late momentum carries the player to the true dry catch',80,1);
  expect(caught.x).toBeGreaterThan(late.x+.35);
  if(caught.feet===45){await j.walk(30.25,.23);await dropLine(j,STEP,47);}
  await stepAt(j,STEP,47);
  await j.capture(info,'167-late-lip-miss-caught-on-dry-lower-bed');
  const {hopToward}=await import('./fixtures/road-native');
  await hopToward(page,j,STEP,30.25,45);
  await j.walk(36.5,.25);await stepAt(j,STEP,45);
  const after=await stepRead(page);
  expect(bodySnapshot(after)).toEqual(bodySnapshot(before));
  expect(after.writes).toBe(before.writes);
});
