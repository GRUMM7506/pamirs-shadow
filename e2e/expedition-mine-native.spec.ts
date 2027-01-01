import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import {auditTouches,acceptedTouch,dry,D,J,U} from './fixtures/well-native';
import {pool} from './fixtures/pool-native';
import {ascendOrdinary,climbMiddle,climbToHatch,closedDepotSide,dark,depot,depotFromMine,dropIntoMine,enterMineFromPool,hatch,letter,metro,mine,mineAxis,mineBoot,purse,rating,readMine,readMineCounterweight,returnToPool,secret,yard,yardSide} from './fixtures/mine-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('Old Mine • true lower Pool reciprocal requires neither Double nor hatch',async({page},info)=>{
  const j=await mineBoot(page,pool,{abilities:[]});
  await j.boot();
  await enterMineFromPool(page,j);
  expect(await readMine(page)).toMatchObject({room:mine,flags:{[hatch]:0,[letter]:0},double:false,coins:41,collected:[],found:false});
  await j.capture(info,'mine-real-lower-entry-without-double');
  await returnToPool(j);
  expect(await readMine(page)).toMatchObject({room:pool,flags:{[hatch]:0,[letter]:0},hasReward:false,found:false});
  await j.capture(info,'mine-real-lower-reciprocal-return-to-pool');
});

test('Old Mine • the earlier real Depot route reaches a closed hatch without repairing it',async({page},info)=>{
  const flags:SaveData['flags']={'boss:serpent':1,c_depot_gate:1,c_dispatch_done:1,c_caller_met:1};
  const j=await mineBoot(page,metro,{abilities:['double'],flags});
  await j.boot();
  await closedDepotSide(j);
  const closed=await readMine(page);
  expect(closed).toMatchObject({room:depot,flags:{[hatch]:0,c_depot_gate:1,c_dispatch_done:1},coins:41,hasReward:false});
  expect(closed.visited).not.toContain(mine);
  await j.capture(info,'mine-depot-hatch-physically-closed-from-above');
  await j.drive([J],24);
  await j.drive([],23);
  const recovered=await j.state();
  expect(recovered).toMatchObject({room:depot,grounded:true,bottom:11,wet:false,air:600,deaths:0});
  expect(recovered.hp,'ordinary recovery may take one fair hit only from the legacy drone').toBeGreaterThanOrEqual(4);
  await j.walk(19,.21);
  expect(await readMine(page)).toMatchObject({room:depot,feet:11,flags:{[hatch]:0,'qi:let_bobo':0},
    tags:expect.arrayContaining(['let_bobo'])});
  await j.capture(info,'mine-closed-depot-still-reaches-original-mail-floor');
});

for(const missing of [dark,hatch,rating]){
  test('Old Mine • real west Yard face blocks if '+missing+' is missing',async({page},info)=>{
    const flags={[dark]:1,[hatch]:1,[rating]:1,[missing]:0};
    const j=await mineBoot(page,yard,{abilities:['double','dash','pogo','hook','light'],flags});
    await j.boot();
    const before=await readMine(page);
    await yardSide(j,false);
    const after=await readMine(page);
    expect(after).toMatchObject({room:yard,flags:before.flags,coins:41,collected:[],hasReward:false,found:false});
    expect(after.visited).not.toContain(mine);
    await j.capture(info,'mine-yard-missing-'+missing.replace(':','-'));
  });
}

for(const missing of [dark,hatch,rating]){
  test('Old Mine • real east Mine face also blocks if '+missing+' is missing',async({page},info)=>{
    test.setTimeout(160_000);
    const flags={[dark]:1,[hatch]:1,[rating]:1,[missing]:0};
    const j=await mineBoot(page,pool,{abilities:['double','dash','pogo','hook','light'],flags});
    await j.boot();
    await enterMineFromPool(page,j);
    await climbMiddle(page,j,true);
    await j.walk(56.65,.2);
    await j.stand(mine,28);
    const before=await readMine(page);
    await j.drive(['ArrowRight','KeyC'],105);
    const blocked=await readMine(page);
    expect(blocked,JSON.stringify(blocked)).toMatchObject({
      room:mine,feet:28,hp:5,flags:before.flags,found:false,hasReward:false,coins:41,
    });
    expect(blocked.visited).not.toContain(yard);
    await j.capture(info,'mine-inner-yard-missing-'+missing.replace(':','-'));
  });
}

