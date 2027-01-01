import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {at,readFlume,verifyBlocked} from './fixtures/flume-native';
import {D,J,U,acceptedTouch,auditTouches} from './fixtures/well-native';
import {straightUp} from './fixtures/measure-native';
import {POST,REED,reedBoot,auditReedWrites,reedInventory} from './fixtures/reed-native';
import {camp} from './fixtures/poplars-native';
import {forkBoot,readFork} from './fixtures/survey-fork-native';
import {NEST,OBSERVED,SHORE,SPLIT_ROOM,SPLIT_SHAPE,readSplit,reedToLowerSplitHatch,reachSplitFloor,
  toSplitMarkDry,splitMarkToRoof,liftReedBack,splitTopology,walkSplitWet} from './fixtures/split-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(330_000);

test('Протоки: настоящий повторный спуск из Связок, сухое мелководье и возврат обеими клетями только с Двойным прыжком',async({page},info)=>{
  const j=await reedBoot(page,REED,{abilities:['double'],visited:[REED,POST],flags:OBSERVED});await j.boot();
  const before=reedInventory(await j.save());
  await reedToLowerSplitHatch(j);
  await j.through([D,J],SPLIT_ROOM,100);await j.drive([],17);await j.stand(SPLIT_ROOM,3);
  await j.capture(info,'154-authentic-d562-receiving-tread');
  await reachSplitFloor(j);await toSplitMarkDry(j);
  expect(await readSplit(page)).toMatchObject({shape:SPLIT_SHAPE,nestMouth:true,nestKnown:false,abilities:['double'],mark:0,hp:5,death:0,air:600,wet:false,clip:false,actor:{near:true}});
  const topology=await splitTopology(page);
  expect([...topology.doors].sort()).toEqual([REED,NEST].sort());expect(topology.travel).not.toContain(NEST);expect(topology.travel).not.toContain(SPLIT_ROOM);
  await j.capture(info,'154-dry-feather-mark-before-any-action');
  await splitMarkToRoof(j);
  await j.through([J],REED,95);await j.drive([],26);
  await liftReedBack(j);await j.capture(info,'154-reed-return-after-both-real-lifts');
  expect(reedInventory(await j.save())).toEqual(before);
});

test('Протоки: сырой ab:double без настоящего навыка физически не открывает ни один люк',async({page},info)=>{
  const j=await reedBoot(page,REED,{abilities:['swim','dash'],visited:[REED,POST],flags:{'ab:double':1}});
  await j.boot();
  // A missing ability legitimately recovers the archive away from Reed; these two poses isolate the two actual closed faces.
  await verifyBlocked(j,{room:REED,x:44.5,feet:82,input:[D,J],side:'down',gate:[43,84,4,1],other:SPLIT_ROOM});
  await j.capture(info,'154-closed-reed-hatch-no-preview');
  await j.drive([],3);await straightUp(j,REED,82);await liftReedBack(j);
  await verifyBlocked(j,{room:SPLIT_ROOM,x:74.5,feet:3,input:[J],side:'up',gate:[73,0,4,1],other:REED});
  await j.capture(info,'154-closed-split-roof-no-preview');
});

