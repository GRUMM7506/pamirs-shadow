/** Real Camp -> Reed Sea -> old lower shaft, both lanes of the new dry
 * service passage, and genuine return. No actor/position/state mutation
 * after an eligible Continue seed. Tests use the existing native harness. */
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {SaveData} from '../src/game/save';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {D,J,L,R,type WellNative} from './fixtures/well-native';
import {stepDown,straightUp} from './fixtures/measure-native';
import {camp,poplars,reeds,survey,oldReedCache,poplarsBoot,readPoplars,campIntoReeds,groveBackAcrossRoof,reedsBackToCamp,reedsShaftBack} from './fixtures/poplars-native';

test.use({serviceWorkers:'block'});
test.setTimeout(420_000);

type Keys=Array<typeof L|typeof R|typeof D|typeof J>;
type Drive=(keys:Keys,n:number)=>Promise<unknown>;
// The historical checkpoint resolver requires the legitimate late-story
// kit. Keep those receipts/abilities intact and use only ordinary inputs.
const kit:SaveData['abilities']=['dash','pogo','wall','swim','double','hook','light'];
const lateFlags={c_dispatch_done:1,c_caller_met:1,p_return_report_sent:1,'design:post':1,
  'sogd_public:open':1,r_threshold_witnessed:1,'crypt:open':1,r_sogd_shutters:1,
  fann_echo_addressed:1,'design:lift':1,'design:west':1,'design:net':1,'design:rear':1,
  p_watch_route_clear:1,p_watch_route_call:1,'boss:leopard':1,p_watch_route_ready:1,
  pamir_rope_set:1,pamir_relief_done:1,p_return_vane_raised:1};
const noArzu=[survey,'t_survey_bridge','t_survey_reeds','t_survey_route'];
async function lawfulCamp(page:Page){
  // Same progression proof as accepted late-return-guidance copied Camp.
  // Survey quest remains unaccepted and absent, without inventing an old
  // no-ability archive which current Continue must reject.
  return poplarsBoot(page,camp,{abilities:kit,bosses:['serpent','dev','nahang','bronze','dark','leopard'],
    visited:['c_roof','c_underpass','p_return_vane','p_scree','t_basket','t_survey_lookout',camp],
    flags:{...lateFlags,[survey]:0}},'en');
}

function traversal(j:WellNative,drive:Drive){
  const fine=async(to:number,tol=.24)=>{
    for(let i=0;i<100;i++){
      const s=await j.state(),d=to-s.x;
      expect(s,JSON.stringify(s)).toMatchObject({room:reeds,deaths:0});
      if(Math.abs(d)<=tol)return;
      await drive([d>0?R:L],Math.max(1,Math.min(75,Math.floor((Math.abs(d)-tol)*6))));
      await drive([],7);
    }
    throw Error('cannot reach '+to+': '+JSON.stringify(await j.state()));
  };
  const stand=async(f:number)=>{
    const s=await j.state();
    expect(s,JSON.stringify(s)).toMatchObject({room:reeds,bottom:f,grounded:true,hp:5,wet:false,air:600,deaths:0});
    return s;
  };
  const hop=async(dir?:typeof L|typeof R,n=22)=>{
    if(dir){await drive([J,dir],n);await drive([],25);}
    else {await drive([J],34);await drive([],10);}
  };
  const drop=async(f:number)=>{await drive([D,J],2);await drive([],30);return stand(f);};
  // Same ordinary-jump trajectory as the proved local native trace, but
  // source of position here is the previous live room entrance.
  const eastToFirstBank=async()=>{
    await stand(61);await fine(107.55,.10);await stand(61);await hop(L,35);await stand(61);await fine(101.8);
    await fine(90.5);await hop(L,22);await stand(58);await fine(85.5);await stand(58);
  };
  const fastWest=async()=>{
    await hop(L,35);const first=await stand(58);expect(first.x).toBeGreaterThanOrEqual(78);expect(first.x).toBeLessThanOrEqual(81);
    await hop(L,31);const second=await stand(58);expect(second.x).toBeGreaterThanOrEqual(73);expect(second.x).toBeLessThanOrEqual(76);
    await fine(73.40,.12);await stand(58);await hop(L,42);await stand(58);await fine(68.5);await stand(58);
  };
  const toOldSwarmBay=async()=>{
    await fine(56.5);await stand(58);
    for(const f of [55,52,49]){await hop();await stand(f);}
    await hop(L,28);await stand(46);await fine(52.5);await stand(46);
  };
  const oldBayToWestBank=async()=>{
    await fine(56.5);await drive([],25);await stand(49);
    for(const f of [52,55,58])await drop(f);
    await fine(68.5);await stand(58);
  };
  const dryMissEast=async()=>{
    // Deliberate failure to take the elevated repaired boards; lower stone
    // bed catches the hero. Recovery needs one ordinary hop, never Double.
    await fine(71.5);await drive([],25);await stand(61);
    await fine(81.2);await stand(61);
    await hop(R,22);await stand(58);await fine(85.5);await stand(58);
  };
  const eastBankToOldLanding=async()=>{
    await fine(91.5);await drive([],25);await stand(61);
    await fine(102.35,.10);await stand(61);await hop(R,35);await stand(61);
    await fine(108.5);await stand(61);
  };
  return {fine,stand,hop,drop,eastToFirstBank,fastWest,toOldSwarmBay,oldBayToWestBank,dryMissEast,eastBankToOldLanding};
}

