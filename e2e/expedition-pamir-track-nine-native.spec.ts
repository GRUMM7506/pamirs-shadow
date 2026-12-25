import {expect,test,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import type {Play} from '../src/game/play';
import {BOSS,HOOK,oldBosses,historic,oldHistory,oldFlags,safeTrack,netRaw,netWrites,watchNetWrites,trackGate,rawOpen,revokeTrackProof,restoreTrackProof,captureTrack,dryTrackWalk,continuousTrackKeys,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {oldTrackEight,trackEightRead,eightInitial} from './fixtures/pamir-track-eight-native';
import {BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9,BEACON,oldTrackNine,trackNineRead,lawfulTrackEight,untilNine,eightToNineMouth,eightMouthReturn,eightToNine,nineToEight,L,R,T,TRACK10,D,J,U,nineInitial,nineInventory,nineToControl,nineControlToEast,exactWind,waitWind,armWind,windBrake,windRetry} from './fixtures/pamir-track-nine-native';
test.use({serviceWorkers:'block'});test.setTimeout(240_000);

test('200: genuine old Track Eight independent Continue and rooted Track Nine actual visits from both historical Bowl and Beacon, strict Hook/Leopard proof',async({browser,baseURL})=>{
 const root=[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8],all=[...root,TRACK9];
 const cases=[
  {label:'old Track Eight without ninth visit',room:TRACK8,saveId:TRACK8,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK8},
  {label:'rooted Track Nine old Bowl',room:TRACK9,saveId:TRACK9,visited:all,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK9},
  {label:'historical numeric Leopard',room:TRACK9,saveId:TRACK9,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:1},wanted:TRACK9},
  {label:'historical true Leopard',room:TRACK9,saveId:TRACK9,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:true as unknown as number},wanted:TRACK9},
  {label:'independent old Beacon root',room:TRACK9,saveId:TRACK9,visited:[BEACON,BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{'p_observatory_shutter':1},wanted:TRACK9},
  {label:'missing Hook with raw forged flag',room:TRACK9,saveId:BACK,visited:all,abilities:historic.filter(a=>a!=='hook'),bosses:oldBosses,flags:{...oldFlags,[HOOK]:1},wanted:BACK},
  {label:'missing Leopard with raw string',room:TRACK9,saveId:BACK,visited:all,abilities:historic,bosses:oldBosses.filter(b=>b!=='leopard'),flags:{...oldFlags,[BOSS]:'1' as unknown as number},wanted:BACK},
  {label:'missing actual ninth visit',room:TRACK9,saveId:TRACK8,visited:root,abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK8},
  {label:'skipped eighth actual visit',room:TRACK9,saveId:TRACK7,visited:[...oldHistory,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK9],abilities:historic,bosses:oldBosses,flags:oldFlags,wanted:TRACK7},
  {label:'naked cyclic addresses',room:TRACK9,saveId:TRACK9,visited:[TRACK7,TRACK8,TRACK9],abilities:['hook'] as typeof historic,bosses:['leopard'],flags:{},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],bosses:[...c.bosses],flags:c.flags};
   const j=c.room===TRACK8?await oldTrackEight(page,extra):await oldTrackNine(page,extra),s=await trackNineRead(page);
   expect(s,c.label).toMatchObject(safeTrack);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(TRACK9);
   if(c.wanted){
    const stable=await netRaw(page);await j.boot();expect(await trackNineRead(page),c.label).toMatchObject({room:c.wanted,...safeTrack});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(stable);
   }
  }finally{await ctx.close();}
 }
});