test('Протоки: сухая метка пишется однажды и не выдаёт старую Развилку или 55 монет Арзу',async({page},info)=>{
  await auditReedWrites(page);
  const j=await reedBoot(page,SPLIT_ROOM,{abilities:['double'],visited:[REED,POST,SPLIT_ROOM],flags:OBSERVED});await j.boot();
  const before=await j.save(),writes=(await readSplit(page)).writes;
  await j.walk(74.5,.18);await j.stand(SPLIT_ROOM,8);
  for(const f of [11,14,17,20,23]){
    await j.drive([],3);await j.drive([D,J],2);await j.drive([],30);await j.stand(SPLIT_ROOM,f);
  }
  await toSplitMarkDry(j);
  await j.drive([],20);
  const liveBefore=await readSplit(page);
  expect(liveBefore).toMatchObject({writes,mark:0,actor:{near:true}});
  await j.drive([U],4);await j.drive([],8);
  const after=await j.save(),active=await readSplit(page);
  expect(active).toMatchObject({flags:OBSERVED,mark:1,writes:writes+1,toast:expect.stringContaining('shallows')});
  expect(after.flags.t_survey_route).toBe(before.flags.t_survey_route);
  expect(reedInventory(after)).toEqual(reedInventory(before));
  // Historic bosses-list is normalized at boot in memory; a later durable write carries those existing mirrors.
  expect(Object.entries(after.flags).filter(([key,value])=>liveBefore.flags[key]!==value)).toEqual([[SHORE,1]]);
  await j.drive([U],24);await j.drive([],6);await j.drive([U],2);
  expect((await readSplit(page)).writes).toBe(writes+1);
  expect(await j.save()).toEqual(after);await j.capture(info,'154-actual-trace-one-local-write-not-arzu');
  await j.boot();expect((await readSplit(page)).mark).toBe(1);
  expect(reedInventory(await j.save())).toEqual(reedInventory(after));
});

test('Протоки: Арзу на настоящем кордоне не платит за старую Развилку по одной новой местной метке',async({page},info)=>{
  const j=await forkBoot(page,camp,{abilities:['double'],coins:73,flags:{...OBSERVED,t_survey_route:0,[SHORE]:1}});
  await j.boot();const before=await readFork(page);
  await j.walk(49.5,.2);await j.stand(camp,11);await j.drive([U],1);
  const talk=await readFork(page);
  expect(talk).toMatchObject({modal:null,toast:expect.stringContaining('At the fork')});
  expect(talk).toMatchObject({room:camp,coins:before.coins,writes:before.writes,
    flags:{...OBSERVED,t_survey_route:0,[SHORE]:1}});
  await j.capture(info,'154-real-arzu-no-payout-for-independent-mark');
});

test('Протоки: утверждённый архив не снимает старое завершение, непосещённый адрес не открывает комнату',async({page})=>{
  const j=await reedBoot(page,SPLIT_ROOM,{abilities:['double'],visited:[REED,POST],coins:128,
    flags:{...OBSERVED,'q:tugai_survey':2,t_survey_route:1,[SHORE]:1}});
  await j.boot();const r=await readFlume(page,true),s=await j.save();
  expect(r).toMatchObject(at(REED,8));expect(r.visits).not.toContain(SPLIT_ROOM);
  expect(s).toMatchObject({coins:128,flags:{'q:tugai_survey':2,t_survey_route:1,[SHORE]:1}});
});

test('Протоки: необязательная вода проходит лишь по щиколотку, рабочая сухая кромка не зависит от Плавания',async({page},info)=>{
  const j=await reedBoot(page,SPLIT_ROOM,{abilities:['double','swim'],visited:[REED,POST,SPLIT_ROOM]});await j.boot();
  await j.walk(74.5,.18);await j.stand(SPLIT_ROOM,8);
  for(const f of [11,14,17,20,23]){
    await j.drive([],3);await j.drive([D,J],2);await j.drive([],30);await j.stand(SPLIT_ROOM,f);
  }
  await walkSplitWet(j);
  expect(await readSplit(page)).toMatchObject({hp:5,mark:0,air:600,wet:false,nestMouth:true});
  await j.capture(info,'154-optional-ford-ends-at-authentic-dry-bank');
});

test.describe('Сенсорный выход из проток',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('Настоящий тап прыжка выводит d563 обратно на сухой настил Связок',async({page},info)=>{
    await auditTouches(page);
    const j=await reedBoot(page,SPLIT_ROOM,{abilities:['double'],visited:[REED,POST,SPLIT_ROOM]});await j.boot();
    await j.walk(74.5,.19);await j.stand(SPLIT_ROOM,8);
    await straightUp(j,SPLIT_ROOM,6);await straightUp(j,SPLIT_ROOM,3);
    await acceptedTouch(page,j,info,'154-trusted-d563-touch-return','jump',async()=>{
      const r=await readSplit(page);return r.room===REED&&r.ground&&r.feet===82&&r.hp===5;
    });
  });
});
