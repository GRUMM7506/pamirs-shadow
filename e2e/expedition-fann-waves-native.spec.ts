import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {raw,airHudPixels} from './fixtures/fann-sump-native';
import {wavesRead,waves,chain,bucket,bellows,drain,siphon,sump,oldBucket,oldSump,oldChain,kit,dry,original,oldBosses,oldFlags,L,R,D,U,J,
 fromChain,toChain,fromSump,toSump,downChain,upChain,fromBucket,toBucket,bucketRightBank,fresh,capture,until,isolateNone,hopToward,oldBankToSumpCollar,sumpCollarToOldBank,arenaDown,arenaUp,control,engraving,stamp,fightNative,type Stroke} from './fixtures/fann-waves-native';
quietPassages();

test.use({serviceWorkers:'block',launchOptions:{args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}});
test.setTimeout(600_000);
const initial={phase:'idle',round:0,wave:[],engravingVisible:false,floorPhase:'solid',platformActive:true};
const abortText='Отбой. Настил вернулся, бой прекращён.';
const doneText='На лампе проступила гравировка. Она возвращается к цепи.';
const readText='«Вахта окончена, когда вернулся последний». Эту лампу оставили за теми, кто задерживался, проверяя пустые штольни.';
const rootBucket=['l_cave','r_sogd_names',drain,siphon,bellows,bucket,chain];
const rootSump=['l_cave','r_sogd_names',drain,siphon,bellows,sump];

test('185: legal old Chain Continue, real dry reciprocal transit both pairs without accepting challenge or reward',async({page},info)=>{
 const j=await oldChain(page),start=await wavesRead(page),storage=await raw(page);
 expect(start).toMatchObject({room:chain,f:11,...dry,...original,abilities:[...kit],bosses:oldBosses,saveId:chain,lighting:false});
 await downChain(j);await fromChain(j);
 const entered=await wavesRead(page,0,true);
 expect(entered).toMatchObject({room:waves,f:11,...dry,...original,shape:'111/100',actor:initial,stops:0,west:Array(5).fill(T.EMPTY),east:Array(5).fill(T.EMPTY),locked:false,boss:false});
 await capture(j,info,'185-real-Chain-to-Waves-dry-entry-minimum-light',16);
 await toSump(j);const atSump=await wavesRead(page,0,true);
 expect(atSump).toMatchObject({room:sump,f:11,...dry,...original,west:Array(5).fill(T.EMPTY),sumpRoof:Array(4).fill(T.WATER)});
 await capture(j,info,'185-real-Waves-to-Sump-dry-west-collar',16);
 await fromSump(j);expect(await wavesRead(page)).toMatchObject({room:waves,f:11,...dry,actor:initial});
 await toChain(j);await upChain(j);
 expect(await wavesRead(page)).toMatchObject({room:chain,f:11,...dry,...original,flags:start.flags,abilities:start.abilities,bosses:start.bosses,amulets:start.amulets,light:start.light,saveId:chain});
 expect(await raw(page)).toBe(storage);await capture(j,info,'185-real-return-to-old-Chain-top',12);
});

test('185: legal old Chain Continue then isolated no-kit live dry shoulder, both ungated reciprocal pairs and no old Swim grant',async({page},info)=>{
 const j=await oldChain(page),storage=await raw(page);await isolateNone(page);await j.drive([],3);
 const start=await wavesRead(page);expect(start).toMatchObject({room:chain,f:11,...dry,abilities:[],bosses:['nahang','bronze']});
 const oldGate={flag:'ab:swim',x:13,y:0,w:4,h:1,closed:true,physical:true};
 await downChain(j);await fromChain(j);expect(await wavesRead(page)).toMatchObject({room:waves,f:11,...dry,abilities:[],actor:initial});
 await toSump(j);expect(await wavesRead(page)).toMatchObject({room:sump,f:11,...dry,abilities:[]});
 expect((await wavesRead(page)).gates).toEqual(expect.arrayContaining([expect.objectContaining(oldGate)]));
 // On the actual dry shoulder, a flat walk cannot fall into the old wet pool.
 await j.drive([R],70);await j.drive([],15);
 expect(await wavesRead(page)).toMatchObject({room:sump,f:11,...dry,abilities:[]});
 await capture(j,info,'185-no-kit-Sump-dry-raised-lip-retreat');
 await j.walk(4.5,.22);await hopToward(page,j,sump,6.5,8);await j.drive([],60);await j.stand(sump,8);
 await j.walk(3.5,.22);await j.drive([],18);await j.stand(sump,11);
 await fromSump(j);await toChain(j);
 expect(await wavesRead(page)).toMatchObject({room:chain,f:62,...dry,...original,abilities:[],flags:start.flags,bosses:start.bosses});
 await capture(j,info,'185-real-no-kit-Chain-return-collar');
 await upChain(j);expect(await wavesRead(page)).toMatchObject({room:chain,f:11,...dry,abilities:[]});
 expect(await raw(page)).toBe(storage);
});

