import { quietPassages } from './quiet-passages';
import {test,expect,type Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {FannTouch,type FannWindow} from './fann-input';
import {acceptedTouch,auditTouches,core,dry,J,L,R,U,type WellNative} from './fixtures/well-native';
import {day,enterOldMarket,enterWorkshop,finishOrder,m,market,measureBoot,pivot,readMeasure,toZarrina,
  workDownTo,workEast,workshop,zarrinaToDaylight} from './fixtures/measure-native';
import {both,enterPivot,pinSide,pinStroke,pivotReturn,publicComparisonAge,readPivot,toPin,workshopWestAbove,
  workshopWestDown,zarrinaReturn} from './fixtures/pivot-native';
quietPassages();

test.use({serviceWorkers:'block'});
const coinRequirements={'sogd_public:open':1,'design:lift':1};
const fresh={quest:1,left:1,right:1,pin:0,verified:0,coins:41};

async function act(j:WellNative,keys:string[],n=2){
  await j.drive(keys,n);
  await j.drive([],26);
}
async function reweigh(j:WellNative,page:Page,side:'left'|'right'){
  await workDownTo(j,side);
  await act(j,[U]);
  const r=await readMeasure(page);
  expect(r).toMatchObject({room:workshop,quest:1,left:1,right:1,pin:1,verified:1,coins:41,sample:side==='left'?1:2});
  expect(Math.abs(r.scale??100)).toBeLessThan(1);
  expect(await j.save()).toMatchObject({coins:41,flags:{[m.quest]:1,[m.pin]:1,[m.verified]:1}});
}
async function workshopToMarket(j:WellNative){
  await workEast(j);
  await j.through([R],day,100);
  await j.drive([],56);
  await enterOldMarket(j);
  await toZarrina(j);
}

for(const [title,flags] of [
  ['none',{[m.quest]:1}],
  ['left only',{[m.quest]:1,[m.left]:1,[m.sample]:1}],
  ['right only',{[m.quest]:1,[m.right]:1,[m.sample]:2}],
] as const){
  test('Pivot • actual west grille denies '+title+' and stale Pivot addresses recover in Workshop',async({page},info)=>{
    // Incomplete archived Pivot entry must recover; don't force its reverse face with dev loadRoom.
    const j=await measureBoot(page,{room:pivot,saveId:pivot,flags:{...flags,...coinRequirements},
      abilities:[...core,'light','double','hook'],collected:['prior-pivot-fixture']});
    expect(await j.boot()).toMatchObject({room:workshop,...dry,collected:['prior-pivot-fixture']});
    await workDownTo(j,'right');
    await workshopWestAbove(j);
    expect(await readPivot(page)).toMatchObject({room:workshop,bottom:11,gateSolid:true,verified:0,visitedCoin:false});
    await j.drive([L,'KeyC'],36);
    await j.drive([L],100);
    expect(await readPivot(page)).toMatchObject({room:workshop,bottom:11,gateSolid:true,pin:0,verified:0,visitedCoin:false});
    await j.capture(info,'pivot-gate-denied-'+title.replaceAll(' ','-'));
  });
}

test('Pivot • both trials open both sides before a strike; no ability needed to return, no Coin Yard',async({page},info)=>{
  const j=await measureBoot(page,{flags:{...both,...coinRequirements},abilities:['dash','light','wall','swim']});
  expect(await j.boot()).toMatchObject({room:day,...dry});
  await enterWorkshop(j);
  await workDownTo(j,'left');
  await enterPivot(j);
  expect(await readPivot(page)).toMatchObject({room:pivot,bottom:28,hp:5,pin:0,verified:0,gateSolid:false,
    pinCount:1,pinHittable:true,coinWall:false,coinEmpty:true,coinGate:true,coinSolid:false,visitedCoin:false,coins:41});
  await j.capture(info,'pivot-real-entry-before-pin');
  await toPin(j);
  await pinStroke(j,page,'descending');
  expect(await readPivot(page)).toMatchObject({room:pivot,pin:0,verified:0,pinHittable:true,coinWall:false,coinEmpty:true,coinGate:true,coinSolid:false,visitedCoin:false});
  expect((await readPivot(page)).toast).toMatch(/на клине вмятины сверху/iu);
  await j.capture(info,'pivot-owned-no-pogo-no-repair');
  await pivotReturn(j);
  expect(await readPivot(page)).toMatchObject({room:workshop,bottom:11,gateSolid:false,pin:0,verified:0});
  await j.capture(info,'pivot-actual-return-with-no-pogo');
  await workshopWestDown(j);
  await workDownTo(j,'left');
  await enterPivot(j);
  expect(await readPivot(page)).toMatchObject({room:pivot,gateSolid:false,pin:0,verified:0,visitedCoin:false});
});

test('Pivot • real order through both pans, missed strikes, saved repair, dry reweigh and final +48 only once',async({page},info)=>{
  test.setTimeout(420_000);
  // A legal checkpoint carries Light, whose real gift acquisition was
  // independently exercised by the unchanged Stage 104 route.
  const j=await measureBoot(page,{abilities:[...core,'light']});
  await j.boot();
  await enterOldMarket(j);
  await toZarrina(j);
  await finishOrder(j,page,true);
  await zarrinaToDaylight(j);
  await enterWorkshop(j);
  await workDownTo(j,'right');
  await act(j,[U]);
  expect(await readMeasure(page)).toMatchObject({quest:1,left:0,right:1,verified:0,pin:0,coins:41});
  await workDownTo(j,'left');
  await act(j,[U]);
  expect(await readMeasure(page)).toMatchObject(fresh);
  await enterPivot(j);
  await toPin(j);
  await pinSide(j);
  expect(await readPivot(page)).toMatchObject({room:pivot,pin:0,verified:0,pinHittable:true,coins:41});
  expect((await readPivot(page)).toast).toMatch(/сбоку клин не поддаётся/iu);
  await pinStroke(j,page,'early');
  expect(await readPivot(page)).toMatchObject({room:pivot,pin:0,verified:0,pinHittable:true,coins:41});
  await toPin(j);
  await act(j,['ArrowDown','KeyX']);
  expect(await readPivot(page)).toMatchObject({room:pivot,pin:0,verified:0,pinHittable:true,coins:41});
  await j.capture(info,'pivot-retry-on-ordinary-stone');
  await pinStroke(j,page,'descending');
  expect(await readPivot(page)).toMatchObject({room:pivot,pin:1,verified:0,pinHittable:false,hp:5,deaths:0,coins:41,
    coinWall:false,coinEmpty:true,coinGate:true,coinSolid:true,visitedCoin:false});
  expect(await j.save()).toMatchObject({coins:41,flags:{...both,[m.pin]:1}});
  expect((await j.save()).flags[m.verified]??0).toBe(0);
  await j.capture(info,'pivot-actual-pogo-seated-axle');
  await pivotReturn(j);
  await workshopWestDown(j);
  expect(await readMeasure(page)).toMatchObject({room:workshop,pin:1,verified:0,coins:41});
  await workDownTo(j,'left');
  await j.drive([J],2);
  await act(j,[U]);
  expect(await readMeasure(page)).toMatchObject({room:workshop,pin:1,verified:0,coins:41});
  await j.drive([],50);
  await reweigh(j,page,'left');
  await j.capture(info,'pivot-repaired-grounded-level-pans');
  await workshopToMarket(j);
  await zarrinaReturn(j,page,{interrupt:true});
  await j.capture(info,'pivot-return-final-line-with-no-coins-yet');
  expect(await j.boot()).toMatchObject({room:day,...dry});
  expect(await j.save()).toMatchObject({coins:41,flags:{...both,[m.pin]:1,[m.verified]:1}});
  await enterOldMarket(j);
  await toZarrina(j);
  await zarrinaReturn(j,page,{interrupt:false});
  await j.capture(info,'pivot-zarrina-reward-only-after-confirmation');
  expect(await publicComparisonAge(page)).toBeNull();
  await j.capture(info,'pivot-public-weighing-board-weight-left');
  await act(j,[U]);
  expect(await readMeasure(page)).toMatchObject({room:market,modal:true,line:0,quest:2,coins:89});
  for(let i=0;i<5&&(await readMeasure(page)).modal;i++){
    await j.drive(['Enter'],2);
    await j.drive([],8);
  }
  expect(await readMeasure(page)).toMatchObject({room:market,modal:false,quest:2,coins:89});
  expect(await publicComparisonAge(page)).not.toBeNull();
  await j.drive([],41);
  expect(await publicComparisonAge(page)).toBeGreaterThanOrEqual(34);
  expect(await publicComparisonAge(page)).toBeLessThan(78);
  await j.capture(info,'pivot-public-weighing-board-weight-right');
  await j.drive([],85);
  expect(await publicComparisonAge(page)).toBeGreaterThan(78);
  expect(await j.save()).toMatchObject({coins:89,flags:{[m.quest]:2}});
  expect((await j.save()).flags['design:lift']??0).toBe(0);
  expect((await j.save()).flags['sogd_public:open']??0).toBe(0);
  expect(await j.boot()).toMatchObject({room:day,coins:89,...dry});
  await enterOldMarket(j);
  await toZarrina(j);
  await act(j,[U]);
  expect(await readMeasure(page)).toMatchObject({room:market,quest:2,coins:89});
  await j.capture(info,'pivot-public-weighing-persists');
});

test('Pivot • valid repair-only archive needs one grounded reweigh and no new pin strike, in Tajik',async({page},info)=>{
  const j=await measureBoot(page,{flags:{...both,[m.pin]:1,[m.sample]:2},abilities:['dash','swim']},'tg');
  await j.boot();
  await enterWorkshop(j);
  expect(await readMeasure(page)).toMatchObject({lang:'tg',quest:1,pin:1,verified:0,coins:41});
  await reweigh(j,page,'right');
  expect((await readMeasure(page)).toast).toMatch(/Паллаҳо баробаранд/iu);
  await j.capture(info,'pivot-archived-repair-authorized-tajik-weigh');
});

test('Pivot • trusted one-thumb seam and two-thumb Pogo; real return remains available',async({browser,baseURL},info)=>{
  test.setTimeout(140_000);
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await measureBoot(page,{flags:both},'en');
    await j.boot();
    await enterWorkshop(j);
    await workDownTo(j,'left');
    await workshopWestAbove(j);
    await acceptedTouch(page,j,info,'pivot-trusted-left-seam','left',async()=>(await j.state()).room===pivot);
    await j.drive([],58);
    await toPin(j);
    const t=new FannTouch(page,await c.newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    // The old live wall-clock poll can skip the actual few-frame descent
    // under CPU load. Each step still consumes trusted native CDP input.
    try{
      await t.button('jump');
      await t.mask(BIT.jump);
      await j.drive([],15);
      await t.releaseAtNextFrame();
      await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
      await t.stick(0,43);
      await t.mask(BIT.down);
      let s=await readPivot(page);
      for(let i=0;i<45&&!(!s.grounded&&s.vy>0&&s.bottom>=41.1);i++){await j.drive([],1);s=await readPivot(page);}
      expect(!s.grounded&&s.vy>0&&s.bottom>=41.1,JSON.stringify(s)).toBe(true);
      await t.button('attack');
      await t.mask(BIT.attack|BIT.down);
      for(let i=0;i<24&&(await readPivot(page)).pin!==1;i++)await j.drive([],1);
      expect((await readPivot(page)).pin).toBe(1);
    }finally{
      await t.releaseAtNextFrame();
      await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
    }
    expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});
    await j.drive([],65);
    expect(await readPivot(page)).toMatchObject({room:pivot,pin:1,verified:0,hp:5,deaths:0});
    await j.capture(info,'pivot-trusted-visible-repair');
    await pivotReturn(j);
    expect(await readPivot(page)).toMatchObject({room:workshop,pin:1,verified:0,bottom:11});
  }finally{await c.close();}
});
