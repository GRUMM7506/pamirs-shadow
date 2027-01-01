import { quietPassages } from './quiet-passages';
import {expect,test,type TestInfo} from '@playwright/test';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {safeTrack,rawOpen,captureTrack,continuousTrackKeys,type TrackNative,type Stroke,netRaw,netWrites,watchNetWrites} from './fixtures/pamir-track-native';
import {sixFine} from './fixtures/pamir-track-six-native';
import {trackTenRead,snowSlot} from './fixtures/pamir-track-ten-native';
import {AIR,NEGATIVE,FRAME,HALL,LATCH,ENTRY,DISCOVER,OLDPASS,F,flags,airVisits,frameVisits,negativeBoot,negativeState,negativeRise,negativeLower,airMouth,airToNegative,negativeToAir,negativeToFrame,frameToNegative,negativeCatch,negativeCatchRise,negativeArm,negativeWalk,untilNegative,D,J,L,R,U} from './fixtures/under-negative-native';
quietPassages();
test.use({serviceWorkers:'block'});test.setTimeout(360_000);
const V='KeyV';
const gate=(f:readonly[number,number,number,number],flag:string,closed:boolean)=>expect.objectContaining({x:f[0],y:f[1],w:f[2],h:f[3],flag,closed,physical:closed,allowed:!closed});
async function puzzle(j:TrackNative,h:Stroke,info:TestInfo,tag:string,negatives=true){
 const shot=(name:string)=>captureTrack(j,info,'208-'+tag+'-'+name);
 await negativeRise(j,h);const raw=await netRaw(j.page),n=await netWrites(j.page);
 if(negatives){
  await h([V,U],1);await h([V],20);await h([],4);expect((await negativeState(j.page)).actor).toMatchObject({phase:'idle',earned:false,deck:{active:false}});
  await negativeArm(j,h);await h([V],1);await h([],5);let opening=(await negativeState(j.page)).actor;expect(opening).toMatchObject({phase:'miss',earned:false,deck:{active:false}});expect(opening!.progress).toBeLessThan(1);await shot('actual-miss-shutter-reopening');await h([],12);opening=(await negativeState(j.page)).actor;expect(opening).toMatchObject({phase:'miss',progress:1,earned:false,deck:{active:false}});await shot('actual-miss-shutter-reopened');
  await negativeArm(j,h);await untilNegative(j,h,[],s=>s.actor?.phase==='reverse',60);await shot('actual-reverse-drip-before-early-fall');
  await negativeCatch(j,h,'left');await shot('actual-early-catch');expect((await negativeState(j.page)).actor?.earned).toBe(false);await negativeCatchRise(j,h,'left');
  await negativeArm(j,h);await untilNegative(j,h,[],s=>s.actor?.phase==='active',100);await untilNegative(j,h,[],s=>s.actor?.phase==='miss',150);
  await negativeCatch(j,h,'left');await shot('actual-late-catch');await negativeCatchRise(j,h,'left');
  expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);
 }
 await negativeArm(j,h);await shot('actual-local-shutter-forward');await untilNegative(j,h,[],s=>s.actor?.phase==='reverse',70);await h([],12);await shot('actual-reverse-drip-local-shadow');
 await untilNegative(j,h,[],s=>s.actor?.phase==='active',70);await shot('actual-real-active-deck-from-bank');
 const landed=await negativeWalk(j,h,()=>shot('actual-hero-supported-by-real-negative-deck'));expect(landed).toMatchObject({room:NEGATIVE,f:11,...safeTrack,actor:{landingWitness:true,boardedWitness:true,reversedWitness:true,earned:false}});await shot('actual-real-supported-crossing-end');
 const before=await snowSlot(j.page),count=await netWrites(j.page);expect(before).toMatchObject({slot:0,disposable:false});expect(before.save.flags[DISCOVER]).toBeUndefined();
 await h([U],1);await h([],5);const saved=await snowSlot(j.page);expect(saved.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[DISCOVER]:1}});expect(saved.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(count+1);
 expect((await negativeState(j.page)).actor).toMatchObject({phase:'earned',earned:true});await shot('actual-earned-local-negative');
 await h([U],40);await h([],4);await h([U],1);await h([],4);expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(count+1);return saved;
}
test('208: actual old Air secret, local shutter and reverse drip, early/late safety, contiguous real deck support and immediate ordinary negative receipt with reload and Frame reciprocal',async({page},info)=>{
 await watchNetWrites(page);const j=await negativeBoot(page,AIR,{flags:{...flags,'map:under':1,'map:secrets':1}}),h=continuousTrackKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 expect(await negativeState(page)).toMatchObject({room:AIR,mapKnown:null,mapRoom:NEGATIVE,mapRoomSecret:true,abilities:['double']});
 await airMouth(j,h);expect(await negativeState(page)).toMatchObject({room:AIR,preview:null,mapKnown:null});await captureTrack(j,info,'208-actual-Air-unknown-secret-mouth');
 await airToNegative(j,h);expect(await negativeState(page)).toMatchObject({room:NEGATIVE,mapKnown:'visited',secret:true});const saved=await puzzle(j,h,info,'keyboard');
 await negativeToFrame(j,h);const s=await negativeState(page);expect(s).toMatchObject({room:FRAME,...safeTrack,flags:{[DISCOVER]:1},saveId:AIR,coins:saved.save.coins,collected:saved.save.collected,frescoes:saved.save.frescoes});expect(s.visits).not.toContain(HALL);expect(s.flags[OLDPASS]).toBeUndefined();await captureTrack(j,info,'208-actual-Frame-alternate-without-Hall');
 await frameToNegative(j,h);await negativeCatch(j,h,'right');await negativeCatchRise(j,h,'left');await negativeLower(j,h);await negativeToAir(j,h);expect(await negativeState(page)).toMatchObject({room:AIR,...safeTrack,flags:{[DISCOVER]:1}});
 expect(await j.boot()).toMatchObject({room:AIR,hp:5});await airMouth(j,h);await airToNegative(j,h);expect(await negativeState(page)).toMatchObject({room:NEGATIVE,flags:{[DISCOVER]:1}});await negativeRise(j,h);await negativeCatch(j,h,'left');await negativeCatchRise(j,h,'right');const raw=await netRaw(page),n=await netWrites(page);await h([U],1);await h([],10);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('208: trusted rotated touch true shutter, early/late catch, real reverse and deck support, immediate receipt and both actual reciprocal pathways',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await watchNetWrites(page);await auditTouches(page);const j=await negativeBoot(page,AIR,{abilities:['double','light']});await airMouth(j);await airToNegative(j);
 const touch=new FannTouch(page,await c.newCDPSession(page));let held=0;
 const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
  const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(V)?BIT.light:0);
  if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(V))await touch.button('light');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};
 const saved=await puzzle(j,h,info,'touch');await negativeToFrame(j,h);await frameToNegative(j,h);await negativeCatch(j,h,'right');await negativeCatchRise(j,h,'left');await negativeLower(j,h);await negativeToAir(j,h);await h([],3);
 expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await negativeState(page)).toMatchObject({room:AIR,...safeTrack,flags:{[DISCOVER]:1},coins:saved.save.coins,collected:saved.save.collected});
 }finally{await c.close();}
});
test('208: direct dry maintenance catch to far bank cannot grant receipt, no fake Frame visit or payment',async({page},info)=>{
 await watchNetWrites(page);const j=await negativeBoot(page),h=continuousTrackKeys(j);await airMouth(j,h);await airToNegative(j,h);await negativeRise(j,h);
 await negativeCatch(j,h,'left');await negativeCatchRise(j,h,'right');const raw=await netRaw(page),n=await netWrites(page);await h([U],1);await h([],20);
 expect(await negativeState(page)).toMatchObject({room:NEGATIVE,f:11,...safeTrack,actor:{phase:'idle',earned:false,boardedWitness:false,landingWitness:false}});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'208-actual-direct-maintenance-no-proof');
 await sixFine(j,56.5,11,h);await h([R],65);await h([],4);const s=await trackTenRead(page,[F.east],true);expect(s).toMatchObject({room:NEGATIVE,preview:null,...safeTrack});expect(s.gates).toContainEqual(gate(F.east,DISCOVER,true));
});
test('208: separate ordinary old lawful Air and original Frame archived roots, forged or missing intermediate invalid fallback and no writes',async({browser,baseURL})=>{
 for(const c of [
  {visited:[...airVisits,NEGATIVE],flags,abilities:['double'],want:NEGATIVE},
  {visited:airVisits,flags,abilities:['double'],want:AIR},
  {visited:[...airVisits,NEGATIVE],flags:{...flags,[LATCH]:'1' as unknown as number},abilities:['double'],want:AIR},
  {visited:[...airVisits,NEGATIVE],flags,abilities:[],want:AIR},
  {visited:[...frameVisits,NEGATIVE],flags:{...flags,[OLDPASS]:1,[DISCOVER]:1},abilities:['double'],want:NEGATIVE},
  {visited:[...frameVisits,NEGATIVE],flags:{...flags,[OLDPASS]:1,[DISCOVER]:'1' as unknown as number},abilities:['double'],want:FRAME},
  {visited:['k_root',FRAME,NEGATIVE],flags:{...flags,[DISCOVER]:1},abilities:['double'],want:null},
 ]){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await negativeBoot(page,NEGATIVE,{visited:c.visited,flags:c.flags,abilities:c.abilities as import('../src/game/save').SaveData['abilities']});const s=await negativeState(page);if(c.want)expect(s).toMatchObject({room:c.want,...safeTrack});else expect(s.room).not.toBe(NEGATIVE);const raw=await netRaw(page);await j.boot();expect(await trackTenRead(page)).toMatchObject({room:s.room,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await ctx.close();}}
});
test('208: actual Air and Negative gates independently need owned Double and strict old latch, Star counterfeit and malformed flag denied',async({page},info)=>{
 const j=await negativeBoot(page,AIR,{flags:{...flags,'ab:double':1}},true),h=continuousTrackKeys(j);await airMouth(j,h);
 const set=(which:'double'|'latch',v:number|string|boolean)=>page.evaluate(({which,v,LATCH})=>{const p=(window as unknown as FannWindow).__game.scene as Play;if(which==='double')p.save.abilities=v?['double']:[];else p.save.flags[LATCH]=v as number;},{which,v,LATCH});
 const cold=async(room:string,face:readonly[number,number,number,number],dir:string,retreat:number,f:number)=>{
  for(const [which,v] of [['double',0],['latch','1'],['latch',true],['latch',0]] as const){await set(which,v);await h([],10);await h([dir],70);await h([],4);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,ENTRY,true));expect(s.tiles).toEqual([rawOpen(face)]);await captureTrack(j,info,'208-actual-cold-'+room+'-'+which+'-'+String(v));await sixFine(j,retreat,f,h);await set(which,1);await h([],15);}
 };
 await cold(AIR,F.air,R,116.5,11);await airToNegative(j,h);await sixFine(j,3.5,28,h);
 await cold(NEGATIVE,F.west,L,5.5,28);await negativeToAir(j,h);expect((await negativeState(page)).flags[DISCOVER]).toBeUndefined();
});
test('208: original lawful Frame Continue independent root, historical numeric1 separate live pair no-kit both directions, malformed receipt blocked',async({page},info)=>{
 const j=await negativeBoot(page,FRAME,{flags:{...flags,[OLDPASS]:1,[DISCOVER]:1},visited:[...frameVisits,NEGATIVE]}),h=continuousTrackKeys(j);
 expect(await negativeState(page)).toMatchObject({room:FRAME,...safeTrack});
 // Diagnostic isolation only after a lawful old Frame Continue; live pair itself has no ability gate.
 await page.evaluate(()=>{((window as unknown as FannWindow).__game.scene as Play).save.abilities=[];});
 const set=(v:number|string|boolean)=>page.evaluate(({DISCOVER,v})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=v as number;},{DISCOVER,v});
 const cold=async(room:string,face:readonly[number,number,number,number],dir:string,retreat:number)=>{
  for(const v of [true,2,'1',-1,0]){await set(v);await h([],10);await h([dir],70);await h([],4);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,DISCOVER,true));expect(s.tiles).toEqual([rawOpen(face)]);await sixFine(j,retreat,11,h);}
  await set(1);await h([],15);
 };
 await sixFine(j,33.5,11,h);await cold(FRAME,F.frame,L,40.5);await frameToNegative(j,h);await sixFine(j,56.5,11,h);await cold(NEGATIVE,F.east,R,55.5);
 await negativeToFrame(j,h);expect(await negativeState(page)).toMatchObject({room:FRAME,abilities:[],...safeTrack});await captureTrack(j,info,'208-actual-independent-old-Frame-no-kit');
});
test('208: four actual horizontal gate body overlaps revoke, clear and close before restore reciprocal without pinching',async({page},info)=>{
 const j=await negativeBoot(page,AIR,{flags:{...flags,[DISCOVER]:1}}),h=continuousTrackKeys(j);
 const alter=(flag:string,warm:boolean)=>page.evaluate(({flag,warm,ENTRY,DISCOVER})=>{const p=(window as unknown as FannWindow).__game.scene as Play;if(flag===ENTRY)p.save.abilities=warm?['double']:[];else p.save.flags[DISCOVER]=warm?1:'1' as unknown as number;},{flag,warm,ENTRY,DISCOVER});
 const cross=async(room:string,face:readonly[number,number,number,number],flag:string,dir:string,retreat:number,f:number)=>{
  let s=await trackTenRead(page);for(let t=0;t<65&&!s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps);t++){await h([dir],1);s=await trackTenRead(page);}
  expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:true}));
  await alter(flag,false);await h([dir],1);s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:false}));await captureTrack(j,info,'208-actual-overlap-'+room+'-'+face[0]);
  await sixFine(j,retreat,f,h);await h([],8);expect((await trackTenRead(page)).gates).toContainEqual(gate(face,flag,true));await alter(flag,true);await h([],45);
 };
 await airMouth(j,h);await cross(AIR,F.air,ENTRY,R,116.5,11);await airToNegative(j,h);
 await sixFine(j,3.5,28,h);await cross(NEGATIVE,F.west,ENTRY,L,5.5,28);await negativeToAir(j,h);await airMouth(j,h);await airToNegative(j,h);
 await negativeRise(j,h);await negativeCatch(j,h,'left');await negativeCatchRise(j,h,'right');await sixFine(j,56.5,11,h);await cross(NEGATIVE,F.east,DISCOVER,R,55.5,11);await negativeToFrame(j,h);
 await sixFine(j,33.5,11,h);await cross(FRAME,F.frame,DISCOVER,L,40.5,11);await frameToNegative(j,h);await negativeCatch(j,h,'right');await negativeCatchRise(j,h,'left');await negativeLower(j,h);await negativeToAir(j,h);
 expect(await negativeState(page)).toMatchObject({room:AIR,...safeTrack,flags:{[DISCOVER]:1},abilities:['double']});
});
test('208: actual Star ambient light is not a local shutter substitute; no owned Light needed and genuine support still required',async({page},info)=>{
 await watchNetWrites(page);const j=await negativeBoot(page,AIR,{},true),h=continuousTrackKeys(j);await airMouth(j,h);await airToNegative(j,h);
 expect(await negativeState(page)).toMatchObject({star:true,lighting:true,hasLight:false,abilities:['double']});const saved=await puzzle(j,h,info,'star',false);
 expect(saved.save.abilities).toEqual(['double']);expect(saved.save.flags[DISCOVER]).toBe(1);
});
test('208: malformed live ability string cannot masquerade as owned Double at either real secret Air face',async({page},info)=>{
 const j=await negativeBoot(page,AIR),h=continuousTrackKeys(j);
 // Isolated live corruption diagnostic after legitimate old Continue; real input still drives both faces.
 const set=(warm:boolean)=>page.evaluate(warm=>{const p=(window as unknown as FannWindow).__game.scene as Play;p.save.abilities=warm?['double']:'double' as unknown as typeof p.save.abilities;},warm);
 const cold=async(room:string,face:readonly[number,number,number,number],dir:string,retreat:number,f:number)=>{
  await set(false);await h([],12);await h([dir],70);await h([],4);
  expect(await page.evaluate(()=>typeof ((window as unknown as FannWindow).__game.scene as Play).save.abilities)).toBe('string');
  const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,ENTRY,true));expect(s.tiles).toEqual([rawOpen(face)]);
  await captureTrack(j,info,'208-actual-cold-malformed-ability-string-'+room);await sixFine(j,retreat,f,h);await set(true);await h([],15);
 };
 await airMouth(j,h);await cold(AIR,F.air,R,116.5,11);await airToNegative(j,h);await sixFine(j,3.5,28,h);await cold(NEGATIVE,F.west,L,5.5,28);await negativeToAir(j,h);
 expect(await negativeState(page)).toMatchObject({room:AIR,...safeTrack,abilities:['double']});expect((await negativeState(page)).flags[DISCOVER]).toBeUndefined();
});
