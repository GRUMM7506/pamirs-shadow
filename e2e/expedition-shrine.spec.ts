import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const hall = 'r_hall1', shrine = 'r_shrine';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up = 'ArrowUp', jump = 'Space', lightKey = 'KeyV';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function shrineJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], star = false) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses, star }) => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    if (star) {
      localStorage.setItem('expedition4:pamir_shadow_ach', JSON.stringify(['allstars']));
      localStorage.setItem('expedition4:pamir_shadow_skin', 'star');
    }
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, JSON.stringify({
      version: 3, room: spawn, saveId: spawn,
      abilities, coins: 41, visited: ['l_village', 'l_pier', 'l_cave', 'l_tunnel', spawn],
      flags: { l_supply_live: 1, l_lantern_lit: 1, v_float_line: 1, q_old_inlet_note: 1, ...flags },
      bosses,
    }));
  }, { abilities, slot, spawn, flags, bosses, star });

  const updates = (n: number) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
  }, n);
  const keys = async (inputs: string[], frames: number, settle = 0) => {
    for (const k of inputs) await page.keyboard.down(k);
    try { await updates(frames); } finally { for (const k of inputs) await page.keyboard.up(k); }
    if (settle) await updates(settle);
  };
  const stepJump=async(dir:typeof left|typeof right, delay:number, forward:number, settle=24)=>{
    await page.keyboard.down(jump);
    try{
      await updates(delay);
      await page.keyboard.down(dir);
      try{await updates(forward);}finally{await page.keyboard.up(dir);}
    }finally{await page.keyboard.up(jump);}
    await updates(settle);
    return read();
  };
  const read = () => page.evaluate(() => {
    const p = (window as unknown as W).__game.scene as Play;
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16,
      hp: p.hp, deaths: p.save.deaths,
      oxygen: p.player.air, wet: p.player.inWater, grounded: p.player.onGround,
      flags: p.save.flags, coins: p.save.coins, collected: p.save.collected, bosses: p.save.bosses,
      visited: p.save.visited, abilities: p.save.abilities, star: p.perk('starjump'),
      lighting:p.lighting, charge:p.light,
      toast:p.toast?.raw ?? p.toast?.text ?? null,
      modal: !!p.modal, modalLine: (p.modal as unknown as { i?: number } | null)?.i,
      saveRoom: p.save.room,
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
  return { resumed, updates, keys, read, continueSlot, through, picture, walk, place, preview, stepJump };
}

type Journey = Awaited<ReturnType<typeof shrineJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false, deaths: 0 });
  return s;
}

async function hallShoulder(j:Journey) {
  // The sign platform stands across the shaft from the Hall approach. Make
  // real horizontal movement back to the landing, not a seam-coordinate spawn.
  await j.place(hall,146.5,10);
  await j.walk(134.5,.28);
  await feet(j,hall,10);
  await j.keys([down,jump],2,26);
  await feet(j,hall,13);
}
const win = { [lifted]:1,[witness]:1 };

const raw = (page:Page) => page.evaluate(slot=>{
  return JSON.parse(localStorage.getItem(slot)!) as {
    abilities:string[]; flags:Record<string,number>; coins:number; room:string; saveId:string;
  };
},slot);
const bowl = (page:Page) => page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const e=p.ents.find(e=>'ability' in e && e.ability==='light');
  return e ? { x:e.cx/16, floor:(e.y+e.h)/16, taken: 'taken' in e && e.taken===true } : null;
});
const lamp = (page:Page) => page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const e=p.ents.find(e=>'flag' in e && e.flag==='r_shrine_return' && 'charge' in e);
  if(!e || !('key' in e) || !('flag' in e) || !('lit' in e) || !('charge' in e))return null;
  return { x:e.cx/16, y:e.cy/16, key:String(e.key), flag:String(e.flag), lit:e.lit===true, charge:Number(e.charge) };
});
async function noCharm(j:Journey,page:Page) {
  expect((await j.read()).abilities).not.toContain('light');
  expect((await raw(page)).abilities).not.toContain('light');
  expect(await j.read()).toMatchObject({modal:false,hp:5,deaths:0,wet:false,oxygen:600});
}

test('Святилище огня: звёздный ореол не заменяет найденный дар и осознанное действие',async({page},info)=>{
  const j=await shrineJourney(page,kit,'l_cave',win,['nahang'],true);
  expect(j.resumed).toMatchObject({star:true,lighting:true});
  await j.place(shrine,47.5,14);
  const initial=(await lamp(page))!;
  await j.updates(115);
  expect((await j.read()).lighting).toBe(true);
  await noCharm(j,page);
  expect(await lamp(page)).toMatchObject({lit:false,charge:0});
  await j.keys([lightKey],86,6);
  expect((await raw(page)).flags[initial.flag+':open']).toBeFalsy();
  expect(await lamp(page)).toMatchObject({ lit:false,charge:0 });
  await j.picture(info,'shrine-passive-star-cannot-charge');
});

