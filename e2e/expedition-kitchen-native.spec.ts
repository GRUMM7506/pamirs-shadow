import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { MOVE } from '../src/config';
import { BIT } from '../src/engine/input';
import { HOME } from '../src/world/flooded-home';
import { auditTouches,FannTouch,type FannWindow } from './fann-input';
import type { CaissonNative } from './fixtures/caisson-native';
import { bell,bellSlot,kitchen,kitchenAdvance,kitchenBoot,kitchenDialog,kitchenJournal,kitchenRead,kitchenUp,L,R,talkGulchehra,U,type KitchenRoute } from './fixtures/kitchen-native';

test.use({serviceWorkers:'block'});
const dry={wet:false,flow:0,air:MOVE.airMax,hp:5,deaths:0};
const route:KitchenRoute={
  // Player-centre waypoints from the native route. Test inputs keep to water
  // between real dry air stops; they never place the player.
  deckToBellAir:async j=>{
    await j.axes('Bell east deck to the existing raised stair',bell,[[L,'x','less',37.55,130]]);
    await j.drive([L,'Space'],16);
    await j.axes('Jump over old Bell stair into its main column',bell,[[L,'x','less',32.3,95]]);
    await j.waterLeg('Approach new west air from the live upper column',bell,
      [[13.65,11.75,.36,.23,235],[13.65,23.85,.34,.23],[5.8,23.85,.34,.23]],true);
    return j.pocket('Bell west dry refuel before Kitchen');
  },
  bellAirToSeam:j=>j.waterLeg('Leave Bell west air after a real breath',bell,[[5.8,25.25,.35,.23],[2.1,25.25,.33,.23]],true),
  bellSeamToAir:async j=>{
    await j.waterLeg('Travel inward from the Guide Bell west seam',bell,[[5.8,25.25,.36,.23]],true);
    return j.pocket('Bell west air after Kitchen return');
  },
  kitchenSeamToAir:async j=>{
    await j.waterLeg('Swim in at east mouth below the first kitchen refuge',kitchen,[[81.75,9.72,.39,.25]],true);
    return j.pocket('First Kitchen dry air');
  },
  kitchenAirToSeam:j=>j.waterLeg('Leave the kitchen air by the wet eastern throat',kitchen,[[81.75,9.98,.36,.13],[87.3,9.98,.34,.14]],true),
  entryToUnderStove:async j=>{
    await kitchenEastToMiddle(j);
    await j.pocket('Kitchen middle amber hood before west leg');
    return j.waterLeg('Descend below the workbench instead of passing through its wall',kitchen,
      [[47.75,10.55,.38,.24],[25.2,10.55,.4,.25,265],[25.2,29.8,.34,.24,225],[16.85,29.8,.4,.24]],true);
  },
  underStoveToShelf:async j=>{
    // Jump with the head dry while feet are still wet. Waiting for
    // inWater=false here misses the legitimate swim-jump window.
    await j.axes('Swim up under the real stove opening',kitchen,[[U,'y','less',27.8,130]]);
    await j.drive([R,'Space'],15);
    await j.axes('Voluntary stove reading from dry floor',kitchen,[[R,'x','more',20.6,115]]);
    await j.drive([],18);
    return j.pocket('Dry stove shelf before touching the prop');
  },
  shelfToEntryAir:async j=>{
    await j.waterLeg('Stove shelf to middle amber hood',kitchen,
      [[16.85,30.05,.37,.13],[25.2,30.05,.36,.14],[25.2,16.1,.38,.24],[41.8,10.45,.4,.24,230],[47.75,10.45,.41,.24]],true);
    await j.pocket('Refill intermediate air before returning east');
    await j.waterLeg('Middle air around the east lintel',kitchen,[[47.75,10.35,.38,.24],[71.25,10.35,.4,.24,285],[72.15,12.9,.39,.25],[81.75,12.9,.4,.24]],true);
    return j.pocket('Refill fully at departing Kitchen hood');
  },
};

