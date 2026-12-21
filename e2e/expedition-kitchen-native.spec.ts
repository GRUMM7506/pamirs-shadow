import { expect, test } from '@playwright/test';
import { MOVE } from '../src/config';
import { BIT } from '../src/engine/input';
import { HOME } from '../src/world/flooded-home';
import { auditTouches,FannTouch,type FannWindow } from './fann-input';
import { bell,bellSlot,kitchen,kitchenAdvance,kitchenBoot,kitchenDialog,kitchenJournal,kitchenRead,kitchenUp,L,R,talkGulchehra } from './fixtures/kitchen-native';

import { dry,enterKitchenViaBell,kitchenRoute as route,returnToGulchehraFromKitchenEast } from './fixtures/kitchen-plan';

test.use({serviceWorkers:'block'});

test('Kitchen • an unfinished talk leaves the actual Bell west grille closed',async({page},info)=>{
  const j=await kitchenBoot(page,{routeGuidance:'help'});
  expect(await kitchenRead(page)).toMatchObject({quest:0,seen:0,swim:true});
  expect(await kitchenJournal(page,j,'quest')).toMatchObject({page:'journal',home:[]});
  const guidance=await kitchenJournal(page,j,'guidance');
  expect(guidance).toMatchObject({page:'guidance',hint:expect.any(String)});
  expect(guidance.hint).not.toMatch(/кухн|Гулчехра|калитк|лестниц/iu);
  expect((await talkGulchehra(page,j))?.size).toBe(3);
  await kitchenAdvance(page,j,true);
  expect(await kitchenRead(page)).toMatchObject({quest:0,seen:0});
  expect((await j.save()).flags[HOME.quest]??0).toBe(0);
  await j.capture(info,'kitchen-offer-before-the-last-confirmation');
  await j.boot(); // A normal reload interrupts, not a synthetic close handler.
  await route.deckToBellAir(j);
  await route.bellAirToSeam(j);
  await j.drive([L],36);
  const blocked=await j.state();
  expect(blocked).toMatchObject({room:bell,hp:5,deaths:0});
  expect(blocked.x).toBeGreaterThan(1);
  expect(blocked.x).toBeLessThan(1.7);
  expect(await kitchenRead(page)).toMatchObject({quest:0,seen:0});
  await j.capture(info,'bell-closed-kitchen-grille-before-offer');
});

test('Kitchen • actual Gulchehra acceptance and dry reading survive a complete wet route and reload',async({page},info)=>{
  const j=await kitchenBoot(page,{flags:{'q:flood_record':2,lake_names_restored:1,'talk:expedition:safePier':1}});
  const before=await kitchenRead(page);
  expect((await talkGulchehra(page,j))?.size).toBe(3);
  await kitchenAdvance(page,j);
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:0,coins:before.coins,protectedFlags:before.protectedFlags});
  expect((await j.save()).flags[HOME.quest]).toBe(1);
  expect(await kitchenJournal(page,j,'quest')).toMatchObject({page:'journal',
    home:[{name:'Затопленный дом',hint:expect.stringMatching(/калиткой слева от звонка.*сухую полку/u),done:false}]});
  await enterKitchenViaBell(j,info);
  await j.capture(info,'kitchen-first-air-on-native-entry');

  await route.entryToUnderStove(j);
  expect(await kitchenRead(page)).toMatchObject({room:kitchen,headWet:true,seen:0});
  await kitchenUp(j);
  expect(await kitchenDialog(page)).toBeNull();
  expect(await kitchenRead(page)).toMatchObject({seen:0});
  await route.underStoveToShelf(j);
  expect(await kitchenRead(page)).toMatchObject({room:kitchen,wet:false,headWet:false,grounded:true,seen:0});
  await j.capture(info,'kitchen-dry-stove-before-voluntary-reading');
  expect(await kitchenRead(page)).toMatchObject({westStone:false,visitedStairs:false});
  await kitchenUp(j);
  expect((await kitchenDialog(page))?.size).toBe(2);
  await kitchenAdvance(page,j,true);
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:0});
  await j.capture(info,'kitchen-stove-last-line-still-unconfirmed');
  await kitchenAdvance(page,j);
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:1,coins:before.coins,protectedFlags:before.protectedFlags});
  expect((await j.save()).flags[HOME.kitchen]).toBe(1);
  expect(await kitchenRead(page)).toMatchObject({visitedStairs:false});
  await route.shelfToEntryAir(j);
  await returnToGulchehraFromKitchenEast(j,info);
  expect(await kitchenRead(page)).toMatchObject({room:bell,...dry,quest:1,seen:1,grounded:true});
  expect((await talkGulchehra(page,j))?.lines[0]).toMatch(/ждала, что я вернусь/u);
  await j.capture(info,'kitchen-real-round-trip-back-to-gulchehra');
  await kitchenAdvance(page,j);
  console.log('Kitchen full physical route oxygen reserve '+j.minAir()+'/'+MOVE.airMax);
  expect(j.minAir(),'both directions keep a grace period before oxygen exhaustion').toBeGreaterThanOrEqual(60);
  await j.boot();
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:1,hp:5,coins:before.coins,protectedFlags:before.protectedFlags});
  expect(await kitchenJournal(page,j,'quest')).toMatchObject({page:'journal',home:[{hint:expect.stringMatching(/лестнице западнее кухни.*скобе/u),done:false}]});
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:1,coins:before.coins,protectedFlags:before.protectedFlags});
});

