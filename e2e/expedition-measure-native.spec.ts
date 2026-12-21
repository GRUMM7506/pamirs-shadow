import {test,expect,type Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Loop} from '../src/engine/loop';
import {FannTouch,type FannWindow} from './fann-input';
import {acceptedTouch,auditTouches,core,dry,J,L,R,shrine,U,wellBoot,type WellNative} from './fixtures/well-native';
import {acquireShrineLight,day,dayDownToMarket,enterOldMarket,enterWorkshop,finishOrder,m,market,measureBoot,
  readMeasure,shutters,toZarrina,workDownTo,workEast,workshop,workWestProbe,zarrinaToDaylight} from './fixtures/measure-native';

test.use({serviceWorkers:'block'});
const unsolved={quest:1,pin:0,verified:0,coins:41,visitedFuture:[]};
const sideKey=(part:'left'|'right')=>part==='left'?1:2;
const rightLean=(scale:number|null)=>expect(scale).toBeGreaterThan(7);

async function panPlace(page:Page,j:WellNative,part:'left'|'right'){
  await workDownTo(j,part);
  await j.drive([U],2);
  await j.drive([],26);
  const pose=await readMeasure(page);
  expect(pose).toMatchObject({room:workshop,y:26,grounded:true,wet:false,...unsolved,[part]:1,sample:sideKey(part)});
  rightLean(pose.scale);
  return pose;
}

test('Measure • earned Light, interrupted order, both normal Daylight routes and a real Workshop roundtrip',async({page,browser,baseURL},info)=>{
  test.setTimeout(260_000);
  // Measure the genuine gift separately. Only recorded abilities are carried
  // into a legal Daylight checkpoint; not a continuous Shrine–Daylight run.
  const scout=await browser.newContext({baseURL,serviceWorkers:'block'});
  let carried:Awaited<ReturnType<typeof acquireShrineLight>>;
  try{
    const source=await scout.newPage();
    const s=await wellBoot(source);
    expect(await s.boot()).toMatchObject({room:shrine,...dry});
    expect((await s.save()).abilities).not.toContain('light');
    carried=await acquireShrineLight(s);
    await s.capture(info,'measure-actual-shrine-gift');
  }finally{ await scout.close(); }
  const j=await measureBoot(page,{abilities:carried});
  expect(await j.boot()).toMatchObject({room:day,bottom:11,...dry});
  await j.drive([L],70);
  expect(await readMeasure(page)).toMatchObject({room:day,quest:0,shutters:0,westRock:false,coins:41});
  await j.capture(info,'measure-gate-shut-no-standard');
  await enterOldMarket(j);
  await toZarrina(j);
  const final=await finishOrder(j,page,false);
  expect(final.text).toMatch(/эталон|гирей/iu);
  await j.capture(info,'measure-standard-last-line-not-awarded');

  expect(await j.boot()).toMatchObject({room:day,bottom:11,...dry});
  expect((await j.save()).flags[m.quest]??0).toBe(0);
  await j.drive([L],70);
  expect(await readMeasure(page)).toMatchObject({room:day,quest:0,shutters:1});
  await enterOldMarket(j);
  await toZarrina(j);
  await finishOrder(j,page,true);
  await zarrinaToDaylight(j);
  await enterWorkshop(j);
  expect(await readMeasure(page)).toMatchObject({room:workshop,quest:1,left:0,right:0,sample:0,pin:0,verified:0,
    shutters:1,coins:41,westRock:true,visitedFuture:[]});
  await j.capture(info,'measure-real-entry-from-daylight-after-final-line');
  await workWestProbe(j,page);
  await panPlace(page,j,'left');
  await panPlace(page,j,'right');
  await workWestProbe(j,page);
  await j.capture(info,'measure-after-both-west-still-stone');
  await workEast(j);
  await j.through([R],day,95);
  await j.drive([],58);
  await j.stand(day,11);
  await j.capture(info,'measure-return-actual-daylight-upper');
  expect(await j.save()).toMatchObject({coins:41,flags:{[m.quest]:1,[m.left]:1,[m.right]:1,[m.sample]:2,[shutters]:1}});
  expect((await j.save()).flags[m.pin]??0).toBe(0);
  expect((await j.save()).flags[m.verified]??0).toBe(0);
  await enterOldMarket(j);
  await toZarrina(j);
  await j.drive([U],2);
  await j.drive([],14);
  const marketAfter=await readMeasure(page);
  expect(marketAfter).toMatchObject({room:market,...unsolved,left:1,right:1,modal:false});
  expect(marketAfter.toast).toMatch(/на западе камень.*обратно/iu);
  expect(marketAfter.toast).not.toMatch(/под балк|клин|открыл/iu);
  await j.capture(info,'measure-zarrina-knows-west-is-still-stone');
  expect(await j.boot()).toMatchObject({room:day,bottom:11,...dry});
  await enterWorkshop(j);
  const reload=await readMeasure(page);
  expect(reload).toMatchObject({...unsolved,left:1,right:1,sample:2,shutters:1,westRock:true});
  rightLean(reload.scale);
});

