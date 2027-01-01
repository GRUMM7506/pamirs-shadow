import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {CUT_WORDS} from '../src/story/expedition-under-cut';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {oldWaves,oldChalk,oldCut,cutRead,positions,safe,cut,chalk,waves,retake,hall,keep,purse,frame,D,J,L,R,U,
 fromWaves,toWaves,fromChalk,toChalk,downRoof,acrossDip,choosePosition,freshUp,watchRecording,lower,lowerReturn,chalkRetry,coldPage,coldDrive,coldCapture,liftDouble} from './fixtures/under-cut-native';
import {chalkUp,waitObserved,chalkGap} from './fixtures/under-chalk-native';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {watchNetWrites,netRaw,netWrites} from './fixtures/pamir-track-native';
import {ROAD as ECHO_ROAD,RECEIPT as ECHO_RECEIPT,echoControl,echoRead,continuousTrackKeys} from './fixtures/rim-echo-road-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);
const idle={playing:null,seen:[false,false,false],choosing:false,solved:false};
const gates=[{flag:'ab:double',x:149,y:6,w:1,h:5,closed:false},{flag:'ab:double',x:73,y:0,w:4,h:1,closed:false},{flag:'ab:double',x:0,y:6,w:1,h:5,closed:false}];
const old={coins:56,collected:[keep,purse],abilities:['double']};
const echoCold=expect.objectContaining({flag:'all:ab:light,ab:hook',x:73,y:16,w:4,h:1,closed:true,physical:true});

