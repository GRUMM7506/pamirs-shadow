import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {stepDown,straightUp} from './fixtures/measure-native';
import {hopToward} from './fixtures/road-native';
import {D,J,L,R,U,acceptedTouch,auditTouches} from './fixtures/well-native';
import {FLUME,WHEEL,STORE,SLUICE,SHORE,MILL,RETURN,BEACON,NET,at,bootFlume,readFlume,rewardState,wheelDock,wheelToMouth,cageAt,flumeLowerFromMiddle,toStoreFromLower,lowerToSluice,sluiceToMiddle,verifyBlocked,impossibleFaceFixture,roofOnUpperCage,roofToMiddle,westLowerToEast} from './fixtures/flume-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(350000);

test('Лоток: архивный адрес без пути не выдумывает стопор, мешок или награду',async({page})=>{
  const j=await bootFlume(page,FLUME,{abilities:[],visited:[FLUME,WHEEL],flags:{
    [MILL]:-1,[RETURN]:0,[BEACON]:0,[NET]:0,
  }});
  await j.boot();await j.drive([],28);
  const s=await readFlume(page,true),old=await j.save();
  expect(s.room).not.toBe(FLUME);
  expect(s.room).not.toBe(WHEEL); // old Wheel chain is also unavailable
  expect(s.mill).toBe(-1);
  expect(rewardState(old)).toMatchObject({coins:73,heartShards:1,quest:0,flour:0,return:0,abilities:[]});
  expect(s.visits).not.toContain(STORE);
  await j.drive([],100);
  expect(await j.save()).toEqual(old);
});

test('Лоток: настоящий старый подъём Колеса сам не снимает стопор и не объявляет открытый Лоток',async({page},info)=>{
  const j=await bootFlume(page);await j.boot();
  const old=await j.save();
  await wheelDock(j);
  const upright=await readFlume(page,true);
  expect(upright).toMatchObject({...at(WHEEL,11),mill:0});
  expect(upright.preview).not.toBe(FLUME);
  expect(upright.visits).not.toContain(FLUME);
  await j.drive([U],2);await j.drive([D],6);await j.drive([R],3);await j.drive([],12);
  expect((await readFlume(page,true)).mill).toBe(0);
  expect(rewardState(await j.save())).toEqual(rewardState(old));
  await j.capture(info,'148-wheel-old-lift-unrelated-to-stop-release');
});


test('Лоток: настоящий старый визит с одним Плаванием загружается сухим без стопора и квеста',async({page},info)=>{
  const j=await bootFlume(page,FLUME,{abilities:['swim'],visited:[FLUME,STORE],flags:{[MILL]:0,[RETURN]:0,[BEACON]:0}});
  await j.boot();
  const s=await readFlume(page,true);
  expect(s).toMatchObject({...at(FLUME,57),mill:0,abilities:['swim']});
  expect(s.x).toBeCloseTo(22.5,1);
  expect(rewardState(await j.save())).toMatchObject({
    coins:73,heartShards:1,quest:0,flour:0,return:0,abilities:['swim'],
  });
  await j.capture(info,'148-authored-safe-continue-on-flume-bank');
});

test('Лоток: старый стопор без посещения не подменяет действительный адрес Склада',async({page})=>{
  const j=await bootFlume(page,FLUME,{abilities:['swim'],visited:[STORE],
    flags:{[MILL]:1,[RETURN]:0,[BEACON]:0}});
  await j.boot();
  const s=await readFlume(page,true);
  expect(s).toMatchObject({...at(STORE,32),mill:1,abilities:['swim']});
  expect(s.visits).not.toContain(FLUME);
  expect(rewardState(await j.save())).toMatchObject({
    coins:73,heartShards:1,quest:0,flour:0,return:0,abilities:['swim'],
  });
});


test('Лоток: стопор не реагирует на удар, воздух или отсутствие настоящего дара Плавания',async({page},info)=>{
  const j=await bootFlume(page,WHEEL,{abilities:[],flags:{[MILL]:0}});
  await j.boot();
  expect((await readFlume(page)).room).not.toBe(WHEEL);
  // Negative-only inaccessible side: the old Continue just proved this kit cannot
  // restore Wheel; placing at the already-authored actuator is not travel proof.
  await impossibleFaceFixture(page,WHEEL,31.5,11);
  await j.drive([],30);await j.stand(WHEEL,11);
  const old=await j.save(),before=await readFlume(page,true);
  expect(before.machinery).toContainEqual({x:31,y:10,running:false});
  await j.drive(['KeyX'],12);await j.drive([],8);
  await j.drive([J],5);await j.drive([U],1);await j.drive([],53);
  expect((await readFlume(page)).mill).toBe(0);
  await j.drive([U],1);await j.drive([],6);
  expect(await readFlume(page)).toMatchObject({...at(WHEEL,11),mill:0,toast:'Releasing the stop requires Swimming.'});
  await j.capture(info,'148-real-stop-refuses-swimless-up');
  expect(await j.save()).toEqual(old);
});

