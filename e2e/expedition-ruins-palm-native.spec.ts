import {expect,test,type TestInfo} from '@playwright/test';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {safeTrack,rawOpen,captureTrack,continuousTrackKeys,type TrackNative,type Stroke,netRaw,netWrites,watchNetWrites} from './fixtures/pamir-track-native';
import {reachEastPainting} from './fixtures/fresco-native';
import {sixFine,sixHop} from './fixtures/pamir-track-six-native';
import {trackTenRead,untilTen,snowSlot} from './fixtures/pamir-track-ten-native';
import {SHRINE,PALM,HALL,DISCOVER,ENTRY,F,palmBoot,oldVisits,oldFlags,palmState,alignPalm,shrineToPalm,palmRise,palmDescend,palmToShrine,palmBottom,palmToHall,hallPanel,hallRoof,hallToPalm,D,J,L,R,U,V} from './fixtures/ruins-palm-native';
test.use({serviceWorkers:'block'});test.setTimeout(360_000);
const gate=(f:readonly[number,number,number,number],flag:string,closed:boolean)=>expect.objectContaining({x:f[0],y:f[1],w:f[2],h:f[3],flag,closed,physical:closed,allowed:!closed});
async function puzzle(j:TrackNative,h:Stroke,info:TestInfo,portrait=false,negatives=false){
 const shot=(name:string)=>captureTrack(j,info,'205-'+(portrait?'touch-':'keyboard-')+name);
 await palmRise(j,h);await sixFine(j,31.5,11,h);await shot('actual-fixed-lamp-bright-patch');
 if(negatives){
  const before=await palmState(j.page);expect(before.light).toBeGreaterThan(0);await h([V],Math.ceil(before.light/.0025)+12);await h([],10);
  expect(await palmState(j.page)).toMatchObject({light:0,lighting:false,actor:{phase:'idle',earned:false}});
  await alignPalm(j,h);await h([U],1);await h([],5);
  expect((await palmState(j.page)).actor).toMatchObject({phase:'idle',earned:false});
  await sixFine(j,31.5,11,h);
 }
 await h([U],1);await h([],4);expect((await palmState(j.page)).actor).toMatchObject({phase:'beam',beamWitness:false,earned:false});
 if(negatives){
  await h([V],8);await h([U,V],1);await h([],3);expect((await palmState(j.page)).actor?.earned).toBe(false);
  await sixFine(j,21.5,11,h);await h([U],1);await h([],8);const wrong=await palmState(j.page);expect(wrong.actor?.earned).toBe(false);expect(Math.abs(wrong.projected-284.5)).toBeGreaterThan(10);await shot('actual-wrong-position-not-matched');
  await alignPalm(j,h);await h([V],12);await h([V,U],1);await h([V],5);
  expect((await palmState(j.page)).actor?.earned).toBe(false);await h([],4);
 }
 await alignPalm(j,h);await h([],12);
 let s=await palmState(j.page);
 if(s.actor?.phase==='idle'){await sixFine(j,31.5,11,h);await h([U],1);await h([],4);await alignPalm(j,h);await h([],12);s=await palmState(j.page);}
 expect(s).toMatchObject({actor:{phase:'aligned',beamWitness:true,earned:false},heldLight:false,ground:true,hp:5});
 expect(s.actor?.stableTicks).toBeGreaterThanOrEqual(8);expect(Math.abs(s.actor!.projection!-284.5)).toBeLessThanOrEqual(5);await shot('actual-aligned-fixed-lamp-shadow-bowl');
 const before=await snowSlot(j.page),n=await netWrites(j.page);expect(before).toMatchObject({slot:0,disposable:false});expect(before.save.flags[DISCOVER]).toBeUndefined();
 await h([U],1);await h([],4);const saved=await snowSlot(j.page);
 expect(saved.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[DISCOVER]:1}});expect(saved.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(n+1);
 expect((await palmState(j.page)).actor).toMatchObject({phase:'earned',earned:true});await shot('actual-alignment-earned');
 await h([U],45);await h([],4);await h([U],1);await h([],5);expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(n+1);
 await sixFine(j,9.5,11,h);await h([U],1);await h([],12);await shot('actual-earned-six-finger-restorer-sketch');
 expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(n+1);
 return saved;
}
test('205: actual old Shrine secret, real zero-reserve fixed lamp, wrong and held rejection, one immediate shadow receipt and actual Hall reciprocal reload',async({page},info)=>{
 await watchNetWrites(page);const j=await palmBoot(page),h=continuousTrackKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 expect(await page.evaluate(()=>(window as unknown as FannWindow).__dev.renderStats().graphics.effective.weather)).toBe(0);
 await sixFine(j,3.5,11,h);
 const hidden=await palmState(page);expect(hidden).toMatchObject({room:SHRINE,mapKnown:null,margin:{x:0,y:0},markers:0});expect(hidden.visits).not.toContain(PALM);await captureTrack(j,info,'205-actual-Shrine-hidden-mouth-no-preview');
 await shrineToPalm(j,h);expect(await palmState(page)).toMatchObject({room:PALM,secret:true,shape:'11/01',mapKnown:'visited',f:28,...safeTrack,stops:0});
 const saved=await puzzle(j,h,info,false,true);await palmBottom(j,h);await palmToHall(j,h);await hallPanel(j,h);
 const hall=await palmState(page);expect(hall).toMatchObject({room:HALL,f:11,...safeTrack,frescoes:saved.json!.frescoes});expect(hall.oldFrescoB).toHaveLength(1);await captureTrack(j,info,'205-actual-Hall-panel-B-not-granted');
 await hallRoof(j,h);await hallToPalm(j,h);await palmDescend(j,h);await palmToShrine(j,h);expect(await netRaw(page)).toBe(saved.raw);
 await j.boot();expect(await trackTenRead(page)).toMatchObject({room:SHRINE,f:11,flags:{[DISCOVER]:1},...safeTrack});expect(await netWrites(page)).toBe(0);
 await shrineToPalm(j,h);await palmRise(j,h);await sixFine(j,9.5,11,h);await h([U],1);await h([],12);await captureTrack(j,info,'205-actual-reload-sketch');
 expect(await netRaw(page)).toBe(saved.raw);expect(await netWrites(page)).toBe(0);
 await palmBottom(j,h);await palmToHall(j,h);await hallPanel(j,h);await hallRoof(j,h);await hallToPalm(j,h);expect(await netRaw(page)).toBe(saved.raw);
});
test('205: trusted rotated touch genuine fixed lamp shadow through dark zone and fresh aligned Up, immediate numeric receipt and Hall reciprocal',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await watchNetWrites(page);await auditTouches(page);const j=await palmBoot(page);await shrineToPalm(j);const touch=new FannTouch(page,await c.newCDPSession(page));let held=0;
 const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
  const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(V)?BIT.light:0);
  if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(V))await touch.button('light');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};
 const saved=await puzzle(j,h,info,true,false);await palmBottom(j,h);await palmToHall(j,h);await hallPanel(j,h);await hallRoof(j,h);await hallToPalm(j,h);await h([],3);
 expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await netRaw(page)).toBe(saved.raw);
 }finally{await c.close();}
});
test('205: actual old Shrine cold without owned Light even Star glow or counterfeit flag, actual entry possession then cold return and reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await palmBoot(page,SHRINE,{abilities:['swim'],flags:{...oldFlags,'ab:light':1}},true),h=continuousTrackKeys(j),raw=await netRaw(page),n=await netWrites(page);
 expect(await palmState(page)).toMatchObject({star:true,lighting:true});
 await h([L,V],100);await h([],10);let s=await trackTenRead(page,[F.shrine],true);expect(s).toMatchObject({room:SHRINE,f:11,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.shrine,ENTRY,true));expect(s.tiles).toEqual([rawOpen(F.shrine)]);await captureTrack(j,info,'205-actual-Star-without-owned-light-shut');
 const set=(warm:boolean)=>page.evaluate(warm=>{((window as unknown as FannWindow).__game.scene as Play).save.abilities=warm?['swim','light']:['swim'];},warm);
 await set(true);await h([],45);await shrineToPalm(j,h);await set(false);await h([],12);await h([R],100);await h([],10);s=await trackTenRead(page,[F.east],true);
 expect(s).toMatchObject({room:PALM,f:28,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.east,ENTRY,true));await captureTrack(j,info,'205-actual-Palm-cold-owned-light-return');
 await set(true);await h([],45);await palmToShrine(j,h);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('205: true Star owner still must act, fixed light projection earns no alternate grant and one normal receipt',async({page},info)=>{
 await watchNetWrites(page);const j=await palmBoot(page,SHRINE,{},true),h=continuousTrackKeys(j);expect(await palmState(page)).toMatchObject({star:true,lighting:true});await shrineToPalm(j,h);
 const saved=await puzzle(j,h,info);expect(saved.json?.flags[DISCOVER]).toBe(1);await palmBottom(j,h);await palmToHall(j,h);await hallPanel(j,h);
});
test('205: actual dry shadow direct stance and direct sketch before beam never earn, both cold vertical faces require exactly numeric discovery',async({page},info)=>{
 await watchNetWrites(page);const j=await palmBoot(page),h=continuousTrackKeys(j),raw=await netRaw(page),n=await netWrites(page);await shrineToPalm(j,h);await palmRise(j,h);await alignPalm(j,h);await h([U],1);await h([],15);expect((await palmState(page)).actor).toMatchObject({earned:false,beamWitness:false});
 await sixFine(j,9.5,11,h);await h([U],1);await h([],10);expect((await palmState(page)).flags[DISCOVER]).toBeUndefined();await captureTrack(j,info,'205-actual-direct-sketch-unearned');
 await palmBottom(j,h);await h([D,J],55);await h([],9);let s=await trackTenRead(page,[F.bottom],true);expect(s).toMatchObject({room:PALM,f:16,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.bottom,DISCOVER,true));await captureTrack(j,info,'205-actual-cold-Palm-lower-gate');
 for(const v of [true,2,'1',-1,0]){await page.evaluate(({v,DISCOVER})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=v as number;},{v,DISCOVER});await h([],8);s=await trackTenRead(page,[F.bottom],true);expect(s.gates).toContainEqual(gate(F.bottom,DISCOVER,true));expect(s.preview).toBeNull();}
 await sixHop(j,14.5,14,h);await sixHop(j,14.5,11,h);await palmDescend(j,h);await palmToShrine(j,h);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});
