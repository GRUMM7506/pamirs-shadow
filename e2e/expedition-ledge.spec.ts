import { expect, test, type Page } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import { touchPoints } from './touch-points';
import { auditTouches,type FannWindow } from './fann-input';

type W = Window & { __game: Game; __loop: Loop };
type RouteStart = {
  abilities?: string;
  extraFlags?: Record<string, number>;
  eagleCrags?: boolean;
};
async function route(page: Page, secured: boolean, start: RouteStart = {}) {
  const firstRoom = start.eagleCrags ? 'v_top' : 'v_cliff';
  await page.goto('/?world=expedition&room='+firstRoom+'&ab='+(start.abilities??'dash,pogo'));
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(({open, flags, firstRoom}) => {
    const w = window as unknown as W;
    w.__loop.stop();
    const p = w.__game.scene as Play;
    p.save.flags.v_river_sluice = 1;
    p.save.flags.v_cliff_braced = 1;
    if (open) p.save.flags.v_river_crossing = 1;
    Object.assign(p.save.flags,flags);
    // Start on the existing approach; no teleport across any seam.
    if(firstRoom==='v_cliff')p.loadRoom('v_cliff', { x: 76.5 * 16 - 5, y: 9 * 16 - 22 });
    else p.loadRoom('v_top',{x:49.4*16-p.player.body.w/2,y:45*16-p.player.body.h});
  },{open:secured,flags:start.extraFlags,firstRoom});
  const tick = (n = 0) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
    const p = g.scene as Play;
    p.banner = null;
    if (n === -1) g.render(1);
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      grounded: p.player.onGround, hp: p.hp, coins: p.save.coins,
      abilities: [...p.save.abilities], collected: [...p.save.collected], visited: [...p.save.visited],
      flags:{...p.save.flags},fake:p.fakeAlpha,deaths:p.save.deaths,wallDir:p.player.wallDir,
    };
  }, n);
  const chord = async (keys: string[], n: number, settle = 0) => {
    for (const k of keys) await page.keyboard.down(k);
    try { await tick(n); } finally { for (const k of keys) await page.keyboard.up(k); }
    return tick(settle);
  };
  const walkTo = async (x: number) => {
    for (let i = 0; i < 40; i++) {
      const s = await tick();
      if (Math.abs(x - s.x) < .18) return;
      await chord([x > s.x ? 'ArrowRight' : 'ArrowLeft'],
        Math.max(2, Math.min(28, Math.floor((Math.abs(s.x - x) - .18) * 6))), 5);
    }
    throw new Error('Could not reach x=' + x + ': ' + JSON.stringify(await tick()));
  };
  await tick(12);
  return { tick, chord, walkTo };
}

test('Карниз — закреплённый настил открывает верх Обрыва и даёт вернуться вниз', async ({ page }, info) => {
  for (const secured of [false, true]) {
    const { tick, chord } = await route(page, secured);
    for (let i = 0; i < 4 && (await tick()).room === 'v_cliff'; i++) await chord(['Space'], 36, 12);
    const peak = await tick();
    expect(peak.room).toBe(secured ? 'v_ledge' : 'v_cliff');
    expect(peak.hp).toBe(5);
    expect(peak.abilities).toEqual(['dash', 'pogo']);
    expect(peak.collected.some(k => k.includes('v_ledge:'))).toBe(false);
    if (!secured) continue;
    await tick(-1);
    await page.screenshot({ path: info.outputPath('ledge-on-arrival.png') });
    const down = await chord(['ArrowDown'], 100, 12);
    expect(down.room).toBe('v_cliff');
    expect(down.hp).toBe(5);
    expect(down.visited).not.toContain('v_bridge');
    await tick(-1);
    await page.screenshot({ path: info.outputPath('ledge-return.png') });
  }
});



