import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {Loop} from '../src/engine/loop';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {acrossHallToStage,approachChallenge,advanceOvertimeDialogue,breatheDuringCurtain,earnedHp,earnedStage,enterAtRealCombatTempo,enterStage,goBackToHallBed,hall,hallReceipts,heard,normalStage,
  restAtBed,returnHall,stage,stageBoot,stageRead,stageUntil,standFromBed,startChallenge,win} from './fixtures/under-stage-native';
import {playNativeStage} from './fixtures/under-stage-fight';
import {stageToRetake,retakeToStage,downRoof,retakeRead,retake} from './fixtures/under-retake-native';
import {L,R,U} from './fixtures/well-native';

test.use({serviceWorkers:'block'});
const open=Array(5).fill(T.EMPTY);
type W=Window&{__game:Game;__loop:Loop};

test('140: реальный путь Недописанный зал→Сцена→Зал без способностей, вызов можно не принять',async({page},info)=>{
  test.setTimeout(360000);
  const j=await stageBoot(page);
  await restAtBed(j);await standFromBed(j);
  expect(await stageRead(page)).toMatchObject({room:hall,feet:11,...normalStage,hallEast:open,checkpoint:hall,abilities:[]});
  await enterStage(j);
  const first=await stageRead(page,true);
  expect(first).toMatchObject({room:stage,feet:11,...normalStage,stageWest:open,active:false,realLocked:false,checkpoint:hall,
    flashes:false,canvasW:480,adj:null,coins:0,futureStone:false,retakeAperture:Array(4).fill(T.EMPTY),retakeGate:true,retakeCurtain:true,future:false,victory:0,heard:0,collected:hallReceipts.collected});
  await j.walk(12.5,.22);
  await j.capture(info,'140-real-d397-first-quiet-Stage-arrival-1x-flashes-off');
  // Up in the waiting area must not accidentally commit the encounter.
  await j.walk(27.5,.22);await j.drive([U],1);await j.drive([],120);
  expect(await stageRead(page,true)).toMatchObject({room:stage,feet:15,...normalStage,active:false,realLocked:false,victory:0});
  await approachChallenge(j);
  await j.drive([],180);
  expect(await stageRead(page,true)).toMatchObject({room:stage,feet:15,...normalStage,active:false,realLocked:false,victory:0});
  await j.capture(info,'140-voluntary-challenge-pad-stays-idle-without-Up');
  expect(await returnHall(j)).toMatchObject({room:hall,feet:11,...normalStage,coins:0,victory:0,heard:0,checkpoint:hall});
  await goBackToHallBed(j);
  expect(await stageRead(page,true)).toMatchObject({room:hall,feet:11,...normalStage,deaths:0,victory:0,heard:0});
  await j.capture(info,'140-declined-and-returned-to-the-real-Hall-samovar');
});

test('140: обычная Сцена без способностей — настоящий затвор, поражение и возврат к самовару',async({page},info)=>{
  test.setTimeout(120000);
  const j=await stageBoot(page);
  await restAtBed(j);await standFromBed(j);
  await enterStage(j);
  const locked=await startChallenge(j);
  expect(locked).toMatchObject({room:stage,checkpoint:hall,realLocked:true,active:true,boss:{awake:true},victory:0,coins:0});
  expect(locked.gates.some(([x])=>x===29)).toBe(true);
  await j.drive([L],60);
  const closed=await stageRead(page,true);
  expect(closed).toMatchObject({room:stage,feet:15,...normalStage,realLocked:true,victory:0});
  expect(closed.x).toBeGreaterThanOrEqual(30.3);
  expect(closed.x).toBeLessThan(30.6);
  await j.capture(info,'140-actual-shutter-holds-the-ordinary-left-input');
  const loss=await playNativeStage(page,'await-lethal-attack',3600);
  console.log('140 ordinary no-ability real defeat '+JSON.stringify(loss));
  expect(loss).toMatchObject({difficulty:'normal',owned:[],death:1,heard:0,victory:0,coins:0,locked:true,overtime:false});
  expect(loss.ends.hp).toBeLessThanOrEqual(0);
  expect(loss.moves.length).toBeGreaterThan(1);
  const safeBack=await stageUntil(j,[],s=>s.room===hall&&s.ground&&s.respawnT===0&&s.deathT===0,500,6);
  expect(safeBack).toMatchObject({room:hall,feet:11,x:20.5,...normalStage,checkpoint:hall,deaths:1,victory:0,heard:0});
  await j.capture(info,'140-first-normal-native-defeat-respawns-at-real-Hall-bench');
});

