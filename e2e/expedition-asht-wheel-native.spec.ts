import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {verifyBlocked} from './fixtures/flume-native';
import {SPUR,SATCHEL,SHEARS,WEST,WHEEL,SETTLED,D,J,L,R,U,history,
 oldShears,oldSpur,archiveWheel,wheelRead,rawOpen,gateAt,safeWheel,
 netRaw,netWrites,watchNetWrites,wheelInventory,oldShearsArchive,oldSpurArchive,isolateOldShearsWithoutWall,
 captureWheel,shearsRead,spurOldAscent,spurOldDescent,shearsWheelDescent,shearsWheelAscent,shearsToWheel,wheelRoofDown,wheelRoofUp,wheelToShears,wheelBottomDown,wheelToSpur,spurRoofUp,spurRoofDown,spurToWheel,wheelBottomUp,untilWheel,riseWheel,setWestDiagnostic,dryWheelWalk,wheelLaunch,wheelCatchRecovery,wheelLock,wheelBoard,wheelDropFromRide,wheelPickup,wheelGive,type Stroke} from './fixtures/asht-wheel-native';
quietPassages();
test.use({serviceWorkers:'block'});
test.setTimeout(200_000);
const FACES={shears:[103,50,4,1],wheelTop:[13,0,4,1],wheelBottom:[43,16,4,1],spur:[73,0,4,1],
 cloud:[119,6,1,5],satchel:[13,16,4,1]} as const;

test('190: all four newly authored vertical faces physically deny forged West, with no neighboring preview',async({page})=>{
 const j=await oldShears(page,{flags:{[WEST]:'1' as unknown as number,'ab:wall':1,[SETTLED]:1}});
 // Only isolated negatives may use test pose setup. Positive traversal is tested separately with actual input.
 await verifyBlocked(j,{room:SHEARS,x:104.5,feet:48,gate:FACES.shears,side:'down',input:[D,J],other:WHEEL});
 const one=await wheelRead(page,[FACES.shears],true);expect(one.tiles).toEqual([rawOpen(FACES.shears)]);
 expect(one.gates).toContainEqual(gateAt(FACES.shears,true));expect(one.preview).not.toBe(WHEEL);
 await verifyBlocked(j,{room:WHEEL,x:14.5,feet:3,gate:FACES.wheelTop,side:'up',input:[J],other:SHEARS});
 await verifyBlocked(j,{room:WHEEL,x:44.5,feet:14,gate:FACES.wheelBottom,side:'down',input:[D,J],other:SPUR});
 const two=await wheelRead(page,[FACES.wheelTop,FACES.wheelBottom],true);expect(two.tiles).toEqual([rawOpen(FACES.wheelTop),rawOpen(FACES.wheelBottom)]);
 expect(two.gates).toEqual(expect.arrayContaining([gateAt(FACES.wheelTop,true),gateAt(FACES.wheelBottom,true)]));
 expect(two.preview).not.toBe(SPUR);expect(two.flags[WEST]).toBe('1');
 await verifyBlocked(j,{room:SPUR,x:74.5,feet:3,gate:FACES.spur,side:'up',input:[J],other:WHEEL});
 const three=await wheelRead(page,[FACES.spur],true);expect(three.tiles).toEqual([rawOpen(FACES.spur)]);
 expect(three.gates).toContainEqual(gateAt(FACES.spur,true));expect(three.preview).not.toBe(WHEEL);
});

