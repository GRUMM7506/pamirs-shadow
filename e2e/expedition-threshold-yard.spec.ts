import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';



import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const tower = 'r_watch', yard = 'r_threshold_yard', bell = 'l_guide_bell';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function yardJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = []) {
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
      modal: !!p.modal, modalLine: (p.modal as unknown as { i?: number } | null)?.i,
      toast: p.toast?.raw ?? p.toast?.text ?? null,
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





async function watchDescent(j: Awaited<ReturnType<typeof yardJourney>>, page: Page, floor=45) {
  // This is the Watch gallery, before the full lived descent and its bat, not
  // a fixture at the Yard side of the seam. The game then drives everything.
  await j.place(tower,20.5,11);
  const at=async(x:number,y:number)=>{
    await j.walk(x,.42);
    await j.updates(19);
    const a=await j.read();
    expect(a,JSON.stringify(a)).toMatchObject({room:tower,y,deaths:0});
  };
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
      .map(e=>(e as typeof e&{windup:number}).windup);
  });
  await page.keyboard.down(left);
  try {
    for(let i=0;i<80;i++) {
      await j.updates(1);
      if((await bats()).some(t=>t>0))break;
    }
  } finally { await page.keyboard.up(left); }
  for(let i=0;i<11 && (await bats()).length;i++) {
    await j.keys(['ArrowUp','KeyX'],7);
    await j.updates(7);
  }
  expect(await bats()).toHaveLength(0);
  await at(13.5,35);
  await at(8.5,38);
  await j.walk(1.17,.17);
  await j.updates(30);
  expect(await j.read()).toMatchObject({room:tower,y:floor,deaths:0});
}