test('Карниз — западные лестницы ведут к Мосту и оставляют путь на Обрыв', async ({ page }, info) => {
  const { tick, chord, walkTo } = await route(page, true);
  for (let i = 0; i < 4 && (await tick()).room === 'v_cliff'; i++) await chord(['Space'], 36, 12);
  expect((await tick()).room).toBe('v_ledge');
  await walkTo(13.5);
  for (const floor of [43, 40, 37, 34, 31]) {
    const landed = await chord(['Space'], 38, 10);
    expect(landed.y, 'West stair at ' + floor).toBe(floor);
    expect(landed.grounded).toBe(true);
  }
  await walkTo(10.6);
  await page.keyboard.down('Space');
  try {
    await tick(10);
    await chord(['ArrowLeft'], 32);
  } finally {
    await page.keyboard.up('Space');
  }
  const overlook = await tick(12);
  expect(overlook.room).toBe('v_ledge');
  expect(overlook.y).toBe(28);
  expect(overlook.visited).not.toContain('v_bridge');
  await tick(-1);
  await page.screenshot({ path: info.outputPath('bridge-approach.png') });
  await walkTo(13.5);
  await tick(14);
  for (let i = 0; i < 8 && (await tick()).room === 'v_ledge'; i++) await chord(['ArrowDown'], 16, 15);
  const back = await tick(12);
  expect(back.room).toBe('v_cliff');
  expect(back.hp).toBe(5);
  expect(back.collected.some(k => k.includes('v_ledge:'))).toBe(false);
});


test.describe('Карниз на телефоне', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('Кнопка прыжка и движение стика вниз работают по разные стороны решётки', async ({ page }, info) => {
    const { tick } = await route(page, true);
    const [jx, jy] = (await touchPoints(page, ['jump'] as const)).jump;
    const box = (await page.locator('canvas#game').boundingBox())!;
    const neutral = { x: box.x + box.width * .13, y: box.y + box.height * .69, id: 1 };
    const client = await page.context().newCDPSession(page);
    const end = () => client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    for (let i = 0; i < 4 && (await tick()).room === 'v_cliff'; i++) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: jx, y: jy, id: 2 }] });
      await tick(36);
      await end();
      await tick(12);
    }
    expect((await tick()).room).toBe('v_ledge');
    await tick(-1);
    await page.screenshot({ path: info.outputPath('touch-cornice.png') });
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [neutral] });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...neutral, y: neutral.y + 36 }] });
    const back = await tick(90);
    await end();
    expect(back.room).toBe('v_cliff');
    expect(back.hp).toBe(5);
  });
});

type NestRun = Awaited<ReturnType<typeof route>>;
const jumpToNextTread=(j:NestRun)=>j.chord(['Space'],33,16);
async function startLedgeClimb(j:NestRun){
  for(let i=0;i<4&&(await j.tick()).room==='v_cliff';i++)await j.chord(['Space'],36,12);
  expect(await j.tick()).toMatchObject({room:'v_ledge',hp:5,deaths:0});
  await j.walkTo(13.5);
  for(const y of [43,40,37,34,31,28,25])
    expect(await jumpToNextTread(j)).toMatchObject({room:'v_ledge',y,grounded:true,hp:5});
}
async function nestWallJump(j:NestRun){
  await j.walkTo(12.2);
  expect(await j.chord(['ArrowLeft','Space'],12)).toMatchObject({wallDir:-1});
  await j.chord(['ArrowLeft'],1);
  await j.chord(['ArrowRight','Space'],18,18);
  if((await j.tick()).room==='v_ledge'){
    expect(await j.tick()).toMatchObject({y:19,grounded:true});
    await j.walkTo(14.5);await jumpToNextTread(j);
  }
  expect(await j.tick()).toMatchObject({room:'v_eagle',y:46,grounded:true,hp:5,deaths:0});
}
async function wallGateState(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const gate=p.ents.find(e=>'flag' in e&&e.flag==='ab:wall'&&'solid' in e);
    if(!gate||!('solid' in gate))return null;
    return (gate.solid as {active:boolean}).active;
  });
}
async function captureNest(page:Page,j:NestRun,info:import('@playwright/test').TestInfo,name:string){
  await j.tick(-1);await page.screenshot({path:info.outputPath(name+'.png')});
}

test('097 Nest: ordinary jump fails, real wall-jump opens the inset route and the hatch returns to Ledge',async({page},info)=>{
  const j=await route(page,true,{abilities:'wall'});
  await startLedgeClimb(j);
  expect(await jumpToNextTread(j)).toMatchObject({room:'v_ledge',y:25,grounded:true});
  expect(await wallGateState(page)).toBe(false);
  await captureNest(page,j,info,'097-wall-gap-before-the-hatch');
  await nestWallJump(j);
  await captureNest(page,j,info,'097-arrival-at-the-dry-deck');
  await j.walkTo(14.5);
  for(let i=0;i<5&&(await j.tick()).room==='v_eagle';i++)await j.chord(['ArrowDown'],20,3);
  expect(await j.tick(28)).toMatchObject({room:'v_ledge',y:19,grounded:true,hp:5,deaths:0,abilities:['wall']});
  await captureNest(page,j,info,'097-safe-return');
});

