import {expect,test} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import {BIT} from '../src/engine/input';
import {FannTouch,liveFrames,type FannWindow} from './fann-input';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {acceptedTouch,auditTouches,D,L,R,U} from './fixtures/well-native';
import {useAllFuel} from './fixtures/bats-native';
import {attack,fault} from './fixtures/fault-native';
import {earnRim,enterMirror,exitMirror,faultHatchToMarks,inspectMirror,mirror,mirrorBoot,mirrorFuture,mirrorRefillBench,
  mirrorStance,mirrorUpperDeck,reachDryFaultHatch,reachFaultFromCave,turnMirror,upperAfterRefill,verifyMirror} from './fixtures/mirror-native';

test.use({serviceWorkers:'block'});

test('Mirror • real dry descent rejects an unverified rim, then earned rim supports a reciprocal without Swim',async({page},info)=>{
  const j=await mirrorBoot(page,{flags:{[F.rope]:1,[F.aligned]:1}});
  await j.boot();
  await reachFaultFromCave(j);
  await reachDryFaultHatch(j);
  await j.drive([D],36);
  const shut=await inspectMirror(page);
  expect(shut,JSON.stringify(shut)).toMatchObject({room:fault,foot:50,grounded:true,wet:false,air:600,hp:5,deaths:0,
    flags:{[F.chalk]:1,[F.rim]:0,[F.aligned]:1,[F.rope]:1},visited:[fault]});
  expect(shut.gates).toEqual(expect.arrayContaining([expect.objectContaining({x:43,y:50,w:4,h:1})]));
  await j.capture(info,'mirror-real-dry-grate-before-rim-no-bypass-from-later-flags');
  // Old downstream proofs cannot trap the player under the closed grate.
  await j.drive(['Space'],24);
  await j.drive([],26);
  await j.stand(fault,49);
  await faultHatchToMarks(j);
  await j.boot();
  await reachFaultFromCave(j);
  await earnRim(page,j);
  await reachDryFaultHatch(j);
  await enterMirror(j);
  const there=await inspectMirror(page,mirrorFuture);
  expect(there,JSON.stringify(there)).toMatchObject({room:mirror,foot:3,grounded:true,wet:false,air:600,hp:5,
    rocks:[true,true],visited:[fault,mirror],flags:{[F.rim]:1,[F.aligned]:1,[F.rope]:1},skills:['light']});
  await j.drive([],90);
  expect(await inspectMirror(page)).toMatchObject({room:mirror,foot:3,wet:false,hp:5,cameraLocked:false});
  await j.capture(info,'mirror-safe-ordinary-dry-upper-entry');
  await mirrorUpperDeck(j);
  await exitMirror(j);
  await j.capture(info,'mirror-real-return-under-fault-pool-solid-bed');
  await faultHatchToMarks(j);
});

test('Mirror • an actual old verified slot keeps alignment, leaves without Light and can cross in again',async({page},info)=>{
  const j=await mirrorBoot(page,{room:mirror,saveId:mirror,abilities:[],coins:74,
    flags:{[F.quest]:2,[F.rim]:1,[F.aligned]:1,[F.rope]:1,'qi:let_spelunker':1}});
  await j.boot();
  expect(await inspectMirror(page)).toMatchObject({room:mirror,hp:5,wet:false,coins:74,skills:[],
    flags:{[F.rim]:1,[F.aligned]:1,[F.rope]:1,'qi:let_spelunker':1}});
  await mirrorStance(j);
  const prior=await inspectMirror(page,mirrorFuture);
  await turnMirror(j);
  await verifyMirror(page,j);
  expect(await inspectMirror(page,mirrorFuture)).toMatchObject({room:mirror,puzzle:{transient:0},rocks:[true,true],
    writes:prior.writes,coins:74,flags:{[F.rim]:1,[F.aligned]:1,[F.rope]:1}});
  await j.capture(info,'mirror-persisted-old-canonical-receiver-without-acquired-light');
  await exitMirror(j);
  await enterMirror(j);
  await mirrorUpperDeck(j);
  expect(await inspectMirror(page)).toMatchObject({room:mirror,foot:11,hp:5,coins:74,flags:{[F.aligned]:1,[F.rope]:1}});
});

