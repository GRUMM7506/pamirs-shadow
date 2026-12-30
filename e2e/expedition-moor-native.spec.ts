import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {reedBoot} from './fixtures/reed-native';
import {COTTON,NET,MOOR,RIM,WAVES,PASS,L,R,U,D,J,oldWaves,oldCotton,spoorArchive,yardHistory,netRaw,netWrites,watchNetWrites,
 isolateNoDouble,actualNetLowerFromWaves,cottonApproach,fromNetCotton,cottonRead,reedInventory,hopToward,
 cottonTurnReturnTop,cottonDryWalk,moorRead,safeMoor,untilMoor,captureMoor,freshMoor,moorCottonLower,fromCottonMoor,toCottonMoor,returnCottonTurn,alignCottonShaft,cottonFareBank,moorPaidFareArrival,moorFareDown,moorLaunch,moorDockFromLaunch,moorPileFromEast,moorWestFromPile,moorPileFromWest,moorEastFromPile,moorLookout,moorReturnLookout,moorReady,moorBoard,moorRideToPile,moorEarlyRelease,type Stroke} from './fixtures/moor-native';

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(420_000);
const cold=(x:number,y:number)=>expect.objectContaining({flag:'ab:double',x,y,w:1,h:5,closed:true,physical:true,allowed:false});
const warm=(x:number,y:number)=>expect.objectContaining({flag:'ab:double',x,y,w:1,h:5,closed:false,physical:false,allowed:true});
const stock={coins:73,heartShards:1,collected:['coins:k_root:31,14']};
const initial={phase:'idle',progress:0};

test('189: actual old Cotton archive reaches free lower Moor seam with Double, returns to old dry turn without receipt or boat action',async({page},info)=>{
 await watchNetWrites(page);const j=await oldCotton(page),before=await j.save(),raw=await netRaw(page),count=await netWrites(page);
 expect(await moorRead(page)).toMatchObject({room:COTTON,f:11,...safeMoor,...stock,receipt:0,abilities:['double']});
 await moorCottonLower(j);const gate=await moorRead(page);expect(gate.cottonMain).toEqual(Array(5).fill(T.EMPTY));expect(gate.gates).toContainEqual(warm(0,23));
 await captureMoor(j,info,'189-actual-Cotton-free-lower-threshold',12);
 await fromCottonMoor(j);const arrived=await moorRead(page);
 expect(arrived).toMatchObject({room:MOOR,f:45,...safeMoor,...stock,shape:'11/10/11',receipt:0,abilities:['double'],stops:0,actor:initial,rimMarker:false});
 expect(arrived.moorMain).toEqual(Array(5).fill(T.EMPTY));expect(arrived.gates).toContainEqual(warm(59,40));expect(arrived.moorRim).toEqual(Array(4).fill(T.EMPTY));expect(arrived.gates).toContainEqual(expect.objectContaining({flag:'all:boss:boar,ab:swim',x:13,y:0,w:4,h:1,closed:true,physical:true}));
 await captureMoor(j,info,'189-actual-Moor-free-dry-east-arrival',16);
 await moorLaunch(j);await captureMoor(j,info,'189-actual-eastStep-brace-and-launch-supported',12);await moorDockFromLaunch(j);
 await toCottonMoor(j);expect(await moorRead(page)).toMatchObject({room:COTTON,f:28,...safeMoor,...stock,receipt:0,saveId:COTTON});
 await returnCottonTurn(j);await cottonTurnReturnTop(j);
 expect(await cottonRead(page)).toMatchObject({room:COTTON,f:11,...safeMoor,receipt:0,actor:{phase:'idle',earned:false,progress:0}});
 expect(reedInventory(await j.save())).toEqual(reedInventory(before));expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await captureMoor(j,info,'189-actual-Cotton-old-top-after-free-roundtrip',12);
});

