import {expect,test} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {AmuletView} from '../src/ui/amuletsview';
import {auditTouches,type FannWindow} from './fann-input';
import {captureTrack,netRaw,netWrites,watchNetWrites,safeTrack} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {mirrorBoot,mirrorKeys,birdHistory,CHIME,net,west,pressUp,touchStroke,oldChime} from './fixtures/rim-mirror-road-native';
import {ROAD,END,CACHE,RECEIPT,LENS_PAYOFF,CACHE_PAYOFF,CACHE_PASS,QUIET,L,lensEnter,lensLeap,lensLeave,payoffRead,payoffFine,livePayoff,cacheMouth,cacheEnter,cacheDive,cacheDryBypass,cacheLeave} from './fixtures/rim-mirror-payoff-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(480_000);
const root={flags:{[net]:1,[west]:1,[RECEIPT]:1}};
test('217: native rotated touch from actual Road roof through airborne reversal and fresh Double, claim and free reciprocal',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});try{
  const p=await c.newPage();await watchNetWrites(p);await auditTouches(p);const j=await mirrorBoot(p,root),k=mirrorKeys(j);await k([],3);
  const audit=()=>p.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit(),h=await touchStroke(j,c);
  await lensEnter(j,h);expect(await payoffRead(p)).toMatchObject({room:END,f:13,...safeTrack});const before=await snowSlot(p),n=await netWrites(p);
  await lensLeap(j,h,'good',name=>captureTrack(j,info,'217-touch-'+name));expect(await netRaw(p)).toBe(before.raw);expect(await netWrites(p)).toBe(n);await pressUp(j,h);
  const paid=await snowSlot(p);expect(paid.save).toMatchObject({amulets:[QUIET],equipped:[],saveId:ROAD,coins:before.save.coins,flags:{[LENS_PAYOFF]:1}});expect(await netWrites(p)).toBe(n+1);
  await captureTrack(j,info,'217-touch-paid-read-record');await pressUp(j,h);expect(await netWrites(p)).toBe(n+1);expect(await netRaw(p)).toBe(paid.raw);
  await lensLeave(j,h);await h([],3);expect(await payoffRead(p)).toMatchObject({room:ROAD,...safeTrack});expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await p.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
 }finally{await c.close();}
});
test('217: ordinary old Cave samovar opens real amulet menu, equip and remove Quiet Water with correct slot budget',async({page},info)=>{
 const j=await oldChime(page,{room:'l_cave',saveId:'l_cave',visited:['l_cave',...birdHistory,CHIME,ROAD,END],flags:root.flags,amulets:[QUIET],equipped:[],slotsMax:2}),h=mirrorKeys(j);
 // This is an independently imported acquired amulet, not a claim journey.
 expect(await livePayoff(page)).toMatchObject({room:'l_cave',quiet:false,amulets:[QUIET],equipped:[]});await payoffFine(j,h,80.5,11);await pressUp(j,h);
 const menu=()=>page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play,m=p.modal as (AmuletView&{sp?:{sitting:boolean;saveId:string}})|null;return {name:m?.constructor.name??null,sitting:m?.sp?.sitting??false,saveId:p.save.saveId,sel:m?.sel,slots:p.save.slotsMax,quiet:p.quietWaterAir,equipped:[...p.save.equipped],owned:[...p.save.amulets]};});
 await page.waitForFunction(()=>((window as unknown as W).__game.scene as Play).modal?.constructor.name==='ChaykhanaMenu');await h([],12);expect(await menu()).toMatchObject({name:'ChaykhanaMenu',sitting:true,saveId:'l_cave'});
 await h(['Enter'],1);await h([],3);await page.waitForFunction(()=>((window as unknown as W).__game.scene as Play).modal?.constructor.name==='AmuletView');await h([],3);
 expect(await menu()).toMatchObject({name:'AmuletView',sel:0,slots:2,quiet:false,owned:[QUIET],equipped:[]});await captureTrack(j,info,'217-actual-old-samovar-quiet-water-unequipped');
 await h(['Enter'],1);await h([],3);expect(await menu()).toMatchObject({quiet:true,equipped:[QUIET],slots:2});await captureTrack(j,info,'217-actual-old-samovar-equipped');
 await h(['Enter'],1);await h([],3);expect(await menu()).toMatchObject({quiet:false,equipped:[],slots:2});await captureTrack(j,info,'217-actual-old-samovar-removed');
});

test('218: actual strict Road wall cold for independently revoked Swim, Double or Nahang, forged visit never counts',async({browser,baseURL},info)=>{
 for(const missing of ['swim','double','nahang'] as const){const c=await browser.newContext({baseURL,serviceWorkers:'block'});try{const p=await c.newPage();await watchNetWrites(p);const j=await mirrorBoot(p),h=mirrorKeys(j);await cacheMouth(j,h);
  await p.evaluate(({missing,cache})=>{const q=(window as unknown as W).__game.scene as Play;if(missing==='nahang'){q.save.bosses=q.save.bosses.filter(x=>x!=='nahang');q.save.flags['boss:nahang']='1' as unknown as number;}else q.save.abilities=q.save.abilities.filter(x=>x!==missing);q.save.visited.push(cache);},{missing,cache:CACHE});await h([],55);
  const s=await payoffRead(p,true);expect(s.gates).toContainEqual(expect.objectContaining({flag:'all:boss:nahang,ab:swim,ab:double',physical:true,closed:true,allowed:false}));expect(s.cacheKnown).toBeNull();expect(s.preview).not.toBe(CACHE);const raw=await netRaw(p),n=await netWrites(p);await h([L],85);await h([],12);expect(await payoffRead(p,true)).toMatchObject({room:ROAD,...safeTrack,cacheKnown:null});expect(await netRaw(p)).toBe(raw);expect(await netWrites(p)).toBe(n);await captureTrack(j,info,'218-actual-cold-'+missing);
 }finally{await c.close();}}
});
test('218: actual earned ordinary slot low-air claim, reload old Road and physically re-enter, no repeated payment',async({page},info)=>{
 await watchNetWrites(page);const j=await mirrorBoot(page),h=mirrorKeys(j);await cacheEnter(j,h);await cacheDive(j,h,true,false);const before=await snowSlot(page),n=await netWrites(page);await pressUp(j,h);const paid=await snowSlot(page);expect(paid.save).toMatchObject({saveId:ROAD,coins:before.save.coins+40,flags:{[CACHE_PAYOFF]:1,[CACHE_PASS]:1}});expect(await netWrites(page)).toBe(n+1);
 await cacheLeave(j,h);await h([],3);await j.boot();expect(await payoffRead(page)).toMatchObject({room:ROAD,saveId:ROAD,coins:paid.save.coins,flags:{[CACHE_PAYOFF]:1,[CACHE_PASS]:1}});const k=mirrorKeys(j);await cacheEnter(j,k);await cacheDryBypass(j,k);const raw=await netRaw(page),writes=await netWrites(page);await pressUp(j,k);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);expect(await payoffRead(page)).toMatchObject({room:CACHE,coins:paid.save.coins,flags:{[CACHE_PAYOFF]:1}});await captureTrack(j,info,'218-real-reload-return-record-no-pay');
});
