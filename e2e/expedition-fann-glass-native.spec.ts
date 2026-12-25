import {expect,test,type TestInfo} from '@playwright/test';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {safeTrack,rawOpen,captureTrack,continuousTrackKeys,type TrackNative,type Stroke,netRaw,netWrites,watchNetWrites} from './fixtures/pamir-track-native';
import {marchWithWispGuard} from './fixtures/glow-native';
import {sixFine,sixHop} from './fixtures/pamir-track-six-native';
import {trackTenRead,snowSlot,untilTen} from './fixtures/pamir-track-ten-native';
import {POOL,GLASS,GLOW,ENTRY,DISCOVER,F,flags,poolVisits,glowVisits,glassBoot,glassState,glassDrop,poolMouth,poolToGlass,glassLower,glassBottom,glassToGlow,glowRoof,glowToGlass,glassRoof,glassToPool,glassDive,glassBreach,glassRetry,untilGlass,stay,D,J,L,R,U} from './fixtures/fann-glass-native';
test.use({serviceWorkers:'block'});test.setTimeout(360_000);
const gate=(f:readonly[number,number,number,number],flag:string,closed:boolean)=>expect.objectContaining({x:f[0],y:f[1],w:f[2],h:f[3],flag,closed,physical:closed,allowed:!closed});
async function puzzle(j:TrackNative,h:Stroke,info:TestInfo,tag:string,negative=true){
 const shot=(name:string)=>captureTrack(j,info,'207-'+tag+'-'+name);
 await glassLower(j,h);const raw=await netRaw(j.page),n=await netWrites(j.page);
 if(negative)for(const miss of ['early','late','none'] as const){await glassDive(j,h);const s=await glassBreach(j,h,miss);expect(s.actor?.earned).toBe(false);expect(s.wet).toBe(true);await shot('actual-'+miss+'-wet-catch');await glassRetry(j,h);expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);}
 await glassDive(j,h);await shot('actual-submerged-under-lip');const s=await glassBreach(j,h);expect(s).toMatchObject({room:GLASS,f:25,...safeTrack,actor:{phase:'landed',earned:false,doubleWitness:true}});await shot('actual-dry-high-landing-before-read');
 const before=await snowSlot(j.page),count=await netWrites(j.page);expect(before).toMatchObject({slot:0,disposable:false});expect(before.save.flags[DISCOVER]).toBeUndefined();
 await h([U],1);await h([],5);const saved=await snowSlot(j.page);expect(saved.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[DISCOVER]:1}});expect(saved.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(count+1);
 expect((await glassState(j.page)).actor).toMatchObject({phase:'earned',earned:true});await shot('actual-charcoal-wing-earned');
 await h([U],40);await h([],4);await h([U],1);await h([],4);expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(count+1);return saved;
}
test('207: real old Pool secret, genuine underwater breach and late Double, three safe misses, immediate ordinary charcoal-wing receipt and actual reciprocal Continue',async({page},info)=>{
 await watchNetWrites(page);const j=await glassBoot(page,POOL,{flags:{...flags,'map:secrets':1}}),h=continuousTrackKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 expect(await glassState(page)).toMatchObject({room:POOL,mapKnown:null,mapRoom:GLASS,mapRoomSecret:true,flags:{'map:secrets':1}});
 await poolMouth(j,h);expect(await glassState(page)).toMatchObject({room:POOL,preview:null,mapKnown:null});await captureTrack(j,info,'207-actual-Pool-secret-mouth-before-visit');
 await poolToGlass(j,h);expect(await glassState(page)).toMatchObject({room:GLASS,mapKnown:'visited',secret:true});const saved=await puzzle(j,h,info,'keyboard');
 expect(await j.boot()).toMatchObject({room:POOL,hp:5});await poolMouth(j,h);await poolToGlass(j,h);expect(await glassState(page)).toMatchObject({room:GLASS,flags:{[DISCOVER]:1}});expect(await netRaw(page)).toBe(saved.raw);
 await glassLower(j,h);await glassBottom(j,h);await glassToGlow(j,h);await captureTrack(j,info,'207-actual-old-Glow-roof-safe-bank');
 await glowRoof(j,h);await glowToGlass(j,h);await glassRoof(j,h);await glassToPool(j,h);
 expect(await glassState(page)).toMatchObject({room:POOL,...safeTrack,flags:{[DISCOVER]:1},coins:saved.save.coins,collected:saved.save.collected,frescoes:saved.save.frescoes});
});
test('207: trusted rotated touch actual dive and native delayed Double, three safe misses, immediate receipt and real two reciprocal passages',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await watchNetWrites(page);await auditTouches(page);const j=await glassBoot(page);await poolMouth(j);await poolToGlass(j);
 const touch=new FannTouch(page,await c.newCDPSession(page));let held=0;
 const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
  const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
  if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};
 const saved=await puzzle(j,h,info,'touch');await glassRetry(j,h);await glassBottom(j,h);await glassToGlow(j,h);await glowRoof(j,h);await glowToGlass(j,h);await glassRoof(j,h);await glassToPool(j,h);await h([],3);
 expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await glassState(page)).toMatchObject({room:POOL,...safeTrack,flags:{[DISCOVER]:1},coins:saved.save.coins,collected:saved.save.collected});
 }finally{await c.close();}
});
test('207: independently rooted ordinary archived Glass via Pool or Glow, invalid skills or numeric receipt or missing visits recover safely',async({browser,baseURL})=>{
 for(const c of [
  {visited:[...poolVisits,GLASS],flags,abilities:['swim','double'],want:GLASS},
  {visited:poolVisits,flags,abilities:['swim','double'],want:POOL},
  {visited:[...poolVisits,GLASS],flags,abilities:['swim'],want:POOL},
  {visited:[...poolVisits,GLASS],flags,abilities:['double'],want:POOL},
  {visited:[...glowVisits,GLASS],flags:{...flags,[DISCOVER]:1},abilities:[],want:GLASS},
  {visited:[...glowVisits,GLASS],flags:{...flags,[DISCOVER]:'1' as unknown as number},abilities:[],want:GLOW},
  {visited:['l_cave',GLASS],flags:{...flags,[DISCOVER]:1},abilities:['swim','double'],want:null},
 ]){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await glassBoot(page,GLASS,{visited:c.visited,flags:c.flags,abilities:c.abilities as import('../src/game/save').SaveData['abilities']});const s=await glassState(page);if(c.want)expect(s).toMatchObject({room:c.want,...safeTrack});else expect(s.room).not.toBe(GLASS);const raw=await netRaw(page);await j.boot();expect(await trackTenRead(page)).toMatchObject({room:s.room,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await ctx.close();}}
});
test('207: Star and counterfeit ability not enough, each actual Pool gate direction independently needs owned Swim and Double',async({page},info)=>{
 await watchNetWrites(page);const j=await glassBoot(page,POOL,{abilities:['swim'],flags:{...flags,'ab:double':1}},true),h=continuousTrackKeys(j);
 await poolMouth(j,h);
 const set=(a:import('../src/game/save').SaveData['abilities'])=>page.evaluate(a=>{((window as unknown as FannWindow).__game.scene as Play).save.abilities=a;},a);
 for(const a of [['swim'],['double']] as const){await set([...a]);await h([],10);await glassDrop(j,h,16);const s=await trackTenRead(page,[F.pool],true);expect(s).toMatchObject({room:POOL,f:16,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.pool,ENTRY,true));expect(s.tiles).toEqual([rawOpen(F.pool)]);await captureTrack(j,info,'207-actual-cold-Pool-'+a[0]);await sixHop(j,44.5,13,h);await glassDrop(j,h,15);}
 await set(['swim','double']);await h([],40);await poolToGlass(j,h);
 await sixFine(j,44.5,11,h);for(const f of [8,6,3])await sixHop(j,44.5,f,h);
 for(const a of [['swim'],['double']] as const){await set([...a]);await h([],10);await h([J],65);await stay(j,h,3);const s=await trackTenRead(page,[F.roof],true);expect(s).toMatchObject({room:GLASS,f:3,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.roof,ENTRY,true));await captureTrack(j,info,'207-actual-cold-Glass-roof-'+a[0]);}
 await set(['swim','double']);await h([],40);await glassToPool(j,h);expect((await glassState(page)).flags[DISCOVER]).toBeUndefined();
});
test('207: historical numeric1 Glow branch dry both ways needs neither Swim nor Double; malformed receipts physically cold in both directions',async({page},info)=>{
 const j=await glassBoot(page,GLOW,{abilities:[],flags:{...flags,[DISCOVER]:1},visited:[...glowVisits,GLASS]}),h=continuousTrackKeys(j);
 // Old Glow start and real wisp patrol route, not an injected pose.
 await marchWithWispGuard(page,j,74.5);await glowRoof(j,h);
 const set=(v:number|string|boolean)=>page.evaluate(({DISCOVER,v})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=v as number;},{DISCOVER,v});
 for(const v of [true,2,'1',-1,0]){await set(v);await h([],10);await h([J],60);await stay(j,h,3);const s=await trackTenRead(page,[F.glow],true);expect(s).toMatchObject({room:GLOW,f:3,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.glow,DISCOVER,true));}
 await set(1);await h([],40);await glowToGlass(j,h);
 for(const v of [true,2,'1',-1,0]){await set(v);await h([],10);await glassDrop(j,h,33);const s=await trackTenRead(page,[F.bottom],true);expect(s).toMatchObject({room:GLASS,f:33,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.bottom,DISCOVER,true));await sixHop(j,14.5,31,h);}
 await set(1);await h([],40);await glassToGlow(j,h);expect(await glassState(page)).toMatchObject({room:GLOW,...safeTrack,abilities:[],flags:{[DISCOVER]:1}});await captureTrack(j,info,'207-actual-Grotto-reciprocal-no-skills');
});
test('207: actual four vertical mouth overlaps revoke without pinching, strict crossing deny and ordinary reopen',async({page},info)=>{
 const j=await glassBoot(page,POOL,{flags:{...flags,[DISCOVER]:1}}),h=continuousTrackKeys(j);
 const alter=(flag:string,warm:boolean)=>page.evaluate(({flag,warm,ENTRY,DISCOVER})=>{const p=(window as unknown as FannWindow).__game.scene as Play;if(flag===ENTRY)p.save.abilities=warm?['swim','double']:['swim'];else p.save.flags[DISCOVER]=warm?1:'1' as unknown as number;},{flag,warm,ENTRY,DISCOVER});
 const overlap=async(room:string,face:readonly[number,number,number,number],flag:string,keys:string[],up:boolean)=>{
  await h([],2);let s=await trackTenRead(page);
  for(let i=0;i<65&&!s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps);i++){await h(keys,1);s=await trackTenRead(page);}
  expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:true}));
  await alter(flag,false);await h(keys,1);
  s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:false}));await captureTrack(j,info,'207-actual-overlap-'+room+'-'+face[1]);
  if(up){await stay(j,h,3);await h([],8);expect((await trackTenRead(page)).gates).toContainEqual(gate(face,flag,true));await alter(flag,true);await h([],40);}
  else await alter(flag,true);
 };
 await poolMouth(j,h);await overlap(POOL,F.pool,ENTRY,[D,J],false);await untilTen(j,[D,J],s=>s.room===GLASS,100,h,1);await stay(j,h,3);
 await overlap(GLASS,F.roof,ENTRY,[J],true);await glassToPool(j,h);await poolMouth(j,h);await poolToGlass(j,h);
 await glassLower(j,h);await glassBottom(j,h);await overlap(GLASS,F.bottom,DISCOVER,[D,J],false);await untilTen(j,[D,J],s=>s.room===GLOW,100,h,1);await stay(j,h,3);
 await overlap(GLOW,F.glow,DISCOVER,[J],true);await glowToGlass(j,h);await glassRoof(j,h);await glassToPool(j,h);
 expect(await glassState(page)).toMatchObject({room:POOL,...safeTrack,flags:{[DISCOVER]:1},abilities:['swim','double']});
});
test('207: ordinary direct dry high ledge arrival without actual wet breach cannot grant charcoal wing',async({page},info)=>{
 await watchNetWrites(page);const j=await glassBoot(page),h=continuousTrackKeys(j);
 await poolMouth(j,h);await poolToGlass(j,h);
 await sixFine(j,55.5,11,h);for(const f of [14,17,20,22])await glassDrop(j,h,f);
 await sixFine(j,48.5,22,h);await glassDrop(j,h,25);await sixFine(j,48.5,25,h);
 const raw=await netRaw(page),n=await netWrites(page);await h([U],1);await h([],25);
 expect(await glassState(page)).toMatchObject({room:GLASS,f:25,...safeTrack,actor:{earned:false,submergedWitness:false,doubleWitness:false}});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'207-actual-direct-dry-high-ledge-no-proof');
});
test('207: Star with actual Swim but unowned Double cannot fake the native second impulse on real local water',async({page},info)=>{
 await watchNetWrites(page);const j=await glassBoot(page,POOL,{},true),h=continuousTrackKeys(j);
 await poolMouth(j,h);await poolToGlass(j,h);await glassLower(j,h);
 const raw=await netRaw(page),n=await netWrites(page);
 await page.evaluate(()=>{((window as unknown as FannWindow).__game.scene as Play).save.abilities=['swim'];});
 expect(await glassState(page)).toMatchObject({star:true,abilities:['swim']});
 // Genuine local water and surface attempt with Star's innate djump, not an owned ability.
 await glassDive(j,h,false);
 await untilGlass(j,h,[U],s=>s.wet&&s.headClear&&s.f<=29.5625,150);await h([R],1);await h([R,J],1);
 await untilGlass(j,h,[R,J],s=>!s.wet&&s.bodyLeft>=42,100);await h([R],1);
 const before=await glassState(page);expect(before.starAvail).toBe(true);expect(before.abilities).not.toContain('double');await h([R,J],1);
 const fired=await glassState(page);expect(fired.starAvail).toBe(false);expect(fired.vy).toBeLessThan(0);expect(fired.actor?.doubleWitness).toBe(false);await h([R,J],30);
 const s=await glassState(page);expect(s.actor).toMatchObject({earned:false,doubleWitness:false,submergedWitness:false});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'207-actual-Star-without-owned-Double-local-denied');
});

test('207: actual Low weather-off distinct single firefly and moving reflection, earned charcoal wing unobscured from side',async({page},info)=>{
 const j=await glassBoot(page),h=continuousTrackKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 await poolMouth(j,h);await poolToGlass(j,h);await glassLower(j,h);
 await captureTrack(j,info,'207-actual-Low-single-fly-reflection-bank-frame-a');await h([],20);await captureTrack(j,info,'207-actual-Low-single-fly-reflection-bank-frame-b');
 await glassDive(j,h);await captureTrack(j,info,'207-actual-Low-fly-and-reflection-wet');await glassBreach(j,h);await h([U],1);await h([],210);
 const earned=await glassState(page);expect(earned).toMatchObject({room:GLASS,...safeTrack,flags:{[DISCOVER]:1},actor:{earned:true}});
 await sixFine(j,46.6,25,h);await captureTrack(j,info,'207-actual-unobscured-charcoal-wing-side');
});
