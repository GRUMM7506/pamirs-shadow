import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import type {Loop} from '../src/engine/loop';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import type {Play} from '../src/game/play';
import {hopToward} from './fixtures/road-native';
import {stepDown,straightUp} from './fixtures/measure-native';
import {D,J,L,R,V} from './fixtures/well-native';
import {approachDrop,downToRed,enterDrop,expectUnderMap,untilTell,walkDropEast} from './fixtures/under-drop-native';
import {awaitNewRed,discovery,drop,hall,frame,hallBoot,hallMapStroke,hallRead,hallWalkWest,keep,latch,mouth,nativeUntil,purse,
  restAtBed,roots,safe,stage,standFromBed,travelList,travelTo,walkingCross,type HallNative} from './fixtures/under-hall-native';

import {expectClearHallSkin,HALL_WALL_KEYS,swingAtHallSkin} from './fixtures/hall-break-wall-native';

test.use({serviceWorkers:'block'});
type W=Window&{__game:Game;__loop:Loop};
const open=Array(5).fill(T.EMPTY);
const oldFound={visited:[roots,drop,hall],flags:{[discovery]:1}};

async function towardHall(j:HallNative){
  await approachDrop(j);
  await enterDrop(j);
  await downToRed(j);
  await j.walk(48.4,.21);await j.drive([],100);
  await walkDropEast(j.page,56.6);await j.drive([],12);
  await j.stand(drop,25);
  await untilTell(j,[R,J],12,30,55);
  const reached=await walkDropEast(j.page,66.4);
  expect(reached.hp).toBe(5);
  await j.drive([],18);
  await walkingCross(j,R,hall,220);
  expect(await hallRead(j.page,true)).toMatchObject({room:hall,feet:11,...safe,roomShape:'1111/1000'});
}
async function exitHall(j:HallNative){
  await walkingCross(j,L,drop,190);
  return hallRead(j.page,true);
}

test('139: настоящий скрытый вход в Зал, карта только после прохода, сухой возврат и ни монеты по дороге',async({page},info)=>{
  test.setTimeout(65000);
  const j=await hallBoot(page,roots,{visited:[roots,mouth]});
  await restAtBed(j);
  const available=await travelList(j);
  expect(available.stops).toEqual(expect.arrayContaining([roots,mouth]));
  expect(available.stops).not.toContain(hall);
  await j.drive(['Escape'],1);await j.drive([],10);
  await standFromBed(j);
  await approachDrop(j);await enterDrop(j);await downToRed(j);
  const before=await hallRead(page,true);
  expect(before).toMatchObject({room:drop,feet:23,...safe,adjacent:null,dropEast:open,coins:41,abilities:[]});
  expect(before.visits).not.toContain(hall);
  await expectUnderMap(page,j,'drop',true);
  expect(await hallMapStroke(j)).toEqual([]);
  await j.capture(info,'139-Drop-before-Hall-no-preview-or-breadcrumb');
  await j.walk(48.4,.21);await j.drive([],100);
  await walkDropEast(page,56.6);await j.drive([],12);
  await j.stand(drop,25);
  await untilTell(j,[R,J],12,30,55);
  expect((await walkDropEast(page,66.4)).hp).toBe(5);
  await j.drive([],18);
  expect((await walkDropEast(page,86.5,140)).hp).toBe(5);
  await j.drive([],9);
  expect(await hallRead(page,true)).toMatchObject({room:drop,feet:28,...safe,adjacent:null,dropEast:open});
  expect((await hallRead(page)).visits).not.toContain(hall);
  await j.capture(info,'139-at-the-real-Drop-collar-no-Hall-preview-and-ceiling-fossil');
  await walkingCross(j,R,hall,220);
  const arrived=await hallRead(page,true);
  expect(arrived).toMatchObject({room:hall,feet:11,...safe,roomShape:'1111/1000',hallWest:open,
    hidden:true,coins:41,abilities:[],got:false,collected:[keep],flashes:false,canvasW:480,adjacent:null});
  expect(arrived.visits).toContain(hall);
  const opened=await expectUnderMap(page,j,'hall',true);
  await info.attach('139-new-exact-map-cells',{body:JSON.stringify(opened),contentType:'application/json'});
  expect(await hallMapStroke(j)).toContain('#fff3c4');
  await j.capture(info,'139-native-d394-safe-arrival-after-physical-discovery');
  await j.walk(20.5,.22);
  expect(await hallRead(page,true)).toMatchObject({room:hall,feet:11,...safe,coins:41,got:false,collected:[keep]});
  const back=await exitHall(j);
  expect(back).toMatchObject({room:drop,feet:28,...safe,coins:41,collected:[keep],abilities:[],adjacent:null});
  await j.capture(info,'139-native-d396-true-reciprocal');
});

