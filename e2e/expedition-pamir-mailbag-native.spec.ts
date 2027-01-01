import { quietPassages } from './quiet-passages';
import {expect,test,type TestInfo} from '@playwright/test';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {safeTrack,rawOpen,captureTrack,continuousTrackKeys,type TrackNative,type Stroke,netRaw,netWrites,watchNetWrites} from './fixtures/pamir-track-native';
import {sixFine,sixHop} from './fixtures/pamir-track-six-native';
import {trackTenRead,untilTen,snowSlot} from './fixtures/pamir-track-ten-native';
import {BOARD,MAILBAG,SCREE,TURN,BASKET,BOSS,ENTRY,DISCOVER,F,flags,boardVisits,screeVisits,mailbagBoot,mailbagState,mailbagMap,stay,throughMailbag,downMailbag,upMailbag,untilMailbag,catchMailbagRing,popMailbag,releaseMailbag,mailbagRetry,boardMouth,boardReturn,mailbagControl,mailbagRoofReturn,mailbagBottom,screeBank,screeMouth,farMailbagRise,farMailbagBack,D,J,L,R,U,C} from './fixtures/pamir-mailbag-native';
quietPassages();
test.use({serviceWorkers:'block'});test.setTimeout(480_000);
const gate=(f:readonly[number,number,number,number],flag:string,closed:boolean)=>expect.objectContaining({x:f[0],y:f[1],w:f[2],h:f[3],flag,closed,physical:closed,allowed:!closed});
async function puzzle(j:TrackNative,h:Stroke,info:TestInfo,tag:string){
 const shot=(name:string)=>captureTrack(j,info,'210-'+tag+'-'+name),raw=await netRaw(j.page),n=await netWrites(j.page);
 // Genuine premature clasp while the native ring is still pulling. The actual Hook can still pop, but the deployment is denied.
 await catchMailbagRing(j,h,name=>shot('early-'+name));await h([R,U],1);expect((await mailbagState(j.page)).actor).toMatchObject({phase:'miss',earned:false,bridge:{active:false}});await popMailbag(j,h,false);let land=await untilMailbag(j,h,[R],s=>s.ground&&s.vy>=0,110);expect([29,32]).toContain(land.f);expect(land.actor).toMatchObject({earned:false,bridge:{active:false}});await shot('actual-early-safe-catch');await mailbagRetry(j,h);
 // Holding the real clasp input through native pop is not a fresh airborne release.
 if(tag==='keyboard'){await catchMailbagRing(j,h);await h([R,U],1);const pop=await untilMailbag(j,h,[R,U],s=>s.state==='normal',60);expect(pop.vy).toBe(-5);expect(pop.actor).toMatchObject({phase:'miss',releaseWitness:false,bridge:{active:false}});await h([R,U],42);land=await untilMailbag(j,h,[R],s=>s.ground&&s.vy>=0,100);expect([29,32]).toContain(land.f);await shot('actual-held-clasp-no-deck');await mailbagRetry(j,h);await catchMailbagRing(j,h);await popMailbag(j,h);land=await untilMailbag(j,h,[R],s=>s.ground&&s.vy>=0,100);expect([29,32]).toContain(land.f);expect(land.actor).toMatchObject({phase:'miss',earned:false,bridge:{active:false}});await shot('actual-hook-alone-no-clasp');await mailbagRetry(j,h);}
 await catchMailbagRing(j,h,name=>shot('late-'+name));await popMailbag(j,h);await h([R],20);await h([R,U],1);expect((await mailbagState(j.page)).actor).toMatchObject({phase:'miss',earned:false,bridge:{active:false}});land=await untilMailbag(j,h,[R],s=>s.ground&&s.vy>=0,100);expect([29,32]).toContain(land.f);await shot('actual-late-safe-catch');await mailbagRetry(j,h);expect(await netRaw(j.page)).toBe(raw);expect(await netWrites(j.page)).toBe(n);
 await catchMailbagRing(j,h,name=>shot('success-'+name));await popMailbag(j,h,true,shot);await releaseMailbag(j,h,shot);await shot('actual-far-tag-before-read');
 const before=await snowSlot(j.page),count=await netWrites(j.page);expect(before).toMatchObject({slot:0,disposable:false});expect(before.save.flags[DISCOVER]).toBeUndefined();await h([U],1);await h([],5);const saved=await snowSlot(j.page);expect(saved.json).toEqual({...before.save,time:before.save.time+1,flags:{...before.save.flags,[DISCOVER]:1}});expect(saved.other).toEqual(before.other);expect(await netWrites(j.page)).toBe(count+1);expect((await mailbagState(j.page)).actor).toMatchObject({phase:'earned',earned:true,bridge:{active:true}});await shot('actual-earned-address-tag');
 await h([U],30);await h([],4);await h([U],1);await h([],5);expect(await netRaw(j.page)).toBe(saved.raw);expect(await netWrites(j.page)).toBe(count+1);return saved;
}
async function roundTrip(j:TrackNative,h:Stroke,info:TestInfo){await mailbagBottom(j,h);await downMailbag(j,h,SCREE,3);await screeBank(j,h);await captureTrack(j,info,'210-actual-Scree-old-bank');await screeMouth(j,h);await upMailbag(j,h,MAILBAG);await stay(j,h,32);await mailbagRetry(j,h);await mailbagRoofReturn(j,h);}
test('210: actual lawful old Watch Board secret, genuine native contact and fresh airborne clasp, safe early held late misses, actual supported deck and receipt reload four reciprocal paths',async({page},info)=>{
 await watchNetWrites(page);const j=await mailbagBoot(page,BOARD,{flags:{...flags,'map:pamir':1,'map:secrets':1}}),h=continuousTrackKeys(j);
 await page.evaluate(()=>{const g=(window as unknown as FannWindow).__game;g.settings.quality=5;Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});g.saveSettings();g.onQuality?.();});
 expect(await mailbagState(page)).toMatchObject({room:BOARD});const contour=await page.evaluate(solid=>{
   const p=(window as unknown as FannWindow).__game.scene as Play;
   const removed=[[0,0],[0,3],[1,3],[1,4]];
   return {shape:p.def.footprint?.join('/'),solid:removed.every(([x,y])=>p.def.rows.slice(y*17,(y+1)*17).every((r,i)=>
     r.slice(x*30,(x+1)*30)==='#'.repeat(30)&&Array.from({length:30},(_,j)=>p.map.get(x*30+j,y*17+i)).every(t=>t===solid)))};
 },T.SOLID);
 expect(contour).toEqual({shape:'01/11/01/00/00',solid:true});
 const mapExpected=(entered:boolean)=>{
  const boardPaint='rgba(154,216,255,'+(entered?'0.28':'0.42')+')';
  return {room:entered?MAILBAG:BOARD,visible:true,mapped:1,secretHints:1,unchanged:true,
   targets:[[21,-2],[21,-1],[22,-1]].map(cell=>({cell,paints:entered?['rgba(154,216,255,0.42)']:[]})),
   hole:{cell:[22,-2],paints:[]},board:[[20,-4],[19,-3],[20,-3],[20,-2]].map(cell=>({cell,paints:[boardPaint]}))};
 };
 // Positive control: the old public Turn mouth is one cell row ABOVE
 // the secret. Physically approach its own aperture and sample an actual render.
 const upperFace=[59,23,1,5] as const;
 await sixFine(j,57,28,h);await h([],12);
 const upper=await trackTenRead(page,[upperFace],true);
 expect(upper).toMatchObject({room:BOARD,f:28,...safeTrack,preview:TURN,tiles:[rawOpen(upperFace)]});
 expect(upper.gates).toContainEqual(gate(upperFace,'design:rear',false));
 expect(upper.visits).toContain(TURN);expect(upper.visits).not.toContain(MAILBAG);
 const upperView=await page.evaluate(()=>{
   const p=(window as unknown as FannWindow).__game.scene as Play;
   const c=(p as unknown as {adjacent?:{current?:{x:number;y:number;dx:number;dy:number;room:Play['def'];routes:{x:number;y:number;w:number;h:number;verticalTravel:boolean;gates:string[]}[]}}}).adjacent?.current;
   if(!c)return null;
   return {id:c.room.id,secret:c.room.secret===true,origin:[c.room.x,c.room.y],
     cell:[c.x,c.y],direction:[c.dx,c.dy],mouth:c.room.rows.slice(57,62).map(row=>row[0]),routes:c.routes};
 });
 expect(upperView).toEqual({id:TURN,secret:false,origin:[21,-6],cell:[960,272],direction:[1,0],
   mouth:Array(5).fill('.'),routes:[23,24,25,26].map(y=>({x:59,y,w:2,h:2,verticalTravel:false,gates:['design:rear']}))});
 await captureTrack(j,info,'210-actual-old-Turn-public-portal-positive-preview');
 const first=await mailbagMap(j,h,()=>captureTrack(j,info,'210-actual-Watch-Board-hidden-map'));
 expect(first).toMatchObject(mapExpected(false));expect(first.visited).not.toContain(MAILBAG);
 await boardMouth(j,h);
 // Input helpers advance simulation without drawing; adjacent.current can
 // otherwise still refer to the upper Turn portal rendered before descent.
 // Keep the strict null expectation at the real lower mouth AFTER a render.
 const cachedBeforeRender=(await mailbagState(page)).preview;
 const lower=await trackTenRead(page,[F.board],true);
 expect(lower).toMatchObject({room:BOARD,f:45,...safeTrack,preview:null,tiles:[rawOpen(F.board)]});
 expect(lower.gates).toContainEqual(gate(F.board,ENTRY,false));
 expect(lower.visits).not.toContain(MAILBAG);
 await info.attach('210-preview-real-upper-and-lower',{body:JSON.stringify({upper,upperView,cachedBeforeRender,lower}),contentType:'application/json'});
 const mouth=await mailbagMap(j,h,()=>captureTrack(j,info,'210-actual-Watch-Board-hidden-mouth-map'));
 expect(mouth).toMatchObject(mapExpected(false));expect(mouth.visited).not.toContain(MAILBAG);
 await captureTrack(j,info,'210-actual-Watch-Board-hidden-mouth');
 await throughMailbag(j,h,R,MAILBAG,11);expect(await mailbagState(page)).toMatchObject({room:MAILBAG,secret:true});
 const discovered=await mailbagMap(j,h,()=>captureTrack(j,info,'210-actual-Mailbag-discovered-map'));
 expect(discovered).toMatchObject({...mapExpected(true),secret:true,origin:[21,-2],shape:'10/11'});expect(discovered.visited).toContain(MAILBAG);
 await info.attach('mailbag-real-render-evidence',{body:JSON.stringify({first,mouth,discovered}),contentType:'application/json'});
 await mailbagControl(j,h);const saved=await puzzle(j,h,info,'keyboard');await roundTrip(j,h,info);
 const current=await mailbagState(page);expect(current).toMatchObject({room:BOARD,...safeTrack,flags:saved.save.flags,coins:saved.save.coins,collected:saved.save.collected,saveId:BOARD});expect(current.visits).not.toContain(BASKET);expect(current.frescoes).toEqual(saved.save.frescoes);expect(await j.boot()).toMatchObject({room:BOARD,hp:5});await boardMouth(j,h);await throughMailbag(j,h,R,MAILBAG,11);expect(await mailbagState(page)).toMatchObject({room:MAILBAG,flags:{[DISCOVER]:1},actor:{bridge:{active:true}}});await mailbagControl(j,h);await mailbagBottom(j,h);await farMailbagRise(j,h);const reloadRaw=await netRaw(page),reloadWrites=await netWrites(page);await h([U],1);await h([],10);expect(await netRaw(page)).toBe(reloadRaw);expect(await netWrites(page)).toBe(reloadWrites);await captureTrack(j,info,'210-actual-reload-earned-tag-no-repeat');await mailbagBottom(j,h);await downMailbag(j,h,SCREE,3);await screeBank(j,h);expect(await mailbagState(page)).toMatchObject({room:SCREE,...safeTrack,flags:{[DISCOVER]:1},coins:saved.save.coins,collected:saved.save.collected});
});
test('210: trusted rotated touch native ring and airborne clasp, both physical misses, real deck and immediate receipt with reciprocal paths without keyboard during trial',async({browser,baseURL},info)=>{
 const c=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{const page=await c.newPage();await watchNetWrites(page);await auditTouches(page);const j=await mailbagBoot(page);const k=continuousTrackKeys(j);await boardMouth(j,k);await throughMailbag(j,k,R,MAILBAG,11);await k([],3);
 const touch=new FannTouch(page,await c.newCDPSession(page));let held=0;const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
 const h:Stroke=async(keys,n)=>{const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(C)?BIT.dash:0);
 if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(C))await touch.button('dash');if(bits)await touch.mask(bits);held=bits;}await j.drive([],n);};
 await mailbagControl(j,h);const saved=await puzzle(j,h,info,'touch');await roundTrip(j,h,info);await h([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);expect(await mailbagState(page)).toMatchObject({room:BOARD,...safeTrack,flags:saved.save.flags,coins:saved.save.coins,collected:saved.save.collected});
 }finally{await c.close();}
});
test('210: independent old lawful Watch Board and Scree archived roots, strict numeric receipt and missing visits never synthesize ledger or old postal proof',async({browser,baseURL})=>{
 for(const c of [
 {visited:[...boardVisits,MAILBAG],flags,want:MAILBAG},
 {visited:boardVisits,flags,want:BOARD},
 {visited:[...boardVisits,MAILBAG],flags:{...flags,[BOSS]:'1' as unknown as number},bosses:['nahang','bronze','dark'],want:null},
 {visited:[...screeVisits,MAILBAG],flags:{...flags,[DISCOVER]:1},want:MAILBAG},
 {visited:[...screeVisits,MAILBAG],flags:{...flags,[DISCOVER]:true as unknown as number},want:SCREE},
 {visited:[...screeVisits,MAILBAG],flags:{...flags,[DISCOVER]:'1' as unknown as number},want:SCREE},
 {visited:[MAILBAG],flags:{...flags,[DISCOVER]:1},want:null},
 ]){const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});try{const page=await ctx.newPage();await watchNetWrites(page);const j=await mailbagBoot(page,MAILBAG,{visited:c.visited,flags:c.flags,...(c.bosses?{bosses:c.bosses}:{})});const s=await mailbagState(page);if(c.want)expect(s).toMatchObject({room:c.want,...safeTrack});else expect(s.room).not.toBe(MAILBAG);const raw=await netRaw(page);await j.boot();expect(await mailbagState(page)).toMatchObject({room:s.room,...safeTrack});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(0);}finally{await ctx.close();}}
});
test('210: actual Board/Mailbag sides independently require owned Hook and canonical Leopard, malformed raw proof physically denies and ordinary Hook-only return works',async({page},info)=>{
 const j=await mailbagBoot(page),h=continuousTrackKeys(j);await boardMouth(j,h);
 const set=(what:'hook'|'boss'|'raw',v:number|string)=>page.evaluate(({what,v,BOSS})=>{const p=(window as unknown as FannWindow).__game.scene as Play;if(what==='hook')p.save.abilities=v?['hook']:[];else if(what==='raw')p.save.abilities=v as unknown as typeof p.save.abilities;else {p.save.bosses=p.save.bosses.filter(b=>b!=='leopard');p.save.flags[BOSS]=v as number;}},{what,v,BOSS});
 const cold=async(room:string,face:readonly[number,number,number,number],dir:string,retreat:number,f:number)=>{
  for(const [what,v] of [['hook',0],['boss',0],['boss','1'],['raw','hook']] as const){await set(what,v);await h([],30);await h([dir],65);await h([],5);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,ENTRY,true));expect(s.tiles).toEqual([rawOpen(face)]);await captureTrack(j,info,'210-actual-cold-'+room+'-'+what+'-'+String(v));await sixFine(j,retreat,f,h);await set(what==='raw'?'hook':what,1);await untilTen(j,[],s=>s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.allowed&&!g.closed&&!g.physical),45,h,1);}
 };
 await cold(BOARD,F.board,R,56.5,45);await throughMailbag(j,h,R,MAILBAG,11);await sixFine(j,3.5,11,h);await cold(MAILBAG,F.west,L,3.5,11);await throughMailbag(j,h,L,BOARD,45);await boardReturn(j,h);expect(await mailbagState(page)).toMatchObject({room:BOARD,...safeTrack,abilities:['hook']});
});
test('210: historical exact numeric1 alone physically admits both old Scree directions without any kit, malformed values cold and old Shield untouched',async({page},info)=>{
 const j=await mailbagBoot(page,SCREE),h=continuousTrackKeys(j);expect(await mailbagState(page)).toMatchObject({room:SCREE,...safeTrack});await screeMouth(j,h);
 await page.evaluate(()=>{const p=(window as unknown as FannWindow).__game.scene as Play;p.save.abilities=[];p.save.bosses=p.save.bosses.filter(b=>b!=='leopard');p.save.flags['boss:leopard']=0;});
 const set=(v:number|string|boolean)=>page.evaluate(({DISCOVER,v})=>{((window as unknown as FannWindow).__game.scene as Play).save.flags[DISCOVER]=v as number;},{DISCOVER,v});
 const cold=async(room:string,face:readonly[number,number,number,number],down:boolean)=>{for(const v of [true,2,'1',-1,0]){await set(v);await h([],30);if(down){await h([D,J],1);await stay(j,h,33);}else{await h([J],22);await stay(j,h,3);}await h([],8);const s=await trackTenRead(page,[face],true);expect(s).toMatchObject({room,...safeTrack,preview:null});expect(s.gates).toContainEqual(gate(face,DISCOVER,true));expect(s.tiles).toEqual([rawOpen(face)]);await captureTrack(j,info,'210-actual-cold-receipt-'+room+'-'+String(v));if(down)await sixHop(j,44.5,32,h);}await set(1);await untilTen(j,[],s=>s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.allowed&&!g.closed&&!g.physical),45,h,1);};
 await cold(SCREE,F.scree,false);await upMailbag(j,h,MAILBAG);await stay(j,h,32);await cold(MAILBAG,F.bottom,true);await downMailbag(j,h,SCREE,3);await screeBank(j,h);expect(await mailbagState(page)).toMatchObject({room:SCREE,abilities:[],...safeTrack,flags:{[DISCOVER]:1,[BOSS]:0}});expect((await mailbagState(page)).visits).not.toContain(BOARD);
});
test('210: all four actual AABB gate overlaps revoke without pinching and true reciprocal restore',async({page},info)=>{
 const j=await mailbagBoot(page,BOARD,{flags:{...flags,[DISCOVER]:1}}),h=continuousTrackKeys(j);
 const alter=(flag:string,warm:boolean)=>page.evaluate(({flag,warm,ENTRY,DISCOVER})=>{const p=(window as unknown as FannWindow).__game.scene as Play;if(flag===ENTRY)p.save.abilities=warm?['hook']:[];else p.save.flags[DISCOVER]=warm?1:'1' as unknown as number;},{flag,warm,ENTRY,DISCOVER});
 const closeThenOpen=async(face:readonly[number,number,number,number],flag:string)=>{await h([],8);expect((await trackTenRead(page)).gates).toContainEqual(gate(face,flag,true));await alter(flag,true);await untilTen(j,[],s=>s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.allowed&&!g.closed&&!g.physical),45,h,1);};
 const overlap=async(room:string,face:readonly[number,number,number,number],flag:string,keys:string[],retreat?:[number,number])=>{await h([],2);let s=await trackTenRead(page);for(let i=0;i<70&&!s.gates.some(g=>g.x===face[0]&&g.y===face[1]&&g.overlaps);i++){await h(keys,1);s=await trackTenRead(page);}expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:true}));await alter(flag,false);await h(keys,1);s=await trackTenRead(page);expect(s).toMatchObject({room,hp:5,clip:false});expect(s.gates).toContainEqual(expect.objectContaining({flag,x:face[0],y:face[1],overlaps:true,closed:false,allowed:false}));await captureTrack(j,info,'210-actual-overlap-'+room+'-'+face[1]);if(retreat){await sixFine(j,...retreat,h);await closeThenOpen(face,flag);}else if(keys[0]===J){await stay(j,h,3);await closeThenOpen(face,flag);}else await alter(flag,true);};
 await boardMouth(j,h);await overlap(BOARD,F.board,ENTRY,[R],[56.5,45]);await throughMailbag(j,h,R,MAILBAG,11);await sixFine(j,3.5,11,h);await overlap(MAILBAG,F.west,ENTRY,[L],[3.5,11]);await throughMailbag(j,h,L,BOARD,45);await sixFine(j,56.5,45,h);await throughMailbag(j,h,R,MAILBAG,11);await mailbagControl(j,h);await mailbagBottom(j,h);
 await overlap(MAILBAG,F.bottom,DISCOVER,[D,J]);await untilTen(j,[D,J],s=>s.room===SCREE,100,h,1);await stay(j,h,3);await overlap(SCREE,F.scree,DISCOVER,[J]);await upMailbag(j,h,MAILBAG);await stay(j,h,32);await mailbagRetry(j,h);await mailbagRoofReturn(j,h);expect(await mailbagState(page)).toMatchObject({room:BOARD,...safeTrack,flags:{[DISCOVER]:1},abilities:['hook']});
});
test('210: grounded clasp and ordinary dry maintenance far tag with Star fake Hook award nothing, old postal/ledger flags unchanged',async({page},info)=>{
 await watchNetWrites(page);const j=await mailbagBoot(page,BOARD,{flags:{...flags,'ab:hook':1}},true),h=continuousTrackKeys(j);await boardMouth(j,h);await throughMailbag(j,h,R,MAILBAG,11);await mailbagControl(j,h);await page.evaluate(()=>{((window as unknown as FannWindow).__game.scene as Play).save.abilities=[];});const raw=await netRaw(page),n=await netWrites(page);expect(await mailbagState(page)).toMatchObject({star:true,hasHook:false,abilities:[]});await h([U],1);await h([],8);expect((await mailbagState(page)).actor).toMatchObject({phase:'idle',earned:false,hookWitness:false,releaseWitness:false});
 await mailbagBottom(j,h);await farMailbagRise(j,h);await h([U],1);await h([],10);expect(await mailbagState(page)).toMatchObject({room:MAILBAG,f:27,...safeTrack,actor:{phase:'idle',earned:false,hookWitness:false,bridge:{active:false}}});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(n);await captureTrack(j,info,'210-actual-direct-far-tag-no-proof');await farMailbagBack(j,h);expect(await mailbagState(page)).toMatchObject({room:MAILBAG,f:28,...safeTrack});
});
