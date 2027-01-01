import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Loop} from '../src/engine/loop';
import {FannTouch,type FannWindow} from './fann-input';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {actualTalk,advanceTalk,approachActor,bats,done,readBats} from './fixtures/bats-native';
import {backToBats,marks,riseFromMark} from './fixtures/chalk-native';
import {reachMarks} from './fixtures/fault-native';
import {stepDown,straightUp} from './fixtures/measure-native';
import {exitMirror,mirror,mirrorBoot,ropeRoom} from './fixtures/mirror-native';
import {actualMirrorApproach,crossFromMirror,exitToMirror,inspectRope,lowerRopeRoof,marksHatch,
  marksSideApproach,marksToRope,mirrorMouth,mirrorSeam,roofToMarks,ropeAnchor,ropeHatch,ropeWestMouth,
  ropeWestShelf,tieRope,toRopeRoof,trulyAlign} from './fixtures/rope-native';
import {auditTouches,D,J,L,R,U,type WellNative} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});
const dry={grounded:true,wet:false,headWet:false,air:600,hp:5,deaths:0};
async function atMount(page:Page,j:WellNative){
  await ropeAnchor(j);
  return inspectRope(page);
}

test('Rope • actual unaligned Mirror face repels the hero and ordinary ladder still returns',async({page},info)=>{
  const j=await mirrorBoot(page,{abilities:['light','dash','pogo','double','swim'],
    flags:{[F.rim]:1,[F.aligned]:-1,[F.rope]:1,'qi:let_spelunker':1}});
  await j.boot();
  await actualMirrorApproach(page,j);
  await mirrorSeam(j);
  await j.drive([R,'KeyC'],32);
  await j.drive([R],25);
  const sealed=await inspectRope(page,[mirrorMouth]);
  expect(sealed,JSON.stringify(sealed)).toMatchObject({...dry,room:mirror,foot:11,stone:[false],
    flags:{[F.aligned]:-1,[F.rope]:1,'qi:let_spelunker':1},visited:[marks,mirror]});
  expect(sealed.gates).toContainEqual(mirrorMouth);
  expect(sealed.x).toBeGreaterThan(87.8);
  await j.capture(info,'rope-mirror-east-is-a-real-gated-face-before-alignment');
  await exitMirror(j);
});

test('Rope • the genuine paired beam admits the player; the upper lock leaves an independent way back before tying',async({page},info)=>{
  test.setTimeout(120_000);
  const j=await mirrorBoot(page,{flags:{[F.rim]:1}},'en');
  await j.boot();
  await actualMirrorApproach(page,j);
  await trulyAlign(page,j);
  await crossFromMirror(j);
  expect(await inspectRope(page)).toMatchObject({...dry,room:ropeRoom,foot:28,cameraLocked:false,
    skills:['light'],flags:{[F.aligned]:1,[F.rope]:0},coins:41});
  await j.capture(info,'rope-real-dry-arrival-from-mirror');
  await ropeAnchor(j);
  await j.walk(44.5,.22);
  await straightUp(j,ropeRoom,22);
  await j.drive([J],34);
  await j.drive([],30);
  const roof=await inspectRope(page,[ropeHatch]);
  expect(roof,JSON.stringify(roof)).toMatchObject({...dry,room:ropeRoom,foot:22,stone:[false],flags:{[F.rope]:0}});
  expect(roof.gates).toContainEqual([43,18,4,1]);
  await j.capture(info,'rope-upper-grille-blocks-before-tie');
  await stepDown(j,ropeRoom,25);
  await exitToMirror(page,j);
  expect(await inspectRope(page)).toMatchObject({...dry,room:mirror,foot:11,flags:{[F.aligned]:1,[F.rope]:0}});
  await j.capture(info,'rope-can-use-mirror-retreat-without-tying');
});

