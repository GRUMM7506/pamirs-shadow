import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {reedBoot} from './fixtures/reed-native';
import {COTTON,NET,SPOOR,WAVES,MOOR,PASS,L,R,U,D,J,oldSpoor,oldWaves,oldNet,oldCotton,spoorArchive,yardHistory,netRead,safeNet,netRaw,netWrites,watchNetWrites,
 isolateNoDouble,netRightUp,startKnots,crossKnots,netLeftDown,netRepairVisit,actualNetLowerFromSpoor,actualNetLowerFromWaves,cottonApproach,cottonReturnToOldRepair,fromNetCotton,toNetCotton,netRepairReturn,netToWaves,wavesRoofDown,
 cottonRead,safeCotton,untilCotton,captureCotton,freshCotton,reedInventory,continuousKeys,cottonToTurn,cottonTurnToCatch,cottonToCatch,cottonReturnTop,cottonDryWalk,cottonRaceToCatch,cottonShelfFromCatch,cottonRetryRace,cottonLocalLaunch,cottonShallowVisit,cottonShallowReturn,type Stroke} from './fixtures/cotton-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(420_000);
const cold=(x:number,y:number)=>expect.objectContaining({flag:'ab:double',x,y,w:1,h:5,closed:true,physical:true,allowed:false});
const warm=(x:number,y:number)=>expect.objectContaining({flag:'ab:double',x,y,w:1,h:5,closed:false,physical:false,allowed:true});
const stock={coins:73,heartShards:1,collected:['coins:k_root:31,14']};
const initial={phase:'idle',progress:0};

test('188: genuine old Spoor route through Net knots and repair note to Cotton both strict Double sides, before any bale handling',async({page},info)=>{
 await watchNetWrites(page);const j=await oldSpoor(page),before=await j.save(),raw=await netRaw(page),count=await netWrites(page);
 await actualNetLowerFromSpoor(j);const note=await netRead(page);
 expect(note).toMatchObject({room:NET,f:45,...safeNet,abilities:['double'],repair:{visible:true}});expect(note.repair?.show).toBeGreaterThan(.6);
 expect(note.trial?.progress).toBe(0);await captureCotton(j,info,'188-actual-old-Net-repair-note-prior-to-Cotton');
 await cottonApproach(j);const atGate=await cottonRead(page);expect(atGate.gates).toContainEqual(warm(0,40));expect(atGate.netWest).toEqual(Array(5).fill(T.EMPTY));
 await captureCotton(j,info,'188-actual-warm-Net-to-Cotton-mouth');
 await fromNetCotton(j);const entry=await cottonRead(page);
 expect(entry).toMatchObject({room:COTTON,f:11,...safeCotton,...stock,abilities:['double'],shape:'11/10/11',receipt:0,stops:0,actor:initial,moorMarker:false});
 expect(entry.cottonEast).toEqual(Array(5).fill(T.EMPTY));expect(entry.gates).toContainEqual(warm(59,6));
 expect(entry.moorUpper).toEqual(Array(3).fill(T.EMPTY));expect(entry.gates).toContainEqual(expect.objectContaining({flag:'moor:fare',x:0,y:19,h:3,closed:true,physical:true,allowed:false}));expect(entry.moorLower).toEqual(Array(5).fill(T.EMPTY));expect(entry.gates).toContainEqual(warm(0,23));
 await captureCotton(j,info,'188-actual-Cotton-east-arrival-no-bale-proof',16);
 await toNetCotton(j);expect(await cottonRead(page)).toMatchObject({room:NET,f:45,...safeCotton,...stock,receipt:0,saveId:SPOOR,abilities:['double']});
 await cottonReturnToOldRepair(j);await j.drive([],24);expect((await netRead(page)).repair?.show).toBeGreaterThan(.6);
 expect((await netRead(page)).trial?.phase).toBe('idle');await captureCotton(j,info,'188-actual-Net-return-old-repair-retained');
 expect(reedInventory(await j.save())).toEqual(reedInventory(before));expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
});

