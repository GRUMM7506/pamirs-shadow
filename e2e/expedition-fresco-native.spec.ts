import {test,expect} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import type {Game} from '../src/game/game';
import {BIT} from '../src/engine/input';
import {FannTouch,type FannWindow} from './fann-input';
import {acceptedTouch,auditTouches,core,D,dry,J,L,R,U} from './fixtures/well-native';
import {market} from './fixtures/measure-native';
import {comparePainting,descendGallery,drainCharog,eastPaintingReturn,enterFromHall,frescoBoot,frescoRoom,
  fromLowerPainting,guardAtGround,hall,leftPainting,marketBack,readFresco,reachEastPainting,rightPainting,
  shutters,throughMarketEast,towardLowerPainting,upToHall,witness} from './fixtures/fresco-native';

test.use({serviceWorkers:'block'});

test('Fresco • native Hall drop and west/east readings without Light, revisit once, both neighbors',async({page},info)=>{
  test.setTimeout(180_000);
  const j=await frescoBoot(page);
  expect(await j.boot()).toMatchObject({room:hall,bottom:11,...dry});
  const base=await readFresco(page);
  await enterFromHall(j);
  await j.capture(info,'fresco-actual-hall-to-gallery-roof');
  await descendGallery(j);
  await j.capture(info,'fresco-west-junction-before-paintings');
  await towardLowerPainting(j);
  expect(await readFresco(page)).toMatchObject({known:[],flags:base.flags,learnedLight:false,lighting:false,coins:41,cache:[]});
  await j.drive([J],2);
  await j.drive([U],2);
  await j.drive([],46);
  expect(await readFresco(page)).toMatchObject({known:[],modal:false});
  await comparePainting(j,page,info,leftPainting,'Мастер ламп',true,'fresco-actual-read-lamp-maker-ru');
  await comparePainting(j,page,info,leftPainting,'Мастер ламп',false,'fresco-repeat-no-autosave-ru');
  await fromLowerPainting(j);
  await reachEastPainting(j);
  await comparePainting(j,page,info,rightPainting,'Ночь без песни',true,'fresco-actual-read-night-ru');
  expect(await readFresco(page)).toMatchObject({known:[leftPainting,rightPainting],flags:base.flags,futureRock:false,palmRoofOpen:true,palmRoofClosed:true,
    futureVisited:false,cache:[],coins:41,hp:5});
  await eastPaintingReturn(j);
  await marketBack(j);
  await j.capture(info,'fresco-actual-return-upper-market');
  await throughMarketEast(j);
  await upToHall(j);
  expect(await readFresco(page)).toMatchObject({room:hall,flags:base.flags,coins:41,cache:[],hp:5});
  await j.capture(info,'fresco-actual-upward-return-column-hall');
});

test('Fresco • real Market entry, out-of-order read at real zero power, first save only then Continue',async({page},info)=>{
  test.setTimeout(180_000);
  const j=await frescoBoot(page,market,{abilities:[...core,'light'],flags:{'design:discover_r_palm':1}},'en');
  expect(await j.boot()).toMatchObject({room:market,bottom:28,...dry});
  const base=await readFresco(page);
  expect(base.flags).toMatchObject({[witness]:1,[shutters]:0});
  await throughMarketEast(j);
  await reachEastPainting(j);
  await drainCharog(j,page);
  await comparePainting(j,page,info,rightPainting,'A Night Without Song',true,'fresco-zero-light-night-en');
  expect(await readFresco(page)).toMatchObject({room:frescoRoom,known:[rightPainting],light:0,flags:base.flags,
    futureRock:false,palmRoofOpen:true,palmRoofClosed:false,futureVisited:false,coins:41,cache:[]});
  expect((await j.save()).flags['design:discover_r_palm']).toBe(1);
  for(let k=0;k<3;k++){
    await j.drive([J,U],9);
    await j.drive([],40);
  }
  expect(await readFresco(page)).toMatchObject({room:frescoRoom,futureRock:false,palmRoofOpen:true,palmRoofClosed:false,futureVisited:false});
  await j.capture(info,'fresco-east-panel-jump-does-not-auto-enter-linked-secret');
  expect(await j.boot()).toMatchObject({room:market,bottom:28,...dry});
  await throughMarketEast(j);
  await towardLowerPainting(j);
  await drainCharog(j,page);
  expect(await readFresco(page)).toMatchObject({known:[rightPainting],light:0,flags:base.flags});
  await comparePainting(j,page,info,leftPainting,'The Lamp-Maker',true,'fresco-zero-light-lamp-en');
  expect(await readFresco(page)).toMatchObject({known:[rightPainting,leftPainting],flags:base.flags,light:0});
  await fromLowerPainting(j);
  await upToHall(j);
  expect(await readFresco(page)).toMatchObject({room:hall,flags:base.flags,hp:5,coins:41,cache:[]});
});

