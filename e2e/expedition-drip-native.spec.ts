import { quietPassages } from './quiet-passages';
import {test,expect} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import {BIT} from '../src/engine/input';
import {FannTouch,type FannWindow} from './fann-input';
import {acceptedTouch,auditTouches,core,D,dry,J,L,R,U} from './fixtures/well-native';
import {brace,cache,crossCrystalUpper,crystal,drip,dripBoot,enterDrip,enterHiddenCoin,fromDripChock,jumpOpenGap,
  leaveDrip,observeDrip,outOfHiddenCoin,pulseExit,toDripChock,whileWarned} from './fixtures/drip-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('Drip • actual dry walk and active Dash fit both faces before the chock',async({page},info)=>{
  const j=await dripBoot(page);
  expect(await j.boot()).toMatchObject({room:crystal,bottom:28,...dry});
  await crossCrystalUpper(j);
  await j.walk(147,.18);
  await pulseExit(j,R,drip);
  const before=await observeDrip(page);
  expect(before).toMatchObject({room:drip,y:11,flag:0,deck:{active:false,oneWay:true},east:false,visitedPool:false,
    coins:41,collected:[],hiddenSense:false,hazard:[expect.objectContaining({x:57,w:3,every:95})]});
  await j.capture(info,'drip-real-crystal-walk-entry');
  await j.walk(2.55,.19);
  await pulseExit(j,L,crystal);
  await j.walk(147.45,.20);
  await j.drive([R,'KeyC'],1);
  expect((await observeDrip(page)).playerMode).toBe('dash');
  await j.through([],drip,9);
  await j.drive([],48);
  await j.stand(drip,11);
  await j.walk(2.4,.18);
  await j.drive([L,'KeyC'],1);
  expect((await observeDrip(page)).playerMode).toBe('dash');
  await j.through([],crystal,9);
  await j.drive([],52);
  await j.stand(crystal,28);
  await j.capture(info,'drip-true-dash-arrival-back-at-crystal');
  const after=await observeDrip(page);
  expect(after).toMatchObject({room:crystal,flag:0,flags:before.flags,hp:5,coins:41,cachePersisted:false});
});

test('Drip • actual grounded strike saves once, deck engages only after its animation and rocks stop',async({page},info)=>{
  test.setTimeout(170_000);
  const j=await dripBoot(page,{abilities:[...core,'light']},'tg');
  await j.boot();
  await enterDrip(j);
  await toDripChock(j);
  const before=await observeDrip(page);
  expect(before).toMatchObject({room:drip,flag:0,deck:{active:false},grounded:true,coins:41,cachePersisted:false});
  await whileWarned(j,page);
  await j.capture(info,'drip-real-warn-and-retracted-span');
  await j.drive([U],62);
  await j.drive(['KeyV'],33);
  const ray=await observeDrip(page);
  expect(ray.light).toBeLessThan(before.light);
  await j.drive(['KeyF'],3);
  await j.drive([],30);
  await j.drive([J],15);
  await j.drive([D,'KeyX'],13);
  await j.drive([],32);
  await j.stand(drip,12);
  await j.drive([L],1);
  await j.drive(['KeyX'],3);
  await j.drive([],29);
  expect(await observeDrip(page)).toMatchObject({room:drip,flag:0,deck:{active:false},writes:before.writes});

  const charge=(await observeDrip(page)).light;
  await j.drive(['KeyV'],Math.ceil(charge/.0025)+16);
  expect(await observeDrip(page)).toMatchObject({light:0,lighting:false,flag:0});
  await j.capture(info,'drip-real-zero-light-before-chock');
  await j.drive([R],1);
  await j.drive(['KeyX'],1);
  for(let i=0;i<12&&(await observeDrip(page)).flag===0;i++)await j.drive([],1);
  const fresh=await observeDrip(page);
  expect(fresh).toMatchObject({room:drip,flag:1,deck:{active:false,oneWay:true},writes:before.writes+1,coins:41,
    cachePersisted:false,flags:before.flags});
  expect(fresh.toast).toMatch(/Фона баромад/iu);
  expect(await j.save()).toMatchObject({flags:{[brace]:1},coins:41,collected:[]});
  await j.capture(info,'drip-strike-saves-before-planks-meet');
  await j.drive([],36);
  expect(await observeDrip(page)).toMatchObject({deck:{active:true,oneWay:true},flag:1,writes:before.writes+1});
  await j.capture(info,'drip-stabilized-deck-and-grate');
  await j.drive([],86);
  for(let i=0;i<10;i++){
    await j.drive([],21);
    expect((await observeDrip(page)).rock).toEqual([]);
  }
  await j.drive([U],2);
  await j.drive([],17);
  expect((await observeDrip(page)).toast).toMatch(/Ҷаҳида гузаштам/iu);
  await j.drive(['KeyX'],4);
  await j.drive([],27);
  expect((await observeDrip(page)).writes).toBe(before.writes+1);

  await j.walk(58.5,.24);
  await j.stand(drip,12);
  await j.capture(info,'drip-physically-standing-on-seated-span');
  await j.walk(63,.25);
  await j.walk(53.2,.25);
  await fromDripChock(j);
  await leaveDrip(j);
  expect(await j.boot()).toMatchObject({room:crystal,bottom:28,...dry});
  await enterDrip(j);
  expect(await observeDrip(page)).toMatchObject({
    room:drip,flag:1,deck:{active:true},rock:[],coins:41,cachePersisted:false,flags:before.flags,
  });
});

