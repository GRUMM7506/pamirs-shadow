import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {oldHall} from './fixtures/under-frame-native';
import {stageRead,returnHall as stageReturnHall} from './fixtures/under-stage-native';
import {chalkOldBoot,stageBoot,retakeRead,retake,chalk,stage,hall,frame,win,purse,keep,dry,
 chalkToRetake,riseWest,westToLeftLip,retakeToChalk,gap,miss,retry,lower,lowerReturn,
 stageToRetake,downRoof,roofApproach,retakeToStage,waitTrace,traceDash,readPanel,D,J,R,L,dash} from './fixtures/under-retake-native';
quietPassages();

test.use({serviceWorkers:'block'});test.setTimeout(240_000);
const words={ready:'The trace parted. A reflection appeared below.',closed:'Only shadow in the empty frame, for now.',signed:"The first take was Tigran's. Three familiar cuts and his signature."};
const old={coins:56,collected:[keep,purse],saveId:chalk};

test('177: actual old Chalk Double-only, both-direction ordinary gap and safe catch, no fake Dash or Tigran roof proof, real return',async({page},info)=>{
 const j=await chalkOldBoot(page,['double'],{flags:{'ab:dash':1}}),before=await retakeRead(page);
 expect(before).toMatchObject({room:chalk,f:11,...dry,...old,abilities:['double']});expect(before.x).toBeCloseTo(8.5,1);
 await chalkToRetake(j);
 expect(await retakeRead(page)).toMatchObject({room:retake,f:28,...dry,...old,west:Array(5).fill(T.EMPTY),roof:Array(4).fill(T.EMPTY),future:false,stops:0});
 expect((await retakeRead(page)).gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double',x:103,y:50,closed:false})]));
 await j.capture(info,'177-real-Chalk-to-Retake-west');
 await riseWest(j);await westToLeftLip(j);await miss(j);await j.capture(info,'177-real-net-catch-f14');await retry(j);
 await j.walk(58.5,.22);await waitTrace(j,90,94);await j.drive([L,dash],1);expect((await retakeRead(page)).mode).not.toBe('dash');
 await j.drive([],55);expect((await retakeRead(page)).actor?.solved).toBe(false);
 // With no Dash the attempt stayed on the east brink; ordinary safe movement remains.
 if((await retakeRead(page)).f===14)await retry(j);
 else if((await retakeRead(page)).x<54)await gap(j);
 await lower(j);const closed=await readPanel(j);
 expect(closed.toast).toBe(words.closed);expect(closed.actor?.solved).toBe(false);
 expect(closed).toMatchObject({room:retake,f:47,...dry,...old,flags:before.flags,bosses:before.bosses,future:false,stops:0});
 await j.capture(info,'177-real-lower-panel-without-Dash-only-shadow');
 await lowerReturn(j);await roofApproach(j);await j.drive([J],45);await j.drive([],25);
 const roof=await retakeRead(page);expect(roof).toMatchObject({room:retake,f:3,...dry,...old});
 expect(roof.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:win,x:103,y:0,closed:true})]));
 expect(roof.visits).not.toContain(stage);await downRoof(j);await gap(j,false);
 await retakeToChalk(j);await j.capture(info,'177-real-retake-to-Chalk-return');
 await j.boot();await j.drive([],20);expect(await retakeRead(page)).toMatchObject({room:chalk,f:11,...dry,...old,flags:before.flags,bosses:before.bosses});
});

test('177: actual earned Dash early and late miss, returning trace crossing and local canonical inscription without durable gain',async({page},info)=>{
 const j=await chalkOldBoot(page,['double','dash']),before=await retakeRead(page);
 await chalkToRetake(j);await riseWest(j);await westToLeftLip(j);await gap(j);
 for(const [lo,hi] of [[12,22],[121,132]] as const){
  const attempt=await traceDash(j,lo,hi);expect(attempt.started.mode).toBe('dash');expect(attempt.after.actor?.solved).toBe(false);
  expect(attempt.after).toMatchObject({room:retake,f:11,...dry});
  await gap(j);
 }
 await j.walk(58.5,.22);const phase=await waitTrace(j,88,94);expect(phase).toMatchObject({returning:true,solved:false});
 await j.capture(info,'177-real-returning-ghost-before-Dash');
 const success=await traceDash(j,88,94);expect(success.started.mode).toBe('dash');expect(success.started.dashDir).toBe(-1);
 expect(success.after.actor?.solved).toBe(true);expect(success.after.toast).toBe(words.ready);
 await j.capture(info,'177-actual-Dash-crossing-separated-trace');
 await gap(j);await lower(j);const signed=await readPanel(j);expect(signed.toast).toBe(words.signed);
 expect(signed).toMatchObject({room:retake,f:47,...dry,...old,flags:before.flags,bosses:before.bosses,future:false,stops:0});
 await j.drive([],16);await j.capture(info,'177-real-local-Tigran-first-take-panel');
 await lowerReturn(j);await gap(j,false);await retakeToChalk(j);
 // Actual exit/re-entry clears optional observation; reload goes back to old Chalk.
 await chalkToRetake(j);expect((await retakeRead(page)).actor?.solved).toBe(false);
 await j.boot();await j.drive([],20);expect(await retakeRead(page)).toMatchObject({room:chalk,f:11,...dry,...old,flags:before.flags,bosses:before.bosses});
});

