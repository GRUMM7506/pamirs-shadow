import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const tunnel = 'l_tunnel', stair = 'r_stair';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function stairJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = []) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins: 41, visited: ['l_village', 'l_pier', 'l_cave', 'l_tunnel', spawn],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...flags },
      bosses,
    }));
  }, { abilities, slot, spawn, flags, bosses });

  const updates = (n: number) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
  }, n);
  const keys = async (inputs: string[], frames: number, settle = 0) => {
    for (const k of inputs) await page.keyboard.down(k);
    try { await updates(frames); } finally { for (const k of inputs) await page.keyboard.up(k); }
    if (settle) await updates(settle);
  };
  const read = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      hp: p.hp, deaths: p.save.deaths,
      oxygen: p.player.air, wet: p.player.inWater, grounded: p.player.onGround,
      flags: p.save.flags, coins: p.save.coins, locked: p.lockedDoors, collected: p.save.collected, bosses: p.save.bosses,
      heartShards: p.save.heartShards, saveRoom: p.save.room,
    };
  });
  const continueSlot = async () => {
    await page.goto('/?world=expedition');
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
    await updates(15);
    expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
    await keys(['Enter'], 3, 2);
    const mode = await page.evaluate(() => ((window as unknown as W).__game.scene as Title).page);
    if (mode === 'news') await keys(['Escape'], 2, 2);
    await keys(['Enter'], 2, 70);
    await page.waitForFunction(() => {
      const g = (window as unknown as W).__game;
      g.update();
      return !!(g.scene as Play).def;
    });
    return read();
  };
  const through = async (dir: Direction, target: string, limit = 140) => {
    await page.keyboard.down(dir);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally { await page.keyboard.up(dir); }
    await updates(8);
    return read();
  };
  const picture = async (info: TestInfo, name: string) => {
    await page.evaluate(() => {
      const g = (window as unknown as W).__game;
      (g.scene as Play).banner = null;
      g.render(1);
    });
    await page.screenshot({ path: info.outputPath(name + '.png') });
  };
  const walk = async (x: number, tolerance = .16) => {
    for (let i = 0; i < 38; i++) {
      const s = await read();
      if (Math.abs(x - s.x) < tolerance) return s;
      await keys([s.x < x ? right : left], Math.max(1, Math.min(75, Math.floor((Math.abs(s.x - x) - tolerance) * 6))), 7);
    }
    throw new Error('Could not reach x=' + x + ': ' + JSON.stringify(await read()));
  };
  const place = async (room: string, x: number, y: number) => {
    await page.evaluate(({ room, x, y }) => {
      const p = (window as unknown as W).__game.scene as Play;
      p.loadRoom(room, { x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h });
    }, { room, x, y });
    await updates(10);
  };
  const preview = () => page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const p = g.scene as Play;
    g.render(1);
    const a = (p as unknown as { adjacent?: { current?: { room: { id: string } }; image?: HTMLCanvasElement } }).adjacent;
    return { neighbor: a?.current?.room.id, visited: p.save.visited };
  });
  const resumed = await continueSlot();
  return { resumed, updates, keys, read, continueSlot, through, picture, walk, place, preview };
}



async function steer(j: Awaited<ReturnType<typeof stairJourney>>, x: number, y: number, tolX = .31, tolY = .27) {
  for (let attempt=0; attempt<145; attempt++) {
    const s = await j.read(), dx = x - s.x, dy = y - s.y, dist = Math.abs(dx) + Math.abs(dy);
    if (s.hp <= 0) throw new Error('Swimmer died before ' + x + '/' + y + ': ' + JSON.stringify(s));
    const held = [];
    if(Math.abs(dx)>tolX) held.push(dx<0?left:right);
    if(Math.abs(dy)>tolY) held.push(dy<0?'ArrowUp':'ArrowDown');
    if(!held.length) return s;
    await j.keys(held,dist>4?12:dist>1.35?7:3);
  }
  throw new Error('Could not swim to ' + x + '/' + y + ': ' + JSON.stringify(await j.read()));
}

