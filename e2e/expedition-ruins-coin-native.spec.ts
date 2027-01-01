import { quietPassages } from './quiet-passages';
import {expect,test,type TestInfo} from '@playwright/test';
import type {Play} from '../src/game/play';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BIT} from '../src/engine/input';
import {safeTrack,rawOpen,captureTrack,continuousTrackKeys,type TrackNative,type Stroke,netRaw,netWrites,watchNetWrites} from './fixtures/pamir-track-native';
import {sixFine} from './fixtures/pamir-track-six-native';
import {trackTenRead,snowSlot,untilTen} from './fixtures/pamir-track-ten-native';
import {PIVOT,COIN,SCALE,DISCOVER,ENTRY,F,four,flags,visits,coinBoot,coinState,pivotRise,pivotToCoin,coinToPivot,coinWest,coinToScale,scaleToCoin,coinEast,coinRetry,coinMeasures,coinLift,scaleFlags,scaleVisits,coinDrop,settle,scaleBoard,scaleDisembark,coinLedgeToWest,L,R,U,D,J} from './fixtures/ruins-coin-native';
quietPassages();
test.use({serviceWorkers:'block'});test.setTimeout(360_000);
const gate=(f:readonly[number,number,number,number],flag:string,closed:boolean)=>expect.objectContaining({x:f[0],y:f[1],w:f[2],h:f[3],flag,closed,physical:closed,allowed:!closed});
test('206: genuine ordinary historical Pivot, each mandatory key physically cold, actual hidden Coin and reciprocal with no kit, no disclosure',async({page},info)=>{
 await watchNetWrites(page);const j=await coinBoot(page,PIVOT,{flags:{...flags,'map:ruins':1}}),h=continuousTrackKeys(j);
 expect(await coinState(page)).toMatchObject({room:PIVOT,f:28,...safeTrack,abilities:[],flags:{'map:ruins':1}});
 await pivotRise(j,h);await sixFine(j,3.5,11,h);
 const set=(key:string,value:number|string)=>page.evaluate(({key,value})=>{const p=(window as unknown as FannWindow).__game.scene as Play;p.save.flags[key]=value as number;},{key,value});
 for(const key of four){
  await set(key,'1');await h([],10);await h([L],55);await h([],5);
  const s=await trackTenRead(page,[F.pivot],true);expect(s).toMatchObject({room:PIVOT,f:11,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.pivot,ENTRY,true));expect(s.tiles).toEqual([rawOpen(F.pivot)]);
  expect(await coinState(page)).toMatchObject({mapKnown:null,mapRoom:COIN,mapRoomSecret:true});await sixFine(j,3.5,11,h);await set(key,1);await h([],10);
 }
 await captureTrack(j,info,'206-actual-Pivot-mouth-no-secret-preview');
 await pivotToCoin(j,h);expect(await coinState(page)).toMatchObject({room:COIN,...safeTrack,mapKnown:'visited',mapRoom:COIN,mapRoomSecret:true,secret:true,actor:{phase:'idle',earned:false}});
 await sixFine(j,56.5,28,h);
 for(const key of four){await set(key,'1');await h([],10);await h([R],55);await h([],4);const s=await trackTenRead(page,[F.east],true);expect(s).toMatchObject({room:COIN,f:28,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.east,ENTRY,true));await sixFine(j,56.5,28,h);await set(key,1);await h([],10);}
 await coinToPivot(j,h);await pivotToCoin(j,h);await coinWest(j,h);await sixFine(j,3.5,11,h);
 for(const value of [true,2,'1',-1,0]){await page.evaluate(({DISCOVER,value})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=value as number;},{DISCOVER,value});await h([],8);await h([L],55);await h([],4);const s=await trackTenRead(page,[F.west],true);expect(s).toMatchObject({room:COIN,f:11,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.west,DISCOVER,true));await sixFine(j,3.5,11,h);}
 await page.evaluate(()=>{delete ((window as unknown as FannWindow).__game.scene as Play).save.flags['design:discover_r_coin'];});
 await coinEast(j,h);await coinToPivot(j,h);
 expect(await coinState(page)).toMatchObject({room:PIVOT,flags:{...flags},pin:1});expect(await netRaw(page)).not.toContain(DISCOVER);
});
test('206: actual independently rooted old Coin archive and missing/forged requirements fall back safely',async({browser,baseURL})=>{
 for(const c of [
  {visited:[...visits,COIN],flags,want:COIN},
  {visited:visits,flags,want:PIVOT},
  {visited:[...visits,COIN],flags:{...flags,[four[0]]:'1' as unknown as number},want:PIVOT},
  {visited:[...visits,COIN],flags:{...flags,[four[1]]:0},want:PIVOT},
  {visited:[...visits,COIN],flags:{...flags,[four[2]]:0},want:null},
  {visited:[...visits,COIN],flags:{...flags,[four[3]]:0},want:null},
  {visited:['l_cave',COIN],flags,want:null},
 ]){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await coinBoot(page,COIN,{visited:c.visited,flags:c.flags});const s=await coinState(page);if(c.want)expect(s).toMatchObject({room:c.want,...safeTrack});else expect(s.room).not.toBe(COIN);const raw=await netRaw(page);await j.boot();expect(await trackTenRead(page)).toMatchObject({room:s.room,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await ctx.close();}}
});
test('206: genuine historical discovery opens separate Scale pair both directions, ordinary zero-kit return',async({page},info)=>{
 const j=await coinBoot(page,PIVOT,{flags:{...flags,[DISCOVER]:1}}),h=continuousTrackKeys(j);
 await pivotRise(j,h);await pivotToCoin(j,h);await coinWest(j,h);await coinToScale(j,h);
 expect(await coinState(page)).toMatchObject({room:SCALE,...safeTrack,abilities:[],flags:{[DISCOVER]:1}});
 await captureTrack(j,info,'206-actual-Scale-middle-bay-dry-arrival');
 const set=(value:number|string)=>page.evaluate(({DISCOVER,value})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=value as number;},{DISCOVER,value});
 await sixFine(j,26.5,113,h);await set('1');await h([],8);await h([R],55);await h([],3);
 const s=await trackTenRead(page,[F.scale],true);expect(s).toMatchObject({room:SCALE,f:113,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.scale,DISCOVER,true));expect(s.tiles).toEqual([rawOpen(F.scale)]);
 await sixFine(j,25.5,113,h);await set(1);await h([],10);await scaleToCoin(j,h);await coinEast(j,h);await coinToPivot(j,h);
 expect(await coinState(page)).toMatchObject({room:PIVOT,...safeTrack,abilities:[],flags:{[DISCOVER]:1}});
});

