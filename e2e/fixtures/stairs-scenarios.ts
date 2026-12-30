/** Register visual, physical and save proofs for the authored 102 course. */
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import {BIT} from '../../src/engine/input';
import {MOVE} from '../../src/config';
import type {Loop} from '../../src/engine/loop';
import {HOME} from '../../src/world/flooded-home';
import {auditTouches,FannTouch,type FannWindow} from '../fann-input';
import type {CaissonNative} from './caisson-native';
import {bell,bellSlot,kitchen,kitchenAdvance,kitchenBoot,kitchenDialog,kitchenUp,L,D,U,stairs,talkGulchehra} from './kitchen-native';
import {enterKitchenViaBell,kitchenRoute,returnToGulchehraFromKitchenEast} from './kitchen-plan';
import {armRaft,enterStairs,finishHousehold,isStandingOnRaft,kitchenApproachSlot,leaveStairs,readStairs,stairsDry,takeRubbing,type StairCourse} from './stairs-native';

type DeviceWindow=FannWindow & {__loop:Loop};
const lateSkills=['dash','pogo','swim','double','wall','light','hook'] as const;
const oldWins=['serpent','dev','nahang','bronze','dark','leopard'];

export function registerStairsTests(route:StairCourse){
  test('Stairs • real unconfirmed Kitchen comparison cannot open the west seam',async({page},info)=>{
    const j=await kitchenApproachSlot(page,false);
    await kitchenRoute.entryToUnderStove(j);
    await kitchenRoute.underStoveToShelf(j);
    await kitchenUp(j);
    expect((await kitchenDialog(page))?.size).toBe(2);
    await kitchenAdvance(page,j,true);
    expect((await j.save()).flags[HOME.kitchen]??0).toBe(0);
    await j.boot();
    await route.kitchenEastToWestAir(j);
    await route.kitchenWestAirToSeam(j);
    expect(await readStairs(page)).toMatchObject({room:kitchen,quest:1,seen:0,wet:true,hp:5,deaths:0});
    await j.drive([L],42);
    const blocked=await readStairs(page);
    expect(blocked).toMatchObject({room:kitchen,quest:1,seen:0,raised:0,rubbing:0});
    expect(blocked.x).toBeGreaterThan(1);
    expect(blocked.x).toBeLessThan(1.75);
    await j.capture(info,'stairs-gate-locked-until-actual-kitchen-comparison');
    await route.kitchenSeamToWestAir(j);
    expect(await j.pocket('Safe west air remains available without the comparison')).toMatchObject({room:kitchen,...stairsDry});
  });

  test('Stairs • uninterrupted true route from Bell to rubbing and back, interrupted payoff paid once',async({page},info)=>{
    test.setTimeout(360_000);
    const j=await kitchenBoot(page,{flags:{'q:flood_record':2,lake_names_restored:1,'talk:expedition:safePier':1}});
    const before=await readStairs(page);
    expect((await talkGulchehra(page,j))?.size).toBe(3);
    await kitchenAdvance(page,j);
    await enterKitchenViaBell(j);
    await kitchenRoute.entryToUnderStove(j);
    await kitchenRoute.underStoveToShelf(j);
    await kitchenUp(j);
    expect((await kitchenDialog(page))?.size).toBe(2);
    await kitchenAdvance(page,j);
    expect(await readStairs(page)).toMatchObject({quest:1,seen:1,raised:0,rubbing:0,unrelated:before.unrelated,coins:before.coins});
    await route.kitchenStoveToWestAir(j);
    await enterStairs(page,j,route,info);
    expect(await readStairs(page)).toMatchObject({stairsStone:[false,false],closetRoofOpen:true,closetRoofClosed:true,doorShutter:true,lineShutter:true,design:[0,0],visitedFuture:[]});
    await armRaft(page,j,route,info);
    await takeRubbing(page,j,route,info);
    await leaveStairs(page,j,route,info);
    await route.kitchenWestAirToEastAir(j);
    await returnToGulchehraFromKitchenEast(j);
    expect(await readStairs(page)).toMatchObject({room:bell,...stairsDry,quest:1,seen:1,raised:1,rubbing:1,unrelated:before.unrelated});
    expect(j.minAir(),'unbroken outward and return passage retain oxygen').toBeGreaterThan(0);
    console.log('Stairs complete route oxygen reserve '+j.minAir()+'/'+MOVE.airMax);
    await finishHousehold(page,j,info,49.55,3);
  });

  test('Stairs • an imported raised-only save settles the raft without crediting its rubbing',async({page},info)=>{
    const j=await bellSlot(page,{room:stairs,saveId:stairs,
      flags:{[HOME.quest]:1,[HOME.kitchen]:1,[HOME.raised]:1,[HOME.rubbing]:0,'fixture:unrelated':9}});
    expect(await j.boot()).toMatchObject({room:stairs,checkpoint:stairs,...stairsDry});
    const restored=await readStairs(page);
    expect(restored).toMatchObject({quest:1,seen:1,raised:1,rubbing:0,raft:{active:true},design:[0,0]});
    expect(restored.raft!.y).toBe(restored.raft!.stop);
    await j.capture(info,'stairs-restored-raised-only-before-rubbing');
    await route.airToRaft(j);
    expect(isStandingOnRaft(await readStairs(page))).toBe(true);
    expect(await readStairs(page)).toMatchObject({raised:1,rubbing:0,coins:41});
    expect((await j.save()).flags['fixture:unrelated']).toBe(9);
  });

  test('Stairs • no Swim or missing comparison recover without altering the imported flags',async({browser})=>{
    for(const mode of ['no-swim','no-comparison'] as const){
      const c=await browser.newContext({serviceWorkers:'block'});
      try{
        const page=await c.newPage();
        const abilities=mode==='no-swim'?lateSkills.filter(k=>k!=='swim'):[...lateSkills];
        const flags={[HOME.quest]:1,[HOME.kitchen]:Number(mode==='no-swim'),[HOME.raised]:0,[HOME.rubbing]:0,'fixture:unrelated':7};
        const j=await bellSlot(page,{room:stairs,saveId:stairs,abilities,flags,coins:53,collected:['coins:l_pier:mooring']});
        const room=mode==='no-swim'?'l_cave':kitchen;
        expect(await j.boot()).toMatchObject({room,checkpoint:room,wet:false,coins:53,hp:5});
        expect(await j.save()).toMatchObject({room,saveId:room,coins:53,flags,collected:['coins:l_pier:mooring']});
      }finally{await c.close();}
    }
  });

  test('Stairs • even stronger abilities and marked-side actions cannot pre-earn the rubbing',async({page},info)=>{
    const j=await bellSlot(page,{room:stairs,saveId:stairs,abilities:[...lateSkills],bosses:oldWins,
      flags:{[HOME.quest]:1,[HOME.kitchen]:1}});
    expect(await j.boot()).toMatchObject({room:stairs,...stairsDry});
    await route.airToRaftLaunch(j);
    const a=await readStairs(page);
    expect(a).toMatchObject({room:stairs,wet:false,grounded:true,raised:0,rubbing:0,raft:{active:true,oneWay:true}});
    await j.drive([L,'Space'],13);
    await j.drive([],2);
    await j.drive([L,'KeyZ','KeyC'],12);
    await kitchenUp(j);
    expect(await readStairs(page)).toMatchObject({room:stairs,raised:0,rubbing:0,stairsStone:[false,false],closetRoofOpen:true,closetRoofClosed:false,doorShutter:true,lineShutter:false,design:[0,0],visitedFuture:[]});
    await j.capture(info,'stairs-extra-moves-cannot-earn-rubbing-without-plank');
  });

  test('Stairs • moving one-way shutter does not carry or pinch a swimmer underneath',async({page},info)=>{
    const j=await bellSlot(page,{room:stairs,saveId:stairs,
      flags:{[HOME.quest]:1,[HOME.kitchen]:1}});
    expect(await j.boot()).toMatchObject({room:stairs,...stairsDry});
    await route.airToRaftLaunch(j);
    await route.airToWetPin(j);
    await j.drive([],1);
    await j.drive([U],1);
    const first=await readStairs(page);
    expect(first).toMatchObject({room:stairs,raised:1,rubbing:0,raft:{active:true,oneWay:true},hp:5});
    // Deliberately dive while the way up is moving away. That input must
    // detach from the lift, permit sideways swimming under its footprint,
    // and never propel the player upwards by the platform's motion.
    await j.drive([D,L],14);
    const below=await readStairs(page);
    expect(below).toMatchObject({room:stairs,wet:true,hp:5,deaths:0,raised:1,rubbing:0,raft:{active:true,oneWay:true}});
    expect(below.x).toBeLessThan(first.x-.25);
    expect(below.x).toBeGreaterThan(below.raft!.x);
    expect(below.x).toBeLessThan(below.raft!.x+below.raft!.w);
    expect(below.y-.625).toBeGreaterThan(below.raft!.y+.15);
    expect(below.raft!.y).toBeGreaterThan(below.raft!.stop);
    await j.capture(info,'stairs-swimmer-passes-below-the-rising-shutter');
    await j.waterLeg('Rise in the genuine water below the one-way plank',stairs,[[37.5,30.65,.34,.23]],true);
    await j.axes('Get head above the water for a jump through the settled one-way',stairs,[[U,'y','less',28.85,100]]);
    await j.drive(['Space'],18);
    expect((await readStairs(page)).y).toBeLessThan(26.9);
    await j.drive([],28);
    expect(isStandingOnRaft(await readStairs(page))).toBe(true);
    expect(await readStairs(page)).toMatchObject({rubbing:0,hp:5,deaths:0});
  });

  test('Stairs • real Bronze archive opens Line and Door with both proofs, upper owned-Light Closet gate remains unvisited',async({page})=>{
    const j=await bellSlot(page,{room:stairs,saveId:stairs,abilities:[...lateSkills],bosses:oldWins,
      flags:{[HOME.quest]:2,[HOME.kitchen]:1,[HOME.raised]:1,[HOME.rubbing]:1,'design:room':1,'design:west':1,'boss:bronze':1}});
    expect(await j.boot()).toMatchObject({room:stairs,...stairsDry});
    expect(await readStairs(page)).toMatchObject({stairsStone:[false,false],closetRoofOpen:true,closetRoofClosed:false,doorShutter:false,lineShutter:false,design:[1,1],visitedFuture:[],quest:2});
    await route.airToRaft(j);
    expect(isStandingOnRaft(await readStairs(page))).toBe(true);
    expect(await readStairs(page)).toMatchObject({stairsStone:[false,false],closetRoofOpen:true,closetRoofClosed:false,doorShutter:false,lineShutter:false,visitedFuture:[]});
  });

  test('Stairs • trusted thumb covers both wet seams and a fair raft landing',async({browser},info)=>{
    const c=await browser.newContext({serviceWorkers:'block',viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    try{
      const page=await c.newPage();
      await auditTouches(page);
      const j=await kitchenApproachSlot(page,true);
      const touch=new FannTouch(page,await c.newCDPSession(page));
      await route.kitchenEastToWestAir(j);
      await route.kitchenWestAirToSeam(j);
      await trusted(page,j,touch,-43,BIT.left,
        async()=>(await readStairs(page)).room===stairs,info,'stairs-trusted-thumb-west-entry');
      await route.stairsSeamToAir(j);
      await j.pocket('First Stairs refuge after trusted touch');
      await armRaft(page,j,route);
      await route.airToRaftLaunch(j);
      await trusted(page,j,touch,-43,BIT.left|BIT.jump,
        async()=>isStandingOnRaft(await readStairs(page)),info,'stairs-trusted-two-thumb-landing',true);
      await route.raftToRubbing(j);
      await route.rubbingToAir(j);
      await route.stairsAirToSeam(j);
      await trusted(page,j,touch,43,BIT.right,
        async()=>(await readStairs(page)).room===kitchen,info,'stairs-trusted-thumb-east-return');
      await route.kitchenSeamToWestAir(j);
      expect(await j.pocket('Kitchen east of the Stairs after native touch')).toMatchObject({room:kitchen,...stairsDry});
      expect(await readStairs(page)).toMatchObject({raised:1,rubbing:0,design:[0,0],visitedFuture:[]});
    }finally{await c.close();}
  });
}

async function trusted(page:Page,j:CaissonNative,touch:FannTouch,dx:number,bit:number,
  until:()=>Promise<boolean>,info:TestInfo,name:string,jump=false){
  const before=await page.evaluate(()=>(window as unknown as DeviceWindow).__fannTouchAudit.keyboard);
  await j.runLive();
  await touch.stick(dx,0);
  if(jump)await touch.button('jump');
  try{
    await touch.mask(bit);
    await expect.poll(until,{timeout:4500,intervals:[25,35,45]}).toBe(true);
  }finally{
    await touch.release();
    await page.evaluate(()=>(window as unknown as DeviceWindow).__loop.stop());
  }
  const report=await page.evaluate(()=>(window as unknown as DeviceWindow).__fannTouchAudit);
  expect(report).toMatchObject({synthetic:0,keyboard:before,maxActive:jump||name.includes('east-return')?2:1});
  expect(report.trusted.pointerdown).toBeGreaterThan(0);
  await j.capture(info,name);
}
