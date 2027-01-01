import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {T} from '../src/engine/tilemap';
import {verifyBlocked} from './fixtures/flume-native';
import {D,J,L,R,U,V} from './fixtures/well-native';
import {
  BRONZE,DAY,KITCHEN,LINE,RAIL,RAIL_LIT,SHUTTERS,STAIRS,TRACE,TRUE,VAULT,WITNESS,YARD,YARD_COIN,YARD_SECRET,
  awaitLowAirFromNaturalSwimming,copperBasinToEastBank,eastBankToCopperBasin,enterLineFromRail,homeLandingToLineFloor,lineAt,lineBoot,lineInventory,lineRead,lineReading,lineStation,lineStationRead,lineStationToCopperBasin,
  dropLine,riseLine,lineEastToYard,lineToRail,lineToStairs,railFromOldGallery,railToOldGallery,stairsToLine,untilPhysical,
  yardBypassToWest,yardEastOntoLedgerBypass,yardLedgerVision,yardOldEastToCenter,yardWestOntoLedgerBypass,yardWestToLine,
} from './fixtures/line-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(240_000);

test('162 Line: one grounded stand traces two different slits, and only the finished sketch persists',async({page},info)=>{
  // This is an old known Line save with an actual authorized Yard return;
  // the reciprocal routes are proven separately through native travel.
  const j=await lineBoot(page,LINE,{visited:['l_cave',LINE,YARD],abilities:['light'],flags:{[WITNESS]:TRUE}});
  await j.boot();await j.walk(lineStation,.20);await lineAt(j,LINE,28);
  const initial=await lineRead(page),start=await lineStationRead(page);
  expect(start).toMatchObject({trace:0,traces:0,exposure:0});
  await j.drive([U],1);await j.drive([],3);
  const first=(await lineStationRead(page)).slit;
  expect([0,1]).toContain(first);
  await j.drive([V],11);
  const partial=await lineStationRead(page);
  expect(partial).toMatchObject({slit:first,lighting:true,traces:0,trace:0});
  expect(partial.exposure).toBeGreaterThan(0);
  expect(partial.exposure).toBeLessThan(24);
  await j.drive([],3);
  expect(await lineStationRead(page)).toMatchObject({exposure:0,traces:0,trace:0,writes:start.writes});
  // Up in the air cannot change the selected slit or write a mark.
  await j.drive([J],7);await j.drive([U,V],6);
  expect((await lineRead(page)).grounded).toBe(false);
  expect(await lineStationRead(page)).toMatchObject({slit:first,exposure:0,traces:0,trace:0});
  await j.drive([],65);await lineAt(j,LINE,28);
  await j.drive([V],30);
  const only=await lineStationRead(page);
  expect(only).toMatchObject({trace:0,traces:1<<first!,writes:start.writes});
  await j.capture(info,'162-one-slit-only-not-yet-a-sketch');
  await j.drive([V],36);await j.drive([],4);
  expect(await lineStationRead(page)).toMatchObject({trace:0,traces:only.traces,writes:start.writes});
  await j.boot();await j.walk(lineStation,.20);await lineAt(j,LINE,28);
  const reset=await lineStationRead(page);
  expect(reset).toMatchObject({trace:0,traces:0,exposure:0});
  await j.drive([U],1);await j.drive([],4);await j.drive([V],28);await j.drive([],4);
  const firstAfterReset=await lineStationRead(page);
  expect(firstAfterReset).toMatchObject({trace:0,traces:1<<firstAfterReset.slit!,writes:reset.writes});
  await j.drive([U],1);await j.drive([],4);
  const second=await lineStationRead(page);
  expect(second.slit).not.toBe(firstAfterReset.slit);
  await j.drive([V],28);await j.drive([],5);
  const finished=await lineStationRead(page);
  expect(finished).toMatchObject({trace:1,traces:3,writes:reset.writes+1});
  expect((await j.save()).flags[TRACE]).toBe(1);
  const after=await lineRead(page);
  expect(after.flags).toEqual({...initial.flags,[TRACE]:1});
  expect(lineInventory(after)).toEqual(lineInventory(initial));
  await j.capture(info,'162-two-real-shadows-one-only-local-sketch');
  await j.walk(lineReading,.22);await lineAt(j,LINE,28);
  await j.drive([U],1);await j.drive([],16);
  expect(await lineStationRead(page)).toMatchObject({trace:1,modal:true,writes:finished.writes,words:'The two shadows share one plumb line. It marks the passage under the tower. The charcoal burner could carry a sack through without climbing to the gate.'});
  await j.capture(info,'162-two-shadows-read-after-completion');
  await j.boot();
  await j.walk(lineStation,.21);await lineAt(j,LINE,28);
  const remembered=await lineStationRead(page);
  expect(remembered).toMatchObject({trace:1,traces:0});
  await j.drive([U],1);await j.drive([],4);await j.drive([V],32);await j.drive([],3);
  expect(await lineStationRead(page)).toMatchObject({trace:1,traces:0,writes:remembered.writes});
  expect(lineInventory(await lineRead(page))).toEqual(lineInventory(initial));
});