test('Ступени: путь от самовара Пещеры, обе воздушные полости, башня и обратный заплыв', async ({ page }, info) => {
  const j=await stairJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1});
  const span=async (x:number) => {
    await j.walk(x,.52);
    await j.keys([left,'Space'],19);
    await j.keys([left,'Space','KeyC'],19,12);
    if(x>40) {
      await j.keys([left],33,7);
      await j.keys(['Space'],13);
      await j.keys([left,'Space'],27,12);
    }
  };
  await span(65);
  await span(50);
  await span(31);
  await j.walk(15,.65);
  await j.through('ArrowDown',tunnel,230);
  expect((await j.read()).room).toBe(tunnel);

  const go=async(x:number,y:number,tx=.31,ty=.27)=>{
    return steer(j,x,y,tx,ty);
  };
  for(const [x,y] of [[18.9,15.8],[26.5,17.65],[27.5,21.5],[27.5,26.5],[21.5,26.5],[21.5,24.7]] as const) await go(x,y);
  await j.updates(125);
  let a=await j.read();
  expect(a.oxygen).toBeGreaterThan(565);
  for(const [x,y] of [[21.5,28.5],[15.5,28.5],[15.5,43.5],[8.5,43.5],[8.5,40.7]] as const) await go(x,y);
  await j.updates(135);
  a=await j.read();
  expect(a.oxygen).toBeGreaterThan(565);
  await go(3.5,43.3);
  const arriving=await j.through(left,stair,90);
  expect(arriving).toMatchObject({room:stair, hp:5, wet:true, deaths:0});
  expect(arriving.flags.l_boat_log).toBeFalsy();
  expect(arriving.flags.l_hold_drained).toBeFalsy();
  await j.picture(info, 'wet-panjakent-threshold');
  await go(54.5,27.25);
  const asYetWet = await go(54.5,25.85);
  expect(asYetWet.oxygen).toBeLessThan(500);
  await j.updates(125);
  a=await j.read();
  expect(a.oxygen).toBe(600);
  await j.keys(['Space'],5);
  await j.keys([left,'Space'],22,26);
  expect(await j.read()).toMatchObject({ y:25, wet:false });
  await j.walk(48.5,.45);
  await j.keys(['Space'],33,10);
  expect(await j.read()).toMatchObject({ room:stair, y:22, wet:false });
  await j.walk(40.6,.4);
  await j.keys([left,'Space'],28,12);
  expect(await j.read()).toMatchObject({ room:stair, y:20, wet:false });
  await j.walk(26.65,.4);
  await j.keys(['Space'],8);
  await j.keys([left,'Space'],20,12);
  expect(await j.read()).toMatchObject({ room:stair, y:17, wet:false });
  await j.walk(21.45,.38);
  await j.keys(['Space'],9);
  await j.keys([left,'Space'],19,12);
  expect(await j.read()).toMatchObject({ room:stair, y:14, wet:false });
  await j.walk(15.45,.38);
  await j.keys(['Space'],9);
  await j.keys([left,'Space'],19,12);
  expect(await j.read()).toMatchObject({ room:stair, y:11, wet:false });
  for(let i=0;i<14 && (await j.read()).x>1.1;i++) {
    await j.keys([left,'KeyX'],8); await j.keys([left],5);
  }
  await j.updates(12);
  expect(await j.read()).toMatchObject({room:stair,y:11,deaths:0});
  expect((await j.read()).x).toBeLessThan(1.5);
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'sealed-west-tower-and-reading');
  expect(await j.through(left, 'r_watch', 40)).toMatchObject({room:stair,y:11});
  // Drop through the east landing rather than climbing to the optional cache.
  for(let i=0;i<9 && (await j.read()).x<16;i++) {
    await j.keys([right,'KeyX'],8); await j.keys([right],7);
  }
  await j.walk(48.9,.44);
  await j.keys(['ArrowDown','Space'],14,12);
  await j.walk(53.6,.48);
  await go(54.5,27.4);
  await go(57.8,27.4);
  expect(await j.through(right,tunnel,80)).toMatchObject({room:tunnel});
  await go(8.5,43.4);
  await go(8.5,40.6);
  await j.updates(135);
  a=await j.read();
  expect(a).toMatchObject({ room:tunnel, oxygen:600, deaths:0 });
  expect(a.collected).not.toContain('coins:r_stair:under-eave');
  expect(a.collected).not.toContain('secret:r_stair:under-eave');
  await j.picture(info,'tunnel-air-on-the-return');
});

for(const completedPump of [false,true]) {
  test('Stair locks both ways without the real victory, pump/log ' + completedPump, async ({page}, info)=>{
    const flags={l_guide_done:1,...(completedPump?{l_hold_drained:1,l_boat_log:1}:{})};
    const j=await stairJourney(page,['dash','pogo','swim'],'l_cave',flags);
    expect(j.resumed.flags['boss:nahang']).toBeFalsy();
    await j.place(tunnel,2.5,43.85);
    const wet = await j.through(left,stair,45);
    expect(wet).toMatchObject({room:tunnel,hp:5});
    expect(wet.x).toBeGreaterThan(1);
    expect((await j.preview()).neighbor).toBeUndefined();
    await j.picture(info,'locked-stair-from-tunnel');
    await j.place(stair,56.5,28);
    const outward=await j.through(right,tunnel,75);
    expect(outward).toMatchObject({room:stair,hp:5});
    expect(outward.x).toBeGreaterThan(58);
    expect(outward.x).toBeLessThan(59);
    expect((await j.preview()).neighbor).toBeUndefined();
  });
}

