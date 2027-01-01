import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {SaveData} from '../src/game/save';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {downPasture,enterCamp,oldCampBoot,returnPasture,saveCamp} from './fixtures/asht-camp-native';
import {
  descendPastureHatch,enterOrchard,oldOrchardCoins,orchardBackToHatch,orchardDownFromFork,orchardHop,orchardLamb,orchardLowerBench,orchardRead,orchardUntil,orchardUpperFork,returnOrchard,toPastureOrchardHatch,
} from './fixtures/asht-orchard-native';
import {camp,lambFooting,mapMarks,orchard,pastureBoot,stepWestOnTrail,type PastureNative} from './fixtures/asht-pasture-native';
import {healthy,pasture,pier,trail,trailBoot,trailCloseMap,trailMap,trailStored} from './fixtures/asht-trail-native';

import {J,L,R,V} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('136 Orchard • real concealed route from Pier by ordinary jumps, deliberate roof return and unchanged Camp road',async({page},info)=>{
  const j=await pastureBoot(page,{flags:{'q:asht_water':0}});
  await stepWestOnTrail(j);await lambFooting(j,false);
  await toPastureOrchardHatch(j);
  const before=await orchardRead(page,true);
  expect(before).toMatchObject({room:pasture,...healthy,feet:2,abilities:[],preview:null,coins:41});
  expect(before.visits).not.toContain(orchard);
  expect(before.reward).toEqual(Object.fromEntries(oldOrchardCoins.map(k=>[k,null])));
  const unknown=await trailMap(page,j);await trailCloseMap(j);
  await j.capture(info,'136-Pasture-hatch-has-no-unvisited-Orchard-preview');
  await enterOrchard(j);
  const entered=await orchardRead(page,true);
  expect(entered).toMatchObject({room:orchard,...healthy,feet:49,abilities:[],coins:41,hidden:true,preview:pasture,futureStone:[false,true],futureVisit:[]});
  expect(entered.visits).toContain(orchard);
  expect(entered.flags[orchardLamb]??0).toBe(0);expect(entered.flags['q:asht_water']??0).toBe(0);
  expect(entered.collected.filter(k=>oldOrchardCoins.some(o=>o===k))).toEqual([]);
  expect(entered.checkpoint).toBe(before.checkpoint);
  expect((await trailMap(page,j)).cells).toBe(unknown.cells+6);await trailCloseMap(j);
  await j.capture(info,'136-only-real-entry-maps-the-quiet-lower-bench');
  // Readable dry branch: one short ascent toward the flock, then turn back
  // without brushing the lamb or entering either separate pocket.
  await orchardLowerBench(j);
  await j.walk(26.5,.23);await j.drive([],14);
  expect((await orchardRead(page,true)).notes).toEqual(expect.arrayContaining([expect.objectContaining({text:expect.stringMatching(/урюк/u),show:expect.any(Number)})]));
  await j.capture(info,'136-lower-orchard-turn-without-taking-a-reward');
  await orchardBackToHatch(j);
  await returnOrchard(j);
  expect(await orchardRead(page,true)).toMatchObject({room:pasture,preview:orchard});
  await j.capture(info,'136-deliberate-return-to-the-same-Pasture-hatch');
  await descendPastureHatch(j);
  await orchardHop(j,pasture,45.5,40.5,11);
  await j.walk(2.2,.22);await j.drive([],15);
  await enterCamp(j);expect(await orchardRead(page)).toMatchObject({room:camp,...healthy,feet:11,abilities:[]});
  await returnPasture(j);
  expect(await orchardRead(page)).toMatchObject({room:pasture,...healthy,feet:11,coins:41,abilities:[]});
  expect((await trailStored(page)).flags[orchardLamb]??0).toBe(0);
});

