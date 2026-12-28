import {expect,test,type Page} from '@playwright/test';
import type {Game} from '../src/game/game';
import type {Play} from '../src/game/play';
import {BIT} from '../src/engine/input';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {oldRear,BACK,BOSS,HOOK,oldBosses,oldFlags,historic,trackRead,dropTrack,trackInventory,type TrackNative,type Stroke} from './fixtures/pamir-track-native';
import {oldRearToMiddle} from './fixtures/beacon-native';
import {J,L,R,U} from './fixtures/well-native';

test.use({serviceWorkers:'block'});
test.setTimeout(240_000);

const middle=[70,76,82,88,94,100,106,112,118] as const;
const targets=[117.5,111.5,105.5,99.5,93.5,87.5,81.5,75.5,69.5];
const slot='expedition4:pamir_shadow_slot_0';
const read=async(page:Page)=>page.evaluate(slot=>{
  const p=(window as unknown as {__game:Game}).__game.scene as Play,z=p.player,a=z.aimAnchor(p);
  return {
    room:p.def.id,x:z.cx/16,f:z.bottom/16,cy:z.cy/16,ground:z.onGround,physicalGround:z.body.onGround(p.map),oneWay:p.map.oneWayBelow(z.x,z.bottom,z.body.w),vy:z.body.vy,state:z.state,roomTime:p.roomTime,
    hp:p.hp,deaths:p.save.deaths,air:z.air,wet:z.inWater,clip:p.map.solidRect(z.x,z.y,z.body.w,z.body.h),
    aim:a?a.y/16:null,hook:z.state==='hook'?z.hookTarget!.y/16:null,
    rings:p.anchors().map(a=>({x:a.x/16,y:a.y/16,active:a.active})),
    stored:localStorage.getItem(slot),
  };
},slot);

async function bottom(j:TrackNative){
  // Ordinary Continue from the already-proven historic Rear checkpoint;
  // actually descend all north and middle treads using the old controller.
  await oldRearToMiddle(j);
  for(const f of [118,124])await dropTrack(j,BACK,f);
  await j.walk(47.3,.14);await j.stand(BACK,124);
}

async function oldReturn(j:TrackNative){
  const start=await read(j.page);
  for(const f of [...middle].reverse()){
    await j.drive([J],13);await j.drive([],1);
    await j.page.keyboard.down(J);
    try{
      await j.drive([],1);
      for(let n=0;n<80;n++){
        // onGround is sampled before movement in Player.update; use actual
        // body support at the intended one-way tread, not a stale flag or a
        // one-pixel near miss. Stop the clock at the first genuine contact.
        const s=await read(j.page);
        if(s.physicalGround&&s.oneWay&&s.f===f)break;
        await j.drive([],1);
      }
      const landed=await read(j.page);
      expect(landed,JSON.stringify(landed)).toMatchObject({room:BACK,f,physicalGround:true,oneWay:true,clip:false,hp:5,deaths:0,wet:false,air:600});
    }finally{await j.page.keyboard.up(J);}
    await j.drive([],1);
    expect(await read(j.page)).toMatchObject({room:BACK,f,ground:true,physicalGround:true,oneWay:true,clip:false,hp:5,deaths:0,wet:false,air:600});
  }
  const end=await read(j.page);
  return end.roomTime-start.roomTime;
}

async function upwardChain(j:TrackNative,stroke:Stroke=j.drive,steer=true){
  let last=Infinity;const seen:number[]=[];
  const start=await read(j.page);await stroke([U],1);
  for(let n=0;n<700;n++){
    const s=await read(j.page);
    if(s.physicalGround&&s.oneWay&&s.f===70){
      await stroke([],1);
      expect(s).toMatchObject({room:BACK,hp:5,deaths:0,wet:false,air:600,clip:false});
      return {frames:s.roomTime-start.roomTime,seen};
    }
    if(s.aim!=null&&s.aim<last&&s.aim<s.cy){
      await stroke([U,'KeyC'],1);
      const pulled=await read(j.page);
      expect(pulled.state).toBe('hook');expect(pulled.hook).toBe(s.aim);
      last=s.aim;seen.push(last);await stroke([U],1);
    }else{
      const dx=47.5-s.x;
      await stroke(steer&&Math.abs(dx)>.5?[U,dx>0?R:L]:[U],1);
    }
  }
  throw Error('Real middle ascent did not reach original f70: '+JSON.stringify(await read(j.page)));
}