test('162 Line: a carried charge without the native Light skill never traces either slit',async({page})=>{
  const j=await lineBoot(page,LINE,{visited:['l_cave',LINE,YARD],flags:{[WITNESS]:1}});
  await j.boot();await j.walk(lineStation,.20);await lineAt(j,LINE,28);
  const before=await lineStationRead(page);
  for(let attempt=0;attempt<2;attempt++){
    await j.drive([U],1);await j.drive([],3);await j.drive([V],48);await j.drive([],3);
  }
  expect(await lineStationRead(page)).toMatchObject({trace:0,traces:0,exposure:0,writes:before.writes,lighting:false});
  expect((await lineRead(page)).abilities).toEqual([]);
});

test.describe('162 trusted touch',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('162 Line: trusted one-finger Up and Light in sequence capture two native shadows',async({page},info)=>{
    await auditTouches(page);
    const j=await lineBoot(page,LINE,{visited:['l_cave',LINE,YARD],abilities:['light'],flags:{[WITNESS]:1}});
    await j.boot();await j.walk(lineStation,.20);await lineAt(j,LINE,28);
    const t=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const start=await audit();
    const expose=async()=>{
      await t.stick(0,-43);await j.drive([],3);await t.mask(BIT.up);
      await t.release(false,n=>j.drive([],n));
      await t.button('light');await j.drive([],28);await t.mask(BIT.light);
      await t.release(false,n=>j.drive([],n));
    };
    await expose();
    const first=await lineStationRead(page);
    expect([1,2]).toContain(first.traces);expect(first.trace).toBe(0);
    await expose();
    expect(await lineStationRead(page)).toMatchObject({trace:1,traces:3});
    const finish=await audit();
    expect(finish).toMatchObject({keyboard:start.keyboard,synthetic:0,maxActive:1});
    expect(finish.trusted.pointerdown).toBeGreaterThanOrEqual((start.trusted.pointerdown??0)+4);
    expect((await j.save()).flags[TRACE]).toBe(1);
    await j.capture(info,'162-trusted-one-finger-local-light');
  });
});

const temple={'temple:open':1,[RAIL_LIT]:1};
test('162 Line: old Rail opens only Daylight, never the new roof',async({page},info)=>{
  // The older Rail checkpoint itself already required Swim/Nahang/Yard. None
  // of these permits the new roof without actual Shutters.
  const j=await lineBoot(page,RAIL,{abilities:['swim'],flags:{...temple,[SHUTTERS]:-1,[TRACE]:1,[WITNESS]:1},bosses:['nahang']});
  await j.boot();await lineAt(j,RAIL,45);
  await railFromOldGallery(j);
  const before=await lineRead(page,[[13,0,4,1]],true);
  expect(before.tiles).toEqual([Array(4).fill(T.EMPTY)]);
  expect(before.gates).toContainEqual({x:13,y:0,w:4,h:1,flag:SHUTTERS,closed:true});
  await j.drive([J],42);await j.drive([],24);
  const blocked=await lineAt(j,RAIL,3);
  expect(blocked.visits).not.toContain(LINE);
  expect((await lineRead(page,[],true)).preview).not.toBe(LINE);
  await j.capture(info,'162-copper-roof-shut-despite-old-lower-release');
  await railToOldGallery(j);
  await j.walk(14.5,.23);await untilPhysical(j,[],RAIL,48);
  await j.drive([D,J],2);await j.through([],DAY,95);
  await untilPhysical(j,[],DAY,2);
  await j.through([J],RAIL,120);
  const returned=await untilPhysical(j,[],RAIL,48);
  expect(returned.visits).not.toContain(LINE);
  expect(returned.flags).toMatchObject({[RAIL_LIT]:1,[SHUTTERS]:-1});
  expect(returned.abilities).toEqual(['swim']);
});