test('097 Nest: Crags entrance works without abilities and forged Wall cannot pass the lower shutter',async({page},info)=>{
  const j=await route(page,false,{abilities:'',eagleCrags:true,extraFlags:{'ab:wall':1}});
  expect((await j.tick()).abilities).toEqual([]);
  await j.chord(['ArrowRight'],90,14);
  expect(await j.tick()).toMatchObject({room:'v_eagle',y:28,grounded:true,hp:5,deaths:0});
  await j.walkTo(14.5);
  for(const y of [31,34,37,40,43,46]){
    await j.chord(['ArrowDown','Space'],1,25);
    expect(await j.tick()).toMatchObject({room:'v_eagle',y,grounded:true,hp:5});
  }
  expect(await wallGateState(page)).toBe(true);
  expect(await j.chord(['ArrowDown'],52,18)).toMatchObject({room:'v_eagle',y:49,grounded:true,hp:5});
  await captureNest(page,j,info,'097-locked-inset-from-inside');
  for(const y of [46,43,40,37,34,31,28])
    expect(await jumpToNextTread(j)).toMatchObject({room:'v_eagle',y,grounded:true,hp:5});
  for(let i=0;i<13&&(await j.tick()).room==='v_eagle';i++)await j.chord(['ArrowLeft'],14,3);
  expect(await j.tick(15)).toMatchObject({room:'v_top',y:45,grounded:true,hp:5,deaths:0,abilities:[]});
  expect((await j.tick()).flags['v_upper_lantern']).toBeUndefined();
});

async function eagleState(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'anim' in e&&e.anim==='eagle'&&!e.dead);
    return e&&'state' in e&&'windup' in e?{state:e.state,windup:e.windup,x:e.cx/16}:null;
  });
}
async function nestRib(j:NestRun){
  for(let i=0;i<9&&(await j.tick()).room==='v_top';i++)await j.chord(['ArrowRight'],14,3);
  expect(await j.tick(16)).toMatchObject({room:'v_eagle',y:28,grounded:true});
  await j.walkTo(15.6);
  for(const y of [25,22,19,16,13,10])
    expect(await jumpToNextTread(j)).toMatchObject({room:'v_eagle',y,grounded:true,hp:5});
  await j.walkTo(38.5);
  expect(await j.tick(100)).toMatchObject({room:'v_eagle',y:10,grounded:true,hp:5});
}
test('097 Nest: native eagle visibly winds up, dives and can be avoided behind the rib',async({page},info)=>{
  const j=await route(page,false,{abilities:'',eagleCrags:true});
  await nestRib(j);
  expect(await eagleState(page)).toMatchObject({state:0});
  await j.walkTo(48.2);
  for(let i=0;i<110&&(await eagleState(page))?.state!==1;i++)await j.tick(2);
  expect(await eagleState(page)).toMatchObject({state:1});
  expect(Number((await eagleState(page))?.windup)).toBeGreaterThan(14);
  await captureNest(page,j,info,'097-native-eagle-tell');
  for(let i=0;i<32&&(await eagleState(page))?.state!==2;i++)await j.tick(1);
  expect(await eagleState(page)).toMatchObject({state:2});
  await j.walkTo(42.2);
  expect(await j.tick(65)).toMatchObject({room:'v_eagle',hp:5,deaths:0});
  expect(await eagleState(page)).not.toBeNull();
  await captureNest(page,j,info,'097-safe-retreat');
});

