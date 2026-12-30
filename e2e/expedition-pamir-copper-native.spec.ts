import {expect,test,type TestInfo} from '@playwright/test';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {safeTrack,rawOpen,captureTrack,continuousTrackKeys,type TrackNative,type Stroke,netRaw,netWrites,watchNetWrites} from './fixtures/pamir-track-native';
import {sixFine,sixHop} from './fixtures/pamir-track-six-native';
import {trackTenRead,untilTen,snowSlot} from './fixtures/pamir-track-ten-native';
import {vaneOverlook} from './fixtures/saddle-native';
import {SHUTTER,COPPER,VANE,BEACON,LATCH,BOSS,ENTRY,DISCOVER,F,flags,shutterVisits,vaneVisits,copperBoot,copperState,stay,shutterMouth,downCopper,upCopper,copperControl,copperLower,vaneBank,vaneMouth,copperRise,shutterReturn,attemptCopper,copperRetry,armCopper,waitCopperPhase,untilCopper,D,J,L,R,U,C} from './fixtures/pamir-copper-native';
test.use({serviceWorkers:'block'});test.setTimeout(480_000);
const gate=(f:readonly[number,number,number,number],flag:string,closed:boolean)=>expect.objectContaining({x:f[0],y:f[1],w:f[2],h:f[3],flag,closed,physical:closed,allowed:!closed});
async function puzzle(j:TrackNative,h:Stroke,info:TestInfo,tag:string){
 const shot=(name:string)=>captureTrack(j,info,'209-'+tag+'-'+name);const raw=await netRaw(j.page),n=await netWrites(j.page);
 if(tag==='keyboard'){await armCopper(j,h);await waitCopperPhase(j,h,200);await h([R,J],1);await h([R,J],32);const missed=await copperState(j.page);expect(missed.aim).toBeNull();await h([R,C],1);const catchState=await untilCopper(j,h,[R],s=>s.ground&&s.vy>=0,120);expect([28,30,32]).toContain(catchState.f);expect(catchState.actor).toMatchObject({hookWitness:false,earned:false});await shot('actual-extreme-adverse-no-native-latch');await copperRetry(j,h);expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);}
 for(const phase of [120,180] as const){const {pull,pop,land}=await attemptCopper(j,h,phase,name=>shot(name+'-'+phase));
  expect(pull.state).toBe('hook');expect(pop.vy).toBe(-5);expect(land).toMatchObject({room:COPPER,...safeTrack,actor:{phase:'miss',earned:false}});expect(phase===120?[29,32]:[32]).toContain(land.f);if(phase===120){expect(pull.actor!.hookWind).toBeGreaterThan(0);expect(pull.actor!.hookWitness).toBe(true);}else{expect(pull.actor!.hookWitness).toBe(false);expect(pull.actor!.reverse).toBeLessThan(0);}
  await shot('actual-safe-miss-'+phase);await copperRetry(j,h);expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);
 }
 const {pull,pop,land}=await attemptCopper(j,h,35,name=>shot(name+'-35'));expect(pull.actor).toMatchObject({phase:'hook',launchWitness:true,hookWitness:true});expect(pull.actor!.hookWind).toBeGreaterThan(.18);expect(pop.actor).toMatchObject({phase:'flight',popWitness:true});expect(land).toMatchObject({room:COPPER,f:27,...safeTrack,actor:{phase:'landed',landingWitness:true,earned:false}});
 await sixFine(j,47.5,27,h);await shot('actual-far-frame-before-read');const before=await snowSlot(j.page),count=await netWrites(j.page);expect(before).toMatchObject({slot:0,disposable:false});expect(before.save.flags[DISCOVER]).toBeUndefined();
 await h([U],1);await h([],5);const saved=await snowSlot(j.page);expect(saved.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[DISCOVER]:1}});expect(saved.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(count+1);expect((await copperState(j.page)).actor).toMatchObject({phase:'earned',earned:true});await shot('actual-earned-copper-frame');
 await h([U],30);await h([],4);await h([U],1);await h([],5);expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(count+1);return saved;
}
async function farBack(j:TrackNative,h:Stroke){await untilTen(j,[L],s=>s.x<=38.5,130,h,1);await stay(j,h,32);await copperRetry(j,h);}
async function roundTrip(j:TrackNative,h:Stroke,info:TestInfo){await farBack(j,h);await copperLower(j,h);await downCopper(j,h,VANE,3);await vaneBank(j,h);await captureTrack(j,info,'209-actual-Vane-landing-and-old-bank');await vaneMouth(j,h);await upCopper(j,h,COPPER);await stay(j,h,31);await copperRise(j,h);await shutterReturn(j,h);}
test('209: actual old Shutter secret, signed favorable lower native Hook with real late and adverse misses, immediate receipt and four reciprocal routes/reload',async({page},info)=>{
 await watchNetWrites(page);const j=await copperBoot(page,SHUTTER,{flags:{...flags,'map:pamir':1,'map:secrets':1}}),h=continuousTrackKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 expect(await copperState(page)).toMatchObject({room:SHUTTER,mapKnown:null,mapRoomSecret:true});await shutterMouth(j,h);expect(await copperState(page)).toMatchObject({room:SHUTTER,preview:null,mapKnown:null});await captureTrack(j,info,'209-actual-Shutter-unknown-roof');
 await downCopper(j,h,COPPER,3);expect(await copperState(page)).toMatchObject({room:COPPER,mapKnown:'visited',secret:true});await copperControl(j,h);const saved=await puzzle(j,h,info,'keyboard');await roundTrip(j,h,info);
 const current=await copperState(page);expect(current).toMatchObject({room:SHUTTER,...safeTrack,flags:saved.save.flags,coins:saved.save.coins,collected:saved.save.collected,saveId:SHUTTER});expect(current.visits).not.toContain(BEACON);expect(current.frescoes).toEqual(saved.save.frescoes);
 expect(await j.boot()).toMatchObject({room:SHUTTER,hp:5});await shutterMouth(j,h);await downCopper(j,h,COPPER,3);expect(await copperState(page)).toMatchObject({room:COPPER,flags:{[DISCOVER]:1}});await copperControl(j,h);await copperLower(j,h);await downCopper(j,h,VANE,3);await vaneBank(j,h);expect(await copperState(page)).toMatchObject({room:VANE,...safeTrack,flags:{[DISCOVER]:1},coins:saved.save.coins,collected:saved.save.collected});
});
test('209: trusted rotated touch actual signed lower Hook, both physical misses, native pop, receipt and reciprocal paths without keyboard during trial',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await watchNetWrites(page);await auditTouches(page);const j=await copperBoot(page);const k=continuousTrackKeys(j);await shutterMouth(j,k);await downCopper(j,k,COPPER,3);
 const touch=new FannTouch(page,await c.newCDPSession(page));let held=0;const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(C)?BIT.dash:0);
 if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(C))await touch.button('dash');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};
 await copperControl(j,h);const saved=await puzzle(j,h,info,'touch');await roundTrip(j,h,info);await h([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await copperState(page)).toMatchObject({room:SHUTTER,...safeTrack,flags:saved.save.flags,coins:saved.save.coins,collected:saved.save.collected});
 }finally{await c.close();}
});
test('209: exact independent old Shutter/Vane archived roots, malformed receipt and naked visit cannot synthesize old discovery',async({browser,baseURL})=>{
 for(const c of [
 {visited:[...shutterVisits,COPPER],flags,want:COPPER},
 {visited:shutterVisits,flags,want:SHUTTER},
 {visited:[...shutterVisits,COPPER],flags:{...flags,[LATCH]:'1' as unknown as number},want:null},
 {visited:[...vaneVisits,COPPER],flags:{...flags,[DISCOVER]:1},want:COPPER},
 {visited:[...vaneVisits,COPPER],flags:{...flags,[DISCOVER]:true as unknown as number},want:VANE},
 {visited:[...vaneVisits,COPPER],flags:{...flags,[DISCOVER]:'1' as unknown as number},want:VANE},
 {visited:[COPPER],flags:{...flags,[DISCOVER]:1},want:null},
 ]){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await copperBoot(page,COPPER,{visited:c.visited,flags:c.flags});const s=await copperState(page);if(c.want)expect(s).toMatchObject({room:c.want,...safeTrack});else expect(s.room).not.toBe(COPPER);const raw=await netRaw(page);await j.boot();expect(await copperState(page)).toMatchObject({room:s.room,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await ctx.close();}}
});
test('209: actual Shutter entry and Copper roof independently reject absent canonical Leopard and malformed old shutter yet no Hook required live',async({page},info)=>{
 const j=await copperBoot(page),h=continuousTrackKeys(j);await shutterMouth(j,h);
 const set=(what:'boss'|'latch',v:number|string|boolean)=>page.evaluate(({what,v,BOSS,LATCH})=>{const p=(window as unknown as FannWindow).__game.scene as Play;if(what==='boss'){p.save.bosses=p.save.bosses.filter(b=>b!=='leopard');p.save.flags[BOSS]=v as number;}else p.save.flags[LATCH]=v as number;},{what,v,BOSS,LATCH});
 const cold=async(room:string,face:readonly[number,number,number,number],down:boolean)=>{
  for(const [what,v] of [['boss',0],['boss','1'],['latch',0],['latch','1'],['latch',true]] as const){await set(what,v);await h([],10);if(down){await h([D,J],1);await stay(j,h,33);}else{await h([J],22);await stay(j,h,3);}await h([],8);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,ENTRY,true));expect(s.tiles).toEqual([rawOpen(face)]);await captureTrack(j,info,'209-actual-cold-'+room+'-'+what+'-'+String(v));if(down)await sixHop(j,14.5,31,h);await set(what,1);await h([],12);}
 };
 await cold(SHUTTER,F.shutter,true);await page.evaluate(()=>{((window as unknown as FannWindow).__game.scene as Play).save.abilities=[];});await downCopper(j,h,COPPER,3);await cold(COPPER,F.roof,false);const reopened=await untilTen(j,[],s=>s.gates.some(g=>g.x===13&&g.y===0&&g.allowed&&!g.closed&&!g.physical),45,h,1);expect(reopened).toMatchObject({room:COPPER,f:3,...safeTrack});await shutterReturn(j,h);expect(await copperState(page)).toMatchObject({room:SHUTTER,...safeTrack,abilities:[]});
});
test('209: historical numeric1 alone physically admits and returns former Vane branch no kit after genuine old Vane approach; malformed proof denied both ways',async({page},info)=>{
 const j=await copperBoot(page,VANE),h=continuousTrackKeys(j);expect(await copperState(page)).toMatchObject({room:VANE,...safeTrack});await vaneOverlook(page,j);await h([R],85);await h([],12);await sixFine(j,49.5,11,h);await vaneMouth(j,h);
 // A lawful actual old Vane approach has happened; isolate the new reciprocal gate from upstream keys.
 await page.evaluate(()=>{const p=(window as unknown as FannWindow).__game.scene as Play;p.save.abilities=[];p.save.bosses=p.save.bosses.filter(b=>b!=='leopard');p.save.flags['boss:leopard']=0;p.save.flags.p_observatory_shutter=0;});
 const set=(v:number|string|boolean)=>page.evaluate(({DISCOVER,v})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=v as number;},{DISCOVER,v});
 const cold=async(room:string,face:readonly[number,number,number,number],down:boolean)=>{for(const v of [true,2,'1',-1,0]){await set(v);await h([],10);if(down){await h([D,J],1);await stay(j,h,33);}else{await h([J],22);await stay(j,h,3);}await h([],8);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,DISCOVER,true));expect(s.tiles).toEqual([rawOpen(face)]);await captureTrack(j,info,'209-actual-cold-receipt-'+room+'-'+String(v));if(down)await sixHop(j,14.5,31,h);}await set(1);await h([],15);};
 await cold(VANE,F.vane,false);await upCopper(j,h,COPPER);await stay(j,h,31);await cold(COPPER,F.bottom,true);await downCopper(j,h,VANE,3);await vaneBank(j,h);expect(await copperState(page)).toMatchObject({room:VANE,abilities:[],...safeTrack,flags:{[DISCOVER]:1,[BOSS]:0,[LATCH]:0}});
});
test('209: all four actual vertical gate overlaps revoke without pinching and restore physical reciprocal',async({page},info)=>{
 const j=await copperBoot(page,SHUTTER,{flags:{...flags,[DISCOVER]:1}}),h=continuousTrackKeys(j);
 const alter=(flag:string,warm:boolean)=>page.evaluate(({flag,warm,ENTRY,DISCOVER,LATCH})=>{const p=(window as unknown as FannWindow).__game.scene as Play;p.save.flags[flag===ENTRY?LATCH:DISCOVER]=warm?1:'1' as unknown as number;},{flag,warm,ENTRY,DISCOVER,LATCH});
 const overlap=async(room:string,face:readonly[number,number,number,number],flag:string,keys:string[],up:boolean)=>{
  await h([],2);let s=await trackTenRead(page);for(let i=0;i<65&&!s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps);i++){await h(keys,1);s=await trackTenRead(page);}expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:true}));await alter(flag,false);await h(keys,1);s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:false}));await captureTrack(j,info,'209-actual-overlap-'+room+'-'+face[1]);if(up){await stay(j,h,3);await h([],8);expect((await trackTenRead(page)).gates).toContainEqual(gate(face,flag,true));await alter(flag,true);await h([],40);}else await alter(flag,true);
 };
 await shutterMouth(j,h);await overlap(SHUTTER,F.shutter,ENTRY,[D,J],false);await untilTen(j,[D,J],s=>s.room===COPPER,100,h,1);await stay(j,h,3);await overlap(COPPER,F.roof,ENTRY,[J],true);await shutterReturn(j,h);
 await shutterMouth(j,h);await downCopper(j,h,COPPER,3);await copperControl(j,h);await copperLower(j,h);await overlap(COPPER,F.bottom,DISCOVER,[D,J],false);await untilTen(j,[D,J],s=>s.room===VANE,100,h,1);await stay(j,h,3);await overlap(VANE,F.vane,DISCOVER,[J],true);await upCopper(j,h,COPPER);await stay(j,h,31);await copperRise(j,h);await shutterReturn(j,h);expect(await copperState(page)).toMatchObject({room:SHUTTER,...safeTrack,flags:{[DISCOVER]:1,[LATCH]:1}});
});
test('209: ordinary far maintenance access and Star without owned Hook cannot grant the actual frame proof',async({page},info)=>{
 await watchNetWrites(page);const j=await copperBoot(page,SHUTTER,{flags:{...flags,'ab:hook':1}},true),h=continuousTrackKeys(j);await shutterMouth(j,h);await downCopper(j,h,COPPER,3);await copperControl(j,h);
 await page.evaluate(()=>{((window as unknown as FannWindow).__game.scene as Play).save.abilities=[];});const raw=await netRaw(page),n=await netWrites(page);expect(await copperState(page)).toMatchObject({star:true,hasHook:false,abilities:[]});await h([U],1);await h([],8);expect((await copperState(page)).actor).toMatchObject({phase:'idle',earned:false,hookWitness:false});
 // Native reachable ringless maintenance route; not a hidden reward or direct pose.
 await sixFine(j,26.5,28,h);await untilTen(j,[R],s=>s.x>=32.5,120,h,1);await stay(j,h,32);await sixFine(j,41.5,32,h);await sixHop(j,41.5,29,h);await sixFine(j,41.5,29,h);await h([],2);await untilTen(j,[J],s=>s.f<=26.95,100,h,1);await untilTen(j,[R,J],s=>s.x>=42.5,100,h,1);await stay(j,h,27);await sixFine(j,47.5,27,h);await h([U],1);await h([],10);expect(await copperState(page)).toMatchObject({room:COPPER,f:27,...safeTrack,actor:{phase:'idle',earned:false,hookWitness:false}});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'209-actual-direct-far-dry-no-reward-star');
});