test('190: old legal Shears and Spur archives remain stable; naked Wheel addresses and cyclic visits cannot replace actual old history',async({browser,baseURL})=>{
 const probes=[
  {name:'old Shears',room:SHEARS,saveId:SHEARS,visited:history,abilities:oldShearsArchive.abilities,flags:{[WEST]:1},expected:SHEARS},
  {name:'old Spur',room:SPUR,saveId:SPUR,visited:oldSpurArchive.visited,abilities:oldSpurArchive.abilities,flags:{[WEST]:1},expected:SPUR},
  {name:'Wheel via Shears',room:WHEEL,saveId:WHEEL,visited:[...history,WHEEL],abilities:oldShearsArchive.abilities,flags:{[WEST]:2},expected:WHEEL},
  {name:'Wheel via Spur',room:WHEEL,saveId:WHEEL,visited:[...oldSpurArchive.visited,WHEEL],abilities:oldSpurArchive.abilities,flags:oldSpurArchive.flags,expected:WHEEL},
  {name:'Spur through Wheel + Shears without legacy Swim/Double',room:SPUR,saveId:SPUR,visited:[SATCHEL,SHEARS,WHEEL,SPUR],abilities:oldShearsArchive.abilities,flags:{[WEST]:1},expected:SPUR},
  {name:'Shears through Wheel + Spur no Wall',room:SHEARS,saveId:SHEARS,visited:[...oldSpurArchive.visited,WHEEL,SHEARS],abilities:oldSpurArchive.abilities,flags:oldSpurArchive.flags,expected:SHEARS},
  {name:'unvisited Wheel forged room',room:WHEEL,saveId:SPUR,visited:oldSpurArchive.visited,abilities:oldSpurArchive.abilities,flags:{[WEST]:1},expected:SPUR},
  {name:'naked cycle has no lawful root',room:WHEEL,saveId:WHEEL,visited:[SHEARS,WHEEL],abilities:[],flags:{[WEST]:1},expected:null},
  {name:'truthy fake West',room:WHEEL,saveId:SATCHEL,visited:[...history,WHEEL],abilities:oldShearsArchive.abilities,flags:{[WEST]:'1' as unknown as number},expected:null},
 ] as const;
 for(const p of probes){
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block',viewport:{width:960,height:540}});
  try{
   const page=await ctx.newPage();
   await watchNetWrites(page);
   const opt={room:p.room,visited:[...p.visited],saveId:p.saveId,abilities:[...p.abilities],flags:p.flags};
   const j=p.room===SHEARS?await oldShears(page,opt):p.room===SPUR?await oldSpur(page,opt):await archiveWheel(page,opt);
   const s=await wheelRead(page);
   expect(s,p.name).toMatchObject(safeWheel);
   if(p.expected)expect(s.room,p.name).toBe(p.expected);else expect(s.room,p.name).not.toBe(WHEEL);
   if(p.expected){
    const stored=await netRaw(page);
    await j.boot();expect(await wheelRead(page),p.name).toMatchObject({room:p.expected,...safeWheel});
    expect(await netWrites(page),p.name).toBe(0);
    expect(await netRaw(page),p.name).toBe(stored);
   }
  }finally{await ctx.close();}
 }
});

test('190: actual old lawful Shears reaches and returns through new roof with West alone after isolating Wall, old Cloud and Satchel remain strict',async({page},info)=>{
 await watchNetWrites(page);
 const j=await oldShears(page),raw=await netRaw(page),writes=await netWrites(page);
 const old=await wheelRead(page);
 expect(old).toMatchObject({room:SHEARS,...safeWheel,abilities:['wall']});
 expect(await isolateOldShearsWithoutWall(page)).toEqual([]);
 await j.drive([],25);
 const start=await wheelRead(page,[FACES.shears,FACES.cloud,FACES.satchel]);
 expect(start.tiles).toEqual([rawOpen(FACES.shears),rawOpen(FACES.cloud),rawOpen(FACES.satchel)]);
 expect(start.gates).toContainEqual(gateAt(FACES.shears,false));
 expect(start.gates).toEqual(expect.arrayContaining([
  expect.objectContaining({x:119,y:6,flag:'all:ab:wall,design:west',closed:true,physical:true}),
  expect.objectContaining({x:13,y:16,flag:'all:ab:wall,design:west',closed:true,physical:true}),
 ]));
 const rhythm=await shearsRead(page);
 await shearsWheelDescent(j);await captureWheel(j,info,'190-actual-Shears-lower-hatch-West-alone');
 await shearsToWheel(j);await captureWheel(j,info,'190-actual-Wheel-roof-arrival-no-Wall');
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await wheelRoofDown(j);await wheelBottomDown(j);await wheelToSpur(j);
 expect(await wheelRead(page)).toMatchObject({room:SPUR,...safeWheel,abilities:[]});
 await captureWheel(j,info,'190-actual-Spur-roof-arrival-no-kit');
 expect(await netWrites(page)).toBe(writes+1);
 await spurRoofDown(j);await spurRoofUp(j);await spurToWheel(j);await wheelBottomUp(j);await wheelRoofUp(j);await wheelToShears(j);await shearsWheelAscent(j,name=>captureWheel(j,info,name));
 expect(await wheelRead(page)).toMatchObject({room:SHEARS,...safeWheel,abilities:[]});
 const after=await shearsRead(page);
 expect(after.phase).toBe(rhythm.phase);expect(after.flag).toBe(rhythm.flag);expect(after.flock).toEqual(rhythm.flock);
 const snapshot=await wheelRead(page);
 expect(wheelInventory(snapshot)).toEqual({...wheelInventory(old),abilities:[]});
 expect(await netRaw(page)).not.toBe(raw);expect(await netWrites(page)).toBe(writes+2);
 expect(await j.save()).toMatchObject({room:SHEARS,saveId:SHEARS,coins:old.coins,flags:old.flags,abilities:[],deaths:0,
  collected:old.collected,visited:expect.arrayContaining([SHEARS,WHEEL,SPUR])});
});

