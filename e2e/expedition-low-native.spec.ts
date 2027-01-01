import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BRAKE,OLD_VISITS} from './fixtures/brake-native';
import {D,J,L,R,U,acceptedTouch,auditTouches} from './fixtures/well-native';
import {BEACON,readFlume,verifyBlocked} from './fixtures/flume-native';
import {hopToward} from './fixtures/road-native';
import {VANE,MARK as VANE_MARK,seekVanePhase,vaneHeld,vaneToRibs} from './fixtures/vane-native';
import {CRAGS,EAGLE,LOW,LOW_MASK,RED,bootLow,dryLowerProgress,followTreads,lowRope,onlySwim,ordinaryCanWait,verifyLowShell,verticalBoundary,fromBrakeToLow,fromLowRoofToDeck,lowerCages,climbLowerCages,climbFromEagleMouth,lowToOriginalBrakeFloor,watchRope,watchDryLanding,fromVaneWorkbank,toVaneWorkbank} from './fixtures/low-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(330_000);

for(const missing of ['swim',BEACON] as const){
  test('Уступ: '+missing+' отдельно удерживает все шесть настоящих затворов',async({page},info)=>{
    const j=await bootLow(page,LOW,{abilities:missing==='swim'?['wall','dash','double','hook']:['swim','wall','dash','double','hook'],
      flags:{[BEACON]:missing===BEACON?-1:1,[RED]:1,[VANE_MARK]:1,v_dryer_shortcut:1}});
    await j.boot();
    // These invalid-kit negatives position only at the approach to a true blocker.
    // All playable positive crossings below use Continue followed by native input.
    for(const edge of [
      {room:BRAKE,x:44.5,feet:65,input:[D,J],side:'down',gate:[43,67,4,1],other:LOW},
      {room:LOW,x:14.5,feet:3,input:[J],side:'up',gate:[13,0,4,1],other:BRAKE},
      {room:VANE,x:14.5,feet:99,input:[D,J],side:'down',gate:[13,101,4,1],other:LOW},
      {room:LOW,x:44.5,feet:3,input:[J],side:'up',gate:[43,0,4,1],other:VANE},
      {room:LOW,x:14.5,feet:133,input:[D,J],side:'down',gate:[13,135,4,1],other:EAGLE},
      {room:EAGLE,x:14.5,feet:3,input:[J],side:'up',gate:[13,0,4,1],other:LOW},
    ] as const)await verifyBlocked(j,{...edge,input:[...edge.input]});
    await j.capture(info,'151-nest-actual-closed-roof-without-'+missing);
  });
}

test('Уступ: старый адрес и красный фонарь не заменяют посещение',async({page})=>{
  const j=await bootLow(page,LOW,{visited:[...OLD_VISITS,EAGLE],flags:{[RED]:1}});
  await j.boot();
  const s=await onlySwim(j,EAGLE,28);
  expect(s.visits).not.toContain(LOW);
  expect(s.flags[RED]).toBe(1);
});

test('Уступ: известное посещение возвращает на сухую полку, все грани вне трёх связок сложены камнем',async({page},info)=>{
  const j=await bootLow(page,LOW);await j.boot();
  await ordinaryCanWait(j,LOW,11);
  const s=await onlySwim(j,LOW,11),shell=await verifyLowShell(page);
  expect(s.x).toBeCloseTo(21.5,1);
  expect(shell).toEqual({room:LOW,shape:LOW_MASK,falseOpenings:[],actualFace:[
    ...[13,14,15,16,43,44,45,46].map(x=>[x,0,0]),...[13,14,15,16].map(x=>[x,135,0]),
  ]});
  expect(await lowRope(page)).toMatchObject({catches:0,red:0,hp:5,wet:false});
  await j.capture(info,'151-archived-continue-quiet-upper-stone-deck');
});

test('Уступ: старый вход со Скал взаимный, без Цепких рук нижняя решётка Гнезда закрыта',async({page},info)=>{
  const j=await bootLow(page,EAGLE,{visited:[...OLD_VISITS,EAGLE,CRAGS],flags:{[BEACON]:1}});
  await j.boot();
  const s=await onlySwim(j,EAGLE,28);
  const old=await j.save();
  expect(s.gates).toContainEqual(expect.objectContaining({flag:'ab:wall',y:49,closed:true}));
  expect(s.visits).not.toContain(LOW);
  await j.through([L],CRAGS,90);await j.drive([],10);await onlySwim(j,CRAGS,45);
  await j.through([R],EAGLE,90);await j.drive([],10);await onlySwim(j,EAGLE,28);
  expect(dryLowerProgress(await j.save())).toEqual(dryLowerProgress(old));
  await j.capture(info,'151-old-crags-entrance-and-independent-wall-gate');
});

test('Уступ: из старого Гнезда настоящим подъёмом в Уступ и назад без красного фонаря',async({page},info)=>{
  const j=await bootLow(page,EAGLE,{visited:[...OLD_VISITS,EAGLE]});await j.boot();
  const before=await j.save();
  await onlySwim(j,EAGLE,28);
  await followTreads(j,EAGLE,14.5,[25,22,19,16,13,10,8,6,3],true);
  await verticalBoundary(j,'up',LOW);
  await onlySwim(j,LOW,133);
  expect(await lowRope(page)).toMatchObject({red:0,hp:5});
  await j.capture(info,'151-actual-eagle-roof-to-low-bottom-without-local-lantern');
  await verticalBoundary(j,'down',EAGLE);
  await onlySwim(j,EAGLE,3);
  await j.capture(info,'151-back-through-d524-without-wall-or-lantern');
  expect(dryLowerProgress(await j.save())).toEqual(dryLowerProgress(before));
});