const earnedProfile={difficulty:'easy',kit:true} as const;
async function reachRealCurtain(page:import('@playwright/test').Page){
  const j=await stageBoot(page,hall,earnedStage);
  await enterAtRealCombatTempo(j);
  const first=await playNativeStage(page,'curtain',24000,earnedProfile);
  console.log('140 real opening three phases '+JSON.stringify(first));
  expect(first).toMatchObject({difficulty:'easy',owned:earnedStage.abilities,began:{hp:earnedHp},fake:true,overtime:true,victory:0,heard:0,
    locked:true,death:0,coins:0,phases:[1,2,3]});
  return j;
}

test('140: три раунда на лёгкой сложности с добытыми амулетами, настоящий проигрыш в овертайме и Continue',async({page},info)=>{
  test.setTimeout(120000);
  const j=await reachRealCurtain(page);
  const fake=await stageUntil(j,[],s=>s.interludeBanner==='Поклон',300,2);
  expect(fake).toMatchObject({room:stage,victory:0,heard:0,coins:0,realLocked:true,active:true,temporaryBanner:null,interludeBanner:'Поклон',boss:{move:14}});
  expect(fake.bosses).not.toContain('tigran');
  await j.drive([],16); // Let the real bow caption fade in before the evidence frame.
  await j.capture(info,'140-fake-curtain-no-victory-no-reward-still-locked');
  const talk=await advanceOvertimeDialogue(j);
  expect(talk).toMatchObject({victory:0,coins:0,realLocked:true,boss:{encore:true,move:14}});
  const active=await stageUntil(j,[],s=>s.boss!==null&&s.boss.encore&&s.boss.move!==14,350,2);
  expect(active).toMatchObject({room:stage,realLocked:true,active:true,victory:0,heard:1,coins:0,boss:{encore:true}});
  const lost=await playNativeStage(page,'await-lethal-attack',3600,earnedProfile);
  console.log('140 genuine overtime death '+JSON.stringify(lost));
  expect(lost).toMatchObject({death:1,victory:0,heard:1,overtime:true,coins:0});
  await j.capture(info,'140-ordinary-overtime-loss-after-real-interlude');
  const restored=await stageUntil(j,[],s=>s.room===hall&&s.ground&&s.respawnT===0&&s.deathT===0,500,6);
  expect(restored).toMatchObject({room:hall,feet:11,x:20.5,...normalStage,hp:earnedHp,checkpoint:hall,deaths:1,victory:0,heard:1});
  const stored=await j.save();
  expect(stored).toMatchObject({room:hall,saveId:hall,deaths:1,coins:0,flags:{[heard]:1},collected:earnedStage.collected});
  expect(stored.flags[win]??0).toBe(0);
  expect(stored.bosses).not.toContain('tigran');
  await j.boot();await j.drive([],180);
  expect(await stageRead(page,true)).toMatchObject({room:hall,x:20.5,feet:11,...normalStage,hp:earnedHp,deaths:1,hits:0,checkpoint:hall,victory:0,heard:1});
  await j.capture(info,'140-safe-Continue-after-authentic-overtime-defeat');
});