test('190: genuine old Spur independently reaches the roof and Wheel with true West, then both reciprocal paths and actual old f65 return',async({page},info)=>{
 await watchNetWrites(page);const j=await oldSpur(page),raw=await netRaw(page),writes=await netWrites(page),before=await wheelRead(page);
 expect(before).toMatchObject({room:SPUR,f:65,...safeWheel,abilities:['swim','double']});
 await spurOldAscent(j);await spurRoofUp(j);await captureWheel(j,info,'190-old-Spur-actual-sheltered-roof');
 await spurToWheel(j);await wheelBottomUp(j);await wheelRoofUp(j);await wheelToShears(j);
 expect((await wheelRead(page)).visits).toEqual(expect.arrayContaining([SPUR,WHEEL,SHEARS]));
 await captureWheel(j,info,'190-actual-Shears-from-Spur-no-Wall-independent-root');
 await shearsToWheel(j);await wheelRoofDown(j);await wheelBottomDown(j);await wheelToSpur(j);await spurRoofDown(j);
 await spurOldDescent(j);const after=await wheelRead(page);
 expect(after).toMatchObject({room:SPUR,f:65,...safeWheel,abilities:['swim','double']});
 expect(wheelInventory(after)).toEqual(wheelInventory(before));expect(await netRaw(page)).not.toBe(raw);expect(await netWrites(page)).toBe(writes+2);
 expect(await j.save()).toMatchObject({room:SPUR,saveId:SPUR,coins:before.coins,flags:before.flags,abilities:before.abilities,deaths:0,
  collected:before.collected,visited:expect.arrayContaining([SHEARS,WHEEL,SPUR])});
 const canonical=await netRaw(page);await j.boot();expect(await wheelRead(page)).toMatchObject({room:SPUR,f:65,...safeWheel});
 expect(await netWrites(page)).toBe(0);expect(await netRaw(page)).toBe(canonical);
});

test('190: warm arrival revoked West closes horizontal hatches while X-aligned and clear; real overlap safely retracts then closes, reopening allows actual return',async({page},info)=>{
 await watchNetWrites(page);const j=await oldShears(page),raw=await netRaw(page),writes=await netWrites(page),old=await wheelRead(page);
 await shearsWheelDescent(j);await shearsToWheel(j);
 expect(await wheelRead(page)).toMatchObject({room:WHEEL,f:3,...safeWheel});
 await setWestDiagnostic(page,'1');await j.drive([],4);
 const closed=await wheelRead(page,[FACES.wheelTop,FACES.wheelBottom],true);
 expect(closed.gates).toEqual(expect.arrayContaining([gateAt(FACES.wheelTop,true),gateAt(FACES.wheelBottom,true)]));
 expect(closed.preview).toBeNull();
 await j.drive([J],50);await j.drive([],20);expect(await wheelRead(page)).toMatchObject({room:WHEEL,f:3,...safeWheel});
 await captureWheel(j,info,'190-actual-closed-aligned-roof-catch');
 await setWestDiagnostic(page,1);await j.drive([],45);
 expect((await wheelRead(page)).gates).toContainEqual(gateAt(FACES.wheelTop,false));
 await page.keyboard.down(J);
 try{
  let s=await wheelRead(page);let found=false;
  for(let i=0;i<25;i++){
   await j.drive([],1);s=await wheelRead(page);
   if(s.room===WHEEL&&s.gates.some(g=>g.x===13&&g.y===0&&g.overlaps)){found=true;break;}
  }
  expect(found,JSON.stringify(s)).toBe(true);
  expect(s.clip).toBe(false);
  await setWestDiagnostic(page,0);await j.drive([],1);
  const held=await wheelRead(page);
  expect(held.gates).toContainEqual(expect.objectContaining({x:13,y:0,allowed:false,closed:false,overlaps:true}));
  expect(held.clip).toBe(false);
 }finally{await page.keyboard.up(J);}
 await untilWheel(j,[],s=>s.room===WHEEL&&s.f===3&&s.ground,100);
 await j.drive([],5);expect((await wheelRead(page,[],true)).gates).toContainEqual(gateAt(FACES.wheelTop,true));
 await wheelRoofDown(j);await wheelBottomDown(j);await j.drive([D,J],50);await j.drive([],18);
 const bottom=await wheelRead(page,[],true);expect(bottom).toMatchObject({room:WHEEL,f:16,...safeWheel,preview:null});
 expect(bottom.gates).toContainEqual(gateAt(FACES.wheelBottom,true));await captureWheel(j,info,'190-actual-closed-bottom-f16-retry');
 await riseWheel(j,WHEEL,14);await riseWheel(j,WHEEL,12);await setWestDiagnostic(page,1);await j.drive([],45);
 await wheelBottomDown(j);await wheelToSpur(j);await spurToWheel(j);await wheelBottomUp(j);await wheelRoofUp(j);await wheelToShears(j);
 expect(await wheelRead(page)).toMatchObject({room:SHEARS,f:48,...safeWheel});
 expect(await netRaw(page)).not.toBe(raw);expect(await netWrites(page)).toBe(writes+2);
 expect(await j.save()).toMatchObject({room:SHEARS,saveId:SHEARS,coins:old.coins,flags:old.flags,abilities:old.abilities,deaths:0,
  collected:old.collected,visited:expect.arrayContaining([SHEARS,WHEEL,SPUR])});
});

