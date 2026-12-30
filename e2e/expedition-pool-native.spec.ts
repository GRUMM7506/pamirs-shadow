import {expect,test} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import type {SaveData} from '../src/game/save';
import {BIT} from '../src/engine/input';
import {FannTouch,type FannWindow} from './fann-input';
import {acceptedTouch,auditTouches,dry,D,J,L,R,U} from './fixtures/well-native';
import {cache,crystal,drip} from './fixtures/drip-native';
import {mine,returnToPool} from './fixtures/mine-native';
import {alignPool,approachDripEast,diveTo,enterPool,followDryTraverse,futureFaces,heart,leavePool,oldFutureFlags,pool,poolAxisX,poolBoot,readPool,surfaceAt,underBell} from './fixtures/pool-native';

test.use({serviceWorkers:'block'});

test('Pool • old Drip leads through both real dry mouths without Swim or a repaired deck',async({page},info)=>{
  const j=await poolBoot(page);
  await j.boot();
  await approachDripEast(page,j);
  await enterPool(j);
  const reached=await readPool(page,futureFaces);
  expect(reached).toMatchObject({room:pool,hp:5,deaths:0,air:600,wet:false,swimming:false,capabilities:[],
    brace:0,visits:[],coins:41,shards:0,collected:[],stone:[false,true,false],glassGate:true});
  expect(reached.collected).not.toContain(heart);
  expect(reached.collected).not.toContain(cache);
  await j.capture(info,'pool-real-no-swim-dry-entry-from-drip');
  await j.walk(6.3,.22);
  await j.drive([],20);
  expect((await readPool(page)).visibleSigns).toEqual([expect.stringMatching(/Без плавания держись сухих уступов/u)]);
  await j.capture(info,'pool-readable-shore-note-without-spoilers');
  await followDryTraverse(page,j,172.5,R);
  expect(await readPool(page)).toMatchObject({room:pool,air:600,wet:false,shards:0,visits:[],hp:5});
  await followDryTraverse(page,j,3,L);
  await leavePool(j);
  await j.capture(info,'pool-real-no-swim-return-to-drip');
  expect(await readPool(page)).toMatchObject({room:drip,brace:0,shards:0,visits:[],capabilities:[]});
});

test('Pool • two true dry faces accept trusted one-finger input before the water',async({browser,baseURL},info)=>{
  test.setTimeout(130_000);
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  try {
    const page=await c.newPage();
    await auditTouches(page);
    const j=await poolBoot(page,{routeGuidance:'explore'},'tg');
    await j.boot();
    await approachDripEast(page,j);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    const touch=new FannTouch(page,await c.newCDPSession(page));
    await j.runLive();
    try {
      await touch.stick(43,0);
      await touch.mask(BIT.right);
      await expect.poll(async()=>(await j.state()).room,{timeout:7000}).toBe(pool);
    } finally{
      await touch.release();
      await page.evaluate(()=>(window as unknown as Window&{__loop:Loop}).__loop.stop());
    }
    expect(await audit()).toMatchObject({keyboard:before.keyboard,maxActive:1,synthetic:0});
    await j.drive([],52);
    await j.stand(pool,11);
    await j.capture(info,'pool-settled-authentic-thumb-entry');
    await j.walk(2.95,.22);
    await acceptedTouch(page,j,info,'pool-authentic-thumb-return','left',async()=>(await j.state()).room===drip);
    await j.drive([],52);
    expect(await j.state()).toMatchObject({room:drip,...dry});
    await j.capture(info,'pool-settled-authentic-thumb-return');
    expect(await audit()).toMatchObject({maxActive:1,synthetic:0});
  }finally{await c.close();}
});

test('Pool • an old already-collected shard stays collected on a real arrival',async({page},info)=>{
  const j=await poolBoot(page,{abilities:['swim'],heartShards:1,collected:[heart,'historical-collection'],flags:{k_drip_braced:1}});
  await j.boot();
  await approachDripEast(page,j,true);
  await enterPool(j);
  expect(await readPool(page)).toMatchObject({room:pool,hearts:[],brace:1,coins:41,shards:1,collected:[heart,'historical-collection']});
  await leavePool(j);
  await j.capture(info,'pool-legacy-shard-dry-return');
  expect(await j.save()).toMatchObject({heartShards:1,collected:[heart,'historical-collection'],flags:{k_drip_braced:1}});
});