async function mounted(page:Page){
  return page.evaluate(({solid,oneWay,empty})=>{
    const p=(window as unknown as {__game:Game}).__game.scene as Play;
    const boards=[[55,57,49],[55,57,52],[55,57,55],[73,75,58],[78,80,58]];
    return {id:p.def.id,shape:p.def.footprint?.join('/'),
      falseRock:Array.from({length:510},(_,i)=>p.map.get(i%30,34+Math.floor(i/30))).every(t=>t===solid),
      boards:boards.every(([a,b,y])=>Array.from({length:b-a+1},(_,i)=>p.map.get(a+i,y)).every(t=>t===oneWay)),
      floor:Array.from({length:15},(_,i)=>p.map.get(71+i,61)).every(t=>t===solid),
      passage:[[56,48],[68,56],[80,60],[98,60]].every(([x,y])=>p.map.get(x,y)===empty),
      signs:p.def.ents?.filter(e=>e.type==='sign'&&((e.x===56&&e.y===48)||(e.x===98&&e.y===60))).length,
      abilities:[...p.save.abilities],
      entry:p.map.get(103,67)===empty&&p.map.get(106,67)===empty,
    };
  },{solid:T.SOLID,oneWay:T.ONEWAY,empty:T.EMPTY});
}

/** Lawful historical Camp arrival through live eastern seam and old first shaft;
 * optional old purse is earned in the historical separate blind chamber. */
async function reachEastLanding(page:Page,j:WellNative,collect:boolean,info:TestInfo){
  const initial=await readPoplars(page);
  expect(initial).toMatchObject({room:camp,checkpoint:camp,abilities:kit,hp:5,deaths:0});
  for(const key of noArzu)expect(initial.flags[key]??0,key).toBe(0);
  expect(initial.flags['design:post']).toBe(1);expect(initial.flags.p_return_report_sent).toBe(1);
  await campIntoReeds(j);
  expect(await mounted(page)).toEqual({id:reeds,shape:'00100/11111/01001/01111',falseRock:true,boards:true,floor:true,passage:true,signs:2,abilities:kit,entry:true});
  await j.walk(141.5,.23);
  for(const f of [31,34,37,40,43])await stepDown(j,reeds,f);
  if(collect){
    await j.walk(134.5,.23);
    for(const f of [46,49,52])await stepDown(j,reeds,f);
    const before=await readPoplars(page);
    expect(before.oldReedPurseExists).toBe(true);
    expect(before.collected).not.toContain(oldReedCache);
    await j.walk(127.4,.23);
    await j.drive([],25);
    const paid=await readPoplars(page);
    expect(paid.coins).toBe(before.coins+5);
    expect(paid.collected).toEqual([...before.collected,oldReedCache]);
    expect((await j.save()).collected.filter(k=>k===oldReedCache)).toHaveLength(1);
    await j.capture(info,'reed-service-old-blind-purse');
    await j.walk(134.5,.23);
    for(const f of [49,46,43])await straightUp(j,reeds,f);
  }
  await j.walk(142.65,.23);
  for(const f of [46,49,52,55,58])await stepDown(j,reeds,f);
  await j.walk(134.5,.23);await j.drive([],22);await j.stand(reeds,61);
  await j.walk(108.5,.23);return j.stand(reeds,61);
}

