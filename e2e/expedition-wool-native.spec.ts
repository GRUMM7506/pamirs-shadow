import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {ASHT_WATER as water} from '../src/world/asht-water';
import {foldRead,foldLamb,foldShard} from './fixtures/asht-fold-native';
import {readFlume,verifyBlocked} from './fixtures/flume-native';
import {dropLine,riseLine,TRUE,untilPhysical,type LineJourney} from './fixtures/line-native';
import {D,J,L,R,U} from './fixtures/well-native';
import {
  CANOPY,CLOTH_SALT_LADDER,ENTERED_FOLD,FANN_KIT,FOLD,HISTORY,PATHS,ROCK,SALT,WATER,WEST,WOOL,bodySnapshot,doorAt,rawDoor,
  woolAt,woolBoot,woolRead,wovenState,waitYarnCycle,
} from './fixtures/wool-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(200_000);

async function upperWool(j:LineJourney){
  await j.walk(74.5,.22);await woolAt(j,WOOL,11);
  for(const f of [8,5,3])await riseLine(j,WOOL,f);
}
async function waterEnterFold(j:LineJourney){
  await upperWool(j);
  await j.through([J],FOLD,95);
  await untilPhysical(j,[],FOLD,14,15.5);
  await j.drive([],24);
  return woolAt(j,FOLD,14);
}
async function waterReturnWool(j:LineJourney){
  await j.walk(15.5,.22);await woolAt(j,FOLD,14);
  await j.through([D,J],WOOL,85);await untilPhysical(j,[],WOOL,3);
  const receiving=await woolAt(j,WOOL,3);
  expect(receiving.x).toBeGreaterThan(73.3);expect(receiving.x).toBeLessThan(76.7);
  await j.walk(74.5,.22);await woolAt(j,WOOL,3);
  for(const f of [5,8,11])await dropLine(j,WOOL,f);
  return woolAt(j,WOOL,11);
}
async function intoSaltElbow(j:LineJourney){
  await j.walk(79.5,.22);await woolAt(j,WOOL,11);
  await dropLine(j,WOOL,14);
  await j.walk(74.5,.22);return woolAt(j,WOOL,14);
}
async function enterSalt(j:LineJourney){
  await intoSaltElbow(j);
  await j.through([D,J],SALT,90);
  await untilPhysical(j,[],SALT,3,74.5);
  for(const f of CLOTH_SALT_LADDER.slice(1))await dropLine(j,SALT,f);
}
async function saltReturnWool(j:LineJourney){
  for(const f of [...CLOTH_SALT_LADDER].reverse())await riseLine(j,SALT,f);
  await j.through([J],WOOL,90);
  await untilPhysical(j,[],WOOL,14,74.5);
  await j.walk(79.5,.22);await riseLine(j,WOOL,11);
  return woolAt(j,WOOL,11);
}

