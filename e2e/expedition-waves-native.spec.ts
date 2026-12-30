import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {R,L} from './fixtures/well-native';
import {reedBoot,reedInventory} from './fixtures/reed-native';
import {verifyBlocked} from './fixtures/flume-native';
import {readSpoor,SPOOR,WAVES,spoorArchive} from './fixtures/spoor-native';
import {BELT_PATTERN,safeYard,yardHistory,yardActor,yardTerrain,yardFromSpoor,spoorEastToYardBank,enterYard,leaveYard,
  climbSpoorFromYard,yardGroundedUp,waitWave,fightYardRound} from './fixtures/waves-native';

test.use({serviceWorkers:'block'});
test.setTimeout(220_000);

test('158 Yard: real Double-only e667/e668 and the dry walkable retreat without ever sounding the gong',async({page},info)=>{
  const j=await yardFromSpoor(page),before=reedInventory(await j.save());
  await spoorEastToYardBank(j);
  expect(await yardTerrain(page)).toMatchObject({room:SPOOR,feet:45,...safeYard,abilities:['double']});
  expect((await yardTerrain(page)).visited).not.toContain(WAVES);
  await j.capture(info,'158-spoor-dry-approach-to-e667-above-the-live-boar');
  await enterYard(j);
  expect(await yardTerrain(page)).toMatchObject({room:WAVES,feet:11,...safeYard,netMouth:true,netMark:true,locked:false});
  await j.walk(73.5,.22);await j.drive([],90);
  expect(await yardActor(page)).toMatchObject({phase:'idle',wave:[],pattern:0,locked:false});
  await j.capture(info,'158-gong-dormant-and-white-rope-at-real-safe-entrance');
  await leaveYard(j);await climbSpoorFromYard(j);
  expect(await yardTerrain(page)).toMatchObject({room:SPOOR,feet:11,...safeYard});
  expect(await readSpoor(page)).toMatchObject({netMouth:true,netShutter:false,sketch:{show:0,visible:false}});
  expect(reedInventory(await j.save())).toEqual(before);
  expect((await j.save()).flags['boss:albasty']).toBeUndefined();
  expect((await j.save()).flags[BELT_PATTERN]).toBeUndefined();
  await j.capture(info,'158-real-e668-and-old-spoor-dry-treads-with-full-health');
});

test('158 Yard: fake raw Double cannot pass either real shutter; a known valid archive is dry',async({page},info)=>{
  const j=await reedBoot(page,WAVES,{...spoorArchive,visited:[...yardHistory,WAVES],abilities:['dash','swim'],
    flags:{...spoorArchive.flags,'ab:double':1}});
  await j.boot();expect((await yardTerrain(page)).room).not.toBe(WAVES);
  // Only the otherwise unreachable closed faces are isolated here; both real positive walks are covered in the previous case.
  await verifyBlocked(j,{room:WAVES,x:86.5,feet:11,input:[R],side:'right',gate:[89,6,1,5],other:SPOOR});
  await verifyBlocked(j,{room:SPOOR,x:3.65,feet:45,input:[L],side:'left',gate:[0,40,1,5],other:WAVES});
  await j.capture(info,'158-canonical-Double-absent-physical-shutter-from-Spoor');
});

test('158 Yard: old lawful visit continues dry and idle; a local flag alone cannot manufacture a visit',async({page,browser,baseURL})=>{
  const known=await reedBoot(page,WAVES,{...spoorArchive,visited:[...yardHistory,WAVES],abilities:['double']});
  await known.boot();
  expect(await yardTerrain(page)).toMatchObject({room:WAVES,x:86.5,feet:11,...safeYard,netMouth:true,netMark:true});
  await known.drive([],120);
  expect(await yardActor(page)).toMatchObject({phase:'idle',pattern:0,wave:[],x:86.5,hp:5});
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const other=await ctx.newPage(),bad=await reedBoot(other,WAVES,{...spoorArchive,visited:yardHistory,abilities:['double'],
      flags:{...spoorArchive.flags,[BELT_PATTERN]:1}});
    await bad.boot();
    const s=await yardTerrain(other);
    expect(s).toMatchObject({room:SPOOR,...safeYard});expect(s.visited).not.toContain(WAVES);
  }finally{await ctx.close();}
});

test.describe('158 trusted touch',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('158 Yard: actual one-thumb Up sounds the gong and a fresh Up on the white rope cancels',async({page},info)=>{
    await auditTouches(page);
    const j=await reedBoot(page,WAVES,{...spoorArchive,visited:[...yardHistory,WAVES],abilities:['double']});
    await j.boot();await j.walk(73.5,.22);await j.stand(WAVES,11);
    const t=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await t.stick(0,-43);await j.drive([],4);await t.mask(BIT.up);
    expect(await yardActor(page)).toMatchObject({phase:'warning',round:0,pattern:0,wave:[]});
    await j.capture(info,'158-trusted-touch-gong-first-bank');
    await t.release(false,j.drive.bind(null,[]));
    await waitWave(j,'live',0);
    await j.walk(79.5,.22);await j.stand(WAVES,11);
    const between=await audit();
    await t.stick(0,-43);await j.drive([],4);await t.mask(BIT.up);
    expect(await yardActor(page)).toMatchObject({phase:'idle',round:0,pattern:0,wave:[],locked:false});
    await t.release(false,j.drive.bind(null,[]));
    const after=await audit();
    expect(after).toMatchObject({keyboard:between.keyboard,synthetic:0,maxActive:1});
    expect(after.trusted.pointerdown).toBeGreaterThan((before.trusted.pointerdown??0)+1);
    await j.capture(info,'158-trusted-touch-white-rope-cancels-without-belt');
  });
});