test('140: настоящая финальная победа на лёгкой сложности с добытыми амулетами, одна награда, выход и повторный вход',async({page},info)=>{
  test.setTimeout(600000);// Full native battle plus the newly authored reciprocal route.
  const j=await reachRealCurtain(page);
  const breathing=await breatheDuringCurtain(j);
  console.log('140 real interlude reserve',breathing.hp,breathing.light);
  await advanceOvertimeDialogue(j);
  await stageUntil(j,[],s=>s.realLocked&&s.boss!==null&&s.boss.encore&&s.boss.move===0,350,1);
  const final=await playNativeStage(page,'final',24000,earnedProfile);
  console.log('140 real final bout '+JSON.stringify(final));
  expect(final).toMatchObject({victory:1,heard:1,locked:false,death:0,overtime:true});
  expect(final.hits).toBeGreaterThan(0);
  const won=await stageRead(page,true);
  expect(won).toMatchObject({room:stage,checkpoint:hall,abilities:earnedStage.abilities,futureStone:false,retakeAperture:Array(4).fill(T.EMPTY),future:false,realLocked:false,active:false,victory:1,heard:1});
  expect(won.hp).toBeGreaterThan(0);
  expect(won).toMatchObject({coins:40,loot:[]});
  expect(won.bosses.filter(id=>id==='tigran')).toEqual(['tigran']);
  const payout=await j.save();
  expect(payout).toMatchObject({room:hall,saveId:hall,coins:40,flags:{[win]:1,[heard]:1}});
  await j.capture(info,'140-real-final-curtain-only-now-awards-victory');
  await j.drive([],50);expect(await stageRead(page)).toMatchObject({retakeGate:false,retakeCurtain:false});
  // Actual fourth-phase victory, not an inserted proof, now opens the new roof route.
  await stageToRetake(j);expect(await retakeRead(page)).toMatchObject({room:retake,f:3,coins:40,flags:{[win]:1},bosses:won.bosses,saveId:hall});
  await j.capture(info,'177-real-Tigran-victory-opens-new-Retake');
  await downRoof(j);await retakeToStage(j);expect(await stageRead(page)).toMatchObject({room:stage,coins:40,victory:1,active:false,boss:null});
  await j.capture(info,'177-real-victory-reciprocal-no-second-reward');
  expect(await returnHall(j)).toMatchObject({room:hall,feet:11,...normalStage,hp:won.hp,coins:40,checkpoint:hall,victory:1});
  // The 40 are durable without gathering a sprite or resting again.
  await j.boot();
  expect(await stageRead(page,true)).toMatchObject({room:hall,feet:11,...normalStage,hp:earnedHp,victory:1,coins:40});
  const paid=await j.save();
  expect(paid).toMatchObject({room:hall,saveId:hall,coins:40,flags:{[win]:1,[heard]:1}});
  await acrossHallToStage(j);
  await j.through([R],stage,100);await j.drive([],20);
  expect(await stageRead(page,true)).toMatchObject({room:stage,feet:11,...normalStage,hp:earnedHp,active:false,boss:null,coins:40,victory:1,realLocked:false});
  await j.drive([],200);
  expect(await j.save()).toMatchObject({coins:40,flags:{[win]:1,[heard]:1},bosses:paid.bosses,collected:paid.collected});
  await j.capture(info,'140-revisit-after-real-final-win-no-second-opponent-or-payout');
});

test('140: настоящий Лаг указывает прежнее безопасное место и возвращает точно к нему',async({page},info)=>{
  test.setTimeout(95000);
  const j=await stageBoot(page,hall,earnedStage);
  await enterAtRealCombatTempo(j);
  const trace=await playNativeStage(page,'lag-start',24000,earnedProfile);
  const shown=await stageRead(page,true);
  expect(trace).toMatchObject({death:0,victory:0,locked:true});
  expect(shown).toMatchObject({room:stage,active:true,realLocked:true,flashes:false,boss:{move:10}});
  const point=shown.boss?.lag;
  expect(point).not.toBeNull();
  expect(point?.[1]).toBe(220);
  expect(Math.abs(point![0]-shown.px)).toBeGreaterThan(18);
  await j.capture(info,'140-live-Lag-shows-actual-previous-grounded-footing');
  // Release the driver's input. A stationary grounded normal hero really
  // relocates at the visible tell threshold; nothing writes his body here.
  const rewind=await stageUntil(j,[],s=>s.boss?.move===10&&s.boss.beat===36,60,1);
  expect(rewind).toMatchObject({room:stage,px:point![0],py:point![1],feet:15,clip:false,wet:false,
    hp:shown.hp,realLocked:true,boss:{lag:null}});
  await j.capture(info,'140-live-Lag-reaches-exact-shown-stone-without-clipping');
});

