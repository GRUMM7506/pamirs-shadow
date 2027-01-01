import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {MADINA_LETTER_WORDS} from '../src/story/expedition-pamir-road';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {mirrorBoot,inspectMirror,exitMirror,enterMirror,mirrorUpperDeck,faultHatchToMarks,reachDryFaultHatch,mirrorStance,turnMirror,verifyMirror,ropeRoom} from './fixtures/mirror-native';
import {crossFault,fault,observeFault} from './fixtures/fault-native';
import {crossFromMirror,inspectRope,ropeAnchor,tieRope} from './fixtures/rope-native';
import {restArch,riseFromRest,readArch,leaveArch,backToMirror} from './fixtures/sharif-arch-native';
import {approachArchDock,crossArchSill,toPlateRoom,receipts} from './fixtures/watermark-native';
import {arch,gallery,mirror,oldGallery,mirrorFloor,hardMirrorFoot,noTrail,reverseGallerySill,reverseArchCrown,realSillDeath,readWatermark} from './fixtures/legacy-repair-native';
import {roadBoot,readRoad,roadFromVillage,roadToCache,returnFromCache,upperRoadShore,villageRoadApproach,village,road,roadSecret,towerPurse,towerSecret,letter,delivery,basic} from './fixtures/road-native';
quietPassages();

