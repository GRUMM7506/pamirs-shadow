import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {verifyBlocked} from './fixtures/flume-native';
import {BIRD,CHIME,HORN,crown,net,west,D,J,L,R,U,RIM,oldKit,birdHistory,hornHistory,
 oldBird,oldHorn,oldChime,chimeRead,chimeInventory,safeChime,chimeGate,rawOpen,
 netRaw,netWrites,watchNetWrites,stripHistoricalKit,birdLower,hornLower,
 captureChime,setNetDiagnostic,dryChimeWalk,untilChime,dropChime,riseChime,freshChime,birdChimeRoof,birdFromChimeRoof,hornChimeRoof,hornFromChimeRoof,birdToChime,hornToChime,chimeToBird,chimeToHorn,chimeRiseUpper,chimeDropLower,chimeEastTube,chimeEastToReceiver,chimeReceiverToWest,chimeWestToReceiver,chimeReceiverToEast,chimeInitial,tuneChime,launchChime,type Stroke} from './fixtures/lake-chime-native';
quietPassages();
test.use({serviceWorkers:'block'});test.setTimeout(240_000);
const FACES={bird:[43,0,4,1],chimeBird:[103,50,4,1],horn:[13,17,4,1],chimeHorn:[163,50,4,1],rim:[13,0,4,1]} as const;

test('191: old legal Bird and Horn archives remain stable, Chime requires actual lawful visited root and strict Net',async({browser,baseURL})=>{
 const cases=[
  {label:'old Bird',room:BIRD,saveId:BIRD,visited:birdHistory,abilities:oldKit,flags:{[net]:1},wanted:BIRD},
  {label:'old Horn',room:HORN,saveId:HORN,visited:hornHistory,abilities:oldKit,flags:{[net]:1},wanted:HORN},
  {label:'Chime via Bird',room:CHIME,saveId:CHIME,visited:[...birdHistory,CHIME],abilities:oldKit,flags:{[net]:2},wanted:CHIME},
  {label:'Chime via independent Horn',room:CHIME,saveId:CHIME,visited:[...hornHistory,CHIME],abilities:oldKit,flags:{[net]:true as unknown as number},wanted:CHIME},
  {label:'Chime via Horn → Bird archive',room:BIRD,saveId:BIRD,visited:[...hornHistory,CHIME,BIRD],abilities:oldKit,flags:{[net]:1},wanted:BIRD},
  {label:'Chime via Bird → Horn archive',room:HORN,saveId:HORN,visited:[...birdHistory,CHIME,HORN],abilities:oldKit,flags:{[net]:1},wanted:HORN},
  {label:'unvisited Chime address',room:CHIME,saveId:BIRD,visited:birdHistory,abilities:oldKit,flags:{[net]:1},wanted:BIRD},
  {label:'naked cycle no old lawful root',room:CHIME,saveId:CHIME,visited:[CHIME,BIRD,HORN],abilities:[],flags:{[net]:1},wanted:null},
  {label:'malformed net cannot restore Chime',room:CHIME,saveId:crown,visited:[...birdHistory,CHIME],abilities:oldKit,flags:{[net]:'1' as unknown as number},wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const extra={room:c.room,saveId:c.saveId,visited:[...c.visited],abilities:[...c.abilities],flags:c.flags};
   const j=c.room===BIRD?await oldBird(page,extra):c.room===HORN?await oldHorn(page,extra):await oldChime(page,extra);
   const s=await chimeRead(page);
   expect(s,c.label).toMatchObject(safeChime);
   if(c.wanted)expect(s.room,c.label).toBe(c.wanted);else expect(s.room,c.label).not.toBe(CHIME);
   if(c.wanted){
    const saved=await netRaw(page);await j.boot();expect(await chimeRead(page),c.label).toMatchObject({room:c.wanted,...safeChime});
    expect(await netWrites(page),c.label).toBe(0);expect(await netRaw(page),c.label).toBe(saved);
   }
  }finally{await ctx.close();}
 }
});

