import { quietPassages } from './quiet-passages';
import {expect,test,type Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Loop} from '../src/engine/loop';
import {FannTouch,type FannWindow} from './fann-input';
import {useAllFuel} from './fixtures/bats-native';
import {playActualNormalDark} from './fixtures/dark-fight';
import {answered,arena,dark,darkEastDeck,darkRoofMouth,darkRoofSteps,downGlowShaft,dry,earnEchoThenReachWing,eastArenaLanding,
  enterDarkEast,enterGlow,exitGlow,frescoStance,gallery,glow,glowBoot,glowFloorMouth,glowFuture,kit,leaveSidePocket,marchWithWispGuard,panel,purse,readGlow,
  returnGlow,roots,takeSidePocket,upGlowShaft,wing,wingEastApproach} from './fixtures/glow-native';
import {straightUp} from './fixtures/measure-native';
import {D,J,L,R,U,auditTouches,type WellNative} from './fixtures/well-native';
quietPassages();

test.use({serviceWorkers:'block'});

async function readPanel(page:Page,j:WellNative,fresh:boolean){
  const before=await readGlow(page);
  await j.drive([U],1);
  await j.drive([],35);
  const after=await readGlow(page);
  expect(after,JSON.stringify(after)).toMatchObject({...dry,room:glow,modal:true,coins:before.coins,
    flags:before.flags,collected:before.collected,paper:{id:panel,fresh},writes:before.writes+Number(fresh)});
  expect(after.known.filter(id=>id===panel)).toHaveLength(1);
  expect((await j.save()).frescoes.filter(id=>id===panel)).toHaveLength(1);
  return after;
}
async function closePanel(j:WellNative){
  await j.drive(['Enter'],2);
  await j.drive([],13);
}
async function eastRootsApproach(j:WellNative){
  await j.walk(108,.22);
  await j.walk(146.55,.24);
  await j.stand(roots,28);
  await j.through([R],arena,100);
  await j.drive([],34);
  return j.stand(arena,11);
}

