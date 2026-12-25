import {expect,test,type TestInfo} from '@playwright/test';
import type {SaveData} from '../src/game/save';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {safeTrack,rawOpen,captureTrack,continuousTrackKeys,type TrackNative,type Stroke,netRaw,netWrites,watchNetWrites} from './fixtures/pamir-track-native';
import {saltWest,saltEast,crossCampPenGap} from './fixtures/asht-salt-native';
import {sixFine,sixHop} from './fixtures/pamir-track-six-native';
import {trackTenRead,untilTen,snowSlot} from './fixtures/pamir-track-ten-native';
import {STAIRS,CLOSET,SALT,DISCOVER,KITCHEN,ENTRY,F,homeBoot,homeVisits,homeFlags,closetRead,untilCloset,stairsMouth,enterCloset,riseShore,riseChest,reachHingePool,returnShore,closetRoof,closetToSalt,saltToCloset,closetToStairsMouth,exitStairs,stairsReturn,saltBankAscend,saltBankDescend,sameFloorJump,D,J,L,R,U,V} from './fixtures/asht-closet-native';
test.use({serviceWorkers:'block'});test.setTimeout(360_000);
const gate=(f:readonly[number,number,number,number],flag:string,closed:boolean)=>expect.objectContaining({x:f[0],y:f[1],w:f[2],h:f[3],flag,closed,physical:closed,allowed:!closed});
async function zoneSaved(j:TrackNative,original:SaveData,visits:string[],expectedWrites:number){
 const s=await snowSlot(j.page);expect(s.json).not.toBeNull();const saved=s.json!;
 expect(saved).toEqual({...original,visited:visits,time:saved.time,splits:saved.splits});
 expect(saved.time).toBeGreaterThan(original.time);expect(await netWrites(j.page)).toBe(expectedWrites);
 return s;
}
async function earn(j:TrackNative,h:Stroke,info:TestInfo,portrait=false){
 const shot=(name:string)=>captureTrack(j,info,'204-'+(portrait?'touch-':'keyboard-')+name);
 await riseShore(j,h);await shot('actual-dry-hinge-unlit');
 await h([L],1);await h([],6);
 if(!portrait){await h([V],12);await shot('actual-hinge-partial');await h([],4);expect((await closetRead(j.page)).actor).toMatchObject({phase:'idle',hingeWitness:false,hingeProgress:0});}
 await h([V],26);expect((await closetRead(j.page)).actor).toMatchObject({phase:'lit',hingeWitness:true});await shot('actual-hinge-lit');
 await reachHingePool(j,h);expect(await closetRead(j.page)).toMatchObject({wet:true,swimming:true,headWet:true,hp:5});
 await h([],1);await untilCloset(j,h,[D],s=>s.y>=29.5,100);
 await untilCloset(j,h,[D],s=>s.actor?.submergedWitness===true,100);
 if(!portrait){const low=await untilCloset(j,h,[D],s=>s.air<=60,700);expect(low.air).toBeGreaterThan(0);await shot('actual-low-air-under-chest');}
 else await shot('actual-wet-under-chest');
 let minAir=600,s=await closetRead(j.page);
 for(let t=0;t<220&&!(s.actor?.bubbleWitness&&s.air===600);t++){await h([U],1);s=await closetRead(j.page);minAir=Math.min(minAir,s.air);}
 expect(s).toMatchObject({hp:5,air:600,headWet:false,actor:{phase:'recovered',hingeWitness:true,submergedWitness:true,bubbleWitness:true}});
 expect(minAir).toBeGreaterThan(0);await shot('actual-head-clear-native-air-refilled');console.log('204 actual oxygen minimum',minAir);
 await returnShore(j,h);await shot('actual-chest-closed-despite-complete-proof');
 const before=await snowSlot(j.page),n=await netWrites(j.page);expect(before).toMatchObject({slot:0,disposable:false});expect(before.save.flags[DISCOVER]).toBeUndefined();
 await h([U],1);await h([],2);const saved=await snowSlot(j.page);
 expect(saved.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[DISCOVER]:1}});expect(saved.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(n+1);
 expect((await closetRead(j.page)).actor).toMatchObject({phase:'earned',earned:true});await shot('actual-open-chest-patterned-scarf');await sixFine(j,18.5,21,h);await h([],12);await shot('actual-patterned-scarf-without-hero-occlusion');await sixFine(j,20.5,21,h);
 await h([U],45);await h([],3);await h([U],1);await h([],3);expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(n+1);
 return saved;
}

