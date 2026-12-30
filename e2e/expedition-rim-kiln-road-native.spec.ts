import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {auditTouches,type FannWindow} from './fann-input';
import {safeTrack,captureTrack,watchNetWrites,netRaw,netWrites} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {depleteOwnedLight} from './fixtures/kiln-native';
import {KILN,ROAD,ENTRY,APPROACH,V,J,rimKilnBoot,kilnKeys,kilnRead,kilnMouth,roadControl,roadReturn,crystal,lightVent,draftRise,draftMiss,pressUp,sixFine,up,kilnTouch} from './fixtures/rim-kiln-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(480000);
test('219 real old Kiln at zero, crystal refill, both genuine soot drafts, short real misses and saved receipt',async({page},info)=>{
 await watchNetWrites(page);const j=await rimKilnBoot(page),h=kilnKeys(j);
 await depleteOwnedLight(j);await kilnMouth(j,h);expect(await kilnRead(page)).toMatchObject({room:KILN,light:0,gates:expect.arrayContaining([expect.objectContaining({flag:ENTRY,closed:false})])});
 await up(j,h,ROAD,32);await roadControl(j,h);
 expect(await kilnRead(page)).toMatchObject({room:ROAD,f:27,light:0,...safeTrack,draft:{vent1:false,vent2:false,stage:0}});
 const raw=await netRaw(page);await h([V],24);expect((await kilnRead(page)).draft?.vent1).toBe(false);
 await crystal(j,h);await sixFine(j,25.5,27,h);await h([V],24);await h([],1);expect((await kilnRead(page)).draft?.vent1).toBe(false);
 await sixFine(j,30.5,27,h);await draftMiss(j,h,1,false);await lightVent(j,h,1);await draftMiss(j,h,1,true);await draftRise(j,h,1);
 await lightVent(j,h,2);await draftMiss(j,h,2,true);await draftRise(j,h,2);
 await sixFine(j,51.5,15,h);await h([],4);expect(await netRaw(page)).toBe(raw);
 const before=await snowSlot(page),writes=await netWrites(page);await captureTrack(j,info,'219-before-explicit-draft-receipt');
 await pressUp(j,h);const after=await snowSlot(page);expect(after.save.flags[APPROACH]).toBe(1);expect(after.json?.flags[APPROACH]).toBe(1);expect(after.save.coins).toBe(before.save.coins);
 expect(after.save.flags.r_kiln_fired_stamp).toBeUndefined();expect(after.other).toEqual(before.other);expect(await netWrites(page)).toBe(writes+1);
 await pressUp(j,h);expect(await netRaw(page)).toBe(after.raw);await captureTrack(j,info,'219-actual-second-draft-dry-receipt');
});
test('219 no-kit actual reverse before trial and cold old roof independent proof',async({page})=>{
 const j=await rimKilnBoot(page),h=kilnKeys(j);await kilnMouth(j,h);
 for(const mode of ['noBronze','noLight']){
  await page.evaluate(mode=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=mode==='noLight'?[]:['light'];
   p.save.bosses=mode==='noBronze'?[]:['bronze'];delete p.save.flags['boss:bronze'];},mode);
  await h([],45);expect((await kilnRead(page)).gates).toContainEqual(expect.objectContaining({flag:ENTRY,closed:true,physical:true,allowed:false}));await h([J],28);await h([],40);expect(await kilnRead(page)).toMatchObject({room:KILN,...safeTrack});
 }
 await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=['light'];p.save.bosses=['bronze'];});
 await h([],45);await up(j,h,ROAD,32);await roadControl(j,h);
 await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[];p.save.bosses=[];delete p.save.flags['boss:bronze'];});
 await roadReturn(j,h);expect(await kilnRead(page)).toMatchObject({room:KILN,...safeTrack,abilities:[]});expect((await kilnRead(page)).flags[APPROACH]).toBeUndefined();
});
test('219 trusted rotated touch actual two drafts without keyboard after old roof and ordinary receipt',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await auditTouches(page);const j=await rimKilnBoot(page),k=kilnKeys(j);await kilnMouth(j,k);await up(j,k,ROAD,32);await k([],3);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),before=await audit(),h=await kilnTouch(j,c);
  await roadControl(j,h);await lightVent(j,h,1);await draftRise(j,h,1);await lightVent(j,h,2);await draftRise(j,h,2);await sixFine(j,51.5,15,h);await pressUp(j,h);await h([],2);
  expect(await kilnRead(page)).toMatchObject({room:ROAD,flags:{[APPROACH]:1},draft:{earned:true},...safeTrack});expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:2});await captureTrack(j,info,'219-touch-true-second-draft');
 }finally{await c.close();}
});
