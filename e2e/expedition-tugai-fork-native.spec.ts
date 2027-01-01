import { quietPassages } from './quiet-passages';
import {expect,test} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {camp,survey} from './fixtures/poplars-native';
import {bridge,campFromDrop127,campIntoSwamp127,fork,reeds,swamp,swampBackToCamp127,swampRoofDrop127,trail} from './fixtures/swamp-native';
import {
  campThroughLookout128,endArzu128,forkBank128,forkBankReturn128,forkBoot,forkBrush128,forkFord128,forkIntoSwamp128,
  forkStartDeck128,forkThroughLookout128,lookout,lookoutEastToWest128,lookoutMouth128,lookoutToFork128,normallyDry128,
  pulseChoice128,readBothLookoutProofs128,readFork,swampIntoFork128,
} from './fixtures/survey-fork-native';
import {D,J,L,R,U} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

test('Mire Fork • actually take Arzu’s map and both sightline readings, test all choices, then take the real two-way Swamp shortcut',async({page},info)=>{
  test.setTimeout(155_000);
  const j=await forkBoot(page,camp,{flags:{[survey]:0,[bridge]:0,[reeds]:0,[trail]:0}});
  await j.boot();
  const original=await readFork(page);
  await campThroughLookout128(page,j,true);
  const contour=await page.evaluate(solid=>{
    const live=(window as unknown as FannWindow).__game.scene as import('../src/game/play').Play;
    // Real room was entered through Camp; no placement or map mutation.
    if(live.def.id!=='t_survey_lookout')throw Error('Lookout missing');
    const removed=[[0,0],[2,3],[3,3]];
    return {shape:live.def.footprint?.join('/'),solid:removed.every(([x,y])=>live.def.rows.slice(y*17,(y+1)*17).every((r,i)=>
      r.slice(x*30,(x+1)*30)==='#'.repeat(30)&&Array.from({length:30},(_,k)=>live.map.get(x*30+k,y*17+i)).every(t=>t===solid)))};
  },T.SOLID);
  expect(contour).toEqual({shape:'0100/1111/1001/1100',solid:true});
  await readBothLookoutProofs128(page,j,true,label=>j.capture(info,label));
  await lookoutToFork128(j);
  const arrived=await readFork(page);
  expect(arrived).toMatchObject({room:fork,flags:{[survey]:1,[bridge]:1,[reeds]:1,[trail]:0},coins:original.coins,...normallyDry128});
  expect(arrived.bodyGates.forkWest.active).toBe(true);
  await j.capture(info,'128-native-both-readings-open-the-real-Fork-roof');
  await forkStartDeck128(j);
  await j.drive([L],170);
  expect(await readFork(page)).toMatchObject({room:fork,flags:{[trail]:0},...normallyDry128});
  await forkFord128(j);
  const ford=await pulseChoice128(page,j,'ford');
  expect(ford.after).toMatchObject({flags:ford.before.flags,writes:ford.before.writes,coins:original.coins,...normallyDry128});
  expect(ford.after.toast?.toLowerCase()).toContain('middle support');
  await j.capture(info,'128-dry-old-ford-shows-the-missing-support-not-an-arrow');
  await forkBrush128(j);
  const brush=await pulseChoice128(page,j,'brush');
  expect(brush.after).toMatchObject({flags:brush.before.flags,writes:brush.before.writes,coins:original.coins,...normallyDry128});
  expect(brush.after.toast?.toLowerCase()).toContain('chicks');
  await j.capture(info,'128-observe-the-bird-reeds-with-no-project-path');
  await forkBank128(j);
  const ground=await readFork(page);
  await j.drive([J],4);
  expect((await readFork(page)).grounded).toBe(false);
  await j.drive([U],1);
  expect(await readFork(page)).toMatchObject({flags:ground.flags,writes:ground.writes,coins:ground.coins});
  await j.drive([],46);
  await j.stand(fork,44);
  await j.capture(info,'128-no-write-on-an-airborne-Up-above-the-dry-levee');
  const bank=await pulseChoice128(page,j,'bank');
  expect(bank.after).toMatchObject({room:fork,flags:{...bank.before.flags,[trail]:1},coins:original.coins,
    writes:bank.before.writes+1,...normallyDry128});
  await j.drive([U],1);
  await j.drive([],16);
  expect(await readFork(page)).toMatchObject({flags:bank.after.flags,coins:original.coins,writes:bank.after.writes});
  await j.capture(info,'128-actual-Up-from-the-dry-bank-records-only-the-existing-receipt');
  await forkBankReturn128(page,j);
  await forkIntoSwamp128(j);
  expect(await readFork(page)).toMatchObject({room:swamp,flags:bank.after.flags,coins:original.coins,...normallyDry128});
  await j.capture(info,'128-earned-Fork-shortcut-arrives-dry-on-the-older-Swamp-bank');
  await swampIntoFork128(j);
  expect(await readFork(page)).toMatchObject({room:fork,flags:bank.after.flags,coins:original.coins,...normallyDry128});
  await forkThroughLookout128(page,j);
  expect(await readFork(page)).toMatchObject({room:lookout,flags:bank.after.flags,coins:original.coins,...normallyDry128});
});