test('Old Mine • historical fully earned shortcut admits a granted old Yard slot and returns',async({page},info)=>{
  const flags={[dark]:1,[hatch]:1,[rating]:1,'qi:let_bobo':1};
  const j=await mineBoot(page,yard,{abilities:[],flags});
  await j.boot();
  await yardSide(j,true);
  const arrived=await readMine(page);
  expect(arrived).toMatchObject({room:mine,feet:28,double:false,flags,coins:41,collected:[],found:false});
  expect(arrived.collected).not.toContain(purse);
  await j.capture(info,'mine-previously-earned-yard-shortcut');
  await j.through(['ArrowRight'],yard,110);
  await j.drive([],48);
  expect(await j.state()).toMatchObject({room:yard,...dry});
});

test('Old Mine • trusted thumb travels earned west Yard face without adding progression',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const flags={[dark]:1,[hatch]:1,[rating]:1};
    const j=await mineBoot(page,yard,{abilities:[],flags,routeGuidance:'explore'},'tg');
    await j.boot();
    await j.walk(2.7,.21);
    await acceptedTouch(page,j,info,'mine-real-thumb-yard-face','left',async()=>(await j.state()).room===mine);
    await j.drive([],48);
    const reached=await readMine(page);
    expect(reached).toMatchObject({room:mine,feet:28,hp:5,flags,coins:41,deaths:0,found:false});
    await j.capture(info,'mine-settled-thumb-arrival-on-side-bridge');
  }finally{await c.close();}
});

test('Old Mine • Double is physically necessary before the inner lever; old stage flags stay unchanged on a miss',async({page},info)=>{
  test.setTimeout(160_000);
  const j=await mineBoot(page,pool,{abilities:[]});
  await j.boot();
  await enterMineFromPool(page,j);
  await climbMiddle(page,j);
  await j.walk(44.6,.2);
  await j.stand(mine,12);
  const before=await readMine(page);
  await j.drive([J],19);
  await j.drive([],1);
  await j.drive([J,U],22);
  await j.drive([],38);
  await j.stand(mine,12);
  expect(await readMine(page)).toMatchObject({
    room:mine,double:false,flags:before.flags,writes:before.writes,coins:41,found:false,hasReward:false,
  });
  await j.capture(info,'mine-no-double-fails-only-at-top-rise');
});

test('Old Mine • only actual grounded Up after real Double opens lasting Depot hatch, both ways',async({page},info)=>{
  test.setTimeout(210_000);
  const j=await mineBoot(page,pool,{abilities:['double','light']},'en');
  const origin=await j.boot();
  expect(origin).toMatchObject({room:pool,...dry});
  await enterMineFromPool(page,j);
  await climbMiddle(page,j);
  await climbToHatch(page,j);
  const before=await readMine(page);
  expect(before).toMatchObject({room:mine,feet:6,double:true,flags:{[hatch]:0},hasReward:false,found:false});
  expect(await readMineCounterweight(page)).toMatchObject({active:false,py:49,target:49});
  await j.capture(info,'mine-double-lands-by-closed-hatch');
  await j.drive(['KeyX'],4);
  await j.drive([],32);
  await j.drive(['KeyV'],10);
  await j.drive([],12);
  expect(await readMine(page)).toMatchObject({flags:before.flags,writes:before.writes});

  // Try the actual top body against the closed grate without activating the lever.
  await j.drive([J],30);
  await j.drive([],28);
  expect(await readMine(page)).toMatchObject({room:mine,feet:6,flags:{[hatch]:0},writes:before.writes});
  await j.capture(info,'mine-locked-depot-face-physical-from-below');
  await j.stand(mine,6);
  await j.walk(44.58,.2);
  await j.drive([U],1);
  await j.drive([],16);
  const opened=await readMine(page);
  expect(opened).toMatchObject({room:mine,feet:6,flags:{[hatch]:1},writes:before.writes+1,hasReward:false,found:false});
  expect(await readMineCounterweight(page)).toMatchObject({active:true,py:49,target:49});
  expect(opened.hint).toMatch(/hatch to the Depot is open/iu);
  expect(await j.save()).toMatchObject({flags:{[hatch]:1},coins:41});
  await j.capture(info,'mine-actual-grounded-up-latched');
  await j.drive([U],1);
  await j.drive([],12);
  expect(await readMine(page)).toMatchObject({flags:{[hatch]:1},writes:opened.writes});
  await ascendOrdinary(j,[3]);
  await depotFromMine(j);
  expect(await readMine(page)).toMatchObject({room:depot,flags:{[hatch]:1},hasReward:false,
    tags:expect.arrayContaining(['let_bobo'])});
  await j.capture(info,'mine-real-up-arrival-in-depot-old-letter-present');
  await dropIntoMine(j);
  expect(await readMine(page)).toMatchObject({room:mine,flags:{[hatch]:1},coins:41,hasReward:false});
  await j.capture(info,'mine-real-drop-from-depot-after-hatch');
  expect(await j.boot()).toMatchObject({room:pool,...dry});
  await enterMineFromPool(page,j);
  expect(await readMine(page)).toMatchObject({room:mine,flags:{[hatch]:1},hasReward:false,found:false});
});