test('Fresco • imported one-of-two in Tajik stays single per ID and does not grant story flags',async({page},info)=>{
  const j=await frescoBoot(page,market,{frescoes:['pamir_star',leftPainting]},'tg');
  await j.boot();
  const before=await readFresco(page);
  await throughMarketEast(j);
  await towardLowerPainting(j);
  await comparePainting(j,page,info,leftPainting,'Устои чароғсоз',false,'fresco-tajik-old-reading');
  await fromLowerPainting(j);
  await reachEastPainting(j);
  await comparePainting(j,page,info,rightPainting,'Шаби бесуруд',true,'fresco-tajik-missing-reading');
  expect(await readFresco(page)).toMatchObject({known:['pamir_star',leftPainting,rightPainting],flags:before.flags});
  const registered=await readFresco(page);
  // Pause is a lazy-loaded native modal. Wait for the actual observed
  // menu, then verify every genuine input advances the intended selection.
  const menu=()=>page.evaluate(()=>{
    const m=((window as unknown as FannWindow).__game.scene as import('../src/game/play').Play).modal as unknown as {page?:string;sel?:number;sub?:number;tab?:number;items?:()=>string[]} | null;
    return m?{page:m.page,sel:m.sel,sub:m.sub,tab:m.tab,items:m.items?.()??[]}:null;
  });
  await j.drive(['Escape'],2);
  await j.drive([],12);
  await expect.poll(menu,{timeout:6000}).toMatchObject({page:'main',sel:0});
  const main=await menu();
  console.log('Actual loaded old pause menu',JSON.stringify(main));
  const journal=main!.items.indexOf('Журнал');expect(journal).toBeGreaterThanOrEqual(0);
  for(let i=1;i<=journal;i++){
    await j.drive([D],2);await j.drive([],7);
    expect(await menu()).toMatchObject({page:'main',sel:i});
  }
  await j.drive(['Enter'],2);await j.drive([],10);
  expect(await menu()).toMatchObject({page:'journal',tab:0,sub:0});
  for(let i=1;i<=4;i++){
    await j.drive([D],2);await j.drive([],7);
    expect(await menu()).toMatchObject({page:'journal',tab:0,sub:i});
  }
  console.log('Actual selected old B mural journal row',JSON.stringify(await menu()));
  await j.drive(['Enter'],2);await j.drive([],34);
  expect(await readFresco(page)).toMatchObject({painting:rightPainting,title:'Шаби бесуруд',fresh:false,writes:registered.writes});
  await j.capture(info,'fresco-journal-reopens-the-same-tajik-record');
});

test('Fresco • authoritative Guardian patrol/tell, then genuine jump out from its running lane',async({page},info)=>{
  const j=await frescoBoot(page,market);
  await j.boot();
  await j.walk(147.15,.24);
  await j.through([R],frescoRoom,100);
  const initial=(await readFresco(page)).guardian[0];
  expect(initial).toMatchObject({alive:true,state:0});
  await j.axes('Fresco native low refuge',frescoRoom,[[R,'x','more',34.2,320,true]]);
  await j.drive([],10);
  await j.stand(frescoRoom,15);
  const moved=(await readFresco(page)).guardian[0];
  expect(moved.x).not.toBe(initial.x);
  const tell=await guardAtGround(page,j,'Fresco cue',m=>m.state===1&&m.tell>0);
  expect(tell.alive).toBe(true);
  await j.capture(info,'fresco-guardian-live-windup');
  await j.drive([J,L],16);
  await j.drive([],25);
  await j.stand(frescoRoom,12);
  await guardAtGround(page,j,'Fresco safe lane after cue',m=>m.state===2||m.state===3);
  expect(await readFresco(page)).toMatchObject({room:frescoRoom,hp:5,deaths:0,guardian:[expect.objectContaining({alive:true})]});
  await j.capture(info,'fresco-safe-jump-away-from-live-guardian');
});