test('179: legal old Waves Double-only to Cut, physical three records with wrong choice and correct local cue, actual return and reset',async({page},info)=>{
 const j=await oldWaves(page),before=await cutRead(page);
 expect(before).toMatchObject({room:waves,f:11,...safe,...old,saveId:waves,waveProof:0});
 await fromWaves(j);const entry=await cutRead(page);
 expect(entry).toMatchObject({room:cut,f:11,...safe,...old,saveId:waves,frame:'11111/10000/11000',future:[false,false],cutDoor:[false,false],stops:0,actor:idle,preview:null});
 expect(entry.gates).toEqual(expect.arrayContaining([...gates.map(g=>expect.objectContaining(g)),echoCold]));
 expect(entry.visits).toContain(cut);expect(entry.visits).not.toContain('x_lamp');expect(entry.visits).not.toContain('rim_echo_road');
 await j.capture(info,'179-real-Waves-to-Cut-entry-opaque');
 await choosePosition(j,positions.stations[0]);
 // Airborne fresh Up cannot observe a record; interrupted playback cannot complete.
 await j.drive([J],9);await freshUp(j);expect((await cutRead(page)).actor).toMatchObject(idle);
 await j.drive([],55);expect((await freshUp(j)).actor?.playing).toBe(0);await j.drive([],25);
 await j.capture(info,'179-record-one-playing-first-frame');
 await j.drive([L],24);await j.drive([],110);expect((await cutRead(page)).actor).toMatchObject(idle);
 await acrossDip(j,false,true);await j.capture(info,'179-real-recess-miss-and-ordinary-retry');
 await choosePosition(j,positions.choice);expect((await freshUp(j)).actor).toMatchObject(idle);
 // The newly authored Lamp exit is open with owned Double and tests for it live
 // in 180. Approaching the opaque secret doorway does not visit it. New Rim gate remains physically closed.
 await j.walk(2.5,.22);await j.drive([],8);
 expect(await cutRead(page)).toMatchObject({room:cut,f:11,...safe,future:[false,false],preview:null});
 expect((await cutRead(page)).visits).not.toContain('x_lamp');
 await j.walk(positions.roof,.22);await j.drive([D,J],35);await j.drive([],55);
 const coldRim=await cutRead(page);expect(coldRim).toMatchObject({room:cut,...safe,future:[false,false],preview:null});expect(coldRim.gates).toContainEqual(echoCold);
 expect([14,16]).toContain(coldRim.f);expect(coldRim.visits).not.toContain('rim_echo_road');
 // Restore actual previous floor via new dry treads before continuing old recording/cue tests.
 if(coldRim.f===16){await j.drive([J],24);await j.drive([],35);await j.stand(cut,14);}
 await j.drive([J],24);await j.drive([],35);await j.stand(cut,11);
 // No prior local recognition: lower cue should be inert and return reachable.
 await lower(j);const tooEarly=await freshUp(j);expect(tooEarly.actor).toMatchObject({solved:false,cue:false});expect(tooEarly.toast).toBe('There is nothing discernible on the lower frame yet.');
 await j.capture(info,'179-unearned-lower-cue-hidden');await lowerReturn(j);
 await choosePosition(j,positions.stations[2]);
 const held=await freshUp(j,125);
 expect(held.actor).toMatchObject({playing:null,seen:[false,false,true],choosing:false,solved:false});
 await j.capture(info,'179-held-watch-does-not-select');
 await choosePosition(j,positions.stations[1]);expect((await freshUp(j)).actor?.playing).toBe(1);
 await j.drive([],22);
 const earlyFootprint=await cutRead(page);expect(earlyFootprint.actor?.tick).toBeGreaterThanOrEqual(17);expect(earlyFootprint.actor?.tick).toBeLessThan(45);expect(earlyFootprint.actor).toMatchObject({heroVisible:false});expect(earlyFootprint.actor!.visibleSteps.length).toBeGreaterThan(0);
 await j.capture(info,'179-record-two-extra-footprint-before-hero');
 await j.drive([],34);expect((await cutRead(page)).actor?.heroVisible).toBe(true);await j.capture(info,'179-record-two-hero-now-visible');
 await j.drive([],100);expect((await cutRead(page)).actor?.seen).toEqual([false,true,true]);
 await watchRecording(j,0);
 await choosePosition(j,positions.choice);
 expect((await freshUp(j,120)).actor).toMatchObject({playing:null,seen:[true,true,true],choosing:true,solved:false});
 // Keep all three real observations. A wrong comparison is retried at the
 // same desk, with no door, coin, mark, or new trip to a remote projector.
 const atConsole=(await cutRead(page)).x;
 const pick=async(key:string)=>{await j.drive([key],1);await j.drive([],3);return cutRead(page);};
 expect(await cutRead(page)).toMatchObject({compare:{selected:0,feedback:''},modal:true});
 const wrong=await pick('Enter');
 expect(wrong).toMatchObject({actor:{seen:[true,true,true],choosing:true,solved:false,cue:false},compare:{selected:0,feedback:expect.stringContaining('already there')},x:atConsole,flags:before.flags});
 await j.capture(info,'179-wrong-record-neutral-feedback');
 const selectedCorrect=await pick(D);
 expect(selectedCorrect).toMatchObject({compare:{selected:1,feedback:''},actor:{choosing:true,solved:false,cue:false},flags:before.flags,coins:before.coins,x:atConsole});
 await pick(D);const another=await pick('Enter');
 expect(another).toMatchObject({actor:{seen:[true,true,true],choosing:true,solved:false,cue:false},compare:{selected:2,feedback:expect.stringContaining('already there')},x:atConsole,flags:before.flags});
 const cancel=await pick('Escape');expect(cancel).toMatchObject({modal:false,compare:null,actor:{seen:[true,true,true],choosing:false,solved:false}});expect(Math.abs(cancel.x-atConsole)).toBeLessThanOrEqual(.12);
 expect((await freshUp(j)).compare).toMatchObject({selected:0,feedback:''});
 await pick('Enter');expect((await cutRead(page)).compare?.feedback).toBe(CUT_WORDS.en.wrong);
 const cleared=await pick(D);expect(cleared).toMatchObject({compare:{selected:1,feedback:''},actor:{choosing:true,solved:false,cue:false},flags:before.flags});
 const correct=await pick('Enter');expect(correct).toMatchObject({modal:false,compare:null,actor:{choosing:false,solved:true,cue:false}});expect(Math.abs(correct.x-atConsole)).toBeLessThanOrEqual(.12);
 expect(correct.flags).toEqual(before.flags);expect(correct).toMatchObject({...old,waveProof:0,light:before.light,bosses:before.bosses,amulets:before.amulets,saveId:waves,stops:0});
 await j.capture(info,'179-correct-record-local-result');
 await choosePosition(j,positions.choice);await lower(j);
 const cue=await freshUp(j);expect(cue.actor).toMatchObject({solved:true,cue:true});
 expect(cue.toast).not.toBe(tooEarly.toast);expect(cue.toast).toBe('The footprint was already there in the first shot. Light reveals the mark, not who left it.');await j.capture(info,'179-earned-lower-footprint-cue');
 await j.drive([U],100);await j.drive([],4);const reread=await freshUp(j);expect(reread).toMatchObject({...old,flags:before.flags,light:before.light,toast:cue.toast,actor:{solved:true,cue:true}});
 await lowerReturn(j);await acrossDip(j,true);await toWaves(j);
 const returned=await cutRead(page);expect(returned).toMatchObject({room:waves,f:11,...safe,...old,flags:before.flags,waveProof:0,saveId:waves});
 await j.capture(info,'179-real-physical-Cut-to-Waves-return');
 await fromWaves(j);expect((await cutRead(page)).actor).toMatchObject(idle);
 await j.boot();await j.drive([],20);expect(await cutRead(page)).toMatchObject({room:waves,f:11,...safe,...old,flags:before.flags});
 await fromWaves(j);expect((await cutRead(page)).actor).toMatchObject(idle);
});

