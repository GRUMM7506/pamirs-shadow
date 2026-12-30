import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';


import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const stair = 'r_stair', tower = 'r_watch', split = 'l_guide_current';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function watchJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = []) {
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
      frescoes: p.save.frescoes, lightMax: p.save.lightMax, visited: p.save.visited,
      frescoModal: p.modal && { fresh: (p.modal as unknown as { fresh?: boolean }).fresh, id: (p.modal as unknown as { id?: string }).id },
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
  const through = async (dir: Direction, target: string, limit = 140, extra: string[] = []) => {
    for (const k of [dir, ...extra]) await page.keyboard.down(k);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally { for (const k of [dir, ...extra]) await page.keyboard.up(k); }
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




async function stairAscent(j: Awaited<ReturnType<typeof watchJourney>>) {
  // Start at the wet landing, far from d173. All subsequent steps use genuine
  // keyboard inputs, including leaving the water and climbing the known bank.
  await j.place(stair,54.5625,25.875);
  await j.keys(['Space'],5);
  await j.keys([left,'Space'],22,26);
  const bank = await j.read();
  expect(bank).toMatchObject({room:stair,wet:false,hp:5});
  if(bank.y === 25) {
    await j.walk(48.5,.45);
    await j.keys(['Space'],33,10);
  }
  expect(await j.read()).toMatchObject({room:stair,y:22,wet:false});
  await j.walk(40.6,.4);
  await j.keys([left,'Space'],28,12);
  expect(await j.read()).toMatchObject({room:stair,y:20,wet:false});
  for(const [x, wait, travel, y] of [[26.65,8,20,17],[21.45,9,19,14],[15.45,9,19,11]]) {
    await j.walk(x!, .4);
    await j.keys(['Space'],wait!);
    await j.keys([left,'Space'],travel!,12);
    expect(await j.read()).toMatchObject({room:stair,y,wet:false});
  }
  // Advance against a live crawler, tapping the actual strike button.
  for(let i=0;i<9 && (await j.read()).x>4.4;i++) {
    await j.keys([left,'KeyX'],8); await j.keys([left],5);
  }
  expect(await j.read()).toMatchObject({room:stair, y:11, wet:false, deaths:0});
}

test('Дозорная башня: сухой стык, настоящая фреска и возврат после загрузки', async ({page},info)=>{
  const j=await watchJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1});
  const visit=async()=>{
    await stairAscent(j);
    // The preview shows only the threshold and must not discover the Watch.
    await j.walk(2.6,.61);
    await j.updates(16);
    expect((await j.preview()).neighbor).toBe(tower);
    const to=await j.through(left,tower,75);
    expect(to).toMatchObject({room:tower,y:11,wet:false,grounded:true,deaths:0});
    await j.picture(info,'watch-dry-threshold');
    await j.walk(46.5,.48);
    const at=await j.read();
    expect(at).toMatchObject({room:tower,y:11,wet:false,grounded:true});
    return at;
  };
  const fresh=await visit();
  expect(fresh.frescoes).toEqual([]);
  expect(fresh.collected).not.toContain('secret:r_watch:1,4');
  await j.keys(['ArrowUp'],2,37);
  const noted=await j.read();
  expect(noted).toMatchObject({frescoModal:{id:'ruins_watch',fresh:true},frescoes:['ruins_watch']});
  await j.picture(info,'watch-mural-first-reading');
  await j.keys(['Enter'],2,12);
  expect((await j.read()).frescoModal).toBeNull();
  expect(await j.through(right,stair,170)).toMatchObject({room:stair,y:11,wet:false,deaths:0});
  await j.picture(info,'watch-dry-return-to-stairs');
  const reloaded=await j.continueSlot();
  expect(reloaded).toMatchObject({room:'l_cave',frescoes:['ruins_watch']});
  await visit();
  await j.keys(['ArrowUp'],2,37);
  expect(await j.read()).toMatchObject({frescoModal:{id:'ruins_watch',fresh:false},frescoes:['ruins_watch']});
  expect((await j.read()).collected).not.toContain('secret:r_watch:1,4');
});

test('Watch hatch: pump and log are not a victory on either physical face', async ({page}, info)=>{
  const j=await watchJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,l_hold_drained:1,l_boat_log:1,r_threshold_witnessed:1});
  await j.place(split,44.5,46.35);
  const blockedDown=await j.through('ArrowDown',tower,80);
  expect(blockedDown).toMatchObject({room:split,hp:5});
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'current-locked-hatch');
  await j.place(tower,14.5,8);
  const blockedUp=await j.through('ArrowUp',split,90,['Space']);
  expect(blockedUp).toMatchObject({room:tower,hp:5});
  expect((await j.preview()).neighbor).toBeUndefined();
});