function kitchenEastToMiddle(j:CaissonNative){
  return j.waterLeg('Kitchen east air around the lintel to the middle collar',kitchen,
    [[81.75,12.9,.38,.24],[72.15,12.9,.39,.24],[71.25,10.35,.4,.23],[47.75,10.35,.4,.24,285]],true);
}

async function enterAndSurface(j:CaissonNative,info:TestInfo){
  await route.deckToBellAir(j);
  await route.bellAirToSeam(j);
  expect(await j.state()).toMatchObject({room:bell,wet:true,hp:5,deaths:0});
  await j.through([L],kitchen,76);
  await j.capture(info,'kitchen-wet-mouth-physical-entry');
  expect(await route.kitchenSeamToAir(j)).toMatchObject({room:kitchen,...dry});
}

async function stone(page:Page){
  // The future side is behind the intact thick west wall. It is not a
  // long, visible, breathable branch for the player to run into.
  expect(await kitchenRead(page)).toMatchObject({room:kitchen,westStone:true,visitedStairs:false});
}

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
  await enterAndSurface(j,info);
  await j.capture(info,'kitchen-first-air-on-native-entry');

  await route.entryToUnderStove(j);
  expect(await kitchenRead(page)).toMatchObject({room:kitchen,headWet:true,seen:0});
  await kitchenUp(j);
  expect(await kitchenDialog(page)).toBeNull();
  expect(await kitchenRead(page)).toMatchObject({seen:0});
  await route.underStoveToShelf(j);
  expect(await kitchenRead(page)).toMatchObject({room:kitchen,wet:false,headWet:false,grounded:true,seen:0});
  await j.capture(info,'kitchen-dry-stove-before-voluntary-reading');
  expect(await kitchenRead(page)).toMatchObject({westStone:true,visitedStairs:false});
  await kitchenUp(j);
  expect((await kitchenDialog(page))?.size).toBe(2);
  await kitchenAdvance(page,j,true);
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:0});
  await j.capture(info,'kitchen-stove-last-line-still-unconfirmed');
  await kitchenAdvance(page,j);
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:1,coins:before.coins,protectedFlags:before.protectedFlags});
  expect((await j.save()).flags[HOME.kitchen]).toBe(1);
  await stone(page);
  await route.shelfToEntryAir(j);
  await route.kitchenAirToSeam(j);
  expect(await j.through([R],bell,75)).toMatchObject({room:bell,hp:5,deaths:0});
  expect(await route.bellSeamToAir(j)).toMatchObject({room:bell,...dry});
  await j.capture(info,'guide-bell-air-after-kitchen-return');
  await j.waterLeg('From the optional west air back to the old guided deck',bell,[
    [5.8,23.85,.34,.24],[13.65,23.85,.34,.24],[13.65,11.75,.35,.23],[31.7,11.65,.38,.24,235],
  ],true);
  await j.axes('Surface with feet wet beside the original main Bell deck',bell,[[U,'y','less',10.15,120]]);
  await j.drive([R,'Space'],19);
  await j.axes('Jump back over old Bell seawall onto the f10 board',bell,[[R,'x','more',36.8,130]]);
  await j.axes('Walk back to Gulchehra along the original deck',bell,[[R,'x','more',50.85,145]]);
  await j.drive([],13);
  expect(await kitchenRead(page)).toMatchObject({room:bell,...dry,quest:1,seen:1,grounded:true});
  expect((await talkGulchehra(page,j))?.lines[0]).toMatch(/ждала, что я вернусь/u);
  await j.capture(info,'kitchen-real-round-trip-back-to-gulchehra');
  await kitchenAdvance(page,j);
  console.log('Kitchen full physical route oxygen reserve '+j.minAir()+'/'+MOVE.airMax);
  expect(j.minAir(),'both directions keep a grace period before oxygen exhaustion').toBeGreaterThanOrEqual(60);
  await j.boot();
  expect(await kitchenRead(page)).toMatchObject({quest:1,seen:1,hp:5,coins:before.coins,protectedFlags:before.protectedFlags});
  expect(await kitchenJournal(page,j,'quest')).toMatchObject({page:'journal',home:[{hint:expect.stringMatching(/Вернись к Гулчехре.*к звонку/u),done:false}]});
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
