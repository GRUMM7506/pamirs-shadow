import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {oldHall,purse,keep} from './fixtures/under-frame-native';
import {straightUp} from './fixtures/measure-native';
import {oldRetake,oldRetakeNoDouble,wavesRead,waves,retake,stage,chalk,frame,hall,lower,lowerReturn,retakeToStage,
 retakeToWaves,wavesLower,wavesReturn,clapper,waveUntil,enterCombat,fightWaves,completed,dry,D,J} from './fixtures/under-waves-native';

test.use({serviceWorkers:'block'});test.setTimeout(600_000);
const old={coins:56,collected:[keep,purse],saveId:retake,abilities:['double']};

test('178: true old Retake Double-only reciprocal Waves and voluntary decline/cancel/physical retreat, no false award',async({page},info)=>{
 const j=await oldRetake(page),before=await wavesRead(page);
 expect(before).toMatchObject({room:retake,f:11,...dry,...old});expect(before.x).toBeCloseTo(98.5,1);
 await retakeToWaves(j);const entry=await wavesRead(page);
 expect(entry).toMatchObject({room:waves,f:3,...dry,...old,roof:Array(4).fill(T.EMPTY),cut:false,stops:0,proof:0,actor:{phase:'idle'}});
 expect(entry.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double',x:0,y:6,w:1,h:5,closed:false})]));expect(entry.visits).not.toContain('x_cut');await j.capture(info,'178-real-Retake-to-Waves-roof');
 await wavesLower(j);const idle=await wavesRead(page);
 expect(idle).toMatchObject({room:waves,f:31,...dry,actor:{phase:'idle',wave:[]},proof:0,locked:false});
 await j.drive([],100);expect((await wavesRead(page)).actor?.phase).toBe('idle');
 // Clapper needs a fresh intentional Up and cancels warning with a second press.
 expect((await clapper(j)).actor).toMatchObject({phase:'warning',round:0});
 await j.drive([],18);await j.capture(info,'178-real-voluntary-first-warning');
 expect((await clapper(j)).actor).toMatchObject({phase:'idle',wave:[]});
 expect((await wavesRead(page)).proof).toBe(0);
 expect((await clapper(j)).actor?.phase).toBe('warning');
 await waveUntil(j,s=>s.actor?.phase==='live');
 await enterCombat(j);
 await j.drive([J],1);
 const queued=await wavesRead(page);expect(queued.actor?.recordedJumps).toBe(1);expect(queued.actor?.wave.some(e=>!!e.pending)).toBe(true);
 expect(queued.actor!.wave[0]!.pending!.due-queued.actor!.clock).toBe(41);
 await j.capture(info,'178-real-jump-queues-delayed-shadow');
 const replay=await waveUntil(j,s=>!!s.actor?.wave.some(e=>e.motion==='replay'));
 expect(replay.actor?.wave.some(e=>e.replayed)).toBe(true);
 await j.capture(info,'178-real-delayed-shadow-repeats-native-jump');
 // Physical side retreat, not menu/teleport, retires the active wave.
 await j.walk(32.5,.22);await j.drive([],10);
 const retreated=await wavesRead(page);expect(retreated).toMatchObject({room:waves,actor:{phase:'idle',wave:[]},proof:0,locked:false,flags:before.flags,bosses:before.bosses,coins:56});
 expect(retreated.hp).toBeGreaterThan(0);
 await j.capture(info,'178-real-side-retreat-no-remaining-enemy');
 await wavesReturn(j);await j.capture(info,'178-real-Waves-to-Retake-return');
 await j.boot();await j.drive([],20);
 expect(await wavesRead(page)).toMatchObject({room:retake,f:11,...dry,...old,proof:0,flags:before.flags,bosses:before.bosses});
});

test('178: actual Normal three waves defeated by ordinary sword, final proof once, actual earned record appears in existing credits',async({page},info)=>{
 const j=await oldRetake(page),before=await wavesRead(page);
 await retakeToWaves(j);await wavesLower(j);expect((await clapper(j)).actor?.phase).toBe('warning');
 const result=await fightWaves(j);
 expect(result.kills).toHaveLength(6);expect(new Set(result.kills.map(k=>k.round))).toEqual(new Set([0,1,2]));
 expect(result.minHp).toBeGreaterThan(0);
 const won=await wavesRead(page);expect(won).toMatchObject({room:waves,proof:1,actor:{phase:'idle',wave:[]},coins:56,collected:[keep,purse],bosses:before.bosses,stops:0,locked:false});
 expect(won.flags).toEqual({...before.flags,'hint:charge':1,[completed]:1});expect(won.light).toBe(before.light);expect(won.visits).toContain(waves);
 const earned=await j.save();expect(earned.flags[completed]).toBe(1);expect(earned.visited).toContain(waves);
 await j.capture(info,'178-real-third-wave-victory-once');
 await wavesReturn(j);await j.boot();await j.drive([],20);expect((await wavesRead(page)).proof).toBe(1);
 await retakeToWaves(j);await wavesLower(j);
 // Revisit must never mint another reward or new progression.
 const repeat=await wavesRead(page);expect(repeat).toMatchObject({proof:1,coins:56,collected:[keep,purse],bosses:before.bosses});
 await j.capture(info,'178-earned-credit-revisit-no-second-reward');
 await wavesReturn(j);
 // The earned flag came from actual six kills above. A separate synthetic
 // valid finale branch fixture only checks its rendering inside existing credits.
 await creditCard(page,earned.flags[completed]!,earned.visited,true);
 await j.capture(info,'178-existing-final-credit-with-real-earned-viewer');
});

async function creditCard(page:Page,value:number,visited:string[],expected:boolean){
 await page.goto('/?world=expedition&room=h_throne&hd=1');
 await page.waitForFunction(()=>!!(window as unknown as {__game:Game}).__game);
 await page.evaluate(({value,visited,completed})=>{
  const p=(window as unknown as {__game:Game}).__game.scene as Play;
  if(p.slot!==-1)throw Error('Ending fixture must be disposable');
  p.save.ending='duty';p.save.flags['ending:duty']=1;p.save.flags.cleared=1;
  p.save.flags[completed]=value;p.save.visited=[...visited];p.replayPriceEnding();
 },{value,visited,completed});
 await page.waitForFunction(()=>{
  const g=(window as unknown as {__game:Game}).__game;
  if(g.scene?.id!=='Ending')g.update();return g.scene?.id==='Ending';
 },{},{timeout:18000});
 const state=await page.evaluate(()=>{
  const g=(window as unknown as {__game:Game}).__game;
  const e=g.scene as unknown as {id:string;t:number;text:string[][];spectatorCredit:boolean;variant:string};
  const target=e.text.length*280+120+6*160+80;
  while(e.t<target)g.update();g.render(1);
  return {spectator:e.spectatorCredit,variant:e.variant,t:e.t,target};
 });
 expect(state).toMatchObject({spectator:expected,variant:'duty',t:state.target});
}

test('178: forged Double on legal no-kit Retake from historic Stage cannot descend, genuine ordinary escape and roof return',async({page},info)=>{
 const j=await oldRetakeNoDouble(page,{flags:{'ab:double':'1' as unknown as number}}),before=await wavesRead(page);
 expect(before).toMatchObject({room:retake,f:11,...dry,abilities:[],coins:73,bosses:['tigran']});
 await lower(j);await j.walk(104.5,.22);await j.drive([D,J],38);await j.drive([],20);
 const blocked=await wavesRead(page);expect(blocked).toMatchObject({room:retake,f:50,...dry,coins:73});
 expect(blocked.visits).not.toContain(waves);
 expect(blocked.gates).toEqual(expect.arrayContaining([expect.objectContaining({flag:'ab:double',x:103,y:50,closed:true})]));
 await j.capture(info,'178-no-kit-cold-bottom-physical-gate');
 await j.drive([J],37);await j.drive([],20);await j.stand(retake,47);
 await lowerReturn(j);await retakeToStage(j);
 expect(await wavesRead(page)).toMatchObject({room:stage,f:15,...dry,coins:73,bosses:['tigran'],flags:before.flags});
});

test('178: actual death during a live show clears all threats and restores old Retake without proof',async({page},info)=>{
 const j=await oldRetake(page),before=await wavesRead(page);
 await retakeToWaves(j);await wavesLower(j);await clapper(j);await waveUntil(j,s=>s.actor?.phase==='live');
 await fightWaves(j,'defeat');
 const death=await wavesRead(page);
 expect(death).toMatchObject({room:waves,deaths:1,proof:0});expect(death.hp).toBeLessThanOrEqual(0);
 await j.capture(info,'178-real-death-from-native-wave');
 await waveUntil(j,s=>s.room===retake&&s.hp===5&&s.ground&&s.deathT===0&&s.respawnT===0,700,8);
 expect(await wavesRead(page)).toMatchObject({room:retake,f:11,proof:0,coins:before.coins-Math.floor(before.coins/2),collected:[keep,purse],flags:before.flags,saveId:retake});
 await j.boot();await j.drive([],20);expect(await wavesRead(page)).toMatchObject({room:retake,f:11,proof:0,coins:before.coins-Math.floor(before.coins/2),saveId:retake,deaths:1});
});

test('178: old valid Waves archive and malformed Double fallback, no counterfeit credits',async({browser,baseURL},info)=>{
 for(const [label,kit,expected] of [['valid',['double'],waves],['malformed-with-historic-stage',[],retake],['malformed-without-anchor',[],hall]] as const){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const p=await ctx.newPage(),j=await oldRetake(p,[...kit],{room:waves,saveId:waves,
    visited:[...oldHall.visited,frame,chalk,retake,waves],bosses:label==='malformed-with-historic-stage'?['tigran']:[],flags:{'ab:double':1}});
   await j.drive([],25);const at=await wavesRead(p);expect(at).toMatchObject({room:expected,f:11,...dry,proof:0,coins:56});
   expect(at.x).toBeCloseTo(expected===waves?40.5:expected===retake?98.5:20.5,1);await j.capture(info,'178-archive-'+label);
  }finally{await ctx.close();}
 }
 const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
 try{
  const p=await ctx.newPage();await p.addInitScript(()=>{let loop:{stop:()=>void};Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set(v){loop=v;v.stop();}});});
  await creditCard(p,1,[retake],false);
  await p.screenshot({path:info.outputPath('178-unvisited-forged-credit-absent.png')});
 }finally{await ctx.close();}
});

