import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,riseTrack,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {oldTrackSix,trackSixRead,sixInitial,sixFine,sixHop} from './fixtures/pamir-track-six-native';
import {BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,BEACON,TRACK8,RIM,D,L,R,J,U,A,C,oldTrackSeven,trackSevenRead,lawfulTrackSix,untilSeven,sevenInitial,sevenInventory,sixToSevenMouth,sixToSeven,sevenToControl,sevenControlToRoof,sevenToSix,sixMouthReturn,aerialStart,aerialSwap,aerialPogo,aerialFinish,aerialRetry} from './fixtures/pamir-track-seven-native';
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('198: genuine old Track Six independent Continue and rooted Track Seven actual visits from both historical Bowl and Beacon, strict Hook/Leopard proof',async({browser,baseURL})=>{
 const root=[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6],all=[...root,TRACK7];
 const cases=[
  {label:'old Track Six without seventh visit',room:TRACK6,saveId:TRACK6,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK6},
  {label:'rooted Track Seven old Bowl',room:TRACK7,saveId:TRACK7,visited:all,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK7},
  {label:'historical numeric Leopard',room:TRACK7,saveId:TRACK7,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK7},
  {label:'historical true Leopard',room:TRACK7,saveId:TRACK7,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK7},
  {label:'independent old Beacon root',room:TRACK7,saveId:TRACK7,visited:[BEACON,BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK7},
  {label:'missing Hook with raw forged flag',room:TRACK7,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing Leopard with raw string',room:TRACK7,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'missing actual seventh visit',room:TRACK7,saveId:TRACK6,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK6},
  {label:'skipped sixth actual visit',room:TRACK7,saveId:TRACK5,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK7],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK5},
  {label:'naked cyclic addresses',room:TRACK7,saveId:TRACK7,visited:[TRACK5,TRACK6,TRACK7],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK6?await oldTrackSix(page,extra):await oldTrackSeven(page,extra),s=await trackSevenRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK7);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackSevenRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});

const FACES={six:[73,50,4,1],seven:[73,0,4,1],west:[0,40,1,5],east:[89,6,1,5]} as const;
for(const missing of ['hook','leopard'] as const)test('198: actual paired-rings bottom and new roof reject missing '+missing+' independently even raw forged proof, physical gates and safe reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSix(page),raw=await netRaw(page),writes=await netWrites(page);
 await sixToSevenMouth(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([D,J],40);await j.drive([],12);
 const cold=await trackSevenRead(page,[FACES.six],true);
 expect(cold).toMatchObject({room:TRACK6,f:50,...safeTrack,preview:null});expect(cold.tiles).toEqual([rawOpen(FACES.six)]);expect(cold.gates).toContainEqual(trackGate(FACES.six,true));
 await captureTrack(j,info,'198-actual-cold-old-ring-floor-'+missing);
 await riseTrack(j,TRACK6,47);await restoreTrackProof(page,missing);await j.drive([],45);await sixToSeven(j);
 await revokeTrackProof(page,missing);await j.drive([],8);await j.drive([J],65);await j.drive([],12);
 const reverse=await trackSevenRead(page,[FACES.seven],true);
 expect(reverse).toMatchObject({room:TRACK7,f:3,...safeTrack,preview:null,actor:sevenInitial});
 expect(reverse.tiles).toEqual([rawOpen(FACES.seven)]);expect(reverse.gates).toContainEqual(trackGate(FACES.seven,true));
 if(missing==='hook'){expect(reverse.abilities).not.toContain('hook');expect(reverse.flags[HOOK]).toBe(1);}
 else{expect(reverse.bosses).not.toContain('leopard');expect(reverse.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'198-actual-cold-new-roof-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);await sevenToSix(j);await sixMouthReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('198: genuine old lawful Track Six lower route without ring proof and actual reciprocal Hook-only seam, unowned trial denied and new strict west face and exact linked rim gate',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSix(page),raw=await netRaw(page),writes=await netWrites(page),old=await trackSevenRead(page);
 await sixToSevenMouth(j);expect(await trackSixRead(page)).toMatchObject({room:TRACK6,f:47,...safeTrack,actor:sixInitial});
 await captureTrack(j,info,'198-actual-old-rings-new-lower-collar');
 await sixToSeven(j);const entered=await trackSevenRead(page,[FACES.seven,FACES.west,FACES.east],true);
 expect(entered).toMatchObject({room:TRACK7,f:3,...safeTrack,abilities:['hook'],shape:'111/100/111',stops:0,futureMarkers:0,actor:sevenInitial});
 expect(entered.tiles).toEqual([rawOpen(FACES.seven),rawOpen(FACES.west),rawOpen(FACES.east)]);
 const rimGate=(closed:boolean)=>expect.objectContaining({flag:'all:boss:leopard,ab:hook',x:89,y:6,w:1,h:5,closed,physical:closed,allowed:!closed});
 expect(entered.gates).toContainEqual(rimGate(false));await revokeTrackProof(page,'hook');await j.drive([],8);expect((await trackSevenRead(page,[FACES.east])).gates).toContainEqual(rimGate(true));await restoreTrackProof(page,'hook');await j.drive([],45);expect((await trackSevenRead(page,[FACES.east])).gates).toContainEqual(rimGate(false));
 expect(entered.gates).toContainEqual(trackGate(FACES.seven,false));expect(entered.gates).toContainEqual(trackGate(FACES.west,false));expect(entered.visits).not.toContain(TRACK8);expect(entered.visits).not.toContain(RIM);
 expect(entered.anchors).toEqual([[32.5,38.5,true]]);
 await captureTrack(j,info,'198-actual-new-roof-arrival');
 await sevenToControl(j);await j.drive([U],1);await j.drive([],3);
 expect(await trackSevenRead(page)).toMatchObject({room:TRACK7,f:48,...safeTrack,actor:sevenInitial,toast:expect.stringContaining('Wall Grip')});
 await captureTrack(j,info,'198-actual-unowned-challenge-lower-route-open');
 await sevenControlToRoof(j);await sevenToSix(j);expect(await trackSixRead(page)).toMatchObject({room:TRACK6,f:47,...safeTrack,actor:sixInitial});
 await sixMouthReturn(j);expect(sevenInventory(await trackSevenRead(page))).toEqual(sevenInventory(old));
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('198: actual descending/rising body overlap holds strict vertical shutters until physically clear, re-close and reconnect',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSix(page),raw=await netRaw(page),writes=await netWrites(page);
 await sixToSevenMouth(j);await page.keyboard.down(D);await page.keyboard.down(J);
 try{
  let s=await trackSevenRead(page);
  for(let t=0;t<45&&!(s.room===TRACK6&&s.f>50&&s.y<51&&s.gates.some(g=>g.x===73&&g.y===50&&g.overlaps));t++){await j.drive([],1);s=await trackSevenRead(page);}
  expect(s).toMatchObject({room:TRACK6,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:73,y:50,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'hook');await j.drive([],1);
  const held=await trackSevenRead(page);expect(held).toMatchObject({room:TRACK6,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:73,y:50,overlaps:true,closed:false,allowed:false}));
  await captureTrack(j,info,'198-actual-descending-overlap');
  await restoreTrackProof(page,'hook');await untilSeven(j,[],s=>s.room===TRACK7,100);
 }finally{await page.keyboard.up(D);await page.keyboard.up(J);}
 await j.drive([],40);await j.stand(TRACK7,3);await page.keyboard.down(J);
 try{
  let s=await trackSevenRead(page);
  for(let t=0;t<45&&!s.gates.some(g=>g.x===73&&g.y===0&&g.overlaps);t++){await j.drive([],1);s=await trackSevenRead(page);}
  expect(s).toMatchObject({room:TRACK7,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x:73,y:0,overlaps:true,closed:false,allowed:true}));
  await revokeTrackProof(page,'leopard');await j.drive([],1);
  const held=await trackSevenRead(page);expect(held).toMatchObject({room:TRACK7,hp:5,clip:false,deaths:0});
  expect(held.gates).toContainEqual(expect.objectContaining({x:73,y:0,overlaps:true,closed:false,allowed:false}));
 }finally{await page.keyboard.up(J);}
 await untilSeven(j,[],s=>s.room===TRACK7&&s.ground&&s.f===3,120);await j.drive([],8);
 const clear=await trackSevenRead(page,[],true);expect(clear.gates).toContainEqual(trackGate(FACES.seven,true));expect(clear.preview).toBeNull();
 await captureTrack(j,info,'198-actual-rising-clear-shutter');
 await restoreTrackProof(page,'leopard');await j.drive([],45);await sevenToSix(j);await sixMouthReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function aerialTrial(j:TrackNative,info:TestInfo,stroke:Stroke,tag:string,extraNegative=false){
 const page=j.page,old=await trackSevenRead(page),witness=(n:string)=>captureTrack(j,info,'198-'+tag+'-'+n);
 await aerialSwap(j,stroke,n=>witness('early-'+n));await stroke([R,D,A],1);
 await untilSeven(j,[R],s=>s.ground&&s.vy>=0&&s.f===41,90,stroke,1);await stroke([],2);
 expect((await trackSevenRead(page)).actor).toMatchObject({phase:'miss',strikeWitness:false,hookWitness:false,earned:false});
 await witness('actual-early-solid-facet-ground-break');await aerialRetry(j,stroke);
 await aerialSwap(j,stroke);await aerialPogo(j,stroke,n=>witness('late-'+n));
 await untilSeven(j,[R],s=>s.ground&&s.vy>=0&&s.f===48,120,stroke,1);
 expect((await trackSevenRead(page)).aim).toBeNull();await stroke([R,C],1);await stroke([],3);
 expect(await trackSevenRead(page)).toMatchObject({room:TRACK7,f:48,...safeTrack,actor:{phase:'miss',strikeWitness:true,hookWitness:false,earned:false}});
 await witness('actual-late-grounded-catch');await aerialRetry(j,stroke);
 if(extraNegative){
  await aerialStart(j,stroke);
  // Genuine ordinary high route, no wall-switch sequence, no Pogo or Hook.
  await sixFine(j,42.5,48,stroke);
  await sixHop(j,42.5,45,stroke);await sixHop(j,42.5,43,stroke);await stroke([],2);
  await untilSeven(j,[J],s=>s.f<=40.95,45,stroke,1);
  await untilSeven(j,[L,J],s=>s.x<=39.5,55,stroke,1);await stroke([],2);
  await untilSeven(j,[],s=>s.ground&&s.f===41,90,stroke,1);await sixFine(j,37.5,41,stroke);
  expect((await trackSevenRead(page)).actor).toMatchObject({earned:false,wallJumps:0,hookWitness:false});
  await stroke([U],1);await stroke([],3);
  expect((await trackSevenRead(page)).toast??'').not.toContain('last traveller');
  await witness('ordinary-far-arrival-blank-pennant');await aerialRetry(j,stroke);
 }
 await aerialSwap(j,stroke,n=>witness('correct-'+n));await aerialPogo(j,stroke,n=>witness('correct-'+n));
 await aerialFinish(j,stroke,n=>witness('correct-'+n));await sixFine(j,37.5,41,stroke);
 await stroke([],3);await stroke([U],1);await stroke([],5);
 const read=await trackSevenRead(page);expect(read.toast).toContain('last traveller');expect(read.actor).toMatchObject({phase:'earned',earned:true});
 await witness('actual-read-pennant');expect(sevenInventory(read)).toEqual(sevenInventory(old));
}

test('198: actual keyboard opposing walljumps, early expired strike and late grounded Hook fail safely, genuine native Pogo+Hook without intermediate support earns pennant, ordinary shortcut no proof and reset',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSix(page,false,true),raw=await netRaw(page),writes=await netWrites(page);
 await sixToSevenMouth(j);await sixToSeven(j);await sevenToControl(j);
 const h=continuousTrackKeys(j);await aerialTrial(j,info,h,'actual',true);
 await aerialRetry(j,h);await sevenControlToRoof(j);await sevenToSix(j);await sixMouthReturn(j);
 await sixToSevenMouth(j);await sixToSeven(j);expect(await trackSevenRead(page)).toMatchObject({room:TRACK7,f:3,...safeTrack,actor:sevenInitial});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('198: trusted rotated touch actual both misses and dry recovery, native wall-switch/downstrike/Hook, earned pennant and no writes',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await lawfulTrackSix(page,false,true),raw=await netRaw(page),writes=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  await sixToSevenMouth(j);let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0)|(keys.includes(A)?BIT.attack:0)|(keys.includes(C)?BIT.dash:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(keys.includes(A))await touch.button('attack',3);if(keys.includes(C))await touch.button('dash',4);
    if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  const prior=await audit();await sixToSeven(j,stroke);expect(await audit()).toMatchObject({keyboard:prior.keyboard,synthetic:0});
  await sevenToControl(j);const baseline=await audit();await aerialTrial(j,info,stroke,'portrait');await stroke([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});