test('162 Line: actual old shutters-only Rail route and quiet ordinary return, no Yard or kitchen proof',async({page},info)=>{
  // Use a valid old Line checkpoint to arrive at Rail without changing the
  // established old Rail archive guards. No skill is used on either face.
  const j=await lineBoot(page,LINE,{visited:['l_cave',LINE],
    flags:{...temple,[SHUTTERS]:TRUE,[WITNESS]:0},bosses:['nahang']});await j.boot();
  const prior=await lineAt(j,LINE,28);
  await lineStationToCopperBasin(j);
  expect((await lineRead(page,[],true)).visits).not.toContain(RAIL);
  await lineToRail(j);await railToOldGallery(j);
  await railFromOldGallery(j);
  const top=await lineRead(page,[],true);
  expect(top.visits).toEqual(expect.arrayContaining([LINE,RAIL]));
  await j.capture(info,'162-copper-upper-roof-real-approach');
  const entered=await enterLineFromRail(j);
  expect(entered).toMatchObject({shape:'101000/111110',abilities:[]});
  expect(entered.visits).toContain(LINE);
  expect((await lineStationRead(page)).trace).toBe(0);
  await j.capture(info,'162-line-receive-from-rail-old-shutters-only');
  await copperBasinToEastBank(j);
  await j.drive([R],58);await j.drive([],16);
  const yardDenied=await lineRead(page,[],true);
  expect(yardDenied).toMatchObject({room:LINE,feet:28,abilities:[]});
  expect(yardDenied.x).toBeCloseTo(149-5/16,1);
  expect(yardDenied.preview).not.toBe(YARD);
  await j.capture(info,'162-full-dry-Line-traverse-sheltered-under-charcoal-braces');
  await eastBankToCopperBasin(j);
  await lineToRail(j);await railToOldGallery(j);
  const back=await lineAt(j,RAIL,45);
  expect(lineInventory(back)).toEqual(lineInventory(prior));
  expect(back.flags).toEqual(prior.flags);
  await j.capture(info,'162-independent-no-kit-return-old-copper-floor');
});

test('162 Line: canonical old Bronze history and Kitchen alone permit both Stair faces without Swim',async({page},info)=>{
  const j=await lineBoot(page,LINE,{visited:['l_cave',LINE],bosses:['bronze'],
    flags:{[WITNESS]:0,[KITCHEN]:TRUE,[SHUTTERS]:0}});await j.boot();
  const before=await lineRead(page);
  expect(before.room).toBe(LINE);expect(before.visits).not.toContain(STAIRS);
  expect(before.abilities).toEqual([]);
  await lineToStairs(j);
  const reached=await lineRead(page,[],true);
  expect(reached).toMatchObject({room:STAIRS,...lineInventory(before),air:600,wet:false,feet:46});
  expect(reached.visits).toContain(STAIRS);
  expect(reached.flags).toEqual(before.flags);
  await j.capture(info,'162-Stairs-true-dry-pocket-no-swim-at-old-raft-level');
  await dropLine(j,STAIRS,48);
  await stairsToLine(j);await homeLandingToLineFloor(j);
  const returned=await lineAt(j,LINE,27);
  expect(lineInventory(returned)).toEqual(lineInventory(before));
  expect(returned.flags).toEqual(before.flags);
  expect(returned.visits).not.toContain(VAULT);
  await j.capture(info,'162-Line-ordinary-return-from-dry-Stairs-shaft');
});

test('162 Line: one missing Stair proof closes both colliders; unearned Vault stays closed with no false preview',async({page},info)=>{
  const j=await lineBoot(page,LINE,{visited:['l_cave',LINE,YARD],abilities:['light'],bosses:['bronze'],
    flags:{[WITNESS]:-1,[SHUTTERS]:TRUE,[KITCHEN]:-1,[TRACE]:1}});await j.boot();
  const roof={room:LINE,x:74.5,feet:3,input:[J],side:'up',gate:[73,0,4,1],other:STAIRS} as const;
  const stairs={room:STAIRS,x:44.5,feet:48,input:[D,J],side:'down',gate:[43,50,4,1],other:LINE} as const;
  await verifyBlocked(j,{...roof,input:[...roof.input]});
  await verifyBlocked(j,{...stairs,input:[...stairs.input]});
  await j.boot();
  const future=await lineRead(page,[[0,6,1,5]],true);
  expect(future.tiles).toEqual([Array(5).fill(T.EMPTY)]);
  expect(future.gates).toContainEqual(expect.objectContaining({x:0,y:6,w:1,h:5,closed:true}));
  expect(future.preview).not.toBe(VAULT);
  expect(future.visits).not.toContain(VAULT);
  expect(future.flags[KITCHEN]).toBe(-1);
  await j.capture(info,'162-missing-Kitchen-never-authorizes-Stairs');
});