test('136 Orchard • trusted one-thumb makes the roof jump and intentional Down return without a fake door',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await pastureBoot(page,{},'tg');await stepWestOnTrail(j);await lambFooting(j,false);await toPastureOrchardHatch(j);
    const read=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await read(),t=new FannTouch(page,await ctx.newCDPSession(page));
    await t.button('jump');await t.mask(BIT.jump);
    for(let i=0;i<18&&(await orchardRead(page)).room!==orchard;i++)await j.drive([],4);
    await t.release(false,n=>j.drive([],n));await j.drive([],16);
    expect(await orchardRead(page)).toMatchObject({room:orchard,...healthy,feet:49,abilities:[],lang:'tg',coins:41});
    await j.capture(info,'136-actual-single-thumb-Tajik-roof-arrival');
    await t.stick(0,44);await t.mask(BIT.down);
    for(let i=0;i<18&&(await orchardRead(page)).room!==pasture;i++)await j.drive([],4);
    await t.release(false,n=>j.drive([],n));await j.drive([],16);
    expect(await orchardRead(page)).toMatchObject({room:pasture,...healthy,feet:2,abilities:[],lang:'tg',coins:41});
    const after=await read();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'136-actual-single-thumb-intentional-Down-return');
  }finally{await ctx.close();}
});


async function campToOrchard(j:PastureNative){
  await returnPasture(j);await downPasture(j);
  await j.walk(49.5,.23);
  await toPastureOrchardHatch(j);await enterOrchard(j);
}

/** Deliberate miss through the ladder into the lower covered pocket. */
async function approachLowerPurse(j:PastureNative){
  await j.walk(13.6,.24);await j.drive([],10);
  return orchardRead(j.page,true);
}
async function takeLowerPurse(j:PastureNative){
  await orchardHop(j,orchard,13.6,11.5,48);
  await j.walk(9.5,.23);await j.drive([],14);
  const s=await orchardRead(j.page,true);
  expect(s).toMatchObject({room:orchard,...healthy,feet:48,reward:{[oldOrchardCoins[0]]:null}});
  return s;
}
async function leaveLowerPurse(j:PastureNative){
  await j.walk(14.5,.23);await j.drive([],25);
  expect(await orchardRead(j.page)).toMatchObject({room:orchard,...healthy,feet:49});
}

test('136 Orchard • grounded lamb rescue does not reissue an old lower purse or credit a different lamb',async({page},info)=>{
  const options:Partial<SaveData>={collected:[oldOrchardCoins[0],'coins:l_pier:deck'],coins:52,
    flags:{'lamb:trail':1,'q:asht_water':0}};
  const runner=await oldCampBoot(page,options);const j={...runner,page};
  await campToOrchard(j);
  expect((await orchardRead(page,true)).reward?.[oldOrchardCoins[0]]).toBeNull();
  await orchardLowerBench(j);
  const before=await orchardRead(page,true);
  expect(before).toMatchObject({room:orchard,...healthy,flags:{'lamb:trail':1},coins:52,
    lambs:[expect.objectContaining({id:'orchard',feet:43})]});
  expect(before.flags[orchardLamb]??0).toBe(0);
  expect(before.sheep.length).toBeGreaterThanOrEqual(2);
  expect(before.sheep.every(o=>!o.enemy&&o.damage===0)).toBe(true);
  await j.walk(32.5,.23);await j.drive([],8);
  await j.capture(info,'136-Orchard-lamb-distinct-and-grounded-before-contact');
  expect((await orchardRead(page)).flags[orchardLamb]??0).toBe(0);
  await orchardUntil(j,[R],s=>(s.flags[orchardLamb]??0)>0,'rescue by real grounded contact',35);
  await j.drive([],16);
  const departing=(await orchardRead(page,true)).lambs.find(o=>o.id==='orchard')!;
  expect(departing.x).toBeGreaterThan(before.lambs[0]!.x);
  expect(departing.feet).toBeLessThanOrEqual(43);
  await j.capture(info,'136-rescued-lamb-runs-toward-flock-on-the-actual-bank');
  await j.drive([],60);
  expect(await orchardRead(page)).toMatchObject({room:orchard,...healthy,flags:{'lamb:trail':1,[orchardLamb]:1},coins:52,lambs:[]});
  expect((await trailStored(page)).flags).toMatchObject({'lamb:trail':1,[orchardLamb]:1});
  await orchardBackToHatch(j);await returnOrchard(j);
  await j.boot();await campToOrchard(j);await orchardLowerBench(j);await j.walk(35.5,.24);
  expect(await orchardRead(page,true)).toMatchObject({room:orchard,...healthy,flags:{'lamb:trail':1,[orchardLamb]:1},
    coins:52,lambs:[],reward:{[oldOrchardCoins[0]]:null,[oldOrchardCoins[1]]:expect.objectContaining({allowed:false})}});
});