const FACES={eight:[0,6,1,5],nine:[29,40,1,5],future:[13,0,4,1]} as const;
for(const missing of ['hook','leopard'] as const)test('200: actual shadow west and wind carriage side reject missing '+missing+' independently even raw forged proof, dry physical gates and safe reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackEight(page),raw=await netRaw(page),writes=await netWrites(page);
 await eightToNineMouth(j);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([L],75);await j.drive([],12);const cold=await trackNineRead(page,[FACES.eight],true);
 expect(cold).toMatchObject({room:TRACK8,f:11,...safeTrack,preview:null});expect(cold.tiles).toEqual([rawOpen(FACES.eight)]);expect(cold.gates).toContainEqual(trackGate(FACES.eight,true));
 expect(cold.x).toBeCloseTo(1+5/16,1);await captureTrack(j,info,'200-actual-cold-old-shadow-west-'+missing);
 await restoreTrackProof(page,missing);await j.drive([],45);await eightToNine(j);
 await dryTrackWalk(j,TRACK9,25.5,45);await revokeTrackProof(page,missing);await j.drive([],8);
 await j.drive([R],75);await j.drive([],12);const reverse=await trackNineRead(page,[FACES.nine],true);
 expect(reverse).toMatchObject({room:TRACK9,f:45,...safeTrack,preview:null});expect(reverse.tiles).toEqual([rawOpen(FACES.nine)]);expect(reverse.gates).toContainEqual(trackGate(FACES.nine,true));
 expect(reverse.x).toBeCloseTo(29-5/16,1);
 if(missing==='hook'){expect(reverse.abilities).not.toContain('hook');expect(reverse.flags[HOOK]).toBe(1);}
 else{expect(reverse.bosses).not.toContain('leopard');expect(reverse.flags[BOSS]).toBe('1');}
 await captureTrack(j,info,'200-actual-cold-wind-carriage-side-'+missing);
 await dryTrackWalk(j,TRACK9,25.5,45);await restoreTrackProof(page,missing);await j.drive([],45);await nineToEight(j);await eightMouthReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('200: actual lawful old shadow lower ordinary bypass without deck proof and reciprocal Hook-only new wind room, live next strict roof',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackEight(page),raw=await netRaw(page),writes=await netWrites(page);
 await eightToNineMouth(j);expect(await trackEightRead(page)).toMatchObject({room:TRACK8,f:11,...safeTrack,actor:eightInitial});
 await captureTrack(j,info,'200-actual-old-shadow-west-collar');
 await eightToNine(j);const entered=await trackNineRead(page,[FACES.nine,FACES.future],true);
 expect(entered).toMatchObject({room:TRACK9,f:45,...safeTrack,abilities:['hook'],shape:'1111/1001/1000',stops:0,futureMarkers:0,actor:nineInitial});
 expect(entered.tiles).toEqual([rawOpen(FACES.nine),rawOpen(FACES.future)]);expect(entered.gates).toContainEqual(trackGate(FACES.nine,false));expect(entered.gates).toContainEqual(trackGate(FACES.future,false));expect(entered.visits).not.toContain(TRACK10);
 await captureTrack(j,info,'200-actual-first-wind-carriage-arrival');
 await nineToControl(j);expect((await trackNineRead(page)).actor).toMatchObject(nineInitial);await nineControlToEast(j);
 await nineToEight(j);expect(await trackEightRead(page)).toMatchObject({room:TRACK8,f:11,...safeTrack,actor:eightInitial});
 await eightMouthReturn(j);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('200: genuine actual body overlap holds both strict horizontal gates without pinching, retreat closes and true reopen',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackEight(page),raw=await netRaw(page),writes=await netWrites(page);
 await eightToNineMouth(j);
 async function overlap(room:string,dir:string,x:number,y:number,missing:'hook'|'leopard'){
  await page.keyboard.down(dir);
  try{
   let s=await trackNineRead(page);
   for(let t=0;t<100&&!s.gates.some(g=>g.x===x&&g.y===y&&g.overlaps);t++){await j.drive([],1);s=await trackNineRead(page);}
   expect(s).toMatchObject({room,hp:5,clip:false,deaths:0});expect(s.gates).toContainEqual(expect.objectContaining({x,y,overlaps:true,closed:false,allowed:true}));
   await revokeTrackProof(page,missing);await j.drive([],1);
   const held=await trackNineRead(page);expect(held).toMatchObject({room,hp:5,clip:false,deaths:0});
   expect(held.gates).toContainEqual(expect.objectContaining({x,y,overlaps:true,closed:false,allowed:false}));
  }finally{await page.keyboard.up(dir);}
 }
 await overlap(TRACK8,L,0,6,'hook');await untilNine(j,[R],s=>s.room===TRACK8&&s.x>=4.5,100);await j.drive([],8);
 let cold=await trackNineRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.eight,true));expect(cold.preview).toBeNull();
 await restoreTrackProof(page,'hook');await j.drive([],45);await eightToNine(j);
 await dryTrackWalk(j,TRACK9,25.5,45);await overlap(TRACK9,R,29,40,'leopard');
 await untilNine(j,[L],s=>s.room===TRACK9&&s.x<=25.5,100);await j.drive([],8);
 cold=await trackNineRead(page,[],true);expect(cold.gates).toContainEqual(trackGate(FACES.nine,true));expect(cold.preview).toBeNull();
 await captureTrack(j,info,'200-actual-body-clear-shutter-closed');
 await restoreTrackProof(page,'leopard');await j.drive([],45);await nineToEight(j);await eightMouthReturn(j);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

async function windTrial(j:TrackNative,info:TestInfo,stroke:Stroke,tag:string){
 const page=j.page,old=await trackNineRead(page),witness=(n:string)=>captureTrack(j,info,'200-'+tag+'-'+n);
 // Wrong carriage phase: identical actual run/brake does not earn.
 await armWind(j,stroke,90);await witness('wrong-phase-at-control');
 const wrong=await windBrake(j,stroke,n=>witness('wrong-'+n));expect(wrong.actor!.protectedDistance).toBeLessThan(192);expect(wrong.actor!.earned).toBe(false);
 await witness('wrong-phase-no-fastening');
 // Reset naturally by leaving the trial lane, not clearing actor fields.
 await untilNine(j,[R],s=>s.x>=86,300,stroke,1);await stroke([],2);
 expect((await trackNineRead(page)).actor).toMatchObject({phase:'miss',earned:false});
 await untilNine(j,[L],s=>s.x<=79.2,450,stroke,1);await untilNine(j,[R],s=>s.vx>=0,90,stroke,1);await stroke([],2);
 // Good lee but deliberate failure to brake before gap.
 await armWind(j,stroke,0);await witness('unbraked-valid-phase');
 const miss=await untilNine(j,[L],s=>s.ground&&s.vy>=0&&s.f===15,550,stroke,1);
 expect(miss).toMatchObject({room:TRACK9,f:15,...safeTrack,actor:{phase:'miss',earned:false}});
 expect(miss.x).toBeGreaterThanOrEqual(45);expect(miss.x).toBeLessThan(50);await witness('unbraked-real-catch');
 await windRetry(j,stroke);
 // Actual qualifying sequence: live real carriage, opposing input, wind sample
 // and physical new ground displacement. Reversal + six neutral settled ticks.
 const launch=await armWind(j,stroke,0);await witness('good-live-carriage-start');
 expect(launch.carriage!.phase).toBeLessThanOrEqual(20);
 const initial=await trackNineRead(page);await stroke([L],1);const sampled=await trackNineRead(page);
 expect(exactWind(sampled,initial).axis).toBe(-1);
 const good=await windBrake(j,stroke,n=>witness('good-'+n));
 expect(good).toMatchObject({room:TRACK9,f:11,...safeTrack,actor:{phase:'earned',brakeWitness:true,earned:true}});
 expect(good.actor!.protectedDistance).toBeGreaterThanOrEqual(192);expect(good.x).toBeGreaterThanOrEqual(52);expect(good.x).toBeLessThan(56);
 expect(Math.abs(good.vx)).toBeLessThanOrEqual(.15);expect(good.carriage!.carried).toBe(0);
 await stroke([],1);await stroke([U],1);await stroke([],3);
 const read=await trackNineRead(page);expect(read.toast).toContain('the trailing edge');expect(read.actor).toMatchObject({earned:true});
 await witness('actual-awning-fastening-read');expect(nineInventory(read)).toEqual(nineInventory(old));
}

test('200: actual keyboard wrong-phase cannot earn and unbraked catch recovers, true sheltered displacement and native opposing brake stop before real needles, local fastening and reciprocal reset',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackEight(page),raw=await netRaw(page),writes=await netWrites(page);
 await eightToNineMouth(j);await eightToNine(j);await nineToControl(j);
 const h=continuousTrackKeys(j);await windTrial(j,info,h,'actual');
 await nineControlToEast(j);await nineToEight(j);await eightMouthReturn(j);await eightToNineMouth(j);await eightToNine(j);
 expect(await trackNineRead(page)).toMatchObject({room:TRACK9,f:45,...safeTrack,actor:nineInitial});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('200: trusted rotated touch genuine wrong-phase and unbraked misses, ordinary f15 retry and actual wind-protected run, physical brake and awning read, no writes',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await lawfulTrackEight(page),raw=await netRaw(page),writes=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  await eightToNineMouth(j);let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');
    if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  const prior=await audit();await eightToNine(j,stroke);expect(await audit()).toMatchObject({keyboard:prior.keyboard,synthetic:0});
  await nineToControl(j);const baseline=await audit();await windTrial(j,info,stroke,'portrait');await stroke([],3);
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});

test('200: isolated lawful archive causal diagnostic same actual carriage/time and equal native Left60 inputs compare real lee displacement, exposed and heavy boots without proof',async({browser,baseURL},info)=>{
 const readings=[];
 for(const [label,x,boots] of [['lee',76.5,false],['exposed',69.5,false],['heavy-exposed',69.5,true]] as const){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);const j=await oldTrackNine(page,{visited:[BEACON,BACK,TRACK,TRACK2,TRACK3,TRACK4,TRACK5,TRACK6,TRACK7,TRACK8,TRACK9],abilities:['hook'],bosses:['leopard'],flags:{p_observatory_shutter:1},amulets:boots?['anchor']:[],equipped:boots?['anchor']:[]});
   const raw=await netRaw(page),writes=await netWrites(page),h=continuousTrackKeys(j);
   await untilNine(j,[],s=>s.carriage?.phase===0,600,h,1);
   // Controlled diagnostic only: same actual initial physical surface and
   // native carriage phase; never counts as travel/completion proof.
   await page.evaluate(x=>{const p=(window as unknown as FannWindow).__game.scene as Play,q=p.player;q.place(x*16-q.body.w/2,11*16-q.body.h);},x);
   await h([],3);const before=await trackNineRead(page);
   expect(before).toMatchObject({room:TRACK9,f:11,...safeTrack,actor:nineInitial});let prior=before,lee=0;
   for(let t=0;t<60;t++){
    await h([L],1);const s=await trackNineRead(page),sample=exactWind(s,prior);
    expect(sample.axis).toBe(-1);expect(s.carriage!.carried).toBe(0);if(sample.leeFactor<.2)lee++;prior=s;
   }
   await captureTrack(j,info,'200-actual-diagnostic-'+label);
   const result={label,startTime:before.time,startPhase:before.carriage!.phase,startDeck:before.carriage!.x,finalDeck:prior.carriage!.x,displacement:(before.x-prior.x)*16,vx:prior.vx,lee,boots:prior.actor!.windSample!.boots};
   console.log('Actual equal left60 displacement',JSON.stringify(result));readings.push(result);
   expect(prior.actor).toMatchObject(nineInitial);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
  }finally{await ctx.close();}
 }
 const [lee,exposed,boots]=readings;
 expect(lee!.startTime).toBe(exposed!.startTime);expect(lee!.startTime).toBe(boots!.startTime);
 expect(lee!.startPhase).toBe(exposed!.startPhase);expect(lee!.startDeck).toBe(exposed!.startDeck);expect(lee!.finalDeck).toBe(exposed!.finalDeck);
 expect(lee!.displacement).toBeGreaterThan(exposed!.displacement+40);expect(lee!.vx).toBeCloseTo(exposed!.vx,5);
 expect(lee!.lee).toBeGreaterThan(0);expect(exposed!.lee).toBe(0);expect(boots!.lee).toBe(0);expect(boots!.boots).toBeLessThan(1);
 expect(boots!.displacement).toBeGreaterThan(exposed!.displacement);
});