test('Rear • actual historic Continue, old middle return and one-third faster real upward hooks, same gates and inventory',async({page},info)=>{
  const j=await oldRear(page);await bottom(j);
  const start=await read(page),inventory=trackInventory(await trackRead(page)),originalGates=(await trackRead(page)).gates;
  expect(start.rings).toHaveLength(9);expect(start.rings.every(r=>!r.active)).toBe(true);
  const old=await oldReturn(j);
  // Genuine same dry route down to the same bottom shelf; do not change
  // the player's abilities, any bridge, position, or durable receipt.
  for(const f of [...middle.slice(1),124])await dropTrack(j,BACK,f);
  await j.walk(47.3,.14);await j.stand(BACK,124);
  const faster=await upwardChain(j);
  expect(faster.seen).toEqual(targets);
  expect(faster.frames).toBeLessThanOrEqual(old*2/3);
  expect(trackInventory(await trackRead(page))).toEqual(inventory);
  expect((await trackRead(page)).gates).toEqual(originalGates);
  expect((await read(page)).stored).toBe(start.stored);
  await j.capture(info,'rear-late-rings-at-existing-top-brace');
});

test('Rear • cold archived first arrival: forged Hook flag or missing Leopard does not spawn new rings',async({browser,baseURL})=>{
  for(const missing of ['hook','leopard'] as const){
    const ctx=await browser.newContext({baseURL,serviceWorkers:'block'});
    try{
      const page=await ctx.newPage(),flags={...oldFlags,[HOOK]:1,[BOSS]:missing==='leopard'?('1' as unknown as number):1};
      const j=await oldRear(page,{flags,bosses:missing==='leopard'?oldBosses.filter(b=>b!=='leopard'):oldBosses,
        abilities:missing==='hook'?historic.filter(a=>a!=='hook'):historic});
      await bottom(j);
      expect((await read(page)).rings).toEqual([]);
      await oldReturn(j);await j.stand(BACK,70);
    }finally{await ctx.close();}
  }
});

test('Rear • trusted portrait touch: release after one hook onto old f118, fresh two-finger retry',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);const j=await oldRear(page);await bottom(j);
    const initial=await read(page),audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit),base=await audit();
    const touch=new FannTouch(page,await ctx.newCDPSession(page));let held=0;
    const stroke:Stroke=async(keys,n)=>{
      const dx=keys.includes(L)?-42:keys.includes(R)?42:0,dy=keys.includes(U)?-42:0;
      const bits=(dx<0?BIT.left:dx>0?BIT.right:0)|(dy<0?BIT.up:0)|(keys.includes('KeyC')?BIT.dash:0);
      if(bits!==held){
        if(held)await touch.releaseAtNextFrame();
        await page.waitForFunction(()=>(window as unknown as FannWindow).__game.input.touchMask===0);
        if(dx||dy)await touch.stick(dx,dy);
        if(keys.includes('KeyC'))await touch.button('dash');
        if(bits)await touch.mask(bits);
        held=bits;
      }
      await j.drive([],n);
    };
    await stroke([U,'KeyC'],1);expect((await read(page)).hook).toBe(117.5);
    await stroke([],80);
    expect(await read(page)).toMatchObject({room:BACK,f:118,ground:true,hp:5,deaths:0,clip:false});
    await j.capture(info,'rear-missed-chain-existing-catch');
    const retry=await upwardChain(j,stroke,false);
    expect(retry.seen).toEqual(targets.slice(1));
    expect(await audit()).toMatchObject({keyboard:base.keyboard,synthetic:0,maxActive:2});
    expect((await read(page)).stored).toBe(initial.stored);
    await j.capture(info,'rear-trusted-touch-retry-top-brace');
  }finally{await ctx.close();}
});