test('190: real early and late pressure, held input does not catch, boarded bridge early and late falls, local short retries then genuine pole return without new reward',async({page},info)=>{
 await watchNetWrites(page);const j=await oldShears(page),raw=await netRaw(page),writes=await netWrites(page),old=await wheelRead(page);
 await shearsWheelDescent(j);await shearsToWheel(j);await wheelRoofDown(j);await wheelLaunch(j);
 await untilWheel(j,[],s=>s.actor?.phase==='cycling'&&s.actor.direction===-1&&s.actor.bridgeX>=68,260);
 const early=await wheelRead(page);expect(early.actor).toMatchObject({windowOpen:false,canPress:false,cargoPose:'deck'});
 await captureWheel(j,info,'190-actual-axle-early-before-stop');
 await page.keyboard.down(U);
 try{
  await j.drive([],1);expect((await wheelRead(page)).toast).toContain('not reached its stop');
  await untilWheel(j,[],s=>s.actor?.canPress===true,160);
  expect((await wheelRead(page)).actor?.phase).toBe('cycling');
  await captureWheel(j,info,'190-actual-window-open-held-early-no-lock');
  await untilWheel(j,[],s=>s.actor?.windowOpen===false&&s.actor.direction===1,60);
 }finally{await page.keyboard.up(U);}
 await j.drive([],2);await j.drive([U],1);expect((await wheelRead(page)).toast).toContain('stop has passed');
 expect((await wheelRead(page)).actor?.phase).toBe('cycling');
 await wheelLock(j);await captureWheel(j,info,'190-actual-fresh-pole-stops-axle');
 await wheelBoard(j);const ride=await wheelDropFromRide(j,67.5);
 expect(ride.actor!.rideDistance).toBeLessThan(6);await captureWheel(j,info,'190-actual-early-ride-fall-f15');
 await wheelCatchRecovery(j);expect((await wheelRead(page)).roomTime-ride.roomTime).toBeLessThan(240);await captureWheel(j,info,'190-actual-near-lip-return-f9');
 await wheelLock(j);await wheelBoard(j);const late=await wheelDropFromRide(j,74.5);
 expect(late.actor!.rideDistance).toBeGreaterThan(6);await captureWheel(j,info,'190-actual-late-ride-fall-f15');
 await wheelCatchRecovery(j);expect((await wheelRead(page)).roomTime-late.roomTime).toBeLessThan(240);
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await wheelLock(j);await wheelBoard(j);await captureWheel(j,info,'190-actual-boarded-moving-bridge');
 await wheelPickup(j);await captureWheel(j,info,'190-actual-pole-carried-at-far-shelf',8);
 const given=await wheelGive(j);
 expect(given).toMatchObject({room:WHEEL,f:9,...safeWheel,actor:{phase:'settled',cargoPose:'rack',nameVisible:true}});
 expect(given.toast).toContain('My father carved that pole');expect(wheelInventory(given)).toEqual(wheelInventory(old));
 await captureWheel(j,info,'190-actual-pole-returned-to-shearer',12);
 await j.drive([],4);await j.drive([U],1);expect((await wheelRead(page)).toast).toContain('My father carved that pole');
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 // Far shelf has a genuine fall/catch and short return, even after settling.
 await untilWheel(j,[],s=>s.actor?.direction===-1&&s.actor.bridgeX<=69,260);
 await untilWheel(j,[L],s=>s.x<=76.5,110);await j.drive([],2);await j.drive([D,J],1);await untilWheel(j,[],s=>s.f===15&&s.ground,180);
 await wheelCatchRecovery(j);await dryWheelWalk(j,WHEEL,55.5,12);await wheelRoofUp(j);await wheelToShears(j);
 await shearsToWheel(j);
 expect((await wheelRead(page)).actor).toMatchObject({phase:'cycling',cargoPose:'deck',rideDistance:0,nameVisible:false});
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});

