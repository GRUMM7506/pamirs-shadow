import {expect,test,type TestInfo} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {auditTouches,type FannWindow} from './fann-input';
import {captureTrack,netRaw,netWrites,watchNetWrites,safeTrack,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {snowSlot} from './fixtures/pamir-track-ten-native';
import {mirrorBoot,mirrorKeys,oldChime,birdHistory,CHIME,net,west,sixFine,pressUp,touchStroke,T} from './fixtures/rim-mirror-road-native';
import {ROAD,END,CACHE,RECEIPT,LENS_PAYOFF,CACHE_PAYOFF,CACHE_PASS,QUIET,D,L,R,J,livePayoff,payoffRead,payoffFine,untilPayoff,lensMouth,lensEnter,lensControl,lensLeap,lensRecover,lensLeave,cacheMouth,cacheEnter,cacheDive,cacheLeave,cacheDryBypass} from './fixtures/rim-mirror-payoff-native';
type W=Window&{__game:Game};
test.use({serviceWorkers:'block'});test.setTimeout(480_000);
const shot=(j:TrackNative,i:TestInfo,n:string)=>captureTrack(j,i,n);
const oldCheckpoint={saveId:ROAD,visited:['l_cave',...birdHistory,CHIME,ROAD],flags:{[net]:1,[west]:1}};
const oldReceipt={...oldCheckpoint,flags:{...oldCheckpoint.flags,[RECEIPT]:1}};
const lensGate=(closed:boolean)=>expect.objectContaining({flag:RECEIPT,x:43,y:0,w:4,h:1,physical:closed,closed,allowed:!closed});
const cacheGate=(closed:boolean)=>expect.objectContaining({flag:'all:boss:nahang,ab:swim,ab:double',x:0,y:6,w:1,h:5,physical:closed,closed,allowed:!closed});
async function low(j:TrackNative){await j.page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});}
async function lensClaim(j:TrackNative,h:Stroke,info:TestInfo,preview=false){const before=await snowSlot(j.page),n=await netWrites(j.page);
 expect((await payoffRead(j.page)).lens).toMatchObject({phase:'landed',doubleWitness:true,earned:false});await shot(j,info,'217-actual-supported-ledge-before-claim');
 await pressUp(j,h);const after=await snowSlot(j.page);expect((await livePayoff(j.page)).lens?.earned).toBe(true);
 if(preview){expect(after.raw).toBe(before.raw);expect(await netWrites(j.page)).toBe(n);expect(after.save.flags[LENS_PAYOFF]).toBeUndefined();expect(after.save.amulets).toEqual(before.save.amulets);}
 else{expect(after.json).toMatchObject({amulets:[QUIET],equipped:[],coins:before.save.coins,saveId:before.save.saveId,flags:{[LENS_PAYOFF]:1}});expect(after.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(n+1);await pressUp(j,h);expect(await netRaw(j.page)).toBe(after.raw);expect(await netWrites(j.page)).toBe(n+1);}
 await shot(j,info,'217-genuine-local-charm-result');return after;
}
async function cacheClaim(j:TrackNative,h:Stroke,info:TestInfo){const before=await snowSlot(j.page),n=await netWrites(j.page);expect((await payoffRead(j.page)).cache).toMatchObject({phase:'landed',refillWitness:true,earned:false});await shot(j,info,'218-actual-dry-maker-board-before-read');
 await pressUp(j,h);const after=await snowSlot(j.page);expect(after.json).toMatchObject({coins:before.save.coins+40,saveId:before.save.saveId,flags:{[CACHE_PAYOFF]:1,[CACHE_PASS]:1}});
 expect(after.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(n+1);expect((await livePayoff(j.page)).cache?.earned).toBe(true);
 await shot(j,info,'218-real-maker-board-once-plus-forty');await pressUp(j,h);expect(await netWrites(j.page)).toBe(n+1);expect(await netRaw(j.page)).toBe(after.raw);return after;
}
test('217: previous real Road receipt, genuine whole-body U-turn and fresh owned Double, one unequipped Quiet Water; old checkpoint and free return',async({page},info)=>{
 await watchNetWrites(page);const j=await mirrorBoot(page,oldReceipt),h=mirrorKeys(j);await low(j);
 expect((await payoffRead(page)).gates).toContainEqual(lensGate(false));await lensEnter(j,h);expect(await payoffRead(page)).toMatchObject({room:END,f:13,...safeTrack,saveId:ROAD,amulets:[],equipped:[]});
 const n=await netWrites(page),raw=await netRaw(page);await lensLeap(j,h,'good',name=>shot(j,info,'217-'+name));expect(await netWrites(page)).toBe(n);expect(await netRaw(page)).toBe(raw);
 const saved=await lensClaim(j,h,info);expect(saved.save.amulets).toEqual([QUIET]);expect(saved.save.equipped).toEqual([]);
 // Diagnostic revoke only after genuine acquisition to verify unconditional outward gate.
 await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.abilities=[];delete p.save.flags['design:rim_mirror_approach'];});
 await lensLeave(j,h);expect(await payoffRead(page)).toMatchObject({room:ROAD,f:15,...safeTrack,abilities:[],amulets:[QUIET],equipped:[],saveId:ROAD});
 expect((await payoffRead(page)).gates).toContainEqual(lensGate(true));
});
test('217: cold prior receipt physically seals roof, true early failed Double and ordinary safe retry; no premature claim',async({browser,baseURL},info)=>{
 for(const cold of [true,false]){const c=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await c.newPage();await watchNetWrites(page);const j=await mirrorBoot(page,cold?oldCheckpoint:oldReceipt),h=mirrorKeys(j);
  if(cold){await lensMouth(j,h);expect((await payoffRead(page)).gates).toContainEqual(lensGate(true));await h([J],32);await h([],35);expect(await payoffRead(page)).toMatchObject({room:ROAD,hp:5,clip:false,amulets:[]});await shot(j,info,'217-real-closed-roof-no-receipt');continue;}
  await lensEnter(j,h);const raw=await netRaw(page),n=await netWrites(page);const miss=await lensLeap(j,h,'early');expect(miss).toMatchObject({f:16,ground:true,hp:5,lens:{earned:false}});await shot(j,info,'217-early-double-real-lower-catch');await pressUp(j,h);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
  await lensRecover(j,h);const late=await lensLeap(j,h,'late');expect(late).toMatchObject({f:13,ground:true,hp:5,lens:{earned:false}});await shot(j,info,'217-late-double-real-safe-return');expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await lensLeap(j,h,'good');await lensClaim(j,h,info);
 }finally{await c.close();}}
});
test('217: genuine disposable Lens preview performs physical U-turn but no durable item or receipt',async({page},info)=>{
 await watchNetWrites(page);const j=await oldChime(page),raw=await netRaw(page);await page.goto('/?world=expedition&hd=1&room='+END+'&ab=double,swim');await page.waitForFunction(()=>!!(window as unknown as W).__game);await j.drive([],20);expect(await snowSlot(page)).toMatchObject({slot:-1,disposable:true});
 // Initialize only the prior room prerequisite in disposable preview; actual Lens proof is not seeded.
 await page.evaluate(()=>{const p=(window as unknown as W).__game.scene as Play;p.save.flags['design:rim_mirror_approach']=1;});
 const h=mirrorKeys(j);await lensControl(j,h);await lensLeap(j,h,'good');await lensClaim(j,h,info,true);expect(await netRaw(page)).toBe(raw);
});
test('217: actual same submerged input costs 600 plain/owned-off/forged vs 800 equipped, old checkpoint unchanged',async({browser,baseURL})=>{
 for(const [owned,equipped,want] of [[false,false,600],[true,false,600],[false,true,600],[true,true,800]] as const){const c=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await c.newPage();const extra:Partial<SaveData>={...oldReceipt,amulets:owned?[QUIET]:[],equipped:equipped?[QUIET]:[]};const j=await mirrorBoot(page,extra),h=mirrorKeys(j);await sixFine(j,19.5,25,h);
  expect(await livePayoff(page)).toMatchObject({quiet:owned&&equipped,air:600});let ticks=0,s=await livePayoff(page);
  const step=async(keys:string[])=>{await h(keys,1);s=await livePayoff(page);if(s.wet&&!s.headClear)ticks++;};
  for(let t=0;t<100&&s.x<=22;t++)await step([R]);expect(s.x).toBeGreaterThan(22);
  for(let t=0;t<100&&s.y<=27;t++)await step([D]);expect(s.y).toBeGreaterThan(27);
  for(let t=0;t<220&&s.x<33.9;t++)await step([R,D]);expect(s.x).toBeGreaterThanOrEqual(33.9);
  // Game's own update loop advances under still-held trusted physical Down.
  await page.keyboard.up(R);await page.keyboard.down(D);
  const result=await page.evaluate(({water})=>{const g=(window as unknown as W).__game,p=g.scene as Play;let count=0;const hp=p.hp;
   for(let i=0;i<1000&&p.hp===hp;i++){g.update();if(p.player.inWater&&p.map.at(p.player.cx,p.player.y+2)===water)count++;}
   return {count,hp:p.hp,saveId:p.save.saveId,room:p.def.id,deaths:p.save.deaths};
  },{water:T.WATER});await h([],1);
  expect(result).toMatchObject({hp:4,room:ROAD,saveId:ROAD,deaths:0});expect(ticks+result.count).toBe(want);console.log('Actual same-motion head-wet ticks',owned,equipped,ticks+result.count);
 }finally{await c.close();}}
});
test('218: hidden actual old Road crossing, real opposed current and head-clear +6 low-air pocket, surface jump, genuine +40 once and dry no-kit return',async({page},info)=>{
 await watchNetWrites(page);const j=await mirrorBoot(page,oldCheckpoint),h=mirrorKeys(j);await low(j);let s=await payoffRead(page,true);
 expect(s.cacheKnown).toBeNull();expect(s.visits).not.toContain(CACHE);expect(s.cacheMarkers).toBe(0);await cacheMouth(j,h);
 s=await payoffRead(page,true);expect(s.gates).toContainEqual(cacheGate(false));expect(s.cacheKnown).toBeNull();expect(s.preview).not.toBe(CACHE);await shot(j,info,'218-hidden-seam-no-preview-before-crossing');
 await untilPayoff(j,h,[L],v=>v.room===CACHE,120);await untilPayoff(j,h,[],v=>v.ground&&v.f===28,90);await payoffFine(j,h,45.5,28);
 s=await payoffRead(page);expect(s).toMatchObject({room:CACHE,...safeTrack,flags:{[CACHE_PASS]:1},saveId:ROAD});expect(s.visits).toContain(CACHE);
 const raw=await netRaw(page),n=await netWrites(page);await cacheDive(j,h,true,true,name=>shot(j,info,'218-'+name));s=await payoffRead(page);expect(s).toMatchObject({air:600,cache:{phase:'landed',refillWitness:true,earned:false}});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 const saved=await cacheClaim(j,h,info);await page.evaluate(()=>{((window as unknown as W).__game.scene as Play).save.abilities=[];});
 await cacheLeave(j,h);expect(await payoffRead(page)).toMatchObject({room:ROAD,...safeTrack,abilities:[],coins:saved.save.coins,flags:{[CACHE_PAYOFF]:1}});expect((await payoffRead(page)).gates).toContainEqual(cacheGate(true));
});
test('218: actual wrong-phase swim and ordinary dry upper bypass cannot mint maker mark at the same dry bank',async({page},info)=>{
 await watchNetWrites(page);const j=await mirrorBoot(page),h=mirrorKeys(j);await cacheEnter(j,h);const raw=await netRaw(page),n=await netWrites(page);await cacheDive(j,h,false);
 let s=await payoffRead(page);expect(s).toMatchObject({room:CACHE,...safeTrack,cache:{earned:false,refillWitness:false}});await pressUp(j,h);expect(await netWrites(page)).toBe(n);expect(await netRaw(page)).toBe(raw);await shot(j,info,'218-actual-wrong-current-same-bank-no-claim');
 await cacheLeave(j,h);expect(await payoffRead(page)).toMatchObject({room:ROAD,...safeTrack});await untilPayoff(j,h,[L],v=>v.room===CACHE,100);await untilPayoff(j,h,[],v=>v.ground&&v.f===28,90);
 const before=await netRaw(page),writes=await netWrites(page);await cacheDryBypass(j,h);await pressUp(j,h);s=await payoffRead(page);expect(s).toMatchObject({room:CACHE,...safeTrack,cache:{earned:false,refillWitness:false}});expect(s.flags[CACHE_PAYOFF]).toBeUndefined();expect(await netWrites(page)).toBe(writes);expect(await netRaw(page)).toBe(before);await shot(j,info,'218-dry-bypass-no-maker-reward');
});
test('218: actual trusted rotated touch, native opposed swim and dry reward, physical free reciprocal without keyboard',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});try{
  const page=await c.newPage();await watchNetWrites(page);await auditTouches(page);const j=await mirrorBoot(page),keyboard=mirrorKeys(j);await sixFine(j,19.5,25,keyboard);await keyboard([],3);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit(),h=await touchStroke(j,c);
  await cacheEnter(j,h);await cacheDive(j,h,true,false,name=>shot(j,info,'218-portrait-'+name));const s=await cacheClaim(j,h,info);await cacheLeave(j,h);await h([],3);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await payoffRead(page)).toMatchObject({room:ROAD,...safeTrack,coins:s.save.coins,flags:{[CACHE_PAYOFF]:1}});
 }finally{await c.close();}
});
