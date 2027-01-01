import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {Loop} from '../src/engine/loop';
import {BIT} from '../src/engine/input';
import {FannTouch,type FannWindow} from './fann-input';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {useAllFuel} from './fixtures/bats-native';
import {futureRects,marks,reachMarksLadder} from './fixtures/chalk-native';
import {acceptedTouch,auditTouches,L,R} from './fixtures/well-native';
import {ascendFaultBench,attack,clearBothRimTiles,crossFault,crossFaultSump,descendFaultBench,dropFaultBench,eastFaultRidge,earnChalk,fault,faultBoot,faultFuture,fromDryChalkToMarksLadder,light,observeFault,reachMarks,returnMarks,surveyGround,surveyStance,westFaultRidge,westPoolBank,westPoolReturn} from './fixtures/fault-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('Fault • only a genuinely read chalk opens the direct west passage, and the same body returns',async({page},info)=>{
  // Old downstream answers are not a substitute for the actual prior action.
  const j=await faultBoot(page,{flags:{[F.rim]:1,[F.rope]:1,[F.aligned]:1}});
  await j.boot();
  await reachMarks(j);
  await reachMarksLadder(j);
  await j.drive([L],180);
  const closed=await observeFault(page,futureRects);
  expect(closed,JSON.stringify(closed)).toMatchObject({room:marks,foot:11,x:expect.any(Number),
    hp:5,deaths:0,flags:{[F.quest]:1,[F.chalk]:0,[F.rim]:1,[F.rope]:1},rocks:[true,true],visited:[marks]});
  expect(closed.x).toBeLessThan(1.4);
  expect(closed.gates).toEqual(expect.arrayContaining([expect.objectContaining({x:0,y:6,w:1,h:5})]));
  await j.capture(info,'fault-west-grille-rejects-advanced-flags-without-chalk');

  await earnChalk(page,j);
  await crossFault(j);
  const arrived=await observeFault(page);
  expect(arrived,JSON.stringify(arrived)).toMatchObject({room:fault,foot:28,grounded:true,
    hp:5,deaths:0,wet:false,air:600,locked:false,coins:41,collected:[],visited:[marks,fault],
    flags:{[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.rope]:1,[F.aligned]:1}});
  await j.drive([],90);
  expect(await observeFault(page)).toMatchObject({room:fault,foot:28,hp:5,deaths:0,wet:false});
  await j.capture(info,'fault-exact-dry-entrance-with-no-spawn-attack');
  await returnMarks(j);
  expect(await observeFault(page)).toMatchObject({room:marks,foot:11,hp:5,coins:41,flags:{[F.chalk]:1,[F.rim]:1}});
  await j.capture(info,'fault-actual-reciprocal-to-mark-stones');
});

test('Fault • a legal archived positive chalk and complete scheme slot has a real return without Light',async({page},info)=>{
  const j=await faultBoot(page,{room:fault,saveId:fault,abilities:[],coins:57,
    flags:{[F.quest]:2,[F.chalk]:1,[F.rim]:1,[F.rope]:1,'qi:let_spelunker':1}});
  await j.boot();
  expect(await observeFault(page)).toMatchObject({room:fault,foot:28,hp:5,wet:false,coins:57,
    flags:{[F.quest]:2,[F.chalk]:1,[F.rim]:1,[F.rope]:1,'qi:let_spelunker':1}});
  await returnMarks(j);
  expect(await observeFault(page)).toMatchObject({room:marks,foot:11,hp:5,coins:57,flags:{[F.chalk]:1,[F.rim]:1}});
  await crossFault(j);
  expect(await observeFault(page)).toMatchObject({room:fault,foot:28,hp:5,lit:false,
    flags:{[F.chalk]:1,[F.rim]:1,[F.rope]:1}});
  await j.capture(info,'fault-old-positive-address-genuine-return-and-reentry');
});