for(const bad of [0,'1'] as const)test('191: all four physical Chime faces deny missing or malformed Net '+String(bad),async({page},info)=>{
 const j=await oldBird(page,{flags:{[net]:bad as number,[west]:1},abilities:['swim','double','wall','dash','hook']});
 // Isolated negative poses only. Positive proof comes from actual old-room input.
 await verifyBlocked(j,{room:BIRD,x:44.5,feet:3,gate:FACES.bird,side:'up',input:[J],other:CHIME});
 expect((await chimeRead(page,[FACES.bird],true)).gates).toContainEqual(chimeGate(FACES.bird,true));
 await verifyBlocked(j,{room:CHIME,x:104.5,feet:47,gate:FACES.chimeBird,side:'down',input:[D,J],other:BIRD});
 await verifyBlocked(j,{room:CHIME,x:164.5,feet:47,gate:FACES.chimeHorn,side:'down',input:[D,J],other:HORN});
 const below=await chimeRead(page,[FACES.chimeBird,FACES.chimeHorn],true);
 expect(below.tiles).toEqual([rawOpen(FACES.chimeBird),rawOpen(FACES.chimeHorn)]);
 expect(below.gates).toEqual(expect.arrayContaining([chimeGate(FACES.chimeBird,true),chimeGate(FACES.chimeHorn,true)]));
 expect(below.preview).not.toBe(HORN);expect(below.flags[net]).toBe(bad);
 await captureChime(j,info,'191-actual-closed-Chime-Horn-lower-'+bad);
 await verifyBlocked(j,{room:HORN,x:14.5,feet:20,gate:FACES.horn,side:'up',input:[J],other:CHIME});
 const horn=await chimeRead(page,[FACES.horn],true);expect(horn.tiles).toEqual([rawOpen(FACES.horn)]);
 expect(horn.gates).toContainEqual(chimeGate(FACES.horn,true));expect(horn.preview).not.toBe(CHIME);
});

