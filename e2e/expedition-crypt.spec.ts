import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const crypt='r_crypt', market='r_market', bronze='r_boss';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump = 'Space', lightKey='KeyV';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function cryptJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], star = false, wick = false) {
  await page.addInitScript(({ abilities, slot, spawn, flags, bosses, star, wick }) => {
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
      bosses, amulets:wick?['wick']:[], equipped:wick?['wick']:[],
    }));
  }, { abilities, slot, spawn, flags, bosses, star, wick });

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
      frescoes:p.save.frescoes, heartShards:p.save.heartShards,
      lighting:p.lighting, charge:p.light, radius:p.lightRadius(),
      toast:p.toast?.raw ?? p.toast?.text ?? null,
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

type Journey = Awaited<ReturnType<typeof cryptJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false, deaths: 0 });
  return s;
}


const win={ [lifted]:1, [witness]:1 };
const count='crypt', opened='crypt:open', shutters='r_sogd_shutters';
const west='lamp:r_crypt:4,13', east='lamp:r_crypt:25,6';
type LampKey=typeof west|typeof east;
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number;
},slot);

type LampState={key:LampKey;lit:boolean;charge:number;x:number;y:number};
async function lamps(page:Page){
  return page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.filter(e=>'key' in e&&String(e.key).startsWith('lamp:r_crypt:')&&'lit' in e)
      .map(e=>{
        const l=e as unknown as {key:LampKey;lit:boolean;charge:number};
        return {key:l.key,lit:l.lit,charge:l.charge,x:e.cx/16,y:e.cy/16};
      }).sort((a,b)=>a.x-b.x);
  });
}
const atLamp=(states:LampState[],k:LampKey)=>states.find(l=>l.key===k)!;

async function westMarket(j:Journey,info?:TestInfo){
  await feet(j,market,28);
  for(const x of [86.72,46.72]){
    await j.walk(x,.19);
    const raised=await j.stepJump(left,10,24);
    expect(raised,JSON.stringify(raised)).toMatchObject({room:market,y:26,hp:5,deaths:0,grounded:true});
  }
  await j.walk(18.1,.23);
  await feet(j,market,28);
  if(info)await j.picture(info,'crypt-real-market-western-approach');
  for(const f of [31,34,37,40,43]){
    await j.keys([down,jump],2,25);
    expect(await feet(j,market,f)).toMatchObject({hp:5});
  }
}

async function previewOpen(j:Journey,room:string){
  const known=(await j.read()).visited.includes(room);
  const p=await j.preview();
  expect(p.neighbor).toBe(room);
  expect(p.visited.includes(room)).toBe(known);
}

async function fall(j:Journey,room:string,f:number){
  await j.keys([down,jump],2,25);
  return feet(j,room,f);
}
async function rise(j:Journey,room:string,f:number){
  await j.keys([jump],33,17);
  return feet(j,room,f);
}
async function cryptUpper(j:Journey){
  await j.walk(14.5,.22);
  for(const f of [5,8,11])await fall(j,crypt,f);
}
async function enterCrypt(j:Journey,info?:TestInfo){
  await westMarket(j);
  await j.walk(14.5,.22);
  for(const f of [45,48])await fall(j,market,f);
  await previewOpen(j,crypt);
  if(info)await j.picture(info,'crypt-visible-first-approach-no-visit');
  const arrived=await j.through(down,crypt,85,[jump]);
  expect(arrived,JSON.stringify(arrived)).toMatchObject({room:crypt,y:2,hp:5,deaths:0,wet:false,grounded:true,oxygen:600});
  if(info)await j.picture(info,'crypt-authentic-market-arrival');
  await cryptUpper(j);
}
async function returnMarket(j:Journey,info?:TestInfo){
  await j.walk(14.5,.22);
  await feet(j,crypt,11);
  for(const f of [8,5,2])await rise(j,crypt,f);
  await previewOpen(j,market);
  const ret=await j.through(up,market,90,[jump]);
  expect(ret,JSON.stringify(ret)).toMatchObject({room:market,hp:5,deaths:0,wet:false,oxygen:600});
  await j.updates(31);
  await feet(j,market,48);
  if(info)await j.picture(info,'crypt-real-dry-return-to-market');
  for(const f of [45,43])await rise(j,market,f);
  await j.walk(18.25,.22);
  for(const f of [40,37,34,31,28])await rise(j,market,f);
}
async function assertGate(page:Page,active:boolean){
  const gate=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'flag' in e&&e.flag==='crypt:open'&&'solid' in e);
    const g=e as unknown as {solid:{active:boolean};open:number}|undefined;
    return g?{active:g.solid.active,open:g.open}:null;
  });
  expect(gate).toMatchObject({active});
}
async function lightOne(j:Journey,page:Page,key:LampKey,initial:number){
  const other=key===west?east:west;
  const before=await lamps(page);
  expect(atLamp(before,key)).toMatchObject({lit:false,charge:0});
  await j.keys([lightKey],10);
  const warm=await lamps(page);
  expect(atLamp(warm,key).charge).toBeGreaterThan(0);
  expect(atLamp(warm,key).lit).toBe(false);
  expect(atLamp(warm,other)).toMatchObject({charge:atLamp(before,other).charge,lit:atLamp(before,other).lit});
  expect((await raw(page)).flags[count]??0).toBe(initial);
  await j.updates(58);
  const cooled=atLamp(await lamps(page),key);
  expect(cooled.lit).toBe(false);
  expect(cooled.charge).toBeLessThanOrEqual(0);
  expect((await raw(page)).flags[key]).toBeFalsy();
  await j.keys([lightKey],65,25);
  expect(atLamp(await lamps(page),key)).toMatchObject({lit:true});
  expect((await raw(page)).flags[key]).toBe(1);
}