test('136 Orchard • imported lamb does not pay the separately hidden old lower purse; real entry pays it only once',async({page},info)=>{
  const runner=await oldCampBoot(page,{coins:41,abilities:['light'],amulets:['sense'],equipped:['sense'],lightMax:7,
    flags:{[orchardLamb]:1,'q:asht_water':0}});
  const j={...runner,page};await campToOrchard(j);
  await approachLowerPurse(j);await j.drive([V],38);
  const outside=await orchardRead(page,true);
  expect(outside).toMatchObject({room:orchard,...healthy,lighting:true,sense:true,senseGlints:0,coins:41,lambs:[],
    reward:Object.fromEntries(oldOrchardCoins.map(k=>[k,{allowed:false,glow:0,paint:false}]))});
  expect(outside.collected).not.toContain(oldOrchardCoins[0]);
  await j.capture(info,'136-no-lower-purse-sprite-or-glow-before-actual-entry');
  const paid=await takeLowerPurse(j);
  expect(paid).toMatchObject({coins:46,flags:{[orchardLamb]:1},lambs:[]});
  expect(paid.collected.filter(k=>k===oldOrchardCoins[0])).toEqual([oldOrchardCoins[0]]);
  expect(paid.collected).not.toContain(oldOrchardCoins[1]);
  await j.capture(info,'136-only-real-lower-purse-entry-paid-five');
  await leaveLowerPurse(j);await returnOrchard(j);
  await j.boot();await campToOrchard(j);await approachLowerPurse(j);await takeLowerPurse(j);
  expect(await orchardRead(page,true)).toMatchObject({coins:46,lambs:[],reward:{[oldOrchardCoins[0]]:null}});
});

test('136 Orchard • the upper old purse is deliberate and independent; the old cache cannot accidentally enter the separate Fold approach',async({page},info)=>{
  const runner=await oldCampBoot(page,{coins:53,abilities:['dash','pogo','light','double'],amulets:['sense'],equipped:['sense'],
    lightMax:7,flags:{[orchardLamb]:1,'design:net':1,a_water_flowing:1},collected:[oldOrchardCoins[0]]});
  const j={...runner,page};
  const oldMarks=await mapMarks(page,j);await trailCloseMap(j);
  await campToOrchard(j);await orchardLowerBench(j);await orchardUpperFork(j,'west');
  await orchardHop(j,orchard,20.5,17.5,13);
  await j.walk(15.5,.23);await j.drive([V],37);
  expect(await orchardRead(page,true)).toMatchObject({room:orchard,...healthy,coins:53,lighting:true,sense:true,senseGlints:0,
    futureStone:[false,true],futureVisit:[],reward:{[oldOrchardCoins[0]]:null,[oldOrchardCoins[1]]:{allowed:false,glow:0,paint:false}}});
  expect(await mapMarks(page,j)).toBe(oldMarks);await trailCloseMap(j);
  await j.capture(info,'136-upper-wall-does-not-reveal-a-purse-with-Light-and-Sense');
  await j.walk(10.5,.23);await j.drive([],14);
  expect(await orchardRead(page,true)).toMatchObject({room:orchard,...healthy,coins:58,flags:{[orchardLamb]:1},lambs:[],
    reward:{[oldOrchardCoins[0]]:null,[oldOrchardCoins[1]]:null}});
  expect((await trailStored(page)).collected.filter((k:string)=>oldOrchardCoins.some(o=>o===k))).toEqual([...oldOrchardCoins]);
  await j.drive([L,'KeyC'],39);await j.drive([],17);
  const west=await orchardRead(page,true);
  expect(west).toMatchObject({room:orchard,...healthy,preview:null,futureStone:[false,true],futureVisit:[],coins:58});
  expect(west.x).toBeGreaterThan(6);
  await j.capture(info,'136-lower-cache-does-not-auto-enter-the-separate-Fold-route');
  // The Fold route now adds a separate board above the old upper purse.
  // Exit its lower shelf by the ordinary walk, not a jump onto that board.
  await j.walk(21.5,.23);await j.drive([],18);
  expect(await orchardRead(page)).toMatchObject({room:orchard,...healthy,feet:14,coins:58,futureVisit:[]});
  await j.walk(36.5,.23);await j.drive([],14);
  await orchardDownFromFork(j);
  await orchardBackToHatch(j);await returnOrchard(j);
  await j.boot();await campToOrchard(j);
  expect(await orchardRead(page,true)).toMatchObject({room:orchard,...healthy,coins:58,futureStone:[false,true],futureVisit:[],
    flags:{'design:net':1,a_water_flowing:1},reward:{[oldOrchardCoins[0]]:null,[oldOrchardCoins[1]]:null}});
});

