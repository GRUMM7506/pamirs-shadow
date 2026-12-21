import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Loop} from '../src/engine/loop';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {BIT} from '../src/engine/input';
import {FannTouch,type FannWindow} from './fann-input';
import {acceptedTouch,auditTouches} from './fixtures/well-native';
import {advanceTalk,approachActor,bats,entry,L,R,readBats,scheme,useAllFuel} from './fixtures/bats-native';
import {attack,backToBats,chalkBoot,chalkProbe,crossToMarks,descendToMark,dryCharge,futureRects,light,markGrounded,marks,markStance,reachMarksLadder,reachVadim,riseFromMark} from './fixtures/chalk-native';

test.use({serviceWorkers:'block'});

test('Chalk • the real western gate stays closed through the last unconfirmed scheme line',async({page},info)=>{
  const j=await chalkBoot(page);
  await j.boot();
  await reachVadim(j);
  const noScheme=async()=>{
    await j.walk(5,.2);
    await j.drive([L],55);
    const s=await chalkProbe(page);
    expect(s,JSON.stringify(s)).toMatchObject({room:bats,foot:28,hp:5,deaths:0,coins:41,flags:{[F.quest]:0,[F.chalk]:0},
      visited:[],collected:[]});
    expect(s.gates).toEqual(expect.arrayContaining([expect.objectContaining({x:0,y:23,h:5})]));
    expect(s.x).toBeLessThan(1.4);
    await j.capture(info,'chalk-true-bats-bars-before-vadim-final-line');
  };
  await noScheme();

  const talk=await approachActor(page,j);
  expect(talk?.size).toBe(3);
  expect(talk?.lines.join(' ')).toMatch(/Мавлуд/u);
  await advanceTalk(page,j,true);
  const during=await chalkProbe(page);
  expect(during).toMatchObject({room:bats,flags:{[F.quest]:0,[scheme]:0,[F.chalk]:0}});
  expect(during.gates).toEqual(expect.arrayContaining([expect.objectContaining({x:0,y:23,h:5})]));
  await advanceTalk(page,j);
  expect(await j.save()).toMatchObject({flags:{[F.quest]:1,[scheme]:1}});
  await crossToMarks(j);
  const there=await chalkProbe(page,futureRects);
  expect(there,JSON.stringify(there)).toMatchObject({room:marks,foot:11,hp:5,coins:41,flags:{[F.quest]:1,[F.chalk]:0,[F.rope]:0},
    stone:[true,true],visited:[marks],collected:[]});
  await j.capture(info,'chalk-real-arrival-with-vadim-scheme-no-other-witness');
  await backToBats(j);
  expect(await readBats(page)).toMatchObject({room:bats,feet:28,hp:5,coins:41,collected:[]});
});

for(const progress of [1,2] as const){
  test('Chalk • imported canonical scheme '+progress+' opens both native faces without Light',async({page},info)=>{
    const j=await chalkBoot(page,{abilities:[],flags:{[F.quest]:progress}});
    await j.boot();
    await reachVadim(j);
    await crossToMarks(j);
    await j.drive([],73);
    expect(await chalkProbe(page,futureRects)).toMatchObject({room:marks,foot:11,skills:[],lit:false,coins:41,hp:5,
      flags:{[F.quest]:progress,[F.chalk]:0,[F.rim]:0,[F.rope]:0},stone:[true,true],visited:[marks],collected:[]});
    await backToBats(j);
    await j.capture(info,'chalk-archive-scheme-'+progress+'-real-native-return');
  });
}

test('Chalk • trusted thumb enters, lights the real chalk and leaves with an actual old scheme',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},hasTouch:true,isMobile:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    const j=await chalkBoot(page,{flags:{[F.quest]:1}},'tg');
    await auditTouches(page);
    await j.boot();
    expect((await j.state()).room).toBe(entry);
    await reachVadim(j);
    await j.walk(5,.22);
    await acceptedTouch(page,j,info,'chalk-actual-thumb-west-seam','left',async()=>(await j.state()).room===marks);
    await j.drive([],30);
    await j.stand(marks,11);
    await j.capture(info,'chalk-settled-touch-ingress');
    await descendToMark(j);
    await markStance(j);
    expect(await chalkProbe(page)).toMatchObject({...markGrounded,flags:{[F.chalk]:0}});
    await acceptedTouch(page,j,info,'chalk-actual-thumb-held-light-on-the-readable-face','light',
      async()=>(await chalkProbe(page)).flags[F.chalk]===1);
    await j.drive([],7);
    expect(await chalkProbe(page)).toMatchObject({...markGrounded,lang:'tg',lit:false,flags:{[F.chalk]:1}});
    await j.capture(info,'chalk-tajik-readable-after-real-touch-light');
    await riseFromMark(j);
    const t=new FannTouch(page,await c.newCDPSession(page));
    const counters=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await counters();
    await j.runLive();
    await t.stick(43,0);
    try{
      await t.mask(BIT.right);
      await expect.poll(async()=>(await j.state()).room,{timeout:6000,intervals:[27,44,65]}).toBe(bats);
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
    }
    const after=await counters();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0});
    expect(after.trusted.pointerdown).toBeGreaterThan(before.trusted.pointerdown??0);
    await j.drive([],30);
    await j.stand(bats,28);
    await j.capture(info,'chalk-settled-touch-return');
  }finally{await c.close();}
});