test('189: actual old Cotton to both strict free faces with isolated missing Double, fake pass/ability does not open physical gate or preview',async({browser,baseURL},info)=>{
 for(const side of [COTTON,MOOR]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const j=await oldCotton(page,{flags:{...spoorArchive.flags,[PASS]:1}}),raw=await netRaw(page),count=await netWrites(page);
   await moorCottonLower(j);if(side===MOOR)await fromCottonMoor(j);
   const x=side===COTTON?0:59,y=side===COTTON?23:40;
   await isolateNoDouble(page,true);await j.drive([],20);
   const gate=(await moorRead(page)).gates.find(g=>g.x===x&&g.y===y);expect(gate?.allowed).toBe(false);if(!gate?.closed)expect(gate?.overlapsX).toBe(true);
   await j.walk(side===COTTON?3.5:53.5,.22);await j.drive([],15);
   expect((await moorRead(page)).gates).toContainEqual(expect.objectContaining({x,y,overlapsX:false,closed:true,physical:true,allowed:false}));
   await j.drive([side===COTTON?L:R],95);await j.drive([],15);
   const blocked=await moorRead(page,true);expect(blocked).toMatchObject({room:side,f:side===COTTON?28:45,...safeMoor,...stock,receipt:1,abilities:[],preview:null});
   expect(blocked.gates).toContainEqual(cold(x,y));await captureMoor(j,info,'189-actual-cold-free-face-'+side,12);
   await j.walk(side===COTTON?3.5:53.5,.22);await j.stand(side,side===COTTON?28:45);
   if(side===COTTON){await returnCottonTurn(j);await cottonTurnReturnTop(j);}
   expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
  }finally{await ctx.close();}
 }
});

test('189: lawful old Cotton addresses and Moor visits require exact old root and Double; receipt alone is not a visit',async({browser,baseURL},info)=>{
 const cases=[
  {label:'old-Cotton',at:COTTON,visits:[...yardHistory,NET,COTTON],abilities:['double'],wanted:COTTON,pass:0},
  {label:'Moor-Cotton-root',at:MOOR,visits:[...yardHistory,NET,COTTON,MOOR],abilities:['double'],wanted:MOOR,pass:0},
  {label:'Moor-old-Waves-root',at:MOOR,visits:[...spoorArchive.visited,WAVES,NET,COTTON,MOOR],abilities:['double'],wanted:MOOR,pass:1},
  {label:'no-Moor-visit',at:MOOR,visits:[...yardHistory,NET,COTTON],abilities:['double'],wanted:COTTON,pass:1},
  {label:'no-Cotton-root',at:MOOR,visits:[...yardHistory,NET,MOOR],abilities:['double'],wanted:NET,pass:1},
  {label:'raw-fake-Double',at:MOOR,visits:[...yardHistory,NET,COTTON,MOOR],abilities:[],wanted:null,pass:1},
 ] as const;
 for(const c of cases){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await reedBoot(page,c.at,{...spoorArchive,visited:[...c.visits],abilities:[...c.abilities],flags:{...spoorArchive.flags,[PASS]:c.pass,...(c.label==='raw-fake-Double'?{'ab:double':1}:{})}},{quality:0});
   await j.boot();await j.drive([],60);const s=await moorRead(page);expect(s).toMatchObject({...safeMoor,...stock,abilities:[...c.abilities],receipt:c.pass});
   if(c.wanted)expect(s.room).toBe(c.wanted);else expect(s.room).not.toBe(MOOR);
   if(s.room===MOOR){expect(s.gates).toContainEqual(warm(59,40));expect(s.actor).toMatchObject(initial);}
   await captureMoor(j,info,'189-actual-archive-'+c.label,6);
  }finally{await ctx.close();}
 }
});