test('Drip • ordinary timed jump bypasses the retracted deck; the hidden old +5 pays once with a true return',async({page},info)=>{
  test.setTimeout(180_000);
  const j=await dripBoot(page,{abilities:['swim'],flags:{fann_echo_addressed:1,h_hatch:1,'map:secrets':1,'design:discover_k_pool':1,k_pool_open:1}});
  await j.boot();
  await enterDrip(j);
  await toDripChock(j);
  await jumpOpenGap(j,page,R);
  await j.capture(info,'drip-ordinary-jump-to-far-bank-without-skill');
  expect(await observeDrip(page)).toMatchObject({flag:0,deck:{active:false},coins:41,cachePersisted:false,hiddenSense:false});
  await j.walk(93.3,.22);
  await j.stand(drip,12);
  await j.capture(info,'drip-normal-east-path-no-coin-reveal');
  await j.drive(['KeyM'],2);
  await expect.poll(async()=>{await j.drive([],2); return (await observeDrip(page)).modal;}).toBe(true);
  await j.drive([],16);
  await j.drive(['Enter'],2);
  await j.drive([],40);
  await j.capture(info,'drip-map-does-not-advertise-the-purse');
  await j.drive(['Escape'],2);
  await j.drive([],8);
  expect((await observeDrip(page)).modal).toBe(false);
  // 108 opens the former east masonry; the new Pool spec exercises the real
  // reciprocal path separately. Walking the old upper terrace still pays nothing.
  expect(await observeDrip(page)).toMatchObject({room:drip,east:false,visitedPool:false,cachePersisted:false,coins:41});
  await enterHiddenCoin(j);
  expect(await observeDrip(page)).toMatchObject({room:drip,coins:46,cachePersisted:true,flag:0,collected:[cache]});
  await j.capture(info,'drip-optional-hidden-old-coins');
  await outOfHiddenCoin(j);
  await jumpOpenGap(j,page,L);
  await fromDripChock(j);
  await leaveDrip(j);
  const raw=await j.save();
  expect(raw.coins).toBe(46);
  expect(raw.collected.filter(c=>c===cache)).toEqual([cache]);
  expect(await j.boot()).toMatchObject({room:crystal,coins:46,...dry});
  await enterDrip(j);
  await toDripChock(j);
  await jumpOpenGap(j,page,R);
  await enterHiddenCoin(j);
  expect(await observeDrip(page)).toMatchObject({room:drip,coins:46,cachePersisted:true,collected:[cache],visitedPool:false});
  await outOfHiddenCoin(j);
});

