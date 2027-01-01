import { quietPassages } from './quiet-passages';
import {expect,test,type Page,type TestInfo} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import type {MineCounterweight} from '../src/game/entities/mine-counterweight';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {D,J,L,R,U,type WellNative} from './fixtures/well-native';
import {ascendOrdinary,enterMineFromPool,hatch,mine,mineBoot,readMine,readMineCounterweight,returnToPool} from './fixtures/mine-native';
import {pool} from './fixtures/pool-native';
quietPassages();

test.use({serviceWorkers:'block'});
type W=Window&{__game:Game};
async function course(page:Page,j:WellNative,info:TestInfo,phone:boolean){
  await enterMineFromPool(page,j);await j.walk(22.5,.22);await ascendOrdinary(j,[76]);await j.walk(22.5,.22);
  const start=await readMine(page),raw=await j.save();
  const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
  const beforeAudit=phone?await audit():null;
  const touch=phone?new FannTouch(page,await page.context().newCDPSession(page)):null;
  const state=()=>readMineCounterweight(page);let held:string[]=[],current=await state();
  const apply=async(want:string[])=>{
    if(want.length===held.length&&want.every(k=>held.includes(k)))return;
    if(touch){
      if(held.length)await touch.releaseAtNextFrame();
      await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
      const x=want.includes(L)?-45:want.includes(R)?45:0,y=want.includes(U)?-45:want.includes(D)?45:0;
      if(x||y)await touch.stick(x,y);if(want.includes(J))await touch.button('jump');
      if(want.length)await touch.mask((x<0?BIT.left:x>0?BIT.right:0)|(y<0?BIT.up:y>0?BIT.down:0)|(want.includes(J)?BIT.jump:0));
    }else{
      for(const k of held)if(!want.includes(k))await page.keyboard.up(k);
      for(const k of want)if(!held.includes(k))await page.keyboard.down(k);
    }
    held=[...want];
  };
  const accept=async(want:string[])=>{
    current=await state();expect(current).toMatchObject({room:mine,active:true,wet:false,hp:5,deaths:0,kit:[]});
    expect(current.py).toBe(current.solidY);if(phone&&want.length)expect(current.device).toBe('touch');
  };
  const step=async(keys:string[],n=1)=>{await apply(keys);await j.drive([],n);await accept(keys);};
  const until=async(kind:'less'|'more'|'dock'|'floor',goal:number,n:number,keys:string[]=[])=>{
    await apply(keys);
    const got=await page.evaluate(({kind,goal,n})=>{
      const g=(window as unknown as W).__game,p=g.scene as Play,q=p.player;
      const match=()=>{
        const c=p.ents.find(e=>'target'in e&&'riding'in e&&'solid'in e&&e.x===12*16&&e.w===4*16) as MineCounterweight|undefined;
        if(!c)throw Error('missing real mine cage');
        return kind==='less'?q.cx/16<=goal:kind==='more'?q.cx/16>=goal:kind==='dock'?c.y/16===goal:q.onGround&&q.bottom/16===goal;
      };
      for(let i=0;i<n&&!match();i++){
        g.update();if(p.def.id!=='k_exit'||p.hp!==5||q.inWater||p.save.deaths!==0)throw Error('unsafe mine motion');
      }
      return match();
    },{kind,goal,n});
    await accept(keys);expect(got,JSON.stringify(current)).toBe(true);
  };
  const walk=async(to:number)=>{
    const dir=to>current.x?1:-1;
    await until(dir===1?'more':'less',to-dir*.35,120,[dir===1?R:L]);await step([],7);
    expect(Math.abs(current.x-to)).toBeLessThanOrEqual(.5);
  };
  const ride=async(from:number,to:number)=>{
    const at=current.frame;
    if(current.py!==from){await step([U]);await walk(16.7);await until('dock',from,100);await step([],1);}
    await walk(15);expect(current).toMatchObject({f:from,ground:true,riding:true});
    await j.capture(info,`mine-cage-board-${from}`);
    await step([U]);await until('dock',to,100);expect(current.f).toBe(to);
    await j.capture(info,`mine-cage-arrives-${to}`);
    await step([],1);await walk(22.5);expect(current).toMatchObject({f:to,ground:true});
    return current.frame-at;
  };
  try{
    expect(current).toMatchObject({f:76,py:49,target:49,active:true,kit:[]});
    const rise=await ride(76,49);expect(rise).toBeLessThanOrEqual(214); // old actual Player ascent 306 ticks
    await ride(49,76); // optional convenience; no claim that descent is faster
    // Deliberately step away from the upward cage; the dry original railbed
    // catches the miss, after which the old route is immediately available.
    await walk(15);await step([U]);await step([],20);await until('less',10.8,100,[L]);await step([],110);
    expect(current).toMatchObject({f:79,ground:true});await walk(22.5);
    await until('floor',76,65,[J]);await step([],1);expect(current).toMatchObject({f:76,ground:true});
    await j.capture(info,'mine-real-miss-then-old-stair');
    const after=await readMine(page);expect(after).toMatchObject({flags:start.flags,writes:start.writes,coins:start.coins,collected:start.collected,hasReward:false,found:false});
    expect(await j.save()).toEqual(raw);
    // Leave the old tread deliberately; ordinary floor and Pool remain reachable.
    await step([D,J]);await until('floor',79,60);await step([],1);
    if(phone){const a=await audit();expect(a.keyboard).toBe(beforeAudit!.keyboard);expect(a.synthetic).toBe(0);expect(a.maxActive).toBeGreaterThanOrEqual(2);}
  }finally{await apply([]);}
  await returnToPool(j);
}

test('Old Mine counterweight: earned historical hatch, no-kit call, actual lift, optional descent and dry retry',async({page},info)=>{
 const j=await mineBoot(page,pool,{abilities:[],flags:{[hatch]:1}},'en');await j.boot();await course(page,j,info,false);
});

test.describe('Old Mine counterweight: trusted portrait touch',()=>{
 test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 test('call and board with actual touch, return and rejoin old ladder',async({page},info)=>{
   await auditTouches(page);
   const j=await mineBoot(page,pool,{abilities:[],flags:{[hatch]:1}},'en');await j.boot();await course(page,j,info,true);
   expect(await page.evaluate(()=>(window as unknown as FannWindow).__view().rot)).toBe(true);
 });
});