const fareCold=(x:number,y:number)=>expect.objectContaining({flag:'moor:fare',x,y,w:1,h:3,closed:true,physical:true,allowed:false});
const fareWarm=(x:number,y:number)=>expect.objectContaining({flag:'moor:fare',x,y,w:1,h:3,closed:false,physical:false,allowed:true});
test('189: true d640 fare6 one-way, cancel and expiry cost nothing, paid actual crossing once even with old Cotton receipt',async({page},info)=>{
 await watchNetWrites(page);const j=await oldCotton(page,{flags:{...spoorArchive.flags,[PASS]:1}}),before=await moorRead(page),raw=await netRaw(page),count=await netWrites(page);
 await cottonFareBank(j);const idle=await moorRead(page);
 expect(idle.cottonFare).toEqual(Array(3).fill(T.EMPTY));expect(idle.gates).toContainEqual(fareCold(0,19));expect(idle.fare).toMatchObject({armed:false,active:false});expect(idle.receipt).toBe(1);
 await j.drive([L],55);await j.drive([],12);const closed=await moorRead(page,true);expect(closed).toMatchObject({room:COTTON,f:22,...safeMoor,...stock,preview:null});expect(closed.gates).toContainEqual(fareCold(0,19));
 await cottonDryWalk(j,2.5,22);await captureMoor(j,info,'189-actual-fare-closed-stated-price');
 const arm=await freshMoor(j,[U],1,0);expect(arm.fare).toMatchObject({armed:true,active:true});expect(arm.fare?.remaining).toBeGreaterThan(100);
 expect(arm.coins).toBe(before.coins);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await freshMoor(j,[U],1,0);await j.drive([],25);expect((await moorRead(page)).fare).toMatchObject({armed:false,active:false});
 expect((await moorRead(page)).gates).toContainEqual(fareCold(0,19));expect(await netWrites(page)).toBe(count);expect(await netRaw(page)).toBe(raw);
 await freshMoor(j,[U],1,0);await untilMoor(j,[],s=>s.fare?.armed===false,140);
 const expired=await moorRead(page,true);expect(expired.gates).toContainEqual(expect.objectContaining({flag:'moor:fare',allowed:false,overlapsX:false}));expect(expired.preview).toBeNull();
 await j.drive([],3);expect((await moorRead(page)).gates).toContainEqual(fareCold(0,19));expect(await netRaw(page)).toBe(raw);
 await freshMoor(j,[U],1,0);await alignCottonShaft(j,22);await j.drive([D,J],2);await j.drive([],38);await j.stand(COTTON,25);
 expect((await moorRead(page)).fare).toMatchObject({armed:false,active:false});expect(await netRaw(page)).toBe(raw);
 await j.drive([D,J],2);await j.drive([],38);await j.stand(COTTON,28);await returnCottonTurn(j);await cottonDryWalk(j,2.5,22);
 const finalArm=await freshMoor(j,[U],1,0);expect(finalArm.fare?.active).toBe(true);
 await untilMoor(j,[],s=>s.gates.some(g=>g.flag==='moor:fare'&&g.x===0&&!g.physical&&g.allowed===true),40);
 expect((await moorRead(page)).gates).toContainEqual(fareWarm(0,19));await captureMoor(j,info,'189-actual-armed-fare-before-any-debit');
 await moorPaidFareArrival(j);const paid=await moorRead(page);
 expect(paid).toMatchObject({room:MOOR,f:39,...safeMoor,coins:before.coins-6,receipt:1,saveId:COTTON,actor:initial});
 expect(paid.collected).toEqual(before.collected);expect(paid.flags).toEqual(before.flags);
 expect(await netWrites(page)).toBe(count+1);expect((await j.save()).coins).toBe(before.coins-6);
 expect((await j.save()).visited).toContain(MOOR);
 await captureMoor(j,info,'189-actual-paid-Moor-upper-arrival-once',12);
 await j.walk(54.5,.22);await j.drive([],18);expect((await moorRead(page)).gates).toContainEqual(fareCold(59,36));
 await j.drive([R],80);await j.drive([],10);const reverse=await moorRead(page,true);
 expect(reverse).toMatchObject({room:MOOR,f:39,...safeMoor,coins:before.coins-6,receipt:1,preview:null});expect(reverse.gates).toContainEqual(fareCold(59,36));
 await captureMoor(j,info,'189-actual-fare-reverse-wall-closed',12);
 await moorFareDown(j);await toCottonMoor(j);await returnCottonTurn(j);await cottonTurnReturnTop(j);
 expect(await moorRead(page)).toMatchObject({room:COTTON,f:11,...safeMoor,coins:before.coins-6,receipt:1});
 const paidRaw=await netRaw(page);await j.boot();expect(await moorRead(page)).toMatchObject({room:COTTON,f:11,...safeMoor,coins:before.coins-6,receipt:1});
 expect(await netWrites(page)).toBe(0);expect(await netRaw(page)).toBe(paidRaw);
});

