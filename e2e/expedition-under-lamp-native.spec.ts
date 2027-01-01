import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {coldPage,coldDrive,coldCapture} from './fixtures/under-cut-native';
import {hopToward} from './fixtures/road-native';
import {frameBoot,oldHall} from './fixtures/under-frame-native';
import {oldCutForLamp,oldFrameForLamp,oldLamp,lampRead,lamp,lampSafe,letter,cut,frame,hall,waves,retake,keep,purse,D,J,L,R,
 fromCut,toCut,fromFrame,toFrame,downRoof,downSwitchback,upSwitchback,armLamp,waitPhase,lampUp,gapCatch,gapBack,hallLetter,returnFrame,returnHall,pressView,followLamp} from './fixtures/under-lamp-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);
const old={coins:56,collected:[keep,purse],abilities:['double']};
const idle={phase:'idle',jumped:false,crossed:false,quiet:0};
const openGates=[{flag:'ab:double',x:89,y:6,w:1,h:5,closed:false},{flag:'ab:double',x:43,y:0,w:4,h:1,closed:false}];
const cueText='A single letter appeared: T. Only the beginning of an inscription, for now.';

test('180: genuine Cut entrance, early and late shadow misses with recoveries, timed jump and brake once, earned Hall letter',async({page},info)=>{
 await page.addInitScript(()=>{
  const w=window as unknown as {__lampAwardWrites:number};w.__lampAwardWrites=0;
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(this===localStorage&&k==='expedition4:pamir_shadow_slot_0'){
    try{if(JSON.parse(v).flags?.x_lamp_letter===1)w.__lampAwardWrites++;}catch{/* synthetic fixture only */}
   }
   return set.call(this,k,v);
  };
 });
 const awardWrites=()=>page.evaluate(()=>(window as unknown as {__lampAwardWrites:number}).__lampAwardWrites);
 const j=await oldCutForLamp(page),before=await lampRead(page);
 expect(before).toMatchObject({room:cut,f:11,...lampSafe,...old,saveId:cut,proof:0});
 await fromCut(j);const entry=await lampRead(page);
 expect(entry).toMatchObject({room:lamp,f:11,...lampSafe,...old,saveId:cut,shape:'111/100/111',actor:idle,proof:0,stops:0,preview:null,roof:Array(4).fill(T.EMPTY),side:Array(5).fill(T.EMPTY)});
 expect(entry.gates).toEqual(expect.arrayContaining(openGates.map(g=>expect.objectContaining(g))));
 await j.capture(info,'180-real-Cut-to-Lamp-opaque-door');
 await downSwitchback(j);expect(await lampRead(page)).toMatchObject({room:lamp,f:41,...lampSafe,actor:idle,net:Array(4).fill(T.ONEWAY),hard:Array(4).fill(T.SOLID)});
 await j.capture(info,'180-real-lower-switchback-and-safe-deck');
 // Early movement during preparation does not enter the dark aperture.
 await armLamp(j);await j.drive([R],22);await j.drive([],12);
 expect(await lampRead(page)).toMatchObject({room:lamp,proof:0,actor:idle});
 await j.capture(info,'180-real-early-run-denied');
 // Wait too long once the aperture moves. The lost timing does not award anything.
 await armLamp(j);await waitPhase(j,'moving');await j.drive([],55);
 expect(await lampRead(page)).toMatchObject({proof:0,actor:idle,flags:before.flags});
 await j.capture(info,'180-real-late-start-denied');
 // Actual attempted short leap during motion fails; the catch and
 // deeper hard foundation allow immediate recovery without a counterfeit letter.
 await armLamp(j);await waitPhase(j,'moving');
 expect(await followLamp(j,info,'short')).toMatchObject(idle);
 await j.drive([],55);await j.stand(lamp,44);
 expect(await lampRead(page)).toMatchObject({proof:0,actor:idle});
 await j.capture(info,'180-short-real-jump-f44-no-proof');
 await hopToward(page,j,lamp,43.5,41);
 await gapCatch(j);expect(await lampRead(page)).toMatchObject({room:lamp,f:41,...lampSafe,proof:0,actor:idle});
 await j.capture(info,'180-real-two-stage-catch-and-ordinary-retry');
 // Follow the actual moving aperture but fail to stop at the marked brake.
 await armLamp(j);await waitPhase(j,'moving');
 const preBrake=await followLamp(j,info,'bad-brake');
 expect(preBrake).toMatchObject({phase:'brake',jumped:true,crossed:true});
 await j.drive([R],40);await j.drive([],12);expect(await lampRead(page)).toMatchObject({proof:0,actor:idle,flags:before.flags});
 await j.capture(info,'180-real-missed-braking-mark-denied');
 await gapBack(j);await armLamp(j);await waitPhase(j,'moving');
 const reached=await followLamp(j,info,'good');
 expect(reached).toMatchObject({phase:'brake',jumped:true,crossed:true});
 await j.drive([],35);
 const won=await lampRead(page);
 expect(won).toMatchObject({room:lamp,f:41,...lampSafe,...old,proof:1,actor:{...idle,letterVisible:true},light:before.light,bosses:before.bosses,amulets:before.amulets,saveId:cut,stops:0});
 expect(won.flags).toEqual({...before.flags,[letter]:1});expect(won.visits).toContain(lamp);
 expect((await j.save()).flags[letter]).toBe(1);expect((await j.save()).visited).toContain(lamp);expect(await awardWrites()).toBe(1);
 await j.capture(info,'180-actual-dark-gap-and-neutral-brake-letter-earned-once');
 await j.drive([L],12);await j.drive([],7);await j.stand(lamp,41);const aside=await lampRead(page);expect(aside.x).toBeGreaterThan(53);expect(aside.x).toBeLessThan(54.8);expect(aside.actor?.letterVisible).toBe(true);
 await j.capture(info,'180-actual-earned-letter-one-tile-aside-in-Lamp');
 await gapBack(j);await armLamp(j);await waitPhase(j,'moving');
 expect(await followLamp(j,info,'repeat')).toMatchObject({phase:'brake',jumped:true,crossed:true});
 await j.drive([],35);const repeat=await lampRead(page);
 expect(repeat).toMatchObject({proof:1,...old,flags:won.flags,actor:{...idle,letterVisible:false},toast:'The letter already appeared. The new crossing changed nothing.'});
 expect(await awardWrites()).toBe(1);
 await gapBack(j);await upSwitchback(j);await toCut(j);expect(await lampRead(page)).toMatchObject({room:cut,f:11,...lampSafe,...old,flags:won.flags,proof:1,saveId:cut});
 await j.capture(info,'180-real-Lamp-to-Cut-return');
 // Re-entry and Continue preserve earned letter, no repeated payout.
 await j.boot();await j.drive([],20);expect(await lampRead(page)).toMatchObject({room:cut,f:11,...lampSafe,proof:1,flags:won.flags});
 await fromCut(j);expect(await lampRead(page)).toMatchObject({room:lamp,proof:1,actor:idle});
 // Real second exit followed by the old Frame and Hall path, not a synthetic finale replay.
 await toFrame(j);await j.walk(60.5,.22);await j.stand(frame,47);
 expect((await pressView(j)).toast).toContain('Tigran');
 await returnFrame(j);await returnHall(j);
 const read=await hallLetter(j);
 expect(read).toMatchObject({room:hall,f:11,...lampSafe,...old,proof:1,letterActor:true,hallLetterVisible:true,toast:cueText,flags:won.flags,saveId:cut});
 await j.drive([],18);await j.capture(info,'180-earned-letter-visible-in-real-Unfinished-Hall');
 const repeatRead=await lampUp(j);expect(repeatRead).toMatchObject({proof:1,...old,toast:cueText,flags:won.flags});
 await j.walk(35.75,.22);await j.stand(hall,11);expect(await lampRead(page)).toMatchObject({proof:1,letterActor:true,hallLetterVisible:true});
 await j.capture(info,'180-earned-letter-visible-one-tile-aside-in-Hall');
});

