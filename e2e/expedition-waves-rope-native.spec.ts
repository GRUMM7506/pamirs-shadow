import {expect,test} from '@playwright/test';
import {U} from './fixtures/well-native';
import {reedBoot,reedInventory} from './fixtures/reed-native';
import {WAVES,spoorArchive} from './fixtures/spoor-native';
import {BELT_PATTERN,fightYardRound,yardHistory,yardActor,yardGroundedUp,waitWave} from './fixtures/waves-native';

test.use({serviceWorkers:'block'});
test.setTimeout(210_000);

test('158 Yard: white rope cancels the second live wave after genuinely defeating the first pack',async({page},info)=>{
  const j=await reedBoot(page,WAVES,{...spoorArchive,visited:[...yardHistory,WAVES],abilities:['double','dash']});
  await j.boot();const before=await j.save();
  await yardGroundedUp(j,73.5);await waitWave(j,'live',0);
  const first=await fightYardRound(j,0);
  expect(first.kills.every(e=>e.hp<=0&&e.dir===1)).toBe(true);
  expect(await yardActor(page)).toMatchObject({phase:'warning',round:1,pattern:0});
  await j.walk(79.5,.22);await waitWave(j,'live',1,75);
  const ready=await yardActor(page);
  expect(ready,JSON.stringify(ready)).toMatchObject({phase:'live',round:1,pattern:0,ground:true});
  expect(ready.x).toBeGreaterThan(78.1875);expect(ready.x).toBeLessThan(80.8125);
  expect(ready.wave).toHaveLength(2);
  expect(ready.wave.every(e=>e.hp>0&&!e.dead&&e.dir===-1)).toBe(true);
  await j.drive([U],1);await j.drive([],8);
  expect(await yardActor(page)).toMatchObject({phase:'idle',round:0,wave:[],pattern:0,locked:false});
  expect((await j.save()).flags[BELT_PATTERN]).toBeUndefined();
  expect(reedInventory(await j.save())).toEqual(reedInventory(before));
  await j.capture(info,'158-rope-cancels-second-live-without-a-pattern');
});
