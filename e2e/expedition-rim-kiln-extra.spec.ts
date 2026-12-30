import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {ROAD,END,APPROACH,PAYOFF,V,L,rimKilnBoot,kilnKeys,kilnRead,lightVent,draftRise,sixFine,sixHop,pressUp,endRoof,up,untilKiln,stay} from './fixtures/rim-kiln-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(480000);
test('219 paid lawful old Road reload restores both cold functional vents, no duplicate save or stamp',async({page},info)=>{
 await watchNetWrites(page);const j=await rimKilnBoot(page,ROAD,{flags:{[APPROACH]:1}}),h=kilnKeys(j);const raw=await netRaw(page),n=await netWrites(page);
 expect(await kilnRead(page)).toMatchObject({room:ROAD,...safeTrack,flags:{[APPROACH]:1},draft:{vent1:false,vent2:false,stage:0}});
 await sixFine(j,30.5,27,h);await lightVent(j,h,1);await draftRise(j,h,1,true);await lightVent(j,h,2);await draftRise(j,h,2,true);await sixFine(j,51.5,15,h);
 expect(await kilnRead(page)).toMatchObject({room:ROAD,f:15,...safeTrack,draft:{stage:0,vent1:true,vent2:true}});await pressUp(j,h);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'219-paid-real-re-lit-both-drafts-no-write');
 await endRoof(j,h);await up(j,h,END,32);expect(await kilnRead(page)).toMatchObject({room:END,f:32,...safeTrack,flags:{[APPROACH]:1}});
});
test('220 disposable End preview physically opens both reflectors and reaches dry niche, no durable claim',async({page},info)=>{
 await watchNetWrites(page);const j=await rimKilnBoot(page,ROAD),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+END+'&ab=light,double,swim');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);
 expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});await page.evaluate(key=>{((window as unknown as W).__game.scene as Play).save.flags[key]=1;},APPROACH);const h=kilnKeys(j);await untilKiln(j,h,[L],s=>s.x<=74.5,100);await stay(j,h,14);await sixHop(j,70.5,13,h);await sixFine(j,45.5,13,h);await h([V],18);expect((await kilnRead(page)).mirrors).toMatchObject({hold:18,opened:true,physical:false});await h([],1);
 await sixHop(j,45.5,10,h);await sixHop(j,45.5,8,h);await sixFine(j,51.5,8,h);await h([],4);const n=await netWrites(page);await pressUp(j,h);expect(await kilnRead(page)).toMatchObject({room:END,f:8,mirrors:{earned:true}});expect((await kilnRead(page)).flags[PAYOFF]).toBeUndefined();expect((await kilnRead(page)).owned).not.toContain('warm_clay');expect(await netWrites(page)).toBe(n);expect(await netRaw(page)).toBe(raw);await captureTrack(j,info,'220-real-preview-local-no-durable-charm');
});