const lifted = 'r_threshold_lifted', witnessed = 'r_threshold_witnessed';
const rawFlags = (page: Page) => page.evaluate(key => {
  return (JSON.parse(localStorage.getItem(key)!).flags as Record<string, number>);
}, slot);
const plate = (page: Page) => page.evaluate(() => {
  const p = (window as unknown as W).__game.scene as Play;
  const e = p.ents.find(e => 'charge' in e && 'weight' in e && e.weight === true);
  return e ? { charge: (e as unknown as { charge: number }).charge, x: e.cx / 16, floor: e.y / 16 + 1 } : null;
});
async function enterYard(j: Awaited<ReturnType<typeof yardJourney>>,page:Page) {
  await watchDescent(j,page);
  const before = await j.preview();
  expect(before.neighbor).toBe(yard);
  const inYard = await j.through(left,yard,65);
  expect(inYard,JSON.stringify(inYard)).toMatchObject({ room:yard, y:28, wet:false, grounded:true, deaths:0 });
}
async function approachPlate(j: Awaited<ReturnType<typeof yardJourney>>, page: Page) {
  await j.walk(82.5,.43);
  await j.keys(['Space'],34,13);
  expect(await j.read()).toMatchObject({ room:yard, y:25, wet:false, grounded:true });
  await j.walk(78.65,.43);
  await j.keys(['Space'],9);
  await j.keys([left,'Space'],13,20);
  const stage=await j.read();
  expect(stage).toMatchObject({ room:yard, y:22, wet:false, grounded:true });
  await page.keyboard.down(left);
  try {
    for(let i=0;i<42 && ((await plate(page))?.charge ?? 0)<2;i++) await j.updates(1);
  } finally { await page.keyboard.up(left); }
  await j.updates(8);
}
test('Двор порога: вес, уход и возвращение, затем отдельное свидетельство',async({page},info)=>{
  const j=await yardJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1});
  await enterYard(j,page);
  await j.picture(info,'yard-actual-east-arrival');
  // Before the weight is engaged, the keeper answers but cannot record a
  // witness action or even start the story modal.
  await j.walk(69.5,.44);
  await j.keys(['ArrowUp'],2,7);
  const before=await j.read();
  expect(before).toMatchObject({ room:yard, y:28, modal:false });
  expect(before.flags[lifted]).toBeFalsy();
  expect(before.flags[witnessed]).toBeFalsy();
  expect(before.toast).toContain('медную педаль');
  await j.picture(info,'keeper-will-not-record-before-weight');

  await approachPlate(j,page);
  let p=(await plate(page))!;
  if (p.charge<19) await j.updates(19-p.charge);
  p=(await plate(page))!;
  expect(p.charge).toBeGreaterThanOrEqual(19);
  expect(p.charge).toBeLessThan(43);
  await j.picture(info,'copper-pedal-short-hold');
  await j.keys(['Space'],7,0);
  expect((await plate(page))!.charge).toBe(0);
  expect((await j.read()).flags[lifted]).toBeFalsy();
  await j.updates(43);
  expect(await j.read()).toMatchObject({room:yard,y:22,grounded:true});
  p=(await plate(page))!;
  expect(p.charge).toBeGreaterThan(0);
  expect(p.charge).toBeLessThan(44);
  await j.updates(43-p.charge);
  expect((await plate(page))!.charge).toBe(43);
  expect((await j.read()).flags[lifted]).toBeFalsy();
  expect((await rawFlags(page))[witnessed]).toBeFalsy();
  await j.updates(1);
  const raised=await j.read();
  expect(raised.flags[lifted]).toBe(1);
  expect(raised.flags[witnessed]).toBeFalsy();
  expect(raised.toast).toContain('Створка поднялась');
  expect((await rawFlags(page))[lifted]).toBe(1);
  expect((await rawFlags(page))[witnessed]).toBeFalsy();
  await j.picture(info,'counterweight-up-not-yet-witnessed');

  expect(await j.through(right,tower,185)).toMatchObject({room:tower,y:45,wet:false,deaths:0});
  await j.picture(info,'yard-dry-return-before-speaking');
  expect(await j.through(left,yard,65)).toMatchObject({room:yard,y:28});
  const liftOnly=await j.continueSlot();
  expect(liftOnly.flags[lifted]).toBe(1);
  expect(liftOnly.flags[witnessed]).toBeFalsy();

  await enterYard(j,page);
  await j.walk(69.5,.44);
  await j.keys(['ArrowUp'],2,14);
  expect(await j.read()).toMatchObject({modal:true,modalLine:0});
  expect((await rawFlags(page))[witnessed]).toBeFalsy();
  await j.keys(['Escape'],2,3);
  expect(await j.read()).toMatchObject({modal:true});
  expect((await j.read()).flags[witnessed]).toBeFalsy();
  await j.picture(info,'real-incomplete-keeper-conversation');
  // The game dialogue cannot be paused out of with Escape. Actual navigation
  // back to Continue abandons the unfinished transcript, without calling onEnd.
  const afterAbandon=await j.continueSlot();
  expect(afterAbandon.flags[lifted]).toBe(1);
  expect(afterAbandon.flags[witnessed]).toBeFalsy();

  await enterYard(j,page);
  await j.walk(69.5,.44);
  await j.keys(['ArrowUp'],2,14);
  expect(await j.read()).toMatchObject({modal:true,modalLine:0});
  const seenLines=new Set<number>();
  for(let i=0;i<24;i++){
    const state=await j.read();
    if(!state.modal)break;
    expect(state.flags[witnessed]).toBeFalsy();
    expect((await rawFlags(page))[witnessed]).toBeFalsy();
    seenLines.add(state.modalLine!);
    await j.keys(['Enter'],2,12);
  }
  expect([...seenLines]).toEqual([0,1,2,3,4]);
  const complete=await j.read();
  expect(complete).toMatchObject({modal:false,flags:{[lifted]:1,[witnessed]:1}});
  expect((await rawFlags(page))[witnessed]).toBe(1);
  await j.picture(info,'keeper-catch-committed-on-completion');
  await j.keys(['ArrowUp'],2,22);
  expect(await j.read()).toMatchObject({modal:false,flags:{[lifted]:1,[witnessed]:1}});
  expect((await j.read()).coins).toBe(complete.coins);
  expect((await j.continueSlot()).flags).toMatchObject({ [lifted]:1, [witnessed]:1 });
});