test('139: самовар сдвигает героя на 10 px, подлинный путь к Корням и обратно',async({page},info)=>{
  test.setTimeout(65000);
  const j=await hallBoot(page,roots);
  await towardHall(j);
  const seated=await restAtBed(j);
  expect(seated).toMatchObject({room:hall,feet:11,...safe,coal:{id:hall,sitting:true},flashes:false,canvasW:480,
    coins:41,collected:[keep],abilities:[]});
  await j.capture(info,'139-no-flash-native-sitting-tea-foot-offset');
  await travelTo(j,roots);
  await restAtBed(j);
  const back=await travelTo(j,hall);
  expect(back).toMatchObject({room:hall,checkpoint:hall,feet:11,...safe,coins:41,collected:[keep],abilities:[]});
  await j.drive([],150);
  expect(await hallRead(page,true)).toMatchObject({room:hall,...safe,coins:41,hits:0,state:'normal'});
  await j.capture(info,'139-no-flash-safe-bedside-after-authentic-travel');
});

test('139: настоящий старый визит возвращает к сухому самовару без нового приза',async({page})=>{
  const j=await hallBoot(page,hall,{...oldFound,collected:[keep,purse],coins:56});
  await j.drive([],170);
  const s=await hallRead(page,true);
  expect(s).toMatchObject({room:hall,checkpoint:hall,feet:11,...safe,hits:0,got:true,coins:56,collected:[keep,purse],
    abilities:[],coal:{id:hall,sitting:false}});
  expect(s.x).toBeCloseTo(20.5,1);
  expect(await j.save()).toMatchObject({room:hall,saveId:hall,coins:56,collected:[keep,purse]});
});
for(const [label,proof,visits,reward,expected,f] of [
  ['только адрес',0,[roots],[keep],roots,28],
  ['сначала уже найденный спуск',1,[roots,drop],[keep],drop,23],
  ['точный собранный старый кошель',0,[roots],[keep,purse],hall,11],
] as const){
  test('139: восстановление старого слота — '+label,async({page})=>{
    const j=await hallBoot(page,hall,{visited:[...visits],coins:74,collected:[...reward],
      flags:{[discovery]:proof,[latch]:1,'future:stage':1}});
    await j.drive([],150);
    expect(await hallRead(page,true)).toMatchObject({room:expected,feet:f,...safe,hits:0,coins:74,collected:[...reward],
      flags:{[discovery]:proof,[latch]:1,'future:stage':1},futureVisits:[],abilities:[]});
    expect(await j.save()).toMatchObject({room:expected,saveId:expected,coins:74,collected:[...reward]});
  });
}

async function descendCache(j:HallNative){
  await j.walk(14.5,.22);
  for(const f of [14,17,20,23])await stepDown(j,hall,f);
  await j.walk(11.45,.17);
  return hallRead(j.page,true);
}
async function riseCache(j:HallNative){
  await j.walk(14.5,.23);
  for(const f of [20,17,14,11])await straightUp(j,hall,f);
}
test('139: нижний старый кошель +15 скрыт до намеренного входа, затем выход, Continue и нет повторной выплаты',async({page},info)=>{
  const j=await hallBoot(page,hall,{...oldFound,abilities:['light'],amulets:['sense'],equipped:['sense'],lightMax:6});
  const outside=await descendCache(j);
  expect(outside).toMatchObject({room:hall,feet:23,...safe,reward:{paint:false,glow:0,revealed:false},coins:41,got:false,collected:[keep]});
  await j.drive([V],40);
  expect(await hallRead(page,true)).toMatchObject({lit:true,senseGlints:0,got:false,reward:{paint:false,glow:0,revealed:false}});
  await j.capture(info,'139-hidden-purse-no-light-or-sense-outside-cover');
  await swingAtHallSkin(j);
  const wall=(await hallRead(page)).collected.filter(k=>HALL_WALL_KEYS.includes(k));
  expect(wall).toHaveLength(1);
  const paid=[keep,...wall,purse];
  await j.walk(8.5,.22);
  expect(await hallRead(page,true)).toMatchObject({room:hall,feet:23,...safe,coins:56,collected:paid,got:true,reward:null});
  await j.capture(info,'139-intentional-old-purse-collected-once');
  await riseCache(j);await exitHall(j);
  expect(await j.save()).toMatchObject({coins:56,collected:paid});
  await j.boot();
  expect(await hallRead(page)).toMatchObject({room:hall,feet:11,...safe,coins:56,got:true});
  await descendCache(j);await expectClearHallSkin(j);await j.walk(8.5,.22);
  expect(await hallRead(page,true)).toMatchObject({coins:56,collected:paid,reward:null});
  await riseCache(j);
});

