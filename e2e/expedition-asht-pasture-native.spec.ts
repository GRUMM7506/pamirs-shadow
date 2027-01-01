import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {healthy,pasture,pier,secret,trail,trailCloseMap,trailMap,trailStored} from './fixtures/asht-trail-native';
import {V} from './fixtures/well-native';
import {toPastureOrchardHatch} from './fixtures/asht-orchard-native';
import {byInput,cache,camp,cacheFloor,cacheReturn,lambFooting,leaveRamRefuge,mapMarks,onTrail,orchard,pastureBoot,
  pastureLamb,pastureRead,ramFloor,ramRefuge,returnAllWayToPier,returnTrail,stageTrailMouth,stepWestOnTrail,trailLamb} from './fixtures/asht-pasture-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('133 Pasture • concealed real Pier origin, both dry seams and full ordinary return without taking the detours',async({page},info)=>{
  const j=await pastureBoot(page);
  const old=await trailStored(page);
  // Trail has eight real owned cells after the three sealed contour cells were retired.
  expect(await trailMap(page,j)).toMatchObject({cells:8});
  await trailCloseMap(j);
  await stageTrailMouth(j);
  expect(await pastureRead(page,true)).toMatchObject({room:trail,feet:28,...healthy,abilities:[],preview:null,noFutureVisits:true,lambFlags:{}});
  await j.capture(info,'133-real-Trail-west-collar-before-Pasture');
  await stepWestOnTrail(j,false);
  const arrived=await pastureRead(page,true);
  expect(arrived).toMatchObject({room:pasture,feet:28,...healthy,abilities:[],coins:old.coins,shards:old.heartShards,lambFlags:{},
    reward:{hidden:true,drawn:false,glow:0},seals:{camp:false,orchard:false},noFutureVisits:true});
  expect(arrived.collected).toContain(secret);
  expect(arrived.collected).not.toContain(cache);
  expect(arrived.preview).toBe(trail);
  await j.capture(info,'133-true-receiving-bank-with-visited-Trail-preview');
  expect(await trailMap(page,j)).toMatchObject({cells:14});
  await trailCloseMap(j);
  await returnAllWayToPier(j);
  expect(await pastureRead(page)).toMatchObject({room:pier,feet:11,...healthy,abilities:[],lambFlags:{},coins:old.coins});
  await j.capture(info,'133-full-ordinary-return-to-old-Pier');
});

test('133 Pasture • two distinct live lambs are earned on their own floors and never paid again',async({page},info)=>{
  const j=await pastureBoot(page),old=await trailStored(page);
  await j.walk(116.5,.22);await j.drive([],78);
  expect(await pastureRead(page)).toMatchObject({room:trail,lambFlags:{[trailLamb]:1},coins:old.coins,quest:1});
  await stageTrailMouth(j,false);await stepWestOnTrail(j,false);
  await lambFooting(j,false);
  const before=await pastureRead(page,true);
  expect(before).toMatchObject({room:pasture,...healthy,lambFlags:{[trailLamb]:1},coins:old.coins,quest:1});
  expect(before.lambs).toEqual([expect.objectContaining({id:'pasture'})]);
  expect(before.sheep.length).toBeGreaterThan(0);
  expect(before.sheep.every(o=>!o.enemy&&o.damage===0)).toBe(true);
  await j.capture(info,'133-distinct-lamb-kept-on-ground-behind-the-flock');
  await lambFooting(j,true);
  await j.drive([],76);
  expect(await pastureRead(page)).toMatchObject({room:pasture,...healthy,lambFlags:{[trailLamb]:1,[pastureLamb]:1},lambs:[],
    coins:old.coins,shards:old.heartShards,quest:1});
  expect((await trailStored(page)).flags).toMatchObject({[trailLamb]:1,[pastureLamb]:1,'q:asht_water':1});
  await j.boot();await onTrail(j);await stageTrailMouth(j);await stepWestOnTrail(j,false);await lambFooting(j,true);
  expect(await pastureRead(page)).toMatchObject({lambFlags:{[trailLamb]:1,[pastureLamb]:1},lambs:[],coins:old.coins,quest:1});
});

