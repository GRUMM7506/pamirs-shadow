import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {FannTouch,type FannWindow} from './fann-input';
import {at,readFlume,verifyBlocked} from './fixtures/flume-native';
import {D,J,R,U,acceptedTouch,auditTouches} from './fixtures/well-native';
import {straightUp} from './fixtures/measure-native';
import {hopToward} from './fixtures/road-native';
import {POST,REED,SPLIT,SURVEY,POSTED,DOUBLE_GATE,REED_MASK,reedBoot,readReeds,reedInventory,auditReedWrites,
  fromOldBasketToWest,toReedFromDryPost,reachReedBank,roofOfReeds,liftToOldPost,aimBundle,openRealReedDrawing,reedTravel,reboundToLightReeds} from './fixtures/reed-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(330_000);

test('Камыш: без настоящего Двойного прыжка оба люка физически закрыты, сырой флаг не помогает',async({page},info)=>{
  const j=await reedBoot(page,POST,{abilities:['dash','wall','hook','swim'],flags:{[DOUBLE_GATE]:1,[POSTED]:1,'q:tugai_survey':2}});
  await j.boot();
  await verifyBlocked(j,{room:POST,x:14.5,feet:48,input:[D,J],side:'down',gate:[13,50,4,1],other:REED});
  await j.capture(info,'153-no-owned-double-true-post-shutter');
  await j.drive([],3);await straightUp(j,POST,48);await liftToOldPost(j);
  await verifyBlocked(j,{room:REED,x:14.5,feet:3,input:[J],side:'up',gate:[13,0,4,1],other:POST});
  await j.capture(info,'153-no-owned-double-true-reed-shutter');
});

test('Камыш: старый адрес без посещения откатывается к прежней Почте, без выдачи действий',async({page})=>{
  const j=await reedBoot(page,REED,{visited:['l_cave',POST],flags:{[POSTED]:1}});
  await j.boot();
  const s=await readFlume(page,true);
  expect(s).toMatchObject(at(POST,4));expect(s.visits).not.toContain(REED);
  expect(s.flags[POSTED]).toBe(1);
});

test('Камыш: известный отдельный карман загружается сухим только с настоящими Крыльями, новый ход виден без точки быстрого пути',async({page},info)=>{
  const j=await reedBoot(page,REED,{abilities:['double'],visited:['l_cave',REED,SPLIT]});
  await j.boot();await j.stand(REED,8);
  expect(await readReeds(page)).toMatchObject({room:REED,x:17.5,feet:8,hp:5,shape:REED_MASK,nativeNosave:true,splitMouth:true,abilities:['double']});
  const map=await reedTravel(page);
  expect([...map.doors].sort()).toEqual([POST,SPLIT].sort());
  expect(map.stops).not.toContain(SPLIT);expect(map.stops).not.toContain(REED);
  await j.capture(info,'153-archived-dry-bank-with-154-linked-split');
});

test('Камыш: настоящая корзина, ходьба и рывок не проваливают настил, намеренный спуск и сухой возврат независимы от задвижки',async({page},info)=>{
  const j=await reedBoot(page,POST);await j.boot();
  const inventory=reedInventory(await j.save());
  await fromOldBasketToWest(j);
  expect((await readReeds(page)).flags[POSTED]??0).toBe(0);
  await toReedFromDryPost(j);
  await j.stand(REED,3);await j.capture(info,'153-real-d560-receiving-tread-after-purposeful-drop');
  await reachReedBank(j);
  await roofOfReeds(j);
  await j.through([J],POST,90);await j.drive([],22);await j.stand(POST,48);
  await liftToOldPost(j);await j.capture(info,'153-native-rescue-lift-returns-to-old-board');
  const back=await readFlume(page,true);
  expect(back.lookahead?.room).not.toBe(SURVEY);
  expect(back.flags[POSTED]??0).toBe(0);
  expect(reedInventory(await j.save())).toEqual(inventory);
});

