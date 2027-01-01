import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {doorRead,rock,door,stairs,bell,kitchen,gauge,roomProof,westProof,HOME,oldRock,oldStairs,oldBosses,kit,dry,original,L,R,U,D,J,
 fresh,capture,until,watchWrites,writes,raw,rockBasin,oldKitchenBellReturn,talkGulchehra,kitchenAdvance,kitchenDialog,stairsToHook,hookToOldStairsAir,fromStairs,toStairs,rockLower,rockRise,fromRock,toRock,doorLower,doorRise,isolateProof,reflectionVisit,reflectionReturn,bedroomLip,bedroomApproach,bedroomReturn,type Stroke} from './fixtures/lake-door-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);
const gate='all:design:room,design:west';
const closed=(x:number,y:number,w:number,h:number)=>expect.objectContaining({flag:gate,x,y,w,h,closed:true,physical:true});
const open=(x:number,y:number,w:number,h:number)=>expect.objectContaining({flag:gate,x,y,w,h,closed:false,physical:false});
const baseRoom=['l_pier','l_cave','l_guide_inlet','l_guide_current',bell,kitchen,stairs];
const baseRock=['l_cave','r_sogd_names','k_fann_drain','k_siphon','k_bellows','k_bucket','k_lift','k_scale',gauge,rock];
const initial={phase:'idle',inspected:false,opened:false,progress:0,shutterActive:true,shutterH:6,nameVisible:false};
const hookDone='Внутренний крючок отведён. Западный затвор к нему не привязан.';
const hookNeed='Сначала узнай, чей это был дом.';
const seenText='На металле есть сухая насечка; до шнура можно дотянуться с берега.';
const cordNeed='Проверь саму ручку, прежде чем тянуть шнур.';
const memory='На покрывале две заплатки. Маленькая поверх большой: кто-то учился шить рядом со взрослым. Оставлю всё как есть.';

test('186: legal old HomeStairs genuine interior hook independently of West, no remote/held/wet/air credit, +65 only old final return',async({page},info)=>{
 await watchWrites(page);
 const j=await oldStairs(page,{flags:{[HOME.quest]:1,[HOME.kitchen]:1,[HOME.raised]:1,[HOME.rubbing]:1}});
 const before=await doorRead(page),storage=await raw(page);
 expect(before).toMatchObject({room:stairs,f:8,...dry,...original,quest:1,kitchen:1,raised:1,rubbing:1,roomProof:0,westProof:0,saveId:stairs});
 expect(before.raft).toMatchObject({active:true,oneWay:true,y:27,top:27});
 expect(before.gates).toEqual(expect.arrayContaining([closed(0,6,1,5)]));
 // The old dry east bell, genuine wet lip, and new dry approach are all traversed.
 await stairsToHook(j,async()=>{const wet=await fresh(j,[U],1,0);expect(wet).toMatchObject({room:stairs,wet:true,roomProof:0});await capture(j,info,'186-actual-wet-up-cannot-manufacture-room-proof');});
 const hook=await doorRead(page);expect(hook).toMatchObject({room:stairs,f:11,...dry,roomProof:0,westProof:0,quest:1});
 await capture(j,info,'186-real-prelock-dry-hook-minimum-light',16);
 await j.walk(17.5,.22);await j.drive([],12);expect((await fresh(j,[U])).roomProof).toBe(0);
 // Held Up began out of reach; arriving later never manufactures a fresh interaction.
 await page.keyboard.down(U);
 try{await until(j,[L],s=>s.x<=12.5,100);await j.drive([],15);expect((await doorRead(page)).roomProof).toBe(0);}
 finally{await page.keyboard.up(U);}
 await j.drive([],5);await j.walk(12.5,.22);await j.stand(stairs,11);
 await j.drive([J],5);await j.drive([U],65);await j.drive([],10);
 expect((await doorRead(page)).roomProof).toBe(0);await j.stand(stairs,11);
 expect(await raw(page)).toBe(storage);
 const n=await writes(page),earned=await fresh(j,[U]);
 expect(earned).toMatchObject({room:stairs,f:11,...dry,...original,roomProof:1,westProof:0,quest:1,kitchen:1,raised:1,rubbing:1,saveId:stairs});
 expect(earned.flags).toEqual({...before.flags,[roomProof]:1});expect(earned.toast).toBe(hookDone);
 expect(await writes(page)).toBe(n+1);expect(JSON.parse((await raw(page))!).flags[roomProof]).toBe(1);
 expect(earned.gates).toEqual(expect.arrayContaining([closed(0,6,1,5)]));
 await capture(j,info,'186-real-hook-only-room-proof-no-quest-payment',16);
 const earnedRaw=await raw(page);await fresh(j,[U],20);expect(await raw(page)).toBe(earnedRaw);expect(await writes(page)).toBe(n+1);
 await j.walk(2.5,.22);await j.drive([L],65);await j.drive([],10);
 expect(await doorRead(page,true)).toMatchObject({room:stairs,f:11,...dry,roomProof:1,westProof:0,preview:null});
 expect((await doorRead(page)).gates).toEqual(expect.arrayContaining([closed(0,6,1,5)]));await capture(j,info,'186-room-proof-alone-west-door-remains-closed');
 await j.boot();await j.drive([],25);
 expect(await doorRead(page)).toMatchObject({room:stairs,f:8,...dry,...original,roomProof:1,westProof:0,quest:1,raised:1,rubbing:1});
 // The old already-earned rubbing still pays solely at Gulchehra's final line.
 await oldKitchenBellReturn(j);expect(await doorRead(page)).toMatchObject({room:bell,quest:1,roomProof:1,...original});
 expect((await talkGulchehra(page,j))?.size).toBe(3);await kitchenAdvance(page,j,true);
 expect(await doorRead(page)).toMatchObject({quest:1,roomProof:1,...original});expect((await j.save()).coins).toBe(original.coins);
 await capture(j,info,'186-old-Gulchehra-last-line-before-normal-payment');
 await kitchenAdvance(page,j);
 expect(await doorRead(page)).toMatchObject({quest:2,roomProof:1,westProof:0,coins:original.coins+65,collected:original.collected});
 expect(await j.save()).toMatchObject({coins:original.coins+65,flags:{[HOME.quest]:2,[roomProof]:1}});
 await talkGulchehra(page,j);if(await kitchenDialog(page))await kitchenAdvance(page,j);
 expect((await j.save()).coins).toBe(original.coins+65);
 await j.boot();await j.drive([],25);
 expect(await doorRead(page)).toMatchObject({quest:2,roomProof:1,westProof:0,coins:original.coins+65,collected:original.collected});
});