test('Chalk • invalid archived destination recovers without minting an offer or altering other proofs',async({page})=>{
  const j=await chalkBoot(page,{room:marks,saveId:marks,coins:76,abilities:['light','dash'],
    flags:{[F.quest]:0,[F.chalk]:1,[F.rope]:1,'qi:let_spelunker':1}});
  await j.boot();
  const s=await chalkProbe(page);
  expect(s).toMatchObject({room:bats,coins:76,skills:['light','dash'],
    flags:{[F.quest]:0,[F.chalk]:1,[F.rope]:1,'qi:let_spelunker':1}});
  expect(await page.evaluate(()=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    return !p.map.solidRect(p.player.body.x,p.player.body.y,p.player.body.w,p.player.body.h);
  })).toBe(true);
});


test('Chalk • 19 native lit ticks never commit, a dark tick and walking away reset, then actual reading survives a return',async({page},info)=>{
  const j=await chalkBoot(page,{flags:{[F.quest]:1}},'tg');
  await j.boot();
  await reachVadim(j);
  await crossToMarks(j);
  await descendToMark(j);
  await markStance(j);
  const dark=await chalkProbe(page,futureRects);
  expect(dark,JSON.stringify(dark)).toMatchObject({...markGrounded,lit:false,lang:'tg',mark:{warm:0,sameFace:true},
    flags:{[F.quest]:1,[F.chalk]:0,[F.rope]:0},stone:[true,true]});
  await j.capture(info,'chalk-unreadable-before-active-light-on-same-footing');

  const short=await dryCharge(page,j,19,19);
  expect(short).toMatchObject({flags:{[F.chalk]:0},writes:dark.writes});
  await j.capture(info,'chalk-visible-short-exposure-19-not-yet-saved');
  await j.drive([],1);
  expect(await chalkProbe(page)).toMatchObject({lit:false,mark:{warm:0},flags:{[F.chalk]:0}});

  await dryCharge(page,j,5,5);
  await j.axes('Walk out of exposure range with charog still held',marks,[[[R,light],'x','more',14.4,25,true]]);
  expect(await chalkProbe(page)).toMatchObject({mark:{sameFace:false,warm:0},flags:{[F.chalk]:0}});
  await markStance(j);
  const before=await dryCharge(page,j,19,19);
  expect(before).toMatchObject({flags:{[F.chalk]:0,[F.rim]:0,[F.aligned]:0,[F.rope]:0},writes:dark.writes});
  await dryCharge(page,j,1,20);
  const read=await chalkProbe(page,futureRects);
  expect(read,JSON.stringify(read)).toMatchObject({...markGrounded,coins:41,collected:[],stone:[true,true],
    flags:{[F.quest]:1,[F.chalk]:1,[F.rim]:0,[F.aligned]:0,[F.rope]:0},writes:dark.writes+1});
  expect(read.toast).toMatch(/нишон|ду/iu);
  await j.drive([],8);
  await j.capture(info,'chalk-first-true-reading-stays-visible-with-lamp-released');
  await j.drive([light],41);
  expect(await chalkProbe(page)).toMatchObject({flags:{[F.chalk]:1},writes:dark.writes+1});
  expect(await j.save()).toMatchObject({flags:{[F.chalk]:1},coins:41});

  await riseFromMark(j);
  await backToBats(j);
  await j.boot();
  await reachVadim(j);
  await crossToMarks(j);
  await descendToMark(j);
  await markStance(j);
  const restored=await chalkProbe(page,futureRects);
  expect(restored).toMatchObject({...markGrounded,lit:false,flags:{[F.chalk]:1,[F.rope]:0},stone:[true,true],visited:[marks],coins:41});
  await j.capture(info,'chalk-permanent-marks-restored-on-actual-revisit');
});