test('Kitchen • no Swim cannot accept on the dry deck or replace the old Bell lever',async({page},info)=>{
  const j=await kitchenBoot(page,{abilities:['dash','pogo']});
  expect(await talkGulchehra(page,j)).toBeNull();
  expect(await kitchenRead(page)).toMatchObject({quest:0,seen:0,swim:false,grounded:true});
  await j.capture(info,'kitchen-gulchehra-no-swim');
  await j.waterLeg('Original Bell lever is reachable on the dry deck',bell,[[41.25,10.375,.23,.16]]);
  await j.drive([R],1);
  await j.drive([],3);
  // Bell accepts a hit only when the clapper is at the exposed phase.
  // Approach and retry physically, without setting simulation time.
  for(let i=0;i<10&&!(await kitchenRead(page)).protectedFlags.l_guide_done;i++){
    await j.drive(['KeyX'],1);
    await j.drive([],28);
  }
  expect(await kitchenRead(page)).toMatchObject({quest:0,seen:0,protectedFlags:{l_guide_done:1}});
});

for(const needsSwim of [false,true]){
  test(`Kitchen • legacy bad address recovers ${needsSwim?'without Swim at the Cave':'without an offer at Bell'}`,async({page})=>{
    const j=await bellSlot(page,{room:kitchen,saveId:kitchen,coins:63,
      abilities:needsSwim?['dash','pogo']:['dash','pogo','swim'],
      collected:['coins:l_pier:mooring'],flags:{[HOME.quest]:needsSwim?1:0,'fixture:unrelated':8}});
    const room=needsSwim?'l_cave':bell;
    expect(await j.boot()).toMatchObject({room,checkpoint:room,wet:false,hp:5,deaths:0,coins:63});
    expect(await j.save()).toMatchObject({room,saveId:room,coins:63,collected:['coins:l_pier:mooring'],
      flags:{[HOME.quest]:needsSwim?1:0,'fixture:unrelated':8}});
  });
}

test('Kitchen • reciprocal wet seams accept trusted one-thumb Chromium input',async({browser},info)=>{
  const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await kitchenBoot(page,{},'en');
    const offer=await talkGulchehra(page,j);
    expect(offer?.lines[0]).toMatch(/Mother turned the cups upside down/u);
    expect(offer?.speakers).toEqual(['Gulchehra','Courier','Gulchehra']);
    await kitchenAdvance(page,j,true);
    await j.capture(info,'kitchen-english-offer-on-small-touch-screen');
    await kitchenAdvance(page,j);
    const seam=async (dx:number,bit:number,to:string)=>{
      const touch=new FannTouch(page,await ctx.newCDPSession(page));
      const before=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
      await j.runLive();
      await touch.stick(dx,0);
      await touch.mask(bit);
      await expect.poll(async()=>(await j.state()).room,{timeout:5000}).toBe(to);
      await touch.release();
      const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
      expect(audit).toMatchObject({synthetic:0,keyboard:before,maxActive:1});
      expect(audit.trusted.pointerdown).toBeGreaterThan(0);
      await page.evaluate(()=>(window as unknown as FannWindow & {__loop:{stop:()=>void}}).__loop.stop());
      await j.capture(info,to===kitchen?'trusted-thumb-wet-kitchen-mouth':'trusted-thumb-wet-bell-return');
    };
    await route.deckToBellAir(j);
    await route.bellAirToSeam(j);
    await seam(-43,BIT.left,kitchen);
    expect(await route.kitchenSeamToAir(j)).toMatchObject({room:kitchen,...dry});
    await j.capture(info,'touch-kitchen-entry-air');
    await route.kitchenAirToSeam(j);
    await seam(43,BIT.right,bell);
    expect(await route.bellSeamToAir(j)).toMatchObject({room:bell,...dry});
    expect(await kitchenRead(page)).toMatchObject({quest:1,seen:0,visitedStairs:false});
    await j.capture(info,'touch-guide-bell-air-after-native-return');
  }finally{await ctx.close();}
});

test('Kitchen • Gulchehra and the Courier use Tajik lines and nameplates',async({page},info)=>{
  const j=await kitchenBoot(page,{},'tg');
  const offer=await talkGulchehra(page,j);
  expect(offer?.lines[0]).toMatch(/Модар дар ошхона пиёлаҳоро/u);
  expect(offer?.speakers).toEqual(['Гулчеҳра','Паёмрасон','Гулчеҳра']);
  await kitchenAdvance(page,j,true);
  await j.capture(info,'kitchen-tajik-offer-before-confirmation');
  expect(await kitchenRead(page)).toMatchObject({quest:0,seen:0});
  await kitchenAdvance(page,j);
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:0});
});