test('Glow • ordinary Shrine loop grants no ability, no hidden gift and opens the canonical fresco once without Light',async({page},info)=>{
  const j=await glowBoot(page,wing,{},'en');
  await j.boot();
  await enterGlow(page,j);
  const arrived=await readGlow(page,glowFuture);
  expect(arrived,JSON.stringify(arrived)).toMatchObject({...dry,room:glow,foot:11,skills:[],modal:false,
    coins:41,collected:[],known:[],futureVisited:[],rocks:[false],glassGate:true,cameraLocked:false});
  expect(arrived.flags[answered]??0).toBe(0);
  expect(arrived.flags[dark]??0).toBe(0);
  await j.capture(info,'glow-real-quiet-dry-shrine-arrival');
  await frescoStance(page,j);
  expect(await readGlow(page)).toMatchObject({skills:[],lit:false,collected:[],known:[],panel:[[57.5,expect.any(Number)]]});
  const discovered=await readPanel(page,j,true);
  expect(discovered.paper).toMatchObject({title:'The Unclaimed',text:expect.stringContaining('a single heart')});
  expect(discovered.paper?.text).not.toMatch(/['’�]/u);
  await j.capture(info,'glow-canonical-english-fresco-with-no-abilities');
  await closePanel(j);
  await exitGlow(page,j);
  await enterGlow(page,j);
  await frescoStance(page,j);
  await readPanel(page,j,false);
  await closePanel(j);
  await exitGlow(page,j);
  expect(await readGlow(page)).toMatchObject({...dry,room:wing,skills:[],collected:[],known:[panel]});
  await j.capture(info,'glow-real-ordinary-return-to-shrine');
});

test('Glow • a depleted owned lamp can still read a physically reached old fresco without rewriting it',async({page},info)=>{
  const j=await glowBoot(page,wing,{abilities:['light','double'],frescoes:[panel],coins:67},'ru');
  await j.boot();
  await useAllFuel(page,j);
  await enterGlow(page,j);
  await frescoStance(page,j);
  expect(await readGlow(page)).toMatchObject({fuel:0,lit:false,known:[panel]});
  const read=await readPanel(page,j,false);
  expect(read.paper?.title).toBe('Ничьи');
  await j.capture(info,'glow-archived-russian-fresco-at-zero-fuel');
  await closePanel(j);
  await exitGlow(page,j);
});

test('Glow • a real dry east approach opens after Echo earned in the Gallery, but outside the wake the Heart stays dormant',async({page},info)=>{
  test.setTimeout(180_000);
  const j=await glowBoot(page,gallery,{abilities:[...kit]},'en');
  await j.boot();
  await earnEchoThenReachWing(page,j);
  expect(await j.save()).toMatchObject({flags:{[answered]:1}});
  await enterGlow(page,j);
  await downGlowShaft(j);
  await enterDarkEast(j);
  expect(await readGlow(page)).toMatchObject({...dry,room:arena,foot:2,locked:false,active:false,boss:{awake:false},flags:{[answered]:1}});
  await darkEastDeck(j);
  await j.drive([],105);
  expect(await readGlow(page)).toMatchObject({...dry,room:arena,foot:11,locked:false,active:false,boss:{awake:false}});
  await j.capture(info,'glow-real-echo-east-shelf-before-deliberate-heart-wake');
  await darkRoofSteps(page,j);
  await returnGlow(j);
  await upGlowShaft(j);
  await exitGlow(page,j);
  expect(await readGlow(page)).toMatchObject({...dry,room:wing,coins:41,collected:[],flags:{[answered]:1}});
});

test('Glow • a historic Dark victory alone does not lower the strict east Glow hatch',async({page},info)=>{
  const j=await glowBoot(page,wing,{abilities:[...kit],bosses:['dark'],
    flags:{[answered]:0,'song:dark':1,[dark]:1,'design:discover_k_glass':1}},'en');
  await j.boot();
  await enterGlow(page,j);
  await downGlowShaft(j);
  await j.drive([D,J],2);
  await j.drive([],23);
  const blocked=await readGlow(page,[glowFloorMouth,...glowFuture]);
  expect(blocked,JSON.stringify(blocked)).toMatchObject({...dry,room:glow,flags:{[answered]:0,[dark]:1},
    rocks:[false,false],glassGate:false,futureVisited:[],active:false,preview:null});
  expect(blocked.visited).not.toContain(arena);
  expect(blocked.gates.some(([x,y])=>x===13&&y>45)).toBe(true);
  await j.walk(13.55,.16);
  await j.drive([],32);
  const sign=(await readGlow(page)).signs.find(s=>s.text.startsWith('At the grille'));
  expect(sign).toMatchObject({text:'At the grille the sound comes back from below. Only an echo that has been answered carries here.',visible:true});
  expect(sign?.show).toBeGreaterThan(.80);
  await j.capture(info,'glow-boss-win-alone-does-not-replace-echo-from-grotto');
  await straightUp(j,glow,47);
  await upGlowShaft(j);
  await exitGlow(page,j);
});

for(const mode of ['history','raw'] as const){
  test('Glow • old Dark '+mode+' without Echo preserves the actual west access but still blocks the east roof',async({page},info)=>{
    const j=await glowBoot(page,roots,{abilities:[...kit],bosses:mode==='history'?['dark']:[],
      flags:{[answered]:0,[dark]:Number(mode==='raw'),'song:dark':1}});
    await j.boot();
    await eastRootsApproach(j);
    expect(await readGlow(page)).toMatchObject({...dry,room:arena,foot:11,locked:false,boss:null,coins:41});
    await darkRoofSteps(page,j,true);
    await j.drive([J],40);
    await j.drive([],26);
    const shut=await readGlow(page,[darkRoofMouth]);
    expect(shut,JSON.stringify(shut)).toMatchObject({...dry,room:arena,boss:null,active:false,locked:false,rocks:[false],preview:null,foot:5});
    expect(shut.gates).toContainEqual([103,1,4,1]);
    expect(shut.flags[answered]).toBe(0);
    expect(shut.visited).not.toContain(glow);
    await j.capture(info,'glow-sealed-reciprocal-even-after-old-dark-'+mode);
  });
}

async function wakeFromEast(page:Page,j:WellNative){
  await j.boot();
  await enterGlow(page,j);
  await downGlowShaft(j);
  await enterDarkEast(j);
  await darkEastDeck(j);
  await eastArenaLanding(page,j);
  expect(await readGlow(page)).toMatchObject({...dry,room:arena,foot:11,active:false,locked:false,boss:{awake:false}});
  await j.axes('East natural boundary wakes the actual Heart',arena,[[L,'x','less',56.99,110,true]]);
  const woke=await readGlow(page);
  expect(woke,JSON.stringify(woke)).toMatchObject({room:arena,locked:true,active:true,boss:{awake:true,phase:1},difficulty:'normal'});
  expect(woke.boss?.hp).toBe(woke.boss?.max);
  return woke;
}
test('Glow • actual east wake physically locks its retreat during the fight',async({page},info)=>{
  const j=await glowBoot(page,wing,{abilities:[...kit],flags:{[answered]:1}},'en');
  await wakeFromEast(page,j);
  await j.drive([R],42);
  const blocked=await readGlow(page);
  expect(blocked,JSON.stringify(blocked)).toMatchObject({room:arena,locked:true,active:true,preview:null});
  expect(blocked.x).toBeGreaterThan(58.8);
  expect(blocked.x).toBeLessThan(60.8);
  expect(blocked.gates).toContainEqual([61,6,1,5]);
  await j.capture(info,'glow-actual-east-return-is-shut-during-native-fight');
});

test('Glow • actual east wake followed by a native Normal victory unlocks the same exit for +40 just once',async({page},info)=>{
  test.setTimeout(160_000);
  const j=await glowBoot(page,wing,{abilities:[...kit],flags:{[answered]:1}},'en');
  const woke=await wakeFromEast(page,j);
  // Real input measured independently on default Normal: advance into the
  // safe center during the introduction instead of hugging the new shutter.
  await j.drive([L,'KeyC'],12);
  await j.axes('Ordinary east retreat into the open center before the intro ends',arena,
    [[L,'x','less',43.5,90,true]]);
  await j.drive([],8);
  const before=await readGlow(page);
  expect(before,JSON.stringify(before)).toMatchObject({room:arena,hp:5,locked:true,boss:{awake:true}});
  expect(before.boss?.intro).toBeGreaterThan(0);
  const result=await playActualNormalDark(page,true);
  await info.attach('normal-dark-east-input-trace',{body:JSON.stringify(result,null,2),contentType:'application/json'});
  expect(result,JSON.stringify(result)).toMatchObject({bossHp:0,won:1,deaths:0,coins:woke.coins+40,locked:false,phaseList:[1,2,3]});
  expect(result.playerHp).toBeGreaterThan(0);
  expect(result.attacks).toBeGreaterThan(5);
  expect(result.moves.length).toBeGreaterThan(1);
  expect(result.parryFrames+result.escapeFrames).toBeGreaterThan(0);
  expect(await j.save()).toMatchObject({coins:woke.coins+40,flags:{[answered]:1,[dark]:1}});
  expect((await readGlow(page)).writes).toBe(before.writes+1);
  await j.drive([],47);
  await j.capture(info,'glow-real-normal-east-fight-victory-and-ordinary-escape-resumes');
  // Injury from the actual fight is fine; the complete return must not
  // take damage or pretend the player automatically regained hearts.
  const safeLeft=(await j.state()).hp;
  const survivor={...j,stand:async(room:string,floor:number)=>{
    const s=await j.state();
    expect(s,JSON.stringify(s)).toMatchObject({room,...dry,hp:safeLeft,bottom:floor});
    return s;
  }};
  await darkRoofSteps(page,survivor);
  await returnGlow(survivor);
  await upGlowShaft(survivor);
  await exitGlow(page,survivor);
  expect(await readGlow(page)).toMatchObject({...dry,hp:safeLeft,room:wing,coins:woke.coins+40,flags:{[answered]:1,[dark]:1}});
  await j.capture(info,'glow-east-normal-victor-returns-to-the-shrine-on-foot');
  await j.boot();
  await enterGlow(page,j);
  await downGlowShaft(j);
  await enterDarkEast(j);
  expect(await readGlow(page)).toMatchObject({...dry,room:arena,locked:false,active:false,boss:null,
    coins:woke.coins+40,flags:{[answered]:1,[dark]:1}});
  await returnGlow(j);
  expect(await readGlow(page)).toMatchObject({...dry,room:glow,coins:woke.coins+40,active:false});
});

test('Glow • trusted Tajik stick crosses real Shrine seam, opens panel and a large Close returns to the room',async({browser,baseURL},info)=>{
  const c=await browser.newContext({baseURL,viewport:{width:667,height:375},hasTouch:true,isMobile:true,deviceScaleFactor:1,
    serviceWorkers:'block'});
  try{
    const page=await c.newPage();
    const j=await glowBoot(page,wing,{},'tg');
    await auditTouches(page);
    await j.boot();
    const hardware=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const cdp=await c.newCDPSession(page);
    const t=new FannTouch(page,cdp);
    await wingEastApproach(page,j);
    const stick=async(dx:number,dy:number,bit:number,until:()=>Promise<boolean>)=>{
      const before=await hardware();
      await j.runLive();
      try{
        await t.stick(dx,dy);
        await t.mask(bit);
        await expect.poll(until,{timeout:6000,intervals:[22,40,60]}).toBe(true);
      }finally{
        await t.release();
        await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
      }
      const after=await hardware();
      expect(after).toMatchObject({keyboard:before.keyboard,synthetic:0,maxActive:1});
      expect(after.trusted.pointerdown).toBeGreaterThan(before.trusted.pointerdown??0);
    };
    await stick(43,0,BIT.right,async()=>(await j.state()).room===glow);
    await j.drive([],30);
    await j.stand(glow,11);
    await frescoStance(page,j);
    await stick(0,-43,BIT.up,async()=>(await readGlow(page)).paper?.id===panel);
    await j.drive([],45);
    expect(await readGlow(page)).toMatchObject({paper:{id:panel,title:'Бекасон',fresh:true},lang:'tg',skills:[]});
    await j.capture(info,'glow-trusted-tajik-fresco-before-footer-touch');
    await j.runLive();
    try{
      await page.touchscreen.tap(452,325);
      await expect.poll(async()=>(await readGlow(page)).modal,{timeout:5000}).toBe(false);
    }finally{
      await page.evaluate(()=>(window as unknown as {__loop:Loop}).__loop.stop());
    }
    expect(await readGlow(page)).toMatchObject({...dry,room:glow,known:[panel],modal:false,collected:[]});
    await exitGlow(page,j);
    await j.capture(info,'glow-mobile-real-return-from-fresco-without-loot');
  }finally{
    await c.close();
  }
});

test('Glow • present wisps patrol their real shores, but the old cache never pays or exposes until intentional entry',async({page},info)=>{
  test.setTimeout(150_000);
  const j=await glowBoot(page,wing,{flags:{'map:secrets':1,'design:discover_k_glass':1}});
  await j.boot();
  await enterGlow(page,j);
  const start=await readGlow(page,glowFuture);
  expect(start).toMatchObject({...dry,room:glow,coins:41,
    cache:[expect.objectContaining({amount:5,canExpose:false})],rocks:[false],glassGate:false,futureVisited:[]});
  expect(start.mobs).toHaveLength(2);
  // Look at genuine motion during the same measured guarded traverse,
  // rather than stopping to take an artificial hit under a live roost.
  await j.walk(23.5,.22);
  const samples=[(await readGlow(page)).mobs];
  await j.capture(info,'glow-native-wisps-are-alive-and-moving-away-from-arrival');
  await marchWithWispGuard(page,j,57.45,async()=>{samples.push((await readGlow(page)).mobs);});
  expect(samples.some(stage=>stage.some(m=>m.x<50&&samples[0]!.some(w=>w.x<50&&
    Math.abs(m.x-w.x)+Math.abs(m.y-w.y)>.1))),JSON.stringify(samples.slice(0,10))).toBe(true);
  await marchWithWispGuard(page,j,101.25);
  const shore=await readGlow(page);
  expect(shore,JSON.stringify(shore)).toMatchObject({...dry,room:glow,foot:11,cache:[{x:114.5,y:expect.any(Number),
    amount:5,canExpose:false}],futureVisited:[]});
  expect(shore.collected).not.toContain(purse);
  await j.capture(info,'glow-normal-shore-does-not-expose-the-hidden-purse');
  await takeSidePocket(j);
  const took=await readGlow(page);
  expect(took,JSON.stringify(took)).toMatchObject({...dry,room:glow,foot:26,coins:shore.coins+5,cache:[],writes:shore.writes+1});
  expect(took.collected.filter(k=>k===purse)).toEqual([purse]);
  expect(await j.save()).toMatchObject({coins:shore.coins+5});
  await j.capture(info,'glow-deliberate-pocket-gives-the-old-five-once');
  await leaveSidePocket(page,j);
  await marchWithWispGuard(page,j,5);
  await exitGlow(page,j);
  await j.boot();
  await enterGlow(page,j);
  expect(await readGlow(page)).toMatchObject({coins:took.coins,cache:[],collected:expect.arrayContaining([purse])});
  await j.walk(23.5,.22);
  await marchWithWispGuard(page,j,101.25);
  const preRepeat=await readGlow(page);
  await takeSidePocket(j);
  expect(await readGlow(page)).toMatchObject({coins:preRepeat.coins,cache:[],writes:preRepeat.writes});
  await leaveSidePocket(page,j);
});