test('186: old HomeStairs valid historical proof unchanged and malformed household requests do not create room proof',async({browser,baseURL},info)=>{
 for(const spec of [
  {label:'historical-true',quest:true as unknown as number,proof:0,wanted:1,write:1},
  {label:'completed',quest:2,proof:0,wanted:1,write:1},
  {label:'already-valid',quest:1,proof:4,wanted:4,write:0},
  {label:'forged-string-quest',quest:'1' as unknown as number,proof:0,wanted:0,write:0},
 ]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await watchWrites(page);const j=await oldStairs(page,{flags:{[HOME.quest]:spec.quest,[HOME.kitchen]:1,[roomProof]:spec.proof}});
   expect(await doorRead(page)).toMatchObject({room:stairs,f:8,...dry,...original,roomProof:spec.proof,westProof:0});
   await stairsToHook(j);const n=await writes(page),s=await fresh(j,[U]);
   expect(s).toMatchObject({room:stairs,f:11,...dry,...original,roomProof:spec.wanted,westProof:0,quest:spec.quest});
   expect(await writes(page)).toBe(n+spec.write);if(spec.label==='forged-string-quest')expect(s.toast).toBe(hookNeed);await capture(j,info,'186-hook-'+spec.label);
  }finally{await ctx.close();}
 }
});

test('186: old legal Stairs cold door physically rejects either missing or forged design proof without preview, old dry retreat',async({browser,baseURL},info)=>{
 for(const spec of [
  {label:'no-room',room:0,west:1},
  {label:'no-west',room:1,west:0},
  {label:'forged-room',room:'1' as unknown as number,west:1},
  {label:'forged-west',room:1,west:'1' as unknown as number},
 ]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldStairs(page,{flags:{[roomProof]:spec.room,[westProof]:spec.west}}),storage=await raw(page);
   await stairsToHook(j);
   await j.walk(3.5,.22);await j.drive([L],75);await j.drive([],12);
   const shut=await doorRead(page,true);expect(shut).toMatchObject({room:stairs,f:11,...dry,roomProof:spec.room,westProof:spec.west,preview:null});
   expect(shut.stairsWest).toEqual(Array(5).fill(T.EMPTY));expect(shut.gates).toEqual(expect.arrayContaining([closed(0,6,1,5)]));
   expect(shut.visits).not.toContain(door);expect(await raw(page)).toBe(storage);
   await capture(j,info,'186-real-cold-Stairs-'+spec.label);
   await j.walk(12.5,.22);await j.stand(stairs,11);await hookToOldStairsAir(j);
   expect(await doorRead(page)).toMatchObject({room:stairs,f:8,...dry,...original,roomProof:spec.room,westProof:spec.west});
  }finally{await ctx.close();}
 }
});