test('204: true old wet Stairs secret, interrupted and actual Charog, low breath under chest, immediate raw scarf receipt, Salt and Stairs reciprocal and reload',async({page},info)=>{
 await watchNetWrites(page);const j=await homeBoot(page),h=continuousTrackKeys(j);
 await stairsMouth(j,h);const hidden=await closetRead(page);expect(hidden).toMatchObject({room:STAIRS,mapKnown:null,margin:{x:0,y:0},markers:0});expect(hidden.visits).not.toContain(CLOSET);await captureTrack(j,info,'204-actual-old-hook-secret-no-preview');
 await enterCloset(j,h);expect(await closetRead(page)).toMatchObject({room:CLOSET,mapKnown:'visited',secret:true,stops:0,shape:'10/11',f:31,...safeTrack});const saved=await earn(j,h,info);
 const n=await netWrites(page);await closetRoof(j,h);await closetToSalt(j,h);await captureTrack(j,info,'204-actual-Salt-secret-dry-offset-landing');
 await sixFine(j,18.5,49,h);await saltBankAscend(j,h);await captureTrack(j,info,'204-actual-Aqsukon-protected-old-bank');await saltBankDescend(j,h);
 await saltToCloset(j,h);expect((await closetRead(page)).flags[DISCOVER]).toBe(1);await closetToStairsMouth(j,h);await exitStairs(j,h);await stairsReturn(j,h);
 const traveled=await zoneSaved(j,saved.json!,[...saved.json!.visited,SALT],n+2);await j.boot();expect(await trackTenRead(page)).toMatchObject({room:STAIRS,f:8,flags:{[DISCOVER]:1},...safeTrack});expect(await netWrites(page)).toBe(0);
 await stairsMouth(j,h);await enterCloset(j,h);await riseShore(j,h);await riseChest(j,h);await captureTrack(j,info,'204-actual-reload-open-chest');await h([U],1);await h([],3);expect(await netRaw(page)).toBe(traveled.raw);expect(await netWrites(page)).toBe(0);
 await closetRoof(j,h);await closetToSalt(j,h);await saltToCloset(j,h);await zoneSaved(j,traveled.json!,traveled.json!.visited,2);
});
test('204: trusted rotated touch true Charog dry, real swimming air recovery and fresh chest, durable scarf and Salt reciprocal',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await ctx.newPage();await watchNetWrites(page);await auditTouches(page);const j=await homeBoot(page);await stairsMouth(j);await enterCloset(j);const touch=new FannTouch(page,await ctx.newCDPSession(page));let held=0;
 const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
  const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(V)?BIT.light:0);
  if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(V))await touch.button('light');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};
 const saved=await earn(j,h,info,true),n=await netWrites(page);await closetRoof(j,h);await closetToSalt(j,h);await saltBankAscend(j,h);await captureTrack(j,info,'204-touch-real-Salt-protected-bank');await saltBankDescend(j,h);await saltToCloset(j,h);await h([],3);
 expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);await zoneSaved(j,saved.json!,[...saved.json!.visited,SALT],n+2);
 }finally{await ctx.close();}
});
test('204: dry-only genuine entry then chest without breath proof and incorrect facing Charog cannot unlock or save',async({page},info)=>{
 await watchNetWrites(page);const j=await homeBoot(page),h=continuousTrackKeys(j),raw=await netRaw(page),n=await netWrites(page);await stairsMouth(j,h);
 await page.evaluate(()=>{const p=(window as unknown as FannWindow).__game.scene as Play;p.save.abilities=['light'];});await enterCloset(j,h);await riseShore(j,h);
 await h([R],1);await h([],5);await h([V],40);expect((await closetRead(page)).actor).toMatchObject({phase:'idle',hingeWitness:false});
 await h([L],1);await h([],6);await h([V],26);expect((await closetRead(page)).actor).toMatchObject({phase:'lit',hingeWitness:true});await riseChest(j,h);await h([U],1);await h([],3);
 expect((await closetRead(page)).actor).toMatchObject({phase:'lit',hingeWitness:true,submergedWitness:false,bubbleWitness:false,earned:false});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'204-actual-dry-only-chest-denied');
 await closetRoof(j,h);await h([],3);await h([J],60);await h([],10);const s=await trackTenRead(page,[F.roof],true);expect(s).toMatchObject({room:CLOSET,f:3,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.roof,DISCOVER,true));expect(s.tiles).toEqual([rawOpen(F.roof)]);
});
for(const missing of ['kitchen','light'] as const)test('204: actual old Stairs and Closet both physical cold gates without '+missing+' independently, true reopen and no writes',async({page},info)=>{
 await watchNetWrites(page);const j=await homeBoot(page),h=continuousTrackKeys(j),raw=await netRaw(page),n=await netWrites(page);await stairsMouth(j,h);
 const alter=(warm:boolean)=>page.evaluate(({warm,missing,KITCHEN})=>{const p=(window as unknown as FannWindow).__game.scene as Play;if(missing==='kitchen')p.save.flags[KITCHEN]=warm?1:'1' as unknown as number;else{p.save.abilities=warm?['light','swim']:['swim'];p.save.flags['ab:light']=1;}},{warm,missing,KITCHEN});
 await alter(false);await h([],10);await h([J],60);await h([],10);let s=await trackTenRead(page,[F.stairs],true);expect(s).toMatchObject({room:STAIRS,f:3,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.stairs,ENTRY,true));expect(s.tiles).toEqual([rawOpen(F.stairs)]);await captureTrack(j,info,'204-actual-cold-Stairs-'+missing);
 await alter(true);await h([],45);await enterCloset(j,h);await alter(false);await h([],10);await h([D,J],60);await h([],10);s=await trackTenRead(page,[F.bottom],true);expect(s).toMatchObject({room:CLOSET,f:33,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.bottom,ENTRY,true));await captureTrack(j,info,'204-actual-cold-Closet-'+missing);
 await sixHop(j,44.5,31,h);await alter(true);await h([],45);await exitStairs(j,h);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('204: ordinary real archived root and malformed independent fallback cases',async({browser,baseURL})=>{
 for(const c of [{room:STAIRS,want:STAIRS,visited:homeVisits},{room:CLOSET,want:CLOSET,visited:[...homeVisits,CLOSET]},{room:CLOSET,want:STAIRS,visited:homeVisits},{room:CLOSET,want:'l_cave',visited:['l_cave',CLOSET]}]){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await homeBoot(page,c.room,{visited:c.visited,flags:{...homeFlags,[DISCOVER]:1}});expect(await trackTenRead(page)).toMatchObject({room:c.want,...safeTrack});const raw=await netRaw(page);await j.boot();expect(await trackTenRead(page)).toMatchObject({room:c.want,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await ctx.close();}
 }
});
test('204: actual secret Roof strictly numeric discovery only and old Salt cold underside/reopen in isolated diagnostic',async({page})=>{
 await watchNetWrites(page);const j=await homeBoot(page,STAIRS,{flags:{...homeFlags,[DISCOVER]:1}}),h=continuousTrackKeys(j),n=await netWrites(page);await stairsMouth(j,h);await enterCloset(j,h);await riseShore(j,h);await riseChest(j,h);await closetRoof(j,h);const original=(await snowSlot(page)).save;
 const set=(value:unknown)=>page.evaluate(({value,DISCOVER})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=value as number;},{value,DISCOVER});
 for(const v of [true,'1',2,-1,0]){await set(v);await h([],8);const s=await trackTenRead(page,[F.roof],true);expect(s.gates).toContainEqual(gate(F.roof,DISCOVER,true));expect(s.preview).toBeNull();}
 await set(1);await h([],45);await closetToSalt(j,h);await set('1');await h([],8);await h([D,J],60);await h([],10);let s=await trackTenRead(page,[F.salt],true);expect(s).toMatchObject({room:SALT,f:50,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.salt,DISCOVER,true));
 await sixHop(j,14.5,49,h);await set(1);await h([],45);await saltToCloset(j,h);s=await trackTenRead(page);expect(s.room).toBe(CLOSET);await zoneSaved(j,original,[...original.visited,SALT],n+2);
});

test('204: independent old Salt genuine lower traverse with prior archived discovery, physical shortcut and real Umed idle scarf acknowledgement without reward',async({page},info)=>{
 await watchNetWrites(page);const j=await homeBoot(page,SALT,{abilities:[],visited:[...homeVisits,CLOSET,SALT,'a_camp'],flags:{...homeFlags,[DISCOVER]:1}}),h=continuousTrackKeys(j);
 expect(await trackTenRead(page)).toMatchObject({room:SALT,f:28,...safeTrack});const n=await netWrites(page),inventory=await trackTenRead(page),original=(await snowSlot(page)).save;
 await saltWest(page,j);
 await untilTen(j,[L],s=>s.x<=22.5,100,h,1);await untilTen(j,[],s=>s.ground&&s.f===31,100,h,1);
 await sameFloorJump(j,h,17.5,31);await sixFine(j,13.5,31,h);await sameFloorJump(j,h,8.5,31);await saltBankDescend(j,h);
 await saltToCloset(j,h);await closetToSalt(j,h);await saltBankAscend(j,h);await sameFloorJump(j,h,13.5,31);await sixFine(j,17.5,31,h);await sameFloorJump(j,h,22.5,31);await sixFine(j,21.5,31,h);await sixHop(j,25.5,28,h);
 // Return along the actual unchanged Salt dry upper crossing to Camp.
 await saltEast(page,j);
 await untilTen(j,[R],s=>s.room==='a_camp',260,h,1);await h([],30);await crossCampPenGap(page,j);
 const oldSheepFlags={...original.flags,'hint:sheep':1,'sheep:bounce':1};
 await zoneSaved(j,{...original,flags:oldSheepFlags},[...original.visited],n+2);const raw=await netRaw(page),beforeTalk=await netWrites(page);const {openUmed,finishUmed}=await import('./fixtures/asht-camp-native');const lines=await openUmed(page,j);
 expect(lines.lines.join(' ')).toMatch(/scarf/i);await captureTrack(j,info,'204-actual-Umed-scarf-idle-dialogue');await finishUmed(page,j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(beforeTalk);expect(await trackTenRead(page)).toMatchObject({coins:inventory.coins,collected:inventory.collected,flags:oldSheepFlags});
});

test('204: actual all four vertical gate body overlap holds only until clear, revocation denies crossing and no durable writes',async({page},info)=>{
 await watchNetWrites(page);const j=await homeBoot(page,STAIRS,{flags:{...homeFlags,[DISCOVER]:1}}),h=continuousTrackKeys(j),n=await netWrites(page);
 const alter=(key:string,warm:boolean)=>page.evaluate(({key,warm})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[key]=warm?1:'1' as unknown as number;},{key,warm});
 const upward=async(room:string,face:readonly[number,number,number,number],f:number,flag:string,key:string)=>{
  await h([],3);let s=await trackTenRead(page);for(let t=0;t<45&&!s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps);t++){await h([J],1);s=await trackTenRead(page);}
  expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:true}));
  await alter(key,false);await h([J],1);s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'204-up-overlap-'+room);await untilTen(j,[],x=>x.room===room&&x.ground&&x.f===f,120,h,1);await h([],8);
  expect((await trackTenRead(page)).gates).toContainEqual(gate(face,flag,true));await alter(key,true);await h([],45);
 };
 const downward=async(room:string,to:string,face:readonly[number,number,number,number],flag:string,key:string)=>{
  await h([],3);let s=await trackTenRead(page);for(let t=0;t<45&&!(s.f>face[1]&&s.y<face[1]+1&&s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps));t++){await h([D,J],1);s=await trackTenRead(page);}
  expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:true}));
  await alter(key,false);await h([D,J],1);s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'204-down-overlap-'+room);await alter(key,true);await untilTen(j,[D,J],x=>x.room===to,120,h,1);await h([],40);
 };
 await stairsMouth(j,h);await upward(STAIRS,F.stairs,3,ENTRY,KITCHEN);await enterCloset(j,h);await downward(CLOSET,STAIRS,F.bottom,ENTRY,KITCHEN);await enterCloset(j,h);
 await riseShore(j,h);await riseChest(j,h);await closetRoof(j,h);const original=(await snowSlot(page)).save;await alter(DISCOVER,true);
 await upward(CLOSET,F.roof,3,DISCOVER,DISCOVER);await closetToSalt(j,h);await downward(SALT,CLOSET,F.salt,DISCOVER,DISCOVER);
 await zoneSaved(j,original,[...original.visited,SALT],n+2);
});
