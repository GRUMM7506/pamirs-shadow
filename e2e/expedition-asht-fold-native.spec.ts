import { quietPassages, refillHearts } from './quiet-passages';
import { mkdir, writeFile } from 'node:fs/promises';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {playFoldSwordOnly} from './fixtures/asht-fold-fight';
import {ASHT_WATER as water,ASHT_WATER_REWARD} from '../src/world/asht-water';
import {finishUmed,oldCampBoot,openUmed,saveCamp} from './fixtures/asht-camp-native';
import {
  answer,davlatRoom,enterFold,finishFoldTalk,fold,foldFromCamp,foldLamb,foldRead,foldShard,
  foldUntil,invite,khurshed,leaveFoldArena,orchardToFoldMouth,returnCampFromOrchard,talkAt,teaTravel,victory,
} from './fixtures/asht-fold-native';
import {orchardHop,toPastureOrchardHatch,enterOrchard} from './fixtures/asht-orchard-native';
import {camp,lambFooting,orchard,pastureBoot,stepWestOnTrail} from './fixtures/asht-pasture-native';
import {healthy,pasture,trailBoot,trailStored} from './fixtures/asht-trail-native';
import {hopToward} from './fixtures/road-native';
import {L,R,V} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('137 Fold • real Orchard approach, no unsolicited fight and ordinary reciprocal retreat with no abilities',async({page},info)=>{
  const j=await pastureBoot(page,{bosses:[],flags:{[water.quest]:0,'lamb:orchard':1}});
  await stepWestOnTrail(j);await lambFooting(j,false);await toPastureOrchardHatch(j);await enterOrchard(j);
  await orchardToFoldMouth(j);
  const before=await foldRead(page,true);
  expect(before).toMatchObject({room:orchard,...healthy,feet:11,preview:null,coins:41,abilities:[]});
  expect(before.visits).not.toContain(fold);
  await j.capture(info,'137-unvisited-Fold-not-projected-through-Orchard-arch');
  await enterFold(j);
  expect(await foldRead(page,true)).toMatchObject({room:fold,...healthy,feet:11,coins:41,abilities:[],preview:orchard,
    locked:false,cameraLocked:false,boss:{awake:false,active:false},people:[]});
  await j.walk(94.5,.24);await j.drive([],140);
  const wait=await foldRead(page,true);
  expect(wait).toMatchObject({room:fold,...healthy,locked:false,cameraLocked:false,feet:15,boss:{awake:false,active:false},people:[]});
  expect(wait.flags[victory]??0).toBe(0);expect(wait.flags[foldLamb]??0).toBe(0);
  expect(wait.collected).not.toContain(foldShard);
  await j.capture(info,'137-authentic-safe-perch-before-the-challenge');
  await leaveFoldArena(j);
  expect(await foldRead(page,true)).toMatchObject({room:orchard,...healthy,feet:11,preview:fold,abilities:[],coins:41});
  await j.capture(info,'137-real-retreat-with-visible-previously-visited-Fold');
  await enterFold(j);
  expect(await foldRead(page)).toMatchObject({room:fold,...healthy,boss:{awake:false,active:false},locked:false,coins:41});
});

test('137 Fold • old list victory brings back real tea, not a second boss or game reward',async({page},info)=>{
  const j=await trailBoot(page,{room:fold,saveId:fold,visited:[pasture,orchard,fold],bosses:['khurshed'],coins:71,
    collected:[foldShard],flags:{'fixture:unrelated':9,[foldLamb]:1}},'ru');
  const p={...j,page};
  expect(await foldRead(page,true)).toMatchObject({room:fold,...healthy,checkpoint:fold,boss:null,locked:false,coins:71,shards:0,
    bosses:['khurshed'],reward:null,lambs:[],people:[expect.objectContaining({id:khurshed,feet:15})]});
  const tea=await talkAt(p,khurshed);
  expect(tea.lines.join(' ')).toMatch(/чай/iu);
  await p.capture(info,'137-historical-list-victory-returns-real-tea');
  await finishFoldTalk(p);
  expect(await foldRead(page)).toMatchObject({room:fold,...healthy,coins:71,shards:0,boss:null,
    flags:{'talk:kh1':1,[foldLamb]:1,'fixture:unrelated':9}});
  expect((await foldRead(page)).collected.filter(k=>k===foldShard)).toEqual([foldShard]);
  await leaveFoldArena(p);await enterFold(p);
  expect(await foldRead(page,true)).toMatchObject({room:fold,...healthy,coins:71,shards:0,boss:null,reward:null,lambs:[]});
  await p.boot();
  expect(await foldRead(page)).toMatchObject({room:fold,checkpoint:fold,coins:71,boss:null,flags:{'talk:kh1':1}});
});

