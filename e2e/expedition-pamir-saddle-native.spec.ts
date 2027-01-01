import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {healthy} from './fixtures/camp-native';
import {realKit} from './fixtures/shutter-native';
import {
  actualBasketRelease,bag,done,fightWave,healOnQuietDeck,initiateWatch,latchUpperRing,leaveSaddle,readSaddle,report,ring,saddle,saddleBoot,
  oldTurnNearSaddleRoof,saddleToChute,saddleToTurn,stageImpossibleGateNegative,stageLowerLantern,stageRingLaunch,thread,turn,turnToSaddle,vane,vaneToSaddle,
} from './fixtures/saddle-native';
import {D,J,R,U} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('Watch Saddle • actual Vane approach, discrete wolf and eagle waves, real Thread, one reward and open retreat',async({page},info)=>{
  test.setTimeout(160_000);
  const j=await saddleBoot(page,vane);
  await j.boot();
  await vaneToSaddle(page,j);
  const before=await readSaddle(page);
  expect(before).toMatchObject({room:saddle,phase:'idle',pack:[],gates:{saddleWest:{stone:false,bar:false}},...healthy});
  expect(before.flags[done]??0).toBe(0);
  expect(before.flags[bag]??0).toBe(0);
  await j.capture(info,'125-real-ungated-vane-entry-quiet-lower-lamp');
  const {wolves}=await initiateWatch(page,j);
  expect(wolves.toast).toMatch(/wolves|lower lantern/i);
  await j.drive([],75);
  expect(await readSaddle(page)).toMatchObject({dropCue:false,phase:'wolves',...healthy});
  await j.capture(info,'125-genuine-first-wave-no-locked-drop-cue');
  const afterWolves=await fightWave(page,j,'wolf');
  expect(afterWolves).toMatchObject({phase:'ring',coins:before.coins,writes:before.writes});
  expect(afterWolves.flags[done]??0).toBe(0);
  await j.capture(info,'125-clear-lower-fight-but-no-reward-yet');
  await healOnQuietDeck(page,j);
  // Grounded early Dash is not a real in-range upper ring capture.
  await j.walk(14.5,.24);
  await j.drive([U,thread],1);
  await j.drive([],20);
  expect(await readSaddle(page)).toMatchObject({phase:'ring',pack:[],coins:before.coins});
  const upper=await latchUpperRing(page,j);
  expect(upper.target).toEqual(ring);
  expect(upper.coins).toBe(before.coins);
  expect(upper.flags[done]??0).toBe(0);
  await j.capture(info,'125-real-upper-lantern-and-second-wave');
  await j.drive([R],14);
  await j.capture(info,'125-readable-second-wave-warning-at-the-mounted-upper-platform');
  const won=await fightWave(page,j,'eagle');
  expect(won).toMatchObject({coins:before.coins+20,flags:{[done]:1},writes:before.writes+1});
  expect(won.flags[bag]??0).toBe(0);
  await j.capture(info,'125-last-real-eagle-earns-exact-twenty');
  await healOnQuietDeck(page,j);
  const snapshot=await j.save();
  expect(snapshot).toMatchObject({flags:{[done]:1},coins:before.coins+20,saveId:before.checkpoint});
  const released=await actualBasketRelease(page,j);
  expect(released.coins).toBe(before.coins+20);
  await j.capture(info,'125-qualified-basket-release-is-separate-from-the-reward');
  await j.walk(14.5,.25);
  await j.drive([],95);
  expect(await readSaddle(page)).toMatchObject({dropCue:true,flags:{[bag]:1},room:saddle});
  await j.capture(info,'125-localized-hold-down-only-after-real-basket');
  await saddleToTurn(j);
  expect(await readSaddle(page)).toMatchObject({room:turn,feet:2,coins:before.coins+20,hp:released.hp,wet:false,air:600,deaths:0,cameraLocked:false});
  await j.capture(info,'125-real-turn-roof-arrival-after-the-earned-basket');
  await turnToSaddle(j);
  expect(await readSaddle(page)).toMatchObject({room:saddle,feet:28,flags:{[bag]:1,[done]:1},coins:before.coins+20,hp:released.hp,wet:false,air:600,deaths:0,cameraLocked:false});
  await leaveSaddle(j);
  expect((await readSaddle(page)).room).toBe(vane);
  await j.through([R],saddle,110);
  await j.drive([],18);
  await stageLowerLantern(j,false);
  await j.drive([U],1);
  await j.drive([],16);
  expect(await readSaddle(page)).toMatchObject({room:saddle,pack:[],coins:before.coins+20,flags:{[done]:1}});
  await j.boot();
  await vaneToSaddle(page,j);
  await stageLowerLantern(j);
  await j.drive([U],1);
  await j.drive([],18);
  expect(await readSaddle(page)).toMatchObject({room:saddle,phase:'idle',pack:[],coins:before.coins+20,flags:{[done]:1},...healthy});
});