test('Pool • actual swimmer can read the Tajik field mark, refill, and return near a live fish',async({page},info)=>{
  test.setTimeout(170_000);
  const j=await poolBoot(page,{abilities:['swim'],routeGuidance:'explore'},'tg');
  await j.boot();
  await approachDripEast(page,j);
  await enterPool(j);
  await alignPool(j,15.4);
  await diveTo(j,24.1);
  await j.drive([U],5);
  await poolAxisX(j,23);
  await j.drive([],7);
  const first=await readPool(page);
  expect(first).toMatchObject({wet:true,swimming:true,hp:5,deaths:0,localFlow:0});
  expect(first.air).toBeLessThan(590);
  expect(first.enemies).toEqual(expect.arrayContaining([expect.objectContaining({look:'fish'})]));
  await surfaceAt(page,j,21.35,22);
  await j.drive([],20);
  expect(await readPool(page)).toMatchObject({air:600,swimming:false,shards:0,collected:[],hp:5});
  expect((await readPool(page)).visibleSigns).toEqual([expect.stringMatching(/Дар санги зери об хатча/u)]);
  await j.capture(info,'pool-localized-tajik-field-mark-and-full-air');
  await poolAxisX(j,23.35);
  await diveTo(j,24.26);
  await poolAxisX(j,15.45);
  await surfaceAt(page,j,15.45,11,true);
  expect(j.minAir()).toBeGreaterThan(130);
  await j.walk(3,.23);
  await leavePool(j);
  expect(await readPool(page)).toMatchObject({room:drip,hp:5,air:600,deaths:0});
});

test('Pool • optional dive reaches real air, conceals the shard until deliberate entry, and pays only once',async({page},info)=>{
  test.setTimeout(240_000);
  const j=await poolBoot(page,{abilities:['swim','light'],flags:oldFutureFlags,routeGuidance:'explore'},'en');
  await j.boot();
  await approachDripEast(page,j);
  await enterPool(j);
  await followDryTraverse(page,j,155.5,R);
  expect(await readPool(page,futureFaces)).toMatchObject({
    room:pool,air:600,wet:false,onGround:true,shards:0,coins:41,mapSecrets:1,stone:[false,true,false],glassGate:true,visits:[],
    enemies:expect.arrayContaining(['cbug','fish','jelly'].map(look=>expect.objectContaining({look}))),
  });
  await j.capture(info,'pool-dry-main-route-separate-from-optional-dive');
  expect((await readPool(page)).pinkShardGlow).toBe(false);
  await j.drive(['KeyM'],2);
  await expect.poll(async()=>{await j.drive([],2);return (await readPool(page)).modal;}).toBe(true);
  await j.drive([],15);
  await j.drive(['Enter'],2);
  await j.drive([],36);
  await j.capture(info,'pool-local-map-omits-hidden-shard-and-future-secret');
  await j.drive(['Escape'],2);
  await j.drive([],8);

  // Real input dives from the dry shelf, then re-surface through the bell's opening.
  await diveTo(j,28.4);
  await underBell(j,165.25,R);
  const water=await readPool(page);
  expect(water).toMatchObject({swimming:true,localFlow:0,shards:0,coins:41});
  expect(water.air).toBeGreaterThan(100);
  expect(water.air).toBeLessThan(590);
  await j.capture(info,'pool-actual-swimmer-far-lower-water');
  await surfaceAt(page,j,162.45,26);
  await j.walk(163.35,.18);
  await j.drive(['KeyV'],4);
  await j.capture(info,'pool-no-pink-glow-before-body-enters-false-stone');
  const hidden=await readPool(page);
  expect(hidden).toMatchObject({shards:0,lit:true,pinkShardGlow:false,hearts:[expect.objectContaining({x:169.5,y:25.5})]});
  await j.drive([R,J],32);
  await j.drive([],24);
  await j.stand(pool,26);
  await j.walk(169.5,.19);
  await j.drive([],15);
  const earned=await readPool(page);
  expect(earned,JSON.stringify(earned)).toMatchObject({room:pool,air:600,shards:1,coins:41,collected:[heart],visits:[],hearts:[]});
  await j.capture(info,'pool-genuine-historical-heart-shard-award');

  await j.walk(166.0,.21);
  await diveTo(j,28.4);
  await underBell(j,155.55,L);
  await surfaceAt(page,j,155.55,11,true);
  expect(j.minAir()).toBeGreaterThan(100);
  await followDryTraverse(page,j,3,L);
  await leavePool(j);
  expect(await j.save()).toMatchObject({heartShards:1,coins:41,collected:[heart]});
  expect(await j.boot()).toMatchObject({room:crystal,...dry});
  await approachDripEast(page,j);
  await enterPool(j);
  expect(await readPool(page)).toMatchObject({room:pool,hearts:[],shards:1,collected:[heart],visits:[]});
});