test('177: historic real Tigran bosslist permits independent Stage→Retake→Stage without Double/Dash',async({page},info)=>{
 const j=await stageBoot(page,stage,{bosses:['tigran'],visited:[hall],abilities:[],coins:73},'en'),before=await retakeRead(page);
 expect(before).toMatchObject({room:stage,f:11,...dry,abilities:[],coins:73,bosses:['tigran']});
 expect(before.flags[win]??0).toBe(0);expect((await stageRead(page)).boss).toBeNull();
 await stageToRetake(j);expect(await retakeRead(page)).toMatchObject({room:retake,f:3,...dry,abilities:[],coins:73,bosses:['tigran'],future:false});
 await j.capture(info,'177-historical-bosslist-no-kit-real-roof-arrival');
 await downRoof(j);await gap(j,false);await leftCold(j);
 expect((await retakeRead(page)).visits).not.toContain(chalk);
 await riseWest(j);await westToLeftLip(j);await gap(j);await lower(j);expect((await readPanel(j)).toast).toBe(words.closed);
 // Joined 178 adds an independent actual Double-only hatch, still cold for this no-kit Stage visit.
 expect((await retakeRead(page)).gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double',x:103,y:50,closed:true})]));
 await j.walk(104.5,.22);await j.drive([D,J],38);await j.drive([],20);await j.stand(retake,50);
 expect((await retakeRead(page)).visits).not.toContain('x_waves');
 await j.capture(info,'178-joined-old-Stage-no-kit-cold-Waves-hatch');
 await j.drive([J],37);await j.drive([],20);await j.stand(retake,47);
 await lowerReturn(j);await retakeToStage(j);expect(await retakeRead(page)).toMatchObject({room:stage,f:15,...dry,abilities:[],coins:73,bosses:['tigran'],flags:before.flags});
 await j.capture(info,'177-historical-bosslist-real-roof-reciprocal');
 expect((await stageRead(page)).boss).toBeNull();await stageReturnHall(j);
 expect(await retakeRead(page)).toMatchObject({room:hall,f:11,...dry,coins:73,bosses:['tigran'],flags:before.flags});
});
async function leftCold(j:Awaited<ReturnType<typeof stageBoot>>){
 const {leftLipToWest}=await import('./fixtures/under-retake-native');
 await leftLipToWest(j);
 expect((await retakeRead(j.page)).gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double',x:0,y:23,closed:true})]));
 await j.drive([L],55);await j.drive([],12);expect((await retakeRead(j.page)).room).toBe(retake);
}

for(const [label,value] of [['none',undefined],['negative',-1],['coercive string','1'],['boolean true',true]] as const){
 test('177: physical post-stage curtain denies '+label+' Tigran proof and old retreat works',async({page},info)=>{
  const j=await stageBoot(page,stage,{visited:[hall,stage],bosses:[],abilities:[],coins:73,
   flags:{'seen:overtime':1,...(value===undefined?{}:{[win]:value as unknown as number})}},'en');
  await j.walk(82.5,.22);await j.drive([R],105);await j.drive([],15);
  const at=await retakeRead(page);expect(at).toMatchObject({room:stage,f:15,...dry,coins:73,boss:false,locked:false});
  expect(at.visits).not.toContain(retake);
  expect(at.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:win,x:89,y:8,closed:true}),expect.objectContaining({flag:win,x:103,y:33,closed:true})]));
  if(value===true)await j.capture(info,'177-fake-boolean-proof-closed-curtain');
  expect(await stageReturnHall(j)).toMatchObject({room:hall,feet:11,coins:73,hp:5});
 });
}

test('177: valid independent Chalk or Stage archive versus malformed Retake fallback',async({browser,baseURL},info)=>{
 for(const [label,kit,bosses,expected] of [['chalk',['double'],[],retake],['stage',[],['tigran'],retake],['forged',[],[],hall]] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const p=await ctx.newPage(),j=await chalkOldBoot(p,[...kit] as SaveData['abilities'],{room:retake,saveId:retake,
    visited:[...oldHall.visited,frame,chalk,retake],bosses:[...bosses],flags:{[win]:label==='forged'?'1' as unknown as number:0}});
   await j.drive([],20);const at=await retakeRead(p);expect(at).toMatchObject({room:expected,...dry,coins:56});
   expect(at.x).toBeCloseTo(expected===retake?98.5:20.5,1);
   await j.capture(info,'177-archive-'+label);
  }finally{await ctx.close();}
 }
});

test('177: actual trusted two-thumb opposite Dash at returning trace, no keyboard during action',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);
  const j=await chalkOldBoot(page,['double','dash']);await chalkToRetake(j);await riseWest(j);await westToLeftLip(j);await gap(j);
  await j.walk(58.5,.22);await waitTrace(j,88,94);
  const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const touch=new FannTouch(page,await ctx.newCDPSession(page));await touch.stick(-42,0);await touch.button('dash');
  await touch.mask(BIT.left|BIT.dash);await j.drive([],1);expect((await retakeRead(page)).mode).toBe('dash');
  await j.drive([],12);await touch.release(false,n=>j.drive([],n));await j.drive([],35);
  expect((await retakeRead(page)).actor?.solved).toBe(true);
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit)).toMatchObject({maxActive:2,keyboard:baseline.keyboard,synthetic:0});
  await j.capture(info,'177-actual-touch-opposite-Dash');
 }finally{await ctx.close();}
});