test('133 Pasture • visible native Ram tell, a real charge and grounded evasion without abilities',async({page},info)=>{
  const j=await pastureBoot(page);await stepWestOnTrail(j);
  const warned=await ramFloor(j);
  expect((await pastureRead(page,true)).ram.some(r=>r.move===1&&r.tell>10&&r.visible)).toBe(true);
  expect(warned).toMatchObject({room:pasture,hp:5,deaths:0,abilities:[],lambFlags:{}});
  await j.capture(info,'133-real-native-ram-warning-before-a-charge');
  await ramRefuge(j);
  await byInput(page,j,[],s=>s.ram.some(r=>r.move===2),'actual charge after the warning',220,1);
  await j.drive([],12);
  const safe=await pastureRead(page);
  expect(safe.ram[0]!.x).toBeGreaterThan(warned.ram[0]!.x+.5);
  expect(safe).toMatchObject({room:pasture,...healthy,abilities:[],lambFlags:{},coins:41});
  await j.capture(info,'133-ordinary-safe-evasion-on-the-raised-foothold');
  await leaveRamRefuge(j);
  await returnAllWayToPier(j);
  expect(await pastureRead(page)).toMatchObject({room:pier,...healthy,coins:41,lambFlags:{}});
});

test('133 Pasture • old +5 purse is invisible to map, Light or Sense outside and pays once after the actual drop',async({page},info)=>{
  const j=await pastureBoot(page,{abilities:['light'],amulets:['sense'],equipped:['sense'],lightMax:7});
  const old=await trailStored(page),before=await mapMarks(page,j);
  await trailCloseMap(j);
  await stepWestOnTrail(j);await cacheFloor(j,false);
  await j.drive([V],44);
  const outside=await pastureRead(page,true);
  expect(outside).toMatchObject({room:pasture,...healthy,lighting:true,sense:true,senseGlints:0,coins:old.coins,preview:null,
    reward:{hidden:true,drawn:false,glow:0},noFutureVisits:true});
  expect(outside.cover).toBeGreaterThan(.99);expect(outside.collected).not.toContain(cache);
  expect(await mapMarks(page,j)).toEqual(before);
  await j.capture(info,'133-paid-map-shows-no-new-secret-mark');
  await trailCloseMap(j);await j.capture(info,'133-no-coin-draw-or-glow-outside-the-real-wall');
  await cacheFloor(j,true);
  const found=await pastureRead(page);
  expect(found).toMatchObject({room:pasture,...healthy,coins:old.coins+5,reward:null,lambFlags:{}});
  expect(found.collected.filter(k=>k===cache)).toEqual([cache]);
  expect((await trailStored(page)).collected.filter((k:string)=>k===cache)).toEqual([cache]);
  await j.capture(info,'133-intentional-contained-five-coin-pickup');
  await cacheReturn(j);await returnAllWayToPier(j);
  await j.boot();await onTrail(j);await stepWestOnTrail(j);await cacheFloor(j,true);
  expect(await pastureRead(page)).toMatchObject({coins:old.coins+5,reward:null,lambFlags:{}});
});

test('133 Pasture • old receipts stay distinct and do not reveal Orchard before physical entry',async({page},info)=>{
  const j=await pastureBoot(page,{abilities:['dash','double','pogo'],coins:97,
    flags:{[pastureLamb]:1,[trailLamb]:1,'lamb:orchard':1},collected:[secret,cache,'coins:l_pier:deck']});
  await stepWestOnTrail(j);
  expect(await pastureRead(page)).toMatchObject({room:pasture,coins:97,reward:null,lambs:[],
    lambFlags:{[pastureLamb]:1,[trailLamb]:1,'lamb:orchard':1},seals:{camp:false,orchard:false},noFutureVisits:true});
  await lambFooting(j,false);
  await toPastureOrchardHatch(j);
  await j.capture(info,'133-historical-receipts-do-not-visit-the-unentered-Orchard');
  const state=await pastureRead(page,true);
  expect(state.visits).not.toContain(camp);expect(state.visits).not.toContain(orchard);
  expect(state).toMatchObject({room:pasture,hp:5,deaths:0,coins:97,lambs:[],reward:null,preview:null,noFutureVisits:true,seals:{camp:false,orchard:false}});
});

test('133 Pasture • trusted single-thumb crosses both ordinary new mouths without touching either lamb',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await pastureBoot(page,{},'tg');await stageTrailMouth(j);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const old=await read(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    for(const [direction,to] of [[-1,pasture],[1,trail]] as const){
      await touch.stick(direction*45,0);await touch.mask(direction<0?BIT.left:BIT.right);
      for(let i=0;i<36&&(await pastureRead(page)).room!==to;i++)await j.drive([],6);
      await touch.release(false,n=>j.drive([],n));await j.drive([],20);
      expect(await pastureRead(page)).toMatchObject({room:to,feet:28,...healthy,abilities:[],lambFlags:{}});
    }
    const after=await read();expect(after).toMatchObject({synthetic:0,keyboard:old.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((old.trusted.pointerdown??0)+2);
    await j.capture(info,'133-real-two-way-touch-at-the-western-track');
    // Return again from the real Pasture frame, not a direct teleport.
    await stepWestOnTrail(j,false);await returnTrail(j);
  }finally{await ctx.close();}
});