for(const [missing,b,r] of [['bridge absent',0,1],['reeds absent',1,0],['bridge invalid',-1,1],['reeds invalid',1,-1]] as const){
  test('Mire Fork • Lookout bottom shutter does not accept '+missing,async({page},info)=>{
    const j=await forkBoot(page,lookout,{abilities:[],flags:{[survey]:1,[bridge]:b,[reeds]:r,[trail]:0}});
    await j.boot();
    await lookoutEastToWest128(j);
    await lookoutMouth128(j);
    const gate=await readFork(page);
    expect(gate.bodyGates.lookoutRoof.active).toBe(true);
    await j.drive([D,J],1);
    await j.drive([],43);
    const held=await readFork(page);
    expect(held).toMatchObject({room:lookout,flags:gate.flags,coins:gate.coins,shards:gate.shards,...normallyDry128});
    expect(held.visits).not.toContain(fork);
    expect(held.preview).not.toBe(fork);
    if(b===0)await j.capture(info,'128-closed-Lookout-grille-before-valid-both-readings');
  });
}

for(const imported of [0,-1]){
  test('Mire Fork • Swamp counterpart physically refuses route receipt '+imported+' even with both sightings',async({page},info)=>{
    const j=await forkBoot(page,camp,{abilities:[],flags:{[survey]:1,[bridge]:1,[reeds]:1,[trail]:imported}});
    await j.boot();await campIntoSwamp127(page,j);await swampRoofDrop127(j);
    await j.walk(99.5,.22);
    const before=await readFork(page);
    expect(before.bodyGates.swampWest.active).toBe(true);
    await j.drive([R],185);await j.drive([],19);
    const after=await readFork(page);
    expect(after).toMatchObject({room:swamp,flags:before.flags,coins:before.coins,...normallyDry128});
    expect(after.preview).not.toBe(fork);
    expect(after.visits).not.toContain(fork);
    if(!imported)await j.capture(info,'128-real-unearned-Swamp-grille-no-preview-or-route');
    await swampBackToCamp127(j);
    expect(await readFork(page)).toMatchObject({room:camp,flags:before.flags,...normallyDry128});
  });
}

test('Mire Fork • trusted one-thumb Down crosses real Lookout hatch with old valid observation receipts',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    await auditTouches(page);
    const j=await forkBoot(page,lookout,{abilities:[],flags:{[survey]:1,[bridge]:1,[reeds]:1,[trail]:0}},'tg');
    await j.boot();
    await lookoutEastToWest128(j);
    await lookoutMouth128(j);
    const a=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const old=await a();
    const t=new FannTouch(page,await c.newCDPSession(page));
    const advance=(n:number)=>j.drive([],n);
    await t.stick(0,48);await t.mask(BIT.down);
    for(let i=0;i<17&&(await readFork(page)).room!==fork;i++)await advance(6);
    await t.release(false,advance);
    await j.drive([],24);
    expect(await readFork(page)).toMatchObject({room:fork,flags:{[trail]:0},...normallyDry128});
    const now=await a();
    expect(now).toMatchObject({keyboard:old.keyboard,synthetic:0,maxActive:1});
    expect(now.trusted.pointerdown??0).toBeGreaterThan(old.trusted.pointerdown??0);
    await j.capture(info,'128-trusted-Tajik-one-thumb-hatch-and-true-dry-arrival');
  }finally{await c.close();}
});

