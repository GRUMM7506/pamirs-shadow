import {expect,test} from '@playwright/test';
import {oldCampBoot,salt} from './fixtures/asht-camp-native';
import {campSaltMouth,enterSalt,saltRead,saltToCamp,saltUntil} from './fixtures/asht-salt-native';
import {hopToward} from './fixtures/road-native';
import {D,J} from './fixtures/well-native';

test.use({serviceWorkers:'block'});

for(const [kit,abilities] of [['no abilities',[]],['Dash/Pogo/Wall but no Swim',['dash','pogo','wall']]] as const){
  test('135 Salt • a dropped step onto the air-bell roof returns dry with '+kit,async({page},info)=>{
    const j=await oldCampBoot(page,{abilities:[...abilities],coins:41});
    await campSaltMouth(page,j);await enterSalt(page,j);
    // Reach the bell from the real upper path, not a checkpoint on its roof.
    for(const [from,to] of [[65.32,60.5],[54.32,49]] as const){
      await j.walk(from,.14);await j.drive([],10);
      await hopToward(page,j,salt,to,28);
    }
    await j.walk(45.5,.19);await j.drive([],8);
    await j.drive([D,J],2);
    const roof=(await saltUntil(page,j,[],s=>s.ground&&s.feet===32,'land on the actual lower side of the bell roof',75,1)).s;
    expect(roof).toMatchObject({room:salt,feet:32,hp:5,deaths:0,headWet:false,swimming:false,abilities:[...abilities]});
    expect(roof.x).toBeGreaterThan(44.5);
    expect(roof.x).toBeLessThan(47);
    await j.capture(info,'135-shallow-bell-roof-beside-solid-recovery-step');
    await hopToward(page,j,salt,48.5,30);
    await j.capture(info,'135-ordinary-jump-to-recovery-step');
    await hopToward(page,j,salt,46.5,28);
    expect(await saltRead(page)).toMatchObject({room:salt,feet:28,hp:5,deaths:0,wet:false,abilities:[...abilities]});
    for(const [from,to] of [[49.6,54.6],[61.6,65.6]] as const){
      await j.walk(from,.14);await j.drive([],10);
      await hopToward(page,j,salt,to,28);
    }
    await saltToCamp(page,j);
    expect(await saltRead(page)).toMatchObject({room:'a_camp',feet:11,hp:5,deaths:0,coins:41,abilities:[...abilities]});
  });
}
