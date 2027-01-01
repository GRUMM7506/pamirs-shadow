import { quietPassages } from './quiet-passages';
import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BOSS,HOOK,oldTrack,oldBosses,historic,oldHistory,oldFlags,trackRead,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,dryTrackWalk,trackLaunchToUpper,trackToRear,rearTrackReturn,continuousTrackKeys,startSled,boardSled,sledWindow,sledLandMarker,readTrackMarker,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {BACK,TRACK,TRACK2,TRACK3,ROPE,BEACON,D,R,L,J,U,oldTrackTwo,trackTwoRead,trackOneEarnedDeck,oneToCollar,untilTwo,twoToOne,twoInitial,oneCollarToNet,oneNetToLever,trackOneToTwo,twoInventory,twoFine,waitGust,gustGap,twoLowerRetry,twoLowerRetryTouch,twoUpperRetry,twoUpperRetryTouch,twoLowerToUpper,twoUpperToLower} from './fixtures/pamir-track-two-native';
quietPassages();
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('193: imported Track Two checkpoint requires genuine rooted Track One, canonical Hook and Leopard and actual visited linkage; old Track One independent',async({browser,baseURL})=>{
 const cases=[
  {label:'old rooted Track One without second visit',room:TRACK,saveId:TRACK,visited:[...oldHistory,TRACK],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK},
  {label:'rooted Track Two old Bowl route',room:TRACK2,saveId:TRACK2,visited:[...oldHistory,TRACK,TRACK2],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK2},
  {label:'historical numeric Leopard',room:TRACK2,saveId:TRACK2,visited:[...oldHistory,TRACK,TRACK2],abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK2},
  {label:'historical true Leopard',room:TRACK2,saveId:TRACK2,visited:[...oldHistory,TRACK,TRACK2],abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK2},
  {label:'independent old Beacon root',room:TRACK2,saveId:TRACK2,visited:[BEACON,BACK,TRACK,TRACK2],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK2},
  {label:'missing owned Hook with raw fake',room:TRACK2,saveId:BACK,visited:[...oldHistory,TRACK,TRACK2],abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing actual Leopard with string flag',room:TRACK2,saveId:BACK,visited:[...oldHistory,TRACK,TRACK2],abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'missing actual Track Two visit',room:TRACK2,saveId:TRACK,visited:[...oldHistory,TRACK],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK},
  {label:'skipped Track One visit',room:TRACK2,saveId:BACK,visited:[...oldHistory,TRACK2],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:BACK},
  {label:'naked mutual visited loop',room:TRACK2,saveId:TRACK2,visited:[TRACK,TRACK2],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK?await oldTrack(page,extra):await oldTrackTwo(page,extra),s=await trackTwoRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK2);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});

const FACES={one:[59,40,1,5],two:[0,23,1,5],track03:[73,0,4,1],rope:[13,50,4,1]} as const;

for(const missing of ['hook','leopard'] as const)test('193: actual earned sled route and reciprocal gust room shutter independently deny forged '+missing,async({page},info)=>{
 await watchNetWrites(page);
 const j=await trackOneEarnedDeck(page),raw=await netRaw(page),writes=await netWrites(page);
 await oneToCollar(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([R],70);await j.drive([],12);const cold=await trackTwoRead(page,[FACES.one],true);
 expect(cold).toMatchObject({room:TRACK,f:45,...safeTrack,preview:null});
 expect(cold.gates).toContainEqual(trackGate(FACES.one,true));expect(cold.tiles).toEqual([rawOpen(FACES.one)]);
 expect(cold.x).toBeCloseTo(59-5/16,1);
 if(missing==='hook'){expect(cold.abilities).not.toContain('hook');expect(cold.flags[HOOK]).toBe(1);}
 else{expect(cold.bosses).not.toContain('leopard');expect(cold.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'193-actual-cold-side-old-sled-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);
 await untilTwo(j,[R],s=>s.room===TRACK2,100);await j.drive([],25);
 await dryTrackWalk(j,TRACK2,5.5,28);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([L],75);await j.drive([],12);const reverse=await trackTwoRead(page,[FACES.two],true);
 expect(reverse).toMatchObject({room:TRACK2,f:28,...safeTrack,preview:null,actor:twoInitial});
 expect(reverse.gates).toContainEqual(trackGate(FACES.two,true));expect(reverse.tiles).toEqual([rawOpen(FACES.two)]);
 expect(reverse.x).toBeCloseTo(1+5/16,1);await captureTrack(j,info,'193-actual-cold-reverse-'+missing);
 await restoreTrackProof(page,missing);await dryTrackWalk(j,TRACK2,5.5,28);await j.drive([],45);await twoToOne(j);
 expect(await trackRead(page)).toMatchObject({room:TRACK,f:45,...safeTrack,actor:{phase:'idle',deckOpen:false}});
 await oneCollarToNet(j);await oneNetToLever(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('193: actual previous earned deck leads to genuine gust room; Hook-only cannot bypass old trial via net, safe reciprocal even after sled reset and new strict Track Three roof and future Rope sealed',async({page},info)=>{
 await watchNetWrites(page);const j=await trackOneEarnedDeck(page,true),raw=await netRaw(page),writes=await netWrites(page);
 const before=await trackTwoRead(page,[FACES.one,FACES.rope],true);
 expect(before).toMatchObject({room:TRACK,f:40,...safeTrack,abilities:['hook'],stops:0});
 // The subsequently authored Rope hatch has exact open tiles, but is
 // physically cold without the strict numeric Snow receipt. Keep the old
 // sled/Track Two route independent of that separate progression.
 expect(before.tiles).toEqual([rawOpen(FACES.one),rawOpen(FACES.rope)]);expect(before.gates).toContainEqual(trackGate(FACES.one,false));
 expect(before.flags['design:snow']).not.toBe(1);
 expect(before.gates).toContainEqual(expect.objectContaining({flag:'all:ab:hook,boss:leopard,design:snow',x:13,y:50,w:4,h:1,closed:true,physical:true,allowed:false}));
 expect(before.visits).not.toContain(ROPE);
 await trackOneToTwo(j);const entered=await trackTwoRead(page,[FACES.two,FACES.track03],true);
 expect(entered).toMatchObject({room:TRACK2,f:28,...safeTrack,abilities:['hook'],shape:'0011/1110',stops:0,actor:twoInitial,futureMarkers:0});
 expect(entered.tiles).toEqual([rawOpen(FACES.two),rawOpen(FACES.track03)]);expect(entered.gates).toContainEqual(trackGate(FACES.two,false));expect(entered.gates).toContainEqual(trackGate(FACES.track03,false));
 expect(entered.visits).toContain(TRACK2);expect(entered.visits).not.toContain(TRACK3);expect(entered.visits).not.toContain(ROPE);
 await captureTrack(j,info,'193-actual-first-gust-room-arrival');
 await twoToOne(j);expect(await trackRead(page)).toMatchObject({room:TRACK,f:45,...safeTrack,actor:{phase:'idle',deckOpen:false,released:false}});
 await oneCollarToNet(j);await dryTrackWalk(j,TRACK,49.5,48);
 await j.drive([R,J],80);await j.drive([],12);const blocked=await trackRead(page,[FACES.one],true);
 expect(blocked).toMatchObject({room:TRACK,f:48,...safeTrack,actor:{phase:'idle',deckOpen:false}});expect(blocked.x).toBeLessThan(51);
 await captureTrack(j,info,'193-actual-Hook-only-cannot-bypass-sled');
 await oneNetToLever(j);await trackLaunchToUpper(j);await trackToRear(j);await rearTrackReturn(j);
 expect(await trackRead(page)).toMatchObject({room:BACK,f:11,...safeTrack});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('193: actual side body overlap prevents pinching; both new mouths close after clearing and reopen without altering old sled',async({page},info)=>{
 await watchNetWrites(page);const j=await trackOneEarnedDeck(page),raw=await netRaw(page),writes=await netWrites(page);
 await oneToCollar(j);
 async function overlap(room:string,dir:string,x:number,y:number,missing:'hook'|'leopard'){
  await page.keyboard.down(dir);
  try{
   let s=await trackTwoRead(page);
   for(let t=0;t<100&&!s.gates.some(g=>g.x===x&&g.y===y&&g.overlaps);t++){await j.drive([],1);s=await trackTwoRead(page);}
   expect(s.room).toBe(room);expect(s.gates).toContainEqual(expect.objectContaining({x,y,overlaps:true,closed:false,allowed:true}));
   await revokeTrackProof(page,missing);await j.drive([],1);
   const held=await trackTwoRead(page);expect(held).toMatchObject({room,hp:5,deaths:0,clip:false});
   expect(held.gates).toContainEqual(expect.objectContaining({x,y,overlaps:true,closed:false,allowed:false}));
  }finally{await page.keyboard.up(dir);}
 }
 // Start the exact overlap on a real moving body, not an assigned pose.
 await dryTrackWalk(j,TRACK,58.5,45);
 // From collar the body may already overlap the open edge; first step retreats clear.
 await overlap(TRACK,R,59,40,'hook');
 await untilTwo(j,[L],s=>s.room===TRACK&&s.x<=58.55,100);await j.drive([],8);
 let cold=await trackTwoRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.one,true));expect(cold.preview).toBeNull();
 await restoreTrackProof(page,'hook');await j.drive([],45);await untilTwo(j,[R],s=>s.room===TRACK2,110);await j.drive([],25);
 await dryTrackWalk(j,TRACK2,4.5,28);await overlap(TRACK2,L,0,23,'leopard');
 await untilTwo(j,[R],s=>s.room===TRACK2&&s.x>=4.5,100);await j.drive([],8);
 cold=await trackTwoRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.two,true));expect(cold.preview).toBeNull();
 await captureTrack(j,info,'193-actual-cleared-secondary-side-gate');
 await restoreTrackProof(page,'leopard');await j.drive([],45);await twoToOne(j);await oneCollarToNet(j);await oneNetToLever(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function trialRun(j:TrackNative,info:TestInfo,stroke:Stroke,touch=false,audit?:()=>Promise<{keyboard:number;synthetic:number;maxActive:number}>){
 const p=j.page,tag=touch?'portrait':'actual';let sample=await audit?.();
 const start=await trackTwoRead(p);
 expect(start).toMatchObject({room:TRACK2,f:28,...safeTrack,actor:twoInitial});
 if(touch)await twoFine(j,21.5,28,stroke);else await dryTrackWalk(j,TRACK2,21.5,28);
 await stroke([],3);await stroke([U],1);await stroke([],2);
 expect((await trackTwoRead(p)).actor).toMatchObject({phase:'outward',crossings:0,folded:false});
 const high=await waitGust(j,0,false,stroke);expect(high.actor!.winds[0]).toBeLessThan(0);
 await captureTrack(j,info,'193-'+tag+'-first-flag-before-strong-gust');
 const miss=await gustGap(j,0,1,stroke);
 expect(miss.land.f).toBeGreaterThan(28);expect(miss.land).toMatchObject({room:TRACK2,...safeTrack,actor:{crossings:0,folded:false}});
 await captureTrack(j,info,'193-'+tag+'-first-strong-miss-true-catch');
 const missTime=miss.land.roomTime;
 if(touch)await twoLowerRetryTouch(j,stroke);else await twoLowerRetry(j);
 expect((await trackTwoRead(p)).roomTime-missTime).toBeLessThan(240);
 const low=await waitGust(j,0,true,stroke);expect(low.actor!.winds[0]).toBeLessThan(0);
 await captureTrack(j,info,'193-'+tag+'-first-flag-declining');
 const first=await gustGap(j,0,1,stroke);
 expect(first.land).toMatchObject({room:TRACK2,f:28,...safeTrack,actor:{crossings:1,waningWitnesses:[true],folded:false}});
 await stroke([],4);if(audit)expect(await audit()).toMatchObject({keyboard:sample!.keyboard,synthetic:0,maxActive:2});await twoLowerToUpper(j);
 // Actual helpful second crossing then fresh Up at the second flag reverses the task.
 await dryTrackWalk(j,TRACK2,91.5,10);sample=await audit?.();
 const help=await gustGap(j,1,1,stroke);
 expect(help.land).toMatchObject({room:TRACK2,f:10,...safeTrack,actor:{crossings:2,turnWitness:false,phase:'turn'}});
 await stroke([],4);
 if(touch)await twoFine(j,100.5,10,stroke);else await dryTrackWalk(j,TRACK2,100.5,10);
 await stroke([],3);await stroke([U],1);await stroke([],2);
 expect((await trackTwoRead(p)).actor).toMatchObject({phase:'returning',crossings:2,turnWitness:true,folded:false});
 const highTwo=await waitGust(j,1,false,stroke);expect(highTwo.actor!.winds[1]).toBeGreaterThan(0);
 await captureTrack(j,info,'193-'+tag+'-second-flag-before-strong-opposite-gust');
 const late=await gustGap(j,1,-1,stroke);
 expect(late.land.f).toBe(15);expect(late.land).toMatchObject({room:TRACK2,...safeTrack,actor:{crossings:2,turnWitness:true,folded:false}});
 await captureTrack(j,info,'193-'+tag+'-second-strong-miss-real-upper-net');
 const lateTime=late.land.roomTime;
 if(touch)await twoUpperRetryTouch(j,stroke);else await twoUpperRetry(j);
 expect((await trackTwoRead(p)).roomTime-lateTime).toBeLessThan(240);
 await captureTrack(j,info,'193-'+tag+'-near-lip-return-to-second-flag');
 const lowTwo=await waitGust(j,1,true,stroke);expect(lowTwo.actor!.winds[1]).toBeGreaterThan(0);
 await captureTrack(j,info,'193-'+tag+'-second-flag-declining');
 const last=await gustGap(j,1,-1,stroke);
 expect(last.land).toMatchObject({room:TRACK2,f:10,...safeTrack,actor:{phase:'ready',crossings:3,turnWitness:true,folded:false}});
 expect(last.land.actor!.waningWitnesses[0]).toBe(true);expect(last.land.actor!.waningWitnesses[2]).toBe(true);
 await stroke([],4);
 if(touch)await twoFine(j,74.5,10,stroke);else await dryTrackWalk(j,TRACK2,74.5,10);
 await captureTrack(j,info,'193-'+tag+'-first-sail-unfolded-real-supported');
 await stroke([],3);await stroke([U],15);
 const partial=await trackTwoRead(p);expect(partial.actor).toMatchObject({phase:'folding',folded:false,crossings:3});
 expect(partial.actor!.foldProgress).toBeGreaterThan(.2);expect(partial.actor!.foldProgress).toBeLessThan(.8);
 await captureTrack(j,info,'193-'+tag+'-sail-partial-real-held-input');
 await stroke([],5);
 expect((await trackTwoRead(p)).actor).toMatchObject({phase:'ready',foldProgress:0,folded:false,crossings:3});
 await stroke([U],40);await stroke([],3);
 const result=await trackTwoRead(p);expect(result.actor).toMatchObject({phase:'folded',folded:true,crossings:3,foldProgress:1});
 expect(result.toast).toContain('send someone into a blizzard');
 await captureTrack(j,info,'193-'+tag+'-sail-genuine-folded-readable');
 await stroke([U],1);await stroke([],3);expect((await trackTwoRead(p)).toast).toContain('send someone into a blizzard');
 expect(twoInventory(await trackTwoRead(p))).toEqual(twoInventory(start));if(audit)expect(await audit()).toMatchObject({keyboard:sample!.keyboard,synthetic:0,maxActive:2});
}

test('193: keyboard true adverse and helpful leaps, two genuine strong misses and short physical retries, opposite real flag, interrupted and completed sail, safe ordinary return and local reset',async({page},info)=>{
 await watchNetWrites(page);const j=await trackOneEarnedDeck(page),raw=await netRaw(page),writes=await netWrites(page);
 await trackOneToTwo(j);await trialRun(j,info,continuousTrackKeys(j));
 await twoUpperToLower(j);await dryTrackWalk(j,TRACK2,27.5,28);
 const retreat=await gustGap(j,0,-1,continuousTrackKeys(j));expect(retreat.land).toMatchObject({room:TRACK2,f:28,...safeTrack,actor:{folded:true}});
 expect(retreat.land.x).toBeLessThan(24);
 await twoToOne(j);await oneCollarToNet(j);await oneNetToLever(j);
 // Re-enter by genuine old sled action again on reset.
 await startSled(j);await boardSled(j);const h=continuousTrackKeys(j);await sledWindow(j,h);await sledLandMarker(j,h);await h([],4);await readTrackMarker(j);
 await trackOneToTwo(j);expect(await trackTwoRead(page)).toMatchObject({room:TRACK2,f:28,...safeTrack,actor:twoInitial});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('193: trusted rotated touch true wind opposed jumps and actual net recoveries on each bank, reverse at second flag, held sail fold and read',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const p=await ctx.newPage();await auditTouches(p);await watchNetWrites(p);
  const j=await trackOneEarnedDeck(p),raw=await netRaw(p),writes=await netWrites(p),touch=new FannTouch(p,await ctx.newCDPSession(p));
  const audit=()=>p.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await p.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  await oneToCollar(j);const baseline=await audit();await untilTwo(j,[R],s=>s.room===TRACK2,120,stroke);await stroke([],25);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0});
  await trialRun(j,info,stroke,true,audit);
  expect(await audit()).toMatchObject({synthetic:0,maxActive:2});
  expect(await p.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(p)).toBe(raw);expect(await netWrites(p)).toBe(writes);
 }finally{await ctx.close();}
});