test('188: actual lawful old Waves root isolates missing Double and forged ability on both new side colliders, after anti-pinch clears',async({browser,baseURL},info)=>{
 for(const side of [NET,COTTON]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);const j=await oldWaves(page),raw=await netRaw(page),count=await netWrites(page);
   await actualNetLowerFromWaves(j);await cottonApproach(j);
   if(side===COTTON)await fromNetCotton(j);
   const gx=side===NET?0:59,gy=side===NET?40:6;
   await isolateNoDouble(page,true);await j.drive([],20);
   const read=await cottonRead(page),g=read.gates.find(q=>q.x===gx&&q.y===gy);expect(g?.allowed).toBe(false);if(!g?.closed)expect(g?.overlapsX).toBe(true);
   await j.walk(side===NET?6.5:53.5,.22);await j.drive([],12);
   expect((await cottonRead(page)).gates).toContainEqual(expect.objectContaining({x:gx,y:gy,closed:true,physical:true,allowed:false,overlapsX:false}));
   await j.drive([side===NET?L:R],100);await j.drive([],12);
   const shut=await cottonRead(page,true);expect(shut).toMatchObject({room:side,f:side===NET?45:11,...safeCotton,abilities:[],preview:null,receipt:0,...stock});
   expect(shut.gates).toContainEqual(cold(gx,gy));
   await captureCotton(j,info,'188-actual-cold-forged-'+side);
   await j.walk(side===NET?6.5:53.5,.22);await j.stand(side,side===NET?45:11);
   if(side===NET){await cottonReturnToOldRepair(j);await netRepairReturn(j);await netToWaves(j);await wavesRoofDown(j);expect(await cottonRead(page)).toMatchObject({room:WAVES,f:11,...safeCotton,abilities:[]});}
   expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
  }finally{await ctx.close();}
 }
});

test('188: legitimate old Net archives are unchanged; Cotton requires old root, real visit and Double rather than a forged local pass',async({browser,baseURL},info)=>{
 const cases=[
  {label:'old-Net-Spoor',at:NET,visits:[...yardHistory,NET],abilities:['double'],wanted:NET,pass:0},
  {label:'old-Net-Waves',at:NET,visits:[...spoorArchive.visited,WAVES,NET],abilities:['double'],wanted:NET,pass:0},
  {label:'Cotton-Spoor-root',at:COTTON,visits:[...yardHistory,NET,COTTON],abilities:['double'],wanted:COTTON,pass:0},
  {label:'Cotton-Waves-root',at:COTTON,visits:[...spoorArchive.visited,WAVES,NET,COTTON],abilities:['double'],wanted:COTTON,pass:1},
  {label:'no-Cotton-visit',at:COTTON,visits:[...yardHistory,NET],abilities:['double'],wanted:NET,pass:1},
  {label:'no-Net-root',at:COTTON,visits:[...yardHistory,COTTON],abilities:['double'],wanted:null,pass:1},
  {label:'raw-fake-Double',at:COTTON,visits:[...yardHistory,NET,COTTON],abilities:[],wanted:null,pass:1},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await reedBoot(page,c.at,{...spoorArchive,visited:[...c.visits],abilities:[...c.abilities],flags:{...spoorArchive.flags,[PASS]:c.pass,...(c.label==='raw-fake-Double'?{'ab:double':1}:{})}},{quality:0});
   await j.boot();await j.drive([],60);const s=await cottonRead(page);
   expect(s).toMatchObject({...safeCotton,...stock,abilities:[...c.abilities],receipt:c.pass});
   if(c.wanted)expect(s.room).toBe(c.wanted);else expect(s.room).not.toBe(COTTON);
   if(s.room===COTTON){expect(s.f).toBe(11);expect(s.gates).toContainEqual(warm(59,6));}
   await captureCotton(j,info,'188-actual-archive-'+c.label,6);
  }finally{await ctx.close();}
 }
});