for(const abilities of [['swim'],['double'],['swim','double','dash','pogo','hook','light']] as SaveData['abilities'][]){
  test('Pool • actual Glass gate follows owned Double and Swim, submerged cap still real stone, with '+abilities.join('+'),async({page},info)=>{
    test.setTimeout(170_000);
    const j=await poolBoot(page,{abilities,flags:oldFutureFlags,routeGuidance:'explore'});
    await j.boot();
    await approachDripEast(page,j);
    await enterPool(j);
    const both=abilities.includes('swim')&&abilities.includes('double');
    expect(await readPool(page,futureFaces)).toMatchObject({room:pool,stone:[false,true,false],glassGate:!both,visits:[],shards:0});
    await followDryTraverse(page,j,43.9,R);
    await j.walk(44.5,.23);
    await j.stand(pool,11);
    if(!both){
      // Authored new one-way collar reaches the true cold shutter at floor16.
      for(const f of [13,15,16]){await j.drive([],2);await j.drive([D,J],2);await j.drive([],25);await j.stand(pool,f);}
      expect(await readPool(page)).toMatchObject({room:pool,feet:16,swimming:false,visits:[],shards:0,air:600,glassGate:true});
      await j.capture(info,'pool-physically-closed-glass-face-without-both-owned-skills');
      return;
    }
    // Warm authored collar is not an automatic secret entry; the old dry
    // shoreline still supports all previous route and cap checks.
    await j.drive([],36);
    expect(await readPool(page)).toMatchObject({room:pool,feet:11,swimming:false,visits:[],shards:0,air:600,glassGate:false});
    await j.capture(info,'pool-warm-new-Glass-face-with-old-dry-route');
    // The new supported collar is not a good runway for
    // the real beetle timing. Return through the legitimate seam, then start
    // a fresh comparable traverse for the two far closure checks.
    await followDryTraverse(page,j,3,L);
    await leavePool(j);
    await enterPool(j);
    await followDryTraverse(page,j,172.5,R);
    await j.through([R],mine,100);
    await j.drive([],48);
    await j.stand(mine,79);
    await j.capture(info,'pool-former-east-boundary-now-real-mine');
    await returnToPool(j);
    expect(await readPool(page,futureFaces)).toMatchObject({room:pool,feet:11,air:600,stone:[false,true,false],visits:[]});

    await followDryTraverse(page,j,155.5,L);
    // A westbound run can settle on the dry sill at x155.125. Center above
    // the existing swim intake before pressing Down, as on the eastbound dive.
    await j.walk(155.55,.16);
    await diveTo(j,28.4);
    await underBell(j,164.5,R);
    await j.drive([D],42);
    const lower=await readPool(page,futureFaces);
    expect(lower).toMatchObject({room:pool,wet:true,swimming:true,hp:5,stone:[false,true,false],visits:[],shards:0});
    expect(lower.feet).toBeGreaterThan(29);
    expect(lower.feet).toBeLessThan(31);
    expect(lower.air).toBeGreaterThan(150);
    await j.capture(info,'pool-physical-underwater-cap-above-dry-chasm');
    // The optional floor inspection spends extra breath; use the genuine
    // nearby suspended bell before making the long return from this detour.
    await poolAxisX(j,165.25);
    await surfaceAt(page,j,162.45,26);
    await poolAxisX(j,166);
    await diveTo(j,28.4);
    await underBell(j,155.55,L);
    await surfaceAt(page,j,155.55,11,true);
    await followDryTraverse(page,j,3,L);
    await leavePool(j);
  });
}