test('137 Fold • actual water report unlocks a once-only invitation, actual teahouse travel carries it to Davlat',async({page},info)=>{
  // Saved history, not artificial weather/event writes during play: the old
  // player won Khurshed, opened the valve, met Umed and Davlat, and has a
  // previously visited Murghab teahouse. Report/invitation/reply are unearned.
  const runner=await oldCampBoot(page,{visited:[camp,pasture,orchard,davlatRoom],bosses:['khurshed'],
    flags:{[water.quest]:1,[water.pin]:1,[water.flowing]:1,'talk:u1':1,'talk:kh1':1,'talk:kh2':1,'talk:h1':1,
      'v_river_crossing':1,'lamb:orchard':1},coins:41});
  const j={...runner,page};
  await foldFromCamp(j);
  const notYet=await talkAt(j,khurshed);
  expect(notYet.lines.join(' ')).not.toMatch(/первого снега|дверь не запираю|куртк/iu);
  await finishFoldTalk(j);
  expect(await foldRead(page)).toMatchObject({coins:41,flags:{[water.quest]:1,[water.flowing]:1}});
  expect((await foldRead(page)).flags[invite]??0).toBe(0);
  await leaveFoldArena(j);await returnCampFromOrchard(j);
  const report=await openUmed(page,j);
  expect(report.lines.join(' ')).toMatch(/пресная вода|Пресная вода/u);
  await finishUmed(page,j);
  expect((await trailStored(page)).flags).toMatchObject({[water.quest]:2,[water.flowing]:1});
  const paid=41+ASHT_WATER_REWARD;
  expect(await foldRead(page)).toMatchObject({room:camp,coins:paid,flags:{[water.quest]:2}});
  await foldFromCamp(j);
  const offer=await talkAt(j,khurshed);
  expect(offer.lines).toHaveLength(4);expect(offer.lines.join(' ')).toMatch(/снег|Снег/u);
  await finishFoldTalk(j,true);
  expect((await foldRead(page)).flags[invite]??0).toBe(0);
  expect((await trailStored(page)).flags[invite]??0).toBe(0);
  await j.capture(info,'137-invitation-shown-but-not-committed');
  await j.boot();await foldFromCamp(j);
  expect((await talkAt(j,khurshed)).lines).toEqual(offer.lines);
  await finishFoldTalk(j);
  expect((await trailStored(page)).flags).toMatchObject({[invite]:1,'talk:kh_open_door':1});
  expect(await foldRead(page)).toMatchObject({room:fold,coins:paid,boss:null,flags:{[invite]:1}});
  const idle=await talkAt(j,khurshed);expect(idle.lines).not.toEqual(offer.lines);await finishFoldTalk(j);
  await leaveFoldArena(j);await returnCampFromOrchard(j);
  await teaTravel(j,davlatRoom);
  const wind=await talkAt(j,'chopon');
  expect(wind.lines.join(' ')).toMatch(/ветер/u);
  await finishFoldTalk(j);
  expect((await trailStored(page)).flags).toMatchObject({'song:wind':1});
  expect((await foldRead(page)).flags[answer]??0).toBe(0);
  const response=await talkAt(j,'chopon');
  expect(response.lines).toHaveLength(4);expect(response.lines.join(' ')).toMatch(/куртк/iu);
  await finishFoldTalk(j,true);
  expect((await trailStored(page)).flags[answer]??0).toBe(0);
  await j.capture(info,'137-Davlat-reply-needs-the-last-confirmation');
  await j.boot();
  expect(await foldRead(page)).toMatchObject({room:davlatRoom,checkpoint:davlatRoom,coins:paid,flags:{[invite]:1}});
  expect((await talkAt(j,'chopon')).lines).toEqual(response.lines);
  await finishFoldTalk(j);
  expect((await trailStored(page)).flags).toMatchObject({[invite]:1,[answer]:1,'talk:davlat_open_door':1});
  const another=await talkAt(j,'chopon');expect(another.lines).not.toEqual(response.lines);await finishFoldTalk(j);
  expect(await foldRead(page)).toMatchObject({room:davlatRoom,coins:paid,flags:{[invite]:1,[answer]:1}});
});