test('186: legal old Rock true basin→new descent→Door optional physical handle/cord vs reflection, both reciprocal pairs and old Rock return',async({page},info)=>{
 const j=await oldRock(page,{flags:{[roomProof]:1,[westProof]:1}}),before=await doorRead(page),storage=await raw(page);
 expect(before).toMatchObject({room:rock,f:30,...dry,...original,roomProof:1,westProof:1,saveId:rock});
 await rockBasin(j);await fromRock(j,j.drive,f=>capture(j,info,'186-real-Rock-intentional-mouth-catch-f'+f,12));
 const entered=await doorRead(page,true);
 expect(entered).toMatchObject({room:door,f:3,...dry,...original,shape:'10/11',doorRoof:Array(4).fill(T.EMPTY),doorEast:Array(5).fill(T.EMPTY),actor:initial,stops:0});
 expect(entered.gates).toEqual(expect.arrayContaining([open(13,0,4,1),open(59,23,1,5)]));await capture(j,info,'186-real-Rock-to-Door-roof-entry-minimum-light',16);
 // Travel is independent of the local optional mechanism.
 await doorLower(j);await toStairs(j);expect(await doorRead(page)).toMatchObject({room:stairs,f:11,...dry,...original,roomProof:1,westProof:1});
 await capture(j,info,'186-real-Door-to-Stairs-dry-seam');
 await fromStairs(j);expect((await doorRead(page)).actor).toMatchObject(initial);
 // Read genuine reflected shape in actual water, not the dry handle.
 await reflectionVisit(j);const reflect=await fresh(j,[U],1,0);
 expect(reflect).toMatchObject({room:door,wet:true,actor:initial,roomProof:1,westProof:1});
 await capture(j,info,'186-actual-wet-reflection-false-handle');
 await j.waterLeg('Actual view from beside reflected handle',door,[[7.5,29.5,.27,.19]],true);
 await capture(j,info,'186-actual-water-reflection-side-no-avatar-overlap');
 await j.waterLeg('Return beside reflected handle',door,[[9.5,29.5,.27,.19]],true);
 await reflectionReturn(j);
 await j.walk(26.5,.22);await j.drive([],10);await j.stand(door,28);
 const early=await fresh(j,[U]);expect(early.actor).toMatchObject(initial);expect(early.shutter).toBe(true);expect(early.toast).toBe(cordNeed);
 await capture(j,info,'186-cord-before-handle-not-opening');
 await bedroomLip(j);await j.drive([R],65);await j.drive([],12);
 const blocked=await doorRead(page);expect(blocked).toMatchObject({room:door,f:24,...dry,shutter:true,actor:initial});expect(blocked.x).toBeLessThan(40);
 await capture(j,info,'186-actual-optional-bedroom-closed-physical-shutter');await bedroomReturn(j);
 await j.walk(12.5,.22);await j.drive([],10);await j.stand(door,28);
 const inspected=await fresh(j,[U]);expect(inspected.actor).toMatchObject({inspected:true,opened:false,progress:0});
 expect(inspected.shutter).toBe(true);expect(inspected.toast).toBe(seenText);await capture(j,info,'186-actual-dry-real-handle-read',16);
 await j.walk(26.5,.22);await j.drive([],10);await j.stand(door,28);
 const moving=await fresh(j,[U],1,8);expect(moving.actor?.progress).toBeGreaterThan(0);expect(moving.actor?.progress).toBeLessThan(1);expect(moving.actor?.shutterH).toBeLessThan(6);expect(moving.actor?.shutterH).toBeGreaterThan(0);expect(moving.actor?.shutterActive).toBe(true);
 await capture(j,info,'186-real-cord-moving-shutter');
 await until(j,[],s=>s.actor?.opened===true,100);
 expect(await doorRead(page)).toMatchObject({shutter:false,actor:{shutterActive:false,shutterH:0}});
 await bedroomApproach(j);
 const note=await fresh(j,[U]);expect(note.actor).toMatchObject({inspected:true,opened:true,progress:1,nameVisible:true});
 expect(note.toast).toBe(memory);expect(note.flags).toEqual(before.flags);expect(note.coins).toBe(before.coins);expect(note.collected).toEqual(before.collected);
 await capture(j,info,'186-actual-dry-bedroom-after-real-cord',16);
 expect(await raw(page)).toBe(storage);
 await bedroomReturn(j);await toStairs(j);await fromStairs(j);expect((await doorRead(page)).actor).toMatchObject(initial);
 await doorRise(j);await toRock(j);expect(await doorRead(page)).toMatchObject({room:rock,...dry,...original,flags:before.flags,saveId:rock});
 await rockRise(j);await capture(j,info,'186-real-Door-to-old-Rock-dry-waterline-return');
 expect(await raw(page)).toBe(storage);await j.boot();expect(await doorRead(page)).toMatchObject({room:rock,f:30,...dry,...original,flags:before.flags});
});