for(const missing of ['chalk','scheme'] as const){
  test('Fault • imported address missing '+missing+' cannot strand the slot or mint another proof',async({page})=>{
    const q=Number(missing==='chalk'),chalk=Number(missing==='scheme');
    const j=await faultBoot(page,{room:fault,saveId:fault,abilities:['dash'],coins:94,
      flags:{[F.quest]:q,[F.chalk]:chalk,[F.rim]:1,[F.rope]:1,'qi:let_spelunker':1}});
    await j.boot();
    const safe=await observeFault(page);
    expect(safe,JSON.stringify(safe)).toMatchObject({room:missing==='chalk'?marks:'k_bats',
      hp:5,wet:false,grounded:true,coins:94,flags:{[F.quest]:q,[F.chalk]:chalk,[F.rim]:1,[F.rope]:1,'qi:let_spelunker':1}});
    if(missing==='chalk'){
      expect(safe).toMatchObject({foot:27});
      await fromDryChalkToMarksLadder(j);
      await j.drive([L],210);
      expect(await observeFault(page)).toMatchObject({room:marks,flags:{[F.chalk]:0},hp:5,coins:94});
    }
  });
}


test('Fault • 8 real Light ticks survey only; room return clears it and only dry full-body footing saves',async({page},info)=>{
  const j=await faultBoot(page,{flags:{[F.chalk]:1}},'tg');
  await j.boot();
  await reachMarks(j);
  await crossFault(j);
  await ascendFaultBench(j);
  await surveyStance(j);
  const start=await observeFault(page);
  expect(start,JSON.stringify(start)).toMatchObject({...surveyGround,lang:'tg',lit:false,
    rim:{x:33,y:15,left:38,width:2,floor:16,drySupport:[true,true],surveyed:false,warm:0,validFooting:false},
    flags:{[F.quest]:1,[F.chalk]:1,[F.rim]:0,[F.rope]:0}});
  await j.capture(info,'fault-tajik-natural-crack-before-light');

  await j.drive([light],7);
  expect(await observeFault(page)).toMatchObject({lit:true,rim:{surveyed:false,warm:7},flags:{[F.rim]:0},writes:start.writes});
  await j.drive([],1);
  expect(await observeFault(page)).toMatchObject({lit:false,rim:{surveyed:false,warm:0},flags:{[F.rim]:0}});
  await j.drive([light],8);
  const surveyed=await observeFault(page);
  expect(surveyed,JSON.stringify(surveyed)).toMatchObject({lit:true,rim:{surveyed:true,warm:8},flags:{[F.rim]:0},writes:start.writes});
  expect(surveyed.toast).not.toBeNull();
  await j.capture(info,'fault-tajik-brief-light-inspection-without-save');

  // Returning over the actual seam loses only the temporary light exposure.
  await j.drive([],3);
  await clearBothRimTiles(j);
  expect(await observeFault(page)).toMatchObject({flags:{[F.rim]:0},rim:{surveyed:true,validFooting:false}});
  await descendFaultBench(j);
  await returnMarks(j);
  await crossFault(j);
  await ascendFaultBench(j);
  await surveyStance(j);
  expect(await observeFault(page)).toMatchObject({rim:{surveyed:false,warm:0},flags:{[F.rim]:0}});
  const unrecorded=await observeFault(page);
  await j.drive([light],8);
  await j.drive([],2);
  await j.walk(38.05,.15);
  const partial=await observeFault(page);
  expect(partial,JSON.stringify(partial)).toMatchObject({...surveyGround,lit:false,rim:{surveyed:true,validFooting:false},
    flags:{[F.rim]:0},writes:unrecorded.writes});
  expect(partial.body[0]).toBeLessThan(38);
  expect(partial.body[1]).toBeGreaterThan(38.05);
  await j.capture(info,'fault-contact-at-edge-with-half-body-does-not-save');

  // Jump across the actual tile band and leave while airborne instead of
  // accidentally solving on landing. There is no test-driven reposition.
  await j.drive([R,'Space'],9);
  const over=await observeFault(page);
  expect(over,JSON.stringify(over)).toMatchObject({room:fault,grounded:false,rim:{surveyed:true,validFooting:false},
    flags:{[F.rim]:0},writes:unrecorded.writes});
  expect(over.foot).toBeLessThan(16);
  expect(over.body[0]).toBeGreaterThanOrEqual(38);
  expect(over.body[1]).toBeLessThanOrEqual(40);
  await j.drive([L],24);
  await j.drive([],24);
  expect(await observeFault(page)).toMatchObject({flags:{[F.rim]:0}});
  await j.walk(39,.16);
  const planted=await observeFault(page);
  expect(planted,JSON.stringify(planted)).toMatchObject({...surveyGround,lit:false,rim:{surveyed:true,validFooting:true},
    flags:{[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:0,[F.rope]:0},writes:unrecorded.writes+1,coins:41});
  expect(planted.body[0]).toBeGreaterThanOrEqual(38);
  expect(planted.body[1]).toBeLessThanOrEqual(40);
  expect(planted.toast).toMatch(/Канори хушк|Ду нишона/iu);
  await j.capture(info,'fault-tajik-real-rim-save-only-on-the-two-dry-notches');
  await j.walk(40.7,.20);
  await j.stand(fault,16);
  await j.capture(info,'fault-two-saved-notches-visible-on-the-correct-shelf');

  await j.drive([light],29);
  expect(await observeFault(page)).toMatchObject({flags:{[F.rim]:1},writes:unrecorded.writes+1});
  expect(await j.save()).toMatchObject({flags:{[F.rim]:1,[F.chalk]:1},coins:41});
  await descendFaultBench(j);
  await returnMarks(j);
  await j.boot();
  await reachMarks(j);
  await crossFault(j);
  await ascendFaultBench(j);
  expect(await observeFault(page)).toMatchObject({flags:{[F.rim]:1},rim:{surveyed:false,warm:0}});
  await j.walk(39,.16);
  await j.capture(info,'fault-archived-mark-reads-on-true-side-after-real-return');
});

test('Fault • empty charog cannot survey until the real local crystal is struck',async({page},info)=>{
  const j=await faultBoot(page,{flags:{[F.chalk]:1}},'en');
  await j.boot();
  await reachMarks(j);
  await crossFault(j);
  await useAllFuel(page,j);
  await ascendFaultBench(j);
  await surveyStance(j);
  await j.drive([light],25);
  expect(await observeFault(page)).toMatchObject({...surveyGround,charge:0,lit:false,
    rim:{surveyed:false,warm:0},flags:{[F.rim]:0}});
  await j.walk(46.1,.19);
  await j.drive([L],1);
  await j.drive([attack],1);
  await j.drive([],23);
  const refilled=await observeFault(page);
  expect(refilled,JSON.stringify(refilled)).toMatchObject({...surveyGround,flags:{[F.rim]:0}});
  expect(refilled.charge).toBeGreaterThan(.9);
  await j.capture(info,'fault-actual-crystal-refills-empty-charog');
  await surveyStance(j);
  await j.drive([light],8);
  expect(await observeFault(page)).toMatchObject({flags:{[F.rim]:0},rim:{surveyed:true}});
  await j.walk(39,.16);
  const saved=await observeFault(page);
  expect(saved).toMatchObject({...surveyGround,flags:{[F.rim]:1}});
  expect(saved.toast).toMatch(/dry edge holds/iu);
  await j.capture(info,'fault-english-proof-after-refill-and-real-dry-stance');
});

test('Fault • an equipped Star surveys passively but still requires actual dry placement',async({page},info)=>{
  // An ordinary imported Fault slot with the genuine prior chalk proof; the
  // real reciprocal and no-ability traversals are covered independently.
  const j=await faultBoot(page,{room:fault,saveId:fault,abilities:[],flags:{[F.chalk]:1}},'en',true);
  await j.boot();
  await ascendFaultBench(j);
  expect(await observeFault(page)).toMatchObject({room:fault,star:true,lit:true,rim:{surveyed:false},flags:{[F.rim]:0}});
  await surveyStance(j);
  await j.drive([],20);
  expect(await observeFault(page)).toMatchObject({star:true,lit:true,rim:{surveyed:true,validFooting:false},flags:{[F.rim]:0}});
  await j.walk(39,.16);
  expect(await observeFault(page)).toMatchObject({...surveyGround,rim:{validFooting:true},flags:{[F.rim]:1}});
  expect(await j.save()).toMatchObject({abilities:[],flags:{[F.rim]:1}});
  await j.capture(info,'fault-star-saves-only-after-the-dry-placement');
});


test('Fault • trusted thumb observes the surveyed rock before the dry step and real reciprocal return',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    const j=await faultBoot(page,{flags:{[F.chalk]:1}},'tg');
    await auditTouches(page);
    await j.boot();
    await reachMarks(j);
    await reachMarksLadder(j);
    await j.walk(5,.19);
    await acceptedTouch(page,j,info,'fault-thumb-through-real-west-grille','left',async()=>(await j.state()).room===fault);
    await j.drive([],35);
    await j.stand(fault,28);
    await ascendFaultBench(j);
    await surveyStance(j);
    await acceptedTouch(page,j,info,'fault-thumb-actual-light-surveys-only','light',
      async()=>(await observeFault(page)).rim?.surveyed===true);
    expect(await observeFault(page)).toMatchObject({...surveyGround,rim:{surveyed:true,validFooting:false},flags:{[F.rim]:0}});
    const thumb=new FannTouch(page,await c.newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await j.runLive();
    await thumb.stick(43,0);
    try{
      await thumb.mask(BIT.right);
      await expect.poll(async()=>(await observeFault(page)).flags[F.rim],{intervals:[18,32,55],timeout:5000}).toBe(1);
    }finally{
      await thumb.release();
      await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
    }
    const touched=await audit();
    expect(touched).toMatchObject({keyboard:before.keyboard,synthetic:0});
    expect(touched.trusted.pointerdown).toBeGreaterThan(before.trusted.pointerdown??0);
    expect(await observeFault(page)).toMatchObject({...surveyGround,flags:{[F.rim]:1}});
    await j.capture(info,'fault-tajik-touch-completion-with-native-stance');
    await descendFaultBench(j);
    await returnMarks(j);
    await j.capture(info,'fault-touch-course-actual-return-back-at-chalk');
  }finally{
    await c.close();
  }
});