test('Rope • grounded tying creates actual upper return and the earned proof pays at Vadim only after his last line',async({page},info)=>{
  test.setTimeout(160_000);
  const j=await mirrorBoot(page,{flags:{[F.rim]:1}},'en');
  await j.boot();
  await actualMirrorApproach(page,j);
  await trulyAlign(page,j);
  await crossFromMirror(j);
  const before=await atMount(page,j);
  expect(before).toMatchObject({...dry,room:ropeRoom,foot:25,anchor:{x:39,y:24},flags:{[F.aligned]:1,[F.rope]:0}});
  await j.capture(info,'rope-dry-anchor-visible-before-tying');
  await j.drive(['KeyX'],1);
  await j.drive(['KeyV'],18);
  await j.drive([J],9);
  await j.drive([U],1);
  expect(await inspectRope(page)).toMatchObject({grounded:false,flags:{[F.rope]:0},writes:before.writes,coins:41});
  await j.drive([],48);
  await atMount(page,j);
  await tieRope(j);
  const tied=await inspectRope(page);
  expect(tied,JSON.stringify(tied)).toMatchObject({...dry,flags:{[F.quest]:1,[F.aligned]:1,[F.rope]:1,[done]:0},
    coins:before.coins,collected:before.collected,writes:before.writes+1});
  expect(tied.toast).toBe('The rope is fixed. The upper grille is lifting.');
  expect(await j.save()).toMatchObject({flags:{[F.rope]:1},coins:41});
  await j.capture(info,'rope-real-anchoring-saves-the-canonical-flag');
  await tieRope(j);
  expect(await inspectRope(page)).toMatchObject({writes:tied.writes,coins:tied.coins});

  await toRopeRoof(j);
  await roofToMarks(j);
  await j.capture(info,'rope-real-upper-climb-arrives-in-marks');
  await marksToRope(j);
  expect(await inspectRope(page)).toMatchObject({...dry,room:ropeRoom,foot:19,flags:{[F.rope]:1}});
  await j.capture(info,'rope-actual-shortcut-descends-back-from-marks');
  await roofToMarks(j);
  await riseFromMark(j);
  await backToBats(j);
  expect(await inspectRope(page)).toMatchObject({...dry,room:bats,coins:41,flags:{[F.quest]:1,[F.rope]:1,[done]:0}});
  const dialogue=await approachActor(page,j,bats);
  expect(dialogue?.lines.join(' ')).toMatch(/Mavluda/u);
  await advanceTalk(page,j,true);
  expect(await readBats(page)).toMatchObject({flags:{[F.quest]:1,[F.rope]:1},coins:41});
  await j.capture(info,'rope-vadim-canonical-report-no-payout-at-final-line-yet');
  await advanceTalk(page,j);
  expect(await j.save()).toMatchObject({flags:{[F.quest]:2,[F.rope]:1,[done]:1},coins:106});
  await j.capture(info,'rope-real-vadim-return-pays-once-only-after-finish');
  await j.drive([U],1);
  await j.drive([],20);
  if(await actualTalk(page))await advanceTalk(page,j);
  expect(await readBats(page)).toMatchObject({flags:{[F.quest]:2,[F.rope]:1,[done]:1},coins:106});
});

test('Rope • real Marks lower hatch requires its own knot, not a later mirrored record',async({page},info)=>{
  const j=await mirrorBoot(page,{abilities:['light','dash','pogo','wall','double','swim'],
    flags:{[F.quest]:2,[F.rim]:1,[F.aligned]:1,[F.rope]:0}});
  await j.boot();
  await reachMarks(j);
  await marksSideApproach(j);
  // Same physically entered near-jamb vector for both the locked and open
  // runs, not a proxy check of the portal's string flag.
  await j.walk(15.55,.08);
  expect((await j.state()).x).toBeGreaterThan(15.43);
  expect((await j.state()).x).toBeLessThan(15.67);
  await stepDown(j,marks,30);
  await j.drive([D,J],2);
  await j.drive([D],40);
  await j.drive([],28);
  const blocked=await inspectRope(page,[marksHatch,[16,27,1,6]]);
  expect(blocked,JSON.stringify(blocked)).toMatchObject({...dry,room:marks,foot:32,stone:[false,true],
    flags:{[F.aligned]:1,[F.rope]:0},visited:[marks]});
  expect(blocked.gates).toContainEqual([13,32,3,1]);
  await j.capture(info,'rope-marks-grille-keeps-identical-reflector-only-slot-out');
  for(const f of [30,27])await straightUp(j,marks,f);
  await riseFromMark(j);
  await backToBats(j);
});

test('Rope • a historically secured Marks shortcut does not manufacture reciprocal Mirror alignment',async({page},info)=>{
  const j=await mirrorBoot(page,{abilities:[],flags:{[F.quest]:2,[F.rim]:1,[F.aligned]:-1,[F.rope]:7},
    coins:74,collected:['coins:k_bats:15,8']});
  await j.boot();
  await reachMarks(j);
  await marksSideApproach(j);
  // Same physically entered near-jamb vector for both the locked and open
  // runs, not a proxy check of the portal's string flag.
  await j.walk(15.55,.08);
  expect((await j.state()).x).toBeGreaterThan(15.43);
  expect((await j.state()).x).toBeLessThan(15.67);
  const liveJamb=await inspectRope(page,[marksHatch,[16,27,1,6]]);
  expect(liveJamb).toMatchObject({...dry,room:marks,foot:27,stone:[false,true],flags:{[F.rope]:7}});
  expect(liveJamb.gates).not.toContainEqual([13,32,3,1]);
  await marksToRope(j);
  expect(await inspectRope(page)).toMatchObject({...dry,room:ropeRoom,foot:19,flags:{[F.rope]:7}});
  await j.capture(info,'rope-live-near-jamb-drop-enters-safely-with-legacy-knot');
  await lowerRopeRoof(j);
  await ropeWestShelf(page,j);
  await j.drive([L],65);
  const stop=await inspectRope(page,[ropeWestMouth]);
  expect(stop,JSON.stringify(stop)).toMatchObject({...dry,room:ropeRoom,foot:28,stone:[false],
    coins:74,collected:['coins:k_bats:15,8'],flags:{[F.aligned]:-1,[F.rope]:7},visited:[marks,ropeRoom]});
  expect(stop.gates).toContainEqual(ropeWestMouth);
  await j.capture(info,'rope-archived-knot-does-not-open-mirror-far-side');
  await toRopeRoof(j);
  await roofToMarks(j);
});