test('Лоток: честное действие наверху Колеса, сохранение, настоящий спуск d510 и возврат d511',async({page},info)=>{
  const j=await bootFlume(page);await j.boot();await wheelDock(j);
  await j.walk(31.5,.23);await j.stand(WHEEL,11);
  const old=await j.save(),before=await readFlume(page,true);
  expect(before).toMatchObject({mill:0});
  expect(before.machinery).toContainEqual({x:31,y:10,running:false});
  await j.capture(info,'148-wheel-stop-before-actual-use');
  await j.drive([U],1);await j.drive([],28);
  const released=await readFlume(page,true),saved=await j.save();
  expect(released).toMatchObject({mill:1,...at(WHEEL,11)});
  expect(released.machinery).toContainEqual({x:31,y:10,running:true});
  expect(saved.flags).toEqual({...before.flags,[MILL]:1});
  expect(saved.saveId).toBe(old.saveId);
  expect(rewardState(saved)).toEqual(rewardState(old));
  await j.capture(info,'148-wheel-stop-stays-released');
  await j.drive([U],1);await j.drive([],14);
  expect(await j.save()).toEqual(saved);
  await wheelToMouth(j);
  const drop=await readFlume(page,true);
  expect(drop.gates).toContainEqual({x:73,y:84,w:4,h:1,flag:MILL,closed:false});
  await j.through([D,J],FLUME,75);await j.drive([],13);
  expect(await readFlume(page,true)).toMatchObject({...at(FLUME,2),mill:1,shape:'1000/1000/1000/1110/0010/0010/0111'});
  await j.capture(info,'148-wheel-to-flume-new-dry-hatch');
  await j.through([J],WHEEL,75);await j.drive([],23);
  expect(await readFlume(page,true)).toMatchObject({...at(WHEEL,83),mill:1});
  await j.capture(info,'148-flume-to-wheel-real-return');
  expect(rewardState(await j.save())).toEqual(rewardState(old));
  expect((await j.save()).flags[MILL]).toBe(1);

  // The refreshed opening is not just a closet: continue toward Halim
  // in the same game session, through both actual shelf-and-cage levels.
  await j.walk(74.5,.23);await j.stand(WHEEL,83);
  await j.through([D,J],FLUME,75);await j.drive([],13);
  await roofToMiddle(j);await j.capture(info,'148-wheel-route-finds-middle-flume-bend');
  await flumeLowerFromMiddle(j,'west');
  await j.walk(52.5,.23);
  expect((await readFlume(page,true)).machinery).toContainEqual({x:52,y:114,running:true});
  await j.capture(info,'148-real-lower-shaft-running-after-wheel-stop');
  // West dock can use the lower cage or dry catch. For the working route
  // measure the safe walk across its footing before the eastern two rises.
  await westLowerToEast(j);
  await toStoreFromLower(j);
  await j.capture(info,'148-live-wheel-through-flume-to-Halim-store');
  expect(rewardState(await j.save())).toEqual(rewardState(old));
});

test('Лоток: опущенный стопор действительно блокирует старый нижний порог Колеса',async({page},info)=>{
  const j=await bootFlume(page);await j.boot();
  await verifyBlocked(j,{room:WHEEL,x:74.5,feet:83,input:[D,J],side:'down',gate:[73,84,4,1],other:FLUME});
  await j.capture(info,'148-wheel-withhold-stop-physically-closed');
});

test('Лоток: отсутствие стопора держит обратный верхний люк над подвижной клетью',async({page},info)=>{
  const j=await bootFlume(page,FLUME,{abilities:['swim'],visited:[FLUME,STORE],flags:{[MILL]:0}});
  await j.boot();await roofOnUpperCage(j);
  const before=await readFlume(page,true);
  expect(before.gates).toContainEqual({x:13,y:0,w:4,h:1,flag:MILL,closed:true});
  await j.drive([J],45);await j.drive([],30);
  const back=await readFlume(page,true);
  expect(back).toMatchObject({room:FLUME,hp:5,deaths:0,clip:false});
  expect(back.preview).not.toBe(WHEEL);
  expect(back.gates).toContainEqual({x:13,y:0,w:4,h:1,flag:MILL,closed:true});
  await j.capture(info,'148-flume-closed-upper-grille-from-moving-cabin');
});

