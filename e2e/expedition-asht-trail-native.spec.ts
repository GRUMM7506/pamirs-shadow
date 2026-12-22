import {expect,test,type Page} from '@playwright/test';
import {BIT} from '../src/engine/input';
import type {Game} from '../src/game/game';
import type {Loop} from '../src/engine/loop';
import type {Play} from '../src/game/play';
import type {Title} from '../src/ui/title';
import {auditTouches,FannTouch,type FannWindow} from './fann-input';
import {L} from './fixtures/well-native';
import {downTowardOldGrotto,enterTrail,healthy,holdAtCover,lamb,pier,returnPier,secret,
  toPierCover,trail,trailBoot,trailCloseMap,trailFlockToExit,trailMap,trailRead,trailStored,trailWalkToFlock} from './fixtures/asht-trail-native';

test.use({serviceWorkers:'block'});

test('132 Trail • hidden Pier internal face, real ordinary dry round trip and map only after discovery',async({page},info)=>{
  const j=await trailBoot(page),old=await trailStored(page);
  await toPierCover(j);
  expect(await trailRead(page,true)).toMatchObject({room:pier,feet:11,...healthy,abilities:[],face:true,preview:null,
    passage:{},secret:false,lamb:0,collected:old.collected});
  expect(await trailMap(page,j)).toEqual({cells:0,doors:0});
  await j.capture(info,'132-map-has-no-Asht-room-or-secret-face-before-first-crossing');
  await trailCloseMap(j);await j.capture(info,'132-real-Pier-west-wall-before-deliberate-entry');
  await enterTrail(j,async()=>{
    expect(await trailRead(page)).toMatchObject({room:trail,secret:false,lamb:0});
  });
  const arrived=await trailRead(page,true);
  expect(arrived).toMatchObject({room:trail,feet:28,...healthy,abilities:[],face:true,hiddenDef:true,secret:true,lamb:0,
    preview:null,coins:old.coins,shards:old.heartShards,neverPasture:true});
  expect(arrived.collected.filter(k=>k===secret)).toEqual([secret]);
  expect(Object.values(arrived.passage)).toEqual([1]);
  const after=await trailMap(page,j);
  expect(after.cells).toBe(11);expect(after.doors).toBeGreaterThan(0);
  await j.capture(info,'132-map-reveals-the-real-trail-after-legs-find-it');
  await trailCloseMap(j);await j.capture(info,'132-grounded-entrance-with-secret-room-now-visited');
  await returnPier(j);
  expect(await trailRead(page,true)).toMatchObject({room:pier,feet:11,...healthy,secret:true,lamb:0,preview:null,neverPasture:true});
  expect((await trailStored(page)).collected.filter((k:string)=>k===secret)).toEqual([secret]);
});

test('132 Trail • active Light and Sense do not disclose the entrance or mint the receipt while outside',async({page},info)=>{
  const j=await trailBoot(page,{abilities:['light'],amulets:['sense'],equipped:['sense'],lightMax:6});
  await toPierCover(j);
  await j.walk(33.75,.22);
  const outside=await holdAtCover(page,j);
  expect(outside).toMatchObject({room:pier,feet:11,...healthy,lighting:true,sense:true,preview:null,senseGlints:0,
    passage:{},secret:false,lamb:0,coins:41,cover:1});
  expect(outside.visits).not.toContain(trail);
  expect(await trailMap(page,j)).toEqual({cells:0,doors:0});
  await j.capture(info,'132-no-faint-door-or-chart-mark-even-with-Sense-and-charog');
  await trailCloseMap(j);
  expect((await trailStored(page)).collected).not.toContain(secret);
});

test('132 Trail • real native sheep and lamb are distinct; contact flags only this lamb once and walks back',async({page},info)=>{
  const j=await trailBoot(page,{flags:{'lamb:pasture':1,'q:asht_water':1}});
  const old=await trailStored(page);
  await toPierCover(j);await enterTrail(j);await trailWalkToFlock(j);
  const bank=await trailRead(page,true);
  expect(bank).toMatchObject({room:trail,feet:43,...healthy,secret:true,lamb:0,coins:old.coins,
    progress:{'lamb:pasture':1},neverPasture:true});
  expect(bank.headcount.length).toBe(2);
  expect(bank.headcount.every(o=>o.f===43&&!o.enemy&&o.damage===0)).toBe(true);
  expect(bank.young).toHaveLength(1);
  expect(bank.young[0]).toMatchObject({f:43});
  await j.capture(info,'132-lamb-discrete-and-two-real-nonhostile-sheep-below-the-ridge');
  await j.walk(116.5,.22);await j.drive([],85);
  const found=await trailRead(page);
  expect(found).toMatchObject({room:trail,feet:43,...healthy,lamb:1,young:[],coins:old.coins,shards:old.heartShards,
    progress:{'lamb:pasture':1,[lamb]:1},flags:{'q:asht_water':1,'fixture:unrelated':9},neverPasture:true});
  expect((await trailStored(page)).flags[lamb]).toBe(1);
  await j.walk(113.6,.28);await j.drive([L],56);
  const west=await trailRead(page,true);
  expect(west).toMatchObject({room:trail,seal:false,preview:null,neverPasture:true,...healthy});
  await trailFlockToExit(j);await returnPier(j);await j.capture(info,'132-return-into-dry-Pier-after-an-actual-lamb-rescue');
  await j.boot();await toPierCover(j);await enterTrail(j);await trailWalkToFlock(j);await j.walk(116.5,.23);
  expect(await trailRead(page)).toMatchObject({lamb:1,young:[],progress:{'lamb:pasture':1,[lamb]:1},
    coins:old.coins,shards:old.heartShards,flags:{'q:asht_water':1}});
  expect((await trailStored(page)).collected.filter((k:string)=>k===secret)).toEqual([secret]);
});