test('185: lawful old Sump title dry bank through actual wet basin to new dry lip and reciprocal old-bank return',async({page},info)=>{
 const j=await oldSump(page),storage=await raw(page),before=await wavesRead(page);
 expect(before).toMatchObject({room:sump,f:11,...dry,...original,saveId:sump});
 await oldBankToSumpCollar(j);await capture(j,info,'185-real-old-Sump-basin-to-raised-dry-lip');
 await fromSump(j);expect(await wavesRead(page)).toMatchObject({room:waves,f:11,...dry,actor:initial});
 await toSump(j);await sumpCollarToOldBank(j,async stage=>{const p=await airHudPixels(page);if(stage==='low'){expect(p.air).toBeGreaterThan(0);expect(p.air).toBeLessThanOrEqual(60);expect(p.red).toBeGreaterThan(8);}else expect(p.air).toBe(600);await capture(j,info,'185-actual-old-air-bell-from-new-collar-'+stage);});
 expect(await wavesRead(page)).toMatchObject({room:sump,f:11,...dry,...original,flags:before.flags,bosses:before.bosses,abilities:before.abilities,light:before.light,saveId:sump});
 expect(await raw(page)).toBe(storage);await capture(j,info,'185-real-new-shoulder-wet-basin-old-bank-return');
});

test('185: both live ungated pairs at actual owned Dash speed in reciprocal directions',async({page},info)=>{
 const j=await oldChain(page),storage=await raw(page);
 await downChain(j);await fromChain(j,true);
 expect(await wavesRead(page)).toMatchObject({room:waves,f:11,...dry,actor:initial});
 await toSump(j,true);await capture(j,info,'185-actual-fast-Waves-Sump-seam');
 await fromSump(j,true);expect(await wavesRead(page)).toMatchObject({room:waves,f:11,...dry,actor:initial});
 await toChain(j,true);await capture(j,info,'185-actual-fast-Waves-Chain-seam');
 expect(await wavesRead(page)).toMatchObject({room:chain,f:62,...dry,...original,abilities:[...kit]});
 expect(await raw(page)).toBe(storage);
});

test('185: legal distinct Bucket/Chain and Bellows/Sump roots, no cyclic forged archive',async({browser,baseURL},info)=>{
 for(const spec of [
  {label:'Bucket-root',room:waves,abilities:[...kit],bosses:oldBosses,visited:[...rootBucket,waves],saveId:waves,wanted:waves},
  {label:'Sump-root',room:waves,abilities:[...kit],bosses:oldBosses,visited:[...rootSump,waves],saveId:waves,wanted:waves},
  {label:'alternate-Chain',room:chain,abilities:[...kit],bosses:oldBosses,visited:[...rootSump,waves,chain],saveId:chain,wanted:chain},
  {label:'alternate-Sump',room:sump,abilities:[...kit],bosses:oldBosses,visited:[...rootBucket,waves,sump],saveId:sump,wanted:sump},
  {label:'no-independent-root',room:waves,abilities:[...kit],bosses:oldBosses,visited:['l_cave',chain,sump,waves],saveId:'l_cave',wanted:'l_cave'},
  {label:'no-old-Dark',room:waves,abilities:[...kit],bosses:['nahang','bronze'],visited:[...rootBucket,waves,sump],saveId:'l_cave',wanted:'l_cave'},
  {label:'string-stamp',room:waves,abilities:[...kit],bosses:oldBosses,visited:[...rootBucket,waves],saveId:waves,wanted:waves},
  {label:'forged-unvisited-stamp',room:waves,abilities:[...kit],bosses:oldBosses,visited:rootBucket,saveId:'l_cave',wanted:'l_cave'},
 ]){
  const ctx=await browser.newContext({baseURL,viewport:{width:960,height:540},serviceWorkers:'block'});
  try{
   const page=await ctx.newPage(),j=await oldChain(page,{room:spec.room,saveId:spec.saveId,abilities:[...spec.abilities],bosses:spec.bosses,visited:spec.visited,flags:{...oldFlags,...(spec.label==='string-stamp'?{[stamp]:'1' as unknown as number}:spec.label==='forged-unvisited-stamp'?{[stamp]:1}:{})}});
   await j.drive([],25);const s=await wavesRead(page);
   expect(s).toMatchObject({room:spec.wanted,...dry,...original,abilities:[...spec.abilities],bosses:spec.bosses});
   expect(await j.save()).toMatchObject({room:spec.wanted,saveId:spec.wanted,...original});
   if(spec.wanted===waves)expect(s).toMatchObject({f:11,actor:initial,stops:0});
   if(spec.label==='string-stamp'){await arenaDown(j);await j.walk(engraving,.22);await j.drive([],10);const closed=await fresh(j,[U]);expect(closed.actor?.engravingVisible).toBe(false);expect(closed.toast).not.toBe(readText);}
   await capture(j,info,'185-archive-'+spec.label);
  }finally{await ctx.close();}
 }
});