test('136 Orchard • optional Ram telegraphs on the upper bank and ordinary jump reaches the rooted shelter',async({page},info)=>{
  const runner=await oldCampBoot(page,{flags:{[orchardLamb]:1,'design:net':1,a_water_flowing:1}});const j={...runner,page};
  await campToOrchard(j);await orchardLowerBench(j);
  expect(await orchardRead(page)).toMatchObject({room:orchard,...healthy,feet:43,ram:[expect.objectContaining({move:0})]});
  await orchardUpperFork(j,'east');
  const warned=await orchardUntil(j,[R],s=>s.ram.some(r=>r.move===1&&r.tell>=25&&r.face<0),'upper Ram visibly warns before rushing',110);
  expect(warned).toMatchObject({room:orchard,...healthy,abilities:[],feet:14,ram:[expect.objectContaining({visible:true})]});
  await j.capture(info,'136-real-Ram-telegraph-on-upper-rock');
  const launch=await orchardUntil(j,[R],s=>s.x>=51.65,'approach the rooted shelf while the warning is still active',35);
  expect(launch.ram[0]).toMatchObject({move:1});
  await orchardUntil(j,[J,R],s=>s.ground&&s.feet===11,'ordinary full jump toward the shelter before the lunge',40);
  await j.drive([],4);
  await orchardUntil(j,[],s=>s.ram.some(r=>r.move===2||r.move===3||r.move===4),'real Ram lunge below the rooted shelf',65);
  await j.drive([],12);
  const safe=await orchardRead(page,true);
  expect(safe).toMatchObject({room:orchard,...healthy,abilities:[],feet:11,coins:41});
  expect(safe.ram[0]!.x).toBeLessThan(warned.ram[0]!.x-.5);
  await j.capture(info,'136-actual-shelter-above-the-Ram-charge');
  // Approach the far upper look-out, without a forged cutscene or warp.
  await j.walk(64.7,.18);await j.drive([],16);
  await orchardUntil(j,[],s=>s.ground,'rest on the genuine far lip',30);
  await orchardHop(j,orchard,70.5,74.5,11);
  await j.drive([R],110);await j.drive([],16);
  expect(await orchardRead(page,true)).toMatchObject({room:orchard,...healthy,preview:null,futureStone:[false,true],futureVisit:[],
    coins:41,flags:{'design:net':1,a_water_flowing:1}});
  await j.capture(info,'136-Crown-wall-does-not-open-with-the-two-old-flags');
  await j.walk(66.5,.23);await j.drive([],18);
  await orchardHop(j,orchard,66.5,62.5,11);
  // Do not keep running into the next charge. Step down just outside the
  // shelter to elicit a rightward lunge, jump back, and let it pass beneath.
  const second=await orchardUntil(j,[L],s=>s.feet===14&&s.ground&&s.x<55.0&&s.ram.some(r=>r.move===1&&r.face>0),
    'a second warning points away from the left escape',155);
  expect(second.hp).toBe(5);
  await orchardUntil(j,[J,R],s=>s.ground&&s.feet===11,'return to the same shelter for the second charge',45);
  await orchardUntil(j,[],s=>s.ram.some(r=>r.move===3||r.move===4),'second course is clear after the charge',150);
  await orchardHop(j,orchard,56.5,48.5,14);
  await j.walk(46.5,.23);
  await orchardDownFromFork(j);await orchardBackToHatch(j);await returnOrchard(j);
  expect(await orchardRead(page)).toMatchObject({room:pasture,feet:2,...healthy,coins:41,abilities:[]});
});