for(const [language,first] of [['tg','left'],['en','right']] as const){
  test('Measure • real pans independently and repeatedly record '+language+' '+first+'; both only lean right',async({page},info)=>{
    test.setTimeout(180_000);
    const other=first==='left'?'right':'left';
    const only={quest:1,[first]:1,[other]:0,sample:sideKey(first),pin:0,verified:0};
    const j=await measureBoot(page,{flags:{[m.quest]:1},routeGuidance:language==='en'?'help':'hints'},language);
    expect(await j.boot()).toMatchObject({room:day,bottom:11,...dry});
    await enterWorkshop(j);
    const before=await readMeasure(page);
    expect(before).toMatchObject({lang:language,...unsolved,left:0,right:0,sample:0});
    await workDownTo(j,first);
    await j.drive([J],2);
    expect((await j.state()).grounded).toBe(false);
    await j.drive([U],2);
    expect(await readMeasure(page)).toMatchObject({left:0,right:0,sample:0});
    await j.drive([],47);
    const firstResult=await panPlace(page,j,first);
    expect(firstResult).toMatchObject(only);
    expect(firstResult.toast).toMatch(language==='tg'?/Санҷиши аввал.*рост/iu:/First weighing.*right/iu);
    await j.capture(info,'measure-first-pan-'+language);
    await j.drive([U],2);
    await j.drive([],10);
    const repeated=await readMeasure(page);
    expect(repeated).toMatchObject(only);
    expect(repeated.toast).toMatch(language==='tg'?/натиҷаи ин палла/iu:/same reading/iu);
    expect(await j.save()).toMatchObject({flags:{[m[first]]:1,[m.sample]:sideKey(first)}});
    expect((await j.save()).flags[m[other]]??0).toBe(0);

    await workEast(j);
    await j.through([R],day,80);
    await j.drive([],37);
    await enterWorkshop(j);
    expect(await readMeasure(page)).toMatchObject(only);
    const both=await panPlace(page,j,other);
    expect(both).toMatchObject({...unsolved,left:1,right:1});
    expect(both.toast).toMatch(language==='tg'?/ғарб санг аст.*баргард/iu:/west is solid stone.*return/iu);
    expect(both.toast).not.toMatch(/wedge|under the beam|фонак|зери болор/iu);
    await j.capture(info,'measure-both-pans-shared-tilt-'+language);
    await workWestProbe(j,page);
    await workEast(j);
    await j.through([R],day,100);
    await j.drive([],58);
    await j.stand(day,11);
    await enterWorkshop(j);
    const reentered=await readMeasure(page);
    expect(reentered).toMatchObject({...unsolved,left:1,right:1,sample:sideKey(other),shutters:0,westRock:true});
    rightLean(reentered.scale);
    expect(await j.save()).toMatchObject({flags:{[m.left]:1,[m.right]:1,[m.sample]:sideKey(other)}});
    await dayDownToMarketAfterWorkshop(j);
  });
}

