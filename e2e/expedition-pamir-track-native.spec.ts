import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BACK,TRACK,BEACON,TRACK2,ROPE,BOSS,HOOK,D,J,L,R,U,historic,oldBosses,oldHistory,oldFlags,
 oldRear,oldTrack,trackRead,trackInventory,safeTrack,trackGate,ropeGate,rawOpen,netRaw,netWrites,watchNetWrites,
 isolateTrackKit,revokeTrackProof,restoreTrackProof,captureTrack,dryTrackWalk,untilTrack,freshTrack,rearTrackApproach,rearTrackReturn,rearToTrack,trackToRear,trackLookout,fromTrackLookout,trackToLaunch,trackLaunchToUpper,trackInitial,startSled,boardSled,trackNetRecover,trackNetRecoverTouch,continuousTrackKeys,sledFalseRelease,sledWindow,sledLandMarker,readTrackMarker,markReturnLaunch,type Stroke} from './fixtures/pamir-track-native';
quietPassages();
test.use({serviceWorkers:'block'});test.setTimeout(240_000);
const FACES={back:[119,23,1,5],track:[0,6,1,5],track2:[59,40,1,5],rope:[13,50,4,1],
 bowl:[0,6,1,5],turn:[73,169,4,1],beacon:[30,108,1,5]} as const;