test('097 Nest: trusted two-thumb wall leap and one-thumb safe return',async({browser,baseURL},info)=>{
  const context=await browser.newContext({viewport:{width:667,height:375},hasTouch:true,isMobile:true,baseURL});
  try {
    const page=await context.newPage();await auditTouches(page);
    const j=await route(page,true,{abilities:'wall'});
    await startLedgeClimb(j);await j.walkTo(12.2);
    const cdp=await context.newCDPSession(page);
    const [neutral,left,right,down,jump]=await page.evaluate(()=>{
      const w=window as unknown as FannWindow,v=w.__view(),rect=document.getElementById('game')!.getBoundingClientRect();
      const j=w.__touch.buttons().find(b=>b.id==='jump')!,stickY=v.h-v.it-v.ib-55;
      return [[64,stickY,1],[44,stickY,1],[84,stickY,1],[64,stickY+20,1],[j.x,j.y,2]].map(([x,y,id])=>{
        const u=(x!+v.il)/v.w,k=(y!+v.it)/v.h;
        return v.rot?{id,x:rect.right-k*rect.width,y:rect.top+u*rect.height}:
          {id,x:rect.left+u*rect.width,y:rect.top+k*rect.height};
      });
    });
    const audit=()=>page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    const keyboard=(await audit()).keyboard;
    const send=(type:'touchStart'|'touchMove'|'touchEnd',points:(typeof jump)[])=>
      cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(p=>p!)});
    await send('touchStart',[neutral]);await send('touchMove',[left]);await send('touchStart',[left,jump]);
    expect(await j.tick(12)).toMatchObject({room:'v_ledge',wallDir:-1});
    await send('touchEnd',[]);await send('touchStart',[neutral]);await send('touchMove',[left]);await j.tick(1);
    await send('touchMove',[right]);await send('touchStart',[right,jump]);await j.tick(18);
    await send('touchEnd',[]);await j.tick(18);
    expect(await audit()).toMatchObject({keyboard,synthetic:0,maxActive:2});
    if((await j.tick()).room==='v_ledge'){
      expect(await j.tick()).toMatchObject({y:19,grounded:true});
      await j.walkTo(14.5);await send('touchStart',[jump]);await j.tick(33);await send('touchEnd',[]);await j.tick(16);
    }
    expect(await j.tick()).toMatchObject({room:'v_eagle',y:46,grounded:true,hp:5});
    await captureNest(page,j,info,'097-touch-interior');
    await j.walkTo(14.5);const afterPositioning=(await audit()).keyboard;
    await send('touchStart',[neutral]);await send('touchMove',[down]);
    for(let i=0;i<55&&(await j.tick()).room==='v_eagle';i++)await j.tick(1);
    await send('touchEnd',[]);await j.tick(28);
    expect(await j.tick()).toMatchObject({room:'v_ledge',y:19,grounded:true,hp:5,deaths:0});
    expect(await audit()).toMatchObject({keyboard:afterPositioning,synthetic:0,maxActive:2});
    await captureNest(page,j,info,'097-touch-dry-landing');
  }finally{await context.close();}
});

async function acrossNest(j:NestRun,dir:'ArrowLeft'|'ArrowRight',target:number){
  for(let i=0;i<24;i++){
    const s=await j.tick();
    if(dir==='ArrowRight'?s.x>=target:s.x<=target)return;
    await j.chord([dir,'Space'],18,18);
  }
  throw Error('The eagle traverse stopped before '+target+': '+JSON.stringify(await j.tick()));
}
test('097 Nest: real optional cairn and deliberate cache on a continuous route back to the Crags',async({page},info)=>{
  const j=await route(page,false,{abilities:'dash,wall,double',eagleCrags:true,extraFlags:{'q:flags':1}});
  await nestRib(j);
  const coin='coins:v_eagle:24,9',purse='coins:v_eagle:24,14',secret='secret:v_eagle:21,13';
  await acrossNest(j,'ArrowRight',70.2);
  await j.walkTo(75.55);
  expect(await j.tick(14)).toMatchObject({room:'v_eagle',y:10,deaths:0,grounded:true,
    flags:{'q:flags':1,'qi:flag_eagle':1},fake:1});
  await j.walkTo(78.5);const collected=await j.tick(8);
  expect(collected.collected).toContain(coin);
  expect(collected.collected).not.toContain(secret);expect(collected.collected).not.toContain(purse);
  await j.walkTo(80.75);
  expect(await j.tick()).toMatchObject({fake:1});
  await captureNest(page,j,info,'097-cache-is-unmarked-before-entry');
  await j.walkTo(86.55);const taken=await j.tick(16);
  expect(taken.collected).toEqual(expect.arrayContaining([coin,purse,secret]));
  expect(taken.coins-collected.coins).toBe(30);expect(taken.fake).toBeLessThan(.5);
  await captureNest(page,j,info,'097-deliberate-cache');
  await j.walkTo(78.5);await j.walkTo(86.55);
  expect((await j.tick(16)).coins).toBe(taken.coins);
  await j.walkTo(78.5);
  await acrossNest(j,'ArrowLeft',25);
  await j.walkTo(15.6);
  for(let i=0;i<7&&(await j.tick()).y<28;i++)await j.chord(['ArrowDown','Space'],1,26);
  expect(await j.tick()).toMatchObject({room:'v_eagle',y:28,deaths:0});
  for(let i=0;i<15&&(await j.tick()).room==='v_eagle';i++)await j.chord(['ArrowLeft'],14,3);
  expect(await j.tick(20)).toMatchObject({room:'v_top',y:45,deaths:0,flags:{'qi:flag_eagle':1},coins:taken.coins});
});