test('162 Line: kitchen history, local completion and fake Bronze keys cannot grant the Stair pair',async({page})=>{
  const j=await lineBoot(page,LINE,{visited:['l_cave',LINE,YARD],abilities:['light','double','dash'],bosses:['nahang'],
    flags:{[WITNESS]:TRUE,[KITCHEN]:1,[BRONZE]:-1,[TRACE]:1,boss_bronze:1}});await j.boot();
  await verifyBlocked(j,{room:LINE,x:74.5,feet:3,input:[J],side:'up',gate:[73,0,4,1],other:STAIRS});
  await verifyBlocked(j,{room:STAIRS,x:44.5,feet:48,input:[D,J],side:'down',gate:[43,50,4,1],other:LINE});
});

test('162 Line: old lowered shutters, optional sketch and strong gear do not replace Yard or Rail receipts',async({page})=>{
  const j=await lineBoot(page,LINE,{visited:['l_cave',LINE,STAIRS],abilities:['light','double','dash'],
    bosses:['bronze'],flags:{r_threshold_lifted:1,[WITNESS]:-1,[SHUTTERS]:-1,[KITCHEN]:1,[TRACE]:1,[RAIL_LIT]:1}});
  await j.boot();
  expect((await lineRead(page)).room).toBe(LINE);
  await verifyBlocked(j,{room:LINE,x:145.5,feet:28,input:[R],side:'right',gate:[149,23,1,5],other:YARD});
  await verifyBlocked(j,{room:YARD,x:3.0,feet:11,input:[L],side:'left',gate:[0,6,1,5],other:LINE});
  await verifyBlocked(j,{room:LINE,x:14.5,feet:31,input:[D,J],side:'down',gate:[13,33,4,1],other:RAIL});
});

test('162 Line: address and old sketch alone restore the known samovar without minting a visit',async({page},info)=>{
  const j=await lineBoot(page,LINE,{saveId:'l_cave',visited:['l_cave'],flags:{[TRACE]:TRUE,[WITNESS]:0,[SHUTTERS]:0,[KITCHEN]:0}});
  await j.boot();
  const s=await lineRead(page);
  expect(s).toMatchObject({room:'l_cave',hp:5,deaths:0,wet:false,air:600,coins:63,abilities:[],flags:{[TRACE]:TRUE}});
  expect(s.visits).not.toContain(LINE);
  expect(s.visits).not.toContain(VAULT);
  expect(s.flags[BRONZE]).toBeUndefined();
  await j.capture(info,'162-imported-unproven-Line-reuses-real-Cave-safe-stop');
});

test('162 Line: ordinary no-kit Yard arrival and both real faces bypass the untouched ledger',async({page},info)=>{
  const j=await lineBoot(page,YARD,{bosses:['nahang'],flags:{r_threshold_lifted:1,[WITNESS]:TRUE}});await j.boot();
  const prior=await lineRead(page);
  expect(prior.visits).not.toContain(LINE);
  await yardOldEastToCenter(j);
  await yardEastOntoLedgerBypass(j);
  await yardBypassToWest(j);
  const before=await lineRead(page,[[0,6,1,5]],true);
  expect(before.visits).not.toContain(LINE);
  expect(before.tiles).toEqual([Array(5).fill(T.EMPTY)]);
  expect(lineInventory(before)).toEqual(lineInventory(prior));
  await j.capture(info,'162-Yard-first-real-west-bypass-no-ledger');
  await yardWestToLine(j);
  const arrived=await lineAt(j,LINE,28);
  expect(arrived.visits).toContain(LINE);
  expect(arrived.abilities).toEqual([]);
  expect(lineInventory(arrived)).toEqual(lineInventory(prior));
  await j.walk(145.5,.23);await j.drive([],40);await lineAt(j,LINE,28);
  await j.capture(info,'162-Line-first-real-entry-from-Yard');
  await lineEastToYard(j);
  await j.drive([],24);await lineAt(j,YARD,11);
  await j.capture(info,'163-Yard-return-visible-seam-after-native-transition-fade');
  await yardWestOntoLedgerBypass(j);
  await j.walk(18,.25);await untilPhysical(j,[],YARD,14);
  const back=await lineAt(j,YARD,14);
  expect(back.flags).toEqual(prior.flags);
  expect(lineInventory(back)).toEqual(lineInventory(prior));
  expect(back.collected).not.toContain(YARD_COIN);
  expect(back.collected).not.toContain(YARD_SECRET);
  await j.capture(info,'162-Yard-ordinary-return-above-old-ledger');
});