test('188: actual lawful old Net to lower Cotton shore with no bale launch, Moor free lower face and separate upper fare guard preserve ordinary complete dry return',async({page},info)=>{
 await watchNetWrites(page);const j=await oldNet(page),raw=await netRaw(page),count=await netWrites(page);
 await netRightUp(j);await startKnots(j,'right');
 for(let t=0;t<35&&(await netRead(page)).trial?.phase!=='firm';t++)await j.drive([],1);
 await crossKnots(j,'right',continuousKeys(j));await netLeftDown(j);await netRepairVisit(j);
 await cottonApproach(j);await fromNetCotton(j);await cottonToTurn(j);
 await j.drive([L],100);await j.drive([],12);const blocked=await cottonRead(page,true);
 expect(blocked.x).toBeGreaterThan(0);expect(blocked.x).toBeLessThan(6);
 expect(blocked).toMatchObject({room:COTTON,f:22,...safeCotton,receipt:0,actor:initial,preview:null,moorMarker:false});
 expect(blocked.moorUpper).toEqual(Array(3).fill(T.EMPTY));expect(blocked.gates).toContainEqual(expect.objectContaining({flag:'moor:fare',x:0,y:19,h:3,closed:true,physical:true,allowed:false}));expect(blocked.moorLower).toEqual(Array(5).fill(T.EMPTY));expect(blocked.gates).toContainEqual(warm(0,23));expect(blocked.visits).not.toContain(MOOR);
 await captureCotton(j,info,'188-actual-Cotton-west-turn-closed-fare-free-below');
 await cottonDryWalk(j,6.5,22);await cottonTurnToCatch(j);const bank=await cottonRead(page);
 expect(bank).toMatchObject({room:COTTON,f:43,...safeCotton,receipt:0,actor:initial});await captureCotton(j,info,'188-actual-dry-catch-near-shallow-water-without-launch',12);
 await cottonReturnTop(j);await toNetCotton(j);await cottonReturnToOldRepair(j);await netRepairReturn(j);await netToWaves(j);await wavesRoofDown(j);
 expect(await cottonRead(page)).toMatchObject({room:WAVES,f:11,...safeCotton,receipt:0,...stock});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
});

test('188: forged receipt without old Cotton visit cannot settle the real bale or grant a reward on genuine entry',async({page},info)=>{
 await watchNetWrites(page);const j=await oldWaves(page,{flags:{...spoorArchive.flags,[PASS]:1}}),raw=await netRaw(page),count=await netWrites(page);
 await actualNetLowerFromWaves(j);await cottonApproach(j);await fromNetCotton(j);
 const entry=await cottonRead(page);expect(entry).toMatchObject({room:COTTON,f:11,...safeCotton,...stock,receipt:0,actor:{phase:'idle',localRetry:false,earned:false,progress:0}});
 expect(entry.visits).toContain(COTTON);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await captureCotton(j,info,'188-actual-forged-visit-receipt-cleared-live-only');await toNetCotton(j);
});

test('188: historical exact numeric earned pass is read only once; malformed receipt never settles the bale',async({browser,baseURL},info)=>{
 for(const proof of [1,true,'1',2] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);const j=await oldCotton(page,{flags:{...spoorArchive.flags,[PASS]:proof as number}}),raw=await netRaw(page),count=await netWrites(page);
   const old=await cottonRead(page);expect(old).toMatchObject({room:COTTON,f:11,...safeCotton,...stock,receipt:proof,actor:{phase:proof===1?'settled':'idle',earned:proof===1}});
   if(proof===1){
    await cottonToCatch(j);await cottonShelfFromCatch(j);
    const read=await freshCotton(j,[U]);expect(read.actor).toMatchObject({phase:'settled',earned:true,progress:1,nameVisible:true});
    expect(read.toast).toContain('For safeguarding the cargo');await captureCotton(j,info,'188-actual-historical-earned-receipt-on-dry-shelf',16);
    await freshCotton(j,[U],25);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
    await cottonDryWalk(j,46.5,43);await cottonReturnTop(j);await toNetCotton(j);
   }else{
    expect(old.actor).toMatchObject({phase:'idle',earned:false,localRetry:false});await captureCotton(j,info,'188-actual-historical-malformed-receipt-'+String(proof));
   }
   expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
  }finally{await ctx.close();}
 }
});