test('Святилище огня: старый слот с даром сохраняет единственный чароғ; жест игрока работает отдельно от ореола',async({page})=>{
  const j=await shrineJourney(page,[...kit,'light'],shrine,win,['nahang'],true);
  expect(j.resumed).toMatchObject({room:shrine,grounded:true,saveRoom:shrine,hp:5,wet:false,oxygen:600});
  expect(j.resumed.abilities.filter(a=>a==='light')).toHaveLength(1);
  await j.place(shrine,47.5,14);
  const initial=(await lamp(page))!;
  expect((await bowl(page))?.taken).toBe(true);
  await j.updates(115);
  expect((await j.read()).lighting).toBe(true);
  expect(await lamp(page)).toMatchObject({lit:false,charge:0});
  await j.keys([lightKey],52,4);
  expect(await lamp(page)).toMatchObject({lit:true});
  expect((await raw(page)).flags[initial.flag+':open']).toBe(1);
  expect((await j.continueSlot()).abilities.filter(a=>a==='light')).toHaveLength(1);
});

test('Святилище огня: импортированный слот без свидетельства выходит к сухому подходу, не теряя дар',async({page})=>{
  const j=await shrineJourney(page,[...kit,'light'],shrine,{[lifted]:1},['nahang']);
  expect(j.resumed).toMatchObject({room:'r_threshold_yard',saveRoom:'r_threshold_yard',y:28,hp:5,wet:false,oxygen:600,coins:41});
  expect(j.resumed.abilities.filter(a=>a==='light')).toHaveLength(1);
  expect(j.resumed.flags).toMatchObject({[lifted]:1,'boss:nahang':1,q_old_inlet_note:1});
  expect(j.resumed.flags[witness]).toBeFalsy();
  expect((await raw(page)).room).toBe('r_threshold_yard');
  expect((await raw(page)).saveId).toBe('r_threshold_yard');
  expect((await j.continueSlot()).room).toBe('r_threshold_yard');
});

test('Святилище огня: сенсорная кнопка чароға зажигает настоящий светильник',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    // The desktop path below earns the gift normally; mobile isolates the
    // gesture a player performs after unlocking the visible Light button.
    await page.goto(new URL('/?world=expedition&room=r_shrine&ab=dash,pogo,swim,light&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='r_shrine');
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags.r_threshold_witnessed=1;
      p.loadRoom('r_shrine',{x:47.5*16-p.player.body.w/2,y:14*16-p.player.body.h});
    });
    await liveFrames(page,11);
    expect(await lamp(page)).toMatchObject({lit:false,charge:0});
    const touch=new FannTouch(page,await mobile.newCDPSession(page));
    await touch.button('light');
    await touch.mask(BIT.light);
    await expect.poll(()=>lamp(page),{timeout:6000}).toMatchObject({lit:true});
    await touch.release();
    await page.screenshot({path:info.outputPath('shrine-real-touch-lit-lamp.png')});
    const a=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(a).toMatchObject({keyboard:0,synthetic:0,maxActive:1});
    expect(a.trusted.pointerdown).toBeGreaterThanOrEqual(1);
  }finally{
    await mobile.close();
  }
});

async function enterShrine(j:Journey,info?:TestInfo){
  await hallShoulder(j);
  let state=await j.read(), branched=0;
  for(let i=0;i<17 && state.room===hall;i++){
    const before=state;
    if (info && state.y>=16 && !branched++) await j.picture(info,'shrine-hall-east-shaft-last-deck');
    state=await j.through(down,shrine,130,[jump]);
    if(state.room===hall){
      expect(state,JSON.stringify({before,state})).toMatchObject({grounded:true,hp:5,wet:false,deaths:0});
      expect(state.y).toBeGreaterThan(before.y);
    }
  }
  expect(state,JSON.stringify(state)).toMatchObject({room:shrine,hp:5,wet:false,deaths:0,oxygen:600});
  await j.updates(19);
  await feet(j,shrine,2);
}
async function goAbove(j:Journey,room:string,limit:number) {
  let after=await j.read();
  for(let i=0;i<19 && after.y>limit;i++){
    const prev=after;
    await j.keys([jump],35,18);
    after=await j.read();
    expect(after,JSON.stringify({prev,after})).toMatchObject({room,hp:5,wet:false,deaths:0,grounded:true});
    expect(after.y).toBeLessThan(prev.y);
  }
  expect(after.y).toBe(limit);
}
async function hallReturn(j:Journey,info?:TestInfo){
  await j.walk(14.1,.13);
  await j.walk(14.85,.14);
  await goAbove(j,shrine,2);
  expect((await j.preview()).neighbor).toBe(hall);
  expect(await j.through(up,hall,60,[jump])).toMatchObject({room:hall,hp:5,wet:false,deaths:0,oxygen:600});
  await j.updates(36);
  if(info)await j.picture(info,'shrine-hall-return-foothold');
  await j.walk(138.5,.25);
  await goAbove(j,hall,10);
  await j.walk(146.5,.34);
  await feet(j,hall,10);
}
test('Святилище огня: восточная шахта и полный обратный путь доступны без дара',async({page}, info)=>{
  const j=await shrineJourney(page,kit,'l_cave',win,['nahang']);
  expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
  await enterShrine(j,info);
  await noCharm(j,page);
  await j.picture(info,'shrine-no-light-first-arrival');
  await j.keys([down,jump],2,24);
  await feet(j,shrine,5);
  await j.keys([down,jump],2,24);
  await feet(j,shrine,8);
  await j.keys([down,jump],2,24);
  await feet(j,shrine,11);
  await eastDark(j);
  expect(await lamp(page)).toMatchObject({lit:false,charge:0});
  await j.walk(41.45,.18);
  await j.keys([left,lightKey],20,3);
  expect((await j.read()).x).toBeGreaterThanOrEqual(41.30);
  await westDark(j);
  await noCharm(j,page);
  expect((await bowl(page))?.taken).toBe(false);
  await hallReturn(j,info);
  await noCharm(j,page);
});

