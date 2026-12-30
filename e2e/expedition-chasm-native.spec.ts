import {expect,test} from '@playwright/test';
import {FannTouch,type FannWindow} from './fann-input';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import type {Loop} from '../src/engine/loop';
import type {SaveData} from '../src/game/save';
import {answered,arena,dark,glow,panel,purse} from './fixtures/glow-native';
import {air,chasm,chasmBoot,chasmFutureProofs,chasmGlowShoulder,chasmJump,chasmInletBottom,chasmPoolShaft,chasmToGlow,chasmToPool,
  FACE,glowRoof,glowShore,glowToChasm,poolChasmApproach,poolToChasm,readActualTell,readChasm,regainPoolDeck,
  settleChasmFace} from './fixtures/chasm-native';
import {heart,pool,readPool} from './fixtures/pool-native';
import {stepDown,straightUp} from './fixtures/measure-native';
import {acceptedTouch,auditTouches,D,dry,J,L} from './fixtures/well-native';

test.use({serviceWorkers:'block'});
const fullDry={...dry,grounded:true,headWet:false};

test('Chasm • continuous Pool–Chasm–Glow and all four real crossings without gear or Echo',async({page},info)=>{
  test.setTimeout(165_000);
  const j=await chasmBoot(page,pool,{},'en');
  await j.boot();
  expect(await readChasm(page)).toMatchObject({...fullDry,room:pool,skills:[],known:[],coins:41,shards:0,collected:[]});
  await poolToChasm(page,j);
  const arrival=await readChasm(page,[FACE.chasmPool,FACE.chasmGlow]);
  expect(arrival,JSON.stringify(arrival)).toMatchObject({...fullDry,room:chasm,foot:2,skills:[],stone:[false,false],
    camLocked:false,threats:1,coins:41,shards:0,collected:[],known:[]});
  expect(arrival.flags[answered]??0).toBe(0);
  expect(arrival.visited).not.toContain(glow);
  await j.capture(info,'chasm-real-empty-kit-dry-arrival-from-pool');
  await chasmInletBottom(j);
  await chasmGlowShoulder(page,j);
  await j.drive([],23);
  await j.capture(info,'chasm-ordinary-settled-approach-to-the-glow-floor');
  await chasmToGlow(page,j);
  expect(await readChasm(page,[FACE.glow,FACE.glass])).toMatchObject({...fullDry,room:glow,foot:2,
    skills:[],stone:[false,false],faceTiles:[Array(4).fill(T.EMPTY),Array(4).fill(T.EMPTY)],
    glassSeal:[{x:73,y:0,w:4,h:1,closed:true,physical:true}],known:[],panelCount:1,cacheCount:1,coins:41,collected:[]});
  await glowShore(j);
  await j.capture(info,'chasm-actual-glow-receiving-treads-and-dry-shore');
  await glowRoof(j);
  await glowToChasm(j);
  await chasmPoolShaft(page,j);
  await chasmToPool(j);
  expect(await readChasm(page)).toMatchObject({...fullDry,room:pool,foot:33});
  await j.capture(info,'chasm-reciprocal-arrives-on-dry-side-of-bottom-collar');
  await regainPoolDeck(j);
  const returned=await readPool(page);
  expect(returned,JSON.stringify(returned)).toMatchObject({room:pool,feet:11,hp:5,deaths:0,air:600,wet:false,
    swimming:false,shards:0,capabilities:[],coins:41,collected:[],pinkShardGlow:false,
    hearts:[expect.objectContaining({x:169.5,y:25.5})]});
  expect(j.minAir()).toBe(600);
  expect((await j.save()).flags[answered]??0).toBe(0);
  expect((await j.save()).flags[dark]??0).toBe(0);
  await j.capture(info,'chasm-full-real-return-to-old-pool-before-either-trophy');
});