test('Камыш: ранний соскок не грузит тяжёлый тюк; настоящий поздний срыв даёт безопасный повтор только с Двойным прыжком',async({page},info)=>{
  await auditReedWrites(page);
  const j=await reedBoot(page,REED,{abilities:['double'],visited:[REED,POST]});await j.boot();
  const before=await j.save(),nt=(await readReeds(page)).writes;
  await j.walk(21.1,.24);await j.stand(REED,8);
  const hopped=await aimBundle(j,25.0,'heavy');
  expect(hopped).toMatchObject({released:0,active:true,riding:true});
  expect(hopped.contacts).toBeLessThan(10);
  await j.drive([J],1);
  const early=(await readReeds(page)).bundles.find(b=>b.kind==='heavy');
  expect(early).toMatchObject({released:0,active:true,riding:false});
  await j.drive([],45);
  const loading=(await readReeds(page)).bundles.find(b=>b.kind==='heavy');
  expect(loading).toMatchObject({released:1});
  await j.capture(info,'153-heavy-dark-ballast-actually-loads-and-sinks');
  await j.drive([],80);
  const shallow=await readReeds(page);
  expect(shallow).toMatchObject({feet:14,ground:true,hp:5,deaths:0,air:600,wading:true});
  await j.capture(info,'153-safe-live-shallow-no-need-to-swim');
  await j.walk(22.46,.13);await j.stand(REED,14);
  await straightUp(j,REED,11);
  await hopToward(page,j,REED,20,8);
  expect(await readReeds(page)).toMatchObject({feet:8,hp:5,wet:false,abilities:['double'],writes:nt});
  expect(await j.save()).toEqual(before);
});

test('Камыш: светлая перевязь остаётся опорой, под настилом читается рисунок, без подарка и новой дороги',async({page},info)=>{
  await auditReedWrites(page);
  const j=await reedBoot(page,REED,{abilities:['double'],visited:[REED,POST]});await j.boot();
  const before=await j.save(),nt=(await readReeds(page)).writes;
  await reboundToLightReeds(j);
  expect((await readReeds(page)).bundles).toContainEqual(expect.objectContaining({kind:'light',active:true,released:0,riding:true}));
  await j.capture(info,'153-light-pale-binding-supports-real-player');
  await j.drive([R,J],20);await j.drive([R],1);
  await j.drive([R,J],58);await j.drive([],14);await j.stand(REED,8);
  await j.walk(50.25,.29);
  await j.drive([D,J],1);await j.drive([],70);await j.stand(REED,14);
  await j.walk(46.5,.23);await j.drive([U],1);await j.drive([],10);
  const [drawing]=await openRealReedDrawing(page);
  expect(drawing?.[0]).toContain('Short strokes mark the shallows');
  expect(Number(drawing?.[1])).toBeGreaterThan(0);
  expect(await readReeds(page)).toMatchObject({splitMouth:true,futureKnown:false,hp:5,writes:nt});
  expect([...(await reedTravel(page)).doors].sort()).toEqual([POST,SPLIT].sort());
  expect(await j.save()).toEqual(before);
  await j.capture(info,'153-real-dry-river-drawing-no-fictional-gate');
});

test.describe('Сенсорная страховка камыша',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('камыш: настоящий ранний тап отталкивается, позднее ожидание топит груз, повтор с отмели сухой',async({page},info)=>{
    await auditTouches(page);
    const j=await reedBoot(page,REED,{abilities:['double'],visited:[REED,POST]});await j.boot();
    const t=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    await j.walk(21.1,.24);await j.stand(REED,8);
    await aimBundle(j,25,'heavy');
    const afterApproach=await audit();
    await t.button('jump');await t.mask(BIT.jump);await j.drive([],1);
    expect((await readReeds(page)).bundles.find(b=>b.kind==='heavy')).toMatchObject({released:0,riding:false});
    // Hold the real jump through its arc before releasing the finger. The second landing weighs down the float.
    await j.drive([],45);
    await t.release(false,n=>j.drive([],n));
    await j.drive([],85);
    expect((await readReeds(page)).bundles.find(b=>b.kind==='heavy')?.released).toBe(1);
    expect(await readReeds(page)).toMatchObject({feet:14,hp:5,wading:true,air:600});
    const afterMiss=await audit();
    expect(afterMiss.keyboard).toBe(afterApproach.keyboard);
    expect(afterMiss.synthetic).toBe(0);
    expect(afterMiss.trusted.pointerdown!).toBeGreaterThan(afterApproach.trusted.pointerdown??0);
    await j.walk(22.46,.13);
    await acceptedTouch(page,j,info,'153-actual-touch-retry-above-safe-shallow','jump',async()=>{
      const s=await readReeds(page);return s.feet===11&&s.ground&&s.hp===5&&!s.wet;
    });
  });

  test('прыжок настоящим касанием проходит обратно по d561 только с правильными Крыльями',async({page},info)=>{
    await auditTouches(page);
    const j=await reedBoot(page,REED,{abilities:['double'],visited:[REED,POST]});await j.boot();
    await roofOfReeds(j);
    await acceptedTouch(page,j,info,'153-actual-trusted-touch-d561-roof-to-post','jump',async()=>{
      const s=await readReeds(page);return s.room===POST&&s.feet===48&&s.ground;
    });
    expect(await readReeds(page)).toMatchObject({abilities:['double'],hp:5,feet:48});
  });
});
