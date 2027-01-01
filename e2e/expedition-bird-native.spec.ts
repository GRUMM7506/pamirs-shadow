import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {T} from '../src/engine/tilemap';
import {verifyBlocked} from './fixtures/flume-native';
import {TRUE} from './fixtures/line-native';
import {isApparentCollision} from './fixtures/salt-step-native';
import {D,J,U} from './fixtures/well-native';
import {BIRD,CHIME,HORN,MOUTHS,at,birdArchive,birdLower,birdRead,birdToCrown,birdUpper,bootRigger,crown,crownFromHatch,crownHatch,crownToBird,inventory,ladder,ladderToCrown,net,oldCraneToWinch,readRigger,stripHistoricalKit,waitBird,west} from './fixtures/bird-native';
import {floatReceipt,rigger,threads} from './fixtures/rigger-native';
quietPassages();

test.use({serviceWorkers:'block'});
test.setTimeout(240_000);
for(const proof of [2,TRUE])test('173 Bird: real lawful prior Ladder, ordinary Crown→Bird→Crown, Net '+String(proof)+(proof===TRUE?' (controlled no-kit local seam)':' (historical kit, no extra movement)'),async({page},info)=>{
  const j=await bootRigger(page,{room:ladder,saveId:ladder,visited:[threads,crown,ladder],abilities:['swim','double'],flags:{[net]:proof,[west]:1,[floatReceipt]:0}});
  await j.boot();await at(j,ladder,3);
  await ladderToCrown(j);await crownHatch(j);
  if(proof===TRUE)await stripHistoricalKit(page);
  const prior=await birdRead(page);expect(prior.abilities).toEqual(proof===TRUE?[]:['swim','double']);
  const approach=await readRigger(page,true);expect(approach.visits).not.toContain(BIRD);expect(approach.preview).toBe(BIRD);await crownToBird(j);await j.drive([],12);await at(j,BIRD,65);
  expect((await birdRead(page)).visited).toContain(BIRD);expect(inventory(await birdRead(page))).toEqual(inventory(prior));
  await j.capture(info,'173-actual-first-Bird-arrival-from-old-Ladder');
  if(proof===2){await page.setViewportSize({width:960,height:720});await j.drive([],10);await j.capture(info,'173-known-Bird-lower-Crown-720');await page.setViewportSize({width:960,height:540});await j.drive([],10);}
  await birdUpper(j);await j.walk(72.5,.23);await j.drive([],10);await at(j,BIRD,11);
  const top=await birdRead(page,true);expect(top.tiles).toEqual([Array(4).fill(T.EMPTY),Array(5).fill(T.EMPTY)]);
  for(const x of [43,44,45,46])expect(await isApparentCollision(page,[x,0,1,1])).toBe(false);
  expect(top.visited).not.toContain(CHIME);expect(top.visited).not.toContain(HORN);
  await j.capture(info,'173-actual-dry-high-lookout-Chime-and-Horn-linked');
  const archive=await birdArchive(page);expect(archive.visited).toContain(BIRD);
  await birdLower(j);await birdToCrown(j);await j.drive([],18);await at(j,crown,20);
  if(proof===2){await j.capture(info,'173-known-Crown-roof-return-540');await page.setViewportSize({width:960,height:720});await j.drive([],10);await j.capture(info,'173-known-Crown-roof-return-720');await page.setViewportSize({width:960,height:540});await j.drive([],10);}
  await crownFromHatch(j);await at(j,crown,31);
  expect(inventory(await birdRead(page))).toEqual(inventory(prior));
  await j.capture(info,'173-actual-return-to-Crown-before-local-action');
  // Legal imported visited address, based on an actual native arrival, not a fake crossing.
  await page.evaluate(save=>localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({...save,room:'l_bird',abilities:['swim','double']})),archive);
  await j.boot();await j.drive([],12);await at(j,BIRD,65);
  expect(inventory(await birdRead(page))).toEqual({...inventory(prior),abilities:['swim','double']});
});
for(const proof of [0,'1'] as const)test('173 Bird: actual vertical faces deny false or malformed Net '+proof,async({page},info)=>{
  const j=await bootRigger(page,{visited:[threads,crown,BIRD],abilities:['wall','double','dash','swim','hook'],flags:{[net]:proof as number,[west]:1,[floatReceipt]:2}});
  await j.boot();await verifyBlocked(j,{room:crown,x:164.5,feet:20,gate:MOUTHS.crown,side:'up',input:[J],other:BIRD});
  await verifyBlocked(j,{room:BIRD,x:44.5,feet:65,gate:MOUTHS.bird,side:'down',input:[D,J],other:crown});
  await j.capture(info,'173-real-closed-Bird-return-'+proof);
});

