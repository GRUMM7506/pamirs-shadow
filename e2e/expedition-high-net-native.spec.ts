import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {SPOOR,NET,WAVES,L,R,U,D,J,oldSpoor,oldWaves,spoorArchive,yardHistory,netRead,safeNet,netRaw,netWrites,watchNetWrites,isolateNoDouble,
 fromSpoorNet,toSpoorNet,spoolWest,untilNet,captureNet,freshNet,reedInventory,netRightUp,netRightDown,netLeftDown,netLeftUp,netToWaves,wavesRoofDown,wavesRoofUp,wavesToNet,startKnots,knotJump,knotWalk,crossKnots,continuousKeys,hammockCatch,hammockRecover,netRepairVisit,netRepairReturn,type Stroke} from './fixtures/high-net-native';
import {reedBoot} from './fixtures/reed-native';

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(420_000);
const cold=(x:number,y:number,w=1,h=5)=>expect.objectContaining({flag:'ab:double',x,y,w,h,closed:true,physical:true});
const warm=(x:number,y:number,w=1,h=5)=>expect.objectContaining({flag:'ab:double',x,y,w,h,closed:false,physical:false});

test('187: lawful old Spoor enters and returns through strict Double east pair, before operating the optional net',async({page},info)=>{
 await watchNetWrites(page);const j=await oldSpoor(page),before=await netRead(page),raw=await netRaw(page),writes=await netWrites(page);
 expect(before).toMatchObject({room:SPOOR,f:11,...safeNet,abilities:['double']});expect(before.spoorWest).toEqual(Array(5).fill(T.EMPTY));expect(before.gates).toContainEqual(warm(0,6));
 await fromSpoorNet(j);const entry=await netRead(page);
 expect(entry).toMatchObject({room:NET,f:28,...safeNet,shape:'0111/0101/1100/1000',abilities:['double'],stops:0});
 expect(entry.gates).toContainEqual(warm(119,23));expect(entry.netEast).toEqual(Array(5).fill(T.EMPTY));expect(entry.netCotton).toEqual(Array(5).fill(T.EMPTY));expect(entry.gates).toContainEqual(warm(0,40));expect(entry.netSouth).toEqual(Array(4).fill(T.EMPTY));
 expect(entry.trial?.phase).toBe('idle');await captureNet(j,info,'187-real-Spoor-to-Net-east-threshold',16);
 await toSpoorNet(j);expect(await netRead(page)).toMatchObject({room:SPOOR,f:11,...safeNet,coins:before.coins,collected:before.collected,flags:before.flags,abilities:['double'],saveId:SPOOR});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await captureNet(j,info,'187-real-Net-to-Spoor-east-return',12);
});

test('187: strict real Double gates close both new side faces with isolated forged flag and never preview across',async({browser,baseURL},info)=>{
 for(const side of [SPOOR,NET]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldSpoor(page),before=await netRead(page),raw=await netRaw(page);
   if(side===NET)await fromSpoorNet(j);else await spoolWest(j);
   await isolateNoDouble(page,true);await j.drive([],20);
   const afterStrip=await netRead(page),gateX=side===SPOOR?0:119;const g=afterStrip.gates.find(q=>q.x===gateX&&q.y===(side===SPOOR?6:23));
   expect(g?.allowed).toBe(false);if(!g?.closed)expect(g?.overlapsX).toBe(true);
   console.log('187 cold gate anti-pinch witness',JSON.stringify({side,x:afterStrip.x,gate:g}));
   await j.walk(side===SPOOR?10.5:113.5,.22);await j.drive([],20);
   const cleared=await netRead(page);expect(cleared.gates).toContainEqual(expect.objectContaining({x:gateX,overlapsX:false,closed:true,physical:true,allowed:false}));
   await j.drive([side===SPOOR?L:R],78);await j.drive([],16);
   const blocked=await netRead(page,true);expect(blocked).toMatchObject({room:side,f:side===SPOOR?11:28,...safeNet,abilities:[],preview:null});
   expect(blocked.gates).toContainEqual(side===SPOOR?cold(0,6):cold(119,23));
   expect(blocked.coins).toBe(before.coins);expect(await netRaw(page)).toBe(raw);
   if(side===SPOOR)await j.walk(10.5,.22);else await j.walk(113.5,.22);
   await j.stand(side,side===SPOOR?11:28);await captureNet(j,info,'187-actual-cold-forged-'+side,12);
  }finally{await ctx.close();}
 }
});

