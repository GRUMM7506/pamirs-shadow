import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {caisson,caissonNative,wreck} from './fixtures/caisson-native';
import {caissonCurrentProbes,caissonFlowAndLatch,earlyCaissonReturn,prepareWreckIntake,caissonRoute as route} from './fixtures/caisson-plan';

test.use({serviceWorkers:'block'});

test('Caissons real route: continue at Wreck, return before latch, leave by unchanged main west seam',async({page},info)=>{
  await earlyCaissonReturn(await caissonNative(page,'history'),route,info);
});
test('Caissons real route: actual latch and reload',async({page},info)=>{
  await caissonFlowAndLatch(await caissonNative(page,'flag'),route,info);
});


test('Caissons real route: opposing tidal lanes move a resting swimmer',async({page},info)=>{
  await caissonCurrentProbes(await caissonNative(page,'flag'),route,info);
});

test('Caissons real route: wet collar both ways on trusted Chromium touch',async({browser},info)=>{
  const mobile=await browser.newContext({
    serviceWorkers:'block',viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,
  });
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    // Honest split: keyboard approaches the seam from Continue; the two
    // seam crossings below are entirely live touch, no keyboard or replay.
    const j=await caissonNative(page,'history');
    await j.boot();
    await prepareWreckIntake(j,route);
    const before=await j.state();
    expect(before).toMatchObject({room:wreck,wet:true,hp:5,latch:0});
    const initial=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit.keyboard);
    const touch=new FannTouch(page,await mobile.newCDPSession(page));
    await touch.stick(0,40);
    await touch.mask(BIT.down);
    await j.runLive();
    await expect.poll(async()=>(await j.state()).room,{timeout:15000}).toBe(caisson);
    await touch.release();
    expect(await j.state()).toMatchObject({room:caisson,hp:5,latch:0});
    await j.capture(info,'caissons-trusted-touch-arrival');
    await touch.stick(0,-40);
    await touch.mask(BIT.up);
    await expect.poll(async()=>(await j.state()).room,{timeout:15000}).toBe(wreck);
    await touch.release();
    expect(await j.state()).toMatchObject({room:wreck,hp:5,deaths:0,latch:0});
    await j.capture(info,'caissons-trusted-touch-wreck-return');
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({keyboard:initial,synthetic:0,maxActive:1});
    expect(audit.trusted.pointermove).toBeGreaterThanOrEqual(2);
  } finally {await mobile.close();}
});