test('Old Mine • historical city slot retains an earned Depot hatch without Double',async({page},info)=>{
  const flags={[hatch]:1,'qi:let_bobo':1,'boss:serpent':1,c_dispatch_done:1};
  const j=await mineBoot(page,metro,{abilities:[],flags,collected:['qitem:c_depot:let_bobo']});
  await j.boot();
  await j.through(['ArrowLeft'],depot,100);
  await j.drive([],48);
  await dropIntoMine(j);
  expect(await readMine(page)).toMatchObject({room:mine,double:false,flags,coins:41,collected:['qitem:c_depot:let_bobo'],hasReward:false});
  await depotFromMine(j);
  await j.capture(info,'mine-old-open-depot-no-double-reciprocal');
});

test('Old Mine • deliberate body entry reaches archived letter and +15 once, unlike the normal lower track',async({page},info)=>{
  test.setTimeout(185_000);
  const j=await mineBoot(page,pool,{abilities:['light'],routeGuidance:'explore',flags:{'map:secrets':1}});
  await j.boot();
  await enterMineFromPool(page,j);
  await mineAxis(j,31.5);
  await j.drive([],10);
  await j.drive(['ArrowRight',J],17);
  await j.drive([],24);
  await j.stand(mine,76);
  await j.walk(49.4,.21);
  await j.stand(mine,76);
  await j.drive([D],25);
  await j.drive([],20);
  await j.stand(mine,81);
  await j.walk(51.22,.20);
  await j.drive(['KeyV'],7);
  await j.capture(info,'mine-no-secret-shine-before-false-face');
  expect(await readMine(page)).toMatchObject({room:mine,coins:41,hasReward:false,found:false,flags:{[hatch]:0,[letter]:0}});
  await j.drive(['KeyM'],2);
  await expect.poll(async()=>{await j.drive([],2);return (await readMine(page)).modal;}).toBe(true);
  await j.drive([],15);
  await j.drive(['Enter'],2);
  await j.drive([],36);
  await j.capture(info,'mine-old-map-does-not-reveal-concealed-reward');
  await j.drive(['Escape'],2);
  await j.drive([],9);
  await j.walk(55,.20);
  await j.drive(['KeyX'],2);
  await j.drive([],30);
  await j.walk(56.48,.22);
  await j.drive([],30);
  const got=await readMine(page);
  expect(got,JSON.stringify(got)).toMatchObject({room:mine,coins:56,hasReward:true,found:true,flags:{[hatch]:0,[letter]:1}});
  expect(got.collected).toEqual(expect.arrayContaining([secret,purse]));
  await j.capture(info,'mine-actual-historical-letter-and-purse');
  await j.walk(38.1,.21);
  await j.drive(['ArrowLeft',J],20);
  await j.drive([],28);
  await j.stand(mine,79);
  await returnToPool(j);
  expect(await j.boot()).toMatchObject({room:pool,coins:56,...dry});
  await enterMineFromPool(page,j);
  await mineAxis(j,31.5);
  await j.drive([],10);
  await j.drive(['ArrowRight',J],17);
  await j.drive([],24);
  await j.stand(mine,76);
  await j.walk(49.4,.21);
  await j.drive([D],25);
  await j.drive([],20);
  await j.walk(56.4,.22);
  await j.drive(['KeyX'],2);
  await j.drive([],32);
  expect(await readMine(page)).toMatchObject({coins:56,flags:{[hatch]:0,[letter]:1},found:true});
  const replay=await j.save();
  expect(replay.collected.filter(key=>key===purse)).toEqual([purse]);
});