test('187: lawful old Spoor and Waves roots restore old addresses, Net archive requires real connected history and Double',async({browser,baseURL},info)=>{
 const cases=[
  {label:'old-Spoor',at:SPOOR,visits:yardHistory,abilities:['double'],wanted:SPOOR},
  {label:'old-Waves',at:WAVES,visits:[...yardHistory,WAVES],abilities:['double'],wanted:WAVES},
  {label:'Net-via-Spoor',at:NET,visits:[...yardHistory,NET],abilities:['double'],wanted:NET},
  {label:'Net-via-old-Waves',at:NET,visits:[...spoorArchive.visited,WAVES,NET],abilities:['double'],wanted:NET},
  {label:'fake-no-visit-Net',at:NET,visits:yardHistory,abilities:['double'],wanted:SPOOR},
  {label:'fake-no-root-Net',at:NET,visits:[...spoorArchive.visited.filter(x=>x!==SPOOR&&x!==WAVES),NET],abilities:['double'],wanted:null},
  {label:'fake-Double-flag',at:NET,visits:[...yardHistory,WAVES,NET],abilities:[],wanted:null},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await reedBoot(page,c.at,{...spoorArchive,visited:[...c.visits],abilities:[...c.abilities],flags:{...spoorArchive.flags,...(c.label==='fake-Double-flag'?{'ab:double':1}:{})}},{quality:0});
   await j.boot();await j.drive([],75);const actual=await netRead(page);
   expect(actual).toMatchObject({hp:5,ground:true,wet:false,deaths:0,clip:false,coins:73,heartShards:1,collected:['coins:k_root:31,14'],abilities:[...c.abilities]});
   if(c.wanted)expect(actual.room).toBe(c.wanted);else expect(actual.room).not.toBe(NET);
   if(actual.room===NET){expect(actual.trial?.phase).toBe('idle');expect(actual.trial?.contacted).toEqual([]);}
   await captureNet(j,info,'187-real-continue-'+c.label,5);
  }finally{await ctx.close();}
 }
});

test('187: lawful Spoor to Net through true taut support sequence, no final raise needed for both reciprocal exits',async({page},info)=>{
 await watchNetWrites(page);const j=await oldSpoor(page),before=await j.save(),storage=await netRaw(page),count=await netWrites(page);
 await fromSpoorNet(j);await netRightUp(j);
 await captureNet(j,info,'187-actual-Net-right-turn-first-next-supports',12);
 await startKnots(j,'right');await untilNet(j,[],s=>s.trial?.phase==='firm',40);
 const firm=await netRead(page);expect(firm.trial?.supports.every(s=>s.active&&s.oneWay)).toBe(true);
 expect(firm.trial?.remaining).toBeGreaterThan(0);
 await crossKnots(j,'right',continuousKeys(j),async i=>{
  if(i===1)await captureNet(j,info,'187-real-middle-taut-knot-next-and-prior-visible');
 });
 expect((await netRead(page)).trial).toMatchObject({contacted:[0,1,2],progress:0});
 await netLeftDown(j);await netToWaves(j);expect(await netRead(page)).toMatchObject({room:WAVES,f:3,...safeNet,abilities:['double']});
 await captureNet(j,info,'187-actual-Net-bottom-to-old-Waves-roof',10);
 await wavesRoofDown(j);await j.walk(73.5,.22);await j.stand(WAVES,11);
 // Old gong is merely a voluntary challenge; traverse to the new roof without starting it.
 await wavesRoofUp(j);await wavesToNet(j);expect(await netRead(page)).toMatchObject({room:NET,f:47,...safeNet,trial:{phase:'idle',contacted:[],progress:0}});
 await netLeftUp(j);await startKnots(j,'left');await untilNet(j,[],s=>s.trial?.phase==='firm',40);
 await crossKnots(j,'left',continuousKeys(j));expect((await netRead(page)).trial?.contacted).toEqual([2,1,0]);
 await netRightDown(j);await toSpoorNet(j);
 expect(await netRead(page)).toMatchObject({room:SPOOR,f:11,...safeNet,saveId:SPOOR});
 expect(reedInventory(await j.save())).toEqual(reedInventory(before));expect(await netRaw(page)).toBe(storage);expect(await netWrites(page)).toBe(count);
 await captureNet(j,info,'187-real-Spoor-roundtrip-without-net-final-read',12);
});