test('189: actual poor wallet or counterfeit fare flag cannot take paid upper shortcut; ordinary free path remains independent',async({browser,baseURL},info)=>{
 for(const example of [{name:'poor-wallet',coins:5,noDouble:false},{name:'fake-paid-and-ability',coins:73,noDouble:true}]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await watchNetWrites(page);
   const j=await oldCotton(page,{coins:example.coins,flags:{...spoorArchive.flags,[PASS]:1,'moor:fare':1}}),raw=await netRaw(page),count=await netWrites(page);
   await cottonFareBank(j);if(example.noDouble)await isolateNoDouble(page,true);
   await freshMoor(j,[U],1,3);const denied=await moorRead(page);
   expect(denied.fare).toMatchObject({armed:false,active:false});expect(denied.gates).toContainEqual(fareCold(0,19));expect(denied.coins).toBe(example.coins);
   await j.drive([L],60);await j.drive([],12);const shut=await moorRead(page,true);
   expect(shut).toMatchObject({room:COTTON,f:22,...safeMoor,coins:example.coins,receipt:1,preview:null});expect(shut.gates).toContainEqual(fareCold(0,19));
   await captureMoor(j,info,'189-actual-fare-denied-'+example.name);
   if(!example.noDouble){
    await alignCottonShaft(j,22);for(const f of [25,28]){await j.drive([D,J],2);await j.drive([],38);await j.stand(COTTON,f);}
    await fromCottonMoor(j);expect(await moorRead(page)).toMatchObject({room:MOOR,f:45,...safeMoor,coins:5,receipt:1});
    await toCottonMoor(j);
   }
   expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
  }finally{await ctx.close();}
 }
});

test('189: genuine old Waves→Cotton→Moor lower basin, dry pile, upper lookout and complete return without launching optional boat',async({page},info)=>{
 await watchNetWrites(page);const j=await oldWaves(page),before=await moorRead(page),raw=await netRaw(page),count=await netWrites(page);
 await actualNetLowerFromWaves(j);await cottonApproach(j);await fromNetCotton(j);await moorCottonLower(j);await fromCottonMoor(j);
 await moorPileFromEast(j);const pile=await moorRead(page);expect(pile).toMatchObject({room:MOOR,f:42,...safeMoor,receipt:0,actor:initial});const noRide=await freshMoor(j,[U]);expect(noRide.actor).toMatchObject({phase:'idle',pileWitness:false});expect(noRide.toast).toContain('First drop');await captureMoor(j,info,'189-actual-unstarted-middle-pile-by-shallow-detour',12);
 await moorWestFromPile(j);await moorLookout(j);await j.drive([],35);
 const top=await moorRead(page,true);expect(top).toMatchObject({room:MOOR,f:8,...safeMoor,...stock,actor:initial,rimMarker:false,lookout:{visible:true}});
 expect(top.lookout?.show).toBeGreaterThan(.6);expect(top.lookout?.text).toContain('edge of the stage');expect(top.moorRim).toEqual(Array(4).fill(T.EMPTY));expect(top.gates).toContainEqual(expect.objectContaining({flag:'all:boss:boar,ab:swim',x:13,y:0,w:4,h:1,closed:true,physical:true}));expect(top.visits).not.toContain(RIM);
 await captureMoor(j,info,'189-actual-upper-lookout-stage-edge-no-future-door',12);
 await moorReturnLookout(j);await moorPileFromWest(j);await moorEastFromPile(j);await toCottonMoor(j);await returnCottonTurn(j);
 expect(await moorRead(page)).toMatchObject({room:COTTON,f:22,...safeMoor,...stock,receipt:0,saveId:WAVES});
 expect((await moorRead(page)).flags).toEqual(before.flags);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
});