test('180: genuine independent old Frame hatch and return net; old lower slate unchanged; Lamp route before voluntary challenge',async({page},info)=>{
 const j=await oldFrameForLamp(page),before=await lampRead(page);
 expect(before).toMatchObject({room:frame,f:11,...lampSafe,...old,saveId:frame,proof:0});
 await fromFrame(j);const here=await lampRead(page);
 expect(here).toMatchObject({room:lamp,f:3,...lampSafe,...old,saveId:frame,actor:idle,proof:0,preview:null,roof:Array(4).fill(T.EMPTY)});
 await j.capture(info,'180-real-Frame-to-Lamp-roof');
 await downRoof(j);await toCut(j);expect(await lampRead(page)).toMatchObject({room:cut,f:11,...lampSafe,proof:0,saveId:frame});
 // Return through actual side seam, not developer room swaps.
 await fromCut(j);await toFrame(j);
 const returned=await lampRead(page);
 expect(returned).toMatchObject({room:frame,f:47,...lampSafe,proof:0,saveId:frame,frameNet:Array(4).fill(T.ONEWAY),flags:before.flags});
 await j.capture(info,'180-real-Lamp-to-Frame-net');
 await j.walk(60.5,.22);await j.stand(frame,47);expect((await pressView(j)).toast).toContain('Tigran');
 await j.capture(info,'180-original-lower-Frame-signed-slate');
 await j.boot();await j.drive([],20);expect(await lampRead(page)).toMatchObject({room:frame,f:11,...lampSafe,...old,proof:0,flags:before.flags});
});