test('162 Yard: old +26 ledger stays dark on the new bypass and pays only after deliberate east descent',async({page},info)=>{
  const j=await lineBoot(page,YARD,{bosses:['nahang'],abilities:['light'],
    flags:{r_threshold_lifted:1,[WITNESS]:1}});await j.boot();
  const prior=await lineRead(page);
  await yardOldEastToCenter(j);await yardEastOntoLedgerBypass(j);
  await j.walk(12.2,.20);await lineAt(j,YARD,8);
  await j.drive([V],22);
  // Legacy CoinCache renders below the fake-wall overlay; evaluate the live
  // cover and native light emission, not an uncomposited chest-only canvas.
  const covered=await yardLedgerVision(page);
  expect(covered).toMatchObject({sense:false,lighting:true,senseGlints:0,reward:{glow:0}});
  expect(covered.cover).toBeGreaterThan(.99);
  expect(lineInventory(await lineRead(page))).toEqual(lineInventory(prior));
  await j.capture(info,'162-ledger-real-charog-cannot-reveal-composed-wall');
  await dropLine(j,YARD,11);
  await j.walk(9,.22);await lineAt(j,YARD,11);
  const actual=await lineRead(page);
  expect(actual.coins).toBe(prior.coins+26);
  expect(actual.collected.filter(k=>k===YARD_COIN||k===YARD_SECRET).sort()).toEqual([YARD_COIN,YARD_SECRET].sort());
  expect(actual.visits).not.toContain(LINE);
  await j.capture(info,'162-old-ledger-intentional-real-delivery');
  await j.boot();
  expect((await j.save()).coins).toBe(prior.coins+26);
  await yardOldEastToCenter(j);await yardEastOntoLedgerBypass(j);
  await j.walk(12.2,.20);await dropLine(j,YARD,11);await j.walk(9,.22);await lineAt(j,YARD,11);
  expect(await yardLedgerVision(page)).toMatchObject({reward:null});
  expect((await lineRead(page)).coins).toBe(prior.coins+26);
});

test('162 Stairs: actual low air refills at the dry side pocket without granting raft or rubbing',async({page},info)=>{
  const j=await lineBoot(page,LINE,{visited:['l_cave',LINE],bosses:['bronze'],abilities:['swim'],
    flags:{[WITNESS]:0,[KITCHEN]:1,[SHUTTERS]:0,'q:flooded_home':1}});await j.boot();
  const initial=await lineRead(page);
  await lineToStairs(j);
  await riseLine(j,STAIRS,43);
  await j.axes('Enter the real water beside the dry pocket',STAIRS,[[R,'x','more',47.10,85]]);
  await j.axes('Swim down to the bed, level with the dry pocket',STAIRS,[[D,'y','more',42.2,80]]);
  const lowest=await awaitLowAirFromNaturalSwimming(j);
  console.log('162 actual reserve at the Stairs pocket edge: '+lowest.air+'/600');
  await j.drive([L],18);await j.drive([],12);
  const resuming=await lineRead(page);
  expect(resuming).toMatchObject({room:STAIRS,wet:false,hp:5,deaths:0});
  expect(resuming.air).toBeGreaterThan(lowest.air);
  await j.walk(44.5,.21);await j.drive([],100);await lineAt(j,STAIRS,43);
  await j.capture(info,'162-native-Stairs-low-air-refuge-fully-refills');
  for(const f of [46,48])await dropLine(j,STAIRS,f);
  await stairsToLine(j);await homeLandingToLineFloor(j);
  const end=await lineAt(j,LINE,27);
  expect(end.flags).toEqual(initial.flags);
  expect(lineInventory(end)).toEqual(lineInventory(initial));
});