test('Chasm • owned Dash approaches the true Glow floor instead of inventing a power lock',async({page},info)=>{
  const j=await chasmBoot(page,pool,{abilities:['dash']});
  await j.boot();
  await poolToChasm(page,j);
  await chasmInletBottom(j);
  await chasmGlowShoulder(page,j);
  // This fixture deliberately clears the centered lip, then returns with
  // ordinary Dash and corrects its horizontal motion before the dry drop.
  await j.walk(20.75,.23);
  await j.drive([L,'KeyC'],1);
  const dashing=await readChasm(page);
  expect(dashing,JSON.stringify(dashing)).toMatchObject({room:chasm,mode:'dash',skills:['dash'],hp:5});
  expect(Math.abs(dashing.velocity[0]!)).toBeGreaterThan(1);
  expect(dashing.dashCd).toBeGreaterThan(0);
  await j.capture(info,'chasm-real-owned-dash-in-the-approach-lane');
  await j.axes('The actual Dash approaches the lower aperture before its vertical move',chasm,[[L,'x','less',15.5,35,true]]);
  await j.drive([],12);
  await chasmGlowShoulder(page,j);
  await chasmToGlow(page,j);
  await glowToChasm(j);
  expect(await readChasm(page)).toMatchObject({...fullDry,room:chasm,skills:['dash'],coins:41,collected:[]});
  await j.capture(info,'chasm-real-reverse-stays-open-after-an-active-dash');
});

test('Chasm • one genuine local crystal beetle visibly prepares its attack; the lower waiting shelf is safe',async({page},info)=>{
  const j=await chasmBoot(page);
  await j.boot();
  await poolToChasm(page,j);
  await chasmInletBottom(j);
  await chasmGlowShoulder(page,j);
  // Approach back from the sheltered WEST side: the east shelf is
  // deliberately outside the wind-up distance and should not bait it.
  await j.walk(20.2,.22);
  for(const [x,f] of [[24.4,12],[29.2,11]] as const)await chasmJump(page,j,chasm,x,f);
  await j.walk(33.95,.22);
  // Begin observing on the actual drop. The generic stepDown helper advances
  // 25 frames in one batch and skips the first half of this 30-tick tell.
  await j.drive([D,J],2);
  const tell=await readActualTell(page,j,465);
  expect(tell).toMatchObject({...dry,headWet:false,threats:1,bug:{state:1},shots:[]});
  expect(tell.bug?.tell).toBeGreaterThan(20);
  let departure=tell;
  for(let i=0;i<20&&!(departure.grounded&&departure.foot===14);i++){
    await j.drive([],1);
    departure=await readChasm(page);
  }
  expect(departure).toMatchObject({...fullDry,foot:14,bug:{state:1},shots:[]});
  expect(departure.bug?.tell).toBeGreaterThan(8);
  await j.capture(info,'chasm-native-live-beetle-tell-from-a-recoverable-stone-edge');
  // Respond during the real flash, so the newly scoped sentry cannot
  // fire through this high ledge; native tests separately let the fan fire.
  await straightUp(j,chasm,11);
  await j.drive([],85);
  const escaped=await readChasm(page);
  expect(escaped,JSON.stringify(escaped)).toMatchObject({...fullDry,room:chasm,foot:11,threats:1,shots:[]});
  expect(escaped.y).toBeLessThan(departure.y-2);
  await j.capture(info,'chasm-ordinary-jump-retreat-from-a-real-beetle');
});

test('Chasm • archived separate heart, +5 and fresco survive actual reciprocal without being repeated',async({page},info)=>{
  const records={abilities:[],coins:78,heartShards:1,collected:[heart,purse,'old-unchanged'],
    frescoes:[panel],flags:chasmFutureProofs,bosses:['dark']} satisfies Partial<SaveData>;
  const j=await chasmBoot(page,pool,records,'tg');
  await j.boot();
  await poolToChasm(page,j);
  await chasmInletBottom(j);
  await chasmGlowShoulder(page,j);
  await j.walk(20,.22);
  await j.drive([],32);
  expect((await readChasm(page)).parts).toContain('Аз ин ҷо лабаҳои сангӣ ба Ғори шабтобакҳо мефароянд.');
  await j.capture(info,'chasm-tajik-note-points-only-to-the-real-glow-route');
  await chasmToGlow(page,j);
  expect(await readChasm(page,[FACE.glass])).toMatchObject({...fullDry,room:glow,panelCount:1,cacheCount:0,
    coins:78,shards:1,known:[panel],stone:[false],faceTiles:[Array(4).fill(T.EMPTY)],
    glassSeal:[{x:73,y:0,w:4,h:1,closed:false,physical:false}],collected:records.collected,flags:chasmFutureProofs});
  await glowToChasm(j);
  const inChasm=await readChasm(page);
  expect(inChasm.visited).not.toContain(air);
  expect(inChasm.visited).not.toContain(arena);
  await j.capture(info,'chasm-legacy-trophies-preserve-the-new-route-without-discovery');
  await chasmPoolShaft(page,j);
  await chasmToPool(j);
  await regainPoolDeck(j);
  expect(await readPool(page)).toMatchObject({coins:78,shards:1,hearts:[],collected:records.collected});
  expect(await j.save()).toMatchObject(records);
});

