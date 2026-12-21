import {expect,test,type Page,type TestInfo} from '@playwright/test';
import type {Game} from '../../src/game/game';
import type {Play} from '../../src/game/play';
import type {PauseMenu} from '../../src/ui/pause';
import {T} from '../../src/engine/tilemap';
import {arena,acceptedTouch,auditTouches,core,daylight,dismissGift,dry,J,L,lampKey,oldVictories,open,R,
  readWell,shrine,U,V,well,wellBoot,type WellCourse,type WellNative} from './well-native';

const found=['secret:r_well:28,13'];
const imported=(bowl:boolean,day:boolean,legacy=false):Record<string,number>=>{
  // Legacy true is accepted if the same positive gate is recognized by Play;
  // no dev mutation or substitute canon flag is ever used.
  return {[open]:bowl?(legacy?true:1):0,[daylight]:day?1:0} as Record<string,number>;
};

async function descend(j:WellNative,p:WellCourse,info?:TestInfo){
  await p.shrineApproachToMouth(j);
  expect(await j.through([L],well,85)).toMatchObject({room:well,...dry});
  await p.wellMouthToDry(j);
  if(info)await j.capture(info,'well-actual-shrine-hatch-arrival');
}
async function ascend(j:WellNative,p:WellCourse,info?:TestInfo){
  await p.wellReturnToMouth(j);
  expect(await j.through([U,J],shrine,100)).toMatchObject({room:shrine,...dry});
  await p.shrineArrivalToSafe(j);
  if(info)await j.capture(info,'well-return-to-actual-shrine-shelf');
}
async function attempt(page:Page,j:WellNative,dir:typeof L|typeof R,to:string,allowed:boolean,pace:'walk'|'dash'){
  if(pace==='dash'){
    await j.drive([dir,'KeyC'],1);
    expect((await readWell(page)).playerMode,'Dash must actually start, not be an ignored key').toBe('dash');
  }
  const gate=await readWell(page);
  expect(gate.gate).toBe(!allowed);
  if(allowed){
    expect(await j.through([dir],to,95)).toMatchObject({room:to,...dry});
    return;
  }
  const before=await j.state();
  await j.drive([dir],42);
  const blocked=await j.state();
  expect(blocked).toMatchObject({room:before.room,...dry});
  if(before.room===well){
    expect(blocked.x).toBeGreaterThan(1);
    expect(blocked.x).toBeLessThan(1.7);
  }else{
    expect(blocked.x).toBeGreaterThan(238);
    expect(blocked.x).toBeLessThan(239);
  }
}

