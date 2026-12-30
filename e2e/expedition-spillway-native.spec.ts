import {test} from '@playwright/test';
import {spillwayAct,spillwayDrifts,spillwayTouch,spillwayUngated,spillwayRoute as route} from './fixtures/spillway-plan';

test.use({serviceWorkers:'block'});

test('Spillway real route: both directions and air before either latch',async({page},info)=>{
  await spillwayUngated(page,route,info);
});
test('Spillway real route: actual lever, independent persistent currents',async({page},info)=>{
  await spillwayAct(page,route,info);
});
test('Spillway real route: opposite native drift through both lanes',async({page},info)=>{
  await spillwayDrifts(page,route,info);
});
test('Spillway real route: reciprocal wet collar on trusted Chromium touch',async({browser},info)=>{
  const mobile=await browser.newContext({
    serviceWorkers:'block',viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,
  });
  try{await spillwayTouch(await mobile.newPage(),route,info);}
  finally{await mobile.close();}
});