test('Chasm • landing away from the offset mouth is ordinary support, not a forced fall',async({page},info)=>{
  const j=await chasmBoot(page);
  await j.boot();
  await poolToChasm(page,j);
  await chasmInletBottom(j);
  await chasmGlowShoulder(page,j);
  for(const x of [12.35,18.45]){
    await j.walk(x,.20);
    await stepDown(j,chasm,16);
    expect(await readChasm(page)).toMatchObject({...fullDry,room:chasm,foot:16});
    await j.capture(info,'chasm-offset-bedrock-catches-without-teleport-'+x);
    await straightUp(j,chasm,13);
  }
  await chasmToGlow(page,j);
  await glowToChasm(j);
  expect(await readChasm(page)).toMatchObject({...fullDry,room:chasm,foot:13,skills:[]});
});

test('Chasm • trusted down and jump cross the real Glow seam and return on a 667×375 touch viewport',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await chasmBoot(page,pool,{},'tg');
    await j.boot();
    await poolChasmApproach(page,j);
    const t=new FannTouch(page,await c.newCDPSession(page));
    const before=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    await j.runLive();
    try{
      await t.stick(43,0);
      await t.mask(BIT.right);
      await expect.poll(async()=>(await j.state()).room,{timeout:6000}).toBe(chasm);
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
    }
    expect(await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit))
      .toMatchObject({keyboard:before.keyboard,maxActive:1,synthetic:0});
    await settleChasmFace(j,chasm,2);
    await j.capture(info,'chasm-trusted-first-real-horizontal-dry-approach-from-pool');
    await chasmInletBottom(j);
    await chasmGlowShoulder(page,j);
    await acceptedTouch(page,j,info,'chasm-trusted-down-to-glow-through-the-actual-edge','down',async()=>(await j.state()).room===glow);
    await settleChasmFace(j,glow,2);
    await j.walk(134.5,.21);
    await acceptedTouch(page,j,info,'chasm-trusted-jump-real-reciprocal-to-chasm','jump',async()=>(await j.state()).room===chasm);
    await settleChasmFace(j,chasm,13);
    await j.capture(info,'chasm-trusted-thumb-reciprocal-settled-at-the-ledge');
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({synthetic:0,maxActive:1});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
    expect(await readChasm(page)).toMatchObject({...fullDry,room:chasm,skills:[]});
  }finally{
    await c.close();
  }
});

test('Chasm • Continue from an archived room is a dry safe authored checkpoint, not a prize or a route proof',async({page},info)=>{
  const j=await chasmBoot(page,chasm,{room:chasm,saveId:chasm,coins:69,heartShards:1,
    collected:[heart,'old-continue'],frescoes:[panel]});
  await j.boot();
  const safe=await readChasm(page,[FACE.chasmPool,FACE.chasmGlow]);
  expect(safe,JSON.stringify(safe)).toMatchObject({...fullDry,room:chasm,checkpoint:chasm,foot:12,skills:[],
    coins:69,shards:1,collected:[heart,'old-continue'],known:[panel],stone:[false,false],camLocked:false,
    threats:1,panelCount:0,cacheCount:0});
  expect(safe.flags[answered]??0).toBe(0);
  expect(safe.visited).not.toContain(pool);
  expect(safe.visited).not.toContain(glow);
  await j.drive([],160);
  expect(await readChasm(page)).toMatchObject({...fullDry,room:chasm,hp:5,threats:1,shots:[]});
  await j.capture(info,'chasm-archived-continue-stays-safe-at-the-real-start');
});