async function swimTo(j:Awaited<ReturnType<typeof yardJourney>>,x:number,y:number,tx=.33,ty=.26) {
  for(let i=0;i<145;i++){
    const p=await j.read(),dx=x-p.x,dy=y-p.y;
    const keys=[];
    if(Math.abs(dx)>tx)keys.push(dx>0?right:left);
    if(Math.abs(dy)>ty)keys.push(dy>0?'ArrowDown':'ArrowUp');
    if(!keys.length)return p;
    await j.keys(keys,Math.abs(dx)+Math.abs(dy)>3?10:Math.abs(dx)+Math.abs(dy)>1.4?6:3);
  }
  throw new Error('Could not swim to '+x+'/'+y+': '+JSON.stringify(await j.read()));
}

test('Yard Bell bore remains physically closed both faces with lift but no testimony', async ({page},info)=>{
  const j=await yardJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1,[lifted]:1});
  await j.place(bell,18.5,79.5);
  await swimTo(j,18.5,82.3);
  await swimTo(j,14.5,82.3);
  const bottom=await j.through('ArrowDown',yard,75);
  expect(bottom).toMatchObject({room:bell,hp:5,flags:{[lifted]:1}});
  expect(bottom.flags[witnessed]).toBeFalsy();
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'bell-bore-lift-only-locked');
  await j.place(yard,44.5,8);
  const roof=await j.through('ArrowUp',bell,90,['Space']);
  expect(roof).toMatchObject({room:yard,hp:5,flags:{[lifted]:1}});
  expect((await j.preview()).neighbor).toBeUndefined();
});

test('Yard Bell bore returns both ways and recovers actual breath after testimony', async ({page},info)=>{
  const j=await yardJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1,[lifted]:1,[witnessed]:1});
  await j.place(bell,18.5,79.5);
  await swimTo(j,18.5,82.3);
  await swimTo(j,14.5,82.3);
  const inlet=await j.through('ArrowDown',yard,75);
  expect(inlet).toMatchObject({room:yard,hp:5});
  await j.keys(['ArrowDown'],48,22);
  expect(await j.read()).toMatchObject({room:yard,hp:5,y:8,grounded:true});
  await j.picture(info,'bore-yard-safe-top-landing');
  const returned=await j.through('ArrowUp',bell,120,['Space']);
  expect(returned).toMatchObject({room:bell,hp:5});
  // Travel round the old right stone pier and back to its real air pocket.
  for(const [x,y,tx] of [[18.5,82.3,.33],[18.5,73.55,.33],[13.48,73.55,.125],[13.48,74.72,.13],[10.5,74.72,.3],[10.1,73.05,.3]] as const){
    await swimTo(j,x,y,tx);
  }
  await j.keys(['Space'],5);
  await j.keys([left,'Space'],22,48);
  const breath=await j.read();
  expect(breath).toMatchObject({room:bell,oxygen:600,hp:5,wet:false});
  await j.picture(info,'old-bell-dry-oxygen-on-yard-return');
});

test('Yard: the ledger cache is optional and pays its new +26 once',async({page},info)=>{
  const j=await yardJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1,[lifted]:1,[witnessed]:1});
  await j.place(yard,20.5,14);
  await j.walk(16.4,.24);
  await j.keys(['Space'],10);
  await j.keys([left,'Space'],11,34);
  await j.walk(15.5,.24);
  expect(await j.read()).toMatchObject({room:yard,y:11,coins:41,grounded:true});
  await j.keys(['Space'],31,18);
  expect(await j.read()).toMatchObject({room:yard,y:8,coins:41,grounded:true});
  await j.walk(12.2,.24);
  await j.picture(info,'ledger-cache-covered-before-deliberate-east-descent');
  await j.keys(['ArrowDown','Space'],2,32);
  await j.walk(9,.22);
  const purse=await j.read();
  expect(purse).toMatchObject({room:yard,y:11,coins:67});
  expect(purse.collected).toEqual(expect.arrayContaining(['secret:r_threshold_yard:under-ledger','coins:r_threshold_yard:under-ledger']));
  await j.picture(info,'historical-ledger-niche');
  await j.walk(12.2,.22);
  await j.keys(['Space'],31,18);
  expect(await j.read()).toMatchObject({room:yard,y:8,coins:67,grounded:true});
  await j.walk(18.5,.40);
  await j.updates(21);
  expect(await j.read()).toMatchObject({room:yard,y:14,coins:67});
  expect(await j.continueSlot()).toMatchObject({coins:67,collected:expect.arrayContaining(['secret:r_threshold_yard:under-ledger','coins:r_threshold_yard:under-ledger'])});
});