async function walkToEcho(j:HallNative){
  await j.walk(27.5,.21);await j.drive([],18);
  await j.stand(hall,14);
  await j.walk(29.5,.22);
  await hopToward(j.page,j,hall,33.45,11);
  expect((await walkDropEast(j.page,49.9)).hp).toBe(5);
}

test('139: одно живое Эхо, видимое предупреждение без вспышек и настоящий сухой отход от двух выстрелов',async({page},info)=>{
  const j=await hallBoot(page,roots);
  await towardHall(j);
  await walkToEcho(j);
  const tell=await nativeUntil(j,[],s=>s.mob.some(e=>e.tell!==null&&e.tell>0),150,1);
  expect(tell).toMatchObject({room:hall,flashes:false,hp:5,abilities:[],mob:[{state:1}]});
  expect((await hallRead(page,true)).mob[0]?.visible).toBe(true);
  await j.capture(info,'139-Echo-stable-ring-with-flashes-off-at-1x');
  await nativeUntil(j,[],s=>s.shots.includes('#f4f4fa'),35,1);
  await nativeUntil(j,[],s=>s.shots.includes('#e23a4b'),24,1);
  await j.capture(info,'139-Echo-real-first-and-predictive-volleys');
  await hallWalkWest(j,41.6);
  await hopToward(page,j,hall,38.4,11);
  await hallWalkWest(j,27.4);await j.drive([],18);
  await hopToward(page,j,hall,22.6,11);
  expect(await exitHall(j)).toMatchObject({room:drop,feet:28,...safe,deaths:0,coins:41,collected:[keep],abilities:[]});
});

test('139: настоящий урон после отдыха, смерть, Continue у самовара без удара до первого ввода',async({page},info)=>{
  test.setTimeout(65000);
  const j=await hallBoot(page,roots,{collected:[keep,purse],coins:56});
  await towardHall(j);
  await restAtBed(j);
  await standFromBed(j);
  await walkToEcho(j);
  const death=await page.evaluate(()=>{
    const g=(window as unknown as W).__game,p=g.scene as Play;
    let sawDamage=false,tick=0;
    for(;tick<1800&&p.deathT===0;tick++){g.update();if(p.hp<5)sawDamage=true;}
    return {tick,hp:p.hp,deaths:p.save.deaths,deathT:p.deathT,id:p.def.id,sawDamage};
  });
  expect(death).toMatchObject({id:hall,deaths:1,sawDamage:true});
  expect(death.hp).toBeLessThanOrEqual(0);
  expect(death.deathT).toBeGreaterThan(0);
  await j.capture(info,'139-real-Echo-death-not-a-forced-reset');
  const respawn=await nativeUntil(j,[],s=>s.room===hall&&s.deathT===0&&s.respawnT===0&&s.ground&&s.hp===5,420,12);
  expect(respawn).toMatchObject({feet:11,...safe,checkpoint:hall,deaths:1,collected:[keep,purse],got:true,abilities:[]});
  const stored=await j.save();
  expect(stored).toMatchObject({room:hall,saveId:hall,deaths:1,collected:[keep,purse]});
  await j.boot();
  const initial=await hallRead(page);
  await j.drive([],220);
  const idle=await hallRead(page,true);
  expect(idle).toMatchObject({room:hall,feet:11,...safe,deaths:1,collected:[keep,purse],checkpoint:hall,hits:0,
    coins:stored.coins,bodyCenter:initial.bodyCenter,got:true});
  await j.capture(info,'139-no-flash-standing-bedside-after-death-and-Continue');
});