test('Watch Saddle • open optional entry without report and real retreat mid-wave resets only temporary state',async({page},info)=>{
  const j=await saddleBoot(page,vane,{flags:{[report]:0}});
  await j.boot();
  await vaneToSaddle(page,j);
  const {before}=await initiateWatch(page,j);
  expect(before.flags[report]).toBe(0);
  await leaveSaddle(j);
  expect(await readSaddle(page)).toMatchObject({room:vane,pack:[],coins:before.coins});
  await j.through([R],saddle,110);
  await j.drive([],20);
  const reentered=await readSaddle(page);
  expect(reentered).toMatchObject({room:saddle,phase:'idle',pack:[],coins:before.coins,...healthy});
  expect(reentered.flags[done]??0).toBe(0);
  expect(reentered.flags[bag]??0).toBe(0);
  await j.capture(info,'125-escape-left-during-wolves-and-clean-reentry');
  await initiateWatch(page,j);
  await leaveSaddle(j);
});

test('Watch Saddle • stale numeric Thread cannot start waves even if old report is present',async({page})=>{
  const j=await saddleBoot(page,saddle,{abilities:realKit.filter(a=>a!=='hook'),flags:{[report]:1,'ab:hook':9}});
  await j.boot();
  const recovered=await readSaddle(page);
  expect(recovered.room).toBe('p_shrine');
  expect(recovered.abilities).not.toContain('hook');
  // The dormant historic Saddle checkpoint rightfully rejected this state.
  // Bound only the isolated negative against the real lower actor.
  await stageImpossibleGateNegative(page,saddle,14.5,28);
  await j.drive([],14);
  await stageLowerLantern(j);
  const before=await readSaddle(page);
  await j.drive([U],1);
  await j.drive([],18);
  const after=await readSaddle(page);
  expect(after).toMatchObject({room:saddle,phase:'idle',pack:[],coins:before.coins,writes:before.writes,...healthy});
  expect(after.abilities).not.toContain('hook');
  expect(after.flags[done]??0).toBe(0);
  await leaveSaddle(j);
});

test('Watch Saddle • actual trusted Tajik thumb starts and retreats across the permanently open west gate',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await saddleBoot(page,vane,{flags:{[report]:0}},'tg');
    await j.boot();
    await vaneToSaddle(page,j);
    await stageLowerLantern(j);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const audit0=await read(),before=await readSaddle(page);
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    await t.stick(0,-47);
    await t.mask(BIT.up);
    await advance(5);
    await t.release(false,advance);
    expect(await readSaddle(page)).toMatchObject({phase:'wolves',coins:before.coins,room:saddle});
    await j.capture(info,'125-trusted-667-tajik-lower-watch');
    await t.stick(-53,0);
    await t.mask(BIT.left);
    for(let i=0;i<24&&(await readSaddle(page)).room!==vane;i++)await advance(15);
    await t.release(false,advance);
    expect(await readSaddle(page)).toMatchObject({room:vane,pack:[],coins:before.coins});
    await t.stick(51,0);
    await t.mask(BIT.right);
    for(let i=0;i<20&&(await readSaddle(page)).room!==saddle;i++)await advance(10);
    await t.release(false,advance);
    expect(await readSaddle(page)).toMatchObject({room:saddle,phase:'idle',pack:[],coins:before.coins,...healthy});
    const audit=await read();
    expect(audit).toMatchObject({synthetic:0,maxActive:1,keyboard:audit0.keyboard});
    expect(audit.trusted.pointerdown??0).toBeGreaterThanOrEqual((audit0.trusted.pointerdown??0)+3);
  }finally{await ctx.close();}
});