test('188: genuine rolling cargo early and late misses, wet retrieval and nearest shelf retry, interrupted haul then one exact dry receipt',async({page},info)=>{
 await watchNetWrites(page);const j=await oldWaves(page),before=await j.save(),beforeFlags=(await cottonRead(page)).flags,raw=await netRaw(page),count=await netWrites(page);
 await actualNetLowerFromWaves(j);await cottonApproach(j);await fromNetCotton(j);
 await cottonDryWalk(j,49.5,11);
 const start=await freshCotton(j,[U],1,0);expect(start.actor).toMatchObject({phase:'rolling',earned:false,localRetry:false,progress:0});
 await captureCotton(j,info,'188-actual-top-bale-first-roll-from-dry-launch');
 await cottonRaceToCatch(j);
 const early=await cottonRead(page);expect(early.actor).toMatchObject({phase:'rolling',catchable:false,earned:false});expect(early.actor!.baleX).toBeLessThan(44);
 await captureCotton(j,info,'188-actual-arrived-early-bale-not-yet-in-catch-range');
 // Hold the premature interaction through the actual catch window: no second fresh edge means no catch.
 await page.keyboard.down(U);
 try{
  await j.drive([],1);const pressed=await cottonRead(page);expect(pressed.actor).toMatchObject({phase:'rolling',catchable:false});expect(pressed.toast).toContain('not reached the sling');
  const window=await untilCotton(j,[],s=>s.actor?.catchable===true,180);expect(window.actor).toMatchObject({phase:'rolling',earned:false});
  await captureCotton(j,info,'188-held-Up-during-actual-catch-window-no-auto-catch');
  await untilCotton(j,[],s=>s.actor?.phase==='rolling'&&s.actor.baleX>=49.5,100);
 }finally{await page.keyboard.up(U);}
 await j.drive([],1);const late=await freshCotton(j,[U],1,0);expect(late.actor?.phase).toBe('rolling');expect(late.actor?.catchable).toBe(false);expect(late.toast).toContain('passed the sling');expect(late.receipt).toBe(0);
 const retrieving=await untilCotton(j,[],s=>s.actor?.phase==='retrieving',140);expect(retrieving.actor?.baleX).toBeGreaterThanOrEqual(51);
 await captureCotton(j,info,'188-actual-late-wet-bale-retrieval-no-receipt');
 await untilCotton(j,[],s=>s.actor?.phase==='idle'&&s.actor.localRetry,220);
 expect(await cottonRead(page)).toMatchObject({receipt:0,actor:{baleX:39.5,localRetry:true,earned:false,progress:0}});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await cottonShallowVisit(j);await captureCotton(j,info,'188-actual-shallows-wading-no-Swim');await cottonShallowReturn(j);
 await cottonShelfFromCatch(j);await cottonLocalLaunch(j);await cottonRetryRace(j);
 await untilCotton(j,[],s=>s.actor?.catchable===true,180);
 const caught=await freshCotton(j,[U],1,0);expect(caught.actor).toMatchObject({phase:'caught',earned:false,progress:0});expect(caught.receipt).toBe(0);
 await freshCotton(j,[U],14,0);const pulling=await cottonRead(page);
 expect(pulling.actor?.phase).toBe('pulling');expect(pulling.actor?.progress).toBeGreaterThan(0);expect(pulling.actor?.progress).toBeLessThan(1);
 await captureCotton(j,info,'188-actual-short-haul-before-interruption');await j.drive([],3);
 expect((await cottonRead(page)).actor?.phase).toBe('retrieving');await untilCotton(j,[],s=>s.actor?.phase==='idle'&&s.actor.localRetry,220);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await cottonShelfFromCatch(j);await cottonLocalLaunch(j);await cottonRetryRace(j);await untilCotton(j,[],s=>s.actor?.catchable===true,180);
 await freshCotton(j,[U],1,0);await j.drive([],2);
 await page.keyboard.down(U);
 try{
  const moving=await untilCotton(j,[],s=>s.actor?.phase==='pulling'&&s.actor.progress>.35,100);expect(moving.actor?.progress).toBeLessThan(1);
  await captureCotton(j,info,'188-actual-sustained-haul-moving-bale');
  await untilCotton(j,[],s=>s.actor?.phase==='settled',240);
 }finally{await page.keyboard.up(U);}
 await j.drive([],3);
 const won=await cottonRead(page);expect(won).toMatchObject({room:COTTON,f:43,...safeCotton,...stock,receipt:1,actor:{phase:'settled',baleX:39.5,progress:1,earned:true,nameVisible:true},saveId:WAVES});
 expect(won.actor?.baleY).toBeCloseTo(39.3125,3);expect(won.flags).toEqual({...beforeFlags,[PASS]:1});
 expect(await netWrites(page)).toBe(count+1);expect((await j.save()).flags[PASS]).toBe(1);expect(reedInventory(await j.save())).toEqual(reedInventory(before));
 await cottonShelfFromCatch(j);const read=await freshCotton(j,[U]);expect(read.toast).toContain('For safeguarding the cargo');
 expect(read.actor).toMatchObject({phase:'settled',progress:1,earned:true,nameVisible:true});await captureCotton(j,info,'188-actual-earned-dry-bale-receipt',16);
 const earnedRaw=await netRaw(page);await freshCotton(j,[U],30);expect(await netWrites(page)).toBe(count+1);expect(await netRaw(page)).toBe(earnedRaw);
 await cottonDryWalk(j,46.5,43);await cottonReturnTop(j);await toNetCotton(j);await fromNetCotton(j);
 expect(await cottonRead(page)).toMatchObject({room:COTTON,f:11,...safeCotton,...stock,receipt:1,actor:{phase:'settled',earned:true,progress:1}});
 expect(await netRaw(page)).toBe(earnedRaw);expect(await netWrites(page)).toBe(count+1);
 await j.boot();expect(await cottonRead(page)).toMatchObject({room:WAVES,f:11,...safeCotton,...stock,receipt:1});
 expect(await netRaw(page)).toBe(earnedRaw);expect(await netWrites(page)).toBe(0);
});