test('132 Trail • archived lamb and receipt do not discover the open western neighbor or add another reward',async({page})=>{
  const j=await trailBoot(page,{coins:109,heartShards:2,collected:['historic:other-slot-item','coins:l_pier:deck',secret],
    flags:{[lamb]:1,'lamb:pasture':1}});
  const old=await trailStored(page);
  await toPierCover(j);await enterTrail(j);await trailWalkToFlock(j);
  expect(await trailRead(page,true)).toMatchObject({room:trail,feet:43,...healthy,headcount:[expect.any(Object),expect.any(Object)],
    young:[],secret:true,lamb:1,coins:109,shards:2,collected:old.collected,seal:false,neverPasture:true});
  await trailFlockToExit(j);await returnPier(j);
  expect((await trailStored(page)).collected.filter((k:string)=>k===secret)).toEqual([secret]);
});

test('132 Trail • previous dry Pier-to-Grotto path remains real and does not disclose Asht',async({page},info)=>{
  const j=await trailBoot(page);
  await toPierCover(j);
  await downTowardOldGrotto(page,j);
  const s=await trailRead(page,true);
  expect(s).toMatchObject({room:'l_ruinsub',hp:5,air:600,deaths:0,abilities:[],secret:false,lamb:0,passage:{}});
  expect(s.visits).not.toContain(trail);
  await j.capture(info,'132-old-dry-Pier-Grotto-mouth-unchanged');
});

test('132 Trail • trusted one-thumb walks through both hidden faces without active abilities',async({browser,baseURL},info)=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:667,height:375},isMobile:true,hasTouch:true,
    deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await ctx.newPage();await auditTouches(page);
    const j=await trailBoot(page,{},'tg');await toPierCover(j);
    const recent=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const before=await recent(),touch=new FannTouch(page,await ctx.newCDPSession(page));
    for(const [sign,room] of [[-1,trail],[1,pier]] as const){
      await touch.stick(sign*45,0);await touch.mask(sign<0?BIT.left:BIT.right);
      for(let i=0;i<26;i++){
        const s=await trailRead(page);
        if(s.room===room&&(room!==trail||s.secret))break;
        await j.drive([],7);
      }
      await touch.release(false,n=>j.drive([],n));await j.drive([],20);
      expect(await trailRead(page)).toMatchObject({room,...healthy,abilities:[],secret:true,lamb:0});
    }
    const after=await recent();
    expect(after).toMatchObject({synthetic:0,keyboard:before.keyboard,maxActive:1});
    expect(after.trusted.pointerdown??0).toBeGreaterThanOrEqual((before.trusted.pointerdown??0)+2);
    await j.capture(info,'132-actual-trusted-one-thumb-hides-and-rejoins-the-Pier');
  }finally{await ctx.close();}
});

type ClassicWindow=Window&{__game:Game;__loop:Loop};
async function openOldSlot(page:Page){
  await page.addInitScript(()=>{
    let loop:Loop;
    Object.defineProperty(window,'__loop',{configurable:true,get:()=>loop,set:(v:Loop)=>{loop=v;v.stop();}});
    localStorage.setItem('pamir_shadow_last','0');
    localStorage.setItem('pamir_shadow_settings',JSON.stringify({lang:'ru',music:0,sfx:0,keysAsked:true}));
    localStorage.setItem('pamir_shadow_slot_0',JSON.stringify({
      version:3,room:'a_trail',saveId:'a_trail',coins:11,flags:{},abilities:[],difficulty:'normal',visited:['a_trail'],
    }));
    localStorage.setItem('expedition4:pamir_shadow_slot_0',JSON.stringify({
      version:3,room:'l_pier',saveId:'l_pier',coins:91,flags:{'lamb:trail':1},abilities:[],difficulty:'normal',visited:['l_pier'],
      collected:['secret:a_trail:23,9'],
    }));
  });
  await page.goto('/?world=classic&hd=1');await page.waitForFunction(()=>!!(window as unknown as ClassicWindow).__loop);
  const advance=(n:number)=>page.evaluate(n=>{const g=(window as unknown as ClassicWindow).__game;while(n-->0)g.update();},n);
  await advance(16);
  await page.keyboard.down('Enter');await advance(1);await page.keyboard.up('Enter');await advance(10);
  if(await page.evaluate(()=>((window as unknown as ClassicWindow).__game.scene as Title).page==='news')){
    await page.keyboard.down('Escape');await advance(1);await page.keyboard.up('Escape');await advance(5);
  }
  await page.keyboard.down('Enter');await advance(1);await page.keyboard.up('Enter');await advance(15);
  await page.waitForFunction(()=>{const g=(window as unknown as ClassicWindow).__game;if(!(g.scene as Play).def)g.update();return !!(g.scene as Play).def;});
  await advance(18);
  return page.evaluate(()=>{
    const p=(window as unknown as ClassicWindow).__game.scene as Play;
    return {room:p.def.id,width:p.def.w,hidden:p.def.secret,coins:p.save.coins,flag:p.save.flags['lamb:trail']??0,seen:p.save.collected};
  });
}
test('132 Trail • the normal Classic Continue keeps its historical one-cell room and isolated slot',async({page})=>{
  expect(await openOldSlot(page)).toMatchObject({room:trail,width:1,hidden:true,coins:11,flag:0,seen:[]});
  expect(await trailStored(page)).toMatchObject({coins:91,flags:{[lamb]:1},collected:[secret]});
});