test('186: true old Stairs with two historical positive proofs reaches Door→Rock and returns independently of new optional puzzle',async({page},info)=>{
 const j=await oldStairs(page,{flags:{[roomProof]:true as unknown as number,[westProof]:true as unknown as number}}),before=await doorRead(page),storage=await raw(page);
 await stairsToHook(j);
 const read=await fresh(j,[U]);expect(read.roomProof).toBe(true);expect(read.westProof).toBe(true);expect(await raw(page)).toBe(storage);
 await fromStairs(j);expect(await doorRead(page)).toMatchObject({room:door,f:28,...dry,actor:initial});
 await doorRise(j);await toRock(j);await rockRise(j);
 expect(await doorRead(page)).toMatchObject({room:rock,...dry,...original,roomProof:true,westProof:true});
 await capture(j,info,'186-actual-old-Stairs-through-Door-to-Rock');
 await fromRock(j);await doorLower(j);await toStairs(j);
 expect(await doorRead(page)).toMatchObject({room:stairs,f:11,...dry,...original,flags:before.flags,saveId:stairs});
 expect(await raw(page)).toBe(storage);await hookToOldStairsAir(j);
});

test('186: actual old Rock legal entry then isolated missing design proof cannot cross lower physical gate, dry catch and reverse ladders',async({browser,baseURL},info)=>{
 for(const missing of [roomProof,westProof] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldRock(page,{flags:{[roomProof]:1,[westProof]:1}}),storage=await raw(page);
   // Isolate only the required proof after a legitimate old Rock boot, never position.
   await isolateProof(page,missing,0);await j.drive([],3);await rockBasin(j);await rockLower(j);
   await j.drive([D,J],2);await j.drive([],45);
   const shut=await doorRead(page,true);expect(shut).toMatchObject({room:rock,...dry,preview:null});
   expect(shut.f).toBe(84);expect(shut.gates).toEqual(expect.arrayContaining([closed(103,84,4,1)]));expect(shut.visits).not.toContain(door);
   await capture(j,info,'186-actual-cold-Rock-'+missing);
   await rockRise(j);expect(await doorRead(page)).toMatchObject({room:rock,...dry,...original});
   expect(await raw(page)).toBe(storage);
  }finally{await ctx.close();}
 }
});

test('186: actual warm Door entry, isolated forged proof shuts its two physical exits independently with safe internal retry',async({browser,baseURL},info)=>{
 for(const missing of [roomProof,westProof] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldRock(page,{flags:{[roomProof]:1,[westProof]:1}}),storage=await raw(page);
   await rockBasin(j);await fromRock(j);await isolateProof(page,missing,'1');await j.drive([],3);
   await j.drive([J],40);await j.drive([],20);
   const roof=await doorRead(page,true);expect(roof).toMatchObject({room:door,f:3,...dry,preview:null});
   expect(roof.gates).toEqual(expect.arrayContaining([closed(13,0,4,1),closed(59,23,1,5)]));
   await capture(j,info,'186-actual-cold-Door-roof-'+missing);
   await doorLower(j);await j.walk(56.5,.22);await j.drive([R],75);await j.drive([],12);
   const east=await doorRead(page,true);expect(east).toMatchObject({room:door,f:28,...dry,preview:null});
   expect(east.gates).toEqual(expect.arrayContaining([closed(59,23,1,5)]));expect(east.visits).not.toContain(stairs);
   await capture(j,info,'186-actual-cold-Door-east-'+missing);
   expect(await raw(page)).toBe(storage);await doorRise(j);await j.stand(door,3);
  }finally{await ctx.close();}
 }
});