test('Drip • a legacy engaged key restores without light and does not solve unrelated routes',async({page},info)=>{
  const j=await dripBoot(page,{abilities:['swim'],flags:{[brace]:1,fann_echo_addressed:1},coins:57,collected:['old-landing-record']},'en');
  await j.boot();
  await enterDrip(j);
  const before=await observeDrip(page);
  expect(before).toMatchObject({deck:{active:true},flag:1,abilities:['swim'],coins:57,rock:[],east:false,visitedPool:false});
  await toDripChock(j);
  await j.drive([U],2);
  await j.drive([],14);
  expect((await observeDrip(page)).toast).toMatch(/waited so you could get back/iu);
  await j.walk(58.5,.23);
  await j.stand(drip,12);
  expect(await observeDrip(page)).toMatchObject({coins:57,flags:before.flags,collected:['old-landing-record'],writes:before.writes});
  await j.capture(info,'drip-legacy-support-without-light-or-dash');
});

test('Drip • live lower beetle telegraphs; ordinary move and supported rack avoid it',async({page},info)=>{
  const j=await dripBoot(page,{abilities:['swim']});
  await j.boot();
  await enterDrip(j);
  await j.walk(28.45,.18);
  await j.stand(drip,11);
  const initial=(await observeDrip(page)).bugs[0];
  expect(initial).toMatchObject({alive:true});
  for(let i=0;i<95;i++){
    const current=await observeDrip(page);
    expect(current).toMatchObject({room:drip,hp:5,deaths:0,coins:41});
    if(current.bugs[0]?.tell>0)break;
    await j.drive([],3);
  }
  const tell=(await observeDrip(page)).bugs[0];
  expect(tell).toMatchObject({alive:true,state:1});
  expect(tell.tell).toBeGreaterThan(0);
  expect(tell.x).not.toBe(initial.x);
  await j.capture(info,'drip-visible-beetle-tell-below-supported-rack');
  await j.drive([J,L],15);
  await j.drive([],33);
  expect(await observeDrip(page)).toMatchObject({room:drip,hp:5,deaths:0,bugs:[expect.objectContaining({alive:true})]});
  await j.capture(info,'drip-ordinary-retreat-without-killing-beetle');
  await toDripChock(j);
  expect(await observeDrip(page)).toMatchObject({room:drip,flag:0,hp:5,deaths:0,bugs:[expect.objectContaining({alive:true})]});
});

test('Drip • trusted thumb enters and exits the two real faces; real Attack can release the chock',async({browser,baseURL},info)=>{
  test.setTimeout(140_000);
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  type W=Window&{__loop:Loop};
  try{
    const page=await c.newPage();
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    await auditTouches(page);
    const j=await dripBoot(page,{routeGuidance:'explore'},'en');
    await j.boot();
    await crossCrystalUpper(j);
    const before=await audit();
    const t=new FannTouch(page,await c.newCDPSession(page));
    await j.runLive();
    try{
      await t.stick(42,0);
      await t.mask(BIT.right);
      await expect.poll(async()=>(await j.state()).room,{timeout:5000}).toBe(drip);
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as W).__loop.stop());
    }
    await j.drive([],52);
    await j.stand(drip,11);
    await j.capture(info,'drip-settled-mobile-crystal-entry');
    expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    await j.walk(3.15,.23);
    await acceptedTouch(page,j,info,'drip-trusted-west-return','left',async()=>(await j.state()).room===crystal);
    await j.drive([],52);
    await j.stand(crystal,28);
    await j.capture(info,'drip-settled-mobile-crystal-return');
    await j.through([R],drip,100);
    await j.drive([],52);
    await toDripChock(j);
    const attackBefore=await audit();
    await j.runLive();
    try{
      await t.button('attack');
      await t.mask(BIT.attack);
      await expect.poll(async()=>(await observeDrip(page)).flag,{timeout:5000}).toBe(1);
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as W).__loop.stop());
    }
    expect(await audit()).toMatchObject({keyboard:attackBefore.keyboard,synthetic:0,maxActive:1});
    await j.drive([],27);
    expect(await observeDrip(page)).toMatchObject({deck:{active:true},flag:1,cachePersisted:false});
    await j.capture(info,'drip-true-touch-side-strike');
    expect(await observeDrip(page)).toMatchObject({hp:5,deaths:0});
  }finally{await c.close();}
});
