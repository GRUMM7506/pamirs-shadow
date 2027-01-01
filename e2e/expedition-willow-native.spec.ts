import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {verifyBlocked} from './fixtures/flume-native';
import {NEST_PAYOFF,OXBOW,WILLOW,perchToEast,readNest} from './fixtures/empty-nest-native';
import {NEST,OBSERVED,SPLIT_ROOM} from './fixtures/split-native';
import {POST,REED,reedBoot,reedDrop,reedInventory} from './fixtures/reed-native';
import {D,J,L,R} from './fixtures/well-native';
import {straightUp} from './fixtures/measure-native';
import {SPOOR,WILLOW_DRY,beforeAlbasty,eastToWillowRoofBank,fromOxbowCheckpoint,nestIntoWillow,nestToWest,
  oxbowBeforeWillow,oxbowIntoWillow,readWillow,returnOldCacheBank,willowIntoOxbow,
  willowRoof,willowRoofToBank,willowToNest} from './fixtures/willow-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(300_000);

const history=[POST,REED,SPLIT_ROOM,NEST];
const oldRoute={...OBSERVED,t_survey_route:0,[NEST_PAYOFF]:1};
const archive={coins:73,bosses:[...beforeAlbasty.bosses],abilities:['double'] as const,visited:history,flags:oldRoute};
const receiptSafe={futureStone:false,falseSpoorMark:false,samovar:false,enemy:0,abilities:['double']};

test('156 Willow • authentic Nest→Willow→Oxbow before Albasty, dry missed first hop and ordinary rooted recovery',async({page},info)=>{
  const j=await reedBoot(page,NEST,{...archive,abilities:['double']});await j.boot();
  const before=reedInventory(await j.save());await nestToWest(j);
  expect(await readNest(page)).toMatchObject({room:NEST,hp:5,claim:1,carry:{arrival:0,carrying:false}});
  await j.capture(info,'156-nest-still-has-the-old-perch-and-real-westward-apron');
  await nestIntoWillow(j);
  const entry=await readWillow(page);
  expect(entry).toMatchObject({room:WILLOW,feet:11,shape:'111/100/110',...WILLOW_DRY,...receiptSafe});
  expect(entry.visited).not.toContain(SPOOR);expect(entry.bosses).not.toContain('albasty');
  await j.capture(info,'156-real-nest-to-willow-d566-arrival');
  await eastToWillowRoofBank(page,j);
  await j.walk(20.5,.22);await j.stand(WILLOW,10);
  for(const f of [13,16,19,22,25])await reedDrop(j,WILLOW,f);
  const bottom=await readWillow(page);
  expect(bottom).toMatchObject({room:WILLOW,feet:25,...WILLOW_DRY,...receiptSafe});
  await j.capture(info,'156-root-terraces-to-the-dry-pocket');
  // Stop on the old upper edge of the lower bank. The separate Spoor
  // scenario takes the real new f28 apron and d570 all the way west.
  await j.walk(12.5,.22);await j.drive([],10);
  const edge=await readWillow(page);
  expect(edge).toMatchObject({room:WILLOW,feet:25,...WILLOW_DRY,futureStone:false,falseSpoorMark:false});
  expect(edge.visited).not.toContain(SPOOR);
  await j.walk(20.5,.22);
  await j.drive([J],1);await j.drive([],45);await j.stand(WILLOW,25);
  for(const f of [22,19,16,13,10])await straightUp(j,WILLOW,f);
  await willowRoof(page,j);await willowIntoOxbow(page,j);
  expect(await readWillow(page)).toMatchObject({room:OXBOW,...WILLOW_DRY,abilities:['double']});
  expect(reedInventory(await j.save())).toEqual(before);
  await j.capture(info,'156-real-d568-exit-onto-the-old-dry-oxbow-side');
  await returnOldCacheBank(page,j);
  expect((await readWillow(page)).visited).not.toContain('t_heart');
});

test('156 Willow • authentic Oxbow→Willow→Nest requires no Albasty fight, Swim or extra flag',async({page},info)=>{
  const j=await fromOxbowCheckpoint(page);const before=reedInventory(await j.save());
  await oxbowBeforeWillow(j);
  const stable=await readWillow(page);
  expect(stable).toMatchObject({room:OXBOW,feet:46,...WILLOW_DRY,abilities:['double']});
  expect(stable.bosses).not.toContain('albasty');expect(stable.flags['boss:albasty']??0).toBe(0);
  await j.walk(107.1,.22);await j.walk(104.5,.22);await j.stand(OXBOW,46);
  await j.capture(info,'156-real-oxbow-floor-approach-before-deliberate-drop');
  await oxbowIntoWillow(j);await willowRoofToBank(j);
  expect(await readWillow(page)).toMatchObject({feet:10,room:WILLOW,...WILLOW_DRY,...receiptSafe});
  await j.capture(info,'156-real-oxbow-roof-and-quiet-willow-bank');
  await willowToNest(page,j);
  expect(await readNest(page)).toMatchObject({room:NEST,feet:11,abilities:['double'],hp:5,claim:0});
  expect(reedInventory(await j.save())).toEqual(before);
  await j.capture(info,'156-native-east-return-from-willow-to-nest');
});