test('185: optional start and decline, moving lamp, actual solid-warning-open floor miss and ordinary retry, real cancellation',async({page},info)=>{
 const j=await oldChain(page),before=await wavesRead(page),storage=await raw(page);
 await downChain(j);await fromChain(j);await arenaDown(j);
 const at=await wavesRead(page);expect(at).toMatchObject({room:waves,f:29,...dry,actor:initial,proof:0,locked:false,boss:false});
 await capture(j,info,'185-real-safe-grounded-cancel-chain',16);
 // Wrong mount has no reward or encounter. Walking past the actor is a decline.
 await j.walk(engraving,.22);await j.drive([],10);const closed=await fresh(j,[U]);
 expect(closed.actor).toMatchObject(initial);expect(closed.proof).toBe(0);expect(closed.toast).not.toBe(readText);
 await j.walk(control,.22);await j.drive([],10);const warning=await fresh(j,[U],15,0);
 expect(warning.actor).toMatchObject({phase:'warning',round:0,wave:[],floorPhase:'solid',platformActive:true});
 expect(warning.actor!.lampX).toBeGreaterThan(at.actor!.lampX);
 await capture(j,info,'185-actual-moving-lamp-warning-at-safe-chain');
 const retired=await fresh(j,[U]);expect(retired.actor).toMatchObject(initial);expect(retired.toast).toBe(abortText);
 expect(retired.proof).toBe(0);
 await until(j,[],s=>s.actor?.lampDocked===true,130);expect(await raw(page)).toBe(storage);
 // One genuine warning/lunge is shown and avoided, not a sprite-only animation.
 await fresh(j,[U]);await until(j,[],s=>s.actor?.phase==='live',120);
 await j.walk(10.2,.22);await until(j,[],s=>s.actor?.wave.some(e=>e.motion==='tell')===true,70);
 await capture(j,info,'185-real-foe-readable-tell');
 await until(j,[],s=>s.actor?.wave.some(e=>e.motion==='tell'&&(e.timer??99)<=2)===true,40);
 await page.keyboard.down(J);
 try{await j.drive([],4);const lunge=await wavesRead(page);expect(lunge.actor?.wave.some(e=>e.motion==='lunge')).toBe(true);expect(lunge.ground).toBe(false);await capture(j,info,'185-real-live-lunge-ordinary-jump-avoidance');await j.drive([L],24);}
 finally{await page.keyboard.up(J);}
 await j.drive([],25);
 if((await wavesRead(page)).f===26){await j.walk(4.5,.22);await j.drive([D,J],2);await j.drive([],36);await j.stand(waves,29);}
 await j.walk(control,.22);await j.drive([],10);await j.stand(waves,29);
 expect((await fresh(j,[U])).actor).toMatchObject(initial);
 await until(j,[],s=>s.actor?.lampDocked===true,130);
 // A deliberate real start, crossing before the first live lunge.
 await fresh(j,[U]);await until(j,[R],s=>s.x>=15.3,120);await j.drive([],10);
 const early=await wavesRead(page);expect(early).toMatchObject({room:waves,f:29,...dry,actor:{phase:'live',floorPhase:'solid',platformActive:true},proof:0});
 await capture(j,info,'185-real-early-solid-board-landing');
 const fade=await until(j,[],s=>s.actor?.floorPhase==='warning',120);
 expect(fade).toMatchObject({room:waves,f:29,...dry,actor:{phase:'live',platformActive:true}});
 await capture(j,info,'185-actual-fading-board-warning-before-hole');
 const miss=await until(j,[],s=>s.f===32&&s.ground&&s.actor?.floorPhase==='open',100);
 expect(miss).toMatchObject({room:waves,f:32,...dry,actor:{phase:'live',platformActive:false},proof:0});
 await capture(j,info,'185-actual-open-floor-safe-hard-f32-catch');
 await until(j,[L,J],s=>s.x<=6.6,150);await j.drive([],10);await j.walk(control,.22);await j.drive([],10);await j.stand(waves,29);
 const aborted=await fresh(j,[U]);expect(aborted.actor).toMatchObject(initial);expect(aborted.toast).toBe(abortText);expect(aborted.proof).toBe(0);
 await until(j,[],s=>s.actor?.lampDocked===true,130);
 expect(await wavesRead(page)).toMatchObject({room:waves,f:29,...dry,...original,flags:before.flags,light:before.light,locked:false,boss:false});
 expect(await raw(page)).toBe(storage);await capture(j,info,'185-real-recovery-and-restored-board');
 await arenaUp(j);await toChain(j);await fromChain(j);expect((await wavesRead(page)).actor).toMatchObject(initial);
});