test('205: historical old Shrine/Palm/Fresco lawful roots and forged missing prerequisites fall back safely, numeric1 alternate Hall is preserved',async({browser,baseURL})=>{
 for(const c of [
  {room:SHRINE,visited:oldVisits,abilities:['swim','light'],flags:oldFlags,want:SHRINE},
  {room:PALM,visited:[...oldVisits,PALM],abilities:['swim','light'],flags:oldFlags,want:PALM},
  {room:PALM,visited:oldVisits,abilities:['swim','light'],flags:oldFlags,want:SHRINE},
  {room:PALM,visited:['l_cave',PALM],abilities:['swim','light'],flags:oldFlags,want:null},
  {room:PALM,visited:['l_cave','r_hall1',HALL,PALM],abilities:['swim'],flags:{...oldFlags,[DISCOVER]:1},want:PALM},
  {room:PALM,visited:['l_cave','r_hall1',HALL,PALM],abilities:['swim'],flags:{...oldFlags,[DISCOVER]:'1' as unknown as number},want:null},
 ]){
 const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await palmBoot(page,c.room,{visited:c.visited,abilities:c.abilities as import('../src/game/save').SaveData['abilities'],flags:c.flags});
 const s=await trackTenRead(page);if(c.want)expect(s).toMatchObject({room:c.want,...safeTrack});else expect(s.room).not.toBe(PALM);const raw=await netRaw(page);await j.boot();expect(await trackTenRead(page)).toMatchObject({room:s.room,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);
 }finally{await ctx.close();}
 }
});