async function unchangedServiceProgress(page:Page,before:Awaited<ReturnType<typeof readPoplars>>){
  const after=await readPoplars(page);
  expect(after).toMatchObject({room:reeds,abilities:kit,coins:before.coins,collected:before.collected,flags:before.flags,checkpoint:camp,writes:before.writes,hp:5,deaths:0});
  expect(after.flags['design:tugai_reeds_find']).toBeUndefined();
  for(const key of noArzu)expect(after.flags[key]??0,key).toBe(0);
}

test('Reed Sea service • lawful Camp entry, three actual boards, missed fall/dry recovery, old purse once and real Poplars return',async({page},info)=>{
  const j=await lawfulCamp(page);
  await j.boot();await reachEastLanding(page,j,true,info);
  const savedPurse=await readPoplars(page);
  const route=traversal(j,(keys,n)=>j.drive(keys,n));
  await route.eastToFirstBank();await route.fastWest();
  await j.capture(info,'reed-service-three-real-board-jumps');
  await route.toOldSwarmBay();await j.capture(info,'reed-service-old-western-chamber');
  await route.oldBayToWestBank();await route.dryMissEast();
  await j.capture(info,'reed-service-dry-catch-return');
  await route.eastBankToOldLanding();await unchangedServiceProgress(page,savedPurse);
  // The local optional route is a real practical connector to the old
  // destination, so prove it reaches the ordinary reciprocal entrance.
  await j.walk(104.5,.25);await j.drive([],20);await j.stand(reeds,64);
  await j.through([D,J],poplars,85);await j.drive([],24);await j.stand(poplars,2);
  await j.capture(info,'reed-service-actual-grove');
  await groveBackAcrossRoof(j);await reedsBackToCamp(page,j);
  const end=await readPoplars(page);
  expect(end).toMatchObject({room:camp,abilities:kit,coins:savedPurse.coins,collected:savedPurse.collected,flags:savedPurse.flags,hp:5,deaths:0});
  await j.boot();expect((await readPoplars(page)).room).toBe(camp);
  await campIntoReeds(j);
  expect(await readPoplars(page)).toMatchObject({oldReedPurseExists:false,coins:savedPurse.coins,collected:savedPurse.collected});
  expect((await j.save()).collected.filter(k=>k===oldReedCache)).toHaveLength(1);
  await j.through([R],camp,180);await j.drive([],22);await j.stand(camp,11);
});

test('Reed Sea service • trusted portrait touch across both local lanes after genuine Camp entry',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();
    await auditTouches(page);
    const j=await lawfulCamp(page);
    await j.boot();await reachEastLanding(page,j,false,info);
    const before=await readPoplars(page),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const ui=await audit();const t=new FannTouch(page,await ctx.newCDPSession(page));
    const drive:Drive=async(keys,n)=>{
      try {
        if(keys.includes(L)||keys.includes(R)||keys.includes(D))
          await t.stick(keys.includes(L)?-43:keys.includes(R)?43:0,keys.includes(D)?43:0);
        if(keys.includes(J))await t.button('jump');
        const mask=keys.reduce((m,k)=>m|(k===J?BIT.jump:k===L?BIT.left:k===R?BIT.right:BIT.down),0);
        // Require the complete local-play mask, not merely the subset
        // requested, so a stale diagonal/button cannot fake a successful hop.
        await page.waitForFunction(({mask,bits})=>((window as unknown as FannWindow).__game.input.touchMask&bits)===mask,
          {mask,bits:BIT.jump|BIT.left|BIT.right|BIT.down});
        return await j.drive([],n);
      }finally{if(keys.length)await t.releaseAtNextFrame();}
    };
    // The previous Camp/shaft is physical keyboard setup; the whole new
    // local route below is trusted touch only, with no key events/teleport.
    const route=traversal(j,drive);
    await route.eastToFirstBank();await route.fastWest();await route.toOldSwarmBay();
    await route.oldBayToWestBank();await route.dryMissEast();await route.eastBankToOldLanding();
    await unchangedServiceProgress(page,before);
    const end=await audit();
    expect(end.synthetic).toBe(0);expect(end.keyboard).toBe(ui.keyboard);
    expect(end.maxActive).toBeGreaterThanOrEqual(2);
    expect(end.trusted.pointerdown??0).toBeGreaterThan(ui.trusted.pointerdown??0);
    await j.capture(info,'reed-service-trusted-portrait-real-recovery');
    // Actual old outward route from the physical end of the touch trial.
    await reedsShaftBack(page,j);await j.through([R],camp,180);await j.drive([],22);await j.stand(camp,11);
  }finally{await ctx.close();}
});