test('166 Wool: actual water-only pre-duel Fold collar cannot reach old victory, lamb, secret or tea, and returns dry',async({page,browser,baseURL},info)=>{
  // Genuine existing water receipt; Swimming can have been earned for that
  // prior quest, but this check uses ordinary native dry movement only.
  const j=await woolBoot(page,WOOL,{saveId:'a_camp',visited:HISTORY.filter(id=>id!==ROCK),abilities:['swim'],
    bosses:[],flags:{[WATER]:TRUE,[WEST]:0,[water.quest]:1,[water.pin]:1}});
  await j.boot();
  const start=await woolAt(j,WOOL,11);
  expect(start.visits).not.toContain(FOLD);
  expect(start.abilities).toEqual(['swim']);
  expect(start.gates).toEqual(expect.arrayContaining([
    doorAt(PATHS.woolWest,true),doorAt(PATHS.woolSalt,true),doorAt(PATHS.woolFold,false),
  ]));
  const before=bodySnapshot(start);
  await j.walk(74.5,.22);await j.drive([D],75);await j.drive([],8);
  const separator=await woolAt(j,WOOL,11);
  expect((await woolRead(page,[[73,11,4,1]],true)).tiles).toEqual([Array(4).fill(T.SOLID)]);
  expect(separator.visits).toEqual(start.visits);
  await j.capture(info,'166-aligned-mouths-solid-main-deck-no-accidental-cascade');
  // On solid stone the combination starts an ordinary upward jump, never
  // an unintended second descent. Real Down at the f8 tread comes back to f11.
  await j.drive([D,J],42);await j.drive([],8);await woolAt(j,WOOL,8);
  await dropLine(j,WOOL,11);
  const arrived=await waterEnterFold(j);
  expect(arrived.x).toBeCloseTo(15.5,0);expect(arrived.gates).toContainEqual(doorAt(PATHS.foldLip,false));
  expect(arrived.visits).toContain(FOLD);
  expect(arrived.flags[ENTERED_FOLD]).toBe(1);
  const naturallyRecorded=await j.save();
  expect(naturallyRecorded.flags[ENTERED_FOLD]).toBe(1);expect(naturallyRecorded.visited).toContain(FOLD);
  expect(naturallyRecorded.saveId).toBe('a_camp');
  for(const key of [L,R]){
    await j.drive([key,J],42);await j.drive([],28);
    const closed=await woolAt(j,FOLD,14);
    expect(closed.x).toBeGreaterThan(15.27);expect(closed.x).toBeLessThan(16.73);
  }
  await j.drive([U],1);await j.drive([],16);
  const fold=await foldRead(page,true);
  expect(fold).toMatchObject({room:FOLD,feet:14,coins:before.coins,shards:0,locked:false,introLine:null,
    cameraLocked:false,boss:{awake:false,active:false},dialogue:null,reward:{allowed:false,glow:0,paint:false}});
  expect(fold.flags[foldLamb]??0).toBe(0);expect(fold.collected).not.toContain(foldShard);
  expect(fold.flags['talk:kh1']??0).toBe(0);expect(fold.flags['boss:khurshed']??0).toBe(0);
  await j.capture(info,'166-real-pre-duel-isolated-Fold-collar-no-rewards');
  await waterReturnWool(j);
  expect(bodySnapshot(await woolAt(j,WOOL,11))).toEqual({...before,flags:{...before.flags,[ENTERED_FOLD]:1}});
  await j.capture(info,'166-actual-Fold-to-Wool-safe-return-still-before-duel');

  // This is specifically legacy Continue resolution. The proof and both
  // visited rooms came from the first body's real movement; only the archived
  // address is chosen here, not a new visit, boss, flag, or position.
  const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});
  try{
    const p=await ctx.newPage(),archived=await woolBoot(p,FOLD,{...naturallyRecorded,room:FOLD});
    await archived.boot();
    const safe=await woolAt(archived,FOLD,14);
    expect(safe.x).toBeCloseTo(15.5,0);expect(safe.flags[ENTERED_FOLD]).toBe(1);
    expect(await foldRead(p)).toMatchObject({boss:{awake:false,active:false},introLine:null,locked:false});
    await waterReturnWool(archived);
  }finally{await ctx.close();}
});

test('166 Wool: west proof alone opens the independent Rock and old dry Salt chimney, not Fold or the Valve',async({page},info)=>{
  const j=await woolBoot(page,WOOL,{saveId:'a_camp',abilities:[],flags:{
    [WEST]:TRUE,[WATER]:0,[water.pin]:1,[water.quest]:2,'boss:khurshed':1}});
  await j.boot();const before=await woolAt(j,WOOL,11);
  expect(before.gates).toEqual(expect.arrayContaining([
    doorAt(PATHS.woolWest,false),doorAt(PATHS.woolSalt,false),doorAt(PATHS.woolFold,true),
  ]));
  await j.walk(4.5,.22);
  const openRock=await readFlume(page,true);
  expect(openRock).toMatchObject({room:WOOL,preview:ROCK,lookahead:{room:ROCK}});
  expect(openRock.lookahead!.x).toBeLessThan(0);
  await j.capture(info,'166-valid-west-lets-known-Rock-preview-and-camera-lead');
  await j.through([L],ROCK,115);await j.drive([],24);await woolAt(j,ROCK,11);
  await j.capture(info,'166-real-Rock-west-only-reciprocal-lip');
  await j.through([R],WOOL,110);await j.drive([],24);await woolAt(j,WOOL,11);
  await enterSalt(j);
  await j.walk(81.5,.22);
  const salt=await woolAt(j,SALT,28);
  expect(salt.flags[WATER]).toBe(0);
  expect(salt.flags[water.quest]).toBe(2);
  await j.capture(info,'166-Salt-old-bank-native-wool-roof-shaft-no-Swim');
  await j.walk(74.45,.20);await woolAt(j,SALT,28);
  await saltReturnWool(j);
  await upperWool(j);
  await j.drive([J],70);await j.drive([],18);
  const denied=await woolAt(j,WOOL,3);
  expect(denied.gates).toContainEqual(doorAt(PATHS.woolFold,true));
  expect(denied.visits).not.toContain(FOLD);expect(denied.preview).not.toBe(FOLD);
  expect(bodySnapshot(denied)).toEqual(bodySnapshot(before));
  await j.capture(info,'166-Fold-real-shutter-denies-west-boss-pin-and-water-report-only');
});