test('186: legal Door archives through independent old Rock and old Stairs, fake partial proofs and absent root restore prior stop',async({browser,baseURL},info)=>{
 for(const spec of [
  {label:'Rock-root',visited:[...baseRock,door],flags:{[roomProof]:1,[westProof]:1},saveId:door,wanted:door},
  {label:'Stairs-root',visited:[...baseRoom,door],flags:{[roomProof]:1,[westProof]:1,[HOME.quest]:1,[HOME.kitchen]:1},saveId:door,wanted:door},
  {label:'missing-room',visited:[...baseRock,door],flags:{[roomProof]:0,[westProof]:1},saveId:'l_cave',wanted:'l_cave'},
  {label:'missing-west',visited:[...baseRoom,door],flags:{[roomProof]:1,[westProof]:0,[HOME.quest]:1,[HOME.kitchen]:1},saveId:'l_cave',wanted:'l_cave'},
  {label:'string-room',visited:[...baseRock,door],flags:{[roomProof]:'1' as unknown as number,[westProof]:1},saveId:'l_cave',wanted:'l_cave'},
  {label:'string-west',visited:[...baseRoom,door],flags:{[roomProof]:1,[westProof]:'1' as unknown as number,[HOME.quest]:1,[HOME.kitchen]:1},saveId:'l_cave',wanted:'l_cave'},
  {label:'no-legal-root',visited:['l_cave',door,stairs],flags:{[roomProof]:1,[westProof]:1,[HOME.quest]:0,[HOME.kitchen]:0},saveId:'l_cave',wanted:'l_cave'},
 ]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldRock(page,{room:door,saveId:spec.saveId,visited:spec.visited,flags:spec.flags as Record<string,number>});
   await j.drive([],25);const s=await doorRead(page);
   expect(s).toMatchObject({room:spec.wanted,...dry,...original,abilities:[...kit],bosses:oldBosses});
   expect(await j.save()).toMatchObject({room:spec.wanted,saveId:spec.wanted,...original,flags:expect.objectContaining(spec.flags)});
   if(spec.wanted===door)expect(s).toMatchObject({actor:initial,stops:0});
   await capture(j,info,'186-archive-'+spec.label);
  }finally{await ctx.close();}
 }
});

test('186: trusted rotated touch earns actual interior hook, true dry/wet handle distinction, cord read and both reciprocal pairs',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchWrites(page);
  const j=await oldStairs(page,{flags:{[westProof]:1}}),touch=new FannTouch(page,await ctx.newCDPSession(page));
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  await stairsToHook(j);let base=await audit();const n=await writes(page);
  await stroke([U],1);await stroke([],5);expect(await doorRead(page)).toMatchObject({room:stairs,f:11,...dry,roomProof:1,westProof:1,quest:1});
  expect(await writes(page)).toBe(n+1);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:1});
  await capture(j,info,'186-portrait-actual-earned-hook');
  await j.walk(3.5,.22);await j.stand(stairs,11);base=await audit();
  await until(j,[L],s=>s.room===door,100,stroke);await stroke([],25);await j.stand(door,28);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:1});
  await j.walk(12.5,.22);await j.stand(door,28);base=await audit();
  await until(j,[L],s=>s.x<=9.5,100,stroke);await until(j,[D],s=>s.y>=29.5,100,stroke);
  await stroke([U],1);await stroke([],2);expect((await doorRead(page)).actor).toMatchObject(initial);
  await capture(j,info,'186-portrait-actual-false-reflection');
  await reflectionReturn(j,stroke);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await j.walk(12.5,.22);await j.drive([],10);base=await audit();
  await stroke([U],1);await stroke([],3);expect((await doorRead(page)).actor).toMatchObject({inspected:true,opened:false});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await j.walk(26.5,.22);await j.drive([],10);base=await audit();
  await stroke([U],1);await stroke([],30);expect((await doorRead(page)).actor).toMatchObject({inspected:true,opened:true,progress:1});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await bedroomApproach(j);base=await audit();
  await stroke([U],1);await stroke([],3);expect(await doorRead(page)).toMatchObject({actor:{nameVisible:true},toast:memory});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  await capture(j,info,'186-portrait-genuine-bedroom-read-no-overlap',16);
  await bedroomReturn(j);await j.walk(56.5,.22);await j.stand(door,28);base=await audit();
  await until(j,[R],s=>s.room===stairs,100,stroke);await stroke([],25);await j.stand(stairs,11);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await j.walk(3.5,.22);await j.stand(stairs,11);base=await audit();
  await until(j,[L],s=>s.room===door,100,stroke);await stroke([],25);await j.stand(door,28);
  expect((await doorRead(page)).actor).toMatchObject(initial);expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await doorRise(j);base=await audit();await until(j,[J],s=>s.room===rock,110,stroke);await stroke([],35);await j.stand(rock,82);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await capture(j,info,'186-portrait-actual-Door-roof-to-Rock');
  await until(j,[D,J],s=>s.room===door,110,stroke);await stroke([],25);await j.stand(door,3);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await doorRead(page)).toMatchObject({room:door,actor:initial,...original,roomProof:1,westProof:1});
  expect(await writes(page)).toBe(n+1);
 }finally{await ctx.close();}
});