test('Yard: both old dry room hatches stay cut and the new west shutter rejects missing testimony',async({page})=>{
  const j=await yardJourney(page,['dash','pogo','swim'],'l_cave',{l_guide_done:1,'boss:nahang':1,[lifted]:1,[witnessed]:-1});
  // Only the guard is arranged on the inaccessible side; authorized travel
  // and the cache bypass are covered from the ordinary east arrival.
  await j.place(yard,2.45,11);
  const leftEnd=await j.through(left,'r_line',65);
  expect(leftEnd).toMatchObject({room:yard,y:11,wet:false,hp:5});
  expect(leftEnd.x).toBeCloseTo(1+5/16,1);
  expect(leftEnd.visited).not.toContain('r_line');
  expect((await j.preview()).neighbor).toBeUndefined();
  const floor=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [...Array.from({length:6},(_,i)=>p.map.get(42+i,50)),...Array.from({length:6},(_,i)=>p.map.get(72+i,50))];
  });
  expect(floor).toEqual([1,0,0,0,0,1,1,0,0,0,0,1]);
});

test('Yard: a legacy witness flag alone cannot replace Nahang at the weight or sluice', async ({ page }) => {
  const j = await yardJourney(page, ['dash','pogo','swim'], 'l_cave', { l_guide_done:1, [witnessed]:1 });
  await j.place(yard,75.5,22);
  await j.updates(75);
  expect((await plate(page))?.charge).toBe(0);
  expect((await j.read()).flags[lifted]).toBeFalsy();
  await j.place(yard,44.5,8);
  expect(await j.through('ArrowUp',bell,95,['Space'])).toMatchObject({room:yard,hp:5});
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.place(bell,18.5,79.5);
  await swimTo(j,18.5,82.3);
  await swimTo(j,14.5,82.3);
  expect(await j.through('ArrowDown',yard,75)).toMatchObject({room:bell,hp:5});
  expect((await j.preview()).neighbor).toBeUndefined();
});

test('Двор порога: настоящие касания для педали и разговора', async ({ browser, baseURL }, info) => {
  const mobile = await browser.newContext({ viewport: { width:390, height:844 }, isMobile:true, hasTouch:true, deviceScaleFactor:1, serviceWorkers:'block' });
  try {
    const page = await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_threshold_yard&ab=dash,pogo,swim&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='r_threshold_yard');
    // Isolate interaction, not access: the desktop scenario traverses Watch.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags['boss:nahang']=1;
      p.loadRoom('r_threshold_yard',{x:73.5*16-p.player.body.w/2,y:22*16-p.player.body.h});
    });
    const read=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {
        x:p.player.cx/16, y:p.player.bottom/16, ground:p.player.onGround, modal:!!p.modal,
        lifted:p.save.flags.r_threshold_lifted??0, witnessed:p.save.flags.r_threshold_witnessed??0,
      };
    });
    const touch = new FannTouch(page,await mobile.newCDPSession(page));
    await touch.stick(27,0);
    await touch.mask(BIT.right);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev.play()!.player.cx/16>74.93);
    await touch.release();
    await expect.poll(read, { timeout:9000 }).toMatchObject({y:22,ground:true,lifted:1,witnessed:0});
    await page.screenshot({path:info.outputPath('yard-touch-pedal-stand.png')});

    await touch.stick(-28,0);
    await touch.mask(BIT.left);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev.play()!.player.cx/16<70.15);
    await touch.release();
    await liveFrames(page,30);
    expect(await read()).toMatchObject({y:28,ground:true,lifted:1,witnessed:0,modal:false});

    await touch.stick(0,-29);
    await touch.mask(BIT.up);
    await expect.poll(read,{timeout:9000}).toMatchObject({modal:true,lifted:1,witnessed:0});
    await touch.release();
    await page.screenshot({path:info.outputPath('yard-touch-keeper-before-transcript-end.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({keyboard:0,synthetic:0,maxActive:1});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
  } finally {
    await mobile.close();
  }
});