test('185: genuine Normal sword two live waves, once-only earned engraving, actual return and re-opened read',async({page},info)=>{
 const j=await oldBucket(page),before=await wavesRead(page),storage=await raw(page);
 await fromBucket(j);await downChain(j);await fromChain(j);await arenaDown(j);
 await fresh(j,[U]);await until(j,[],s=>s.actor?.phase==='live',120);
 const first=await wavesRead(page);expect(first.actor?.wave).toHaveLength(2);expect(first.proof).toBe(0);
 await capture(j,info,'185-real-first-live-wave-minimum-light');
 const battle=await fightNative(j);expect(battle.deaths).toBe(0);expect(battle.minHp).toBe(5);
 expect(battle.killed.map(k=>k.round).sort()).toEqual([0,0,1,1,1]);
 const won=await wavesRead(page);
 expect(won).toMatchObject({room:waves,proof:1,actor:{phase:'won',wave:[],floorPhase:'solid',platformActive:true},coins:before.coins,collected:before.collected,abilities:before.abilities,bosses:before.bosses,heartShards:before.heartShards,light:before.light,toast:doneText});
 expect(won.flags).toEqual({...before.flags,[stamp]:1});
 expect(await raw(page)).not.toBe(storage);
 const save1=await raw(page);expect(JSON.parse(save1!).flags[stamp]).toBe(1);
 await until(j,[],s=>s.actor?.lampDocked===true,150);
 // The last enemy may die on the opposite bank; cross the restored bridge to read.
 await j.walk(engraving,.22);await j.drive([],10);
 expect((await wavesRead(page)).actor?.engravingVisible).toBe(true);
 expect((await fresh(j,[U])).toast).toBe(readText);
 await capture(j,info,'185-actual-won-docked-engraving-name',16);
 expect(await raw(page)).toBe(save1);
 await fresh(j,[U],20);expect((await wavesRead(page)).toast).toBe(readText);expect(await raw(page)).toBe(save1);
 await arenaUp(j);await toChain(j);await upChain(j);await toBucket(j);await bucketRightBank(j);
 expect(await raw(page)).toBe(save1);
 await j.boot();await j.drive([],25);
 const resumed=await wavesRead(page);expect(resumed).toMatchObject({room:bucket,f:113,proof:1,...original});
 await fromBucket(j);await downChain(j);await fromChain(j);await arenaDown(j);await j.walk(engraving,.22);await j.drive([],10);
 expect((await fresh(j,[U])).toast).toBe(readText);await capture(j,info,'185-actual-earned-idle-after-reload');
 expect(await raw(page)).toBe(save1);
 await j.walk(control,.22);await j.drive([],10);await fresh(j,[U]);await until(j,[],s=>s.actor?.phase==='live',120);
 const repeat=await fightNative(j);expect(repeat.killed).toHaveLength(5);expect(repeat.deaths).toBe(0);
 expect(await raw(page)).toBe(save1);expect((await wavesRead(page)).proof).toBe(1);
});