test('Склеп: реальный сухой вход и обратный подъём из Рынка без дара и без ставней',async({page},info)=>{
  const j=await cryptJourney(page,kit,market,win,['nahang']);
  await enterCrypt(j,info);
  expect(await lamps(page)).toMatchObject([{lit:false,charge:0},{lit:false,charge:0}]);
  await assertGate(page,true);
  expect((await raw(page)).flags[opened]).toBeFalsy();
  expect((await j.read()).abilities.slice().sort()).toEqual([...kit].sort());
  await returnMarket(j,info);
  expect((await raw(page)).flags[count]).toBeFalsy();
  expect((await j.read()).collected).toEqual([]);
});

async function lowerCrypt(j:Journey){
  await j.walk(41.5,.23);
  await feet(j,crypt,11);
  for(const f of [14,17,20,23,26,29,32])await fall(j,crypt,f);
  await j.walk(47.4,.23);
  return feet(j,crypt,32);
}
async function climbCrypt(j:Journey){
  await j.walk(41.5,.23);
  for(const f of [29,26,23,20,17,14,11])await rise(j,crypt,f);
  await j.walk(24.4,.25);
  return feet(j,crypt,11);
}
async function nearUpper(j:Journey){
  await j.walk(24.4,.25);
  return feet(j,crypt,11);
}
async function physicalInnerGrille(j:Journey,open:boolean){
  await j.keys([right],open?45:85,10);
  const s=await j.read();
  if(open)expect(s.x,JSON.stringify(s)).toBeGreaterThan(53);
  else expect(s.x,JSON.stringify(s)).toBeLessThan(52);
  expect(s,JSON.stringify(s)).toMatchObject({room:crypt,hp:5,deaths:0,wet:false});
}
async function noBronze(j:Journey,page:Page){
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return Array.from({length:5},(_,i)=>p.map.get(59,23+i));
  })).toEqual([1,1,1,1,1]);
  const s=await j.through(right,bronze,85,[jump]);
  expect(s).toMatchObject({room:crypt,hp:5,deaths:0,wet:false});
  expect(s.visited).not.toContain(bronze);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect((await j.read()).flags['boss:bronze']).toBeFalsy();
}

test('Склеп: первая лампа переживает Continue; повтор не считается, вторая открывает только нишу',async({page},info)=>{
  const j=await cryptJourney(page,[...kit,'light'],market,{...win,[shutters]:1},['nahang']);
  await enterCrypt(j,info);
  await nearUpper(j);
  await j.picture(info,'crypt-first-bowl-dark');
  await lightOne(j,page,west,0);
  expect(await raw(page)).toMatchObject({flags:{[west]:1,[count]:1}});
  expect((await raw(page)).flags[east]).toBeFalsy();
  expect((await raw(page)).flags[opened]).toBeFalsy();
  expect((await j.read()).toast).toMatch(/другом ярусе/iu);
  await j.picture(info,'crypt-one-lit-before-real-reload');
  await assertGate(page,true);
  await lowerCrypt(j);
  await physicalInnerGrille(j,false);
  expect((await j.read()).flags[opened]).toBeFalsy();
  expect(await j.continueSlot()).toMatchObject({room:market,flags:{[west]:1,[count]:1},coins:41});
  await enterCrypt(j);
  await nearUpper(j);
  const restored=await lamps(page);
  expect(atLamp(restored,west)).toMatchObject({lit:true,charge:0});
  expect(atLamp(restored,east)).toMatchObject({lit:false,charge:0});
  await j.keys([lightKey],95,5);
  expect((await raw(page)).flags[count]).toBe(1);
  expect((await raw(page)).flags[opened]).toBeFalsy();
  await lowerCrypt(j);
  await j.picture(info,'crypt-local-grille-shut-before-second-bowl');
  await lightOne(j,page,east,1);
  expect(await raw(page)).toMatchObject({flags:{[west]:1,[east]:1,[count]:2,[opened]:1,[shutters]:1},coins:41});
  expect((await j.read()).toast).toMatch(/реш[её]тк/iu);
  await j.picture(info,'crypt-local-grille-open-after-second-bowl');
  await assertGate(page,false);
  await physicalInnerGrille(j,true);
  await noBronze(j,page);
  await climbCrypt(j);
  await returnMarket(j,info);
  expect((await j.read()).collected).toEqual([]);
  expect((await j.continueSlot()).flags).toMatchObject({[west]:1,[east]:1,[count]:2,[opened]:1});
});