for(const [label,abilities,drain] of [
  ['без обоих условий',[],0],['только двойной прыжок',['double'],0],
  ['только свет и засов',['light'],1],['двойной, свет и засов',['double','light'],1],
] as const){
  test('140: Сцена независима, Рама требует настоящий двойной прыжок — '+label,async({page},info)=>{
    test.setTimeout(65000);
    const j=await hallBoot(page,hall,{...oldFound,abilities:[...abilities],flags:{...oldFound.flags,[latch]:drain}});
    await j.walk(13.5,.21);
    for(const f of [14,17,20,23])await stepDown(j,hall,f);
    const lit=abilities.some(a=>a==='light');
    const double=abilities.some(a=>a==='double');
    await j.drive(lit?[D,V]:[D],65);
    const lower=await hallRead(page,true);
    expect(lower).toMatchObject({room:hall,feet:26,...safe,futureFrame:false,frameAperture:Array(4).fill(T.EMPTY),frameGate:!double,futureStage:false,futureVisits:[],
      got:false,flags:{[latch]:drain},abilities:[...abilities],adjacent:null,lit});
    if(drain&&double)await j.capture(info,'175-Frame-owned-Double-open-but-no-visit');
    // The former stone floor is now a deliberate plank: held Down lands on f26.
    await j.walk(14.5,.22);await straightUp(j,hall,23);
    await riseCache(j);
    await j.walk(27.5,.22);await j.drive([],18);await j.stand(hall,14);
    await j.walk(29.5,.22);await hopToward(page,j,hall,33.5,11);
    if(drain&&double)await j.capture(info,'139-supported-middle-banks-at-1x-without-flashes');
    expect((await walkDropEast(page,55.55,180)).hp).toBe(5);
    // Stop before the predictive red shot, then leave the bait lane.
    await nativeUntil(j,[],s=>s.shots.includes('#e23a4b'),65,1);
    expect((await walkDropEast(page,67.5,150)).hp).toBe(5);
    await hopToward(page,j,hall,72.25,11);
    await j.walk(94.5,.22);await j.drive([],16);await j.stand(hall,13);
    await j.walk(95.5,.22);await hopToward(page,j,hall,99.5,11);
    await j.walk(116.5,.22);
    const before=await hallRead(page,true);
    expect(before).toMatchObject({room:hall,feet:11,...safe,futureFrame:false,frameAperture:Array(4).fill(T.EMPTY),frameGate:!double,futureStage:false,futureVisits:[],
      flags:{[latch]:drain},abilities:[...abilities],adjacent:null});
    expect(before.visits).not.toContain(frame);
    expect(before.visits).not.toContain(stage);
    await walkingCross(j,R,stage,90);
    await j.drive([],20);
    expect(await hallRead(page,true)).toMatchObject({room:stage,feet:11,...safe,abilities:[...abilities]});
    if(drain&&double)await j.capture(info,'175-real-Stage-independent-with-Frame-unvisited');
    await walkingCross(j,L,hall,100);
    await j.drive([],20);
    expect(await hallRead(page,true)).toMatchObject({room:hall,feet:11,...safe,abilities:[...abilities]});
    if(!abilities.length&&!drain){
      await j.walk(87.5,.21);await j.stand(hall,13);
      await hopToward(page,j,hall,84.5,11);
      await hallWalkWest(j,72.65);
      expect(await awaitNewRed(j)).toMatchObject({red:true,hp:5});
      await hallWalkWest(j,41.6);
      await hopToward(page,j,hall,38.4,11);
      await hallWalkWest(j,27.4);await j.drive([],18);
      await hopToward(page,j,hall,22.6,11);
      expect(await exitHall(j)).toMatchObject({room:drop,feet:28,...safe,deaths:0,
        coins:41,collected:[keep],abilities:[]});
      await j.capture(info,'139-far-end-to-real-Drop-no-kit-no-harm');
    }
  });
}

test('139: один доверенный палец физически проходит сухой стык Зала туда и обратно',async({browser,baseURL},info)=>{
  test.setTimeout(70000);
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await hallBoot(page,roots);
    await approachDrop(j);await enterDrop(j);await downToRed(j);
    await j.walk(48.4,.21);await j.drive([],100);
    await walkDropEast(page,56.6);await j.drive([],12);
    await untilTell(j,[R,J],12,30,55);
    expect((await walkDropEast(page,66.4)).hp).toBe(5);
    await j.drive([],18);
    expect((await walkDropEast(page,86.5,140)).hp).toBe(5);
    await j.drive([],9);
    expect(await hallRead(page,true)).toMatchObject({room:drop,feet:28,...safe,adjacent:null,abilities:[]});
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const baseline=await audit(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    const at=(id:string,f:number)=>page.waitForFunction(({id,f})=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.def.id===id&&p.player.onGround&&p.player.bottom===f*16;
    },{id,f},{timeout:10000});
    await j.runLive();await touch.stick(42,0);await touch.mask(BIT.right);
    await at(hall,11);await touch.release();await at(hall,11);
    await j.capture(info,'139-emulated-one-thumb-real-Hall-arrival');
    await touch.stick(-42,0);await touch.mask(BIT.left);
    await at(drop,28);await touch.release();await at(drop,28);
    await page.evaluate(()=>(window as unknown as W).__loop.stop());
    expect(await hallRead(page,true)).toMatchObject({room:drop,feet:28,...safe,coins:41,abilities:[],adjacent:null});
    expect(await audit()).toMatchObject({maxActive:1,keyboard:baseline.keyboard,synthetic:0});
    await j.capture(info,'139-emulated-one-thumb-real-Drop-reciprocal');
  }finally{await ctx.close();}
});