test('185: real last lethal LightBolt pending during hitstop, fresh chain cancel wins before receiving engraving',async({page},info)=>{
 // This diagnostic explicitly owns Light; the normal sword victory test uses no cast.
 const j=await oldChain(page,{abilities:[...kit,'light']}),before=await wavesRead(page),storage=await raw(page);
 await downChain(j);await fromChain(j);await arenaDown(j);await fresh(j,[U]);await until(j,[],s=>s.actor?.phase==='live',120);
 const partial=await fightNative(j,'last');expect(partial.killed).toHaveLength(4);expect(partial.deaths).toBe(0);
 const active=await wavesRead(page),last=active.actor!.wave.filter(e=>!e.dead);
 expect(last).toHaveLength(1);expect(last[0]!.hp).toBeGreaterThan(0);expect(last[0]!.hp).toBeLessThanOrEqual(2);
 await j.walk(control,.22);await j.drive([],10);await j.stand(waves,29);await j.drive([R],1);await j.drive([],10);
 const ready=await wavesRead(page);expect(ready.facing).toBe(1);expect(Math.abs(ready.x-control)).toBeLessThan(.8);expect(ready.light).toBeGreaterThanOrEqual(1);
 await j.drive(['KeyF'],1);expect((await wavesRead(page)).bolts).toBeGreaterThan(0);
 let pending=await wavesRead(page);
 for(let i=0;i<50&&!pending.actor?.wave.every(e=>e.dead&&e.defeated);i++){await j.drive([],1);pending=await wavesRead(page);}
 expect(pending.actor?.phase).toBe('live');expect(pending.actor?.round).toBe(1);
 expect(pending.actor?.wave.every(e=>e.dead&&e.defeated&&e.hp<=0)).toBe(true);
 expect(pending.hitstop).toBeGreaterThan(0);expect(pending.proof).toBe(0);
 await capture(j,info,'185-real-final-lethal-bolt-pending-hitstop');
 // Fresh real Up is issued before hitstop resolves; it must survive the pause.
 await j.drive([U],1);await j.drive([],30);
 const result=await wavesRead(page);expect(result).toMatchObject({room:waves,f:29,...dry,actor:initial,proof:0,toast:abortText,coins:before.coins,collected:before.collected,flags:before.flags,bosses:before.bosses,abilities:before.abilities});
 expect(result.light).toBeCloseTo(before.light-1,6);expect(await raw(page)).toBe(storage);
 await capture(j,info,'185-real-cancel-before-award-after-hitstop');
});

test('185: real defeat and walking retreat/reload clear unfinished waves and cannot mint engraving',async({page},info)=>{
 const j=await oldChain(page),storage=await raw(page);
 await downChain(j);await fromChain(j);await arenaDown(j);
 await fresh(j,[U]);await until(j,[],s=>s.actor?.phase==='live',120);
 await arenaUp(j);expect((await wavesRead(page)).actor).toMatchObject(initial);
 await toChain(j);await fromChain(j);await arenaDown(j);
 expect((await wavesRead(page)).proof).toBe(0);await fresh(j,[U]);await until(j,[],s=>s.actor?.phase==='live',120);
 await j.boot();await j.drive([],25);expect(await wavesRead(page)).toMatchObject({room:chain,f:11,proof:0,...original});
 expect(await raw(page)).toBe(storage);
 await downChain(j);await fromChain(j);await arenaDown(j);await fresh(j,[U]);await until(j,[],s=>s.actor?.phase==='live',120);
 const lost=await fightNative(j,'defeat');expect(lost.minHp).toBe(0);expect(lost.killed).toHaveLength(0);
 await until(j,[],s=>s.hp===5&&s.deathT===0&&s.respawnT===0,800);
 const respawn=await wavesRead(page);expect(respawn).toMatchObject({room:chain,proof:0,hp:5,deaths:1,...original,coins:original.coins-Math.floor(original.coins/2)});
 await capture(j,info,'185-real-death-no-engraving-respawn-old-Chain');
 // Reuse the actual route with the correct existing post-death counter; never reset it.
 const afterDeath={...j,
  stand:async(room:string,bottom:number)=>{const s=await j.state();expect(s).toMatchObject({room,bottom,grounded:true,wet:false,air:600,hp:5,deaths:1});return s;},
  through:async(keys:string[],to:string,frames=180)=>{const air=await j.drive(keys,frames,to);const s=await j.state();expect(s).toMatchObject({room:to,deaths:1,hp:5});expect(air).toBeGreaterThan(0);return s;}
 };
 await downChain(afterDeath);await fromChain(afterDeath);expect(await wavesRead(page)).toMatchObject({room:waves,actor:initial,proof:0,deaths:1,hp:5});
});