for(const lang of ['en','tg'] as const)test('179: physically observed reels, trusted phone comparison, no ordinary write ('+lang+')',async({browser,baseURL},info)=>{
 const rotated=lang==='tg',viewport=rotated?{width:390,height:844}:{width:844,height:390};
 const ctx=await browser.newContext({baseURL,viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);await watchNetWrites(page);
  const j=await oldWaves(page,{},lang);
  if(rotated){
    await page.evaluate(()=>{
      const w=window as unknown as FannWindow;
      w.__game.settings.quality=1;w.__game.onQuality?.();
    });
    expect(await page.evaluate(()=>{
      const w=window as unknown as FannWindow;
      return {rot:w.__view().rot,quality:w.__game.settings.quality,lang:w.__game.settings.lang};
    })).toEqual({rot:true,quality:1,lang:'tg'});
  }
  await fromWaves(j);
  for(const index of [0,1,2])await watchRecording(j,index);
  await choosePosition(j,positions.choice);
  const before=await cutRead(page),slotBefore=await netRaw(page),writesBefore=await netWrites(page);
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const start=await audit(),cdp=await ctx.newCDPSession(page),touch=new FannTouch(page,cdp);
  // This fixed-step driver stops the normal animation loop. After a menu
  // closes, the touch system still sees its previous rendered tap targets
  // until two real renders publish the new empty target list. A live
  // game does those frames itself; the stopped-loop fixture must do so.
  const inputState=()=>page.evaluate(()=>{
    const w=window as unknown as FannWindow,p=w.__game.scene as Play,i=w.__game.input;
    return {menu:w.__touch.menuMode(),modal:!!p.modal,mask:i.touchMask,cur:i.cur,queue:i.queue.length,frame:i.frame};
  });
  const openConsole=async(label:string)=>{
    await page.evaluate(()=>{
      const g=(window as unknown as FannWindow).__game;
      g.render(1);g.render(1);
    });
    expect(await inputState(),label+' world controls after rendered menu close').toMatchObject(
      {menu:false,modal:false,mask:0,cur:0,queue:0});
    await touch.stick(0,-42);
    // Bound the gesture's own wait; an unexpectedly stale menu must not
    // consume the whole ten-minute case with no useful failing assertion.
    try{
      await page.waitForFunction(bits=>((window as unknown as FannWindow).__game.input.touchMask&bits)===bits,BIT.up,{timeout:5000});
    }catch(error){
      throw new Error(label+' native Up missing: '+JSON.stringify(await inputState()),{cause:error});
    }
    await j.drive([],1);
    await touch.releaseAtNextFrame();
    const releasedAt=(await inputState()).frame;
    await j.drive([],2);
    const after=await inputState();
    expect(after,label+' native stick released').toMatchObject({modal:true,mask:0,cur:0,queue:0,frame:releasedAt+2});
    expect((await cutRead(page)).compare).toEqual({selected:0,feedback:''});
  };
  await openConsole('first opening');
  const tap=async(x:number,y:number,checkBeforeConfirm=false)=>{
    const point=await page.evaluate(({x,y})=>{
      const w=window as unknown as {__game:Game;__view:()=>{w:number;h:number;ox:number;oy:number;rot:boolean}};
      w.__game.render(1);w.__game.render(1);
      const v=w.__view(),r=document.getElementById('game')!.getBoundingClientRect();
      const u=(x+v.ox)/v.w,b=(y+v.oy)/v.h;
      return {id:1,x:v.rot?r.right-b*r.width:r.left+u*r.width,y:v.rot?r.top+u*r.height:r.top+b*r.height};
    },{x,y});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    try{
      await j.drive([],1);
      if(checkBeforeConfirm){
        expect(await cutRead(page)).toMatchObject({actor:{choosing:true,solved:false,cue:false},compare:{selected:1,feedback:''},flags:before.flags,coins:before.coins});
        expect(await netRaw(page)).toBe(slotBefore);expect(await netWrites(page)).toBe(writesBefore);
        await j.capture(info,'179-highlight-after-wrong-feedback-cleared-'+lang);
      }
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    await j.drive([],10);
  };
  await tap(240,80);
  expect(await cutRead(page)).toMatchObject({actor:{choosing:true,solved:false,cue:false},compare:{selected:0,feedback:CUT_WORDS[lang].wrong}});
  await j.capture(info,'179-feedback-at-rejected-reel-'+lang);
  await tap(400,152);
  expect(await cutRead(page)).toMatchObject({actor:{choosing:true,solved:false,cue:false},compare:{selected:2,feedback:CUT_WORDS[lang].wrong}});
  await tap(240,196);
  expect(await cutRead(page)).toMatchObject({modal:false,compare:null,actor:{seen:[true,true,true],choosing:false,solved:false}});
  await openConsole('reopened after cancel');
  await j.capture(info,'179-native-touch-reopened-after-cancel-'+lang);
  await tap(240,80);
  expect((await cutRead(page)).compare).toEqual({selected:0,feedback:CUT_WORDS[lang].wrong});
  await tap(400,116,true);
  const after=await cutRead(page);
  expect(Math.abs(after.x-before.x)).toBeLessThanOrEqual(.12);
  expect(after).toMatchObject({modal:false,compare:null,actor:{choosing:false,solved:true,cue:false},flags:before.flags,coins:before.coins,collected:before.collected,light:before.light});
  expect(await netRaw(page)).toEqual(slotBefore);expect(await netWrites(page)).toBe(writesBefore);
  const end=await audit();expect(end).toMatchObject({keyboard:start.keyboard,synthetic:0});
  expect(end.trusted.pointerdown).toBeGreaterThanOrEqual((start.trusted.pointerdown??0)+6);
  await j.capture(info,'179-touch-reel-comparison-at-console-'+lang);
  await lower(j);const cue=await freshUp(j);expect(cue.actor).toMatchObject({solved:true,cue:true});
 }finally{await ctx.close();}
});

test('179: genuine older Chalk entrance, former f32 miss catch, fresh Down+Jump, Cut roof return and old Chalk observation unchanged',async({page},info)=>{
 const j=await oldChalk(page),before=await cutRead(page);
 expect(before).toMatchObject({room:chalk,f:11,...safe,...old,saveId:chalk});
 await fromChalk(j);const entry=await cutRead(page);
 expect(entry).toMatchObject({room:cut,f:3,...safe,...old,saveId:chalk,actor:idle,cutDoor:[false,false],future:[false,false],preview:null});expect(entry.gates).toContainEqual(echoCold);
 await j.capture(info,'179-real-Chalk-to-Cut-roof');
 await downRoof(j);await j.walk(positions.stations[1],.22);expect((await freshUp(j)).actor?.playing).toBe(1);await j.drive([],112);
 expect((await cutRead(page)).actor?.seen).toEqual([false,true,false]);
 await toChalk(j);expect((await cutRead(page))).toMatchObject({room:chalk,f:32,...safe,...old,flags:before.flags,saveId:chalk});
 await j.capture(info,'179-real-Cut-to-Chalk-safe-net');
 await chalkRetry(j,false);await j.walk(67.5,.22);await waitObserved(j);
 // Original chalk riddle still works after the new opening, and uses no new flag.
 await j.walk(71.5,.22);await chalkGap(j);
 await j.walk(81.5,.22);expect((await chalkUp(j)).actor?.solved).toBe(true);
 await j.walk(84.5,.22);expect((await chalkUp(j)).toast).toBe('The old outline: an empty frame above a low platform.');
 await j.capture(info,'179-old-Chalk-silent-board-and-contour-still-earned');
 await chalkGap(j,false);await j.walk(74.5,.22);await j.drive([],25);await j.stand(chalk,32);
 await j.through([D,J],cut,100);await j.drive([],25);await j.stand(cut,3);expect((await cutRead(page)).actor).toMatchObject(idle);
 await downRoof(j);await acrossDip(j,true);await toWaves(j);expect(await cutRead(page)).toMatchObject({room:waves,f:11,...safe,...old,waveProof:0,saveId:chalk});
 expect((await cutRead(page)).visits).toContain(waves);
 await j.boot();await j.drive([],20);expect(await cutRead(page)).toMatchObject({room:chalk,f:11,...safe,...old,flags:before.flags});
});

test('179/237: full-kit old Chalk roof stops on the old Cut corridor, fresh deliberate descent alone enters Echo, no-kit return settles on the corridor',async({page},info)=>{
 await watchNetWrites(page);
 // A normal old Chalk Continue with genuinely owned skills. No forged gate/receipt flags.
 const abilities=['double','light','hook'] as const;
 const j=await oldChalk(page,{abilities:[...abilities]}),h=continuousTrackKeys(j),c=echoControl(j,h);
 const before=await cutRead(page),raw=await netRaw(page),writes=await netWrites(page);
 expect(before).toMatchObject({room:chalk,saveId:chalk,abilities:[...abilities],...safe});
 expect(before.visits).not.toContain(ECHO_ROAD);
 expect(before.flags[ECHO_RECEIPT]).toBeUndefined();
 await fromChalk(j);
 expect(await cutRead(page)).toMatchObject({room:cut,f:3,abilities:[...abilities],...safe,actor:idle});
 await j.walk(positions.roof,.22);
 // First old roof tread, using the same physical move as downRoof.
 await j.drive([D,J],2);await j.drive([],25);await j.stand(cut,7);
 // The previous descent is deliberately held longer than the original helper:
 // it must not be mistaken for a fresh request to enter the new Gallery.
 await h([],3);await h([D,J],70);
 const held=await cutRead(page);expect(held).toMatchObject({room:cut,f:11,...safe,abilities:[...abilities],actor:idle});
 expect(held.visits).not.toContain(ECHO_ROAD);
 await h([D],30);expect(await cutRead(page)).toMatchObject({room:cut,f:11,...safe});
 await h([],20);
 const settled=await cutRead(page);expect(settled).toMatchObject({room:cut,f:11,...safe,actor:idle});
 expect(settled.gates).toContainEqual(expect.objectContaining({flag:'all:ab:light,ab:hook',x:73,y:16,w:4,h:1,closed:false,physical:false}));
 expect(settled.visits).not.toContain(ECHO_ROAD);await j.capture(info,'179-237-full-kit-held-old-descent-stays-corridor');
 // Both directions physically cross the new shaft on the old f11 corridor.
 for(const x of [positions.stations[1],positions.stations[2],positions.stations[1],positions.roof]){
  await j.walk(x,.22);await j.drive([],10);await j.stand(cut,11);
  const s=await cutRead(page);expect(s).toMatchObject({room:cut,f:11,...safe,actor:idle});expect(Math.abs(s.x-x)).toBeLessThan(.35);expect(s.visits).not.toContain(ECHO_ROAD);
 }
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 // Only these fresh deliberate inputs descend through f14 and the actual new e785.
 await c.oldLip();expect(await cutRead(page)).toMatchObject({room:cut,f:14,...safe});expect((await cutRead(page)).visits).not.toContain(ECHO_ROAD);
 await c.enter();expect(await echoRead(page)).toMatchObject({room:ECHO_ROAD,f:11,...safe,abilities:[...abilities],trial:{phase:'idle',earned:false}});expect((await echoRead(page)).flags[ECHO_RECEIPT]).toBeUndefined();
 await j.capture(info,'179-237-fresh-intentional-Gallery-crossing');
 // Only isolate the already lawfully entered player's kit, not a flag, location or proof.
 await page.evaluate(()=>{const p=(window as unknown as {__game:Game}).__game.scene as Play;p.save.abilities=[];});
 await c.leave();
 const returned=await cutRead(page);expect(returned).toMatchObject({room:cut,f:11,...safe,abilities:[],actor:idle});expect(returned.gates).toContainEqual(echoCold);expect(returned.flags[ECHO_RECEIPT]).toBeUndefined();
 for(const x of [positions.stations[1],positions.stations[2]]){await j.walk(x,.22);await j.drive([],10);await j.stand(cut,11);expect(await cutRead(page)).toMatchObject({room:cut,f:11,...safe,actor:idle});}
 expect(await netRaw(page)).toBe(raw);expect(await netWrites(page)).toBe(writes);
 await j.capture(info,'179-237-no-kit-return-old-corridor');
});

test('179: physical no-kit gates in explicit scratch negative fixture, cold Chalk old net and actual ordinary escape',async({browser,baseURL},info)=>{
 // A no-kit legal live archive cannot visit these rooms: use explicitly
 // disposable direct entry for local collision negatives, never as positive traversal evidence.
 for(const [room,x,y,gate,input] of [
  [waves,2,10,{x:0,y:6,w:1,h:5},[L]],
  [cut,147,10,{x:149,y:6,w:1,h:5},[R]],
  [cut,74,2,{x:73,y:0,w:4,h:1},[J]],
  [chalk,74,31,{x:73,y:33,w:4,h:1},[D,J]],
 ] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage();await coldPage(page,room,x,y);const initial=await cutRead(page);
   expect(initial).toMatchObject({room,abilities:[],...safe});expect(initial.gates).toEqual(expect.arrayContaining([expect.objectContaining({...gate,flag:'ab:double',closed:true})]));
   const stopped=await coldDrive(page,[...input],40);await coldDrive(page,[],30);
   const blocked=await cutRead(page);expect(stopped.room).toBe(room);expect(blocked).toMatchObject({room,abilities:[],...safe});
   expect(blocked.gates).toEqual(expect.arrayContaining([expect.objectContaining({...gate,flag:'ab:double',closed:true})]));
   if(room===chalk){
    expect(blocked.f).toBe(33);expect(blocked.chalkNet).toEqual([T.SOLID,...Array(4).fill(T.ONEWAY)]);
    await coldDrive(page,[J],33);await coldDrive(page,[],17);expect((await cutRead(page)).f).toBe(32);
    // Real ordinary jump rises three tiles onto the adjacent old east board.
    await page.keyboard.down(J);try{for(let i=0;i<24;i++){const dx=77.5-(await cutRead(page)).x;await coldDrive(page,Math.abs(dx)<.19?[]:[dx<0?L:R],1);}}finally{await page.keyboard.up(J);}for(let i=0;i<38;i++){const s=await cutRead(page),dx=77.5-s.x;if(s.ground&&s.f===29&&Math.abs(dx)<.35)break;await coldDrive(page,Math.abs(dx)<.19?[]:[dx<0?L:R],1);}await coldDrive(page,[],5);
    expect(await cutRead(page)).toMatchObject({room:chalk,f:29,...safe});
   }
   await coldCapture(page,info.outputPath('179-cold-'+room+'-'+x+'-'+y+'.png'));
  }finally{await ctx.close();}
 }
});