test('Святилище огня: даже найденный свет не открывает будущие Пальмы и Колодец',async({page})=>{
  const j=await shrineJourney(page,[...kit,'light'],'l_cave',win,['nahang']);
  await j.place(shrine,4.5,11);
  expect(await j.through(left,'r_palm',80,[lightKey])).toMatchObject({room:shrine,hp:5,wet:false,deaths:0});
  expect((await j.preview()).neighbor).toBeUndefined();
  const boundary=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [
      ...Array.from({length:5},(_,i)=>p.map.get(0,6+i)),
      ...Array.from({length:6},(_,i)=>p.map.get(42+i,p.map.h-1)),
    ];
  });
  expect(boundary).toEqual(Array(11).fill(1));
  for(const id of ['r_palm','r_well']) expect((await j.read()).visited).not.toContain(id);
});

async function shrineWestFloor(j:Journey){
  for(const f of [5,8,11]){
    await j.keys([down,jump],2,26);
    await feet(j,shrine,f);
  }
}
async function eastDark(j:Journey){
  await j.walk(34.55,.27);
  await feet(j,shrine,14);
  await j.keys([down,jump],2,31);
  await feet(j,shrine,20);
  await j.walk(38.85,.28);
  await j.updates(12);
  await feet(j,shrine,23);
  await j.walk(47.2,.28);
  await feet(j,shrine,23);
  await j.keys([jump],34,17);
  await feet(j,shrine,20);
  await j.walk(50.2,.23);
  await j.keys([jump],34,17);
  await feet(j,shrine,17);
  await j.keys([jump],34,17);
  await feet(j,shrine,14);
  await j.walk(47.5,.30);
  await feet(j,shrine,14);
}
async function westDark(j:Journey){
  await j.walk(44.5,.3);
  await j.keys([down,jump],2,43);
  await feet(j,shrine,23);
  await ascendWest(j);
}
async function ascendWest(j:Journey){
  await j.walk(36.4,.25);
  await j.stepJump(left,11,18);
  await feet(j,shrine,20);
  await j.walk(33.65,.24);
  await j.stepJump(left,11,18);
  await feet(j,shrine,17);
  await j.walk(30.7,.28);
  await j.stepJump(left,11,20);
  await feet(j,shrine,14);
  await westShore(j);
}
async function westShore(j:Journey){
  await j.walk(25.55,.26);
  await j.stepJump(left,9,22);
  await feet(j,shrine,12);
  await j.walk(18.65,.27);
  await j.stepJump(left,7,19);
  await feet(j,shrine,11);
}