test('205: independent ordinary old Frescoes actual B gallery and cold roof, archived numeric1 opens real reciprocal without Light and does not grant either fresco',async({page},info)=>{
 await watchNetWrites(page);
 const j=await palmBoot(page,HALL,{abilities:['swim'],visited:['l_cave','r_hall1',HALL,PALM],flags:{...oldFlags,[DISCOVER]:1}}),h=continuousTrackKeys(j),raw=await netRaw(page),n=await netWrites(page);
 const initial=await palmState(page);expect(initial).toMatchObject({room:HALL,f:11,...safeTrack,abilities:['swim']});
 await reachEastPainting(j);await hallRoof(j,h);
 const set=(warm:boolean)=>page.evaluate(({warm,DISCOVER})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=warm?1:'1' as unknown as number;},{warm,DISCOVER});
 await set(false);await h([],10);await h([J],65);await h([],10);const s=await trackTenRead(page,[F.hall],true);
 expect(s).toMatchObject({room:HALL,f:3,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(F.hall,DISCOVER,true));expect(s.tiles).toEqual([rawOpen(F.hall)]);await captureTrack(j,info,'205-actual-old-Hall-malformed-discovery-roof-shut');
 await set(true);await h([],45);await hallToPalm(j,h);expect(await palmState(page)).toMatchObject({room:PALM,abilities:['swim'],frescoes:initial.frescoes});
 await palmBottom(j,h);await palmToHall(j,h);await hallPanel(j,h);expect(await palmState(page)).toMatchObject({room:HALL,frescoes:initial.frescoes});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});