test('Fresco • genuine touch crosses Market lip and reads one grounded entry without keyboard',async({browser,baseURL},info)=>{
  test.setTimeout(130_000);
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await frescoBoot(page,market,{},'tg');
    expect(await j.boot()).toMatchObject({room:market,bottom:28,...dry});
    await j.walk(147.15,.24);
    const t=new FannTouch(page,await c.newCDPSession(page));
    type W = Window & {__loop:Loop};
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await j.runLive();
    try{
      await t.stick(43,0);
      await t.mask(BIT.right);
      await expect.poll(async()=>(await j.state()).room,{timeout:4500}).toBe(frescoRoom);
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as W).__loop.stop());
    }
    await j.drive([],60);
    await j.stand(frescoRoom,11);
    await j.capture(info,'fresco-settled-mobile-market-crossing');
    expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    await towardLowerPainting(j);
    const readBefore=await audit();
    await j.runLive();
    try{
      await t.stick(0,-43);
      await t.mask(BIT.up);
      await expect.poll(async()=>(await readFresco(page)).title,{timeout:5000}).toBe('Устои чароғсоз');
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as W).__loop.stop());
    }
    await j.drive([],41);
    expect(await audit()).toMatchObject({keyboard:readBefore.keyboard,synthetic:0,maxActive:1});
    expect(await page.evaluate(()=>{
      const touch=(window as unknown as FannWindow).__touch;
      return {tapToClose:touch.advanceMode(),buttons:touch.buttons().map(b=>b.id)};
    })).toEqual({tapToClose:true,buttons:[]});
    await j.capture(info,'fresco-tajik-mural-trusted-touch-small-screen');
    const closeBefore=await audit();
    await j.runLive();
    try{
      await page.touchscreen.tap(451,326);
      await expect.poll(async()=>(await readFresco(page)).modal,{timeout:4000}).toBe(false);
    }finally{
      await page.evaluate(()=>(window as unknown as W).__loop.stop());
    }
    const closeAfter=await audit();
    expect(closeAfter).toMatchObject({keyboard:closeBefore.keyboard,synthetic:0,maxActive:1});
    expect(closeAfter.trusted.pointerdown).toBeGreaterThan(closeBefore.trusted.pointerdown??0);
    expect(await page.evaluate(()=>{
      const touch=(window as unknown as FannWindow).__touch;
      return touch.buttons().some(b=>b.id==='attack');
    })).toBe(true);
    await j.capture(info,'fresco-tajik-footer-closed-controls-restored');
    await j.drive([],19);
    await fromLowerPainting(j);
    await j.walk(2.4,.19);
    await acceptedTouch(page,j,info,'fresco-trusted-left-to-market','left',async()=>(await j.state()).room===market);
    await j.drive([],49);
    await j.stand(market,28);
  }finally{await c.close();}
});

test('Fresco • untouched Classic room uses canonical legacy frame and separate slot',async({page},info)=>{
  type CW=Window&{__loop:Loop;__game:Game};
  await page.addInitScript(()=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v:Loop){loop=v;loop.stop();}});
    localStorage.setItem('pamir_shadow_last','0');
    localStorage.setItem('pamir_shadow_slot_0',JSON.stringify({
      version:3,room:'r_frescoes',saveId:'r_frescoes',coins:41,abilities:['swim'],frescoes:[],visited:['r_frescoes'],
    }));
  });
  const key=async(inputs:string[],frames:number)=>{
    for(const name of inputs)await page.keyboard.down(name);
    try{await page.evaluate(n=>{
      const g=(window as unknown as CW).__game;
      for(let i=0;i<n;i++)g.update();
    },frames);}finally{for(const name of inputs)await page.keyboard.up(name);}
  };
  await page.goto('/?hd=1');
  await page.waitForFunction(()=>!!(window as unknown as CW).__loop);
  await key([],16);
  await key(['Enter'],3);
  await key([],3);
  if(await page.evaluate(()=>((window as unknown as CW).__game.scene as {page?:string}).page==='news')){
    await key(['Escape'],2);
    await key([],5);
  }
  await key(['Enter'],2);
  await key([],88);
  const initial=await readFresco(page);
  expect(initial).toMatchObject({room:frescoRoom,y:15,grounded:true,known:[],coins:41});
  expect(initial.paintings.map(p=>p.slice(0,2))).toEqual([[leftPainting,5.5],[rightPainting,25.5]]);
  for(let i=0;i<40;i++){
    const x=(await readFresco(page)).x;
    if(Math.abs(x-5.5)<.19)break;
    await key([x<5.5?'ArrowRight':L],Math.max(1,Math.floor((Math.abs(x-5.5)-.15)*6)));
    await key([],7);
  }
  await key([U],2);
  await key([],34);
  expect(await readFresco(page)).toMatchObject({room:frescoRoom,painting:leftPainting,title:'Мастер ламп',fresh:true,coins:41});
  const saved=await page.evaluate(()=>({
    classic:JSON.parse(localStorage.getItem('pamir_shadow_slot_0')!),
    expedition:localStorage.getItem('expedition4:pamir_shadow_slot_0'),
  }));
  expect(saved.classic.frescoes).toEqual([leftPainting]);
  expect(saved.expedition).toBeNull();
  await page.evaluate(()=>(window as unknown as CW).__game.render(1));
  await page.screenshot({path:info.outputPath('fresco-classic-canonical-reading.png')});
});