test('187: actual old lawful Waves root then isolated no-kit, ungated roof both ways and strict cold east gate',async({page},info)=>{
 await watchNetWrites(page);const j=await oldWaves(page),before=await netRead(page),storage=await netRaw(page),count=await netWrites(page);
 expect(before).toMatchObject({room:WAVES,f:11,...safeNet,abilities:['double']});expect(before.wavesRoof).toEqual(Array(4).fill(T.EMPTY));
 await isolateNoDouble(page,true);await j.drive([],15);
 await wavesRoofUp(j);await wavesToNet(j);expect(await netRead(page)).toMatchObject({room:NET,f:47,...safeNet,abilities:[],trial:{phase:'idle',contacted:[]}});
 await netRepairVisit(j);const note=await netRead(page);
 expect(note).toMatchObject({room:NET,f:45,...safeNet,abilities:[],repair:{visible:true}});expect(note.repair?.show).toBeGreaterThan(.6);expect(note.repair?.text).toContain('spare rope');
 expect(note.netCotton).toEqual(Array(5).fill(T.EMPTY));expect(note.gates).toContainEqual(cold(0,40));await captureNet(j,info,'187-actual-no-kit-repair-alcove-note-supported');await netRepairReturn(j);
 await netLeftUp(j);await captureNet(j,info,'187-actual-no-kit-upper-left-return-supports',12);
 await netLeftDown(j);await netToWaves(j);await wavesRoofDown(j);await j.stand(WAVES,11);
 // Real one more no-kit crossing without any final net action, followed by the isolated cold eastern face.
 await wavesRoofUp(j);await wavesToNet(j);await netLeftUp(j);
 await startKnots(j,'left');await untilNet(j,[],s=>s.trial?.phase==='firm',40);await crossKnots(j,'left',continuousKeys(j));
 await netRightDown(j);await j.walk(116.5,.22);await j.stand(NET,28);await j.drive([R],90);await j.drive([],10);
 const blocked=await netRead(page,true);expect(blocked).toMatchObject({room:NET,f:28,...safeNet,abilities:[],preview:null});
 expect(blocked.gates).toContainEqual(cold(119,23));await captureNet(j,info,'187-no-kit-east-proof-does-not-open-collider',12);
 await netRightUp(j);await startKnots(j,'right');await untilNet(j,[],s=>s.trial?.phase==='firm',40);await crossKnots(j,'right',continuousKeys(j));
 await netLeftDown(j);await netToWaves(j);await wavesRoofDown(j);expect(await netRead(page)).toMatchObject({room:WAVES,f:11,...safeNet,abilities:[],coins:before.coins,collected:before.collected});
 expect(await netRaw(page)).toBe(storage);expect(await netWrites(page)).toBe(count);
});

test('187: wet early departure, actual late loosening fall, recover by dry hammock lips, then genuine raised net and local reset',async({page},info)=>{
 await watchNetWrites(page);const j=await oldSpoor(page),storage=await netRaw(page),count=await netWrites(page),before=await netRead(page);
 await fromSpoorNet(j);await netRightUp(j);
 await j.walk(84.5,.22);await j.drive([],8);await j.stand(NET,10);
 await freshNet(j,[U],1,0);expect((await netRead(page)).trial?.phase).toBe('drying');
 await captureNet(j,info,'187-actual-drying-wet-knots-before-early-departure');
 await hammockCatch(j,'right');await captureNet(j,info,'187-actual-early-hammock-catch-no-damage',12);
 await hammockRecover(j,'right');await startKnots(j,'right');await untilNet(j,[],s=>s.trial?.phase==='firm',40);
 const stroke=continuousKeys(j);
 await knotWalk(j,82.5,stroke,150);await knotJump(j,78.5,8,stroke);
 await knotWalk(j,76.5,stroke,150);await stroke([],5);
 expect((await netRead(page)).trial?.contacted).toEqual([0]);
 const remote=await freshNet(j,[U],1,0,stroke);expect(remote.trial).toMatchObject({phase:'firm',contacted:[0],progress:0});
 await untilNet(j,[],s=>s.trial?.phase==='loosening',380,stroke);
 const warning=await netRead(page);
 expect(warning.trial?.supports[0]?.riding).toBe(true);expect(warning.trial?.remaining).toBeGreaterThan(0);
 await captureNet(j,info,'187-actual-loosening-warning-while-on-first-supported-knot');
 await untilNet(j,[],s=>s.f===16&&s.ground,140,stroke);await stroke([],3);
 const late=await netRead(page);expect(late).toMatchObject({room:NET,f:16,...safeNet,trial:{phase:'idle',progress:0,contacted:[]}});
 expect(late.trial?.supports.every(q=>!q.active)).toBe(true);await captureNet(j,info,'187-actual-late-collapse-hammock-catch',10);
 await hammockRecover(j,'right');
 await startKnots(j,'right');await untilNet(j,[],s=>s.trial?.phase==='firm',40);
 await crossKnots(j,'right',continuousKeys(j),async i=>{if(i===2)await captureNet(j,info,'187-actual-third-knotted-support-prior-to-final-lift');});
 const atFinish=await netRead(page);expect(atFinish.trial).toMatchObject({contacted:[0,1,2],progress:0,nameVisible:false});expect(atFinish.trial?.remaining).toBeGreaterThan(0);
 const raising=await freshNet(j,[U],1,8);expect(raising.trial?.phase).toBe('raising');expect(raising.trial?.progress).toBeGreaterThan(0);expect(raising.trial?.progress).toBeLessThan(1);
 await captureNet(j,info,'187-actual-lifting-seine-in-progress');
 await untilNet(j,[],s=>s.trial?.phase==='raised',60);
 const read=await freshNet(j,[U]);expect(read.trial).toMatchObject({phase:'raised',contacted:[0,1,2],progress:1,nameVisible:true});
 expect(read.toast).toContain("little loop for a child's hand");expect(read.flags).toEqual(before.flags);expect(read.coins).toBe(before.coins);expect(read.collected).toEqual(before.collected);
 await captureNet(j,info,'187-actual-raised-seine-child-loop-memory',16);
 await j.walk(52.5,.22);await j.drive([],12);await j.stand(NET,10);
 expect((await netRead(page)).trial).toMatchObject({phase:'raised',progress:1,nameVisible:false});
 await captureNet(j,info,'187-actual-raised-left-net-side-no-prompt');
 expect(await netRaw(page)).toBe(storage);expect(await netWrites(page)).toBe(count);
 await netLeftDown(j);await netToWaves(j);await wavesToNet(j);
 expect(await netRead(page)).toMatchObject({room:NET,f:47,...safeNet,trial:{phase:'idle',contacted:[],progress:0,nameVisible:false}});
 await j.boot();expect(await netRead(page)).toMatchObject({room:SPOOR,f:11,...safeNet,coins:before.coins,collected:before.collected});
 expect(await netWrites(page)).toBe(0);expect(await netRaw(page)).toBe(storage);
});