test('205: actual all four horizontal and vertical gate overlaps, strict revocation denies passage until clear and true ordinary reopen, no forged durable proof',async({page},info)=>{
 await watchNetWrites(page);const j=await palmBoot(page,SHRINE,{flags:{...oldFlags,[DISCOVER]:1}}),h=continuousTrackKeys(j),raw=await netRaw(page),n=await netWrites(page);
 const alter=(flag:string,warm:boolean)=>page.evaluate(({flag,warm,ENTRY,DISCOVER})=>{
  const p=(window as unknown as FannWindow).__game.scene as Play;if(flag===ENTRY)p.save.abilities=warm?['swim','light']:['swim'];else p.save.flags[DISCOVER]=warm?1:'1' as unknown as number;
 },{flag,warm,ENTRY,DISCOVER});
 const horizontal=async(room:string,face:readonly[number,number,number,number],dir:string,retreat:number,f:number)=>{
  await h([],4);let s=await trackTenRead(page);for(let t=0;t<65&&!s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps);t++){await h([dir],1);s=await trackTenRead(page);}
  expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({x:face[0],y:face[1],flag:ENTRY,overlaps:true,closed:false,allowed:true}));
  await alter(ENTRY,false);await h([dir],1);s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({x:face[0],y:face[1],flag:ENTRY,overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'205-real-horizontal-overlap-'+room);await sixFine(j,retreat,f,h);await h([],8);
  expect((await trackTenRead(page)).gates).toContainEqual(gate(face,ENTRY,true));await alter(ENTRY,true);await h([],45);
 };
 await sixFine(j,3.5,11,h);await horizontal(SHRINE,F.shrine,L,7.5,11);await shrineToPalm(j,h);await sixFine(j,56.5,28,h);
 await horizontal(PALM,F.east,R,54.5,28);await palmToShrine(j,h);await shrineToPalm(j,h);await palmRise(j,h);await palmBottom(j,h);
 const downFace=F.bottom;await h([],3);let s=await trackTenRead(page);for(let t=0;t<45&&!(s.f>16&&s.y<17&&s.gates.some(g=>g.x===13&&g.y===16&&g.overlaps));t++){await h([D,J],1);s=await trackTenRead(page);}
 expect(s).toMatchObject({room:PALM,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag:DISCOVER,x:13,y:16,overlaps:true,closed:false,allowed:true}));
 await alter(DISCOVER,false);await h([D,J],1);s=await trackTenRead(page);expect(s).toMatchObject({room:PALM,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag:DISCOVER,x:downFace[0],y:downFace[1],overlaps:true,closed:false,allowed:false}));await captureTrack(j,info,'205-real-vertical-overlap-down');
 await alter(DISCOVER,true);await untilTen(j,[D,J],q=>q.room===HALL,120,h,1);await h([],45);
 let up=await trackTenRead(page);await h([],3);for(let t=0;t<45&&!up.gates.some(g=>g.x===73&&g.y===0&&g.overlaps);t++){await h([J],1);up=await trackTenRead(page);}
 expect(up).toMatchObject({room:HALL,hp:5,clip:false});expect(up.gates).toContainEqual(expect.objectContaining({flag:DISCOVER,x:73,y:0,overlaps:true,closed:false,allowed:true}));
 await alter(DISCOVER,false);await h([J],1);up=await trackTenRead(page);expect(up).toMatchObject({room:HALL,hp:5,clip:false});expect(up.gates).toContainEqual(expect.objectContaining({flag:DISCOVER,x:73,y:0,overlaps:true,closed:false,allowed:false}));
 await captureTrack(j,info,'205-real-vertical-overlap-up');await untilTen(j,[],q=>q.room===HALL&&q.ground&&q.f===3,120,h,1);await h([],8);
 expect((await trackTenRead(page)).gates).toContainEqual(gate(F.hall,DISCOVER,true));await alter(DISCOVER,true);await h([],45);await hallToPalm(j,h);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
});

