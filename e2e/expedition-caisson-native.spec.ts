import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {caisson,caissonNative,wreck} from './fixtures/caisson-native';
import {caissonCurrentProbes,caissonFlowAndLatch,earlyCaissonReturn,prepareWreckIntake,type CaissonProofPlan} from './fixtures/caisson-plan';

test.use({serviceWorkers:'block'});
const L='ArrowLeft',R='ArrowRight',U='ArrowUp',D='ArrowDown';
// Local centroids, not map points. The one-axis steps reproduce the headless
// input trace of authored 6505145; every test starts via Continue at a samovar.
const route:CaissonProofPlan={
  cabinMouth:[[17.5,11.38],[17.5,18.85]],
  wreckToCentralBell:[[17.5,23.45],[28.8,23.45],[28.8,26.2],[42.1,26.2],[42.1,23.15],[38.5,23.38]],
  wreckBellToIntake:[[42.2,23.38],[42.2,27.25],[44.3,27.25],[44.3,49.5]],
  wreckIntakeToBell:[[44.3,44.35],[41.88,44.35],[41.88,23.25],[38.5,23.38]],
  wreckBellToCabin:[[42,23.38],[42,26.1],[28.8,26.1],[28.8,23.45],[17.5,23.45],[17.5,11.35],[19.7,11.38]],
  caissonToRefuge:[[D,'y','more',10.45,100],[L,'x','less',10.3,65],[U,'y','less',8.35,52,true]],
  caissonRefugeToRoof:[[D,'y','more',10.55,86],[R,'x','more',14.05,64],[U,'y','less',1.8,140]],
  refugeToUpperCurrent:[[9.6,11.65],[19.6,11.65]],
  upperToLowerCurrent:[[18.7,11.7],[18.7,15.32],[20.4,15.32]],
  refugeToLatch:[
    [D,'y','more',10.6,87],[R,'x','more',13.4,65],[D,'y','more',30.45,245],
    [R,'x','more',16.5,57],[D,'y','more',37.25,85],[R,'x','more',19.35,52],
    [U,'y','less',34.25,74,true],[R,'x','more',21.15,44],
  ],
  latchToRefuge:[
    [D,'y','more',36.7,90],[L,'x','less',16.65,68],[U,'y','less',34.9,64],
    [L,'x','less',14.9,58],[U,'y','less',12.55,270],[L,'x','less',10.25,67],
    [U,'y','less',8.4,58,true],
  ],
  refugeToWestWall:[[9.6,11.6],[7.55,11.6]],
  attemptWestDash:[L,'KeyC'],
  westWallToRefuge:[[9.6,11.65],[9.6,8.15],[7,8.38]],
  strike:['KeyX'],
};

test('Caissons real route: continue at Wreck, return before latch, leave by unchanged main west seam',async({page},info)=>{
  await earlyCaissonReturn(await caissonNative(page,'history'),route,info);
});
test('Caissons real route: actual latch, sealed west and reload',async({page},info)=>{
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