test('187: trusted rotated portrait touch dries real knots, early and late hammock recoveries and ordered raise without Double',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await oldWaves(page),storage=await netRaw(page),count=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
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
  await isolateNoDouble(page,false);await j.drive([],15);await wavesRoofUp(j);
  let base=await audit();await wavesToNet(j,stroke);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});
  await netLeftUp(j);
  await j.walk(55.5,.22);await j.drive([],8);await j.stand(NET,10);base=await audit();
  const early=await freshNet(j,[U],1,0,stroke);expect(early.trial?.phase).toBe('drying');
  await hammockCatch(j,'left',stroke);await captureNet(j,info,'187-portrait-true-early-hammock');
  await hammockRecover(j,'left',stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await j.walk(55.5,.22);await j.drive([],8);base=await audit();
  await freshNet(j,[U],1,0,stroke);await untilNet(j,[],s=>s.trial?.phase==='firm',40,stroke);
  await knotWalk(j,58.5,stroke,150);await knotJump(j,63.5,8,stroke);await knotWalk(j,65.5,stroke,150);await stroke([],5);
  expect((await netRead(page)).trial?.contacted).toEqual([2]);
  await untilNet(j,[],s=>s.trial?.phase==='loosening',380,stroke);
  expect((await netRead(page)).trial?.supports[2]?.riding).toBe(true);
  await captureNet(j,info,'187-portrait-actual-loosening-knot-warning');
  await untilNet(j,[],s=>s.ground&&s.f===16,140,stroke);await stroke([],3);await hammockRecover(j,'left',stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await j.walk(55.5,.22);await j.drive([],8);base=await audit();
  await freshNet(j,[U],1,0,stroke);await untilNet(j,[],s=>s.trial?.phase==='firm',40,stroke);
  await crossKnots(j,'left',stroke,async i=>{if(i===1)await captureNet(j,info,'187-portrait-middle-knot-prior-and-next');});
  expect((await netRead(page)).trial?.contacted).toEqual([2,1,0]);
  await captureNet(j,info,'187-portrait-actual-right-control-before-raise');
  await freshNet(j,[U],1,0,stroke);await stroke([],12);
  expect((await netRead(page)).trial?.phase).toBe('raising');await captureNet(j,info,'187-portrait-actual-right-control-mid-raise');
  await stroke([],30);
  const final=await freshNet(j,[U],1,2,stroke);expect(final).toMatchObject({room:NET,f:10,...safeNet,abilities:[],trial:{phase:'raised',contacted:[2,1,0],progress:1,nameVisible:true}});
  expect(final.toast).toContain("little loop for a child's hand");expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  await captureNet(j,info,'187-portrait-actual-raised-memory-no-HUD-overlap',16);
  expect(await netRaw(page)).toBe(storage);expect(await netWrites(page)).toBe(count);await stroke([],3);
 }finally{await ctx.close();}
});
