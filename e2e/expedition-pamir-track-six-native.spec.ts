import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,riseTrack,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {oldTrackFive,trackFiveRead,fiveInitial} from './fixtures/pamir-track-five-native';
import {BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,BEACON,D,L,R,J,U,C,oldTrackSix,trackSixRead,lawfulTrackFive,fiveToMouth,fiveToSix,sixToControl,sixControlToRoof,sixToFive,fiveMouthReturn,sixInventory,sixInitial,untilSix,sixFine,ringsRetry,ringStart,ringFirst,ringSecond} from './fixtures/pamir-track-six-native';
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('197: genuine old Track Five independent Continue and strict sixth rooted visits from both historical Bowl and Beacon, no forged Hook or Leopard',async({browser,baseURL})=>{
 const root=[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5],all=[...root,TRACK6];
 const cases=[
  {label:'old Track Five without sixth visit',room:TRACK5,saveId:TRACK5,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK5},
  {label:'rooted Track Six old Bowl',room:TRACK6,saveId:TRACK6,visited:all,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK6},
  {label:'historical numeric Leopard',room:TRACK6,saveId:TRACK6,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK6},
  {label:'historical true Leopard',room:TRACK6,saveId:TRACK6,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK6},
  {label:'independent old Beacon root',room:TRACK6,saveId:TRACK6,visited:[BEACON,BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK6},
  {label:'missing Hook with raw forged flag',room:TRACK6,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing Leopard with raw string',room:TRACK6,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'missing actual sixth visit',room:TRACK6,saveId:TRACK5,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK5},
  {label:'skipped fifth actual visit',room:TRACK6,saveId:TRACK4,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK6],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK4},
  {label:'naked cyclic addresses',room:TRACK6,saveId:TRACK6,visited:[TRACK4,TRACK5,TRACK6],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK5?await oldTrackFive(page,extra):await oldTrackSix(page,extra),s=await trackSixRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK6);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackSixRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});

const FACES={five:[43,50,4,1],six:[13,0,4,1],seven:[73,50,4,1]} as const;

for(const missing of ['hook','leopard'] as const)test('197: actual prior ice bottom and paired rings roof reject missing '+missing+' independently even raw forged proof, safe dry reciprocal reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackFive(page),raw=await netRaw(page),writes=await netWrites(page);
 await fiveToMouth(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([D,J],40);await j.drive([],12);const cold=await trackSixRead(page,[FACES.five],true);
 expect(cold).toMatchObject({room:TRACK5,f:50,...safeTrack,preview:null});expect(cold.tiles).toEqual([rawOpen(FACES.five)]);expect(cold.gates).toContainEqual(trackGate(FACES.five,true));
 await captureTrack(j,info,'197-actual-cold-prior-ice-bottom-'+missing);
 await riseTrack(j,TRACK5,47);await restoreTrackProof(page,missing);await j.drive([],45);await fiveToSix(j);
 await sixToControl(j);await sixControlToRoof(j);
 await revokeTrackProof(page,missing);await j.drive([],8);await j.drive([J],65);await j.drive([],12);
 const reverse=await trackSixRead(page,[FACES.six],true);
 expect(reverse).toMatchObject({room:TRACK6,f:3,...safeTrack,preview:null,actor:sixInitial});
 expect(reverse.tiles).toEqual([rawOpen(FACES.six)]);expect(reverse.gates).toContainEqual(trackGate(FACES.six,true));
 if(missing==='hook'){expect(reverse.abilities).not.toContain('hook');expect(reverse.flags[HOOK]).toBe(1);}
 else{expect(reverse.bosses).not.toContain('leopard');expect(reverse.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'197-actual-cold-paired-rings-roof-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);await sixToFive(j);await fiveMouthReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('197: genuine old lawful Track Five lower ordinary route without Pogo proof and real reciprocal Hook-only paired rings travel, new strict Track Seven bottom and future route sealed',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackFive(page,true),raw=await netRaw(page),writes=await netWrites(page),old=await trackSixRead(page);
 await fiveToMouth(j);expect((await trackFiveRead(page))).toMatchObject({room:TRACK5,f:47,...safeTrack,actor:fiveInitial});
 await captureTrack(j,info,'197-actual-old-ice-catch-new-bottom-mouth');
 await fiveToSix(j);const entered=await trackSixRead(page,[FACES.six,FACES.seven],true);
 expect(entered).toMatchObject({room:TRACK6,f:3,...safeTrack,abilities:['hook'],shape:'111/001/001',stops:0,futureMarkers:0,actor:sixInitial});
 expect(entered.tiles).toEqual([rawOpen(FACES.six),rawOpen(FACES.seven)]);expect(entered.gates).toContainEqual(trackGate(FACES.six,false));expect(entered.gates).toContainEqual(trackGate(FACES.seven,false));expect(entered.visits).not.toContain(TRACK7);
 expect(entered.anchors).toEqual([[48.5,7.5,true],[57.5,9.5,true]]);
 await captureTrack(j,info,'197-actual-first-paired-rings-roof-arrival');
 await sixToControl(j);await captureTrack(j,info,'197-actual-two-true-mounted-ring-anchors');
 await sixControlToRoof(j);await sixToFive(j);
 expect(await trackFiveRead(page)).toMatchObject({room:TRACK5,f:47,...safeTrack,actor:fiveInitial});
 await fiveMouthReturn(j);expect(sixInventory(await trackSixRead(page))).toEqual(sixInventory(old));
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('197: actual descending and rising body overlap holds both strict vertical gates without pinching or forged crossing, true reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackFive(page),raw=await netRaw(page),writes=await netWrites(page);
 await fiveToMouth(j);
 await page.keyboard.down(D);await page.keyboard.down(J);
 try{
  let s=await trackSixRead(page);
  for(let t=0;t<45&&!(s.room===TRACK5&&s.f>50&&s.y<51&&s.gates.some(g=>g.x===43&&g.y===50&&g.overlaps));t++){await j.drive([],1);s=await trackSixRead(page);}
  expect(s).toMatchObject({room:TRACK5,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:43,y:50,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'hook');await j.drive([],1);
  const held=await trackSixRead(page);expect(held).toMatchObject({room:TRACK5,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:43,y:50,overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'197-actual-descending-overlap-held-shutter');
  await restoreTrackProof(page,'hook');await untilSix(j,[],s=>s.room===TRACK6,100);
 }finally{await page.keyboard.up(D);await page.keyboard.up(J);}
 await j.drive([],40);await j.stand(TRACK6,3);
 await page.keyboard.down(J);
 try{
  let s=await trackSixRead(page);
  for(let t=0;t<45&&!s.gates.some(g=>g.x===13&&g.y===0&&g.overlaps);t++){await j.drive([],1);s=await trackSixRead(page);}
  expect(s).toMatchObject({room:TRACK6,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:13,y:0,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'leopard');await j.drive([],1);
  const held=await trackSixRead(page);expect(held).toMatchObject({room:TRACK6,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:13,y:0,overlaps:true,closed:false,allowed:false}));
 }finally{await page.keyboard.up(J);}
 await untilSix(j,[],s=>s.room===TRACK6&&s.ground&&s.f===3,120);await j.drive([],8);
 const clear=await trackSixRead(page,[],true);expect(clear.gates).toContainEqual(trackGate(FACES.six,true));expect(clear.preview).toBeNull();
 await captureTrack(j,info,'197-actual-rising-body-cleared-shutter-closed');
 await restoreTrackProof(page,'leopard');await j.drive([],45);await sixToFive(j);await fiveMouthReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function pairedTrial(j:TrackNative,info:TestInfo,stroke:Stroke,tag:string,extraNegative=false){
 const page=j.page,old=await trackSixRead(page);
 const witness=(n:string)=>captureTrack(j,info,'197-'+tag+'-'+n);
 await ringFirst(j,stroke,false,false,n=>witness('early-'+n));await stroke([R],12);
 let s=await trackSixRead(page);expect(s.vy).toBeLessThan(0);expect(s.aim).toBeNull();
 await stroke([R,C],1);expect((await trackSixRead(page)).actor!.secondWitness).toBe(false);
 await untilSix(j,[R],q=>q.room===TRACK6&&q.ground&&q.f===16,110,stroke,1);await stroke([],2);
 expect((await trackSixRead(page)).actor).toMatchObject({phase:'miss',firstReleased:true,secondWitness:false,earned:false});
 await witness('physical-early-catch');await ringsRetry(j,stroke);
 await ringFirst(j,stroke);await untilSix(j,[R],q=>q.ground&&q.f===16,120,stroke,1);
 await untilSix(j,[R],q=>q.x>=59.2,80,stroke,1);s=await trackSixRead(page);expect(s.aim).toBeNull();
 await stroke([R,C],1);await stroke([],3);s=await trackSixRead(page);
 expect(s).toMatchObject({room:TRACK6,f:16,...safeTrack,actor:{phase:'miss',secondWitness:false,earned:false}});
 await witness('physical-late-catch');await ringsRetry(j,stroke);
 if(extraNegative){
  await ringFirst(j,stroke,false,true);await untilSix(j,[R],q=>q.ground&&q.f===16,120,stroke,1);await stroke([],2);
  expect((await trackSixRead(page)).actor).toMatchObject({phase:'miss',firstWitness:true,firstReleased:false,earned:false});
  await witness('buffered-first-no-proof');await ringsRetry(j,stroke);
  await ringStart(j,stroke);await untilSix(j,[R],q=>q.x>=56.5,200,stroke,1);await stroke([],2);
  await untilSix(j,[],q=>q.ground&&q.f===16,100,stroke,1);await sixFine(j,56.5,16,stroke);
  await stroke([R,C],1);s=await trackSixRead(page);expect(s).toMatchObject({target:[57.5,9.5],state:'hook',actor:{phase:'miss',firstWitness:false,earned:false}});
  await untilSix(j,[R],q=>q.state==='normal',55,stroke,1);await untilSix(j,[R],q=>q.ground&&q.f===11,100,stroke,1);await stroke([],2);
  expect((await trackSixRead(page)).actor).toMatchObject({earned:false,firstWitness:false});
  await witness('second-alone-real-far-arrival-no-proof');await ringsRetry(j,stroke);
 }
 await ringFirst(j,stroke,true,false,n=>witness('held-'+n));await stroke([R],1);
 await ringSecond(j,stroke,false,n=>witness('held-'+n));
 expect((await trackSixRead(page)).actor).toMatchObject({phase:'miss',firstWitness:true,firstReleased:false,earned:false});
 await ringsRetry(j,stroke);
 await ringFirst(j,stroke,false,false,n=>witness('correct-'+n));
 const earned=await ringSecond(j,stroke,true,n=>witness('correct-'+n));
 expect(earned.actor).toMatchObject({phase:'earned',firstWitness:true,firstReleased:true,secondWitness:true,secondReleased:true,earned:true});
 await sixFine(j,64.4,11,stroke);await witness('earned-shackle-line-side-view');
 await sixFine(j,65.5,11,stroke);await stroke([],3);await stroke([U],1);await stroke([],5);
 const read=await trackSixRead(page);expect(read.toast).toContain('traveller falling behind');expect(read.actor).toMatchObject({earned:true,phase:'earned'});
 await witness('actual-far-shackle-read');expect(sixInventory(read)).toEqual(sixInventory(old));
}

test('197: actual keyboard first native pop with button released, early/late, buffered or held and wrong second-only attempts denied, fresh falling second earns true supported far shackle; safe return/reset',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackFive(page),raw=await netRaw(page),writes=await netWrites(page);
 await fiveToMouth(j);await fiveToSix(j);await sixToControl(j);
 const h=continuousTrackKeys(j);await pairedTrial(j,info,h,'actual',true);
 await ringsRetry(j,h);await sixControlToRoof(j);await sixToFive(j);await fiveMouthReturn(j);
 await fiveToMouth(j);await fiveToSix(j);expect(await trackSixRead(page)).toMatchObject({room:TRACK6,f:3,...safeTrack,actor:sixInitial});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('197: trusted rotated touch real early and late catch retries, held first false proof, native first button release and falling second Hook, supported shackle note no writes',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await lawfulTrackFive(page),raw=await netRaw(page),writes=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  await fiveToMouth(j);let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(C)?BIT.dash:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(C))await touch.button('dash',3);
    if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  const prior=await audit();await fiveToSix(j,stroke);expect(await audit()).toMatchObject({keyboard:prior.keyboard,synthetic:0});
  await sixToControl(j);const baseline=await audit();await pairedTrial(j,info,stroke,'portrait');await stroke([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});