test('185: trusted rotated touch transit, voluntary start/cancel, actual fading board catch/retry and earned read',async({browser,baseURL},info)=>{
 const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();await auditTouches(page);const j=await oldChain(page);
  const touch=new FannTouch(page,await ctx.newCDPSession(page)),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  let held=0;
  const stroke:Stroke=async(keys,n)=>{
   const x=keys.includes(L)?-42:keys.includes(R)?42:0,y=keys.includes(U)?-42:keys.includes(D)?42:0;
   const bits=(x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(keys.includes(J)?BIT.jump:0);
   if(bits!==held){if(held)await touch.releaseAtNextFrame();await page.waitForFunction(()=> (window as unknown as FannWindow).__game.input.touchMask===0);
    if(x||y)await touch.stick(x,y);if(keys.includes(J))await touch.button('jump');if(bits)await touch.mask(bits);held=bits;}
   await j.drive([],n);
  };
  await downChain(j);await j.walk(56.5,.22);await j.stand(chain,62);let base=await audit();
  await until(j,[R],s=>s.room===waves,100,stroke);await stroke([],25);await j.stand(waves,11);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:1});
  // Decline by following the real upper passage, then return to the arena throat.
  await j.walk(4.5,.22);await j.stand(waves,11);
  await arenaDown(j,stroke);expect((await wavesRead(page)).actor).toMatchObject(initial);
  base=await audit();
  await stroke([U],1);await stroke([],4);expect((await wavesRead(page)).actor?.phase).toBe('warning');
  await stroke([U],1);await stroke([],4);expect((await wavesRead(page)).actor).toMatchObject(initial);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await capture(j,info,'185-portrait-real-cancel-chain');
  await stroke([U],1);await stroke([],2);
  // Advance over the true board during warning; actual touch performs the fall and two-thumb retry.
  base=await audit();
  await until(j,[R],s=>s.x>=15.3,120,stroke);await stroke([],10);
  const early=await wavesRead(page);expect(early).toMatchObject({room:waves,f:29,...dry,actor:{floorPhase:'solid',platformActive:true}});
  await until(j,[],s=>s.actor?.floorPhase==='warning',120,stroke);await capture(j,info,'185-portrait-actual-floor-warning');
  await until(j,[],s=>s.f===32&&s.ground&&s.actor?.floorPhase==='open',100,stroke);
  await capture(j,info,'185-portrait-actual-open-floor-catch');
  await until(j,[L,J],s=>s.x<=6.6,150,stroke);await stroke([],10);await j.stand(waves,29);
  await stroke([U],1);await stroke([],8);expect((await wavesRead(page)).actor).toMatchObject(initial);
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  await j.walk(control,.22);await j.drive([],12);
  await fresh(j,[U]);await until(j,[],s=>s.actor?.phase==='live',120);
  expect((await fightNative(j)).killed).toHaveLength(5);
  await until(j,[],s=>s.actor?.lampDocked===true,150);
  await j.walk(engraving,.22);await j.drive([],12);base=await audit();
  await stroke([U],1);await stroke([],4);
  expect((await wavesRead(page))).toMatchObject({proof:1,toast:readText,actor:{engravingVisible:true}});
  expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
  expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
  await capture(j,info,'185-portrait-real-earned-engraving-no-overlap',16);
  await arenaUp(j);await toChain(j);expect(await wavesRead(page)).toMatchObject({room:chain,f:62,proof:1,...original});
 }finally{await ctx.close();}
});