for(const missing of ['swim','mill_return','double','v_upper_lantern'] as const){
  test('Лоток: без '+missing+' обе связанные физические грани не дают переход',async({page},info)=>{
    const kit=missing==='swim'?['double'] as const:missing==='double'?['swim'] as const:['swim','double'] as const;
    const j=await bootFlume(page,STORE,{abilities:[...kit],flags:{
      [MILL]:1,[RETURN]:missing===RETURN?-1:1,[BEACON]:missing===BEACON?-1:1,
    }});
    await j.boot();
    if(missing==='swim'){
      await verifyBlocked(j,{room:STORE,x:4.5,feet:11,input:[L],side:'left',gate:[0,6,1,5],other:FLUME});
      await verifyBlocked(j,{room:FLUME,x:115.5,feet:113,input:[R],side:'right',gate:[119,108,1,5],other:STORE});
    }
    if(missing===RETURN||missing==='double'){
      await verifyBlocked(j,{room:SLUICE,x:4.5,feet:28,input:[L],side:'left',gate:[0,23,1,5],other:FLUME});
      await verifyBlocked(j,{room:FLUME,x:86.5,feet:79,input:[R],side:'right',gate:[89,74,1,5],other:SLUICE});
    }
    if(missing==='swim'||missing===BEACON){
      await verifyBlocked(j,{room:SHORE,x:44.5,feet:5,input:[J],side:'up',gate:[43,0,4,1],other:FLUME});
      await verifyBlocked(j,{room:FLUME,x:44.5,feet:116,input:[D,J],side:'down',gate:[43,118,4,1],other:SHORE});
      await j.capture(info,'148-closed-shore-gate-dry-clearance-without-arrow');
      // A held Down+Jump is released before the new jump edge, allowing
      // the brief one-way ignore timer to expire on the closed dry gate.
      await j.drive([],24);
      await hopToward(page,j,FLUME,44.5,116);
      await hopToward(page,j,FLUME,48.6,115);
      await j.stand(FLUME,115);
    }
    await j.capture(info,'148-genuine-solid-without-'+missing);
  });
}


test('Лоток: Плавания достаточно дойти к Халиму через Склад и вернуться без нового поручения',async({page},info)=>{
  const j=await bootFlume(page,FLUME,{abilities:['swim'],visited:[FLUME,STORE],flags:{[MILL]:0,[RETURN]:0,[BEACON]:0}});
  await j.boot();
  const old=rewardState(await j.save());
  await flumeLowerFromMiddle(j);
  const lower=await readFlume(page,true);
  expect(lower.machinery).toContainEqual({x:52,y:114,running:false});
  await j.capture(info,'148-lower-flume-dry-retry-without-releasing-stop');
  await toStoreFromLower(j);await j.capture(info,'148-real-flume-to-store');
  await j.walk(14.5,.23);await j.drive([],18);
  if((await readFlume(page)).feet<=20){
    await j.drive([D,J],2);await j.drive([],28);
  }
  await j.stand(STORE,23);await j.walk(7.4,.26);
  // His existing dialogue, already checked in the adjacent suite, cannot
  // be canceled by Escape and only a completed talk should start the old
  // quest. This through-route deliberately leaves the business untouched.
  expect(await readFlume(page)).toMatchObject({...at(STORE,23),pause:false,halim:true});
  await j.capture(info,'148-existing-Halim-at-his-counter');
  expect(rewardState(await j.save())).toEqual(old);

  // Native return to the shelf uses the existing vertical hoist.
  await j.walk(14.5,.23);await j.drive([J],36);await j.drive([],14);
  await j.page.evaluate(()=>{
    const g=(window as unknown as Window&{__game:Game}).__game,p=g.scene as Play;
    const hoist=p.ents.find(e=>'period'in e&&e.period===240) as {y:number}|undefined;
    for(let i=0;i<520&&(!hoist||p.player.bottom!==hoist.y||hoist.y>105);i++)g.update();
    if(!hoist||p.player.bottom!==hoist.y||hoist.y>105)throw Error('Actual Store hoist not reached');
  });
  await j.drive([L],35);await j.drive([],18);
  await j.stand(STORE,11);
  await j.through([L],FLUME,120);await j.drive([],15);
  expect(await readFlume(page,true)).toMatchObject({...at(FLUME,113),mill:0,abilities:['swim']});
  expect(rewardState(await j.save())).toEqual(old);
});