test('178: trusted actual touch clapper starts and cancels, no keyboard during gesture',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);
  const j=await oldRetake(page);await retakeToWaves(j);await wavesLower(j);
  const baseline=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),touch=new FannTouch(page,await ctx.newCDPSession(page));
  await touch.stick(0,-42);await touch.mask(BIT.up);await j.drive([],1);await touch.release(false,n=>j.drive([],n));
  expect((await wavesRead(page)).actor?.phase).toBe('warning');
  await touch.stick(0,-42);await touch.mask(BIT.up);await j.drive([],1);await touch.release(false,n=>j.drive([],n));
  expect((await wavesRead(page)).actor?.phase).toBe('idle');expect((await wavesRead(page)).proof).toBe(0);
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit)).toMatchObject({keyboard:baseline.keyboard,synthetic:0,maxActive:1});
  await j.capture(info,'178-native-touch-clapper-cancel');
  await j.walk(32.5,.22);for(const f of [29,26,23,20,17,14,11])await straightUp(j,waves,f);
  await j.walk(44.5,.22);await j.stand(waves,11);
  const second=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  await touch.button('jump');await touch.mask(BIT.jump);await j.drive([],16);
  await touch.release(false,n=>j.drive([],n));
  await touch.button('jump');await touch.mask(BIT.jump);await j.drive([],1);
  expect(await page.evaluate(()=>((window as unknown as {__game:Game}).__game.scene as Play).player.doubleAvail)).toBe(false);
  await j.drive([],19);await touch.release(false,n=>j.drive([],n));await j.drive([],45);
  expect(await wavesRead(page)).toMatchObject({room:waves,f:7,ground:true,hp:5});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit)).toMatchObject({keyboard:second.keyboard,synthetic:0,maxActive:1});
  await j.capture(info,'178-native-touch-true-Double-roof-rise');
 }finally{await ctx.close();}
});