test('Stair accepts legacy boss list with no pump and no route sheet', async ({page},info)=>{
  const j=await stairJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1},['nahang']);
  expect(j.resumed).toMatchObject({room:'l_cave',bosses:['nahang']});
  expect(j.resumed.flags.l_hold_drained).toBeFalsy();
  expect(j.resumed.flags.l_boat_log).toBeFalsy();
  const slotFlag=await page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!).flags['boss:nahang'],slot);
  expect(slotFlag).toBeFalsy();
  await j.place(tunnel,1.9,43.85);
  expect((await j.preview()).neighbor).toBe(stair);
  expect((await j.preview()).visited).not.toContain(stair);
  expect(await j.through(left,stair,55)).toMatchObject({room:stair,hp:5});
  await j.picture(info,'old-victory-stair-arrival');
  expect(await j.through(right,tunnel,60)).toMatchObject({room:tunnel,hp:5});
  expect((await j.read()).flags.l_boat_log).toBeFalsy();
});

test('Stair cache is off the normal landing, +28 once and real wet exit', async ({page},info)=>{
  const j=await stairJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1});
  await j.place(stair,49,22);
  expect((await j.read()).collected).not.toContain('secret:r_stair:under-eave');
  await j.picture(info,'eastern-eave-before-search');
  await j.keys([right],62,8);
  const bonus=await j.read();
  expect(bonus).toMatchObject({room:stair,coins:69,y:22,wet:false});
  expect(bonus.collected).toEqual(expect.arrayContaining(['secret:r_stair:under-eave','coins:r_stair:under-eave']));
  await j.picture(info,'eastern-eave-discovered');
  await j.walk(49,.5);
  await j.keys(['ArrowDown','Space'],14,16);
  expect(await j.read()).toMatchObject({room:stair,y:25});
  await j.keys([right],30,4);
  await steer(j,54.5,27.45);
  await steer(j,57.6,27.45);
  const exit=await j.through(right,tunnel,70);
  expect(exit).toMatchObject({room:tunnel,coins:69,deaths:0});
  const back = await j.through(left, stair, 75);
  expect(back).toMatchObject({ room:stair, coins:69 });
  // Isolate repeat collection on re-entry from the now-open east exit.
  await j.place(stair,49,22);
  await j.keys([right],64,8);
  expect(await j.read()).toMatchObject({ room:stair, coins:69 });
});

test('Stair seam both ways on trusted Chromium touch', async ({browser,baseURL}, info)=>{
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try {
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=l_tunnel&ab=dash,pogo,swim&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='l_tunnel');
    // Isolate the mechanics of the actual wet portal for touch. The keyboard
    // route is the separate scenario that arrives all the way from the Cave.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags['boss:nahang']=1;
      p.loadRoom('l_tunnel',{x:2.5*16-p.player.body.w/2,y:43.8*16-p.player.body.h});
    });
    const state=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {id:p.def.id,hp:p.hp,y:p.player.bottom/16};
    });
    const touch=new FannTouch(page,await mobile.newCDPSession(page));
    await touch.stick(-29,9);
    await touch.mask(BIT.left);
    await expect.poll(async()=>(await state()).id,{timeout:10000}).toBe(stair);
    await touch.release();
    await liveFrames(page,7);
    expect(await state()).toMatchObject({id:stair,hp:5});
    await page.screenshot({path:info.outputPath('stair-true-touch-arrival.png')});
    await touch.stick(29,9);
    await touch.mask(BIT.right);
    await expect.poll(async()=>(await state()).id,{timeout:10000}).toBe(tunnel);
    await touch.release();
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({keyboard:0,synthetic:0,maxActive:1});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  } finally { await mobile.close(); }
});

test('Будущий Колонный зал не открывается старым флагом свидетельства', async ({page})=>{
  const j=await stairJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1,r_threshold_witnessed:1});
  await j.place(stair,36.5,25);
  await j.keys(['ArrowDown','Space'],20,22);
  expect(await j.read()).toMatchObject({ room:stair, y:28, wet:false, hp:5 });
  await j.keys(['ArrowDown','KeyX'],95,20);
  expect(await j.read()).toMatchObject({ room:stair, y:28, wet:false, hp:5 });
  expect((await j.preview()).neighbor).toBeUndefined();
  const bottom=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return Array.from({length:6},(_,i)=>p.map.get(42+i,67));
  });
  expect(bottom).toEqual([1,1,1,1,1,1]);
});