async function agreeToFight(j:Parameters<typeof foldFromCamp>[0],deaths=0){
  await j.walk(94.5,.23);await j.drive([],12);
  expect(await foldRead(j.page)).toMatchObject({room:fold,...healthy,deaths,feet:15,locked:false,boss:{awake:false,active:false}});
  await foldUntil(j,[L],s=>s.boss?.awake===true,'grounded voluntary cross into the real arena',70,1);
  await j.drive([],3);
  expect(await foldRead(j.page,true)).toMatchObject({room:fold,...healthy,deaths,locked:true,
    boss:{awake:true,active:true,phase:1},gates:expect.arrayContaining([expect.objectContaining({flag:victory,x:93,solid:true})])});
}

test('137 Fold • exact grounded commitment locks the retreat; real damage revives at the old Camp save and the fight can be retried',async({page},info)=>{
  const runner=await oldCampBoot(page,{bosses:[],flags:{'lamb:orchard':1},coins:41});
  const j={...runner,page};await saveCamp(page,j);await foldFromCamp(j);
  await agreeToFight(j);
  await j.drive([R],38);await j.drive([],8);
  const door=await foldRead(page,true);
  expect(door).toMatchObject({room:fold,...healthy,feet:15,checkpoint:camp,abilities:[],locked:true,
    gates:expect.arrayContaining([expect.objectContaining({flag:victory,x:93,solid:true}),
      expect.objectContaining({flag:'all:'+victory,solid:true})])});
  expect(door.x).toBeGreaterThan(91);expect(door.x).toBeLessThan(93);
  expect(door.flags[victory]??0).toBe(0);
  await j.capture(info,'137-real-closed-retreat-jamb-after-the-voluntary-step');
  let first=await foldUntil(j,[],s=>!!s.boss&&s.boss.intro===0&&s.boss.tell>0,'native first attack has a real tell',270,1);
  await j.capture(info,'137-authentic-first-attack-tell');
  for(let i=0;i<480;i++){
    if(first.deaths>0)break;
    const dx=first.boss!.x-first.x;
    await j.drive(Math.abs(dx)<.45?[]:[dx<0?L:R],8);
    first=await foldRead(page);
  }
  expect(first).toMatchObject({deaths:1,checkpoint:camp});
  expect(first.flags[victory]??0).toBe(0);expect(first.bosses).not.toContain(khurshed);
  await foldUntil(j,[],s=>s.room===camp&&s.ground&&s.hp===5,'actual Camp respawn with no unearned victory',330,5);
  await j.capture(info,'137-real-defeat-revives-at-the-used-Camp-save');
  await j.boot();
  expect(await foldRead(page)).toMatchObject({room:camp,checkpoint:camp,hp:5,deaths:1,abilities:[]});
  await foldFromCamp(j,1);await agreeToFight(j,1);
  expect(await foldRead(page)).toMatchObject({room:fold,deaths:1,hp:5,boss:{awake:true,active:true,phase:1},locked:true});
});

test('137 Fold • old held lamb does not mint the hidden shard; real shelf across the open new hatch still earns it once',async({page},info)=>{
  const runner=await oldCampBoot(page,{bosses:['khurshed'],abilities:['light'],amulets:['sense'],equipped:['sense'],lightMax:9,
    flags:{'lamb:orchard':1,[foldLamb]:1,[water.quest]:1,[water.flowing]:1},coins:41});
  const j={...runner,page};await foldFromCamp(j);
  // Preserve the genuinely open water proof. Use the dry shoulders above it
  // rather than the now-deliberate Down+Jump into Wool.
  const ontoShoulder=async(dir:string,from:number,to:number)=>{
    if(dir===L)await j.walk(20.5,.24);
    await foldUntil(j,[dir],s=>dir===L?s.x<=from:s.x>=from,'align at the edge under the cap',100,1);
    await j.drive([],10);
    expect(await foldRead(page)).toMatchObject({room:fold,feet:15,...healthy});
    return hopToward(page,j,fold,to,14);
  };
  await ontoShoulder(L,18.5,15.5);await j.drive([V],48);
  const outside=await foldRead(page,true);
  expect(outside).toMatchObject({room:fold,...healthy,shards:0,coins:41,lighting:true,sense:true,senseGlints:0,lambs:[],
    woolRock:false,woolHatchClosed:false,woolVisit:false,reward:{allowed:false,paint:false,glow:0}});
  expect(outside.collected).not.toContain(foldShard);
  await j.capture(info,'137-masonry-hides-the-earned-shard-until-body-entry');
  await j.drive([],40);
  expect(await foldRead(page,true)).toMatchObject({room:fold,...healthy,feet:14,shards:0,woolRock:false,woolHatchClosed:false,woolVisit:false,preview:null});
  await orchardHop(j,fold,14.25,12.5,15);
  await j.walk(10.5,.21);await j.drive([],15);
  expect(await foldRead(page,true)).toMatchObject({room:fold,...healthy,shards:1,coins:41,flags:{[foldLamb]:1},lambs:[],
    reward:null,collected:expect.arrayContaining([foldShard])});
  expect((await trailStored(page)).collected.filter((k:string)=>k===foldShard)).toEqual([foldShard]);
  await j.capture(info,'137-actual-old-shard-in-a-dark-shelf-backdrop');
  await ontoShoulder(R,12.5,14.5);await orchardHop(j,fold,16.5,18.5,15);
  await leaveFoldArena(j);await j.boot();await foldFromCamp(j);
  await ontoShoulder(L,18.5,15.5);await orchardHop(j,fold,14.25,12.5,15);
  await j.walk(10.5,.22);await j.drive([],16);
  expect(await foldRead(page,true)).toMatchObject({room:fold,...healthy,shards:1,coins:41,lambs:[],reward:null});
});