test('166 Wool: raw pseudo-west and genuine water deny the other four real seam colliders',async({page},info)=>{
  const j=await woolBoot(page,WOOL,{saveId:'a_camp',abilities:[...FANN_KIT],flags:{[WEST]:'1' as unknown as number,[WATER]:1}});
  await j.boot();
  // These four side fixtures are exclusively negative collider measurements;
  // no positive route or save/discovery in this test relies on direct placement.
  const shut=await verifyBlocked(j,{room:WOOL,x:4.5,feet:11,input:[L],side:'left',gate:PATHS.woolWest,other:ROCK});
  expect(shut.onStop).toMatchObject({preview:null,lookahead:{room:null,x:0}});
  await j.capture(info,'166-denied-pseudo-west-no-Rock-preview-or-camera-lead');
  const west=await woolRead(page,[PATHS.woolWest],true);
  expect(west.tiles).toEqual([rawDoor(PATHS.woolWest)]);
  await verifyBlocked(j,{room:ROCK,x:114.5,feet:11,input:[R],side:'right',gate:PATHS.rock,other:WOOL});
  await verifyBlocked(j,{room:WOOL,x:74.5,feet:14,input:[D,J],side:'down',gate:PATHS.woolSalt,other:SALT});
  await verifyBlocked(j,{room:SALT,x:74.5,feet:3,input:[J],side:'up',gate:PATHS.saltRoof,other:WOOL});
  await j.capture(info,'166-raw-west-does-not-release-Salt-physical-roof-bar');
  expect((await woolRead(page)).flags[WEST]).toBe('1');
});

test('166 Wool: a stale Fold address plus old report or pin cannot invent a safe north return',async({page},info)=>{
  const j=await woolBoot(page,FOLD,{saveId:'a_camp',visited:HISTORY,bosses:[],
    flags:{[WEST]:0,[WATER]:-1,[water.quest]:2,[water.pin]:1,[ENTERED_FOLD]:1}});
  await j.boot();const recovered=await woolRead(page);
  expect(recovered).toMatchObject({room:'a_camp',hp:5,wet:false,deaths:0});
  expect(recovered.visits).not.toContain(FOLD);
  // The ordinary closed door remains physical on the isolated source side,
  // even if an old address claims the player had used it.
  await verifyBlocked(j,{room:FOLD,x:15.5,feet:14,input:[D,J],side:'down',gate:PATHS.foldLip,other:WOOL});
  await j.capture(info,'166-real-Fold-hatch-denied-with-false-water-only');
});

test('166 Wool: real old dry Rock approach into the first secret visit, normal walk and return via the old gallery',async({page},info)=>{
  const {hopToward}=await import('./fixtures/road-native');
  const j=await woolBoot(page,ROCK,{visited:HISTORY.filter(id=>id!==WOOL),abilities:[...FANN_KIT],flags:{[WEST]:1,[WATER]:0}});
  await j.boot();const old=await woolAt(j,ROCK,30);
  await j.walk(22.1,.40);await j.drive([R,J],35);await j.drive([],20);await woolAt(j,ROCK,29);
  await j.walk(30.1,.40);await j.drive([R,J],31);await j.drive([],23);await woolAt(j,ROCK,27);
  const inputTo=async(keys:string[],end:(s:Awaited<ReturnType<typeof woolRead>>)=>boolean)=>{
    for(let i=0;i<80;i++){
      if(end(await woolRead(page)))return;
      await j.drive(keys,4);
    }
    throw Error('Old physical Rock leg failed: '+JSON.stringify(await woolRead(page)));
  };
  await inputTo([R],s=>s.x>=50.5);
  await inputTo([D],s=>s.feet>=32.8);
  await inputTo([R,D],s=>s.x>=62);
  await inputTo([U],s=>s.feet<=27.82);
  await j.drive([R,J],21);await j.drive([],38);await woolAt(j,ROCK,27);
  await j.walk(105.5,.46);await woolAt(j,ROCK,27);
  for(const f of [24,21,18,15,12])await riseLine(j,ROCK,f);
  await j.walk(109.2,.32);await woolAt(j,ROCK,12);
  await hopToward(page,j,ROCK,112.5,11);
  const mouth=await woolRead(page,[PATHS.rock],true);
  expect(mouth.tiles).toEqual([rawDoor(PATHS.rock)]);expect(mouth.gates).toContainEqual(doorAt(PATHS.rock,false));
  expect(mouth.visits).not.toContain(WOOL);expect(mouth.preview).not.toBe(WOOL);
  await j.capture(info,'166-real-old-Rock-gallery-before-secret-Wool-discovery');
  await j.through([R],WOOL,150);await j.drive([],24);await woolAt(j,WOOL,11);
  await j.capture(info,'166-visible-Wool-Yard-only-after-actual-native-Rock-entry');
  await j.through([L],ROCK,105);await j.drive([],24);await woolAt(j,ROCK,11);
  await j.walk(105.5,.32);
  await untilPhysical(j,[],ROCK,12);
  for(const f of [15,18,21,24])await dropLine(j,ROCK,f);
  const back=await woolAt(j,ROCK,24);
  expect(back.visits).toContain(WOOL);expect(bodySnapshot(back)).toEqual(bodySnapshot(old));
  await j.capture(info,'166-reciprocal-return-to-original-Rock-ladder');
});

