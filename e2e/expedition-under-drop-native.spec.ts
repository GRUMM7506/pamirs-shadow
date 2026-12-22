import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Loop} from '../src/engine/loop';
import type {Title} from '../src/ui/title';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {hopToward} from './fixtures/road-native';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {D,J,L,R,V} from './fixtures/well-native';
import {approachDrop,bootUnder,discovery,downToRed,drop,dry,enterDrop,frame,hall,keep,latch,
  mapEvidence,maze,ROOTS_PURSE,ROOTS_SECRET,roots,throughRoots,underRead,untilTell,upToHatch,walkDropEast} from './fixtures/under-drop-native';

test.use({serviceWorkers:'block'});
const face=Array(4).fill(T.FAKE);
const oldDiscovery='pass:k_root|x_drop';
type W=Window&{__game:Game;__loop:Loop};

test('138: настоящая Развилка → Корни → Ниже карты и короткий возврат без способностей',async({page},info)=>{
  test.setTimeout(65000);
  const j=await bootUnder(page);
  expect(await j.state()).toMatchObject({room:maze,bottom:28});
  await throughRoots(j);
  expect(await underRead(page,true)).toMatchObject({room:roots,feet:28,...dry,known:false,pass:0,preview:null});
  await approachDrop(j);
  await j.walk(136.5,.23);
  await j.walk(132.5,.23);
  await j.walk(134.5,.2);
  await j.drive([],25);
  expect(await underRead(page,true)).toMatchObject({room:roots,feet:48,...dry,face,cover:1,known:false,pass:0,passKeys:[],preview:null,
    coins:41,collected:[keep],abilities:[]});
  expect(await mapEvidence(page,j)).toMatchObject({bridge:0,underCells:0});
  expect(await mapEvidence(page,j,true)).toEqual({bridge:0,underCells:0});
  await j.capture(info,'138-ordinary-roots-floor-tells-no-secret');

  await enterDrop(j);
  expect(await underRead(page,true)).toMatchObject({room:drop,feet:2,...dry,face,hidden:true,known:true,pass:1,passKeys:[discovery],
    roomShape:'111/011/011',preview:null,coins:41,collected:[keep],abilities:[]});
  expect(await j.save()).toMatchObject({visited:expect.arrayContaining([roots,drop]),flags:{[discovery]:1}});
  await j.capture(info,'138-real-first-descent-and-quiet-catch');
  // Immediately abort the detour rather than requiring the lower route first.
  await j.through([J],roots,95);
  await j.drive([],24);
  expect(await underRead(page,true)).toMatchObject({room:roots,feet:46,...dry,known:true,pass:1,passKeys:[discovery],coins:41,abilities:[]});
  expect((await mapEvidence(page,j)).bridge).toBeGreaterThan(0);
  const opened=await mapEvidence(page,j,true);
  expect(opened.underCells).toBe(7);
  expect(opened.bridge).toBeGreaterThan(0);
  await j.capture(info,'138-true-ordinary-jump-back-to-roots');
  expect((await j.save()).flags[discovery]).toBe(1);
});

test('138: чарог и Чуткий фитиль не выдают ход на обычном настиле',async({page},info)=>{
  const j=await bootUnder(page,roots,{abilities:['light'],amulets:['sense'],equipped:['sense'],lightMax:6,
    collected:[keep,ROOTS_SECRET,ROOTS_PURSE],flags:{[latch]:1}});
  await approachDrop(j);
  await j.drive([V],50);
  expect(await underRead(page,true)).toMatchObject({room:roots,feet:48,...dry,known:false,pass:0,preview:null,cover:1,face,
    lit:true,sense:true,senseGlints:0,veilDecoGlows:0,rootSecret:true,coins:41,collected:[keep,ROOTS_SECRET,ROOTS_PURSE]});
  expect(await mapEvidence(page,j)).toEqual({bridge:0,underCells:0});
  expect(await mapEvidence(page,j,true)).toEqual({bridge:0,underCells:0});
  expect((await j.save()).flags[latch]).toBe(1);
  await j.capture(info,'138-no-minimap-preview-glow-or-sense-on-the-unopened-roots-floor');
  await enterDrop(j);
  expect(await underRead(page)).toMatchObject({known:true,pass:1,collected:[keep,ROOTS_SECRET,ROOTS_PURSE],coins:41,flags:{[latch]:1}});
});

test('138: обычный спуск к красному шву и длинный сухой подъём обратно',async({page},info)=>{
  const j=await bootUnder(page,roots);
  await approachDrop(j);
  await enterDrop(j);
  await downToRed(j);
  await j.walk(48.5,.23);
  expect(await underRead(page,true)).toMatchObject({room:drop,feet:23,...dry,abilities:[],preview:null,known:true,pass:1,
    authoredKinds:['static','pixel'],hall:Array(5).fill(T.EMPTY),frame:Array(4).fill(T.SOLID),inaccessible:[]});
  await j.capture(info,'138-return-landmark-red-seam-on-real-inner-rock');
  await upToHatch(j);
  await j.through([J],roots,95);
  await j.drive([],24);
  expect(await underRead(page,true)).toMatchObject({room:roots,feet:46,...dry,pass:1,coins:41,abilities:[]});
  await j.capture(info,'138-full-ordinary-climb-and-real-reciprocal-face');
});