test('Fault • old late proofs cannot make the upper stone into the GateInside shortcut',async({page},info)=>{
  const proofs={[F.quest]:2,[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:1,'sogd_public:open':1};
  const j=await faultBoot(page,{abilities:['light','dash','pogo','wall','double','swim'],flags:proofs});
  await j.boot();
  await reachMarks(j);
  await crossFault(j);
  await ascendFaultBench(j);
  await j.walk(44.5,.22);
  await j.drive(['Space'],16);
  await j.drive([],2);
  await j.drive(['Space'],33);
  await j.drive([],35);
  expect(await observeFault(page,faultFuture)).toMatchObject({...surveyGround,rocks:[true,true],
    visited:[marks,fault],flags:proofs});
  await j.capture(info,'fault-old-complete-roof-stays-an-actual-stone-boundary');
  await descendFaultBench(j);
  await returnMarks(j);
});


for(const archive of [false,true] as const){
  test('Fault • real optional sump out/back '+(archive?'cannot bypass the dry Mirror route by swimming':'never certifies the wet body'),async({page},info)=>{
    const flags:Record<string,number>=archive?{[F.quest]:2,[F.chalk]:1,[F.rim]:1,[F.aligned]:1,[F.rope]:1}:{[F.quest]:1,[F.chalk]:1};
    const j=await faultBoot(page,{abilities:['light','swim'],flags});
    await j.boot();
    await reachMarks(j);
    await crossFault(j);
    if(archive){
      await westFaultRidge(j);
    }else{
      await ascendFaultBench(j);
      await surveyStance(j);
      await j.drive([light],8);
      expect(await observeFault(page)).toMatchObject({rim:{surveyed:true},flags:{[F.rim]:0}});
      await clearBothRimTiles(j);
      await dropFaultBench(j);
    }
    await westPoolBank(j);
    await crossFaultSump(page,j,'east',archive,archive?info:undefined);
    const dry=await observeFault(page,faultFuture);
    expect(dry).toMatchObject({room:fault,foot:38,air:600,hp:5,wet:false,rocks:[true,true],visited:[marks,fault],
      flags:{[F.rim]:Number(archive)},rim:{validFooting:false}});
    await j.capture(info,'fault-sump-far-dry-bank-air-'+archive);
    await crossFaultSump(page,j,'west',false,archive?info:undefined);
    expect(j.minAir(), 'Measured real held-input dive had safe reserve').toBeGreaterThan(275);
    expect(await observeFault(page)).toMatchObject({room:fault,foot:38,air:600,hp:5,wet:false,
      flags:{[F.rim]:Number(archive)},rim:{validFooting:false}});
    await j.capture(info,'fault-sump-second-dry-bank-return-'+archive);
    await westPoolReturn(j);
    await eastFaultRidge(j);
    await returnMarks(j);
    expect(await observeFault(page)).toMatchObject({room:marks,foot:11,hp:5,deaths:0,flags:{[F.rim]:Number(archive)}});
  });
}