test('Watch hatch: old bosses list through Continue opens the real wet reciprocal', async ({page},info)=>{
  const j=await watchJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1},['nahang']);
  expect(j.resumed).toMatchObject({room:'l_cave',bosses:['nahang']});
  const oldFlags=await page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!).flags,slot);
  expect(oldFlags['boss:nahang']).toBeFalsy();
  expect(oldFlags.l_boat_log).toBeFalsy();
  await j.place(split,44.5,46.35);
  const touchdown=await j.through('ArrowDown',tower,100);
  expect(touchdown).toMatchObject({room:tower,hp:5});
  await j.keys(["ArrowDown"],47,20);
  const safe=await j.read();
  expect(safe).toMatchObject({room:tower,y:8,hp:5,grounded:true});
  await j.picture(info,'tower-wet-arrival-safe-board');
  const surfaced=await j.through('ArrowUp',split,120,['Space']);
  expect(surfaced).toMatchObject({room:split,hp:5,wet:true});
  // Stop the ascent at the real waterline, then climb onto the air bell's
  // footing. Staying in the middle of the flooded hole is not a reliable rest.
  await page.keyboard.down('ArrowUp');
  try {
    for (let i = 0; i < 115 && (await j.read()).y > 39.94; i++) await j.updates(1);
  } finally { await page.keyboard.up('ArrowUp'); }
  await j.keys(['Space'], 5);
  await j.keys([right,'Space'], 17, 48);
  const replenished=await j.read();
  expect(replenished, JSON.stringify(replenished)).toMatchObject({room:split, oxygen:600, wet:false, deaths:0});
  expect(replenished.y).toBeLessThan(41);
  await j.picture(info,'watch-return-current-air-chamber');
});

test('Watch lower passage: local stairs, bat telegraph and secret round trip', async({page},info)=>{
  test.setTimeout(65_000);
  const j=await watchJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1,r_threshold_witnessed:1});
  const at=async(x:number,y:number)=>{
    await j.walk(x,.42); await j.updates(19);
    expect(await j.read()).toMatchObject({room:tower,y,deaths:0});
  };
  await j.place(tower,20.5,11);
  await at(15.5,14);
  await at(10.5,17);
  await at(4.8,20);
  await at(9.8,20);
  await j.keys(['ArrowDown','Space',right],18,15);
  await at(14.5,23);
  await at(19.5,26);
  await at(24.8,29);
  await at(22.45,29);
  await j.keys(['ArrowDown','Space'],18,15);
  await at(19.8,32);

  const bats=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>e.enemy&&'mobLook' in e&&e.mobLook==='bat'&&!e.dead)
      .map(e=>({x:e.cx/16,y:e.cy/16,windup:(e as typeof e&{windup:number}).windup,state:(e as typeof e&{state:number}).state}));
  });
  expect(await bats()).toEqual([expect.objectContaining({state:0,windup:0})]);
  await page.keyboard.down(left);
  try {
    for(let i=0;i<80;i++) {
      await j.updates(1);
      if((await bats()).some(e=>e.windup>0))break;
    }
  } finally { await page.keyboard.up(left); }
  const tell=await bats();
  expect(tell[0]?.windup).toBeGreaterThan(0);
  expect((await j.read()).hp).toBe(5);
  await j.picture(info,'watch-bat-tell');
  // Answer from the solid foothold with ordinary upward slashes.
  for(let i=0;i<11 && (await bats()).length;i++) {
    await j.keys(['ArrowUp','KeyX'],7);
    await j.updates(7);
  }
  expect(await bats()).toHaveLength(0);
  await at(13.5,35);
  expect((await j.read()).collected).not.toContain('secret:r_watch:1,4');

  // Take the lower west ledges first: the direct route must not hand out a cache.
  await at(8.5,38);
  await at(3.2,42);
  await j.keys(['ArrowDown','Space'],18,15);
  expect(await j.read()).toMatchObject({room:tower,y:45});
  expect(await j.through(left,'r_threshold_yard',60)).toMatchObject({room:'r_threshold_yard',y:28});
  expect(await j.through(right,tower,95)).toMatchObject({room:tower,y:45});
  expect((await j.read()).collected).not.toContain('secret:r_watch:1,4');

  // A drop command at the dry west return still cannot sink through the porch.
  await j.keys(['ArrowDown','KeyX'],64,12);
  expect((await j.read()).room).toBe(tower);
  await j.walk(3.3,.22);
  await j.keys(['Space'],31,12);
  expect((await j.read()).y).toBe(42);
  await j.walk(4.7,.22);
  await j.keys(['Space'],27,14);
  expect((await j.read()).y).toBe(40);

  // Return up the low stairs, and deliberately head behind the eastern clay.
  const jumpRight=async(x:number,y:number)=>{
    await j.walk(x,.42);
    await j.keys(['Space'],9);
    await j.keys([right,'Space'],20,15);
    expect((await j.read()).y).toBe(y);
  };
  await jumpRight(4.9,38);
  await jumpRight(9.2,35);
  await at(13.5,35);
  // A normal room re-entry restores the bat, but not either reward.
  for (let i=0; i<11 && (await bats()).length; i++) {
    await j.keys(['ArrowUp','KeyX'],7,7);
  }
  expect(await bats()).toHaveLength(0);
  await at(18.6,35);
  const before=await j.read();
  await j.picture(info,'watch-upper-stone-before-cache');
  await j.keys([right,'Space'],45,18);
  await at(27.4,38);
  const found=await j.read();
  // The defeated bat may still have loose ordinary coins in the lower court.
  expect(found.coins-before.coins).toBeGreaterThanOrEqual(20);
  expect(found.collected).toEqual(expect.arrayContaining(['secret:r_watch:1,4','coins:r_watch:1,5']));
  await j.picture(info,'watch-secret-under-plaster');
  await at(20.6,38);
  await j.keys(['Space'],8);
  await j.keys([left,'Space'],20,15);
  expect(await j.read()).toMatchObject({room:tower,y:35,deaths:0});
  await at(18.6,35);
  await j.keys([right,'Space'],45,18);
  await at(27.4,38);
  expect((await j.read()).coins).toBe(found.coins);
  expect((await j.continueSlot()).collected).toEqual(expect.arrayContaining(['secret:r_watch:1,4','coins:r_watch:1,5']));
});