test('180: all four no-kit physical seams closed in disposable local probes; Frame cold f50 catches and ordinary escape',async({browser,baseURL},info)=>{
 for(const [room,x,y,gate,input] of [
  [cut,2,10,{x:0,y:6,w:1,h:5},[L]],
  [lamp,87,10,{x:89,y:6,w:1,h:5},[R]],
  [lamp,44,2,{x:43,y:0,w:4,h:1},[J]],
  [frame,44,46,{x:43,y:50,w:4,h:1},[D,J]],
 ] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await coldPage(page,room,x,y);const initial=await lampRead(page);
   expect(initial).toMatchObject({room,abilities:[],...lampSafe});
   expect(initial.gates).toEqual(expect.arrayContaining([expect.objectContaining({...gate,flag:'ab:double',closed:true})]));
   await coldDrive(page,[...input],40);await coldDrive(page,[],40);
   const blocked=await lampRead(page);expect(blocked).toMatchObject({room,abilities:[],...lampSafe,proof:0});
   expect(blocked.gates).toEqual(expect.arrayContaining([expect.objectContaining({...gate,flag:'ab:double',closed:true})]));
   if(room===frame){
    expect(blocked).toMatchObject({f:50,frameNet:Array(4).fill(T.ONEWAY)});
    await coldCapture(page,info.outputPath('180-cold-Frame-f50-catch.png'));
    await coldDrive(page,[J],33);await coldDrive(page,[],17);expect((await lampRead(page)).f).toBe(47);
    await coldDrive(page,[R],90);await coldDrive(page,[],10);expect(await lampRead(page)).toMatchObject({room:frame,f:47,...lampSafe,abilities:[]});
   }
   await coldCapture(page,info.outputPath('180-closed-'+room+'-'+x+'-'+y+'.png'));
  }finally{await ctx.close();}
 }
});

test('180: independent legacy archives; forged Double restores actual Hall; no counterfeit letter from bad proof or missing visit',async({browser,baseURL},info)=>{
 for(const spec of [
  {label:'Cut-root',via:'cut',kit:['double'],expected:lamp},
  {label:'Frame-root',via:'frame',kit:['double'],expected:lamp},
  {label:'forged-double',via:'cut',kit:[],expected:hall},
 ] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldLamp(page,spec.via,{abilities:[...spec.kit],flags:{'ab:double':1},...(spec.expected===hall?{saveId:hall}:{})});
   await j.drive([],25);const at=await lampRead(page);expect(at).toMatchObject({room:spec.expected,f:11,...lampSafe,coins:56,collected:[keep,purse],abilities:[...spec.kit],proof:0});
   if(spec.expected===lamp){expect(at.x).toBeCloseTo(72.5,1);expect(at.actor).toMatchObject(idle);}
   else{expect(await j.save()).toMatchObject({room:hall,saveId:hall});}
   await j.capture(info,'180-archive-'+spec.label);
  }finally{await ctx.close();}
 }
 for(const room of [cut,frame] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),visited=room===frame?[hall,'x_stage',retake,waves,cut,lamp,frame]:[...oldHall.visited,frame,lamp,cut];
   const j=await oldLamp(page,'cut',{room,saveId:room,visited,bosses:room===frame?['tigran']:[]});
   await j.drive([],25);expect(await lampRead(page)).toMatchObject({room,f:11,...lampSafe,...old,proof:0,saveId:room});
   await j.capture(info,'180-independently-rooted-legacy-'+room);
  }finally{await ctx.close();}
 }
 for(const [label,raw,visited] of [['bad-string','1',[hall,lamp]],['bad-boolean',true,[hall,lamp]],['missing-visit',1,[hall]]] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await frameBoot(page,{room:hall,saveId:hall,visited:[...visited],flags:{[letter]:raw as number}});
   const at=await hallLetter(j);expect(at).toMatchObject({room:hall,f:11,...lampSafe,letterActor:false,hallLetterVisible:false});
   expect(at.toast).not.toBe(cueText);await j.capture(info,'180-Hall-closed-letter-'+label);
  }finally{await ctx.close();}
 }
});

test('180: trusted touch fresh activation, real dark-gap two-thumb leap and retry with no keyboard during gestures',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);const j=await oldCutForLamp(page);await fromCut(j);await downSwitchback(j);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit(),touch=new FannTouch(page,await ctx.newCDPSession(page));
  await touch.stick(0,-42);await touch.mask(BIT.up);await j.drive([],1);await touch.release(false,n=>j.drive([],n));
  expect((await lampRead(page)).actor?.phase).toBe('warning');await j.drive([],120);
  expect(await lampRead(page)).toMatchObject({proof:0,actor:idle});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:1});
  await j.capture(info,'180-real-touch-activation-late-miss');
  await j.walk(43.5,.22);await j.stand(lamp,41);
  const baseline=await audit();
  await touch.stick(42,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
  await j.drive([],16);await touch.release(false,n=>j.drive([],n));
  await touch.stick(42,0);await touch.button('jump');await touch.mask(BIT.right|BIT.jump);
  let spent=false;
  for(let i=0;i<40;i++){await j.drive([],1);const s=await lampRead(page);if(!s.double)spent=true;if(s.x>=48.2)break;}
  await touch.release(false,n=>j.drive([],n));await j.drive([],45);
  expect(spent).toBe(true);expect(await lampRead(page)).toMatchObject({room:lamp,f:41,...lampSafe,proof:0,actor:idle});
  expect(await audit()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:2});
  await j.capture(info,'180-native-touch-double-over-real-gap-no-false-letter');
 }finally{await ctx.close();}
});