test('137 Fold • old held heart does not replace the independent rescue of the real lamb',async({page},info)=>{
  const runner=await oldCampBoot(page,{bosses:['khurshed'],collected:[foldShard],heartShards:1,
    flags:{'lamb:orchard':1,'lamb:salt':1},coins:41});
  const j={...runner,page};await foldFromCamp(j);
  await j.walk(20.5,.23);await j.drive([],16);
  expect(await foldRead(page,true)).toMatchObject({room:fold,...healthy,feet:15,coins:41,shards:1,lambs:[expect.objectContaining({feet:12})],
    flags:{'lamb:orchard':1,'lamb:salt':1},reward:null});
  expect((await foldRead(page)).flags[foldLamb]??0).toBe(0);
  await orchardHop(j,fold,20.5,22.5,12);
  await foldUntil(j,[R],s=>(s.flags[foldLamb]??0)>0,'grounded contact with this particular lamb',30,1);
  await j.capture(info,'137-actual-lamb-on-the-separate-dry-ledge');
  await j.drive([],78);
  expect(await foldRead(page)).toMatchObject({room:fold,...healthy,shards:1,coins:41,lambs:[],
    flags:{[foldLamb]:1,'lamb:salt':1,'lamb:orchard':1}});
  expect((await trailStored(page)).collected.filter((k:string)=>k===foldShard)).toEqual([foldShard]);
  await j.walk(31.5,.24);await j.drive([],20);await leaveFoldArena(j);
});

test('137 Fold • trusted one-thumb crosses both dry mouths without consenting to combat',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await pastureBoot(page,{bosses:[],flags:{'lamb:orchard':1}},'tg');
    await stepWestOnTrail(j);await lambFooting(j,false);await toPastureOrchardHatch(j);await enterOrchard(j);await orchardToFoldMouth(j);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await read(),t=new FannTouch(page,await ctx.newCDPSession(page));
    for(const [direction,to] of [[-1,fold],[1,orchard]] as const){
      await t.stick(direction*45,0);await t.mask(direction<0?BIT.left:BIT.right);
      for(let i=0;i<55&&(await foldRead(page)).room!==to;i++)await j.drive([],4);
      await t.release(false,n=>j.drive([],n));await j.drive([],16);
      expect(await foldRead(page,true)).toMatchObject({room:to,...healthy,feet:11,coins:41,locked:false,abilities:[]});
      await j.capture(info,'137-trusted-Tajik-one-thumb-'+to);
    }
    const done=await read();
    expect(done).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
    expect(done.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
  }finally{await ctx.close();}
});