for(const missing of [report,done,bag] as const){
  test('Watch Saddle • reciprocal Turn roof and lower hatch physically reject missing '+missing,async({page,browser,baseURL},info)=>{
    const initial={ [report]:1,[done]:1,[bag]:1,[missing]:0 };
    const j=await saddleBoot(page,saddle,{flags:initial});
    await j.boot();
    const start=await readSaddle(page);
    expect(start).toMatchObject({room:saddle,feet:28,flags:initial,...healthy});
    await saddleToChute(j);
    await j.drive([D,J],36);
    await j.drive([],20);
    expect(await readSaddle(page)).toMatchObject({room:saddle,coins:start.coins,gates:{saddleBottom:{stone:false,bar:true}},flags:initial,...healthy});
    await j.capture(info,'125-saddle-bottom-closed-without-'+missing.replace(':','-'));
    const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});
    try{
      const reverse=await ctx.newPage();
      const old=await saddleBoot(reverse,turn,{flags:initial});
      await old.boot();
      expect(await readSaddle(reverse)).toMatchObject({room:turn,feet:5,flags:initial,...healthy});
      await oldTurnNearSaddleRoof(reverse,old);
      await old.drive([J],60);
      await old.drive([],18);
      expect(await readSaddle(reverse)).toMatchObject({room:turn,coins:start.coins,gates:{turnTop:{stone:false,bar:true}},flags:initial,...healthy});
      await old.capture(info,'125-turn-roof-closed-without-'+missing.replace(':','-'));
    }finally{await ctx.close();}

  });
}

test('Watch Saddle • real wolf death returns to the old checkpoint and a fresh opt-in is possible',async({page},info)=>{
  test.setTimeout(95_000);
  const j=await saddleBoot(page,vane);
  await j.boot();
  await vaneToSaddle(page,j);
  const {before}=await initiateWatch(page,j);
  let previous=await readSaddle(page);
  let atLane=false;
  const loss=[];
  for(let i=0;i<180&&!previous.death;i++){
    expect(previous.pack.every(e=>e.kind==='wolf')).toBe(true);
    atLane ||= previous.x>=24;
    await j.drive(atLane?[]:[R],7);
    const now=await readSaddle(page);
    if(now.hp<previous.hp)loss.push(now.hp);
    previous=now;
  }
  expect(previous).toMatchObject({room:saddle,hp:0,deaths:1,coins:21,dropped:{room:saddle,amount:20}});
  expect(loss).toEqual([4,3,2,1,0]);
  expect(previous.flags[done]??0).toBe(0);
  expect(previous.flags[bag]??0).toBe(0);
  await j.drive([],190);
  expect(await readSaddle(page)).toMatchObject({room:vane,hp:5,deaths:1,phase:null,pack:[],coins:21});
  await j.capture(info,'125-native-wolf-loss-returns-to-real-prior-vane-checkpoint');
  await vaneToSaddle(page,j,1);
  await j.walk(14.5,.25);
  const renewed=await readSaddle(page);
  expect(renewed).toMatchObject({room:saddle,phase:'idle',pack:[],deaths:1,hp:5,coins:21,checkpoint:before.checkpoint});
  await j.drive([U],1);
  await j.drive([],12);
  expect(await readSaddle(page)).toMatchObject({room:saddle,phase:'wolves',deaths:1,coins:21});
});

test('Watch Saddle • trusted two thumbs genuinely pull the upper ring after the real wolves',async({browser,baseURL},info)=>{
  test.setTimeout(135_000);
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await saddleBoot(page,vane,{},'tg');
    await j.boot();
    await vaneToSaddle(page,j);
    await initiateWatch(page,j);
    await fightWave(page,j,'wolf');
    await healOnQuietDeck(page,j);
    await stageRingLaunch(j);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const audit0=await read(),before=await readSaddle(page);
    expect(before).toMatchObject({phase:'ring',pack:[],coins:41});
    const t=new FannTouch(page,await ctx.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    await t.stick(34,-39);
    await t.button('dash',1);
    await t.mask(BIT.up|BIT.dash);
    await advance(1);
    const realPull=await readSaddle(page);
    expect(realPull).toMatchObject({mode:'hook',target:ring,phase:'ring'});
    for(let i=0;i<35&&(await readSaddle(page)).phase!=='eagles';i++)await advance(2);
    await t.release(false,advance);
    expect(await readSaddle(page)).toMatchObject({room:saddle,phase:'eagles',coins:before.coins});
    await j.drive([],12);
    await j.capture(info,'125-trusted-two-thumb-actual-upper-ring-and-live-berkuts');
    const audit=await read();
    expect(audit).toMatchObject({synthetic:0,maxActive:2,keyboard:audit0.keyboard});
    expect(audit.trusted.pointerdown??0).toBeGreaterThanOrEqual((audit0.trusted.pointerdown??0)+2);
  }finally{await ctx.close();}
});