test('Mirror • old impossible address without dry-rim proof restores a safe shore and retains its old records',async({page})=>{
  const j=await mirrorBoot(page,{room:mirror,saveId:mirror,abilities:['dash'],coins:72,
    flags:{[F.quest]:2,[F.rim]:0,[F.aligned]:1,[F.rope]:1,'qi:let_spelunker':1}});
  await j.boot();
  const safe=await inspectMirror(page);
  expect(safe,JSON.stringify(safe)).toMatchObject({room:fault,wet:false,hp:5,grounded:true,coins:72,
    flags:{[F.quest]:2,[F.chalk]:1,[F.rim]:0,[F.aligned]:1,[F.rope]:1,'qi:let_spelunker':1}});
  expect(safe.visited).not.toContain(mirror);
  expect(await j.save()).toMatchObject({room:fault,coins:72,flags:{[F.rim]:0,[F.aligned]:1,[F.rope]:1}});
});


test('Mirror • the wet and single-notch detents never save; only the deliberate double-notch beam persists',async({page},info)=>{
  const j=await mirrorBoot(page,{flags:{[F.rim]:1}},'en');
  await j.boot();
  await reachFaultFromCave(j);
  await reachDryFaultHatch(j);
  await enterMirror(j);
  await mirrorUpperDeck(j);
  await mirrorStance(j);
  const first=await inspectMirror(page);
  expect(first,JSON.stringify(first)).toMatchObject({room:mirror,foot:11,grounded:true,wet:false,hp:5,lit:false,
    puzzle:{x:47,y:10,angle:0,transient:0,canUse:true,receivers:[true,true,true]},flags:{[F.chalk]:1,[F.rim]:1,[F.aligned]:0,[F.rope]:0}});
  await j.capture(info,'mirror-the-anchored-face-before-directed-light');

  await verifyMirror(page,j);
  const wetBeam=await inspectMirror(page);
  expect(wetBeam,JSON.stringify(wetBeam)).toMatchObject({puzzle:{angle:0,transient:54},flags:{[F.aligned]:0},writes:first.writes});
  expect(wetBeam.toast).toMatch(/wet|blank|ceiling/iu);
  await j.capture(info,'mirror-real-wet-blank-receiver-is-not-proof');
  await j.drive([],60);
  expect(await inspectMirror(page)).toMatchObject({lit:false,puzzle:{angle:0,transient:0},flags:{[F.aligned]:0}});

  await turnMirror(j);
  expect(await inspectMirror(page)).toMatchObject({puzzle:{angle:1,transient:0},flags:{[F.aligned]:0}});
  await verifyMirror(page,j);
  const wrong=await inspectMirror(page);
  expect(wrong,JSON.stringify(wrong)).toMatchObject({puzzle:{angle:1,transient:54},flags:{[F.aligned]:0},writes:first.writes});
  expect(wrong.toast).toMatch(/one|single|notch/iu);
  await j.capture(info,'mirror-real-single-notch-beam-is-not-proof');
  // Abandon an actual temporary detent through the reciprocal hatch.
  await j.drive([],6);
  await exitMirror(j);
  await enterMirror(j);
  await mirrorUpperDeck(j);
  await mirrorStance(j);
  expect(await inspectMirror(page)).toMatchObject({puzzle:{angle:0,transient:0},flags:{[F.aligned]:0}});

  await j.drive(['Space'],6);
  await j.drive([U],1);
  expect(await inspectMirror(page)).toMatchObject({grounded:false,puzzle:{angle:0,transient:0},flags:{[F.aligned]:0}});
  await j.drive([],53);
  await mirrorStance(j);
  const start=await inspectMirror(page);
  await turnMirror(j);
  await turnMirror(j);
  expect(await inspectMirror(page)).toMatchObject({lit:false,puzzle:{angle:2,transient:0},flags:{[F.aligned]:0},writes:start.writes});
  await verifyMirror(page,j);
  const accepted=await inspectMirror(page,mirrorFuture);
  expect(accepted,JSON.stringify(accepted)).toMatchObject({room:mirror,foot:11,grounded:true,wet:false,hp:5,puzzle:{angle:2},
    rocks:[true,true],coins:41,collected:[],flags:{[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:0},writes:start.writes+1});
  expect(await j.save()).toMatchObject({flags:{[F.aligned]:1},coins:41});
  await j.capture(info,'mirror-real-double-notch-receiver-and-english-result');
  await j.drive([],40);
  await verifyMirror(page,j);
  expect(await inspectMirror(page)).toMatchObject({puzzle:{angle:2},writes:start.writes+1,flags:{[F.aligned]:1,[F.rope]:0}});
  await exitMirror(j);
  await enterMirror(j);
  await mirrorUpperDeck(j);
  await mirrorStance(j);
  expect(await inspectMirror(page,mirrorFuture)).toMatchObject({flags:{[F.aligned]:1,[F.rope]:0},rocks:[true,true],
    visited:[fault,mirror],coins:41});
  await j.capture(info,'mirror-persisted-verified-reflection-after-real-door-loop');
});

test('Mirror • an explicitly held empty lamp cannot shoot or rotate; a real dry crystal restores verification',async({page},info)=>{
  const j=await mirrorBoot(page,{flags:{[F.rim]:1}},'ru');
  await j.boot();
  await reachFaultFromCave(j);
  await reachDryFaultHatch(j);
  await enterMirror(j);
  await mirrorUpperDeck(j);
  await useAllFuel(page,j);
  await mirrorStance(j);
  await turnMirror(j);
  await turnMirror(j);
  await verifyMirror(page,j);
  const empty=await inspectMirror(page);
  expect(empty,JSON.stringify(empty)).toMatchObject({room:mirror,fuel:0,lit:false,
    puzzle:{angle:2,transient:0},flags:{[F.aligned]:0,[F.rope]:0}});
  await j.capture(info,'mirror-correct-detent-with-empty-charog-no-beam');

  await mirrorRefillBench(j);
  await j.walk(66.4,.2);
  await j.drive([L],1);
  await j.drive([attack],1);
  await j.drive([],24);
  const recovered=await inspectMirror(page);
  expect(recovered,JSON.stringify(recovered)).toMatchObject({room:mirror,foot:27,grounded:true,wet:false,hp:5,
    flags:{[F.aligned]:0},refill:expect.arrayContaining([expect.objectContaining({x:65.5,glow:expect.any(Number)})])});
  expect(recovered.fuel).toBeGreaterThan(.9);
  expect(recovered.refill.some(c=>c.glow>0)).toBe(true);
  await j.capture(info,'mirror-real-crystal-strike-refill-on-dry-side');
  await verifyMirror(page,j);
  expect(await inspectMirror(page)).toMatchObject({room:mirror,foot:27,lit:true,
    puzzle:{canUse:false,angle:2,transient:0},flags:{[F.aligned]:0,[F.rope]:0}});
  await j.capture(info,'mirror-lit-but-occluded-lower-service-bay-cannot-certify');
  await upperAfterRefill(j);
  await mirrorStance(j);
  expect(await inspectMirror(page)).toMatchObject({puzzle:{angle:2,transient:0},flags:{[F.aligned]:0}});
  await verifyMirror(page,j);
  expect(await inspectMirror(page)).toMatchObject({flags:{[F.aligned]:1,[F.rope]:0}});
  await j.capture(info,'mirror-russian-actual-powered-double-notch-result');
  await exitMirror(j);
});

for(const owned of [false,true] as const){
  test('Mirror • passive Star rotates, and explicit input observes actual owned Light: '+owned,async({page},info)=>{
    const j=await mirrorBoot(page,{room:mirror,saveId:mirror,abilities:owned?['light']:[],flags:{[F.rim]:1}},'en',true);
    await j.boot();
    await mirrorStance(j);
    const start=await inspectMirror(page);
    expect(start).toMatchObject({room:mirror,foot:11,wet:false,star:true,lit:true,skills:owned?['light']:[]});
    await turnMirror(j);
    await turnMirror(j);
    expect(await inspectMirror(page)).toMatchObject({star:true,lit:true,puzzle:{angle:2,transient:0},flags:{[F.aligned]:0}});
    await turnMirror(j); // an ordinary Up does not verify even with the aura already lighting the hero
    expect(await inspectMirror(page)).toMatchObject({puzzle:{angle:0,transient:0},flags:{[F.aligned]:0},writes:start.writes});
    await turnMirror(j);
    await turnMirror(j);
    await verifyMirror(page,j);
    expect(await inspectMirror(page)).toMatchObject({flags:{[F.aligned]:Number(owned),[F.rope]:0},
      writes:start.writes+Number(owned)});
    if(!owned)expect(await inspectMirror(page)).toMatchObject({puzzle:{angle:2,transient:0},toast:'Learn Light before aiming the beam.'});
    await j.capture(info,'mirror-star-explicit-beam-real-ability-'+owned);
  });
}


test('Mirror • trusted two-thumb check aims the real double-notch beam, not a single-thumb rotation',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    const j=await mirrorBoot(page,{flags:{[F.rim]:1}},'tg');
    await auditTouches(page);
    await j.boot();
    await reachFaultFromCave(j);
    await reachDryFaultHatch(j);
    await acceptedTouch(page,j,info,'mirror-trusted-thumb-through-the-actual-floor-grate','down',async()=>(await j.state()).room===mirror);
    await j.drive([],35);
    await j.stand(mirror,3);
    await mirrorUpperDeck(j);
    await mirrorStance(j);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    const t=new FannTouch(page,await c.newCDPSession(page));
    await j.runLive();
    try{
      for(const angle of [1,2]){
        await t.stick(0,-43);
        try{
          await t.mask(BIT.up);
          await expect.poll(async()=>(await inspectMirror(page)).puzzle?.angle,{intervals:[18,30,52],timeout:6000}).toBe(angle);
        }finally{
          await t.release();
        }
        expect(await inspectMirror(page)).toMatchObject({flags:{[F.aligned]:0}});
      }
      await t.button('light',1);
      await t.mask(BIT.light);
      await liveFrames(page,2); // A browser pointer can update the mask before simulation sees it.
      await expect.poll(async()=>(await inspectMirror(page)).lit,{intervals:[17,27,41],timeout:3000}).toBe(true);
      expect(await inspectMirror(page)).toMatchObject({lit:true,puzzle:{angle:2},flags:{[F.aligned]:0}});
      await j.capture(info,'mirror-tajik-touch-check-prompt-with-light-already-held');
      // Fresh physical stick-up with the second thumb while the first still
      // holds the real Light button. No keyboard events during these actions.
      await t.stick(0,-43,2);
      await t.mask(BIT.up|BIT.light);
      await expect.poll(async()=>(await inspectMirror(page)).flags[F.aligned],{intervals:[18,32,55],timeout:6000}).toBe(1);
      await j.capture(info,'mirror-real-two-thumb-tajik-paired-receiver');
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
    }
    const after=await audit();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0});
    expect(after.maxActive).toBeGreaterThanOrEqual(2);
    expect(after.trusted.pointerdown).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+4);
    expect(await inspectMirror(page)).toMatchObject({flags:{[F.aligned]:1,[F.rope]:0},hp:5});
    await exitMirror(j);
    await j.capture(info,'mirror-trusted-chord-then-actual-dry-return');
  }finally{
    await c.close();
  }
});

