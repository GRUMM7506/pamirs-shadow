import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {acceptedTouch,auditTouches,L,R} from './fixtures/well-native';
import {straightUp} from './fixtures/measure-native';
import {hopToward} from './fixtures/road-native';
import {verifyBlocked} from './fixtures/flume-native';
import {WILLOW} from './fixtures/empty-nest-native';
import {REED,reedBoot,reedDrop,reedInventory} from './fixtures/reed-native';
import {NET,SPOOR,WAVES,bootAtWillow,enterSpoor,reachSpoorTracks,readSpoor,returnFromSpoor,
  returnFromWillowWest,safeSpoor,spoorArchive,willowWest,toOptionalPlug,assertSpoorPlugOpened} from './fixtures/spoor-native';

test.use({serviceWorkers:'block'});
test.setTimeout(230_000);

test('157 Spoor: genuine Willow roundtrip with Double only, dry short-jump retry and no premature future seam',async({page},info)=>{
  const j=await bootAtWillow(page),before=reedInventory(await j.save());
  await willowWest(j);
  expect(await readSpoor(page)).toMatchObject({room:WILLOW,feet:28,...safeSpoor,abilities:['double']});
  await j.capture(info,'157-real-willow-approach-to-the-double-shutter');
  await enterSpoor(j);
  expect(await readSpoor(page)).toMatchObject({room:SPOOR,shape:'111/100/100',feet:11,...safeSpoor,
    abilities:['double'],netMouth:true,netShutter:false,wavesMouth:true,falseMark:false});
  await j.capture(info,'157-real-d570-arrival-without-albasty');
  await reachSpoorTracks(j);
  const tracks=await readSpoor(page);
  expect(tracks).toMatchObject({room:SPOOR,feet:11,...safeSpoor,plug:[T.BREAK,T.BREAK]});
  expect(tracks.track?.show??0).toBeGreaterThan(.6);
  expect(tracks.track?.text).toMatch(/washed-out edge.*sharp rim.*fresh clods/i);
  expect(tracks.visited).not.toContain(NET);expect(tracks.visited).not.toContain(WAVES);
  expect(tracks.bosses).not.toContain('albasty');expect(tracks.flags['boss:albasty']??0).toBe(0);
  await j.capture(info,'157-show-the-actual-distinct-tracks-from-the-dry-bank');
  await returnFromSpoor(j);
  await returnFromWillowWest(j,true);
  expect(await readSpoor(page)).toMatchObject({room:WILLOW,feet:10,...safeSpoor});
  expect(reedInventory(await j.save())).toEqual(before);
  await j.capture(info,'157-real-d571-and-ordinary-recovery-to-willow-bank');
});

test('157 Spoor: raw fake ab:double cannot cross either physical shutter',async({page},info)=>{
  const j=await reedBoot(page,REED,{...spoorArchive,abilities:['dash','swim'],flags:{...spoorArchive.flags,'ab:double':1}});
  await j.boot();
  // Isolate the closed colliders; positive movement from real checkpoints is covered separately.
  await verifyBlocked(j,{room:SPOOR,x:85.5,feet:11,input:[R],side:'right',gate:[89,6,1,5],other:WILLOW});
  await verifyBlocked(j,{room:WILLOW,x:4.5,feet:28,input:[L],side:'left',gate:[0,23,1,5],other:SPOOR});
  await j.capture(info,'157-closed-willow-shutter-with-zero-spoor-lookahead');
  await returnFromWillowWest(j);
});