for(const [label,visited,flags,target,f] of [
  ['исторический визит',[drop],{},drop,23],
  ['старый ключ пары',[roots],{[oldDiscovery]:1},drop,23],
  ['точная отметка стыка',[roots],{[discovery]:1},drop,23],
  ['только старый адрес',[roots],{},roots,28],
  ['отрицательная отметка',[roots],{[discovery]:-1},roots,28],
] as const){
  test('138: Continue старого слота — '+label,async({page})=>{
    const kept=[keep,ROOTS_SECRET];
    const j=await bootUnder(page,drop,{visited:[...visited],collected:kept,coins:83,heartShards:1,flags:{...flags,[latch]:1}});
    const s=await underRead(page,true);
    expect(s).toMatchObject({room:target,feet:f,...dry,collected:kept,coins:83,abilities:[],flags:{[latch]:1,'fixture:unrelated':9}});
    const save=await j.save();
    expect(save).toMatchObject({collected:kept,coins:83,heartShards:1,flags:{...flags,[latch]:1}});
    if(target===drop){
      expect(s.x).toBeCloseTo(48.5,1);
      expect(s.flags[discovery]??0).toBe(discovery in flags?flags[discovery]:0);
      if(label==='исторический визит')expect(await mapEvidence(page,j,true)).toMatchObject({bridge:0,underCells:7});
    }else{
      expect(s.x).toBeCloseTo(91.5,1);
      expect(s).toMatchObject({known:false,preview:null});
      expect(save).toMatchObject({room:roots,saveId:roots});
      expect(s.flags[discovery]??0).toBe(discovery in flags?flags[discovery]:0);
    }
  });
}

for(const [name,abilities,drain] of [
  ['без обоих условий',[],0],['только свет',['light'],0],
  ['только засов',[],1],['свет и засов',['light'],1],
] as const){
  test('138: Рама остаётся камнем, открытый Зал не выдаётся до перехода — '+name,async({page},info)=>{
    const j=await bootUnder(page,roots,{abilities:[...abilities],flags:{[latch]:drain}});
    await approachDrop(j);
    await enterDrop(j);
    await downToRed(j);
    await j.walk(52.5,.22);
    await j.drive([...(abilities.length?[V]:[]),D,J],2);
    await j.drive(abilities.length?[V]:[],25);
    const checked=await underRead(page,true);
    expect(checked).toMatchObject({room:drop,...dry,pass:1,preview:null,hall:Array(5).fill(T.EMPTY),
      frame:Array(4).fill(T.SOLID),inaccessible:[],abilities:[...abilities],lit:!!abilities.length});
    expect(checked.visits).not.toContain(hall);
    expect(checked.visits).not.toContain(frame);
    if(drain&&abilities.length)await j.capture(info,'138-real-frame-rock-mask-even-with-both-future-requirements');
    await upToHatch(j);
    await j.through([J],roots,95);
  });
}

test('138: Помеха предупреждает, герой успевает вернуться за красный уступ без рывка',async({page},info)=>{
  const j=await bootUnder(page,roots);
  await approachDrop(j);
  await enterDrop(j);
  await downToRed(j);
  await j.walk(48.4,.21);
  await j.drive([],100);
  const warning=await untilTell({...j,page},[R],18,22,120);
  const warned=await underRead(page,true);
  expect(warned.mobs.find(m=>m.h===18)).toMatchObject({state:1,tell:22,visible:true});
  await j.capture(info,'138-native-static-visible-live-windup');
  await page.keyboard.down(J);
  try{
    for(let i=0;i<24;i++)await j.drive((await j.state()).x>51.6?[L]:[],1);
  }finally{await page.keyboard.up(J);}
  for(let i=0;i<16;i++)await j.drive((await j.state()).x>51.6?[L]:[],1);
  const shifted=await underRead(page,true);
  expect(shifted.mobs.find(m=>m.h===18)?.state).toBe(0);
  expect(Math.abs(shifted.mobs.find(m=>m.h===18)!.x-warning.enemyX)).toBeGreaterThan(.75);
  if(shifted.feet>23)await hopToward(page,j,drop,51.6,23);
  expect(await underRead(page,true)).toMatchObject({room:drop,feet:23,...dry,abilities:[]});
  await j.capture(info,'138-ordinary-shelter-left-of-the-enemy');
  await upToHatch(j);
  await j.through([J],roots,95);
  await j.drive([],25);
  expect(await underRead(page)).toMatchObject({room:roots,feet:46,...dry,known:true});
});