test('Лоток: только старый возврат + настоящие Крылья, низкая клеть, Зубчатый лоток и обратные ступени',async({page},info)=>{
  const j=await bootFlume(page,FLUME,{abilities:['double','swim'],visited:[FLUME,STORE],flags:{[MILL]:0,[RETURN]:1,[BEACON]:0}});
  await j.boot();
  const old=rewardState(await j.save());
  await flumeLowerFromMiddle(j);await toStoreFromLower(j);
  await j.through([L],FLUME,90);await j.drive([],14);
  await lowerToSluice(j);await j.capture(info,'148-real-toothed-sluice-sided-door');
  await sluiceToMiddle(j);
  expect(await readFlume(page,true)).toMatchObject({...at(FLUME,62),mill:0});
  await j.capture(info,'148-mid-bend-toothed-sluice-return');
  expect(rewardState(await j.save())).toEqual(old);
});


test('Лоток: e648 и e647 сухие, только Плавание и старый верхний фонарь, без запуска Колеса',async({page},info)=>{
  const j=await bootFlume(page,FLUME,{abilities:['swim'],visited:[FLUME,STORE],flags:{[MILL]:0,[RETURN]:0,[BEACON]:1}});
  await j.boot();
  const old=rewardState(await j.save());
  await flumeLowerFromMiddle(j,'west');
  await j.walk(52.5,.23);await j.stand(FLUME,115);
  expect((await readFlume(page,true)).machinery).toContainEqual({x:52,y:114,running:false});
  await j.walk(44.5,.23);await j.stand(FLUME,116);
  await j.through([D,J],SHORE,90);await j.drive([],15);await j.stand(SHORE,2);
  await j.capture(info,'148-actual-lower-hatch-lands-on-shore-dry');
  await stepDown(j,SHORE,5);await straightUp(j,SHORE,2);
  await j.through([J],FLUME,85);await j.drive([],16);await j.stand(FLUME,116);
  await hopToward(page,j,FLUME,48.6,115);await j.walk(52.5,.22);
  expect(await readFlume(page,true)).toMatchObject({...at(FLUME,115),mill:0,abilities:['swim']});
  await j.capture(info,'148-shore-return-to-dry-lower-fork');
  expect(j.minAir()).toBe(600);
  expect(rewardState(await j.save())).toEqual(old);
});

test.describe('Лоток на сенсорном экране',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('реальный Down джойстиком и настоящая кнопка Прыжок проходят e648/e647',async({page},info)=>{
    await auditTouches(page);
    const j=await bootFlume(page,FLUME,{abilities:['swim'],visited:[FLUME,STORE],flags:{[MILL]:0,[BEACON]:1}});
    await j.boot();await flumeLowerFromMiddle(j,'west');
    await j.walk(44.5,.23);await j.stand(FLUME,116);
    const old=rewardState(await j.save());
    await acceptedTouch(page,j,info,'148-touch-real-down-flume-to-shore','down',async()=>{
      const s=await readFlume(page);return s.room===SHORE&&s.feet===2&&s.ground;
    });
    await acceptedTouch(page,j,info,'148-touch-real-jump-shore-to-flume','jump',async()=>{
      const s=await readFlume(page);return s.room===FLUME&&s.feet===116&&s.ground;
    });
    expect(await readFlume(page,true)).toMatchObject({...at(FLUME,116),mill:0,abilities:['swim']});
    expect(rewardState(await j.save())).toEqual(old);
  });
});

test('Лоток: опоздав к нижней клети, можно встать, дождаться и выйти на сухую полку',async({page},info)=>{
  const j=await bootFlume(page,FLUME,{abilities:['swim'],visited:[FLUME,STORE]});
  await j.boot();
  await j.walk(64.5,.24);await j.stand(FLUME,62);
  await hopToward(page,j,FLUME,69.5,61);
  await cageAt(j,62,false,520);
  await j.drive([D,J],1);await j.drive([],190);
  await j.stand(FLUME,114);
  await j.capture(info,'148-missed-cage-native-dry-catch-no-damage');
  await j.walk(72.19,.22);
  await cageAt(j,113,false,520);
  await j.drive([J],24);await j.drive([],18);
  await cageAt(j,62,true,520);
  await hopToward(page,j,FLUME,76,62);
  expect(await readFlume(page,true)).toMatchObject({...at(FLUME,62),mill:0,abilities:['swim']});
  await j.capture(info,'148-real-retry-onto-cage-and-next-bank');
});