test('173 Bird: real existing Crown Winch re-earns numeric Net from malformed string, never using Rigger float',async({page},info)=>{
  const j=await bootRigger(page,{visited:[threads,crown,rigger],abilities:['swim','double','dash'],flags:{[net]:'1' as unknown as number,[west]:1,[floatReceipt]:2}});
  await j.boot();await oldCraneToWinch(j);const before=await readRigger(page);
  expect(before.net).toBe('1');expect(before.float).toBe(2);
  await j.drive([U],1);await j.drive([],8);
  expect(await readRigger(page)).toMatchObject({net:1,float:2,coins:before.coins,items:before.items,heartShards:before.heartShards});
  const raw=await j.save();expect(raw.flags[net]).toBe(1);expect(raw.flags[floatReceipt]).toBe(2);
  await j.capture(info,'173-real-Winch-re-earned-numeric-Net');
  await crownHatch(j);await crownToBird(j);await at(j,BIRD,65);await birdToCrown(j);await crownFromHatch(j);
  expect((await birdRead(page)).flags[floatReceipt]).toBe(2);
});

test('173 Bird: genuine branch observation, quiet approach, startle and retreat recovery never award anything',async({page},info)=>{
  const j=await bootRigger(page,{room:ladder,saveId:ladder,visited:[threads,crown,ladder],abilities:['swim','double'],flags:{[net]:1}});
  await j.boot();await ladderToCrown(j);await crownHatch(j);await crownToBird(j);await birdUpper(j);
  const before=await birdRead(page);expect(before.actor?.phase).toBe('perched');
  await j.walk(52.5,.23);await j.drive([],12);await at(j,BIRD,11);
  await waitBird(j,'calm',90);await j.capture(info,'173-quiet-perch-calm');
  await j.drive([J],4);await waitBird(j,'startled',20);await j.capture(info,'173-actual-nearby-jump-startles-bird');
  await j.drive([],45);await j.walk(62.5,.23);await j.drive([],12);
  await waitBird(j,'perched',180);await j.capture(info,'173-recovered-after-genuine-retreat');
  await j.walk(72.5,.23);await j.drive([],12);await j.drive([U],1);await j.drive([],12);
  const plain=await birdRead(page,true);expect(plain.words).toMatch(/Faces are too distant to recognise/);
  expect(inventory(plain)).toEqual(inventory(before));expect(plain.saveId).toBe(before.saveId);
  await j.capture(info,'173-grounded-readable-plain-vista');
  await j.walk(52.5,.23);await j.drive([],10);await waitBird(j,'calm',90);
  await j.walk(72.5,.23);await j.drive([],12);await j.drive([U],1);await j.drive([],12);
  const read=await birdRead(page,true);expect(read.words).toMatch(/Someone at the pier holds the loose end of a rope/);
  expect(read.words).not.toMatch(/Manizha|Saodat/i);expect(inventory(read)).toEqual(inventory(before));
  await j.capture(info,'173-grounded-readable-quiet-vista');
});

test('173 Bird: malformed old unvisited address does not create Bird visit',async({page})=>{
  const j=await bootRigger(page,{room:BIRD,saveId:crown,visited:[threads,crown],abilities:['swim','double'],flags:{[net]:'1' as unknown as number}});
  await j.boot();await j.drive([],12);const s=await birdRead(page);
  expect(s.room).not.toBe(BIRD);expect(s.visited).not.toContain(BIRD);expect(s.flags[net]).toBe('1');
});