test('190: trusted rotated touch locks actual bridge, drops to short safe retry, then rides and returns the pole with genuine separate taps',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await oldShears(page),raw=await netRaw(page),writes=await netWrites(page),old=await wheelRead(page),touch=new FannTouch(page,await ctx.newCDPSession(page));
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
  await shearsWheelDescent(j);let base=await audit();await shearsToWheel(j,stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await wheelRoofDown(j);await wheelLaunch(j);base=await audit();
  await wheelLock(j,stroke);await wheelBoard(j,stroke);await wheelDropFromRide(j,67.5,stroke);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await captureWheel(j,info,'190-portrait-real-early-fall-no-Wall-no-fake-ride');
  await stroke([],3);await wheelCatchRecovery(j);base=await audit();
  // A genuine held early tap cannot silently capture the finite stop window.
  await untilWheel(j,[],s=>s.actor?.direction===-1&&s.actor.bridgeX>=68,270,stroke);
  await stroke([U],1);await untilWheel(j,[U],s=>s.actor?.canPress===true,160,stroke);
  expect((await wheelRead(page)).actor?.phase).toBe('cycling');
  await untilWheel(j,[U],s=>s.actor?.windowOpen===false&&s.actor.direction===1,80,stroke);
  await stroke([],3);
  await wheelLock(j,stroke);await wheelBoard(j,stroke);
  await captureWheel(j,info,'190-portrait-actual-moving-bridge-ride');
  await wheelPickup(j,stroke);await captureWheel(j,info,'190-portrait-actual-pole-held-after-boarding');
  const result=await wheelGive(j,stroke);
  expect(result).toMatchObject({room:WHEEL,f:9,...safeWheel,actor:{phase:'settled',cargoPose:'rack',nameVisible:true}});
  expect(result.toast).toContain('My father carved that pole');expect(wheelInventory(result)).toEqual(wheelInventory(old));
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  await captureWheel(j,info,'190-portrait-actual-returned-pole-no-reward',12);
  expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 }finally{await ctx.close();}
});

test('190: natural unbraced bridge ride reaches far shelf but genuine fresh pickup and worker taps cannot counterfeit a secured pole',async({page},info)=>{
 await watchNetWrites(page);const j=await oldShears(page),raw=await netRaw(page),writes=await netWrites(page),old=await wheelRead(page);
 await shearsWheelDescent(j);await shearsToWheel(j);await wheelRoofDown(j);await wheelLaunch(j);
 await untilWheel(j,[],s=>s.actor?.phase==='cycling'&&s.actor.direction===-1&&s.actor.bridgeX<=65.125,270);
 await untilWheel(j,[R],s=>s.x>=65.5,90);await j.drive([],5);
 expect((await wheelRead(page)).actor).toMatchObject({phase:'cycling',rideDistance:0,cargoPose:'deck',bridge:{riding:true}});
 await untilWheel(j,[],s=>s.actor?.direction===1&&s.actor.bridgeX>=72,150);
 await untilWheel(j,[R],s=>s.x>=78.5,100);await j.drive([],10);
 const far=await wheelRead(page);expect(far).toMatchObject({room:WHEEL,f:9,...safeWheel,actor:{phase:'cycling',rideDistance:0,cargoPose:'deck',canTake:false}});
 await j.drive([U],1);await j.drive([],3);
 expect((await wheelRead(page)).actor).toMatchObject({phase:'cycling',cargoPose:'deck',canTake:false});
 await dryWheelWalk(j,WHEEL,82.5,9);await j.drive([U],1);await j.drive([],3);
 const deny=await wheelRead(page);expect(deny.actor).toMatchObject({phase:'cycling',cargoPose:'deck',nameVisible:false});
 expect(wheelInventory(deny)).toEqual(wheelInventory(old));
 await captureWheel(j,info,'190-actual-unbraced-far-worker-no-counterfeit-reward');
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
});
