import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,dryTrackWalk,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {sixFine} from './fixtures/pamir-track-six-native';
import {oldTrackSeven,trackSevenRead,sevenInitial} from './fixtures/pamir-track-seven-native';
import {BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,BEACON,oldTrackEight,trackEightRead,lawfulTrackSeven,untilEight,sevenToEightMouth,sevenMouthReturn,sevenToEight,eightToSeven,L,R,J,U,D,TRACK9,RIM,eightInitial,eightInventory,eightToControl,eightControlToEast,exactShadow,shadowLaunch,shadowBoard,shadowCarry,shadowDepart,shadowRetry} from './fixtures/pamir-track-eight-native';
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('199: genuine old Track Seven independent Continue and rooted Track Eight actual visits from both historical Bowl and Beacon, strict Hook/Leopard proof',async({browser,baseURL})=>{
 const root=[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7],all=[...root,TRACK8];
 const cases=[
  {label:'old Track Seven without eighth visit',room:TRACK7,saveId:TRACK7,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK7},
  {label:'rooted Track Eight old Bowl',room:TRACK8,saveId:TRACK8,visited:all,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK8},
  {label:'historical numeric Leopard',room:TRACK8,saveId:TRACK8,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK8},
  {label:'historical true Leopard',room:TRACK8,saveId:TRACK8,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK8},
  {label:'independent old Beacon root',room:TRACK8,saveId:TRACK8,visited:[BEACON,BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK8},
  {label:'missing Hook with raw forged flag',room:TRACK8,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing Leopard with raw string',room:TRACK8,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'missing actual eighth visit',room:TRACK8,saveId:TRACK7,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK7},
  {label:'skipped seventh actual visit',room:TRACK8,saveId:TRACK6,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK8],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK6},
  {label:'naked cyclic addresses',room:TRACK8,saveId:TRACK8,visited:[TRACK6,TRACK7,TRACK8],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK7?await oldTrackSeven(page,extra):await oldTrackEight(page,extra),s=await trackEightRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK8);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackEightRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});


const FACES={seven:[0,40,1,5],eight:[119,23,1,5],future:[0,6,1,5],rim:[89,6,1,5]} as const;
for(const missing of ['hook','leopard'] as const)test('199: actual old shelter west and shadow bridge east reject missing '+missing+' independently even raw forged proof, dry physical gates and safe reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSeven(page),raw=await netRaw(page),writes=await netWrites(page);
 await sevenToEightMouth(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([L],75);await j.drive([],12);const cold=await trackEightRead(page,[FACES.seven],true);
 expect(cold).toMatchObject({room:TRACK7,f:45,...safeTrack,preview:null});expect(cold.tiles).toEqual([rawOpen(FACES.seven)]);expect(cold.gates).toContainEqual(trackGate(FACES.seven,true));
 expect(cold.x).toBeCloseTo(1+5/16,1);await captureTrack(j,info,'199-actual-cold-old-shelter-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);await sevenToEight(j);
 await dryTrackWalk(j,TRACK8,115.5,28);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([R],75);await j.drive([],12);const reverse=await trackEightRead(page,[FACES.eight],true);
 expect(reverse).toMatchObject({room:TRACK8,f:28,...safeTrack,preview:null});expect(reverse.tiles).toEqual([rawOpen(FACES.eight)]);expect(reverse.gates).toContainEqual(trackGate(FACES.eight,true));
 expect(reverse.x).toBeCloseTo(119-5/16,1);
 if(missing==='hook'){expect(reverse.abilities).not.toContain('hook');expect(reverse.flags[HOOK]).toBe(1);}
 else{expect(reverse.bosses).not.toContain('leopard');expect(reverse.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'199-actual-cold-shadow-east-'+missing);
 await dryTrackWalk(j,TRACK8,115.5,28);await restoreTrackProof(page,missing);await j.drive([],45);await eightToSeven(j);await sevenMouthReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('199: actual old lawful Track Seven shelter and reciprocal Hook-only shadow bridge entry, no continuous chain proof, live next strict gate and separately gated Wind Road',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSeven(page),raw=await netRaw(page),writes=await netWrites(page);
 await sevenToEightMouth(j);const prior=await trackEightRead(page,[FACES.seven,FACES.rim],true);expect(await trackSevenRead(page)).toMatchObject({room:TRACK7,f:44,...safeTrack,actor:sevenInitial});
 // The completed Wind Road is a real dry side opening, not a permanent
 // wall. Its strict Hook+Leopard gate is warm for this lawful save.
 expect(prior.tiles).toEqual([rawOpen(FACES.seven),rawOpen(FACES.rim)]);
 const rimSeal={flag:'all:boss:leopard,ab:hook',x:89,y:6,w:1,h:5};
 // Permission and physical opening are different: the authored gate
 // animates by .03 per actual tick and becomes passable above .6.
 expect(prior.gates).toContainEqual(expect.objectContaining({...rimSeal,allowed:true}));
 const warmRim=await untilEight(j,[],s=>s.gates.some(g=>g.flag===rimSeal.flag&&g.allowed&&!g.closed&&!g.physical),45);
 expect(warmRim).toMatchObject({room:TRACK7,f:44,...safeTrack});
 expect(warmRim.gates).toContainEqual(expect.objectContaining({...rimSeal,closed:false,physical:false,allowed:true}));
 expect(warmRim.visits).not.toContain(RIM);
 expect(prior.visits).not.toContain(RIM);
 // Genuine dynamic denial even with a forged raw ability flag; never
 // visit the separate road or earn its receipt during this old route.
 await revokeTrackProof(page,'hook');await j.drive([],8);
 const coldRim=await trackEightRead(page,[FACES.rim],true);
 expect(coldRim.tiles).toEqual([rawOpen(FACES.rim)]);
 expect(coldRim.gates).toContainEqual(expect.objectContaining({...rimSeal,closed:true,physical:true,allowed:false}));
 expect(coldRim.visits).not.toContain(RIM);
 await restoreTrackProof(page,'hook');
 await untilEight(j,[],s=>s.gates.some(g=>g.flag===rimSeal.flag&&g.allowed&&!g.closed&&!g.physical),45);
 const reopenedRim=await trackEightRead(page,[FACES.rim],true);
 expect(reopenedRim.tiles).toEqual([rawOpen(FACES.rim)]);
 expect(reopenedRim.gates).toContainEqual(expect.objectContaining({...rimSeal,closed:false,physical:false,allowed:true}));
 expect(reopenedRim.visits).not.toContain(RIM);
 await captureTrack(j,info,'199-actual-old-shelter-collar');
 await sevenToEight(j);const entered=await trackEightRead(page,[FACES.eight,FACES.future],true);
 expect(entered).toMatchObject({room:TRACK8,f:28,...safeTrack,abilities:['hook'],shape:'1000/1111',stops:0,futureMarkers:0,actor:eightInitial});
 expect(entered.tiles).toEqual([rawOpen(FACES.eight),rawOpen(FACES.future)]);expect(entered.gates).toContainEqual(trackGate(FACES.eight,false));expect(entered.gates).toContainEqual(trackGate(FACES.future,false));
 await captureTrack(j,info,'199-actual-first-shadow-east-arrival');expect(entered.visits).not.toContain(TRACK9);
 await eightToControl(j);exactShadow(await trackEightRead(page));await eightControlToEast(j);await eightToSeven(j);expect(await trackSevenRead(page)).toMatchObject({room:TRACK7,f:45,...safeTrack,actor:sevenInitial});
 await sevenMouthReturn(j);expect((await trackEightRead(page)).visits).not.toContain(RIM);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('199: genuine actual body overlap holds both strict horizontal gates without pinching, retreat closes and true reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSeven(page),raw=await netRaw(page),writes=await netWrites(page);
 await sevenToEightMouth(j);
 async function overlap(room:string,dir:string,x:number,y:number,missing:'hook'|'leopard'){
  await page.keyboard.down(dir);
  try{
   let s=await trackEightRead(page);
   for(let t=0;t<100&&!s.gates.some(g=>g.x===x&&g.y===y&&g.overlaps);t++){await j.drive([],1);s=await trackEightRead(page);}
   expect(s).toMatchObject({room,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x,y,overlaps:true,closed:false,allowed:true}));
   await revokeTrackProof(page,missing);await j.drive([],1);
   const held=await trackEightRead(page);expect(held).toMatchObject({room,hp:5,clip:false,deaths:0});
   expect(held.gates).toContainEqual(expect.objectContaining({x,y,overlaps:true,closed:false,allowed:false}));
  }finally{await page.keyboard.up(dir);}
 }
 await overlap(TRACK7,L,0,40,'hook');await untilEight(j,[R],s=>s.room===TRACK7&&s.x>=2.5,100);await j.drive([],8);
 let cold=await trackEightRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.seven,true));expect(cold.preview).toBeNull();
 await restoreTrackProof(page,'hook');await j.drive([],45);await sevenToEight(j);
 await dryTrackWalk(j,TRACK8,115.5,28);await overlap(TRACK8,R,119,23,'leopard');
 await untilEight(j,[L],s=>s.room===TRACK8&&s.x<=115.5,100);await j.drive([],8);
 cold=await trackEightRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.eight,true));expect(cold.preview).toBeNull();
 await captureTrack(j,info,'199-actual-body-clear-shutter-closed');
 await restoreTrackProof(page,'leopard');await j.drive([],45);await eightToSeven(j);await sevenMouthReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function shadowTrial(j:TrackNative,info:TestInfo,stroke:Stroke,tag:string,extraNegative=false){
 const page=j.page,old=await trackEightRead(page),witness=(n:string)=>captureTrack(j,info,'199-'+tag+'-'+n);
 if(extraNegative){
  // Full genuine native movement without a fresh start is only transport, never proof.
  await shadowLaunch(j,stroke,204,false);const board=await shadowBoard(j,stroke);
  expect(board).toMatchObject({f:26,actor:{phase:'idle',boardWitness:false,earned:false}});
  await shadowCarry(j,stroke);const land=await shadowDepart(j,stroke);
  expect(land.actor).toMatchObject({earned:false,departureWitness:false});
  await sixFine(j,59.5,25,stroke);await stroke([U],1);await stroke([],3);
  expect((await trackEightRead(page)).toast??'').not.toContain('went back for a straggler');
  await witness('unarmed-real-far-arrival-blank-tent');await shadowRetry(j,stroke);
 }
 for(const phase of [134,24]){
  await shadowLaunch(j,stroke,phase,true,n=>witness('miss-'+n));
  const miss=await shadowBoard(j,stroke,n=>witness('miss-'+phase+'-'+n));
  expect(miss).toMatchObject({f:32,...safeTrack,actor:{phase:'miss',boardWitness:false,rideDistance:0,departureWitness:false,earned:false}});
  await stroke([],2);await shadowRetry(j,stroke);
 }
 if(extraNegative){
  // Genuine boarded deck too early to depart; actual movement cannot give the tent.
  await shadowLaunch(j,stroke,204);const short=await shadowBoard(j,stroke);
  expect(short.actor).toMatchObject({phase:'boarded',boardWitness:true,earned:false});
  await stroke([],3);await stroke([L,J],1);
  const shortLand=await untilEight(j,[L,J],q=>q.ground&&q.vy>=0&&(q.f===26||q.f===32),100,stroke,1);
  expect(shortLand.actor).toMatchObject({phase:'miss',departureWitness:false,earned:false});
  await stroke([],3);
  if(shortLand.f===26){await stroke([D,J],1);await stroke([],1);}
  const lower=await untilEight(j,[],q=>q.ground&&q.vy>=0&&[27,29,32].includes(q.f),100,stroke,1);
  if(lower.f!==32){await untilEight(j,[R],q=>q.x>=68.5,80,stroke,1);await stroke([],3);}
  await untilEight(j,[],q=>q.ground&&q.vy>=0&&q.f===32,100,stroke,1);
  expect((await trackEightRead(page)).actor).toMatchObject({phase:'miss',departureWitness:false,earned:false});
  await shadowRetry(j,stroke);

 }
 const launch=await shadowLaunch(j,stroke,204,true,n=>witness('correct-'+n));
 expect(launch.actor).toMatchObject({phase:'armed',boardWindow:true});
 const board=await shadowBoard(j,stroke,n=>witness('correct-'+n));
 expect(board).toMatchObject({room:TRACK8,f:26,ground:true,hp:5,actor:{phase:'boarded',boardWitness:true,earned:false},bridge:{riding:true}});
 const carry=await shadowCarry(j,stroke,n=>witness('correct-'+n));
 expect(carry.actor).toMatchObject({phase:'ride',boardWitness:true,departureWitness:false});expect(carry.actor!.rideDistance).toBeGreaterThanOrEqual(96);
 const land=await shadowDepart(j,stroke,n=>witness('correct-'+n));
 expect(land).toMatchObject({room:TRACK8,f:25,...safeTrack,actor:{phase:'earned',boardWitness:true,departureWitness:true,earned:true}});
 await sixFine(j,58.5,25,stroke);await witness('earned-tent-side-view');
 await sixFine(j,59.5,25,stroke);await stroke([],3);await stroke([U],1);await stroke([],5);
 const read=await trackEightRead(page);expect(read.toast).toContain('went back for a straggler');expect(read.actor).toMatchObject({earned:true});
 await witness('actual-tent-read');expect(eightInventory(read)).toEqual(eightInventory(old));
}

test('199: actual keyboard tracks true moving deck shadow, early and late miss and physical catch retries; unarmed full ride no proof, valid carry and far tent read and reciprocal reset',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSeven(page),raw=await netRaw(page),writes=await netWrites(page);
 await sevenToEightMouth(j);await sevenToEight(j);await eightToControl(j);
 const h=continuousTrackKeys(j);await shadowTrial(j,info,h,'actual',true);
 await shadowRetry(j,h);await eightControlToEast(j);await eightToSeven(j);await sevenMouthReturn(j);
 await sevenToEightMouth(j);await sevenToEight(j);expect(await trackEightRead(page)).toMatchObject({room:TRACK8,f:28,...safeTrack,actor:eightInitial});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('199: trusted rotated touch genuine early/late misses and safe retries, true timed moving shadow, native carry and actual far tent read, no writes',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await lawfulTrackSeven(page),raw=await netRaw(page),writes=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  await sevenToEightMouth(j);let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');
    if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  const prior=await audit();await sevenToEight(j,stroke);expect(await audit()).toMatchObject({keyboard:prior.keyboard,synthetic:0});
  await eightToControl(j);const baseline=await audit();await shadowTrial(j,info,stroke,'portrait');await stroke([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});

test('199: actual Low preset and custom low-cost weather off render live deck silhouette edges at near and far phases, no stale shadow',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackSeven(page),raw=await netRaw(page),writes=await netWrites(page);
 await sevenToEightMouth(j);await sevenToEight(j);await eightToControl(j);
 const stroke=continuousTrackKeys(j);
 for(const quality of [1,5]){
  await page.evaluate(quality=>{
   const g=(window as unknown as FannWindow).__game;
   g.settings.quality=quality;
   if(quality===5)Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});
   g.saveSettings();g.onQuality?.();
  },quality);
  await sixFine(j,78.5,28,stroke);await stroke([],3);
  let previous:number|undefined;
  for(const phase of [204,134]){
   const s=await untilEight(j,[],q=>q.bridge?.phase===phase,240,stroke,1);exactShadow(s);
   if(previous!==undefined)expect(Math.abs(s.actor!.shadowX-previous)).toBeGreaterThan(96);previous=s.actor!.shadowX;
   const rendered=await page.evaluate(()=>{
    const w=window as unknown as {__game:import('../src/game/game').Game;__dev:{renderStats():{graphics:{effective:{weather:number}}}}};
    const g=w.__game,p=g.scene as import('../src/game/play').Play;
    const platform=p.ents.find(e=>'dxT'in e&&'period'in e&&e.period===220);
    if(!platform)throw Error('No actual bridge');
    const original=platform.render,proto=CanvasRenderingContext2D.prototype,fill=proto.fillRect;
    let deck:number|null=null;const edges:number[][]=[];
    platform.render=function(c,play,x,y){deck=x;original.call(this,c,play,x,y);};
    proto.fillRect=function(x,y,width,height){if(this.fillStyle==='#4c5664'&&width===64&&height===1)edges.push([x,y,width]);return fill.call(this,x,y,width,height);};
    try{g.render(1);}finally{platform.render=original;proto.fillRect=fill;}
    return {deck,edges,quality:g.settings.quality,weather:w.__dev.renderStats().graphics.effective.weather};
   });
   expect(rendered.quality).toBe(quality);if(quality===5)expect(rendered.weather).toBe(0);
   expect(rendered.deck).not.toBeNull();expect(rendered.edges.length).toBeGreaterThanOrEqual(1);
   expect(rendered.edges.every(row=>row[0]===rendered.deck&&row[0]+row[2]===rendered.deck!+64)).toBe(true);
   console.log('Actual rendered deck/shadow edges',JSON.stringify({phase,...rendered}));
   await captureTrack(j,info,'199-actual-'+(quality===1?'Low':'custom-weather-off')+'-shadow-'+phase);
  }
 }
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});