test('188: trusted rotated touch races the real bale, late wet recovery and local retry, sustained haul and receipt',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await oldWaves(page),raw=await netRaw(page),count=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){
    if(held)await touch.releaseAtNextFrame();
    await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;
   }
   await j.drive([],n);
  };
  await actualNetLowerFromWaves(j);await cottonApproach(j);let base=await audit();
  await untilCotton(j,[L],s=>s.room===COTTON,120,stroke);await stroke([],25);
  expect(await cottonRead(page)).toMatchObject({room:COTTON,f:11,...safeCotton});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});
  await cottonDryWalk(j,49.5,11);base=await audit();
  await freshCotton(j,[U],1,0,stroke);await cottonRaceToCatch(j,stroke);
  expect((await cottonRead(page)).actor).toMatchObject({phase:'rolling',catchable:false});
  await stroke([U],1);expect((await cottonRead(page)).actor?.catchable).toBe(false);
  await untilCotton(j,[U],s=>s.actor?.catchable===true,180,stroke);
  await captureCotton(j,info,'188-portrait-actual-held-early-at-catch-window');
  await untilCotton(j,[U],s=>s.actor?.phase==='rolling'&&s.actor.baleX>=49.5,100,stroke);
  await stroke([],1);await freshCotton(j,[U],1,0,stroke);expect((await cottonRead(page)).actor?.catchable).toBe(false);
  await untilCotton(j,[],s=>s.actor?.phase==='retrieving',140,stroke);await captureCotton(j,info,'188-portrait-actual-late-bale-near-water');
  await untilCotton(j,[],s=>s.actor?.phase==='idle'&&s.actor.localRetry,220,stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:1});expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
  // Real two-finger climb at the nearby dry catch bank, not a new attempt from the distant launch.
  await cottonDryWalk(j,43.5,43);base=await audit();
  await stroke([],3);await untilCotton(j,[L,J],s=>s.x<=41.5,75,stroke);await stroke([],26);
  await untilCotton(j,[],s=>s.ground&&s.f===40,55,stroke);await j.stand(COTTON,40);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await cottonDryWalk(j,39.5,40);base=await audit();
  const retry=await freshCotton(j,[U],1,0,stroke);expect(retry.actor).toMatchObject({phase:'rolling',localRetry:true});
  await cottonRetryRace(j,stroke);await untilCotton(j,[],s=>s.actor?.catchable===true,180,stroke);
  await freshCotton(j,[U],1,0,stroke);expect((await cottonRead(page)).actor?.phase).toBe('caught');
  await stroke([],2);await untilCotton(j,[U],s=>s.actor?.phase==='pulling'&&s.actor.progress>.4,130,stroke);
  await captureCotton(j,info,'188-portrait-actual-haul-progress');
  await untilCotton(j,[U],s=>s.actor?.phase==='settled',240,stroke);await stroke([],3);
  const earned=await cottonRead(page);expect(earned).toMatchObject({room:COTTON,f:43,...safeCotton,...stock,receipt:1,actor:{phase:'settled',earned:true,baleX:39.5,progress:1}});
  expect(earned.toast).toContain('For safeguarding the cargo');
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  await captureCotton(j,info,'188-portrait-actual-earned-receipt-no-overlap',16);
  expect(await netWrites(page)).toBe(count+1);expect((await j.save()).flags[PASS]).toBe(1);
  await cottonShelfFromCatch(j);base=await audit();await freshCotton(j,[U],1,3,stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});expect(await netWrites(page)).toBe(count+1);
 }finally{await ctx.close();}
});