test('Rope • trusted Tajik thumb ties then jumps through the actual upper grille',async({browser,baseURL},info)=>{
  test.setTimeout(120_000);
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    const j=await mirrorBoot(page,{abilities:[],flags:{[F.rim]:1,[F.aligned]:1},routeGuidance:'hints'},'tg');
    await auditTouches(page);
    await j.boot();
    await actualMirrorApproach(page,j);
    await crossFromMirror(j);
    await atMount(page,j);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const t=new FannTouch(page,await c.newCDPSession(page));
    const before=await audit();
    await j.runLive();
    try{
      await t.stick(0,0);
      await t.release();
      await expect.poll(()=>page.evaluate(()=>(window as unknown as FannWindow).__game.input.device)).toBe('touch');
      await j.capture(info,'rope-tajik-touch-mounting-with-clear-interaction');
      await t.stick(0,-43);
      await t.mask(BIT.up);
      await expect.poll(async()=>(await inspectRope(page)).flags[F.rope],{timeout:6000,intervals:[18,34,50]}).toBe(1);
      await j.capture(info,'rope-tajik-trusted-thumb-real-knot');
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
    }
    const after=await audit();
    expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0});
    expect(after.trusted.pointerdown).toBeGreaterThan(before.trusted.pointerdown??0);
    await toRopeRoof(j);
    await j.runLive();
    try{
      await t.button('jump');
      await t.mask(BIT.jump);
      await expect.poll(async()=>(await inspectRope(page)).room,{timeout:6000,intervals:[22,38,58]}).toBe(marks);
    }finally{
      await t.release();
      await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
    }
    await j.drive([],30);
    await j.stand(marks,30);
    await straightUp(j,marks,27);
    expect(await inspectRope(page)).toMatchObject({...dry,room:marks,foot:27,flags:{[F.rope]:1}});
    await j.capture(info,'rope-tajik-trusted-jump-through-reciprocal-grille');
  }finally{
    await c.close();
  }
});

for(const scheme of [0,1] as const){
  test('Rope • an imported inaccessible address recovers without changing the scheme, proof or inventory: '+scheme,async({page},info)=>{
    const flags={[F.quest]:scheme,[F.rim]:1,[F.aligned]:0,[F.rope]:0,'qi:let_spelunker':1};
    const j=await mirrorBoot(page,{room:ropeRoom,saveId:ropeRoom,coins:76,collected:['coins:k_bats:15,8'],
      abilities:[],flags});
    await j.boot();
    const safe=await inspectRope(page);
    expect(safe,JSON.stringify(safe)).toMatchObject({...dry,room:scheme?mirror:bats,coins:76,
      collected:['coins:k_bats:15,8'],skills:[],flags});
    expect(safe.visited).not.toContain(ropeRoom);
    await j.capture(info,'rope-invalid-import-recovers-without-losing-literal-old-fields-'+scheme);
  });
}

test('Rope • an archived secured knot survives real Continue without a second reward or a second save at its mount',async({page},info)=>{
  const flags={[F.quest]:2,[F.rim]:1,[F.aligned]:1,[F.rope]:1,[done]:1};
  const j=await mirrorBoot(page,{room:ropeRoom,saveId:ropeRoom,coins:106,abilities:[],flags});
  await j.boot();
  expect(await inspectRope(page)).toMatchObject({...dry,room:ropeRoom,coins:106,skills:[],flags});
  const before=await atMount(page,j);
  await tieRope(j);
  await tieRope(j);
  const again=await inspectRope(page);
  expect(again).toMatchObject({...dry,coins:106,writes:before.writes,flags});
  await j.capture(info,'rope-legacy-real-continue-mounted-no-repeat-payout');
  await toRopeRoof(j);
  await roofToMarks(j);
});
