import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import type {SaveData} from '../src/game/save';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {FRAME_WORDS} from '../src/story/expedition-frame';
import {frameRead,hall,purse,keep,oldHall,lowerView,pressView,returnFrame,returnHall} from './fixtures/under-frame-native';
import {chalk,frame,frameBoot,chalkRead,dry,approachChalk,enterChalk,chalkLower,chalkGap,chalkMiss,chalkRetry,leaveChalk,chalkUp,waitObserved,waitCycle,J,U} from './fixtures/under-chalk-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(600_000);
const old={coins:56,collected:[keep,purse],saveId:hall,abilities:['double']};
const unvisited=['x_retake','x_cut'];
const words={need:'First I should stand by the chalk between steps.',ready:'The second trace appeared. Now the difference is visible.',noisy:'These boards answered again. Back to the chalk mark.',silent:'No answering step here. The old stage outline appears behind the curtain.',contour:'The old outline: an empty frame above a low platform.'};

test('176: real Hall→Frame→Chalk, watch both repeats, wrong board retry, actual silent choice and old return/Continue',async({page},info)=>{
  const j=await frameBoot(page),before=await chalkRead(page);
  await approachChalk(j);
  const side=await chalkRead(page);
  expect(side).toMatchObject({room:frame,f:28,...dry,...old,mouth:Array(5).fill(T.EMPTY),preview:null});
  expect(side.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double',x:89,y:23,closed:false})]));
  expect(side.visits).not.toContain(chalk);
  await j.capture(info,'176-Frame-real-side-mouth-before-Chalk-discovery');
  await enterChalk(j);
  const entry=await chalkRead(page);
  expect(entry).toMatchObject({room:chalk,f:11,...dry,...old,mouth:Array(5).fill(T.EMPTY),future:[false,false],stops:0,actor:{observed:false,solved:false}});
  expect(entry.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double',x:89,y:6,closed:false}),expect.objectContaining({flag:'ab:double',x:73,y:33,w:4,h:1,closed:false})]));
  expect(entry.visits).toContain(chalk);expect(entry.visits.filter(v=>unvisited.includes(v))).toEqual([]);
  await j.capture(info,'176-real-Chalk-entry-opaque-reciprocal');
  await chalkLower(j);
  await j.walk(69.5,.22);const early=await chalkUp(j);expect(early.actor).toMatchObject({observed:false,solved:false});expect(early.toast).toBe(words.need);
  await j.walk(67.5,.22);expect((await waitCycle(j,14,26)).actor).toMatchObject({firstPulse:true,secondPulse:false});
  await j.capture(info,'176-real-first-paired-footprint-pulse');
  await waitObserved(j);
  const watched=await chalkRead(page);
  expect(watched.actor).toMatchObject({observed:true,solved:false,firstPulse:false,secondPulse:true});expect(watched.toast).toBe(words.ready);
  await j.drive([],12);
  expect((await chalkRead(page)).actor?.secondPulse).toBe(true);
  await j.capture(info,'176-real-both-footprints-witnessed-from-observer');
  await j.walk(69.5,.22);const wrong=await chalkUp(j);
  expect(wrong.actor).toMatchObject({observed:false,solved:false});expect(wrong.toast).toBe(words.noisy);
  expect(wrong.flags).toEqual(before.flags);
  await j.drive([],16);await j.capture(info,'176-real-noisy-board-wrong-choice');
  await j.walk(67.5,.22);await waitObserved(j);
  await chalkMiss(j);await j.capture(info,'176-real-safe-f32-catch');
  await chalkRetry(j);await j.walk(81.5,.22);const correct=await chalkUp(j);
  expect(correct.actor).toMatchObject({observed:true,solved:true});expect(correct.toast).toBe(words.silent);
  expect(correct).toMatchObject({room:chalk,f:29,...dry,...old,stops:0,boss:false,future:[false,false],flags:before.flags,bosses:before.bosses});
  await j.drive([],16);await j.capture(info,'176-real-silent-pad-earned-contour-access');
  await j.walk(84.5,.22);expect((await chalkUp(j)).toast).toBe(words.contour);await j.drive([],15);
  await j.capture(info,'176-real-local-old-stage-contour');
  await j.drive([U],100);await j.drive([],3);
  expect(await chalkRead(page)).toMatchObject({...old,flags:before.flags,bosses:before.bosses,stops:0,boss:false});
  await chalkGap(j,false);await leaveChalk(j);
  expect(await chalkRead(page)).toMatchObject({room:frame,f:28,...dry,...old,flags:before.flags});
  await j.capture(info,'176-real-Chalk-to-Frame-return');
  await lowerView(j);expect((await pressView(j)).toast).toBe(FRAME_WORDS.en.signed);
  await returnFrame(j);await returnHall(j);
  await j.boot();await j.drive([],20);
  expect(await frameRead(page)).toMatchObject({room:hall,f:11,...dry,...old,flags:before.flags,bosses:before.bosses});
});

test('176: interrupted observation cannot solve on the old silent pad, actual fresh visits and reload reset',async({page},info)=>{
  const j=await frameBoot(page);await approachChalk(j);await enterChalk(j);await chalkLower(j);
  for(let i=0;i<200;i+=2){if((await chalkRead(page)).actor?.watching)break;await j.drive([],2);}
  expect((await chalkRead(page)).actor?.watching).toBe(true);
  await j.drive([J],10);expect((await chalkRead(page)).actor).toMatchObject({watching:false,observed:false,solved:false});
  await j.drive([],55);
  await chalkGap(j);await j.walk(81.5,.22);const denied=await chalkUp(j);
  expect(denied.actor).toMatchObject({observed:false,solved:false});expect(denied.toast).toBe(words.need);
  await j.capture(info,'176-no-observation-no-silent-choice');
  await chalkGap(j,false);await leaveChalk(j);await enterChalk(j);await chalkLower(j);
  expect((await chalkRead(page)).actor).toMatchObject({observed:false,solved:false});
  await waitObserved(j);await chalkGap(j);await j.walk(81.5,.22);expect((await chalkUp(j)).actor?.solved).toBe(true);
  await j.boot();await j.drive([],20);expect(await frameRead(page)).toMatchObject({room:hall,f:11,...dry,...old});
  await approachChalk(j);await enterChalk(j);await chalkLower(j);
  expect((await chalkRead(page)).actor).toMatchObject({observed:false,solved:false});
});

for(const [name,kit,flag] of [['owned Double',['double'],0],['forged raw Double',[],1],['malformed raw ability','double',1]] as const){
  test('176: historical imported Chalk address — '+name,async({page},info)=>{
    const j=await frameBoot(page,{room:chalk,saveId:chalk,visited:[...oldHall.visited,frame,chalk],
      abilities:kit as unknown as SaveData['abilities'],flags:{'ab:double':flag}});
    await j.drive([],25);const at=await chalkRead(page);
    if(Array.isArray(kit)&&kit.includes('double')){
      expect(at).toMatchObject({room:chalk,f:11,...dry,coins:56,collected:[keep,purse],actor:{observed:false,solved:false}});
      expect(at.x).toBeCloseTo(8.5,1);
      await j.capture(info,'176-old-legal-Chalk-dry-canonical-start');
    }else{
      expect(at).toMatchObject({room:hall,f:11,...dry,coins:56,collected:[keep,purse],saveId:hall});
      await j.capture(info,'176-old-forged-address-restores-real-Hall');
    }
  });
}

test('176: trusted two-thumb real Chalk gap without keyboard, local ground candidate after observation',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await frameBoot(page);await approachChalk(j);await enterChalk(j);await chalkLower(j);await waitObserved(j);await j.walk(71.5,.22);
    const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),touch=new FannTouch(page,await ctx.newCDPSession(page));
    await touch.stick(42,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
    await j.drive([],19);await touch.release(false,n=>j.drive([],n));
    await touch.stick(42,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
    let spent=false;
    for(let i=0;i<44;i++){await j.drive([],1);const s=await chalkRead(page);if(!s.double)spent=true;if(s.x>=77.2)break;}
    await touch.release(false,n=>j.drive([],n));await j.drive([],35);
    expect(spent).toBe(true);expect(await chalkRead(page)).toMatchObject({room:chalk,f:29,...dry,actor:{observed:true,solved:false}});
    await j.capture(info,'176-native-touch-two-thumb-real-gap');
    await touch.stick(42,0);await touch.mask(BIT.right);
    for(let i=0;i<45&&(await chalkRead(page)).x<81.1;i++)await j.drive([],1);
    await touch.release(false,n=>j.drive([],n));await j.drive([],8);
    await touch.stick(0,-42);await touch.mask(BIT.up);await j.drive([],1);
    await touch.release(false,n=>j.drive([],n));
    expect((await chalkRead(page)).actor?.solved).toBe(true);
    await j.drive([],15);await j.capture(info,'176-native-touch-real-silent-choice');
    expect(await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit)).toMatchObject({maxActive:2,keyboard:baseline.keyboard,synthetic:0});
  }finally{await ctx.close();}
});