test('Chalk • empty charog cannot mark until a real nearby crystal strike refills it',async({page},info)=>{
  const j=await chalkBoot(page,{flags:{[F.quest]:1}},'en');
  await j.boot();
  await reachVadim(j);
  await crossToMarks(j);
  await useAllFuel(page,j);
  await descendToMark(j);
  await markStance(j);
  await j.drive([light],42);
  expect(await chalkProbe(page)).toMatchObject({...markGrounded,fuel:0,lit:false,mark:{warm:0},flags:{[F.chalk]:0}});

  await j.walk(15.45,.16);
  await j.stand(marks,27);
  const noFuel=await chalkProbe(page);
  await j.drive([attack],1);
  await j.drive([],22);
  const refilled=await chalkProbe(page);
  expect(refilled,JSON.stringify(refilled)).toMatchObject({room:marks,foot:27,hp:5,flags:{[F.chalk]:0}});
  expect(noFuel.fuel).toBe(0);
  expect(refilled.fuel).toBeGreaterThan(0);
  expect(refilled.crystals.some(c=>Math.abs(c.x-16.5)<.12&&c.glow>0)).toBe(true);
  await j.capture(info,'chalk-real-crystal-strike-refills-depleted-charog');
  await markStance(j);
  await dryCharge(page,j,20,20);
  const read=await chalkProbe(page,futureRects);
  expect(read).toMatchObject({room:marks,lang:'en',flags:{[F.quest]:1,[F.chalk]:1,[F.rope]:0},stone:[true,true]});
  expect(read.toast).toMatch(/notches|chalk|marks/iu);
  await j.capture(info,'chalk-english-read-after-real-refill');
});


test('Chalk • actual opposite upper ledge blocks passive Star, but proper face records without pressing Light',async({page},info)=>{
  // A legal previously addressed slot tests the real equipped skin without
  // conflating its faster/stronger jumps with the ordinary entry cases above.
  const j=await chalkBoot(page,{room:marks,saveId:marks,abilities:[],flags:{[F.quest]:1}},'en',true);
  expect(await j.boot()).toMatchObject({room:marks,grounded:true});
  expect(await chalkProbe(page)).toMatchObject({room:marks,skills:[],star:true,lit:true,flags:{[F.chalk]:0}});
  await descendToMark(j,23);
  await j.walk(18.55,.21);
  await j.stand(marks,23);
  await j.drive([],67);
  const wrong=await chalkProbe(page);
  expect(wrong,JSON.stringify(wrong)).toMatchObject({room:marks,foot:23,hp:5,star:true,lit:true,skills:[],
    mark:{sameFace:false,rayBlocked:true,warm:0},flags:{[F.chalk]:0}});
  await j.capture(info,'chalk-opposite-ledger-blocks-passive-star-and-mark');
  await j.walk(22.45,.21);
  // Down+Jump on the anchored boards is unaltered by the cosmetic.
  for(const f of [26,27]){
    await j.drive(['ArrowDown','Space'],2);
    await j.drive([],25);
    await j.stand(marks,f);
  }
  await markStance(j);
  await j.drive([],30);
  const proper=await chalkProbe(page,futureRects);
  expect(proper,JSON.stringify(proper)).toMatchObject({...markGrounded,star:true,lit:true,skills:[],stone:[true,true],
    mark:{sameFace:true,rayBlocked:false,warm:20},flags:{[F.quest]:1,[F.chalk]:1,[F.rim]:0,[F.rope]:0}});
  expect(await j.save()).toMatchObject({flags:{[F.chalk]:1},abilities:[]});
  await j.capture(info,'chalk-passive-star-on-the-true-face-only');
});

for(const have of ['neither','old-complete'] as const){
  test('Chalk • actual future faces remain stone with '+have+' old proof',async({page},info)=>{
    const flags:Record<string,number>=have==='old-complete'?{[F.quest]:2,[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:1}:{[F.quest]:1};
    const j=await chalkBoot(page,{abilities:['light','dash','pogo','wall','double','swim'],flags});
    await j.boot();
    await reachVadim(j);
    await crossToMarks(j);
    await reachMarksLadder(j);
    await j.walk(19.25,.22);
    await j.drive([L,'KeyC'],25);
    const top=await chalkProbe(page,futureRects);
    expect(top,JSON.stringify(top)).toMatchObject({room:marks,foot:11,stone:[true,true],visited:[marks],hp:5});
    expect(top.x).toBeLessThan(19.1);
    expect(top.x).toBeGreaterThan(17.9);
    await j.capture(info,'chalk-west-fault-is-a-stone-abutment-'+have);
    await descendToMark(j,23);
    await j.walk(18.55,.21);
    await j.drive([light],37);
    const opposite=await chalkProbe(page);
    expect(opposite,JSON.stringify(opposite)).toMatchObject({room:marks,foot:23,lit:true,
      mark:{sameFace:false,rayBlocked:true,warm:0},flags:{[F.chalk]:have==='old-complete'?1:0}});
    await j.capture(info,'chalk-no-ghost-notches-through-stone-'+have);
    await j.walk(22.45,.21);
    for(const f of [26,27]){
      await j.drive(['ArrowDown','Space'],2);
      await j.drive([],25);
      await j.stand(marks,f);
    }
    await j.walk(14.5,.21);
    await j.drive(['ArrowDown'],37);
    await j.drive(['Space'],20);
    await j.drive(['ArrowDown','KeyX'],24);
    await j.drive([],28);
    const lower=await chalkProbe(page,futureRects);
    expect(lower,JSON.stringify(lower)).toMatchObject({...markGrounded,stone:[true,true],visited:[marks],flags});
    await j.capture(info,'chalk-floor-remains-stone-over-future-rope-'+have);
    await riseFromMark(j);
    await backToBats(j);
  });
}