test('138: Битый пиксель даёт видимое предупреждение и настоящий залп, оба врага обходятся без урона',async({page},info)=>{
  const j=await bootUnder(page,roots);
  await approachDrop(j);
  await enterDrop(j);
  await downToRed(j);
  await j.walk(48.4,.21);
  await j.drive([],100);
  await walkDropEast(page,56.6);await j.drive([],12);
  await j.stand(drop,25);
  await untilTell({...j,page},[R,J],12,30,55);
  const announced=await underRead(page,true);
  expect(announced.mobs.find(m=>m.h===12)).toMatchObject({state:1,tell:30,visible:true});
  expect(announced.shots).toBe(0);
  await j.capture(info,'138-native-pixel-telegraph-before-the-cardinal-volley');
  const crossed=await walkDropEast(page,66.4);
  expect(crossed.hp).toBe(5);
  let volley=Math.max(crossed.shots,(await underRead(page)).shots);
  for(let i=0;i<18;i++){await j.drive([],1);volley=Math.max(volley,(await underRead(page)).shots);}
  expect(volley).toBe(4);
  expect(await underRead(page,true)).toMatchObject({room:drop,feet:27,...dry,abilities:[]});
  await j.capture(info,'138-native-live-volley-has-room-to-dodge-below');
  for(const [x,f] of [[60.3,27],[55.6,25],[51.6,23]])await hopToward(page,j,drop,x,f);
  await upToHatch(j);
  await j.through([J],roots,95);
  await j.drive([],24);
  expect(await underRead(page)).toMatchObject({room:roots,feet:46,...dry,known:true,abilities:[]});
});

test('138: доверенный один палец спускается и возвращается, без обхода игровой физики',async({browser,baseURL},info)=>{
  test.setTimeout(65000);
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await bootUnder(page,roots);
    await approachDrop(j);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const baseline=await audit();
    const touch=new FannTouch(page,await ctx.newCDPSession(page));
    await j.runLive();
    await touch.stick(0,40);await touch.mask(BIT.down);
    await expect.poll(async()=>{const s=await underRead(page);return s.room===drop&&s.ground;},{timeout:8000}).toBe(true);
    await touch.release();
    await j.capture(info,'138-trusted-single-thumb-drop');
    await touch.button('jump');await touch.mask(BIT.jump);
    await page.waitForFunction(()=>((window as unknown as W).__game.scene as Play).def.id==='k_root',{},{timeout:8000});
    await touch.release();
    // A held Jump can carry across the seam and lift off once more before
    // the thumb cancels it. Observe the native dry landing after release.
    await expect.poll(async()=>{
      const s=await underRead(page);return s.room===roots&&s.ground&&s.feet===46;
    },{timeout:8000}).toBe(true);
    await page.evaluate(()=>(window as unknown as W).__loop.stop());
    expect(await underRead(page,true)).toMatchObject({room:roots,feet:46,...dry,abilities:[],known:true,pass:1});
    expect(await audit()).toMatchObject({maxActive:1,keyboard:baseline.keyboard,synthetic:0});
    await j.capture(info,'138-trusted-single-thumb-dry-return');
  }finally{await ctx.close();}
});

test('138: Classic Continue не загружает новую Изнанку и не меняет отдельный Expedition слот',async({page})=>{
  await page.addInitScript(({drop,roots,discovery})=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set:(v:Loop)=>{loop=v;v.stop();}});
    localStorage.setItem('pamir_shadow_last','0');
    localStorage.setItem('pamir_shadow_settings',JSON.stringify({lang:'ru',music:0,sfx:0,keysAsked:true}));
    localStorage.setItem('pamir_shadow_slot_0',JSON.stringify({version:3,room:drop,saveId:drop,coins:13,flags:{},abilities:[],difficulty:'normal',visited:[drop]}));
    localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({version:3,room:roots,saveId:roots,coins:91,flags:{[discovery]:1},visited:[roots,drop]}));
  },{drop,roots,discovery});
  await page.goto('/?world=classic&hd=1');
  await page.waitForFunction(()=>!!(window as unknown as W).__loop);
  const tick=(n:number)=>page.evaluate(n=>{const g=(window as unknown as W).__game;while(n-->0)g.update();},n);
  const tap=async(key:string)=>{await page.keyboard.down(key);await tick(2);await page.keyboard.up(key);await tick(5);};
  await tick(16);
  await tap('Enter');
  if(await page.evaluate(()=>((window as unknown as W).__game.scene as Title).page==='news'))await tap('Escape');
  await tap('Enter');
  await page.waitForFunction(()=>{const g=(window as unknown as W).__game;if(!(g.scene as Play).def)g.update();return !!(g.scene as Play).def;});
  await tick(18);
  expect(await underRead(page)).toMatchObject({room:drop,roomShape:null,coins:13,hidden:true,pass:0,authoredKinds:['static','pixel']});
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('expedition4:pamir_shadow_slot_0')!))).toMatchObject({room:roots,coins:91,flags:{[discovery]:1}});
});