test('Watch spillway: trusted touch descent, takeoff and reciprocal return',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try {
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=l_guide_current&ab=dash,pogo,swim&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='l_guide_current');
    // Isolate the authored hatch, not the preceding aquatic campaign.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags['boss:nahang']=1;
      p.loadRoom('l_guide_current',{x:44.5*16-p.player.body.w/2,y:46.35*16-p.player.body.h});
    });
    const read=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {room:p.def.id,hp:p.hp,y:p.player.bottom/16,grounded:p.player.onGround};
    });
    const touch=new FannTouch(page,await mobile.newCDPSession(page));
    await touch.stick(0,29);
    await touch.mask(BIT.down);
    await expect.poll(read,{timeout:15000}).toMatchObject({room:tower,y:8,grounded:true,hp:5});
    await touch.release();
    await liveFrames(page,7);
    await page.screenshot({path:info.outputPath('watch-touch-safe-spillway-footing.png')});
    await touch.stick(0,-29);
    await touch.button('jump');
    await touch.mask(BIT.up|BIT.jump);
    await expect.poll(async()=> (await read()).room,{timeout:15000}).toBe(split);
    await touch.release();
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({keyboard:0,synthetic:0,maxActive:2});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
  } finally { await mobile.close(); }
});

test('Watch clay alcove: early release and late steering miss safely, ordinary timing climbs out',async({page})=>{
  const j=await watchJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1});
  const landing=()=>j.place(tower,20.9,38);
  await landing();
  await j.keys([left,'Space'],1);
  await j.keys([left],28,16);
  expect(await j.read()).toMatchObject({room:tower,y:38,hp:5});
  await landing();
  await j.keys(['Space'],33);
  await j.keys([left,'Space'],20,20);
  expect(await j.read()).toMatchObject({room:tower,y:38,hp:5});
  await landing();
  await j.keys(['Space'],8);
  await j.keys([left,'Space'],20,15);
  expect(await j.read()).toMatchObject({room:tower,y:35,hp:5,deaths:0});
});

test('Watch purse pays the archived 20 without loose enemy drops', async ({page}) => {
  const j = await watchJourney(page, ['dash', 'pogo', 'swim'], 'l_cave', {l_guide_done:1,'boss:nahang':1});
  // Begin outside the fake clay. The earlier lower route finds this same ledge
  // through the bat's real alcove; isolate the amount from loose enemy coins.
  await j.place(tower, 23.8, 38);
  await j.keys([right], 45, 7);
  expect(await j.read()).toMatchObject({room:tower, coins:61, deaths:0});
  expect(await j.continueSlot()).toMatchObject({coins:61, collected:expect.arrayContaining(['secret:r_watch:1,4','coins:r_watch:1,5'])});
});
