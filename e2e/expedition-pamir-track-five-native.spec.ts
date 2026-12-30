import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,dryTrackWalk,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {oldTrackFour,trackFourRead,fourInitial} from './fixtures/pamir-track-four-native';
import {BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,BEACON,D,L,R,J,U,oldTrackFive,trackFiveRead,lawfulTrackFour,fourToSide,fourToFive,fiveToFour,fourSideToStart,fiveToControl,fiveFromControl,fiveInitial,startBounce,fiveInventory,untilFive,bounceRunup,bounceStrike,bounceRecover,fiveFine} from './fixtures/pamir-track-five-native';
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('196: genuine old Track Four independent Continue and five rooted actual visits from canonical old Bowl or independent Beacon, strict Hook and Leopard proof',async({browser,baseURL})=>{
 const root=[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4],all=[...root,TRACK5];
 const cases=[
  {label:'old Track Four without fifth visit',room:TRACK4,saveId:TRACK4,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK4},
  {label:'rooted Track Five old Bowl',room:TRACK5,saveId:TRACK5,visited:all,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK5},
  {label:'historical numeric Leopard',room:TRACK5,saveId:TRACK5,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK5},
  {label:'historical true Leopard',room:TRACK5,saveId:TRACK5,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK5},
  {label:'independent old Beacon root',room:TRACK5,saveId:TRACK5,visited:[BEACON,BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK5},
  {label:'missing Hook with raw forged flag',room:TRACK5,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing Leopard with raw string',room:TRACK5,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'no actual fifth visit',room:TRACK5,saveId:TRACK4,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK4},
  {label:'skipped fourth actual visit',room:TRACK5,saveId:TRACK3,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK5],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK3},
  {label:'naked cyclic addresses',room:TRACK5,saveId:TRACK5,visited:[TRACK3,TRACK4,TRACK5],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK4?await oldTrackFour(page,extra):await oldTrackFive(page,extra),s=await trackFiveRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK5);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackFiveRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});

const FACES={four:[30,57,1,5],five:[89,6,1,5],six:[43,50,4,1]} as const;

for(const missing of ['hook','leopard'] as const)test('196: actual overhang inner side and ice room east reject missing '+missing+' even forged raw; both safe physical reopens',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackFour(page),raw=await netRaw(page),writes=await netWrites(page);
 await fourToSide(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([L],75);await j.drive([],12);const cold=await trackFiveRead(page,[FACES.four],true);
 expect(cold).toMatchObject({room:TRACK4,f:62,...safeTrack,preview:null});expect(cold.tiles).toEqual([rawOpen(FACES.four)]);expect(cold.gates).toContainEqual(trackGate(FACES.four,true));
 expect(cold.x).toBeCloseTo(31+5/16,1);await captureTrack(j,info,'196-actual-cold-old-overhang-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);await fourToFive(j);
 await dryTrackWalk(j,TRACK5,85.5,11);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([R],75);await j.drive([],12);const reverse=await trackFiveRead(page,[FACES.five],true);
 expect(reverse).toMatchObject({room:TRACK5,f:11,...safeTrack,preview:null,actor:fiveInitial});expect(reverse.tiles).toEqual([rawOpen(FACES.five)]);expect(reverse.gates).toContainEqual(trackGate(FACES.five,true));
 expect(reverse.x).toBeCloseTo(89-5/16,1);
 if(missing==='hook'){expect(reverse.abilities).not.toContain('hook');expect(reverse.flags[HOOK]).toBe(1);}
 else{expect(reverse.bosses).not.toContain('leopard');expect(reverse.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'196-actual-cold-ice-room-'+missing);
 await dryTrackWalk(j,TRACK5,85.5,11);await restoreTrackProof(page,missing);await j.drive([],45);await fiveToFour(j);await fourSideToStart(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('196: actual Hook-only ordinary old overhang descent and strict reciprocal ice room, no Double/Pogo optional proof, new strict Track Six bottom and future route sealed',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackFour(page,true),raw=await netRaw(page),writes=await netWrites(page),old=await trackFiveRead(page);
 await fourToSide(j);expect(await trackFourRead(page)).toMatchObject({room:TRACK4,f:62,...safeTrack,actor:fourInitial});
 await captureTrack(j,info,'196-actual-new-old-overhang-side-collar');
 await fourToFive(j);const entered=await trackFiveRead(page,[FACES.five,FACES.six],true);
 expect(entered).toMatchObject({room:TRACK5,f:11,...safeTrack,abilities:['hook'],shape:'111/100/110',stops:0,futureMarkers:0,actor:fiveInitial});
 expect(entered.tiles).toEqual([rawOpen(FACES.five),rawOpen(FACES.six)]);expect(entered.gates).toContainEqual(trackGate(FACES.five,false));expect(entered.gates).toContainEqual(trackGate(FACES.six,false));expect(entered.visits).not.toContain(TRACK6);
 await captureTrack(j,info,'196-actual-first-ice-room-arrival');
 await fiveToControl(j);const denial=await startBounce(j);expect(denial.actor).toMatchObject(fiveInitial);expect(denial.toast).toContain('downward strike');
 await captureTrack(j,info,'196-hook-only-optional-denial');
 await fiveFromControl(j);await fiveToFour(j);expect(await trackFourRead(page)).toMatchObject({room:TRACK4,f:62,...safeTrack,actor:fourInitial});
 await fourSideToStart(j);expect(fiveInventory(await trackFiveRead(page))).toEqual(fiveInventory(old));
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('196: genuine body overlap at both internal and external strict side mouths, no pinching or illegal crossing, real reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackFour(page),raw=await netRaw(page),writes=await netWrites(page);
 await fourToSide(j);
 async function overlap(room:string,dir:string,x:number,y:number,missing:'hook'|'leopard'){
  await page.keyboard.down(dir);
  try{
   let s=await trackFiveRead(page);
   for(let t=0;t<100&&!s.gates.some(g=>g.x===x&&g.y===y&&g.overlaps);t++){await j.drive([],1);s=await trackFiveRead(page);}
   expect(s).toMatchObject({room,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x,y,overlaps:true,closed:false,allowed:true}));
   await revokeTrackProof(page,missing);await j.drive([],1);
   const held=await trackFiveRead(page);expect(held).toMatchObject({room,hp:5,clip:false,deaths:0});
   expect(held.gates).toContainEqual(expect.objectContaining({x,y,overlaps:true,closed:false,allowed:false}));
  }finally{await page.keyboard.up(dir);}
 }
 await overlap(TRACK4,L,30,57,'hook');await untilFive(j,[R],s=>s.room===TRACK4&&s.x>=32.5,100);await j.drive([],8);
 let cold=await trackFiveRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.four,true));expect(cold.preview).toBeNull();
 await restoreTrackProof(page,'hook');await j.drive([],45);await fourToFive(j);
 await dryTrackWalk(j,TRACK5,85.5,11);await overlap(TRACK5,R,89,6,'leopard');
 await untilFive(j,[L],s=>s.room===TRACK5&&s.x<=85.5,100);await j.drive([],8);
 cold=await trackFiveRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.five,true));expect(cold.preview).toBeNull();
 await captureTrack(j,info,'196-actual-reverse-body-clear-shutter-closed');
 await restoreTrackProof(page,'leopard');await j.drive([],45);await fiveToFour(j);await fourSideToStart(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function iceTrial(j:TrackNative,info:TestInfo,stroke:Stroke,tag:string,extraNegative=false){
 const page=j.page,old=await trackFiveRead(page);
 for(const kind of ['early','late','low','good'] as const){
  const armed=await startBounce(j,stroke);expect(armed.actor).toMatchObject({phase:'armed',earned:false,strikeWitness:false,reversalWitness:false});
  await bounceRunup(j,kind==='late'?5:kind==='low'?7:9,stroke,n=>captureTrack(j,info,'196-'+tag+'-'+kind+'-'+n));
  const impact=await bounceStrike(j,stroke,kind==='early');await captureTrack(j,info,'196-'+tag+'-'+kind+'-actual-strike');
  if(kind==='early'||kind==='late'){
   expect(impact.hit.actor!.strikeWitness).toBe(false);
   await stroke([R],kind==='early'?60:2);
   const landed=await untilFive(j,[R],s=>s.ground&&s.vy>=0&&s.f>=43,120,stroke,1);await stroke([],2);
   expect(landed).toMatchObject({room:TRACK5,f:kind==='early'?43:47,ground:true,hp:5,actor:{phase:'miss',earned:false,strikeWitness:false}});
   await captureTrack(j,info,'196-'+tag+'-'+kind+'-physical-catch');await bounceRecover(j,stroke);
  }else{
   expect(impact.hit.actor).toMatchObject({phase:'bounce',strikeWitness:true,earned:false});
   expect(impact.hit.vy).toBeLessThan(-4);expect(impact.hit.actor!.strikeX).toBeGreaterThan(47);
   const landed=await untilFive(j,[L],s=>s.ground&&s.vy>=0&&s.f>=37,120,stroke,1);await stroke([],2);
   if(kind==='low'){
    expect(landed).toMatchObject({room:TRACK5,f:42,ground:true,hp:5,actor:{phase:'miss',strikeWitness:true,earned:false}});
    await captureTrack(j,info,'196-'+tag+'-real-low-hit-no-earned-angle');await bounceRecover(j,stroke);
   }else{
    expect(landed).toMatchObject({room:TRACK5,f:37,...safeTrack,actor:{phase:'earned',strikeWitness:true,reversalWitness:true,earned:true}});
    expect(landed.actor!.reverseDistance).toBeGreaterThanOrEqual(16);expect(landed.vx).toBeLessThan(0);
    await captureTrack(j,info,'196-'+tag+'-actual-reversed-supported-f37');
   }
  }
  if(kind!=='good')await captureTrack(j,info,'196-'+tag+'-'+kind+'-actual-short-retry');
  if(kind==='low'&&extraNegative){
   const next=await startBounce(j,stroke);expect(next.actor!.phase).toBe('armed');await bounceRunup(j,12,stroke);
   const shortcut=await untilFive(j,[R,J],s=>s.ground&&s.vy>=0&&s.f===37,110,stroke,1);await stroke([],4);
   expect(shortcut.actor).toMatchObject({phase:'miss',strikeWitness:false,earned:false});await captureTrack(j,info,'196-'+tag+'-ordinary-high-arrival-no-proof');
   await untilFive(j,[L],s=>s.x<=45.5,80,stroke,1);await stroke([],8);
   const direct=await untilFive(j,[],s=>s.ground&&(s.f===37||s.f===42),100,stroke,1);
   if(direct.f===37){await stroke([],3);await stroke([D,J],2);await stroke([],1);await untilFive(j,[],s=>s.ground&&s.f===42,100,stroke,1);}
   await bounceRecover(j,stroke);
  }
 }
 await fiveFine(j,44.4,37,stroke);await stroke([],4);await captureTrack(j,info,'196-'+tag+'-earned-angle-side-view');
 await fiveFine(j,45.5,37,stroke);await stroke([],3);await stroke([U],1);await stroke([],5);
 const read=await trackFiveRead(page);expect(read.toast).toContain('crack runs opposite');expect(read.actor).toMatchObject({phase:'earned',strikeWitness:true,reversalWitness:true,earned:true});
 await captureTrack(j,info,'196-'+tag+'-actual-crack-read');
 expect(fiveInventory(read)).toEqual(fiveInventory(old));
}
test('196: keyboard actual ice run momentum, early and late misses plus low genuine bounce and ordinary high arrival denial, valid downstrike reversal and crack read; safe return and reset',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackFour(page,false,true),raw=await netRaw(page),writes=await netWrites(page);
 await fourToSide(j);await fourToFive(j);await fiveToControl(j);
 const h=continuousTrackKeys(j);await iceTrial(j,info,h,'actual',true);
 await h([],3);await h([D,J],2);await h([],1);await untilFive(j,[],s=>s.ground&&s.f===42,100,h,1);
 await bounceRecover(j,h);await fiveFromControl(j);await fiveToFour(j);await fourSideToStart(j);await fourToSide(j);await fourToFive(j);
 expect(await trackFiveRead(page)).toMatchObject({room:TRACK5,f:11,...safeTrack,actor:fiveInitial});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});
test('196: trusted rotated touch real momentum, downward attack with opposite rebound, two misses and low genuine hit with real catches and retry, earned crack read',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await lawfulTrackFour(page,false,true),raw=await netRaw(page),writes=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  await fourToSide(j);let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes('KeyX')?BIT.attack:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes('KeyX'))await touch.button('attack',3);
    if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  const prior=await audit();await fourToFive(j,stroke);expect(await audit()).toMatchObject({keyboard:prior.keyboard,synthetic:0});
  await fiveToControl(j);const baseline=await audit();await iceTrial(j,info,stroke,'portrait');await stroke([],4);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});