test('189: genuine ride and middle pile proof, early wet release, held premature catch and late miss, interrupted hold then real mooring no new receipt',async({page},info)=>{
 await watchNetWrites(page);const j=await oldCotton(page),before=await moorRead(page),raw=await netRaw(page),count=await netWrites(page);
 await moorCottonLower(j);await fromCottonMoor(j);await moorLaunch(j);
 await moorReady(j);const ready=await moorRead(page);expect(ready.actor).toMatchObject({phase:'ready',carriageX:38,rideDistance:0});await captureMoor(j,info,'189-actual-release-rope-await-board');
 await moorBoard(j);await moorEarlyRelease(j);
 const wet=await moorRead(page);expect(wet.actor?.rideDistance).toBeLessThan(6);expect(wet.actor?.pileWitness).toBe(false);
 await captureMoor(j,info,'189-actual-early-drop-shallow-water-safe-catch');
 await hopToward(j.page,j,MOOR,31.5,44);await hopToward(j.page,j,MOOR,28.5,42);
 await untilMoor(j,[],s=>s.actor?.phase==='idle',450);
 const bypass=await freshMoor(j,[U]);expect(bypass.actor?.pileWitness).toBe(false);expect(bypass.actor?.catchable).toBe(false);expect(bypass.toast).toContain('First drop');
 await untilMoor(j,[],s=>s.actor?.phase==='idle',450);expect((await moorRead(page)).actor?.rideDistance).toBe(0);
 await moorEastFromPile(j);await moorLaunch(j);await moorReady(j);await moorBoard(j);
 await moorRideToPile(j);
 const early=await moorRead(page);expect(early.actor).toMatchObject({phase:'drifting',pileWitness:true,catchable:false});
 expect(early.actor?.rideDistance).toBeGreaterThanOrEqual(6);await captureMoor(j,info,'189-actual-true-middle-pile-boat-not-yet-at-blue-ribbon');
 await page.keyboard.down(U);
 try{
  await j.drive([],1);expect((await moorRead(page)).toast).toContain('not reached the ribbon');
  await untilMoor(j,[],s=>s.actor?.catchable===true,300);
  expect((await moorRead(page)).actor?.phase).toBe('drifting');await captureMoor(j,info,'189-held-early-during-true-blue-ribbon-window-no-auto');
  await untilMoor(j,[],s=>s.actor?.phase==='returning',160);
 }finally{await page.keyboard.up(U);}
 expect((await moorRead(page)).actor).toMatchObject({phase:'returning',pileWitness:true,progress:0});
 const lateTap=await freshMoor(j,[U],1,0);expect(lateTap.actor).toMatchObject({phase:'returning',pileWitness:true,progress:0,catchable:false});
 await captureMoor(j,info,'189-actual-late-missed-boat-return-line');
 await untilMoor(j,[],s=>s.actor?.phase==='idle'&&s.actor.pileWitness===true,180);
 expect((await moorRead(page)).actor?.carriageX).toBe(27);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 // Short retry from the actual witnessed middle pile, without repeating the remote ascent.
 await freshMoor(j,[U],1,0);await untilMoor(j,[],s=>s.actor?.catchable===true,300);
 const caught=await freshMoor(j,[U],1,0);expect(caught.actor).toMatchObject({phase:'caught',progress:0,pileWitness:true});
 await captureMoor(j,info,'189-actual-fresh-line-catch-at-blue-ribbon');
 await freshMoor(j,[U],24,0);expect((await moorRead(page)).actor?.phase).toBe('holding');
 await j.drive([],4);expect((await moorRead(page)).actor?.phase).toBe('returning');
 await untilMoor(j,[],s=>s.actor?.phase==='idle',180);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await freshMoor(j,[U],1,0);await untilMoor(j,[],s=>s.actor?.catchable===true,300);
 await freshMoor(j,[U],1,0);await j.drive([],2);
 await page.keyboard.down(U);
 try{
  const held=await untilMoor(j,[],s=>s.actor?.phase==='holding'&&s.actor.progress>.35,150);
  expect(held.actor?.progress).toBeLessThan(1);await captureMoor(j,info,'189-actual-sustained-holding-boat-at-ribbon');
  await untilMoor(j,[],s=>s.actor?.phase==='moored',150);
 }finally{await page.keyboard.up(U);}
 const read=await freshMoor(j,[U]);expect(read).toMatchObject({room:MOOR,f:42,...safeMoor,...stock,receipt:0,actor:{phase:'moored',boatX:23.5,progress:1,nameVisible:true,receiptRead:false}});
 expect(read.toast).toContain('name of a child');expect(read.flags).toEqual(before.flags);await captureMoor(j,info,'189-actual-moored-child-blue-ribbon-no-receipt',16);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await moorEastFromPile(j);await toCottonMoor(j);await fromCottonMoor(j);
 expect(await moorRead(page)).toMatchObject({room:MOOR,f:45,...safeMoor,receipt:0,actor:{phase:'idle',progress:0,pileWitness:false,nameVisible:false}});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
});