test('Святилище огня: реальная чаша сохраняет дар, луч открывает короткий возврат без повтора',async({page},info)=>{
  const j=await shrineJourney(page,kit,'l_cave',win,['nahang']);
  await enterShrine(j);
  await shrineWestFloor(j);
  await eastDark(j);
  await noCharm(j,page);
  expect((await bowl(page))?.taken).toBe(false);
  await j.picture(info,'shrine-witnessed-bowl-without-gift');
  // Walk into the native shrine collider; no ability or flag is assigned.
  await j.keys([right],72);
  expect((await j.read()).abilities.filter(a=>a==='light')).toHaveLength(1);
  expect((await bowl(page))?.taken).toBe(true);
  await expect.poll(()=>j.read()).toMatchObject({modal:true,hp:5,deaths:0});
  await j.updates(52);
  await j.picture(info,'shrine-actual-ability-modal');
  expect(await raw(page)).toMatchObject({room:'l_cave',saveId:'l_cave',abilities:expect.arrayContaining(['light'])});

  const resumed=await j.continueSlot();
  expect(resumed).toMatchObject({room:'l_cave',saveRoom:'l_cave',modal:false});
  expect(resumed.abilities.filter(a=>a==='light')).toHaveLength(1);
  await enterShrine(j);
  await shrineWestFloor(j);
  await j.walk(39.59,.13);
  await feet(j,shrine,14);
  const target=(await lamp(page))!;
  expect(Math.hypot(target.x-(await j.read()).x,target.y-13.375)*16).toBeLessThan(150);
  await j.keys([lightKey],78,6);
  expect(await lamp(page)).toMatchObject({lit:false,charge:0});
  expect((await raw(page)).flags[target.flag+':open']).toBeFalsy();

  await eastDark(j);
  await j.walk(56.2,.35);
  expect((await j.read()).abilities.filter(a=>a==='light')).toHaveLength(1);
  expect((await j.read()).modal).toBe(false);
  await j.walk(47.5,.29);
  await j.picture(info,'shrine-shutter-uncharged-from-right');
  await j.keys([lightKey],16);
  const partial=(await lamp(page))!;
  expect(partial.charge).toBeGreaterThan(12);
  expect(partial.charge).toBeLessThan(60);
  expect(partial.lit).toBe(false);
  await j.updates(76);
  expect(await lamp(page)).toMatchObject({lit:false,charge:0});
  await j.keys([lightKey],62,9);
  expect(await lamp(page)).toMatchObject({lit:true});
  expect((await raw(page)).flags).toMatchObject({[target.key]:1,[target.flag]:1,[target.flag+':open']:1});
  await j.picture(info,'shrine-shutter-open-same-camera');
  await j.keys([lightKey],60,7);
  expect((await raw(page)).flags[target.flag]).toBe(1);
  await j.walk(30.65,.25);
  await feet(j,shrine,14);
  await westShore(j);
  await hallReturn(j,info);
  const final=await j.continueSlot();
  expect(final.flags).toMatchObject({[target.key]:1,[target.flag]:1,[target.flag+':open']:1,[witness]:1});
  expect(final.abilities.filter(a=>a==='light')).toHaveLength(1);
  expect(final.collected).not.toContain('secret:r_shrine:under-cooling-jar');
});

test('Святилище огня: поднятая створка без свидетельства не выдаёт дар даже у чаши',async({page},info)=>{
  const j=await shrineJourney(page,kit,'l_cave',{[lifted]:1},['nahang']);
  // The Hall itself remains gated in ordinary play. Isolate the older invalid
  // checkpoint to prove that the bowl independently enforces the prerequisite.
  await enterShrine(j);
  await shrineWestFloor(j);
  await eastDark(j);
  await j.walk(54.55,.34);
  await j.keys([up,lightKey],95,12);
  expect((await bowl(page))?.taken).toBe(false);
  expect((await j.read()).flags[witness]).toBeFalsy();
  await noCharm(j,page);
  await j.picture(info,'shrine-no-witness-bowl-remains-dark');
});

test('Святилище огня: тайник в глине вне обхода, награда один раз и выход обратно',async({page},info)=>{
  const j=await shrineJourney(page,kit,'l_cave',win,['nahang']);
  const hidden='secret:r_shrine:under-cooling-jar',purse='coins:r_shrine:under-cooling-jar';
  const side=async()=>{
    await j.place(shrine,31.5,14);
    await j.walk(34.55,.27);
    await j.keys([down,jump],2,31);
    await feet(j,shrine,20);
    await j.walk(39.3,.24);
    await j.updates(14);
    await feet(j,shrine,23);
    expect((await j.read()).collected).not.toContain(purse);
    await j.keys([down,jump],2,26);
    await feet(j,shrine,26);
  };
  await side();
  await j.picture(info,'shrine-hidden-cooling-jar-before');
  await j.walk(44.48,.29);
  await feet(j,shrine,28);
  expect(await j.read()).toMatchObject({coins:69,collected:expect.arrayContaining([hidden,purse]),hp:5,deaths:0});
  await j.picture(info,'shrine-cooling-jar-found');
  await j.walk(41.65,.22);
  await j.stepJump(left,10,18);
  await feet(j,shrine,26);
  await j.keys([jump],33,18);
  await feet(j,shrine,23);
  await ascendWest(j);
  expect(await j.continueSlot()).toMatchObject({coins:69,collected:expect.arrayContaining([hidden,purse])});
  await j.place(shrine,39.3,23);
  await j.keys([down,jump],2,26);
  await j.walk(44.48,.29);
  expect((await j.read()).coins).toBe(69);
});
