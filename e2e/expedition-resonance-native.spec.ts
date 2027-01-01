import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {boardCabin,deck,dry,enterResonance,exitResonance,future,lowerArrived,mirror,proof,readResonance,
  receipts,resonance,resonanceBoot,rideLift,upperArrived,waitLift} from './fixtures/resonance-native';

import {D,J,L,R} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('141: без навыков из Зеркала, безопасный пропуск кабины, полный спуск и подъём в тишине',async({page},info)=>{
  test.setTimeout(90000);
  const j=await resonanceBoot(page);
  await j.boot();
  expect(await readResonance(page)).toMatchObject({room:mirror,feet:11,ground:true,...dry,abilities:[],flags:proof,
    coins:37,collected:receipts,sfx:0,flashes:false,lit:false,canvasW:480});
  await enterResonance(j);
  const entry=await readResonance(page,true);
  expect(entry).toMatchObject({room:resonance,checkpoint:mirror,feet:deck.top,lit:false,proof:[1,1,1,0,0]});
  const contour=await page.evaluate(solid=>{
    const p=(window as unknown as FannWindow).__game.scene as Play;
    if(p.def.id!=='k_resonance_01')throw Error('Resonance Lift missing');
    return {shape:p.def.footprint?.join('/'),roof:p.def.rows.slice(0,17).every((r,y)=>
      r.slice(0,60)==='#'.repeat(60)&&Array.from({length:60},(_,x)=>p.map.get(x,y)).every(t=>t===solid))};
  },T.SOLID);
  expect(contour).toEqual({shape:'000/011/010/011',roof:true});
  expect(entry.visits).toContain(resonance);
  expect(entry.visits).not.toContain(future);
  await j.capture(info,'141-actual-d251-mutual-stone-mouth-at-1x');
  await j.walk(deck.upperSign+.5,.22);
  await j.drive([],26);
  const top=await readResonance(page,true);
  expect(top.sign).toEqual(expect.arrayContaining([expect.objectContaining({x:58.5,y:27,text:expect.stringMatching(/boards.*cage.*iron/i)})]));
  expect(top.sign.find(s=>s.x===58.5)?.show).toBeGreaterThan(.8);
  await j.capture(info,'141-muted-minimum-light-with-readable-muted-boards-and-iron-sign');

  // Wait on the real stone dock until this departure is impossible to board,
  // then remain absolutely still through the next service cycle.
  await j.walk(deck.waitX,.21);
  await waitLift(j,s=>!!s.deck&&s.deck.y>=deck.top+1&&s.deck.y<=deck.top+4&&s.deck.dy>0);
  const miss=await readResonance(page,true);
  expect(miss).toMatchObject({room:resonance,feet:deck.top,ground:true,...dry,deck:{rider:false,blocked:false}});
  await j.capture(info,'141-missed-cabin-leaves-a-supported-safe-waiting-stance');
  await j.drive([],70);
  const waiting=await readResonance(page);
  expect(waiting).toMatchObject({x:miss.x,feet:deck.top,ground:true,...dry,deck:{rider:false}});
  expect(waiting.deck!.y).toBeGreaterThan(miss.deck!.y+5);
  await waitLift(j,upperArrived);
  await boardCabin(j,deck.top);
  await j.capture(info,'141-boarded-returning-cabin-from-the-real-upper-apron');
  const down=await rideLift(page,deck.bottom,()=>j.capture(info,'141-live-rider-midshaft-on-real-mounted-cabin'));
  expect(down.frames).toBeGreaterThan(140);
  await j.walk(deck.lowerSign+.5,.22);
  await j.drive([],24);
  const bottom=await readResonance(page,true);
  expect(bottom).toMatchObject({room:resonance,feet:deck.bottom,...dry,lit:false,sfx:0,flashes:false,next:null,
    future:false,reachedFuture:false,coins:37,collected:receipts,proof:[1,1,1,0,0]});
  expect(bottom.sign).toEqual(expect.arrayContaining([expect.objectContaining({x:57.5,y:61,text:expect.stringMatching(/on its own.*mirror/i)})]));
  expect(bottom.sign.find(s=>s.x===57.5)?.show).toBeGreaterThan(.8);
  await j.capture(info,'142-readable-dry-lower-pier-before-actual-first-Arch-entry');

  // 142 replaces the old lower end wall with a real ungated counterpart;
  // verify the physical join without removing the lift's two-way regression.
  await j.through([R],future,270);
  await j.drive([],16);
  expect(await readResonance(page,true)).toMatchObject({room:future,feet:11,ground:true,...dry,abilities:[]});
  await j.capture(info,'142-real-arch-after-physical-lower-guide-heel-door');
  await j.through([L],resonance,120);
  await j.drive([],16);
  expect(await readResonance(page,true)).toMatchObject({room:resonance,feet:deck.bottom,ground:true,...dry,
    reachedFuture:true,future:false,proof:[1,1,1,0,0]});
  await j.walk(deck.waitX,.22);
  await waitLift(j,lowerArrived);
  await boardCabin(j,deck.bottom);
  const up=await rideLift(page,deck.top);
  expect(up.frames).toBeGreaterThan(140);
  console.log('141 native reciprocal lift '+JSON.stringify({down,up}));
  const back=await exitResonance(j);
  expect(back).toMatchObject({room:mirror,feet:11,...dry,ground:true,coins:37,collected:receipts,proof:[1,1,1,0,0],
    checkpoint:mirror,abilities:[],reachedFuture:true});
  await j.capture(info,'141-real-d399-back-in-Mirror-now-facing-a-real-weathered-exit');
});