test('Склеп: обе чаши можно зажечь в обратном порядке без дневных ставней',async({page})=>{
  const j=await cryptJourney(page,[...kit,'light'],market,win,['nahang']);
  await enterCrypt(j);
  await lowerCrypt(j);
  await lightOne(j,page,east,0);
  expect(await raw(page)).toMatchObject({flags:{[east]:1,[count]:1}});
  expect((await raw(page)).flags[west]).toBeFalsy();
  expect((await raw(page)).flags[opened]).toBeFalsy();
  await climbCrypt(j);
  await lightOne(j,page,west,1);
  expect((await raw(page)).flags).toMatchObject({[west]:1,[east]:1,[count]:2,[opened]:1});
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  await assertGate(page,false);
  await returnMarket(j);
});

for(const [previous,next] of [[west,east],[east,west]] as const){
  test('Склеп: старый частичный слот '+previous+' восстанавливает соответствующую чашу',async({page})=>{
    const j=await cryptJourney(page,[...kit,'light'],crypt,{...win,[previous]:1,[count]:1},['nahang']);
    expect(j.resumed).toMatchObject({room:crypt,saveRoom:crypt,y:11,grounded:true,hp:5,coins:41});
    const restored=await lamps(page);
    expect(atLamp(restored,previous)).toMatchObject({lit:true,charge:0});
    expect(atLamp(restored,next)).toMatchObject({lit:false,charge:0});
    expect((await raw(page)).flags[opened]).toBeFalsy();
    if(next===east)await lowerCrypt(j);
    else await nearUpper(j);
    await lightOne(j,page,next,1);
    expect((await raw(page)).flags).toMatchObject({[west]:1,[east]:1,[count]:2,[opened]:1});
    const again=await j.continueSlot();
    expect(again).toMatchObject({room:crypt,coins:41,flags:{[opened]:1,[count]:2}});
    expect((await lamps(page)).every(l=>l.lit)).toBe(true);
    await assertGate(page,false);
  });
}

test('Склеп: один архивный счётчик не заменяет вторую чашу',async({page})=>{
  const j=await cryptJourney(page,[...kit,'light'],crypt,{...win,[count]:1},['nahang']);
  expect((await lamps(page)).every(l=>!l.lit)).toBe(true);
  await nearUpper(j);
  await lightOne(j,page,west,1);
  const snapshot=await raw(page);
  expect(snapshot.flags).toMatchObject({[west]:1,[count]:1});
  expect(snapshot.flags[east]).toBeFalsy();
  expect(snapshot.flags[opened]).toBeFalsy();
  await assertGate(page,true);
});

test('Склеп: две реальные архивные метки восстанавливают недостающий итог, один раз',async({page})=>{
  const j=await cryptJourney(page,kit,crypt,{...win,[west]:1,[east]:1,[count]:1},['nahang']);
  expect(j.resumed).toMatchObject({room:crypt,coins:41,flags:{[west]:1,[east]:1,[count]:2,[opened]:1}});
  expect((await lamps(page)).map(l=>l.lit)).toEqual([true,true]);
  await assertGate(page,false);
  const persisted=await raw(page);
  expect(persisted).toMatchObject({room:crypt,saveId:crypt,coins:41,flags:{[count]:2,[opened]:1}});
  expect(persisted.abilities).toEqual(kit);
  await j.continueSlot();
  expect(await raw(page)).toEqual(persisted);
});

test('Склеп: старый семантически решённый слот показывает огонь без дара и не дописывает метки',async({page},info)=>{
  const j=await cryptJourney(page,kit,crypt,{...win,[opened]:1,[shutters]:1},['nahang']);
  expect(j.resumed).toMatchObject({room:crypt,hp:5,coins:41,lighting:false,flags:{[opened]:1}});
  expect((await lamps(page)).every(l=>l.lit)).toBe(true);
  await nearUpper(j);
  await j.picture(info,'crypt-legacy-open-without-marker-or-light-gift');
  await j.keys([lightKey],75,5);
  for(const k of [west,east,count])expect((await raw(page)).flags[k]).toBeFalsy();
  await lowerCrypt(j);
  await assertGate(page,false);
  await physicalInnerGrille(j,true);
  await noBronze(j,page);
  expect((await raw(page)).abilities).toEqual(kit);
});

