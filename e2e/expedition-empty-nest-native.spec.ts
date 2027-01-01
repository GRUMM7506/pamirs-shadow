import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {at,readFlume,verifyBlocked} from './fixtures/flume-native';
import {L,R,U,acceptedTouch,auditTouches} from './fixtures/well-native';
import {REED,POST,reedBoot,reedDrop,auditReedWrites,reedInventory} from './fixtures/reed-native';
import {NEST,OBSERVED,SHORE,SPLIT_ROOM,splitTopology} from './fixtures/split-native';
import {WILLOW,OXBOW,NEST_PAYOFF,NEST_SHAPE,readNest,splitHighToWest,splitHighToNest,nestIntoSplit,climbSplitWest,
  takeRealTwigs,twigToPerch,perchToEast,returnFromLowerNest,pickBoarPhase,retreatFromBoarWarning} from './fixtures/empty-nest-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(330_000);

const observed={...OBSERVED,[SHORE]:1,t_survey_route:0};
const nestArchive={abilities:['double'] as const,visited:[REED,POST,SPLIT_ROOM,NEST],flags:observed};

test('Гнездо: из настоящих Проток туда и обратно только с Двойным прыжком, ничего не требуется чинить',async({page},info)=>{
  const j=await reedBoot(page,SPLIT_ROOM,{abilities:['double'],visited:[REED,POST,SPLIT_ROOM],flags:observed});await j.boot();
  const before=reedInventory(await j.save());await splitHighToNest(j);
  await j.capture(info,'155-authentic-d564-entrance-no-aggression');
  expect(await readNest(page)).toMatchObject({shape:NEST_SHAPE,abilities:['double'],willowStone:false,unrelated:[],hp:5,wet:false,
    clip:false,claim:0,carry:{carrying:false,arrival:0,losses:0},boar:{phase:'patrol'}});
  const map=await splitTopology(page);
  expect([...map.doors].sort()).toEqual([SPLIT_ROOM,WILLOW].sort());expect(map.travel).not.toContain(WILLOW);expect(map.travel).not.toContain(NEST);
  await nestIntoSplit(j);await climbSplitWest(j);
  expect(reedInventory(await j.save())).toEqual(before);
  await j.capture(info,'155-real-return-d565-and-up-original-split-bank');
});

test('Гнездо: сырой флаг ab:double не открывает ни одну из настоящих створок',async({page},info)=>{
  const j=await reedBoot(page,SPLIT_ROOM,{abilities:['dash','swim'],visited:[REED,POST,SPLIT_ROOM,NEST],flags:{...observed,'ab:double':1}});await j.boot();
  // Continue correctly refuses these poses without Double; fake positions below isolate both actual closed colliders, not a route proof.
  await verifyBlocked(j,{room:SPLIT_ROOM,x:3.5,feet:28,input:[L],side:'left',gate:[0,23,1,5],other:NEST});
  await j.capture(info,'155-closed-split-approach-no-nest-lookahead');
  await climbSplitWest(j);
  await verifyBlocked(j,{room:NEST,x:85.5,feet:28,input:[R],side:'right',gate:[89,23,1,5],other:SPLIT_ROOM});
  await j.capture(info,'155-closed-nest-return-no-split-lookahead');
});