test('157 Spoor: concealed drawing needs a real sword, then a living boar warning leaves a dry ordinary retreat',async({page},info)=>{
  const j=await bootAtWillow(page),before=reedInventory(await j.save());
  await willowWest(j);await enterSpoor(j);await reachSpoorTracks(j);await toOptionalPlug(j);
  await j.drive([L],45);await j.drive([],15);
  const outside=await readSpoor(page);
  expect(outside).toMatchObject({room:SPOOR,feet:28,...safeSpoor,plug:[T.BREAK,T.BREAK],modal:false,sketch:{show:0,visible:false}});
  expect(outside.x).toBeGreaterThan(13);
  await j.capture(info,'157-intact-silt-with-no-readable-sketch-outside');
  await j.drive(['KeyX'],1);await j.drive([],28);
  await assertSpoorPlugOpened(j);
  await j.walk(8.5,.22);await j.drive([],34);
  const inside=await readSpoor(page);
  expect(inside).toMatchObject({room:SPOOR,feet:28,...safeSpoor,modal:false,coins:outside.coins});
  expect(inside.sketch?.show??0).toBeGreaterThan(.6);
  expect(inside.sketch?.visible).toBe(true);
  expect(inside.sketch?.text).toMatch(/clay|charcoal/i);
  const wall:string[]=inside.collected.filter(k=>k==='wall:t_spoor:12,26'||k==='wall:t_spoor:12,27');
  expect(wall).toHaveLength(1);
  expect((await j.save()).collected.filter(k=>k.startsWith('wall:t_spoor:'))).toEqual(wall);
  expect(inside.collected.filter(k=>!wall.includes(k))).toEqual(before.collected);
  await j.capture(info,'157-real-silt-cut-and-readable-local-den-sketch');
  await j.walk(25.5,.22);
  for(const f of [31,34,37,40,43,46])await reedDrop(j,SPOOR,f);
  let warned=await readSpoor(page);
  // The boar can be anywhere on its full patrol after taking time to read the
  // optional sketch. Hold the safe approach and observe one complete patrol.
  for(let t=0;t<840&&warned.boar?.phase!=='warning';){
    const entering=warned.x>23.2,frames=entering?2:8;
    await j.drive(entering?[L]:[],frames);t+=frames;
    warned=await readSpoor(page);
  }
  expect(warned).toMatchObject({hp:5,deaths:0,boar:{phase:'warning',touch:0}});
  await j.capture(info,'157-real-optional-boar-warning-before-retreat');
  await hopToward(page,j,SPOOR,25.5,43);
  await j.walk(25.5,.22);
  for(const f of [40,37,34,31,28,26,23,20,17,14,11])await straightUp(j,SPOOR,f);
  await returnFromSpoor(j);await returnFromWillowWest(j);
  const end=await readSpoor(page);
  expect(end).toMatchObject({room:WILLOW,feet:10,...safeSpoor,coins:outside.coins,flags:outside.flags});
});

test('157 Spoor: a genuinely visited archive loads dry with Double, without fighting Albasty or reading the sketch',async({page},info)=>{
  const j=await reedBoot(page,SPOOR,{...spoorArchive,visited:[...spoorArchive.visited,SPOOR],abilities:['double']});
  await j.boot();
  const snap=await readSpoor(page);
  expect(snap).toMatchObject({room:SPOOR,x:84.5,feet:11,...safeSpoor,abilities:['double'],plug:[T.BREAK,T.BREAK]});
  expect(snap.bosses).not.toContain('albasty');
  expect(snap.collected.some(k=>k.startsWith('wall:t_spoor:'))).toBe(false);
  await j.drive([],120);
  expect(await readSpoor(page)).toMatchObject({room:SPOOR,x:84.5,feet:11,...safeSpoor});
  await j.capture(info,'157-legitimate-known-spoor-continue-safe-before-first-input');
});

test.describe('157 trusted touch',()=>{
  test.use({viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  test('157 Spoor: trusted stick enters from the actual Willow return ledge',async({page},info)=>{
    await auditTouches(page);
    const j=await bootAtWillow(page);await willowWest(j);
    await acceptedTouch(page,j,info,'157-one-thumb-actual-willow-to-spoor','left',async()=>{
      const s=await readSpoor(page);return s.room===SPOOR&&s.ground&&s.feet===11&&s.hp===5;
    });
  });
});