test('166 Wool: fresh grounded skein collection, a gust miss and recovery, then once-only Tajik canopy rethread',async({page},info)=>{
  const j=await woolBoot(page,WOOL,{saveId:'a_camp',flags:{[WEST]:1,[WATER]:0}},'tg');
  await j.boot();await woolAt(j,WOOL,11);
  const upAt=async(x:number,floor=11)=>{
    await j.walk(x,.21);await woolAt(j,WOOL,floor);
    await j.drive([U],1);await j.drive([],8);return wovenState(page);
  };
  await j.walk(31.5,.21);await j.drive([J],7);await j.drive([U],1);await j.drive([],42);
  expect(await wovenState(page)).toMatchObject({picked:0,done:0});
  expect(await upAt(31.5)).toMatchObject({picked:1,done:0});
  expect((await j.save()).flags[CANOPY]).toBeUndefined();
  await j.walk(4.5,.21);await j.through([L],ROCK,110);await j.drive([],24);
  await j.through([R],WOOL,105);await j.drive([],24);
  expect(await wovenState(page)).toMatchObject({picked:0,done:0});
  const before=await woolAt(j,WOOL,11);
  expect(await upAt(46.5)).toMatchObject({picked:0,done:0,toast:expect.stringMatching(/Бод соябонро кандааст/u)});
  expect(await upAt(31.5)).toMatchObject({picked:1,done:0});
  await j.walk(61.5,.22);await woolAt(j,WOOL,11);
  await waitYarnCycle(j,true);await j.drive([U],1);await j.drive([],9);
  expect(await wovenState(page)).toMatchObject({picked:1,done:0,toast:expect.stringMatching(/ором шудани бод/iu)});
  await j.capture(info,'166-live-gust-denies-grounded-skein-Tajik');
  await waitYarnCycle(j,false);
  await j.drive([U],1);await j.drive([],8);
  expect(await wovenState(page)).toMatchObject({picked:3,done:0});
  await j.walk(21.4,.22);await woolAt(j,WOOL,11);
  for(const f of [14,17,20,23])await dropLine(j,WOOL,f);
  expect(await upAt(10.5,23)).toMatchObject({picked:3,done:0,toast:expect.stringMatching(/лаб[и]? ҷариро/u)});
  expect(await upAt(14.5,23)).toMatchObject({picked:7,done:0});
  await j.capture(info,'166-third-skein-actual-dry-stake-recovery-lane');
  await j.walk(21.4,.22);
  for(const f of [20,17,14,11])await riseLine(j,WOOL,f);
  await j.walk(46.5,.22);await j.drive([],20);
  expect((await j.save()).flags[CANOPY]).toBeUndefined(); // Actual fresh Up is still required.
  expect((await woolRead(page)).writes).toBe(before.writes);
  expect(await upAt(46.5)).toMatchObject({picked:7,done:1,toast:expect.stringMatching(/Соябон боз устувор аст/u)});
  const repaired=await woolAt(j,WOOL,11);
  expect(repaired.writes).toBe(before.writes+1);
  expect(bodySnapshot(repaired)).toEqual({...bodySnapshot(before),flags:{...before.flags,[CANOPY]:1}});
  await j.capture(info,'166-actual-restored-canopy-no-reward-or-progression');
  await j.boot();await woolAt(j,WOOL,11);
  const after=await woolRead(page);
  expect(await upAt(46.5)).toMatchObject({picked:0,done:1,toast:expect.stringMatching(/Соябон таранг аст/u)});
  expect((await woolRead(page)).writes).toBe(after.writes);
  expect((await j.save()).flags[CANOPY]).toBe(1);
});