test('137 Fold • genuine Normal sword-only victory clears the expanded last stand and keeps the old reward/tea',async({page},info)=>{
  const runner=await oldCampBoot(page,{bosses:[],coins:41,flags:{'lamb:orchard':1,[water.quest]:0}});
  const j={...runner,page};await foldFromCamp(j);await agreeToFight(j);
  await foldUntil(j,[],s=>!!s.boss&&s.boss.intro===0&&s.boss.tell>0,'live Normal fight shows its first tell',285,1);
  await j.capture(info,'137-Normal-sword-only-attack-starts-off-camera');
  const {pictures,...done}=await playFoldSwordOnly(page);
  console.log('137 actual sword-only',JSON.stringify(done));
  await mkdir(info.outputDir,{recursive:true});
  for(const {kind,png} of pictures)await writeFile(info.outputPath('137-Khurshed-'+kind+'.png'),
    Buffer.from(png.slice('data:image/png;base64,'.length),'base64'));
  expect(done,JSON.stringify(done)).toMatchObject({initialHp:5,won:1,deaths:0,bossHp:0,locked:false,phases:[1,2,3,4],faults:[],prematureCoins:0,victoryCash:40});
  expect(done.hp).toBeGreaterThan(0);expect(done.hitCount).toBeGreaterThan(10);
  expect(done.moves.length).toBeGreaterThanOrEqual(3);
  expect(done.calls).toEqual([{phase:2,lead:60,mouths:1,interval:0},{phase:3,lead:60,mouths:2,interval:74}]);
  expect(done.rams.filter(z=>z.phase<4).map(z=>z.phase)).toEqual([2,3,3]);
  expect(done.rams.some(z=>z.phase===4)).toBe(true);
  expect(done.start).toBeGreaterThan(86); // measured exact prior Normal budget
  expect(done.standAt).toBeGreaterThan(0);
  const rhythm=done.standBeats.slice(0,4).map(({beat,duration})=>[beat,duration]);
  expect(rhythm).toEqual([['low',42],['high',42],['ram',56],['open',104]]);
  expect(done.standOpenHits).toBeGreaterThan(0);
  expect(done.bracedHits).toBeGreaterThan(0);expect(done.bracedDamage).toBe(0);
  expect(done.simultaneous).toBe(1);
  expect(done.evaded.low).toBeGreaterThan(0);
  expect(done.evaded.high).toBeGreaterThan(0);
  expect(done.remainingSweeps).toBe(0);
  for(const z of done.rams){
    expect(z).toMatchObject({outside:false,warnDamage:false});
    expect(z.warning).toBeGreaterThanOrEqual(15);
    expect(z.firstHarm).toBeGreaterThanOrEqual(16);
  }
  // Ordinary older-rams evasion was separately proven; here at least one real
  // charged kill and actual fourth-stage staff evasion are independently sampled.
  expect(done.rams.some(z=>z.killed)).toBe(true);
  expect(done.remainingRams).toBe(0);
  expect(done.bosses.filter(k=>k===khurshed)).toEqual([khurshed]);
  await foldUntil(j,[],s=>s.coins===81,'the original victory coins reach the player once',1550,35);
  const after=await foldRead(page,true);
  expect(after).toMatchObject({room:fold,locked:false,boss:null,shards:0,abilities:[],people:[expect.objectContaining({id:khurshed})],
    lambs:[expect.objectContaining({feet:12})],reward:{allowed:false,paint:false,glow:0}});
  expect(after.collected).not.toContain(foldShard);expect(after.flags[foldLamb]??0).toBe(0);
  expect((await trailStored(page)).flags).toMatchObject({[victory]:1});
  expect(after.coins).toBe(81);
  await j.capture(info,'137-genuine-victory-clears-the-combat-deck');
  const tea=await talkAt(j,khurshed);
  expect(tea.lines.join(' ')).toMatch(/чай/iu);
  await j.capture(info,'137-real-winner-speaks-with-the-seated-shepherd');
  await finishFoldTalk(j);
  expect(await foldRead(page)).toMatchObject({room:fold,coins:81,shards:0,flags:{[victory]:1,'talk:kh1':1}});
  expect((await trailStored(page)).coins).toBe(81);
  // Победа сердец не возвращает. Дальше проверяется дорога, а не раны: сердца доливает сам сценарий.
  expect((await foldRead(page)).hp).toBe(done.hp);
  await refillHearts(page);
  await leaveFoldArena(j);await enterFold(j);
  expect(await foldRead(page)).toMatchObject({room:fold,...healthy,boss:null,coins:81,shards:0,flags:{[victory]:1,'talk:kh1':1},
    bosses:[khurshed],people:[expect.objectContaining({id:khurshed})]});
  await j.boot();
  expect(await foldRead(page)).toMatchObject({room:camp,checkpoint:camp,coins:81,flags:{[victory]:1,'talk:kh1':1},bosses:[khurshed]});
});