test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('Legacy: canonical Mirror old Continue uses hard x69.5/f11, real Fault/Marks roundtrip and deliberate optical/rope proof',async({page},info)=>{
  const j=await mirrorBoot(page,{room:mirror,saveId:mirror,abilities:['light'],visited:[mirror],coins:74,
    flags:{[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:0,[F.rope]:0}},'en');
  await j.boot();await j.drive([],12);
  expect(await mirrorFloor(page)).toMatchObject({room:mirror,x:69.5,feet:11,ground:true,clip:false,marker:[[69,10]],tiles:hardMirrorFoot,seat:mirror});
  const initial=await inspectMirror(page);expect(initial.flags).toMatchObject({[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:0,[F.rope]:0});
  await j.capture(info,'legacy-canonical-Mirror-actual-hard-Continue');
  await exitMirror(j);expect((await observeFault(page)).room).toBe(fault);
  await faultHatchToMarks(j);await crossFault(j);await reachDryFaultHatch(j);await enterMirror(j);await mirrorUpperDeck(j);
  const unchanged=await inspectMirror(page);expect(unchanged.flags).toEqual(initial.flags);expect(unchanged.coins).toBe(initial.coins);
  await mirrorStance(j);await verifyMirror(page,j);expect((await inspectMirror(page)).flags[F.aligned]).toBe(0);
  await j.drive([],60);await turnMirror(j);await verifyMirror(page,j);expect((await inspectMirror(page)).flags[F.aligned]).toBe(0);
  await j.drive([],60);await turnMirror(j);await verifyMirror(page,j);
  expect((await j.save()).flags[F.aligned]).toBe(1);expect((await j.save()).flags[F.rope]??0).toBe(0);
  await j.capture(info,'legacy-real-double-notch-optical-proof');
  await crossFromMirror(j);await ropeAnchor(j);await tieRope(j);
  expect(await inspectRope(page)).toMatchObject({room:ropeRoom,hp:5,deaths:0,flags:{[F.aligned]:1,[F.rope]:1},coins:74});
  expect((await j.save()).flags[F.rope]).toBe(1);
  await j.capture(info,'legacy-native-Rope-anchor-after-optics');
});

test('Legacy: lawful Gallery reverse to Sill and Arch samovar, Lift→Mirror without invented trail, actual Continue and spike death preserve anchor',async({page},info)=>{
  const j=await oldGallery(page);await j.boot();await j.drive([],12);
  expect(await readWatermark(page)).toMatchObject({room:gallery,feet:28,flags:noTrail,abilities:['light','double','dash']});
  await reverseGallerySill(j);expect((await readWatermark(page)).flags).toMatchObject(noTrail);
  await reverseArchCrown(j);await j.capture(info,'legacy-real-reverse-Arch-east-to-bench');
  await restArch(j);expect((await j.save())).toMatchObject({room:arch,saveId:arch,flags:noTrail});
  await j.capture(info,'legacy-real-Arch-samovar-chosen-from-Gallery');
  await riseFromRest(j);await leaveArch(j);await backToMirror(j);
  expect(await inspectMirror(page)).toMatchObject({room:mirror,hp:5,grounded:true,foot:11,flags:noTrail});
  expect((await mirrorFloor(page)).seat).toBe(arch);await mirrorStance(j);
  await turnMirror(j);await turnMirror(j);await verifyMirror(page,j);
  expect((await inspectMirror(page)).flags).toMatchObject(noTrail);
  expect((await j.save())).toMatchObject({room:arch,saveId:arch,flags:noTrail});
  await j.capture(info,'legacy-reverse-Mirror-no-rim-no-alignment');
  await j.boot();await j.drive([],35);
  expect(await readArch(page,true)).toMatchObject({room:arch,x:31.5,feet:15,ground:true,...{hp:5,deaths:0},checkpoint:arch,flags:noTrail});
  await j.capture(info,'legacy-Continue-real-prior-Arch-anchor');
  await approachArchDock(j);await crossArchSill(j);await toPlateRoom(j);await realSillDeath(j);
  expect((await j.save())).toMatchObject({room:arch,saveId:arch,deaths:1,flags:noTrail,collected:receipts});
  await j.boot();await j.drive([],35);
  expect(await readWatermark(page,true)).toMatchObject({room:arch,x:31.5,feet:15,ground:true,hp:5,deaths:1,checkpoint:arch,flags:noTrail});
  await j.capture(info,'legacy-real-spike-death-Continue-keeps-Arch');
});

test('Legacy: actual old Pamir letter pocket grants only historical secret and letter, never bogus purse or extra reward',async({page},info)=>{
  const j=await roadBoot(page,village,{abilities:[...basic,'double','light'],amulets:['sense'],equipped:['sense'],coins:41},'en');
  await j.boot();await villageRoadApproach(j);await roadFromVillage(j);await upperRoadShore(j);
  const before=await readRoad(page);expect(before).toMatchObject({letter:0,secrets:[],reward:0,coins:41});expect(before.letterEntities).toHaveLength(1);
  await roadToCache(j);const exterior=await readRoad(page,[[43,29,2,3]]);
  expect(exterior).toMatchObject({room:road,feet:32,letter:0,secrets:[],faux:[true]});
  await j.capture(info,'legacy-real-Pamir-letter-clue-pocket-exterior');
  const toast=()=>page.evaluate(()=>{const p=((window as unknown as {__game:Game}).__game.scene as Play);return p.toast?.raw??p.toast?.text??null;});
  await j.walk(46.5,.22);expect(await toast()).toBe(MADINA_LETTER_WORDS.en.cache);
  expect((await readRoad(page)).letter).toBe(0);await j.capture(info,'legacy-real-hidden-recess-existing-clue');
  await j.walk(49.5,.22);expect(await toast()).toBe(MADINA_LETTER_WORDS.en.found);const picked=await readRoad(page);
  expect(picked).toMatchObject({room:road,letter:1,letterEntities:[],secrets:[roadSecret],reward:0,coins:41,hp:5,deaths:0});expect(picked.collected).not.toContain(towerPurse);expect(picked.collected).not.toContain(towerSecret);
  await j.capture(info,'legacy-real-historical-letter-only');
  await returnFromCache(page,j);await j.boot();await j.drive([],12);
  const done=await readRoad(page);expect(done).toMatchObject({letter:1,letterEntities:[],secrets:[roadSecret],coins:41,reward:0});
  expect((await j.save()).flags[letter]).toBe(1);expect((await j.save()).flags[delivery]??0).toBe(0);
});