export function registerWellTests(p:WellCourse){
  test.use({serviceWorkers:'block'});
  test('Well • early Shrine round trip needs no Light or secret and hint does not invent a gate',async({page},info)=>{
    const j=await wellBoot(page);
    expect(await j.boot()).toMatchObject({room:shrine,...dry});
    await p.shrineStartToApproach(j);
    await descend(j,p,info);
    const early=await readWell(page);
    expect(early).toMatchObject({room:well,wellFlag:0,daylight:0,litKey:0,waterRoom:false,futureStone:[true,true],futureVisited:[],savedCache:[]});
    expect(early.abilities).not.toContain('light');
    await p.wellToBowlShadowed(j);
    await p.wellShadowedToBowl(j);
    await j.drive([V],52);
    expect(await readWell(page)).toMatchObject({wellFlag:0,daylight:0,litKey:0,lamp:{lit:false,charge:0},savedCache:[],coins:41});
    await j.capture(info,'well-no-light-near-unlit-bowl');
    await ascend(j,p,info);
    expect((await readWell(page)).abilities).not.toContain('light');
    expect((await j.save()).flags[open]??0).toBe(0);
  });

  test('Well • actually earned Light must be held nearby, then persists separately from daylight',async({page},info)=>{
    test.setTimeout(260_000);
    const j=await wellBoot(page);
    expect(await j.boot()).toMatchObject({room:shrine,...dry});
    await p.lightGiftFromShrineStart(j);
    expect((await readWell(page)).abilities.filter(k=>k==='light')).toEqual(['light']);
    expect((await j.save()).abilities).toContain('light');
    await dismissGift(page,j);
    await p.shrineGiftToApproach(j);
    await descend(j,p);
    await p.wellToBowlShadowed(j);
    const shadow=await readWell(page);
    expect(shadow).toMatchObject({room:well,wellFlag:0,litKey:0,rayBlocked:true,lamp:{lit:false,charge:0}});
    await j.drive([V],42);
    expect(await readWell(page)).toMatchObject({wellFlag:0,litKey:0,lamp:{lit:false,charge:0}});
    await j.capture(info,'well-solid-breaks-ray-with-real-light');
    await p.wellShadowedToBowl(j);
    await j.drive([],70);
    expect(await readWell(page)).toMatchObject({wellFlag:0,litKey:0,lighting:false,lamp:{lit:false,charge:0},rayBlocked:false,savedCache:[]});
    await j.capture(info,'well-idle-unlit-wick');
    await j.drive([V],16);
    const partial=await readWell(page);
    expect(partial).toMatchObject({wellFlag:0,lamp:{lit:false}});
    expect(partial.lamp!.charge).toBeGreaterThan(0);
    await j.drive([],7);
    expect(await readWell(page)).toMatchObject({wellFlag:0,lamp:{lit:false,charge:0}});
    await j.drive([V],36);
    expect(await readWell(page)).toMatchObject({wellFlag:1,litKey:1,daylight:0,lamp:{lit:true},separate:shadow.separate,savedCache:[],coins:41});
    expect(await j.save()).toMatchObject({flags:{[open]:1,[lampKey]:1}});
    await j.capture(info,'well-active-held-light-and-lit-wick');
    await ascend(j,p);
    expect(await j.boot()).toMatchObject({room:shrine,coins:41,hp:5});
    expect((await readWell(page)).abilities.filter(k=>k==='light')).toEqual(['light']);
    await p.shrineStartToApproach(j);
    await descend(j,p);
    expect(await readWell(page)).toMatchObject({wellFlag:1,litKey:1,daylight:0,lamp:{lit:true},savedCache:[]});
    await p.wellBowlToBronzeGate(j);
    // The shortcut is still physically locked with the actual lamp alone.
    await attempt(page,j,L,arena,false,'walk');
  });

  test('Well • a real passive star aura beside the bowl does not replace holding Light',async({page},info)=>{
    const j=await wellBoot(page,{abilities:[...core,'light']},'tg',true);
    expect(await j.boot()).toMatchObject({room:shrine,...dry});
    await p.shrineStartToApproach(j);
    await descend(j,p);
    await p.wellToBowlShadowed(j);
    await p.wellShadowedToBowl(j);
    await j.drive([],85);
    expect(await readWell(page)).toMatchObject({star:true,lighting:true,wellFlag:0,daylight:0,lamp:{lit:false,charge:0}});
    await j.capture(info,'well-real-passive-aura-does-not-light-bowl');
  });

  for(const [bowl,day,label] of [
    [false,false,'neither'],[true,false,'only bowl'],[false,true,'only daylight'],
  ] as const){
    test(`Well • ${label} rejects walk and Dash where the real gate is reachable`,async({browser},info)=>{
      test.setTimeout(220_000);
      for(const side of [well,arena] as const){
        const c=await browser.newContext({serviceWorkers:'block'});
        try{
          const page=await c.newPage();
          const proof=imported(bowl,day,bowl);
          const cryptProof={'crypt:open':1,'lamp:r_crypt:4,13':1,'lamp:r_crypt:25,6':1};
          const j=await wellBoot(page,{room:side===well?shrine:arena,saveId:side===well?shrine:arena,
            bosses:side===arena?['nahang','bronze']:['nahang'],
            flags:side===arena?{...proof,...cryptProof}:proof});
          if(side===arena&&!day){
            // There is no legal Bronze entrance with daylight missing:
            // preserve the real import recovery instead of teleporting.
            // Exact native gate tests isolate the unreachable reverse matrix.
            expect(await j.boot()).toMatchObject({room:'r_crypt',checkpoint:'r_crypt',...dry});
            expect((await j.save()).flags[daylight]??0).toBe(0);
            expect(Number((await j.save()).flags[open]??0)).toBe(Number(bowl));
            continue;
          }
          expect(await j.boot()).toMatchObject({room:side===well?shrine:arena,...dry});
          if(side===well){
            await p.shrineStartToApproach(j);
            await descend(j,p);
            await p.wellBowlToBronzeGate(j);
          }else await p.bronzeStartToWellGate(j);
          const dir=side===well?L:R,to=side===well?arena:well;
          await attempt(page,j,dir,to,false,'walk');
          await j.walk(side===well?4.9:234.4,.24);
          await attempt(page,j,dir,to,false,'dash');
          await j.capture(info,`well-${label.replace(' ','-')}-${side}-true-block`);
        }finally{await c.close();}
      }
    });
  }

  test('Well • historic boolean + daylight opens true walk and Dash both ways before Bronze without waking him',async({page},info)=>{
    const j=await wellBoot(page,{flags:imported(true,true,true)});
    expect(await j.boot()).toMatchObject({room:shrine,...dry});
    await p.shrineStartToApproach(j);
    await descend(j,p);
    expect(await readWell(page)).toMatchObject({room:well,lamp:{lit:true},daylight:1,savedCache:[]});
    await p.wellBowlToBronzeGate(j);
    await attempt(page,j,L,arena,true,'walk');
    expect(await readWell(page)).toMatchObject({room:arena,boss:null,locked:false,cameraLocked:false,hp:5});
    await j.drive([],58); // show the live east landing after its normal seam fade
    expect(await readWell(page)).toMatchObject({room:arena,boss:null,locked:false,cameraLocked:false,hp:5,grounded:true});
    await j.capture(info,'well-prewin-safe-bronze-east-annex-settled');
    await p.bronzeWellToArenaShoulder(j);
    const blocked=await readWell(page);
    expect(blocked).toMatchObject({room:arena,boss:null,locked:false,cameraLocked:false,hp:5});
    expect(blocked.x,'the live post-victory gate still protects the prewin arena').toBeGreaterThan(151);
    expect(blocked.bosses).not.toContain('bronze');
    await j.capture(info,'well-annex-non-bypass-actual-interior-gate');
    await p.bronzeShoulderToWellGate(j);
    await attempt(page,j,R,well,true,'dash');
    await j.walk(4.9,.24);
    await attempt(page,j,L,arena,true,'dash');
    await attempt(page,j,R,well,true,'walk');
    await ascend(j,p);
    expect(await readWell(page)).toMatchObject({room:shrine,hp:5,deaths:0,daylight:1});
  });

  test('Well • a physically closed Tower and Ledger stay inaccessible with every future condition',async({page})=>{
    const j=await wellBoot(page,{abilities:[...core,'light','wall','double','hook'],bosses:[...oldVictories,'shadow'],
      flags:{[open]:1,[daylight]:1,'sim:well':1,'boss:shadow':1,h_ledger_witnessed:1}});
    expect(await j.boot()).toMatchObject({room:shrine,...dry});
    await p.shrineStartToApproach(j);
    await descend(j,p);
    expect(await readWell(page)).toMatchObject({room:well,futureStone:[true,true],futureVisited:[],waterRoom:false});
    await p.wellToBowlShadowed(j);
    await p.wellShadowedToBowl(j);
    expect(await readWell(page)).toMatchObject({room:well,futureStone:[true,true],futureVisited:[],savedCache:[]});
  });

  test('Well • real sleeve detour recognizes the old hidden key without a map hint or a second discovery',async({page},info)=>{
    const j=await wellBoot(page,{abilities:[...core,'light']});
    expect(await j.boot()).toMatchObject({room:shrine,...dry});
    await p.shrineStartToApproach(j);
    await descend(j,p);
    await p.wellToCacheEntry(j);
    const before=await readWell(page);
    expect(before).toMatchObject({savedCache:[],savedWalls:[],shelfWall:[T.BREAK,T.BREAK],coins:41,futureVisited:[]});
    expect(before.concealedCache).toBe(true);
    await j.drive(['KeyM'],1);
    await expect.poll(()=>modalIs(page,'zoomed')).toBe(true);
    await j.drive([],12);
    expect(await readWell(page)).toMatchObject({modal:true,savedCache:[]});
    await j.capture(info,'well-incidental-map-no-hidden-niche-pin');
    await j.drive(['KeyM'],1);
    await j.drive([],5);
    expect(await readWell(page)).toMatchObject({modal:false});
    await j.capture(info,'well-cache-approach-no-route-marker');
    await p.wellGetCache(j);
    const discovered=await readWell(page);
    expect(discovered).toMatchObject({savedCache:found,shelfWall:[T.EMPTY,T.EMPTY],coins:41+p.cacheAmount,futureVisited:[],futureStone:[true,true]});
    expect(discovered.savedWalls.length).toBeGreaterThan(0);
    await j.capture(info,'well-canonical-old-niche-from-behind');
    await p.wellCacheToBowl(j);
    await ascend(j,p);
    await leaveThroughPause(page,j); // normal menu save of an otherwise uncheckpointed discovery
    expect(await j.boot()).toMatchObject({room:shrine,coins:41+p.cacheAmount,hp:5});
    await p.shrineStartToApproach(j);
    await descend(j,p);
    await p.wellToCacheEntry(j);
    await p.wellGetCache(j);
    expect(await readWell(page)).toMatchObject({savedCache:found,savedWalls:discovered.savedWalls,shelfWall:[T.EMPTY,T.EMPTY],coins:41+p.cacheAmount});
  });

  test('Well • trusted Chromium Down at Shrine and Jump back use the authentic roof seam',async({browser},info)=>{
    const c=await browser.newContext({serviceWorkers:'block',viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    try{
      const page=await c.newPage();
      await auditTouches(page);
      const j=await wellBoot(page);
      expect(await j.boot()).toMatchObject({room:shrine,...dry});
      await p.shrineStartToApproach(j);
      await j.walk(47.5,.19);
      for(const floor of [26,29,32]){
        await acceptedTouch(page,j,info,`well-trusted-down-shrine-tread-${floor}`,'down',
          async()=>(await readWell(page)).y===floor);
      }
      await acceptedTouch(page,j,info,'well-trusted-left-shrine-to-well','left',
        async()=>(await readWell(page)).room===well);
      await p.wellMouthToDry(j);
      await p.wellReturnToMouth(j);
      await acceptedTouch(page,j,info,'well-trusted-jump-back-to-shrine','jump',
        async()=>(await readWell(page)).room===shrine);
      await p.shrineArrivalToSafe(j);
      const end=await readWell(page);
      expect(end).toMatchObject({room:shrine,...dry,wellFlag:0,savedCache:[]});
      expect(end.abilities).not.toContain('light');
    }finally{await c.close();}
  });
}

async function modalIs(page:Page,kind:'items'|'zoomed'){
  return page.evaluate(kind=>{
    const p=(window as unknown as Window & {__game:Game}).__game.scene as Play;
    return !!p.modal&&kind in p.modal;
  },kind);
}
async function leaveThroughPause(page:Page,j:WellNative){
  type W=Window & {__game:Game};
  const tap=async(k:string)=>{await j.drive([k],1);await j.drive([],5);};
  await tap('Escape');
  await expect.poll(()=>modalIs(page,'items')).toBe(true);
  await j.drive([],6);
  await tap(U); // wrap from Continue to Exit to Menu
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play,m=p.modal as PauseMenu;
    return m.items()[m.sel];
  })).toBe('Выйти в меню');
  await tap('Enter');
  await tap(U);
  await tap('Enter');
  await j.drive([],40);
  expect((await j.save()).collected).toContain(found[0]);
}