test('205: visible left-facing near-miss really projects off the bowl notch, exact next alignment earns and unobscured six-finger sketch',async({page},info)=>{
 await watchNetWrites(page);const j=await palmBoot(page),h=continuousTrackKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 expect(await page.evaluate(()=>(window as unknown as FannWindow).__dev.renderStats().graphics.effective.weather)).toBe(0);
 await shrineToPalm(j,h);await palmRise(j,h);await sixFine(j,31.5,11,h);await h([U],1);await h([],4);
 await alignPalm(j,h,20.2);await h([],20);
 let state=await palmState(page);expect(state).toMatchObject({facing:-1,actor:{phase:'shadow',beamWitness:true,earned:false}});expect(state.actor?.projection).not.toBeNull();expect(Math.abs(state.actor!.projection!-284.5)).toBeGreaterThan(5);
 const raw=await netRaw(page),n=await netWrites(page);await captureTrack(j,info,'205-actual-left-facing-near-miss-visible-projection');
 await h([U],1);await h([],12);expect((await palmState(page)).actor?.earned).toBe(false);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);
 await alignPalm(j,h);await h([],220);state=await palmState(page);expect(state.actor).toMatchObject({phase:'aligned',beamWitness:true,earned:false});expect(Math.abs(state.actor!.projection!-284.5)).toBeLessThanOrEqual(5);
 await captureTrack(j,info,'205-actual-left-facing-exact-match-visible-after-toast');
 await h([U],1);await h([],3);expect((await snowSlot(page)).json?.flags[DISCOVER]).toBe(1);expect(await netWrites(page)).toBe(n+1);
 await sixFine(j,9.5,11,h);await h([U],1);await h([],10);await sixFine(j,7.5,11,h);await h([],15);
 await captureTrack(j,info,'205-actual-six-finger-paper-unobscured-from-side');expect(await netWrites(page)).toBe(n+1);
});
