import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {untilPhysical} from './fixtures/line-native';
import {bodySnapshot,quietUntil,SATCHEL,SETTLED,SHEARS,STEP,shearsBoot,shearsRead,stepAt,stepRead,toStation} from './fixtures/shears-native';

test.use({serviceWorkers:'block',viewport:{width:667,height:375},isMobile:true,deviceScaleFactor:1});
test.setTimeout(180_000);
test('169 Shears: muted native one-thumb two-click rhythm and two-finger real reverse hatch, not synthetic touch',async({page},info)=>{
  await auditTouches(page);
  const j=await shearsBoot(page,SHEARS,{visited:[STEP,SATCHEL,SHEARS]},'tg');
  await j.boot();await toStation(j);
  const old=await stepRead(page),snapshot=bodySnapshot(old);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const t=new FannTouch(page,await page.context().newCDPSession(page));
  const start=await audit(),release=()=>t.release(false,n=>j.drive([],n));
  const tap=async()=>{
    await t.stick(0,-43);try{await j.drive([],2);await t.mask(BIT.up);}finally{await release();}
  };
  await tap();
  await quietUntil(j,async()=>((await shearsRead(page)).age??0)>=17,35);
  await tap();
  await quietUntil(j,async()=>(await shearsRead(page)).phase==='moving',75);
  expect(await shearsRead(page)).toMatchObject({flag:0});
  await quietUntil(j,async()=>(await shearsRead(page)).flag===1,240);
  const first=await audit(),after=await stepRead(page);
  expect(first).toMatchObject({synthetic:0,keyboard:start.keyboard,maxActive:1});
  expect(first.trusted.pointerdown).toBe((start.trusted.pointerdown??0)+2);
  expect(bodySnapshot(after)).toEqual({...snapshot,flags:{...snapshot.flags,[SETTLED]:1}});
  expect((await shearsRead(page)).words).toMatch(/оғили васеъ/iu);
  await j.capture(info,'169-trusted-Tajik-rhythm-one-thumb-real-settled-flock');
  await j.walk(25.5,.23);await stepAt(j,SHEARS,12);
  await j.walk(15.5,.23);await stepAt(j,SHEARS,14);
  const exitBefore=await audit();
  await t.stick(0,43);await t.button('jump');
  try{await j.drive([],3);await t.mask(BIT.down|BIT.jump);}finally{await release();}
  await untilPhysical(j,[],SATCHEL,4);
  const exitAfter=await audit();
  expect(exitAfter).toMatchObject({synthetic:0,keyboard:exitBefore.keyboard,maxActive:2});
  expect(exitAfter.trusted.pointerdown).toBe((exitBefore.trusted.pointerdown??0)+2);
  await j.capture(info,'169-trusted-two-finger-real-return-to-Satchel-roof');
});