async function puzzle(j:TrackNative,h:Stroke,info:TestInfo,negative:boolean,tag:string){
 const shot=(name:string)=>captureTrack(j,info,'206-'+tag+'-'+name);
 const raw0=await netRaw(j.page),n0=await netWrites(j.page);
 if(negative){
  await sixFine(j,32.5,28,h);await h([U],1);await h([],4);expect((await coinState(j.page)).actor).toMatchObject({phase:'idle',checked:[false,false],loaded:false});
  await sixFine(j,39.5,28,h);await h([U],1);await h([],4);await sixFine(j,32.5,28,h);await h([U],1);await h([],4);
  expect((await coinState(j.page)).actor).toMatchObject({phase:'idle',checked:[true,false],loaded:false});
 }
 await coinMeasures(j,h);await shot('actual-held-weight-before-ride');
 if(negative){
  await coinLift(j,h,'early');await shot('actual-early-rising-catch');await coinRetry(j,h);
  await coinLift(j,h,'late');await shot('actual-late-descending-catch');await coinRetry(j,h);
  expect(await netRaw(j.page)).toBe(raw0);expect(await netWrites(j.page)).toBe(n0);
 }
 await coinLift(j,h,'exact',()=>shot('actual-white-aligned-moving-cage'));await shot('actual-supported-white-mark-landing');
 const before=await snowSlot(j.page),n=await netWrites(j.page);expect(before).toMatchObject({slot:0,disposable:false});expect(before.save.flags[DISCOVER]).toBeUndefined();
 await h([U],1);await h([],5);const saved=await snowSlot(j.page);
 expect(saved.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[DISCOVER]:1}});expect(saved.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(n+1);
 expect((await coinState(j.page)).actor).toMatchObject({phase:'earned',earned:true});await shot('actual-earned-local-stop');
 await h([U],35);await h([],4);await h([U],1);await h([],4);expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(n+1);
 return saved;
}
test('206: real ordinary keyboard two measures and actual loaded native lift, early and late misses retain weight, exact alignment jump and immediate numeric receipt',async({page},info)=>{
 await watchNetWrites(page);const j=await coinBoot(page),h=continuousTrackKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 await pivotRise(j,h);await pivotToCoin(j,h);const saved=await puzzle(j,h,info,true,'keyboard');
 // Continue reload before any zone cross: genuine old checkpoint persisted and same route still works.
 expect(await j.boot()).toMatchObject({room:PIVOT,hp:5});await pivotRise(j,h);await pivotToCoin(j,h);
 expect(await coinState(page)).toMatchObject({room:COIN,actor:{cagePhase:'docked',loaded:true},flags:{[DISCOVER]:1}});expect(await netRaw(page)).toBe(saved.raw);
 await coinWest(j,h);await coinToScale(j,h);await scaleToCoin(j,h);await coinEast(j,h);await coinToPivot(j,h);
 const after=await coinState(page);expect(after).toMatchObject({room:PIVOT,...safeTrack,flags:{[DISCOVER]:1},abilities:[],coins:saved.save.coins,collected:saved.save.collected});
});
test('206: trusted rotated touch actual native two measures, lifted weight and white-mark fresh jump, instant ordinary receipt and reciprocal',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await watchNetWrites(page);await auditTouches(page);const j=await coinBoot(page);await pivotRise(j);await pivotToCoin(j);
 const touch=new FannTouch(page,await c.newCDPSession(page));let held=0;
 const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
  const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
  if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};
 const saved=await puzzle(j,h,info,true,'touch');await h([],3);expect(await netRaw(page)).toBe(saved.raw);await coinLedgeToWest(j,h);await coinToScale(j,h);await scaleToCoin(j,h);await coinEast(j,h);await coinToPivot(j,h);await h([],3);
 expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await coinState(page)).toMatchObject({room:PIVOT,...safeTrack,flags:{[DISCOVER]:1},coins:saved.save.coins,collected:saved.save.collected});
 }finally{await c.close();}
});
test('206: valid independently rooted old Scale archive with numeric discovery, malformed or missing Scale root cannot unlock Coin',async({browser,baseURL})=>{
 for(const c of [
  {visited:[...scaleVisits,COIN],flags:{...scaleFlags,[DISCOVER]:1},want:COIN},
  {visited:[...scaleVisits,COIN],flags:{...scaleFlags,[DISCOVER]:'1' as unknown as number},want:SCALE},
  {visited:scaleVisits,flags:{...scaleFlags,[DISCOVER]:1},want:SCALE},
  {visited:['l_cave',COIN],flags:{...scaleFlags,[DISCOVER]:1},want:null},
 ]){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await coinBoot(page,COIN,{visited:c.visited,flags:c.flags,abilities:['swim','double']});const s=await coinState(page);if(c.want)expect(s).toMatchObject({room:c.want,...safeTrack});else expect(s.room).not.toBe(COIN);const raw=await netRaw(page);await j.boot();expect(await trackTenRead(page)).toMatchObject({room:s.room,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await ctx.close();}}
});
test('206: direct ordinary white ledge through dry maintenance shaft does not unlock or award',async({page},info)=>{
 await watchNetWrites(page);const j=await coinBoot(page),h=continuousTrackKeys(j);
 await pivotRise(j,h);await pivotToCoin(j,h);await coinWest(j,h);await coinDrop(j,h,14);await coinDrop(j,h,17);
 await untilTen(j,[R],s=>s.x>=10.5,100,h,1);await settle(j,h,18);await sixFine(j,10.5,18,h);
 const raw=await netRaw(page),n=await netWrites(page);await h([U],1);await h([],20);
 expect(await coinState(page)).toMatchObject({room:COIN,...safeTrack,actor:{phase:'idle',checked:[false,false],loaded:false,earned:false}});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'206-actual-direct-white-ledge-denied');
});
test('206: genuine four directional anti-pinch body overlaps, revoke before actual seam, close after clearing, restore and reciprocal',async({page},info)=>{
 const j=await coinBoot(page,PIVOT,{flags:{...flags,[DISCOVER]:1}}),h=continuousTrackKeys(j);
 const alter=(key:string,val:number|string)=>page.evaluate(({key,val})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[key]=val as number;},{key,val});
 const cross=async(room:string,face:readonly[number,number,number,number],flag:string,key:string,dir:string,retreat:number,f:number)=>{
  let s=await trackTenRead(page);for(let t=0;t<65&&!s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps);t++){await h([dir],1);s=await trackTenRead(page);}
  expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:true}));
  await alter(key,'1');await h([dir],1);s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'206-real-overlap-'+room+'-'+face[0]);await sixFine(j,retreat,f,h);await h([],8);expect((await trackTenRead(page)).gates).toContainEqual(gate(face,flag,true));await alter(key,1);await h([],45);
 };
 await pivotRise(j,h);await sixFine(j,3.5,11,h);await cross(PIVOT,F.pivot,ENTRY,four[0],L,7.5,11);await pivotToCoin(j,h);
 await sixFine(j,56.5,28,h);await cross(COIN,F.east,ENTRY,four[3],R,54.5,28);await coinToPivot(j,h);await pivotToCoin(j,h);
 await coinWest(j,h);await sixFine(j,3.5,11,h);await cross(COIN,F.west,DISCOVER,DISCOVER,L,5.5,11);await coinToScale(j,h);
 await sixFine(j,26.5,113,h);await cross(SCALE,F.scale,DISCOVER,DISCOVER,R,25.5,113);await scaleToCoin(j,h);await coinEast(j,h);await coinToPivot(j,h);
 expect(await coinState(page)).toMatchObject({room:PIVOT,...safeTrack,flags:{...flags,[DISCOVER]:1}});
});
test('206: actual new Scale middle bay boards previous native moving cage upward and downward, both original landings and return',async({page},info)=>{
 test.setTimeout(420_000);
 const j=await coinBoot(page,PIVOT,{flags:{...flags,[DISCOVER]:1}}),h=continuousTrackKeys(j);
 await pivotRise(j,h);await pivotToCoin(j,h);await coinWest(j,h);await coinToScale(j,h);
 const top=await scaleBoard(j,h,'up');expect(top).toMatchObject({deck:75,riding:true,hp:5,deaths:0});await captureTrack(j,info,'206-actual-original-cage-upper-landing');
 await scaleDisembark(j,h,'down');await captureTrack(j,info,'206-actual-middle-bay-return-descending');
 const bottom=await scaleBoard(j,h,'down');expect(bottom).toMatchObject({deck:158,riding:true,hp:5,deaths:0});await captureTrack(j,info,'206-actual-original-cage-lower-landing');
 await scaleDisembark(j,h,'up');await captureTrack(j,info,'206-actual-middle-bay-return-ascending');
 await scaleToCoin(j,h);expect(await coinState(page)).toMatchObject({room:COIN,...safeTrack,abilities:[],flags:{[DISCOVER]:1}});
});