test('141: настоящее событие шага меняется с дерева на железо только внутри кабины',async({page})=>{
  test.setTimeout(60000);
  const j=await resonanceBoot(page);
  await j.boot();await enterResonance(j);
  // Main exposes the native audio facade in both Vite and production.
  // Observe its real events while preserving the audio call and muted setting.
  await page.evaluate(()=>{
    type SoundWatch=Window&{__resonanceStepEvents:string[];__sound:import('../src/audio/sound').SoundApi};
    const w=window as unknown as SoundWatch;
    const sound=w.__sound;
    w.__resonanceStepEvents=[];
    const native=sound.sfx;
    sound.sfx=function(name,pitch,volume){
      if(name==='step'||name==='clink')w.__resonanceStepEvents.push(name);
      native.call(this,name,pitch,volume);
    };
  });
  const read=()=>page.evaluate(()=>(window as unknown as {__resonanceStepEvents:string[]}).__resonanceStepEvents);
  await j.walk(deck.waitX,.21);
  const timber=await read();
  expect(timber.length).toBeGreaterThan(4);
  expect([...new Set(timber)]).toEqual(['step']);
  await waitLift(j,upperArrived);
  await j.walk(46.5,.22);
  expect(await readResonance(page)).toMatchObject({room:resonance,ground:true,deck:{rider:true}});
  expect((await read()).slice(timber.length)).toContain('clink');
  expect(await readResonance(page)).toMatchObject({sfx:0,lit:false,...dry});
});

test('141: промах под кабиной принимает каменный пол, остаётся обычный прыжок в кабину',async({page},info)=>{
  test.setTimeout(90000);
  const j=await resonanceBoot(page);
  await j.boot();await enterResonance(j);await j.walk(deck.waitX,.21);
  await waitLift(j,upperArrived);
  await boardCabin(j,deck.top,49.95);
  await j.drive([D,J],1);
  const catchFloor=await waitLift(j,s=>s.feet===63&&s.ground,135,2);
  expect(catchFloor).toMatchObject({room:resonance,feet:63,ground:true,...dry,deck:{rider:false}});
  await j.capture(info,'141-real-stone-catch-under-the-lift-never-traps-a-missed-rider');
  await j.drive([R,J],31);
  await j.drive([],20);
  expect(await readResonance(page,true)).toMatchObject({room:resonance,feet:deck.bottom,ground:true,...dry,deck:{rider:false}});
  await j.walk(deck.waitX,.22);
  await waitLift(j,lowerArrived);
  await boardCabin(j,deck.bottom);
  await rideLift(page,deck.top);
  expect(await exitResonance(j)).toMatchObject({room:mirror,feet:11,ground:true,...dry,abilities:[]});
});