test('189: trusted rotated touch releases real rope, early wet miss and true middle pile drop, then blue ribbon hold reads old earned receipt without reissue',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await oldCotton(page,{flags:{...spoorArchive.flags,[PASS]:1}}),raw=await netRaw(page),count=await netWrites(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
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
  await moorCottonLower(j);let base=await audit();
  await untilMoor(j,[L],s=>s.room===MOOR,120,stroke);await stroke([],25);
  expect(await moorRead(page)).toMatchObject({room:MOOR,f:45,...safeMoor,receipt:1});expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0});
  await moorLaunch(j);base=await audit();await freshMoor(j,[U],1,0,stroke);expect((await moorRead(page)).actor?.phase).toBe('ready');
  await moorBoard(j,stroke);await moorEarlyRelease(j,stroke);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await captureMoor(j,info,'189-portrait-real-early-carriage-drop-into-shallows');
  // Actual shore recovery is reproducibly ordinary; resume the second timed challenge with touch from the launch.
  await hopToward(j.page,j,MOOR,31.5,44);await hopToward(j.page,j,MOOR,28.5,42);
  await untilMoor(j,[],s=>s.actor?.phase==='idle',450);await moorEastFromPile(j);await moorLaunch(j);base=await audit();
  await freshMoor(j,[U],1,0,stroke);await moorBoard(j,stroke);await untilMoor(j,[],s=>s.actor?.carriageX===27&&s.ground&&s.f===39,170,stroke);
  const carried=await moorRead(page);expect(carried.actor?.rideDistance).toBeGreaterThanOrEqual(6);expect(carried.actor?.carriage.riding).toBe(true);await captureMoor(j,info,'189-portrait-actual-carried-board-above-middle-pile');
  await moorRideToPile(j,stroke);
  expect((await moorRead(page)).actor).toMatchObject({pileWitness:true,phase:'drifting',catchable:false});
  await stroke([U],1);expect((await moorRead(page)).toast).toContain('not reached the ribbon');
  await untilMoor(j,[U],s=>s.actor?.catchable===true,300,stroke);
  await captureMoor(j,info,'189-portrait-actual-premature-held-blue-ribbon-window');
  await untilMoor(j,[U],s=>s.actor?.phase==='returning',160,stroke);await stroke([],3);
  await untilMoor(j,[],s=>s.actor?.phase==='idle'&&s.actor.pileWitness,180,stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await freshMoor(j,[U],1,0,stroke);await untilMoor(j,[],s=>s.actor?.catchable===true,300,stroke);
  await freshMoor(j,[U],1,0,stroke);expect((await moorRead(page)).actor?.phase).toBe('caught');
  await stroke([],2);await untilMoor(j,[U],s=>s.actor?.phase==='holding'&&s.actor.progress>.4,160,stroke);
  await captureMoor(j,info,'189-portrait-actual-hold-progress-blue-ribbon');
  await untilMoor(j,[U],s=>s.actor?.phase==='moored',160,stroke);await stroke([],3);
  const final=await freshMoor(j,[U],1,3,stroke);
  expect(final).toMatchObject({room:MOOR,f:42,...safeMoor,...stock,receipt:1,actor:{phase:'moored',boatX:23.5,progress:1,nameVisible:true,receiptRead:true}});
  expect(final.toast).toContain('cotton pier receipt was useful');expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);await captureMoor(j,info,'189-portrait-actual-earned-Cotton-receipt-ribbon-no-reissue',16);
  expect(await netWrites(page)).toBe(count);expect(await netRaw(page)).toBe(raw);
 }finally{await ctx.close();}
});