for(const [reason,flags,bosses,target] of [
  ['без свидетельства',{[lifted]:1},['nahang'],'r_threshold_yard'],
  ['без победы',win,[],'l_cave'],
] as const){
  test('Склеп: старый несовместимый адрес '+reason+' восстанавливается только в безопасной комнате',async({page})=>{
    const j=await cryptJourney(page,kit,crypt,{...flags,[west]:1,[count]:1},[...bosses]);
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,grounded:true,wet:false,hp:5,coins:41});
    expect(await raw(page)).toMatchObject({room:target,saveId:target,flags:{[west]:1,[count]:1,q_old_inlet_note:1},coins:41});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Склеп: пассивный свет звёздного облика без дара не зажигает лампу даже с удержанием',async({page})=>{
  const j=await cryptJourney(page,kit,crypt,win,['nahang'],true,true);
  await nearUpper(j);
  expect(await j.read()).toMatchObject({star:true,lighting:true,radius:190});
  await j.keys([lightKey],100,10);
  expect(atLamp(await lamps(page),west)).toMatchObject({lit:false,charge:0});
  expect((await raw(page)).flags[count]).toBeFalsy();
  expect((await raw(page)).abilities).not.toContain('light');
});

test('Склеп: доверенное касание держит Свет и зажигает одну настоящую чашу',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:667,height:375},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_crypt&ab=dash,pogo,swim,light&hd=1',baseURL).href);
    await page.waitForFunction(id=>(window as unknown as FannWindow).__dev?.play()?.def.id===id,crypt);
    // Dedicated gesture fixture; the keyboard tests prove both continuous paths.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.loadRoom('r_crypt',{x:23.45*16-p.player.body.w/2,y:11*16-p.player.body.h});
    });
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    await liveFrames(page,13);
    await t.button('light');
    await t.mask(BIT.light);
    await expect.poll(async()=>atLamp(await lamps(page),west)?.lit,{timeout:8500}).toBe(true);
    await t.release();
    expect(atLamp(await lamps(page),east)).toMatchObject({lit:false,charge:0});
    await page.screenshot({path:info.outputPath('crypt-trusted-light-on-upper-bowl.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:0,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(1);
  }finally{
    await mobile.close();
  }
});

test('Склеп: «Вечный фитиль» достаёт по расстоянию, но камень непрозрачен',async({page},info)=>{
  const j=await cryptJourney(page,[...kit,'light'],crypt,win,['nahang'],false,true);
  // The fixture isolates the walkable optional floor directly below the stone
  // divider. The nearby light grant itself is still an ordinary input.
  await j.place(crypt,44.47,44);
  const sense=()=>page.evaluate(key=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>'key' in e&&e.key===key)!;
    const dx=e.cx-p.player.cx,dy=e.cy-p.player.cy;
    const d=Math.hypot(dx,dy);
    let solid=false;
    for(let i=1;i<Math.ceil(d/5);i++){
      const k=i/Math.ceil(d/5);
      solid ||=p.map.solidRect(p.player.cx+dx*k,p.player.cy+dy*k,1,1);
    }
    return {d,r:p.lightRadius(),solid,lighting:p.lighting,x:p.player.cx/16,y:p.player.bottom/16};
  },east);
  await page.keyboard.down(lightKey);
  try{
    await j.keys([jump],7);
    const occluded=await sense();
    expect(occluded,JSON.stringify(occluded)).toMatchObject({r:190,solid:true,lighting:true});
    expect(occluded.d).toBeLessThan(occluded.r);
    expect(occluded.d).toBeGreaterThan(150);
    expect(atLamp(await lamps(page),east)).toMatchObject({lit:false,charge:0});
    await j.picture(info,'crypt-wick-radius-is-within-but-sealed-stone');
    await j.updates(26);
  }finally{await page.keyboard.up(lightKey);}
  expect((await raw(page)).flags[east]).toBeFalsy();
  expect((await raw(page)).flags[count]).toBeFalsy();

  await j.continueSlot();
  await lowerCrypt(j);
  const clear=await sense();
  expect(clear.solid).toBe(false);
  expect(clear.d).toBeLessThan(clear.r);
  await lightOne(j,page,east,0);
  expect((await raw(page)).flags).toMatchObject({[east]:1,[count]:1});
  expect((await raw(page)).flags[west]).toBeFalsy();
});