test('191: actual old lawful Bird ascends new strict Net-only roof without kit, both new reciprocal faces, old lower Bird return preserved',async({page},info)=>{
 await watchNetWrites(page);const j=await oldBird(page,{flags:{[net]:true as unknown as number,[west]:1}}),raw=await netRaw(page),writes=await netWrites(page),old=await chimeRead(page);
 expect(old).toMatchObject({room:BIRD,f:65,...safeChime,abilities:['swim','double']});
 await stripHistoricalKit(page);await birdChimeRoof(j);
 expect((await chimeRead(page,[FACES.bird],true)).gates).toContainEqual(chimeGate(FACES.bird,false));
 await captureChime(j,info,'191-actual-old-Bird-roof-Net-only-no-kit');
 await birdToChime(j);expect(await chimeRead(page)).toMatchObject({room:CHIME,f:47,...safeChime,abilities:[]});
 await captureChime(j,info,'191-actual-Bird-Chime-dry-entry');
 await chimeToHorn(j);await hornFromChimeRoof(j);
 expect(await chimeRead(page)).toMatchObject({room:HORN,f:28,...safeChime,abilities:[]});
 await captureChime(j,info,'191-actual-Chime-to-Horn-inset-without-any-kit');
 await dryChimeWalk(j,HORN,14.5,28);for(const f of [26,23,20])await riseChime(j,HORN,f);
 await hornToChime(j);await chimeToBird(j);await birdFromChimeRoof(j);await birdLower(j);
 const end=await chimeRead(page);
 expect(end).toMatchObject({room:BIRD,f:65,...safeChime,abilities:[],visits:expect.arrayContaining([BIRD,CHIME,HORN])});
 expect(chimeInventory(end)).toEqual({...chimeInventory(old),abilities:[]});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('191: genuine independent old Horn archive reaches Chime, returns via old Bird and all four native seams without tube completion',async({page},info)=>{
 await watchNetWrites(page);const j=await oldHorn(page),raw=await netRaw(page),writes=await netWrites(page),old=await chimeRead(page);
 expect(old).toMatchObject({room:HORN,f:48,...safeChime,abilities:['swim','double']});
 await hornChimeRoof(j);await captureChime(j,info,'191-actual-old-Horn-inset-roof-Net');
 await hornToChime(j);await captureChime(j,info,'191-actual-Horn-to-Chime-east-f47');
 await chimeToBird(j);await birdFromChimeRoof(j);
 expect(await chimeRead(page)).toMatchObject({room:BIRD,f:11,...safeChime});
 await dryChimeWalk(j,BIRD,44.5,11);for(const f of [9,6,3])await riseChime(j,BIRD,f);
 await birdToChime(j);await chimeToHorn(j);await hornFromChimeRoof(j);await hornLower(j);
 const end=await chimeRead(page);
 expect(end).toMatchObject({room:HORN,f:48,...safeChime,visits:expect.arrayContaining([BIRD,CHIME,HORN])});
 expect(chimeInventory(end)).toEqual(chimeInventory(old));expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('191: genuine warm Chime arrivals with revoked Net close both aligned lower gates, overlap waits safely on actual Bird roof, reopen reciprocal route',async({page},info)=>{
 await watchNetWrites(page);const j=await oldBird(page),raw=await netRaw(page),writes=await netWrites(page);
 await birdChimeRoof(j);await birdToChime(j);
 await setNetDiagnostic(page,'1');await j.drive([],5);
 const blocked=await chimeRead(page,[FACES.chimeBird,FACES.chimeHorn],true);
 expect(blocked.gates).toEqual(expect.arrayContaining([chimeGate(FACES.chimeBird,true),chimeGate(FACES.chimeHorn,true)]));
 expect(blocked.preview).toBeNull();
 await dryChimeWalk(j,CHIME,104.5,47);await dropChime(j,CHIME,50);
 expect(await chimeRead(page,[],true)).toMatchObject({room:CHIME,f:50,...safeChime,preview:null});
 await captureChime(j,info,'191-actual-cold-lower-Bird-f50-catch');await riseChime(j,CHIME,47);
 await dryChimeWalk(j,CHIME,164.5,47);await dropChime(j,CHIME,50);
 const lower=await chimeRead(page,[],true);expect(lower).toMatchObject({room:CHIME,f:50,...safeChime,preview:null});
 expect(lower.gates).toContainEqual(chimeGate(FACES.chimeHorn,true));await captureChime(j,info,'191-actual-cold-lower-Horn-f50-catch');await riseChime(j,CHIME,47);
 await setNetDiagnostic(page,1);await j.drive([],45);await chimeToBird(j);
 await page.keyboard.down(J);
 try{
  let s=await chimeRead(page);let found=false;
  for(let i=0;i<25;i++){
   await j.drive([],1);s=await chimeRead(page);
   if(s.room===BIRD&&s.gates.some(g=>g.x===43&&g.y===0&&g.overlaps)){found=true;break;}
  }
  expect(found,JSON.stringify(s)).toBe(true);expect(s.clip).toBe(false);
  await setNetDiagnostic(page,0);await j.drive([],1);
  const held=await chimeRead(page);
  expect(held.gates).toContainEqual(expect.objectContaining({x:43,y:0,allowed:false,closed:false,overlaps:true}));
  expect(held.clip).toBe(false);
 }finally{await page.keyboard.up(J);}
 await untilChime(j,[],s=>s.room===BIRD&&s.f===3&&s.ground,115);await j.drive([],5);
 const roof=await chimeRead(page,[],true);expect(roof.gates).toContainEqual(chimeGate(FACES.bird,true));expect(roof.preview).toBeNull();
 await setNetDiagnostic(page,true);await j.drive([],45);await birdToChime(j);await chimeToHorn(j);
 expect(await chimeRead(page)).toMatchObject({room:HORN,f:20,...safeChime});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('191: muted real two-tube adjustments, one wrong reply, interruption and true reflected pair, wet short recoveries and local signal read/reset',async({page},info)=>{
 await watchNetWrites(page);const j=await oldBird(page),raw=await netRaw(page),writes=await netWrites(page),old=await chimeRead(page);
 await stripHistoricalKit(page);await birdChimeRoof(j);await birdToChime(j);await chimeRiseUpper(j);await chimeEastTube(j);
 const first=await chimeRead(page);
 expect(first).toMatchObject({room:CHIME,f:11,...safeChime,sfx:0,music:0,actor:chimeInitial,abilities:[]});
 await captureChime(j,info,'191-actual-east-tube-default-visible-direction');
 await page.keyboard.down(U);
 try{
  await j.drive([],1);expect((await chimeRead(page)).actor?.settings).toEqual([2,1]);
  await j.drive([],42);expect((await chimeRead(page)).actor).toMatchObject({phase:'idle',settings:[2,1]});
 }finally{await page.keyboard.up(U);}
 await captureChime(j,info,'191-actual-east-tube-held-only-one-notch',8);
 await chimeEastToReceiver(j,name=>captureChime(j,info,name));
 const launched=await launchChime(j);
 expect(launched.actor?.settings).toEqual([2,1]);
 const outbound=await untilChime(j,[],s=>s.actor?.phase==='outbound'&&s.actor.pulsePositions[0]?.[0]<=70,180);
 expect(outbound.actor?.reflected).toEqual([false,false]);
 await captureChime(j,info,'191-actual-single-outgoing-arc-near-water');
 const moving=await untilChime(j,[],s=>s.actor?.phase==='return'&&s.actor.reflected[0]===true,220);
 expect(moving.actor?.pulsePositions).not.toEqual(launched.actor?.pulsePositions);
 expect(moving.actor?.reflected).toEqual([true,false]);
 await captureChime(j,info,'191-actual-one-correct-wet-reflection-glint');
 await untilChime(j,[],s=>s.actor?.phase==='return'&&s.actor.pulsePositions[0]?.[1]<=13.6,100);
 await captureChime(j,info,'191-actual-one-correct-returning-water-pulse');
 const miss=await untilChime(j,[],s=>s.actor?.phase==='miss',220);
 expect(miss.actor).toMatchObject({phase:'miss',settings:[2,1],reflected:[true,false],arrived:[true,false]});
 expect(miss.toast).toContain('echo broke off');await captureChime(j,info,'191-actual-wrong-second-tube-real-miss',10);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await chimeReceiverToWest(j,name=>captureChime(j,info,name));await captureChime(j,info,'191-actual-west-tube-before-adjustment');
 await tuneChime(j,[2,2]);await tuneChime(j,[2,0]);
 await captureChime(j,info,'191-actual-west-tube-correct-water-facing',8);
 await dryChimeWalk(j,CHIME,9.5,11);await j.drive([],25);
 const rim=await chimeRead(page,[FACES.rim],true);
 expect(rim.tiles).toEqual([Array(4).fill(T.EMPTY)]);expect(rim.gates).toContainEqual(expect.objectContaining({flag:'all:ab:swim,ab:double,boss:nahang',x:13,y:0,w:4,h:1,closed:true,physical:true,allowed:false}));expect(rim.preview).not.toBe(RIM);expect(rim.visits).not.toContain(RIM);
 await captureChime(j,info,'191-actual-top-west-vista-strict-cold-Rim');
 await dryChimeWalk(j,CHIME,33.5,11);await chimeWestToReceiver(j);
 await launchChime(j);
 await untilChime(j,[R],s=>s.x>=60.5,80);await j.drive([],6);
 const interrupted=await chimeRead(page);expect(interrupted.actor).toMatchObject({phase:'miss',settings:[2,0],arrived:[],reflected:[]});
 expect(interrupted.toast).toContain('signal was interrupted');
 await dryChimeWalk(j,CHIME,57.5,11);
 const again=await launchChime(j);expect(again.actor?.settings).toEqual([2,0]);
 await untilChime(j,[],s=>s.actor?.phase==='outbound'&&s.actor.pulsePositions[0]?.[0]<=70&&s.actor.pulsePositions[1]?.[0]>=46,180);
 await captureChime(j,info,'191-actual-paired-outgoing-arcs-before-real-reflection');
 const reflection=await untilChime(j,[],s=>s.actor?.phase==='return'&&s.actor.reflected.every(v=>v),220);
 expect(reflection.actor?.pulsePositions).not.toEqual(again.actor?.pulsePositions);
 await captureChime(j,info,'191-actual-true-both-wet-reflection-glints');
 await untilChime(j,[],s=>s.actor?.phase==='return'&&s.actor.pulsePositions.every(([,y])=>y<=13.6),100);
 await captureChime(j,info,'191-actual-true-both-reflections-moving-to-receiver');
 const complete=await untilChime(j,[],s=>s.actor?.phase==='matched',220);
 expect(complete.actor).toMatchObject({phase:'matched',settings:[2,0],reflected:[true,true],arrived:[true,true]});
 expect(complete.actor?.pulsePositions.every(([x])=>Math.abs(x-57.5)<.05)).toBe(true);
 expect(complete.toast).toContain('Both replies reached the landing');await captureChime(j,info,'191-actual-matched-two-replies-visible',10);
 const result=await freshChime(j,[U],1,8);expect(result.toast).toContain('not everyone could get home before dark');
 expect(result).toMatchObject({room:CHIME,f:11,...safeChime,actor:{phase:'matched'},visits:expect.arrayContaining([CHIME])});
 expect(result.stops).toBe(0);expect(chimeInventory(result)).toEqual({...chimeInventory(old),abilities:[]});
 await captureChime(j,info,'191-actual-readable-signal-no-progression',10);
 await freshChime(j,[U],30,5);expect((await chimeRead(page)).actor).toMatchObject({phase:'matched',arrived:[true,true]});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 // The opposite tube must matter as well: changing only A invalidates the
 // previous match, B genuinely returns, and the old local result cannot persist.
 await chimeReceiverToEast(j);await tuneChime(j,[0,0]);await chimeEastToReceiver(j);
 await launchChime(j);
 const reverseMiss=await untilChime(j,[],s=>s.actor?.phase==='miss',240);
 expect(reverseMiss.actor).toMatchObject({settings:[0,0],reflected:[false,true],arrived:[false,true]});
 expect(reverseMiss.toast).toContain('echo broke off');
 await captureChime(j,info,'191-actual-opposite-wrong-east-tube-misses-after-local-match');
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await chimeReceiverToEast(j);await chimeDropLower(j);await chimeToBird(j);
 await birdToChime(j);expect((await chimeRead(page)).actor).toEqual(chimeInitial);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('191: trusted rotated touch real vertical entry, held tube notch, wrong echo, correct pair and local read while audio muted',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await oldHorn(page),raw=await netRaw(page),writes=await netWrites(page),old=await chimeRead(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  await stripHistoricalKit(page);await hornChimeRoof(j);let base=await audit();await hornToChime(j,stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});
  await stroke([],4);
  await chimeRiseUpper(j);await chimeEastTube(j);base=await audit();
  await stroke([U],1);expect((await chimeRead(page)).actor?.settings).toEqual([2,1]);
  await stroke([U],42);expect((await chimeRead(page)).actor?.settings).toEqual([2,1]);
  await stroke([],4);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});
  await captureChime(j,info,'191-portrait-real-held-tube-only-one-notch');
  // Actual rotated movement from the east shore through the shallow catch and two ordinary touch jumps.
  await dryChimeWalk(j,CHIME,77.5,13);base=await audit();
  await untilChime(j,[L],s=>s.x<=73.5,100,stroke);await untilChime(j,[],s=>s.ground&&s.f===15,100,stroke);
  expect(await chimeRead(page)).toMatchObject({wet:true,wading:true,swimming:false,air:600,hp:5,deaths:0});
  await captureChime(j,info,'191-portrait-real-shallow-f15-full-air');
  await untilChime(j,[L],s=>s.x<=64.5,210,stroke);await stroke([],3);
  await untilChime(j,[L,J],s=>s.x<=62.75,70,stroke);await untilChime(j,[],s=>s.ground&&s.f===13,90,stroke);
  await stroke([],3);await untilChime(j,[L,J],s=>s.x<=59.75,70,stroke);await untilChime(j,[],s=>s.ground&&s.f===11,100,stroke);
  await untilChime(j,[L],s=>s.x<=57.8,70,stroke);await stroke([],8);
  expect(await chimeRead(page)).toMatchObject({room:CHIME,f:11,...safeChime});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await launchChime(j,stroke);await untilChime(j,[],s=>s.actor?.phase==='miss',250,stroke);
  expect((await chimeRead(page)).actor).toMatchObject({arrived:[true,false],reflected:[true,false]});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});
  await chimeReceiverToWest(j);base=await audit();await tuneChime(j,[2,2],stroke);await tuneChime(j,[2,0],stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});await captureChime(j,info,'191-portrait-two-separate-real-west-notches');
  await chimeWestToReceiver(j);base=await audit();
  await launchChime(j,stroke);
  await untilChime(j,[],s=>s.actor?.phase==='return'&&s.actor.reflected.every(v=>v),240,stroke);
  await captureChime(j,info,'191-portrait-real-reflected-pulse-silent');
  await untilChime(j,[],s=>s.actor?.phase==='matched',220,stroke);
  const result=await freshChime(j,[U],1,8,stroke);
  expect(result).toMatchObject({room:CHIME,f:11,...safeChime,sfx:0,music:0,actor:{phase:'matched',settings:[2,0],arrived:[true,true],reflected:[true,true]}});
  expect(result.toast).toContain('not everyone could get home before dark');
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  await captureChime(j,info,'191-portrait-readable-complete-real-signal',10);
  await chimeReceiverToEast(j);await chimeDropLower(j);await dryChimeWalk(j,CHIME,164.5,47);
  base=await audit();await chimeToHorn(j,stroke);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await chimeRead(page)).toMatchObject({room:HORN,f:20,...safeChime});
  expect(chimeInventory(await chimeRead(page))).toEqual({...chimeInventory(old),abilities:[]});
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});