test('192: lawful old Rear stays available independently; Track archives require actual visited root and genuine Hook plus Leopard',async({browser,baseURL})=>{
 const cases=[
  {label:'old Rear canonical',room:BACK,saveId:BACK,visited:oldHistory,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:BACK},
  {label:'old Rear no Hook',room:BACK,saveId:BACK,visited:oldHistory,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'old Rear no Leopard',room:BACK,saveId:BACK,visited:oldHistory,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'Track genuine boss-list root',room:TRACK,saveId:TRACK,visited:[...oldHistory,TRACK],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK},
  {label:'Track historical numeric victory proof',room:TRACK,saveId:TRACK,visited:[...oldHistory,TRACK],abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK},
  {label:'Track historical true victory proof',room:TRACK,saveId:TRACK,visited:[...oldHistory,TRACK],abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK},
  {label:'Track missing Hook with raw fake',room:TRACK,saveId:BACK,visited:[...oldHistory,TRACK],abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'Track missing Leopard with raw string',room:TRACK,saveId:BACK,visited:[...oldHistory,TRACK],abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'old Observatory-only Rear lower archive',room:BACK,saveId:BACK,visited:[BEACON,BACK],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:BACK},
  {label:'Track independent Observatory root with strict shutter',room:TRACK,saveId:TRACK,visited:[BEACON,BACK,TRACK],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK},
  {label:'Track address not actual visit',room:TRACK,saveId:BACK,visited:oldHistory,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:BACK},
  {label:'Track naked root not valid despite Hook/Leopard',room:TRACK,saveId:TRACK,visited:[TRACK],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===BACK?await oldRear(page,extra):await oldTrack(page,extra);
   const s=await trackRead(page);expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});

for(const missing of ['hook','leopard'] as const)test('192: real old Rear approach and Track retreat deny missing '+missing+' independently, counterfeit raw proof cannot open or preview',async({page},info)=>{
 await watchNetWrites(page);
 const j=await oldRear(page),raw=await netRaw(page),writes=await netWrites(page),start=await trackRead(page);
 expect(start).toMatchObject({room:BACK,f:11,...safeTrack});
 await rearTrackApproach(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([R],80);await j.drive([],12);const cold=await trackRead(page,[FACES.back],true);
 expect(cold).toMatchObject({room:BACK,f:28,...safeTrack,preview:null});
 expect(cold.gates).toContainEqual(trackGate(FACES.back,true));expect(cold.tiles).toEqual([rawOpen(FACES.back)]);
 expect(cold.x).toBeCloseTo(119-5/16,1);
 if(missing==='hook'){expect(cold.abilities).not.toContain('hook');expect(cold.flags[HOOK]).toBe(1);}
 else{expect(cold.bosses).not.toContain('leopard');expect(cold.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'192-actual-cold-Rear-side-'+missing);
 await dryTrackWalk(j,BACK,115.5,28);await restoreTrackProof(page,missing);await j.drive([],45);await rearToTrack(j);
 expect((await trackRead(page,[FACES.track],true)).gates).toContainEqual(trackGate(FACES.track,false));
 await dryTrackWalk(j,TRACK,4.5,11);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([L],70);await j.drive([],12);
 const shut=await trackRead(page,[FACES.track],true);
 expect(shut).toMatchObject({room:TRACK,f:11,...safeTrack,preview:null});
 expect(shut.tiles).toEqual([rawOpen(FACES.track)]);expect(shut.gates).toContainEqual(trackGate(FACES.track,true));expect(shut.x).toBeCloseTo(1+5/16,1);
 await captureTrack(j,info,'192-actual-cold-Track-return-'+missing);
 await dryTrackWalk(j,TRACK,4.5,11);await restoreTrackProof(page,missing);await j.drive([],45);await trackToRear(j);await rearTrackReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('192: from actual lawful old Watch Rear normal save, owned Hook and Leopard alone keep old side seam reciprocal with next strict mouth and earned-only Rope hatch',async({page},info)=>{
 await watchNetWrites(page);const j=await oldRear(page),raw=await netRaw(page),writes=await netWrites(page),old=await trackRead(page);
 expect(old).toMatchObject({room:BACK,f:11,...safeTrack});
 expect(old.gates).toEqual(expect.arrayContaining([
  expect.objectContaining({flag:'all:boss:dark,ab:double',x:0,y:6,closed:false}),
  expect.objectContaining({flag:'all:boss:dark,ab:double',x:73,y:169,closed:false}),
  expect.objectContaining({flag:'all:boss:leopard,p_observatory_shutter',x:30,y:108,closed:true}),
 ]));
 await isolateTrackKit(page,true);await j.drive([],5);
 const oldGates=await trackRead(page,[FACES.bowl,FACES.turn,FACES.beacon]);
 expect(oldGates.gates).toEqual(expect.arrayContaining([
  expect.objectContaining({flag:'all:boss:dark,ab:double',x:0,y:6,closed:true}),
  expect.objectContaining({flag:'all:boss:dark,ab:double',x:73,y:169,closed:true}),
  expect.objectContaining({flag:'all:boss:leopard,p_observatory_shutter',x:30,y:108,closed:true}),
 ]));
 await rearTrackApproach(j);await captureTrack(j,info,'192-actual-old-Rear-new-dry-approach');
 await rearToTrack(j);const entered=await trackRead(page,[FACES.track,FACES.track2,FACES.rope],true);
 expect(entered).toMatchObject({room:TRACK,f:11,...safeTrack,abilities:['hook'],shape:'11/10/11',futureMarkers:0,futureMarkerEntities:1,stops:0});
 expect(entered.tiles).toEqual([rawOpen(FACES.track),rawOpen(FACES.track2),rawOpen(FACES.rope)]);
 expect(entered.gates).toContainEqual(ropeGate(FACES.rope,true));expect(entered.gates).toContainEqual(trackGate(FACES.track,false));expect(entered.gates).toContainEqual(trackGate(FACES.track2,false));expect(entered.visits).not.toContain(TRACK2);expect(entered.visits).not.toContain(ROPE);
 await captureTrack(j,info,'192-actual-first-Track-entry-Hook-only-before-trial');
 await trackToRear(j);await rearTrackReturn(j);
 expect(await trackRead(page)).toMatchObject({room:BACK,f:11,...safeTrack,abilities:['hook']});
 expect(changedKit(await trackRead(page))).toEqual({...trackInventory(old),abilities:['hook']});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});
function changedKit(s:Awaited<ReturnType<typeof trackRead>>){return trackInventory(s);}

test('192: true moving-body overlap holds the warm side shutter until clear without clipping, both directions close and reopen from real old route',async({page},info)=>{
 await watchNetWrites(page);const j=await oldRear(page),raw=await netRaw(page),writes=await netWrites(page);
 await rearTrackApproach(j);
 async function overlap(room:string,dir:string,x:number,y:number,missing:'hook'|'leopard'){
  await page.keyboard.down(dir);
  try{
   let found=false;let s=await trackRead(page);
   for(let t=0;t<100;t++){
    await j.drive([],1);s=await trackRead(page);
    if(s.room===room&&s.gates.some(g=>g.x===x&&g.y===y&&g.overlaps)){found=true;break;}
   }
   expect(found,JSON.stringify(s)).toBe(true);
   expect(s.clip).toBe(false);
   await revokeTrackProof(page,missing);await j.drive([],1);
   const held=await trackRead(page);
   expect(held).toMatchObject({room,hp:5,deaths:0,clip:false});
   expect(held.gates).toContainEqual(expect.objectContaining({x,y,allowed:false,closed:false,overlaps:true}));
  }finally{await page.keyboard.up(dir);}
 }
 await overlap(BACK,R,119,23,'hook');
 await untilTrack(j,[L],s=>s.room===BACK&&s.x<=115.5,100);await j.drive([],8);
 let cold=await trackRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.back,true));expect(cold.preview).toBeNull();
 await restoreTrackProof(page,'hook');await j.drive([],45);await rearToTrack(j);await dryTrackWalk(j,TRACK,4.5,11);
 await overlap(TRACK,L,0,6,'leopard');
 await untilTrack(j,[R],s=>s.room===TRACK&&s.x>=4.5,100);await j.drive([],8);
 cold=await trackRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.track,true));expect(cold.preview).toBeNull();
 await captureTrack(j,info,'192-genuine-overlap-cleared-and-track-physical-shutter-closed');
 await restoreTrackProof(page,'leopard');await j.drive([],45);await trackToRear(j);await rearTrackReturn(j);
 expect(await trackRead(page)).toMatchObject({room:BACK,...safeTrack});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('192: actual sled unboarded timeout, early and reversed late ordinary jump misses hit real net, short retries then timely real release unfolds deck and reads mark',async({page},info)=>{
 await watchNetWrites(page);const j=await oldRear(page),raw=await netRaw(page),writes=await netWrites(page),old=await trackRead(page);
 await isolateTrackKit(page,true);await rearTrackApproach(j);await rearToTrack(j);
 await trackLookout(j);await j.drive([],22);await captureTrack(j,info,'192-actual-windy-upper-sign-sled-direction');
 await fromTrackLookout(j);await trackToLaunch(j);
 expect(await trackRead(page)).toMatchObject({room:TRACK,f:43,...safeTrack,actor:trackInitial});
 await captureTrack(j,info,'192-actual-sled-launch-before-any-input');
 await page.keyboard.down(U);
 try{
  await j.drive([],1);expect((await trackRead(page)).actor?.phase).toBe('ready');
  await j.drive([],210);expect((await trackRead(page)).actor).toMatchObject({phase:'idle',rideDistance:0,released:false,deckOpen:false});
 }finally{await page.keyboard.up(U);}
 await startSled(j);await boardSled(j,j.drive,23);await untilTrack(j,[],s=>s.x>=24.5&&s.actor?.sled.riding===true,100,j.drive,1);
 const hold=continuousTrackKeys(j);const early=await trackRead(page);
 await captureTrack(j,info,"192-actual-outbound-before-window-tab");
 await sledFalseRelease(j,hold);await hold([],2);await captureTrack(j,info,'192-actual-early-release-failed-net-f48');
 await trackNetRecover(j);expect((await trackRead(page)).roomTime-early.roomTime).toBeLessThan(250);await captureTrack(j,info,'192-actual-early-short-return-to-lever');
 await startSled(j);await boardSled(j);
 await untilTrack(j,[],s=>s.actor?.phase==='returning'&&s.actor.direction===-1&&s.actor.sled.riding===true,130,j.drive,1);await j.drive([],2);const late=await trackRead(page);
 await captureTrack(j,info,"192-actual-reversed-tab-before-late-release");
 await sledFalseRelease(j,hold);await hold([],2);await captureTrack(j,info,'192-actual-late-reversed-release-failed-net-f48');
 await trackNetRecover(j);expect((await trackRead(page)).roomTime-late.roomTime).toBeLessThan(250);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await startSled(j);await boardSled(j);const window=await sledWindow(j,hold);expect(window.actor?.released).toBe(false);
 await captureTrack(j,info,'192-actual-window-flag-speed-forward-before-turn');
 await sledLandMarker(j,hold,name=>captureTrack(j,info,name));await hold([],3);
 await captureTrack(j,info,'192-actual-real-landing-opened-deck');
 const answer=await readTrackMarker(j,j.drive,name=>captureTrack(j,info,name));
 expect(changedKit(answer)).toEqual({...trackInventory(old),abilities:['hook']});
 await captureTrack(j,info,'192-actual-sled-mark-readable-no-durable-reward');
 const future=await trackRead(page,[FACES.track2,FACES.rope],true);
 expect(future.tiles).toEqual([rawOpen(FACES.track2),rawOpen(FACES.rope)]);
 expect(future.gates).toContainEqual(ropeGate(FACES.rope,true));expect(future.gates).toContainEqual(trackGate(FACES.track2,false));expect(future.visits).not.toContain(TRACK2);expect(future.visits).not.toContain(ROPE);expect(future.futureMarkers).toBe(0);
 await freshTrack(j,[U],1,10);expect((await trackRead(page)).toast).toContain('returning sled never travelled empty');
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await markReturnLaunch(j);await trackLaunchToUpper(j);await trackToRear(j);await rearToTrack(j);
 expect((await trackRead(page)).actor).toMatchObject(trackInitial);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('192: trusted rotated touch real side entry, early and late net recovery, precise fresh ordinary release and true opened deck/mark',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await oldRear(page),raw=await netRaw(page),writes=await netWrites(page),old=await trackRead(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  await isolateTrackKit(page,true);await rearTrackApproach(j);let base=await audit();await rearToTrack(j,stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});await stroke([],4);
  await trackToLaunch(j);base=await audit();
  await startSled(j,stroke);await boardSled(j,stroke,23);await untilTrack(j,[],s=>s.x>=24.5&&s.actor?.sled.riding===true,100,stroke,1);
  await captureTrack(j,info,"192-portrait-native-outbound-or-return-tab-"+(await trackRead(page)).actor!.phase);
  await sledFalseRelease(j,stroke);await stroke([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await captureTrack(j,info,'192-portrait-real-early-release-net-f48');
  await trackNetRecoverTouch(j,stroke);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});base=await audit();
  await startSled(j,stroke);await boardSled(j,stroke);
  await untilTrack(j,[],s=>s.actor?.phase==='returning'&&s.actor.sled.riding===true,130,stroke,1);await stroke([],2);
  await captureTrack(j,info,"192-portrait-native-outbound-or-return-tab-"+(await trackRead(page)).actor!.phase);
  await sledFalseRelease(j,stroke);await stroke([],3);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await captureTrack(j,info,'192-portrait-real-late-reversal-net-f48');
  await trackNetRecoverTouch(j,stroke);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});base=await audit();
  await startSled(j,stroke);await boardSled(j,stroke);await sledWindow(j,stroke);
  await captureTrack(j,info,'192-portrait-real-forward-release-window');
  await sledLandMarker(j,stroke,name=>captureTrack(j,info,name));
  const result=await readTrackMarker(j,stroke,name=>captureTrack(j,info,'portrait-'+name));
  expect(changedKit(result)).toEqual({...trackInventory(old),abilities:['hook']});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  await captureTrack(j,info,'192-portrait-real-read-sled-letter-memory',10);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});