for(const [label,flags,bosses,visited,target,expectWin] of [
  ['положительный прежний флаг',{[win]:1},[],[hall],stage,true],
  ['настоящий прежний список',{},['tigran'],[hall],stage,true],
  ['только подтверждённый прошлый визит',{[heard]:1},[],[hall,stage],stage,false],
  ['одна реплика и отрицательный флаг',{[heard]:1,[win]:-1,'pass:x_hall|x_stage':1},[],[hall],hall,false],
] as const){
  test('140: старый слот — '+label,async({page},info)=>{
    const j=await stageBoot(page,stage,{flags:{...flags,archived:1},bosses:[...bosses],visited:[...visited],coins:73});
    await j.drive([],125);
    const s=await stageRead(page,true);
    expect(s).toMatchObject({room:target,feet:11,...normalStage,coins:73,active:false,realLocked:false,abilities:[],collected:hallReceipts.collected,
      flags:{archived:1},future:false});
    expect(s.x).toBeCloseTo(target===stage?8.5:20.5,1);
    expect(s.bosses.includes('tigran')||s.victory>0).toBe(expectWin);
    expect(s.bosses).toEqual([...bosses]);
    expect(s.victory).toBe(win in flags?flags[win]:0);
    if(expectWin){
      expect(s.boss).toBeNull();
      await j.walk(82.5,.22);
      await j.drive([R],110);
      expect(await stageRead(page,true)).toMatchObject({room:stage,feet:15,...normalStage,futureStone:false,retakeAperture:Array(4).fill(T.EMPTY),retakeGate:false,retakeCurtain:false,future:false,coins:73,adj:null});
      await j.capture(info,'177-Retake-genuine-old-win-opens-aperture-without-remote-visit');
      expect(await returnHall(j)).toMatchObject({room:hall,feet:11,...normalStage,victory:s.victory,coins:73});
    }else{
      expect(s.boss!==null).toBe(target===stage);
      if(target===stage)expect(s.boss?.awake).toBe(false);
      expect(s.visits.includes(stage)).toBe(target===stage);
    }
  });
}

test('140: один доверенный палец принимает вызов только после добровольного касания Up',async({browser,baseURL},info)=>{
  test.setTimeout(85000);
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await stageBoot(page);
    await enterStage(j);await approachChallenge(j);
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const baseline=await audit(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    await j.runLive();
    // A first neutral thumb movement selects native touch labels without accepting Up.
    await touch.stick(8,0);await touch.release();
    expect((await stageRead(page,true)).labels).toBeGreaterThan(0);
    await j.capture(info,'140-real-touch-challenge-idle-label');
    await touch.stick(0,-40);await touch.mask(BIT.up);
    await page.waitForFunction(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return !!p.bossActive&&p.lockedDoors;
    },{},{timeout:10000});
    await touch.release();
    await page.evaluate(()=>(window as unknown as W).__loop.stop());
    expect(await stageRead(page,true)).toMatchObject({room:stage,feet:15,...normalStage,future:false,victory:0,active:true,realLocked:true});
    expect(await audit()).toMatchObject({maxActive:1,keyboard:baseline.keyboard,synthetic:0});
    await j.capture(info,'140-voluntary-real-mobile-Up-trusted-one-thumb');
  }finally{await ctx.close();}
});

for(const lang of ['ru','tg','en'] as const){
  test('140: реальная локализованная плашка вызова только на сухой метке — '+lang,async({page},info)=>{
    const j=await stageBoot(page,stage,{visited:[hall,stage]},lang);
    expect(await stageRead(page,true)).toMatchObject({lang,room:stage,feet:11,...normalStage,labels:0,active:false});
    await approachChallenge(j);
    const pad=await stageRead(page,true);
    expect(pad).toMatchObject({lang,room:stage,feet:15,...normalStage,active:false,realLocked:false});
    expect(pad.labels).toBeGreaterThan(0);
    await j.capture(info,'140-real-keyboard-challenge-idle-'+lang);
    await j.drive([U],1);await j.drive([],8);
    expect(await stageRead(page,true)).toMatchObject({lang,room:stage,labels:0,active:true,realLocked:true,victory:0});
  });
}
