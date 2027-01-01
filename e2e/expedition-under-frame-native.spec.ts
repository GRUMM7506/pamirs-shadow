import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {UNDER_STAGE_WIN} from '../src/story/expedition-under-stage';
import {FRAME_WORDS} from '../src/story/expedition-frame';
import {hallRead,restAtBed,standFromBed} from './fixtures/under-hall-native';
import {frameBoot,frameRead,hall,frame,purse,keep,good,hallCollar,enterFrame,frameUpper,midGallery,
  crossGap,lowerView,returnFrame,returnHall,missGap,retryGap,pressView,airView,D,J,U} from './fixtures/under-frame-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(240_000);
const futureRooms=['x_chalk','x_lamp','x_negative'];
const signedEn=FRAME_WORDS.en.signed;
// Chalk and Lamp are legitimate Double-gated apertures; Negative has a separate exact receipt.
const rock=[true,false,false,false];

test('175: old Hall Continue, true Double-only lower Frame, missed ridge and safe catch, authentic signature and reciprocal return',async({page},info)=>{
  const j=await frameBoot(page),before=await frameRead(page);
  expect(before).toMatchObject({room:hall,f:11,saveId:hall,saveRoom:hall,coins:56,collected:[keep,purse],abilities:['double'],...good});
  expect(before.x).toBeCloseTo(20.5,1);
  expect(before.bosses).not.toContain('tigran');
  await restAtBed(j);await standFromBed(j);
  await enterFrame(j);
  const entry=await frameRead(page);
  expect(entry).toMatchObject({room:frame,f:3,...good,saveId:hall,coins:56,collected:[keep,purse],frameRoof:Array(4).fill(T.EMPTY),future:rock,stops:0});
  expect(entry.guards).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double',x:89,y:23,w:1,h:5,closed:false}),expect.objectContaining({flag:'ab:double',x:43,y:50,w:4,h:1,closed:false}),expect.objectContaining({flag:'design:discover_x_negative',x:30,y:6,w:1,h:5,closed:true})]));
  expect(entry.visits).toContain(frame);
  expect(entry.visits.filter(r=>futureRooms.includes(r))).toEqual([]);
  await j.capture(info,'175-actual-Hall-to-Frame-opaque-roof');
  await frameUpper(j);
  const upper=await pressView(j);expect(upper.toast??upper.dialog).toEqual(FRAME_WORDS.en.empty);
  await j.drive([],15);await j.capture(info,'175-upper-view-real-first-stand');
  await midGallery(j);await missGap(j);
  await j.capture(info,'175-real-f32-safe-catch-after-early-jump');
  await retryGap(j);await j.capture(info,'175-real-double-retry-after-catch');
  await j.walk(69.5,.22);await crossGap(j,false);await j.capture(info,'175-real-west-direct-double-tick22');
  await j.walk(63.5,.22);await crossGap(j);await lowerView(j);
  expect(await frameRead(page)).toMatchObject({room:frame,f:47,...good,saveId:hall,coins:56,stops:0});
  const air=await airView(j);expect(air.toast??air.dialog??'').not.toContain(signedEn);
  await j.drive([],60);await j.walk(60.5,.22);
  const seen=await pressView(j);expect(seen.toast??seen.dialog).toContain(signedEn);
  expect(seen).toMatchObject({room:frame,f:47,...good,saveId:hall,coins:56,collected:[keep,purse],future:rock,stops:0,boss:false});
  expect(seen.flags).toEqual(before.flags);expect(seen.bosses).toEqual(before.bosses);expect(seen.flags[UNDER_STAGE_WIN]??0).toBe(0);
  await j.drive([],15);await j.capture(info,'175-authentic-lower-view-canonical-unsigned-win');
  await j.drive([U],80);await j.drive([],10);
  expect(await frameRead(page)).toMatchObject({coins:56,collected:[keep,purse],flags:before.flags,bosses:before.bosses,saveId:hall});
  await returnFrame(j,async label=>j.capture(info,label));await returnHall(j);
  await j.capture(info,'175-actual-Frame-to-Hall-old-bed');
  await j.boot();await j.drive([],20);
  expect(await frameRead(page)).toMatchObject({room:hall,f:11,...good,saveRoom:hall,saveId:hall,coins:56,collected:[keep,purse],flags:before.flags,bosses:before.bosses});
});
for(const [name,abilities,fake] of [
  ['absent Double',[],undefined],['numeric fake flag',[],1],['string fake flag',[],'1'],['true fake flag',[],true],
  ['malformed modern raw ability','double',1],['malformed modern array',[true,1,'DOUBLE'],1],
] as const){
  test('175: actual Hall bottom shutter denies '+name,async({page},info)=>{
    const j=await frameBoot(page,{abilities:abilities as unknown as SaveData['abilities'],
      flags:fake===undefined?{}:{'ab:double':fake as unknown as number}});
    await hallCollar(j);
    const at=await frameRead(page);
    expect(at).toMatchObject({room:hall,f:31,...good,saveId:hall});
    expect(at.guards.filter(g=>g.flag==='ab:double'&&g.closed)).not.toHaveLength(0);
    await j.drive([D,J],40);await j.drive([],25);
    const blocked=await frameRead(page);expect(blocked.room).toBe(hall);expect(blocked.visits).not.toContain(frame);
    expect(blocked).toMatchObject({hp:5,deaths:0,coins:56,collected:[keep,purse],adjacent:null,saveId:hall});
    if(fake===true)await j.capture(info,'175-fake-bool-gate-still-physical');
    await returnHall(j);
    expect(await frameRead(page)).toMatchObject({room:hall,f:11,...good,saveId:hall});
    await j.boot();await j.drive([],20);
    expect(await hallRead(page)).toMatchObject({room:hall,feet:11,checkpoint:hall,coins:56,got:true});
  });
}

test('175: trusted two-finger actual Double over Frame ridge without keyboard',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await frameBoot(page);await enterFrame(j);await frameUpper(j);await midGallery(j);
    const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const touch=new FannTouch(page,await ctx.newCDPSession(page));
    await touch.stick(42,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
    await j.drive([],19);
    await touch.release(false,n=>j.drive([],n));
    expect((await frameRead(page)).ground).toBe(false);
    await touch.stick(42,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
    let spent=false;
    for(let i=0;i<40;i++){
      await j.drive([],1);const s=await frameRead(page);if(!s.double)spent=true;
      if(s.x>=69.2)break;
    }
    await touch.release(false,n=>j.drive([],n));await j.drive([],35);
    expect(spent).toBe(true);expect(await frameRead(page)).toMatchObject({room:frame,f:28,...good});
    await j.capture(info,'175-native-two-finger-double-gap-success');
    expect(await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit)).toMatchObject({maxActive:2,keyboard:baseline.keyboard,synthetic:0});
  }finally{await ctx.close();}
});