test('179: legal old Cut archives from each independent approach and invalid raw Double fallback',async({browser,baseURL},info)=>{
 for(const spec of [
  {label:'Waves-owned',from:'waves',kit:['double'],expected:cut},
  {label:'Chalk-owned',from:'chalk',kit:['double'],expected:cut},
  {label:'Raw-forged',from:'waves',kit:[],expected:hall},
 ] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldCut(page,spec.from,{abilities:[...spec.kit],flags:{'ab:double':1}});
   await j.drive([],25);const at=await cutRead(page);
   expect(at).toMatchObject({room:spec.expected,f:11,...safe,coins:56,collected:[keep,purse],abilities:[...spec.kit]});
   if(spec.expected===cut){expect(at.actor).toMatchObject(idle);expect(at.x).toBeCloseTo(135.5,1);}
   else{expect((await j.save()).saveId).toBe(hall);expect((await j.save()).room).toBe(hall);}
   await j.capture(info,'179-archive-'+spec.label);
  }finally{await ctx.close();}
 }
 // New reciprocal paths produce legal old save addresses without the older
 // approach's historical room. Both independent anchors must survive Continue.
 for(const room of [chalk,waves] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),visited=room===chalk?[hall,'x_stage',retake,waves,cut,chalk]:['k_root','x_drop',hall,frame,chalk,cut,waves];
   const j=await oldCut(page,'waves',{room,saveId:room,visited,bosses:room===chalk?['tigran']:[],abilities:['double']});
   await j.drive([],25);expect(await cutRead(page)).toMatchObject({room,f:11,...safe,...old,saveId:room});
   await j.capture(info,'179-independent-old-route-'+room);
  }finally{await ctx.close();}
 }

});