test('158 Yard: keyboard rope cancels live wave one and the gong starts fresh without a prize',async({page})=>{
  const j=await reedBoot(page,WAVES,{...spoorArchive,visited:[...yardHistory,WAVES],abilities:['double']});
  await j.boot();const before=reedInventory(await j.save());
  await yardGroundedUp(j,73.5);
  expect(await yardActor(page)).toMatchObject({phase:'warning',round:0,warning:55,wave:[],pattern:0});
  const live=await waitWave(j,'live',0);
  expect(live.wave).toHaveLength(2);
  expect(live.wave.every(x=>x.hp>0&&!x.dead&&x.dir===1)).toBe(true);
  await yardGroundedUp(j,79.5);
  expect(await yardActor(page)).toMatchObject({phase:'idle',round:0,pattern:0,wave:[],locked:false});
  await yardGroundedUp(j,73.5);
  expect(await yardActor(page)).toMatchObject({phase:'warning',round:0,pattern:0});
  await j.walk(84.5,.23);await leaveYard(j);
  expect(await yardTerrain(page)).toMatchObject({room:SPOOR,feet:45,...safeYard});
  expect(reedInventory(await j.save())).toEqual(before);
});

test('158 Yard: genuine victory over both visible alternating packs earns one local belt pattern and nothing else',async({page},info)=>{
  test.setTimeout(270_000);
  const j=await yardFromSpoor(page),before=await j.save();
  await spoorEastToYardBank(j);await enterYard(j);
  const canonical=(await yardTerrain(page)).flags;
  await yardGroundedUp(j,73.5);await j.capture(info,'158-gong-warning-first-west-bank-before-any-spawn');
  let started=await waitWave(j,'live',0);
  expect(started.wave).toHaveLength(2);
  expect(started.wave.every(x=>x.hp===3&&!x.dead&&x.dir===1)).toBe(true);
  const first=await fightYardRound(j,0);
  expect(first.kills.every(x=>x.hp<=0&&x.dir===1)).toBe(true);
  expect(await yardActor(page)).toMatchObject({phase:'warning',round:1,pattern:0,wave:[]});
  await j.capture(info,'158-second-warning-opposite-bank-no-pattern-yet');
  started=await waitWave(j,'live',1);
  expect(started.wave).toHaveLength(2);
  expect(started.wave.every(x=>x.hp===3&&!x.dead&&x.dir===-1)).toBe(true);
  const second=await fightYardRound(j,1);
  expect(second.kills.every(x=>x.hp<=0&&x.dir===-1)).toBe(true);
  expect(await yardActor(page)).toMatchObject({phase:'idle',wave:[],pattern:1,deaths:0,locked:false});
  const victory=await yardActor(page);
  console.log('158 genuine combat',JSON.stringify({first,second,victoryHp:victory.hp}));
  const won=await j.save();
  const withoutGenericCombatHints=(f:Record<string,number>)=>Object.fromEntries(Object.entries(f).filter(([key])=>key!=='hint:charge'&&key!=='hint:heal'));
  expect(withoutGenericCombatHints(won.flags)).toEqual(withoutGenericCombatHints({...canonical,[BELT_PATTERN]:1}));
  expect(reedInventory(won)).toEqual(reedInventory(before));
  await j.walk(71.5,.22);await j.capture(info,'158-actual-belt-pattern-only-after-both-native-wins');
  await j.through([R],SPOOR,145);await j.drive([],18);
  expect(await yardTerrain(page)).toMatchObject({room:SPOOR,feet:45,ground:true,wet:false,clip:false,hp:victory.hp,deaths:0});
  // Chosen checkpoint is still the previous Spoor slot, not a fabricated Yard SavePoint.
  await j.boot();
  expect(await yardTerrain(page)).toMatchObject({room:SPOOR,feet:11,...safeYard});
  expect((await j.save()).flags[BELT_PATTERN]).toBe(1);
  await spoorEastToYardBank(j);await enterYard(j);
  expect(await yardActor(page)).toMatchObject({phase:'idle',wave:[],pattern:1,hp:5});
  await yardGroundedUp(j,73.5);await waitWave(j,'live',0);
  await yardGroundedUp(j,79.5);
  expect(await yardActor(page)).toMatchObject({phase:'idle',wave:[],pattern:1,hp:5});
  expect(reedInventory(await j.save())).toEqual(reedInventory(before));
});