async function dayDownToMarketAfterWorkshop(j:WellNative){
  await workEast(j);
  await j.through([R],day,100);
  await j.drive([],58);
  await dayDownToMarket(j);
  await j.drive([R],94);
  expect(await j.state()).toMatchObject({room:day,bottom:45,...dry,grounded:true});
}

test('Measure • archived Workshop address without the order recovers on real dry Daylight floor',async({page})=>{
  const j=await measureBoot(page,{room:workshop,saveId:workshop,coins:41,collected:['old-measure-retained'],
    flags:{[m.left]:1,[m.sample]:1,[shutters]:1}});
  expect(await j.boot()).toMatchObject({room:day,bottom:11,...dry,grounded:true,collected:['old-measure-retained']});
  expect(await readMeasure(page)).toMatchObject({room:day,quest:0,left:1,right:0,sample:1,shutters:1,coins:41});
  await j.drive([L],90);
  expect(await j.state()).toMatchObject({room:day,bottom:11,...dry,grounded:true});
});

test('Measure • trusted one-thumb roundtrip across the real upper seam, lower wheel still absent',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await measureBoot(page,{flags:{[m.quest]:1},abilities:[...core]},'tg');
    expect(await j.boot()).toMatchObject({room:day,bottom:11,...dry});
    await acceptedTouch(page,j,info,'measure-touch-left-seam','left',async()=>(await j.state()).room===workshop);
    await j.drive([],58);
    await j.stand(workshop,11);
    await j.capture(info,'measure-touch-settled-workshop-pavilion');
    const t=new FannTouch(page,await c.newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const previous=await audit();
    await j.runLive();
    await t.stick(43,0);
    try{
      await t.mask(BIT.right);
      await expect.poll(async()=>(await j.state()).room,{timeout:5500}).toBe(day);
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as Window&{__loop:Loop}).__loop.stop());
    }
    await j.drive([],58);
    await j.stand(day,11);
    expect(await readMeasure(page)).toMatchObject({quest:1,shutters:0,coins:41,left:0,right:0,verified:0});
    const controls=await audit();
    expect(controls).toMatchObject({keyboard:previous.keyboard,synthetic:0,maxActive:1});
    expect(controls.trusted.pointerdown).toBeGreaterThan(previous.trusted.pointerdown??0);
    await j.capture(info,'measure-touch-return-settled-daylight');
  }finally{await c.close();}
});

test('Measure • a prior wedge marker cannot falsely verify, repair or pay in the unfinished west',async({page},info)=>{
  const j=await measureBoot(page,{flags:{[m.quest]:1,[m.left]:1,[m.right]:1,[m.pin]:1,[m.sample]:2},abilities:[...core,'light','double','wall','hook']});
  await j.boot();
  await enterWorkshop(j);
  await workDownTo(j,'left');
  await j.drive([U],2);
  await j.drive([],25);
  const r=await readMeasure(page);
  expect(r).toMatchObject({quest:1,left:1,right:1,pin:1,verified:0,coins:41,visitedFuture:[],westRock:true});
  rightLean(r.scale);
  expect(r.toast).toMatch(/на западе камень/iu);
  expect((await j.save()).flags[m.verified]??0).toBe(0);
  await workWestProbe(j,page);
  await j.capture(info,'measure-old-pin-no-repair-or-verification');
});

test('Measure • Exploration reports the physical reading, not directions or the unfinished mechanism',async({page},info)=>{
  const j=await measureBoot(page,{flags:{[m.quest]:1,[m.right]:1,[m.sample]:2},routeGuidance:'explore'});
  await j.boot();
  await enterWorkshop(j);
  const both=await panPlace(page,j,'left');
  expect(both).toMatchObject({left:1,right:1,quest:1,westRock:true,coins:41});
  expect(both.toast).toMatch(/стрелка клонится вправо.*сплошная кладка/iu);
  expect(both.toast).not.toMatch(/вернис|обратно|шахт|клин|под балк|открыл/iu);
  await j.capture(info,'measure-exploration-observation-only');
});