test('Гнездо: прутья действительно несутся по верхней ветке, птица возвращается один раз и не даёт новый проход',async({page},info)=>{
  await auditReedWrites(page);
  const j=await reedBoot(page,NEST,{...nestArchive,abilities:['double']});await j.boot();
  const before=await j.save(),loaded=await readNest(page);
  await takeRealTwigs(j);await j.capture(info,'155-real-carry-twigs-no-reward');
  await twigToPerch(j);await j.capture(info,'155-grounded-empty-perch-before-weaving');
  await j.drive([U],1);
  const now=await readNest(page),paid=await j.save();
  expect(now).toMatchObject({claim:1,hp:5,wet:false,deaths:0,willowStone:false,unrelated:[],
    carry:{carrying:false,losses:0},writes:loaded.writes+1,toast:expect.stringContaining('The twigs are secure')});
  expect(now.carry!.arrival).toBeGreaterThan(0);
  expect(Object.entries(now.flags).filter(([k,v])=>loaded.flags[k]!==v)).toEqual([[NEST_PAYOFF,1]]);
  expect(reedInventory(paid)).toEqual(reedInventory(before));
  await j.drive([],45);await j.drive([U],1);await j.drive([],5);
  expect(await readNest(page)).toMatchObject({claim:1,writes:loaded.writes+1,carry:{arrival:0}});
  expect([...(await splitTopology(page)).doors].sort()).toEqual([SPLIT_ROOM,WILLOW].sort());
  await j.capture(info,'155-finished-local-perch-bird-visible-no-fake-door');
  await j.walk(23.5,.22);await j.stand(NEST,11);
  await j.capture(info,'155-repaired-bird-unobstructed-by-hero-or-prompt');
  await perchToEast(j);await nestIntoSplit(j);
  await j.boot();const restored=await readNest(page);
  expect(restored).toMatchObject({room:NEST,feet:28,carry:{carrying:false,arrival:0},claim:1});
  // Continue may persist native checkpoint bookkeeping, never a new repair or any payout.
  const reloaded=await j.save();
  expect(reloaded.flags).toEqual(paid.flags);
  expect(reedInventory(reloaded)).toEqual(reedInventory(before));
});

test('Гнездо: упавшие прутья можно взять заново, предупреждение кабана оставляет сухой обычный отход',async({page},info)=>{
  await auditReedWrites(page);
  const j=await reedBoot(page,NEST,{...nestArchive,abilities:['double']});await j.boot();
  const init=(await readNest(page)).writes;
  await takeRealTwigs(j);
  await j.walk(74.5,.21);await j.stand(NEST,28);
  for(const f of [31,34])await reedDrop(j,NEST,f);
  expect(await readNest(page)).toMatchObject({claim:0,carry:{carrying:false,losses:1},writes:init,
    toast:expect.stringContaining('The twigs fell')});
  for(const f of [37,40,43])await reedDrop(j,NEST,f);
  await reedDrop(j,NEST,46);
  const warning=await pickBoarPhase(j,'warning',[],80);
  expect(warning).toMatchObject({hp:5,deaths:0,boar:{touch:0}});
  await j.capture(info,'155-optional-real-boar-warning-from-lower-ground');
  await retreatFromBoarWarning(j);
  const charge=await pickBoarPhase(j,'charge',[],100);
  expect(charge).toMatchObject({hp:5,deaths:0,feet:43});
  await returnFromLowerNest(j);await takeRealTwigs(j);
  expect(await readNest(page)).toMatchObject({claim:0,hp:5,carry:{carrying:true,losses:1},writes:init});
});

test('Гнездо: старый неподтверждённый адрес и местный ремонт не заменяют посещение Гнезда',async({page})=>{
  const j=await reedBoot(page,NEST,{abilities:['double'],visited:[POST,REED,SPLIT_ROOM],coins:128,
    flags:{...observed,[NEST_PAYOFF]:1,'q:tugai_survey':2,t_survey_route:1}});
  await j.boot();const state=await readFlume(page,true),s=await j.save();
  expect(state).toMatchObject(at(SPLIT_ROOM,8));expect(state.visits).not.toContain(NEST);
  expect(s).toMatchObject({coins:128,flags:{[NEST_PAYOFF]:1,'q:tugai_survey':2,t_survey_route:1}});
  expect((await splitTopology(page)).travel).not.toContain(OXBOW);
});

test.describe('Сенсорный вход в гнездо',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('Настоящий указатель влево проводит d564 с освоенными Крыльями на безопасную площадку',async({page},info)=>{
    await auditTouches(page);
    const j=await reedBoot(page,SPLIT_ROOM,{abilities:['double'],visited:[POST,REED,SPLIT_ROOM]});await j.boot();
    await splitHighToWest(j);await j.walk(4.5,.2);await j.stand(SPLIT_ROOM,28);
    await acceptedTouch(page,j,info,'155-real-trusted-d564-touch-left','left',async()=>{
      const s=await readNest(page);return s.room===NEST&&s.ground&&s.feet===28&&s.hp===5;
    });
  });
});