test('156 Willow • actual shutters reject a fake ability flag on all four faces',async({page},info)=>{
  const j=await reedBoot(page,SPLIT_ROOM,{...archive,abilities:['dash','swim'],flags:{...oldRoute,'ab:double':1}});
  await j.boot();
  // Negative diagnostics place the hero safely beside pre-closed faces because Continue rejects these rooms without Double.
  // Successful journeys above start on genuine predecessor checkpoints, never here.
  await verifyBlocked(j,{room:NEST,x:4.5,feet:11,input:[L],side:'left',gate:[0,6,1,5],other:WILLOW});
  await verifyBlocked(j,{room:WILLOW,x:85.5,feet:11,input:[R],side:'right',gate:[89,6,1,5],other:NEST});
  await verifyBlocked(j,{room:WILLOW,x:14.5,feet:3,input:[J],side:'up',gate:[13,0,4,1],other:OXBOW});
  await verifyBlocked(j,{room:OXBOW,x:104.5,feet:48,input:[D,J],side:'down',gate:[103,50,4,1],other:WILLOW,run:75});
  await dryRecoveryFromShutter(j);
  await j.capture(info,'156-closed-oxbow-shutter-has-a-dry-return');
});

async function dryRecoveryFromShutter(j:Awaited<ReturnType<typeof reedBoot>>){
  // Let the native input poll the release after the preceding Down+Jump hold.
  await j.drive([],4);
  for(const f of [48,46,43,40,37,34])await straightUp(j,OXBOW,f);
  await j.hop(L,6,40,25);await j.stand(OXBOW,31);
}

test('156 Willow • authentic archived Continue returns to dry ground, with no new save service or reward',async({page},info)=>{
  const j=await reedBoot(page,WILLOW,{...archive,abilities:['double'],visited:[...history,WILLOW],flags:oldRoute});await j.boot();
  const s=await readWillow(page),saved=await j.save();
  expect(s).toMatchObject({room:WILLOW,x:24.5,feet:10,...WILLOW_DRY,...receiptSafe,saveId:WILLOW});
  expect(s.bosses).not.toContain('albasty');
  await j.drive([],180);expect(await readWillow(page)).toMatchObject({room:WILLOW,x:24.5,feet:10,...WILLOW_DRY});
  await j.capture(info,'156-old-genuinely-known-willow-continue-is-safe-before-input');
  await willowToNest(page,j);
  await j.boot();
  expect(await readWillow(page)).toMatchObject({room:WILLOW,x:24.5,feet:10,...WILLOW_DRY});
  expect(reedInventory(await j.save())).toEqual(reedInventory(saved));
});

test('156 Willow • a real optional Nest boar death returns to the prior Willow archive, never progress',async({page},info)=>{
  const j=await reedBoot(page,WILLOW,{...archive,abilities:['double'],visited:[...history,WILLOW]});await j.boot();
  const start=await readWillow(page);
  expect(start).toMatchObject({room:WILLOW,saveId:WILLOW,feet:10,...WILLOW_DRY});
  await willowToNest(page,j);
  await j.walk(21.5,.22);await j.stand(NEST,11);await perchToEast(j);
  await j.walk(74.5,.22);
  for(const f of [31,34,37,40,43])await reedDrop(j,NEST,f);
  await reedDrop(j,NEST,46);
  let wounded=false;
  for(let f=0;f<2200;f+=12){
    const s=await readWillow(page);
    if(s.deaths>0)break;
    expect(s.room).toBe(NEST);
    if(s.hp<5)wounded=true;
    const steer=s.ground&&s.mode==='normal'&&s.x<71?[R]:s.ground&&s.mode==='normal'&&s.x>77?[L]:[];
    await j.drive(steer,12);
  }
  expect(wounded).toBe(true);
  expect((await readWillow(page)).deaths).toBe(1);
  for(let n=0;n<12&&(await readWillow(page)).room!==WILLOW;n++)await j.drive([],20);
  await j.drive([],25);
  const restored=await readWillow(page);
  expect(restored).toMatchObject({room:WILLOW,x:24.5,feet:10,...WILLOW_DRY,deaths:1,saveId:WILLOW});
  // The ordinary first-low-health tutorial is allowed; no quest, reward, or route receipt may change.
  expect(restored.flags).toEqual({...start.flags,'hint:heal':1});
  expect(restored.bosses).toEqual(start.bosses);expect(restored.collected).toEqual(start.collected);
  await j.capture(info,'156-actual-death-returns-to-the-quiet-previous-willow-bank');
});

test('156 Willow • a stale visited-less address with only a fake Double flag cannot move the old checkpoint',async({page})=>{
  const j=await reedBoot(page,WILLOW,{...archive,abilities:['dash'],flags:{...oldRoute,'ab:double':1}});await j.boot();
  const fallback=await readWillow(page);
  expect(fallback.room).not.toBe(WILLOW);expect(fallback.visited).not.toContain(WILLOW);
  expect(fallback).toMatchObject({...WILLOW_DRY,abilities:['dash'],coins:73});
  expect(fallback.flags['boss:albasty']??0).toBe(0);
});

test.describe('156 trusted one-finger descent',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('156 Willow • real one-finger input descends from Oxbow without a synthetic key press',async({page},info)=>{
    await auditTouches(page);
    const j=await fromOxbowCheckpoint(page);await oxbowBeforeWillow(j);
    const touch=new FannTouch(page,await page.context().newCDPSession(page));
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await audit();
    await j.capture(info,'156-intentional-down-hold-touch-start');
    const holdDown=async(done:()=>Promise<boolean>)=>{
      await touch.stick(0,46);await touch.mask(BIT.down);
      try{
        for(let n=0;n<23&&!(await done());n++)await j.drive([],5);
      }finally{await touch.release(false,n=>j.drive([],n));}
      expect(await done()).toBe(true);
    };
    await holdDown(async()=>{const s=await readWillow(page);return s.room===OXBOW&&s.ground&&s.feet===48;});
    await j.capture(info,'156-one-thumb-safe-second-board-before-fresh-down');
    await holdDown(async()=>{const s=await readWillow(page);return s.room===WILLOW;});
    await j.drive([],20);await j.stand(WILLOW,3);
    expect(await audit()).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
    expect((await audit()).trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'156-trusted-down-only-oxbow-to-willow');
  });
});