test('200: actual Low and custom weather off at legal launch render the stored native current sample, sheltered streaks shorter than exposed, real spikes',async({page},info)=>{
 await watchNetWrites(page);const j=await lawfulTrackEight(page),raw=await netRaw(page),writes=await netWrites(page);
 await eightToNineMouth(j);await eightToNine(j);await nineToControl(j);const h=continuousTrackKeys(j);
 for(const quality of [1,5]){
  await page.evaluate(quality=>{
   const g=(window as unknown as FannWindow).__game;g.settings.quality=quality;
   if(quality===5)Object.assign(g.settings.customGraphics,{resolution:1,background:1,weather:0,particles:0,glow:0,bloom:0,fog:0,foreground:false,shafts:false});
   g.saveSettings();g.onQuality?.();
  },quality);
  const before=await waitWind(j,h,0);await h([],1);const s=await trackNineRead(page,[[43,11,3,1],[45,15,5,1]],true),sample=exactWind(s,before);
  expect(s.tiles).toEqual([Array(3).fill(T.SPIKE),Array(5).fill(T.SOLID)]);expect(sample.leeFactor).toBeLessThan(.2);
  const painted=await page.evaluate(()=>{
   const w=window as unknown as FannWindow,g=w.__game,p=g.scene as Play;
   const a=p.ents.find(e=>'windSample'in e&&'protectedDistance'in e) as import('../src/game/entities/pamir-track-lee').PamirTrackLee;
   const original=a.render,proto=CanvasRenderingContext2D.prototype,fill=proto.fillRect;let camX=0,camY=0;const points:number[][]=[];
   a.render=function(c,play,x,y){camX=this.x-x;camY=this.y-y;original.call(this,c,play,x,y);};
   proto.fillRect=function(x,y,width,height){if(['#637d90','#92a8b5','#b6c7cd'].includes(String(this.fillStyle))&&width===1)points.push([x,y]);return fill.call(this,x,y,width,height);};
   try{g.render(1);}finally{a.render=original;proto.fillRect=fill;}
   return {camX,camY,points,quality:g.settings.quality,weather:w.__dev.renderStats().graphics.effective.weather,sample:a.windSample};
  });
  expect(painted.quality).toBe(quality);if(quality===5)expect(painted.weather).toBe(0);expect(painted.sample).toEqual(sample);
  const lo=sample.carriageX+3.25*16,hi=sample.carriageX+7.25*16;
  const row=painted.points.filter(([,y])=>y!+painted.camY>=11*16-25&&y!+painted.camY<=11*16-18).map(([x])=>x!+painted.camX);
  const groups=(xs:number[])=>{let n=0,m=0,last=-Infinity;for(const x of [...new Set(xs)].sort((a,b)=>a-b)){n=x===last+1?n+1:1;m=Math.max(m,n);last=x;}return m;};
  const leeLength=groups(row.filter(x=>x>=lo&&x<hi)),outsideLength=groups(row.filter(x=>x<lo||x>=hi));
  expect(leeLength).toBeGreaterThan(0);expect(outsideLength).toBeGreaterThan(leeLength+3);
  console.log('Actual rendered current',JSON.stringify({quality,weather:painted.weather,leeLength,outsideLength,leeFactor:sample.leeFactor,carriage:sample.carriageX}));
  await captureTrack(j,info,'200-actual-'+(quality===1?'Low':'weather-off')+'-current-projection');
 }
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});