test('179: trusted touch starts recording, fresh two-jump rise to return roof, no keyboard during gesture',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);const j=await oldWaves(page);await fromWaves(j);await choosePosition(j,positions.stations[0]);
  const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),baseline=await read(),touch=new FannTouch(page,await ctx.newCDPSession(page));
  await touch.stick(0,-42);await touch.mask(BIT.up);await j.drive([],1);await touch.release(false,n=>j.drive([],n));
  expect((await cutRead(page)).actor?.playing).toBe(0);
  await j.drive([],112);expect((await cutRead(page)).actor?.seen).toEqual([true,false,false]);
  expect(await read()).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:1});
  await j.capture(info,'179-native-touch-actual-record-observed');
  await acrossDip(j,false);await j.walk(positions.roof,.22);await j.stand(cut,11);
  const second=await read();
  await touch.button('jump');await touch.mask(BIT.jump);await j.drive([],16);
  await touch.release(false,n=>j.drive([],n));await touch.button('jump');await touch.mask(BIT.jump);await j.drive([],1);
  expect((await cutRead(page)).double).toBe(false);
  await j.drive([],19);await touch.release(false,n=>j.drive([],n));await j.drive([],45);
  expect(await cutRead(page)).toMatchObject({room:cut,f:7,...safe});
  expect(await read()).toMatchObject({keyboard:second.keyboard,synthetic:0,maxActive:1});
  await j.capture(info,'179-native-touch-actual-Double-roof');
  await liftDouble(j,3);await j.through([J],chalk,70);await j.drive([],30);await j.stand(chalk,32);
 }finally{await ctx.close();}
});