test('Mire Fork • actual Swamp return to Arzu, interrupted last line then old +55 exactly once',async({page},info)=>{
  test.setTimeout(120_000);
  const j=await forkBoot(page,camp,{abilities:[],flags:{[survey]:1,[bridge]:1,[reeds]:1,[trail]:1}});
  await j.boot();
  const start=await readFork(page);
  await campIntoSwamp127(page,j);
  await swampRoofDrop127(j);
  await swampIntoFork128(j);
  await forkIntoSwamp128(j);
  await swampBackToCamp127(j);
  await campFromDrop127(page,j);
  await j.walk(49.5,.2);
  await j.drive([U],1);
  expect((await readFork(page)).modal?.count).toBe(3);
  const last=await endArzu128(page,j,2);
  expect(last).toMatchObject({modal:{line:2},flags:{[survey]:1,[trail]:1},coins:start.coins});
  await j.capture(info,'128-Arzu-before-final-line-payout-still-absent');
  await j.boot();
  await j.walk(49.5,.2);
  await j.drive([U],1);
  expect((await readFork(page)).modal?.count).toBe(3);
  const after=await endArzu128(page,j);
  expect(after).toMatchObject({room:camp,modal:null,coins:start.coins+55,flags:{[survey]:2,[trail]:1},collected:start.collected,...normallyDry128});
  await j.drive([U],1);
  expect((await readFork(page)).modal?.count).toBe(1);
  const repeat=await endArzu128(page,j);
  expect(repeat).toMatchObject({coins:after.coins,flags:after.flags,writes:after.writes});
  await j.capture(info,'128-Arzu-verified-final-line-paid-once');
});

test('Mire Fork • imported completed ranger receipt and paid money never reward again',async({page},info)=>{
  const j=await forkBoot(page,camp,{abilities:[],coins:133,flags:{[survey]:2,[bridge]:0,[reeds]:0,[trail]:1}});
  await j.boot();
  const history=await readFork(page);
  await j.walk(49.5,.2);
  await j.drive([U],1);
  expect((await readFork(page)).modal?.count).toBe(1);
  const then=await endArzu128(page,j);
  expect(then).toMatchObject({room:camp,coins:133,writes:history.writes,collected:history.collected,
    flags:{[survey]:2,[bridge]:0,[reeds]:0,[trail]:1},...normallyDry128});
  await j.capture(info,'128-completed-old-receipt-does-not-pay-again');
});

test('Mire Fork • two imported observations without Arzu’s map leave the dry levee unmarked',async({page},info)=>{
  test.setTimeout(90_000);
  const j=await forkBoot(page,lookout,{flags:{[survey]:0,[bridge]:1,[reeds]:1,[trail]:0}});
  await j.boot();
  expect((await readFork(page)).room).toBe(lookout);
  await lookoutEastToWest128(j);
  await lookoutToFork128(j);
  await forkStartDeck128(j);
  await forkBrush128(j);
  await forkBank128(j);
  const {before,after}=await pulseChoice128(page,j,'bank');
  expect(after).toMatchObject({room:fork,coins:before.coins,writes:before.writes,flags:before.flags,...normallyDry128});
  expect(after.flags[trail]).toBe(0);
  expect(after.bodyGates.forkWest.active).toBe(true);
  expect(after.toast?.toLowerCase()).toMatch(/arzu|арзу/);
  await j.capture(info,'128-old-sightings-without-map-are-not-a-route-receipt');
  await forkBankReturn128(page,j);
  await forkThroughLookout128(page,j);
  expect(await readFork(page)).toMatchObject({room:lookout,flags:before.flags,...normallyDry128});
});

test('Mire Fork • a legitimate old shortcut receipt opens west only and never manufactures either northern observation',async({page},info)=>{
  const j=await forkBoot(page,fork,{abilities:[],coins:91,flags:{[survey]:0,[bridge]:0,[reeds]:0,[trail]:1}});
  await j.boot();
  const old=await readFork(page);
  expect(old).toMatchObject({room:fork,coins:91,abilities:[],flags:{[survey]:0,[bridge]:0,[reeds]:0,[trail]:1},
    bodyGates:{forkRoof:{active:true},forkWest:{active:false}},...normallyDry128});
  await j.walk(14.5,.22);
  await j.drive([J],43);
  await j.drive([],20);
  const denied=await readFork(page);
  expect(denied).toMatchObject({room:fork,feet:5,flags:old.flags,coins:91,bodyGates:{forkRoof:{active:true}},...normallyDry128});
  expect(denied.visits).not.toContain(lookout);
  expect(denied.preview).not.toBe(lookout);
  await j.capture(info,'128-old-west-receipt-cannot-force-the-northern-gate');
  await forkStartDeck128(j);
  await forkIntoSwamp128(j);
  expect(await readFork(page)).toMatchObject({room:swamp,flags:old.flags,coins:91,collected:old.collected,...normallyDry128});
});