test('Mirror • future side faces remain physical stone and the lower bay cannot aim or reveal through it',async({page},info)=>{
  const j=await mirrorBoot(page,{abilities:['light','dash','pogo','wall','double','swim'],
    flags:{[F.quest]:2,[F.rim]:1,[F.aligned]:1,[F.rope]:1,'sogd_public:open':1}});
  await j.boot();
  await reachFaultFromCave(j);
  await reachDryFaultHatch(j);
  await enterMirror(j);
  await mirrorUpperDeck(j);
  await j.drive([L,'KeyC'],2);
  await j.axes('Reach the actual west stone face under native input',mirror,[[L,'x','less',29.6,430,true]]);
  await j.drive([L],20);
  const west=await inspectMirror(page,mirrorFuture);
  expect(west,JSON.stringify(west)).toMatchObject({room:mirror,foot:11,rocks:[true,true],visited:[fault,mirror],hp:5});
  expect(west.x).toBeLessThan(30);
  expect(west.x).toBeGreaterThan(28.9);
  await j.capture(info,'mirror-old-verified-resonance-face-is-real-stone');

  await j.drive([R],430);
  const east=await inspectMirror(page,mirrorFuture);
  expect(east,JSON.stringify(east)).toMatchObject({room:mirror,foot:11,rocks:[true,true],visited:[fault,mirror],hp:5});
  expect(east.x).toBeGreaterThan(87.8);
  await j.capture(info,'mirror-old-verified-rope-face-is-real-stone');

  await mirrorRefillBench(j);
  await j.walk(65.3,.22);
  const prior=await inspectMirror(page);
  await verifyMirror(page,j);
  const lower=await inspectMirror(page);
  expect(lower,JSON.stringify(lower)).toMatchObject({room:mirror,foot:27,grounded:true,lit:true,
    puzzle:{canUse:false,transient:0},flags:{[F.aligned]:1,[F.rope]:1},writes:prior.writes});
  await j.capture(info,'mirror-archived-beam-does-not-appear-through-lower-rock');
  await upperAfterRefill(j);
  await exitMirror(j);
});