test('136 Orchard • a real optional hit sequence returns to the actual Camp save, not to a bogus Orchard checkpoint',async({page},info)=>{
  const runner=await oldCampBoot(page,{flags:{[orchardLamb]:1},collected:[oldOrchardCoins[0]]});const j={...runner,page};
  await saveCamp(page,j);
  await campToOrchard(j);await orchardLowerBench(j);await orchardUpperFork(j,'east');
  await orchardUntil(j,[R],s=>s.ram.some(r=>r.move===1),'real Orchard attack warning before test of death',110);
  // Deliberately remain in the native charge lane. Running east prevents
  // the second impact knocking us left into the safe staircase.
  await orchardUntil(j,[R],s=>s.deaths>0||s.hp<5,'actual first Orchard combat wound',160,3);
  let bait=58.5;
  for(let i=0;i<290;i++){
    const s=await orchardRead(page);
    if(s.deaths>0)break;
    const r=s.ram[0]!;
    if(r.move===0||r.move===1){
      // Either endpoint can fall outside the Ram's ordinary detection range.
      // Approach within six tiles of its head, but stay in the dry lane.
      bait=Math.min(66,Math.max(49,r.x+6*r.face));
      if(r.move===0)bait=Math.min(66,Math.max(49,r.x+(r.x<58?6:-6)));
    }
    const dx=bait-s.x;
    await j.drive(Math.abs(dx)<.42?[]:[dx<0?L:R],8);
  }
  expect(await orchardRead(page)).toMatchObject({deaths:1,checkpoint:camp});
  await orchardUntil(j,[],s=>s.room===camp&&s.ground&&s.hp===5,'actual safe Camp respawn',300,6);
  await j.capture(info,'136-genuine-death-recovers-at-the-previously-used-Camp-kettle');
  await j.boot();
  expect(await orchardRead(page)).toMatchObject({room:camp,feet:11,hp:5,deaths:1,checkpoint:camp,
    flags:{[orchardLamb]:1},collected:expect.arrayContaining([oldOrchardCoins[0]])});
});

test('136 Orchard • bare obsolete room address cannot create discovery, unlock a future edge, or spend an old save',async({page})=>{
  const flags={'design:net':1,a_water_flowing:1,[orchardLamb]:-1,'q:asht_water':1,'fixture:unrelated':9};
  const coins=79,history=[pier,trail,pasture];
  const j=await trailBoot(page,{room:orchard,saveId:orchard,visited:history,coins,flags});
  expect(await orchardRead(page,true)).toMatchObject({room:pasture,...healthy,coins,flags,checkpoint:pasture,preview:null});
  expect((await orchardRead(page)).visits).not.toContain(orchard);
  const saved=await trailStored(page);
  expect(saved).toMatchObject({coins,flags});
  expect(saved.visited).not.toContain(orchard);
  await j.boot();
  expect(await orchardRead(page)).toMatchObject({room:pasture,...healthy,coins,flags});
});

test('136 Orchard • one genuine held upper purse admits the historical checkpoint without minting the other purse or lamb',async({page},info)=>{
  const flags={'design:net':1,a_water_flowing:1,'q:asht_water':1,'fixture:unrelated':9};
  const coins=79,upper=oldOrchardCoins[1],lower=oldOrchardCoins[0];
  const j=await trailBoot(page,{room:orchard,saveId:orchard,visited:[pier,trail,pasture],coins,flags,collected:[upper]});
  const before=await orchardRead(page,true);
  expect(before).toMatchObject({room:orchard,...healthy,feet:46,checkpoint:orchard,coins,flags,
    futureStone:[false,true],futureVisit:[],lambs:[expect.objectContaining({id:'orchard'})],
    reward:{[lower]:{allowed:false,glow:0,paint:false},[upper]:null}});
  expect(before.x).toBeGreaterThan(17);expect(before.x).toBeLessThan(20);
  expect(before.collected).toContain(upper);expect(before.collected).not.toContain(lower);
  expect(before.flags[orchardLamb]??0).toBe(0);
  await j.capture(info,'136-authenticated-historical-Continue-on-the-safe-dry-Orchard-bench');
  await j.walk(15.5,.22);await j.drive([],10);
  await downAndOut({...j,page});
  expect(await orchardRead(page)).toMatchObject({room:pasture,feet:2,...healthy,coins,flags});
});

async function downAndOut(j:PastureNative){
  await j.drive(['ArrowDown','Space'],2);
  await orchardUntil(j,[],s=>s.room===orchard&&s.ground&&s.feet===49,'drop to the genuine reciprocal edge',65);
  await returnOrchard(j);
}