test('Уступ: Тяга → две клети → Гнездо и весь настоящий подъём с одним Плаванием',async({page},info)=>{
  const j=await bootLow(page,BRAKE,{visited:[...OLD_VISITS,BRAKE]});await j.boot();
  const origin=await j.save();
  await fromBrakeToLow(j);
  await j.capture(info,'151-live-brake-d522-arrival');
  await fromLowRoofToDeck(j,14.5);
  await lowerCages(j);
  await j.capture(info,'151-bottom-relay-dry-after-two-native-cage-strokes');
  await j.walk(21.4,.22);await onlySwim(j,LOW,114);
  await j.drive([D,J],1);await watchDryLanding(j,125);
  expect(await lowRope(page)).toMatchObject({catches:0,red:0,hp:5}); // Optional cord is not a key.
  await hopToward(page,j,LOW,17.3,124);
  await followTreads(j,LOW,14.5,[127,130,133]);
  await verticalBoundary(j,'down',EAGLE);await onlySwim(j,EAGLE,3);
  await j.capture(info,'151-low-d524-eagle-arrival-without-red-mark');
  await verticalBoundary(j,'up',LOW);await onlySwim(j,LOW,133);
  await climbFromEagleMouth(j);
  await climbLowerCages(j);
  await lowToOriginalBrakeFloor(j);
  await j.capture(info,'151-actual-full-return-without-wall-double-hook');
  expect(dryLowerProgress(await j.save())).toEqual(dryLowerProgress(origin));
});

test('Уступ: канат действительно гасит падение; красный фонарь зажигается от свежего нажатия только один раз',async({page},info)=>{
  const j=await bootLow(page,LOW);await j.boot();
  const old=await j.save(),live=await readFlume(page),flags=live.flags;
  // Historical fixture has no stored deaths field. Continue fills the
  // new-save default in memory; the first real lantern write persists it.
  expect(old.deaths).toBeUndefined();
  expect(live).toMatchObject({deaths:0,hp:5});
  await lowerCages(j);await j.walk(23.5,.22);await onlySwim(j,LOW,114);
  await j.drive([U],17);
  expect(await lowRope(page)).toMatchObject({catches:0,red:0,feet:114,hp:5});
  await j.drive([D,J],1);
  const caught=await watchRope(j,[U],43);
  expect(caught,JSON.stringify(caught)).toMatchObject({before:0,count:1,airborne:true,hp:5});
  expect(caught.vy).toBeLessThanOrEqual(1.05);
  await j.capture(info,'151-held-actual-brake-on-supported-rope');
  await j.drive([U],75);
  await j.walk(21.5,.2);await onlySwim(j,LOW,125);
  expect(await lowRope(page)).toMatchObject({catches:1,red:0,hp:5});
  expect(await j.save()).toEqual(old);
  await j.drive([U],1);
  const lit=await j.save();
  expect(lit.flags).toEqual({...flags,[RED]:1});
  expect(lit.deaths).toBe(0);
  expect(await readFlume(page)).toMatchObject({deaths:0,hp:5});
  expect(dryLowerProgress({...lit,flags:{...lit.flags,[RED]:0}})).toEqual(dryLowerProgress({...old,deaths:0}));
  await j.capture(info,'151-actual-red-lantern-lit-on-dry-turnaround');
  await j.drive([],5);await j.drive([U],1);
  expect(await j.save()).toEqual(lit);
  await j.boot();await onlySwim(j,LOW,11);
  expect(await lowRope(page)).toMatchObject({catches:0,red:1,hp:5});
  expect(await j.save()).toEqual(lit);
});

test.describe('Сенсорный ход над Гнездом',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('один настоящий палец прыгает через стык d525',async({page},info)=>{
    await auditTouches(page);
    const j=await bootLow(page,EAGLE);await j.boot();
    await followTreads(j,EAGLE,14.5,[25,22,19,16,13,10,8,6,3],true);
    await acceptedTouch(page,j,info,'151-trusted-thumb-d525-eagle-to-low','jump',async()=>{
      const s=await readFlume(page);return s.room===LOW&&s.feet===133&&s.ground;
    });
    await onlySwim(j,LOW,133);
    expect(await lowRope(page)).toMatchObject({red:0,catches:0});
  });
});


test('Уступ: Флюгер → новая шахта → Уступ → Флюгер и исходные Рёбра без переноса груза',async({page},info)=>{
  const j=await bootLow(page,VANE,{visited:[...OLD_VISITS,VANE]});await j.boot();
  const before=await j.save();await onlySwim(j,VANE,20);
  await j.walk(22.5,.2);await seekVanePhase(j,152);
  expect((await vaneHeld(j,[R],26.15,55)).x).toBeGreaterThanOrEqual(26.15);
  const east=await vaneHeld(j,[R,J],35,85);
  expect(east.x,JSON.stringify(east)).toBeGreaterThanOrEqual(35);
  await j.drive([],10);await onlySwim(j,VANE,22);
  await fromVaneWorkbank(j);
  await j.capture(info,'151-actual-d530-vane-to-east-low-tread');
  await fromLowRoofToDeck(j,44.5);
  await toVaneWorkbank(j);
  await j.capture(info,'151-d531-to-vane-and-up-to-old-workbank');
  await j.walk(30.8,.22);await seekVanePhase(j,152);
  await hopToward(page,j,VANE,25.3,20);
  const back=await vaneToRibs(j);
  expect(back).toMatchObject({room:'v_ribs',feet:14,hp:5,deaths:0});
  expect(dryLowerProgress(await j.save())).toEqual(dryLowerProgress(before));
});
