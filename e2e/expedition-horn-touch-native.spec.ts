import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {advanceTo} from './fixtures/salt-step-native';
import {HORN,THREADS,hornBoot,stepAt,stepRead,riseHornLower,lowerCall,calls,waitCall,threadsFromRoof,threadsRoof} from './fixtures/horn-native';
quietPassages();

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,deviceScaleFactor:1});
test.setTimeout(180_000);
test('171 Horn: trusted one-thumb vertical seams and native lower call without Wall',async({page},info)=>{
  await auditTouches(page);
  const j=await hornBoot(page,HORN,{visited:[HORN],abilities:[]},'tg');await j.boot();
  await j.walk(44.5,.23);await stepAt(j,HORN,81);
  const t=new FannTouch(page,await page.context().newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const release=()=>t.release(false,n=>j.drive([],n));
  const before=await audit();
  await t.stick(0,43);
  try{
    await t.mask(BIT.down);
    await advanceTo(j,[],s=>s.room===THREADS,'real one-thumb downward crossing',130,1);
  }finally{await release();}
  await j.drive([],22);await stepAt(j,THREADS,3);
  await j.capture(info,'171-trusted-one-thumb-Threads-descent');
  await threadsFromRoof(j);await threadsRoof(j);
  const upBefore=await audit();
  await t.button('jump');
  try{
    await t.mask(BIT.jump);
    await advanceTo(j,[],s=>s.room===HORN,'real one-thumb upward crossing',80,1);
  }finally{await release();}
  await j.drive([],22);await stepAt(j,HORN,81);
  const after=await audit();
  expect(after).toMatchObject({synthetic:0,keyboard:upBefore.keyboard,maxActive:1});
  expect(after.trusted.pointerdown).toBe((before.trusted.pointerdown??0)+2);
  await riseHornLower(j);await j.walk(53.5,.22);await j.drive([],12);await stepAt(j,HORN,45);
  const callBefore=await audit(),prior=await stepRead(page);
  await t.stick(0,-43);
  try{
    await t.mask(BIT.up);await j.drive([],1);
    expect(await lowerCall(page)).toMatchObject({phase:'calling',arrived:true});
  }finally{await release();}
  expect((await calls(page)).words).toMatch(/Дар ин ҷо садо аз пайроҳа мегузарад/);
  await j.capture(info,'171-trusted-Tajik-real-lower-call');
  await waitCall(j,async()=>(await calls(page)).called===1,160);
  expect((await stepRead(page)).writes).toBe(prior.writes+1);
  const callAfter=await audit();
  expect(callAfter).toMatchObject({synthetic:0,keyboard:callBefore.keyboard,maxActive:1});
  expect(callAfter.trusted.pointerdown).toBe((callBefore.trusted.pointerdown??0)+1);
  await j.capture(info,'171-trusted-local-lamb-settled-no-old-reward');
});