test('189: an old malformed Cotton receipt cannot change genuine moored-ribbon narrative or manufacture a new proof',async({page},info)=>{
 await watchNetWrites(page);const j=await oldCotton(page,{flags:{...spoorArchive.flags,[PASS]:'1' as unknown as number}}),raw=await netRaw(page),count=await netWrites(page),before=await moorRead(page);
 await moorCottonLower(j);await fromCottonMoor(j);await moorLaunch(j);
 await moorReady(j);await moorBoard(j);await moorRideToPile(j);
 await untilMoor(j,[],s=>s.actor?.catchable===true,300);
 await freshMoor(j,[U],1,0);await j.drive([],2);
 await untilMoor(j,[U],s=>s.actor?.phase==='moored',220);
 const actual=await freshMoor(j,[U]);expect(actual).toMatchObject({room:MOOR,f:42,...safeMoor,...stock,receipt:'1',actor:{phase:'moored',progress:1,nameVisible:true,receiptRead:false}});
 expect(actual.toast).toContain('name of a child');expect(actual.toast).not.toContain('cotton pier receipt was useful');
 expect(actual.flags).toEqual(before.flags);expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await captureMoor(j,info,'189-actual-malformed-old-receipt-not-acknowledged',16);
});

test('189: paid physical arrival atomically commits imported rare shore state and exact six-coin debit in a single slot write',async({page},info)=>{
 await watchNetWrites(page);
 await page.addInitScript(()=>{
  const w=window as unknown as {__moorFareWrites:string[]},original=Storage.prototype.setItem;
  w.__moorFareWrites=[];
  Storage.prototype.setItem=function(key,val){if(key==='expedition4:pamir_shadow_slot_0')w.__moorFareWrites.push(val);return original.call(this,key,val);};
 });
 const j=await oldCotton(page,{flags:{...spoorArchive.flags,fj_rare_isk:2}}),raw=await netRaw(page),count=await netWrites(page);
 const writes=()=>page.evaluate(()=>(window as unknown as {__moorFareWrites:string[]}).__moorFareWrites);
 const audit0=(await writes()).length;expect((await moorRead(page)).flags.fj_rare_isk).toBe(2);
 await cottonFareBank(j);await freshMoor(j,[U],1,0);
 await untilMoor(j,[],s=>s.gates.some(g=>g.flag==='moor:fare'&&g.allowed===true&&!g.physical),40);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(count);
 await moorPaidFareArrival(j);const paid=await moorRead(page);
 expect(paid).toMatchObject({room:MOOR,f:39,...safeMoor,coins:67,receipt:0});expect(paid.flags.fj_rare_isk).toBe(0);
 const committed=(await writes()).slice(audit0);expect(committed).toHaveLength(1);
 const record=JSON.parse(committed[0]!);
 expect(record).toMatchObject({coins:67,flags:{fj_rare_isk:0}});expect(record.visited).toContain(MOOR);
 expect(await netRaw(page)).toBe(committed[0]);expect(await netWrites(page)).toBe(count+1);
 await captureMoor(j,info,'189-actual-paid-arrival-rare-state-and-wallet-atomic',12);
});
