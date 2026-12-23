import {expect,test} from '@playwright/test';
import {L,V} from './fixtures/well-native';
import {discovery,drop,hall,hallBoot,hallRead,keep,purse,roots,safe,walkingCross} from './fixtures/under-hall-native';
import {HALL_WALL_KEYS,climbFromHallSkin,descendToHallSkin,expectClearHallSkin,hallSkin,swingAtHallSkin} from './fixtures/hall-break-wall-native';

test.use({serviceWorkers:'block'});
test.setTimeout(170_000);
const oldFound={visited:[roots,drop,hall],flags:{[discovery]:1}};

test('Hall wall pilot: walking, Dash and Light do not open cover; a real sword cut persists before old +15 once',async({page},info)=>{
  const j=await hallBoot(page,hall,{...oldFound,abilities:['light','dash'],amulets:['sense'],equipped:['sense'],lightMax:6});
  expect(await descendToHallSkin(j)).toMatchObject({room:hall,feet:23,...safe,coins:41,got:false});
  await j.drive([L],48);await j.drive([],5);
  await j.drive([L,'KeyC'],1);
  expect((await hallSkin(page)).dashCd).toBeGreaterThan(0);
  await j.drive([],36);
  await j.drive([V],40);
  const untouched=await hallRead(page,true);
  expect(untouched).toMatchObject({room:hall,feet:23,...safe,lit:true,senseGlints:0,coins:41,got:false,collected:[keep],
    reward:{paint:false,glow:0,revealed:false}});
  expect(untouched.x).toBeGreaterThan(11);
  expect(await hallSkin(page)).toMatchObject({closed:true});
  await j.capture(info,'hall-wall-intact-no-external-loot-light');
  await swingAtHallSkin(j);
  const cut=await j.save();
  expect(cut.coins).toBe(41);
  expect(cut.collected).not.toContain(purse);
  const receipt=cut.collected.filter(key=>HALL_WALL_KEYS.includes(key));
  expect(receipt.length).toBeGreaterThan(0);
  expect(cut.collected.filter(key=>!HALL_WALL_KEYS.includes(key))).toEqual([keep]);
  await j.capture(info,'hall-wall-cut-visible-before-pickup');
  await j.boot();
  expect(await hallRead(page)).toMatchObject({room:hall,checkpoint:hall,feet:11,...safe,coins:41,got:false});
  await descendToHallSkin(j);
  await expectClearHallSkin(j);
  expect(await j.save()).toMatchObject({coins:41,collected:cut.collected});
  await j.walk(8.5,.22);
  expect(await hallRead(page,true)).toMatchObject({room:hall,feet:23,...safe,coins:56,got:true,reward:null});
  await j.capture(info,'hall-wall-old-purse-real-entry-after-reload');
  await climbFromHallSkin(j);
  await walkingCross(j,L,drop,190);
  await j.boot();await descendToHallSkin(j);
  await expectClearHallSkin(j);await j.walk(8.5,.22);
  const paid=await j.save();
  expect(paid.coins).toBe(56);expect(paid.collected.filter(key=>key===purse)).toEqual([purse]);
  expect(paid.collected.filter(key=>HALL_WALL_KEYS.includes(key))).toEqual(receipt);
});

test('Hall wall pilot: archived collected +15 keeps the walking path open without minting a wall key or new purse',async({page},info)=>{
  const j=await hallBoot(page,hall,{...oldFound,coins:56,collected:[keep,purse]});
  expect(await descendToHallSkin(j)).toMatchObject({room:hall,feet:23,...safe,coins:56,got:true});
  await expectClearHallSkin(j);
  await j.walk(8.5,.22);
  expect(await hallRead(page,true)).toMatchObject({room:hall,feet:23,...safe,coins:56,got:true,reward:null,collected:[keep,purse]});
  await j.capture(info,'hall-wall-archived-purse-is-already-open-no-payout');
  await climbFromHallSkin(j);
  await walkingCross(j,L,drop,190);
  expect(await hallRead(page)).toMatchObject({room:drop,feet:28,...safe,coins:56});
});