test('141: прежний действительный адрес возвращает на сухой верх, не выдаёт загадку или новую точку',async({page},info)=>{
  const j=await resonanceBoot(page,{room:resonance,saveId:resonance,visited:[mirror,resonance],coins:76,
    flags:{...proof,[F.aligned]:1,[F.rope]:1,'old:unrelated':2}});
  await j.boot();await j.drive([],40);
  const live=await readResonance(page,true);
  expect(live).toMatchObject({room:resonance,feet:deck.top,...dry,ground:true,coins:76,collected:receipts,
    flags:{[F.aligned]:1,[F.rope]:1,'old:unrelated':2},next:null,future:false,reachedFuture:false});
  expect(live.x).toBeCloseTo(78.5,1);
  await j.capture(info,'141-genuine-old-room-continues-at-the-dry-supported-top');
  expect(await exitResonance(j)).toMatchObject({room:mirror,ground:true,feet:11,...dry,coins:76,proof:[1,1,1,1,1]});
});

for(const [name,visited,rim,to] of [
  ['голый адрес',[],1,mirror],['нет подтверждения сухого края',[resonance],0,'k_trail_fault'],
] as const){
  test('141: старое недопустимое сохранение — '+name,async({page})=>{
    const old={...proof,[F.rim]:rim,[F.aligned]:-1,[F.rope]:3,'old:unrelated':2};
    const j=await resonanceBoot(page,{room:resonance,saveId:resonance,visited:[...visited],coins:76,flags:old});
    await j.boot();await j.drive([],55);
    const safe=await readResonance(page,true);
    expect(safe).toMatchObject({room:to,ground:true,...dry,coins:76,collected:receipts,flags:old,lifts:0});
    expect(await j.save()).toMatchObject({room:to,saveId:to,coins:76,collected:receipts,flags:old});
  });
}

test('141: один доверенный палец садится на кабинку и выходит на верхней площадке',async({browser,baseURL},info)=>{
  test.setTimeout(75000);
  const ctx=await browser.newContext({baseURL,isMobile:true,hasTouch:true,viewport:{width:667,height:375},deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await resonanceBoot(page,{},'tg');
    await j.boot();await enterResonance(j);await j.walk(deck.waitX,.22);
    await waitLift(j,upperArrived);
    const touch=new FannTouch(page,await ctx.newCDPSession(page));
    await j.runLive();
    const before=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    await touch.stick(-43,0);await touch.mask(BIT.left);
    await page.waitForFunction(x=>((window as unknown as FannWindow).__game.scene as Play).player.cx<=x*16,deck.boardX);
    await touch.release();
    expect(await readResonance(page)).toMatchObject({room:resonance,feet:deck.top,lang:'tg',...dry,deck:{rider:true}});
    await j.capture(info,'141-trusted-stick-one-thumb-boards-the-full-width-live-cabin');
    const atDock=(y:number)=>page.waitForFunction(({y,left})=>{
      const p=(window as unknown as FannWindow).__game.scene as Play;
      return p.player.onGround&&p.player.bottom===y*16&&p.map.solids.some(s=>s.oneWay&&s.x===left*16&&s.y===y*16);
    },{y,left:deck.left},{timeout:16000});
    await atDock(deck.bottom);
    await atDock(deck.top);
    await touch.stick(43,0);await touch.mask(BIT.right);
    await page.waitForFunction(id=>((window as unknown as FannWindow).__game.scene as Play).def.id===id,mirror);
    await touch.release();
    expect(await readResonance(page,true)).toMatchObject({room:mirror,feet:11,lang:'tg',...dry,abilities:[]});
    const after=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect(after.trusted.pointerdown).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'141-trusted-one-thumb-through-the-real-return-in-Tajik');
  }finally{await ctx.close();}
});
