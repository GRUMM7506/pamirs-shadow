import { quietPassages } from './quiet-passages';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';
quietPassages();

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const court = 'r_court', yard = 'r_threshold_yard', hall = 'r_hall1';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up = 'ArrowUp', jump = 'Space';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function courtJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = []) {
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
      visited: p.save.visited, abilities: p.save.abilities,
      modal: !!p.modal, modalLine: (p.modal as unknown as { i?: number } | null)?.i,
      saveRoom: p.save.room, toast:p.toast?.raw ?? p.toast?.text ?? null,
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

type Journey = Awaited<ReturnType<typeof courtJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false, deaths: 0 });
  return s;
}

async function yardLower(j: Journey) {
  // Ordinary keeper platform, not a start at the newly authored mouth.
  await j.walk(65.5, .32);
  await j.updates(25);
  await feet(j, yard, 31);
  await j.keys([down, jump], 2, 16);
  await feet(j, yard, 34);
  await j.keys([down, jump], 2, 16);
  await feet(j, yard, 37);
  await j.walk(68.4, .3);
  await j.keys([down, jump, right], 15, 12);
  await feet(j, yard, 40);
  await j.walk(74.8, .26);
  await j.keys([down, jump], 2, 19);
  await feet(j, yard, 43);
  await j.keys([down,jump],2,19);
  await feet(j,yard,45);
}

async function yardUpper(j: Journey) {
  await j.walk(75.5,.24);
  if ((await j.read()).y !== 45) {
    await j.keys([jump],32,15);
    await feet(j,yard,45);
  }
  await j.keys([jump],32,15);
  await feet(j,yard,43);
  await j.walk(74.7,.25);
  await j.keys([jump],32,15);
  await feet(j,yard,40);
  await j.walk(69.6,.2);
  await j.keys([jump,left],16,23);
  await feet(j,yard,37);
  await j.walk(65.55,.2);
  await j.keys([jump],32,15);
  await feet(j,yard,34);
  await j.keys([jump],32,15);
  await feet(j,yard,31);
  await j.walk(65.8,.27);
  await j.keys([jump],12);
  await j.keys([jump,right],14,25);
  return feet(j,yard,28);
}


const win = { [lifted]:1,[witness]:1 };
const letterKey='qi:let_bolo';
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; room:string; saveId:string; coins:number;
},slot);
const letters=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  return p.ents.filter(e=>'id' in e && e.id==='let_bolo' && !e.dead)
    .map(e=>({x:e.cx/16,y:e.cy/16}));
});
async function lowerYardToCourt(j:Journey){
  // Authentic route from the established keeper gallery, nowhere near the new mouth.
  await yardLower(j);
  await j.walk(44.5,.28);
  await feet(j,yard,45);
}

async function enterCourt(j:Journey,info?:TestInfo){
  // The Hall's native west gallery begins away from the new doorway.
  await j.place(hall,7.5,11);
  await j.walk(3.6,.28);
  await feet(j,hall,11);
  const visited=(await j.read()).visited.includes(court);
  const known=await j.preview();
  expect(known.neighbor).toBe(court);
  expect(known.visited.includes(court)).toBe(visited);
  if(info)await j.picture(info,'court-open-preview-from-the-hall');
  const reached=await j.through(left,court,75);
  expect(reached,JSON.stringify(reached)).toMatchObject({room:court,y:28,hp:5,wet:false,grounded:true,deaths:0,oxygen:600});
  if(info)await j.picture(info,'court-real-hall-arrival');
}
async function witnessKeeper(j:Journey){
  await j.walk(69.48,.28);
  await j.keys([up],2,14);
  expect(await j.read()).toMatchObject({modal:true,modalLine:0});
  for(let i=0;i<12 && (await j.read()).modal;i++){
    expect((await j.read()).flags[witness]).toBeFalsy();
    await j.keys(['Enter'],2,12);
  }
  expect(await j.read()).toMatchObject({modal:false,flags:{[lifted]:1,[witness]:1}});
}

test('Двор: старый слот без свидетельства открывается на сухом подходе, письмо не теряется',async({page})=>{
  const j=await courtJourney(page,kit,court,{[lifted]:1,[letterKey]:1},['nahang']);
  expect(j.resumed).toMatchObject({room:yard,saveRoom:yard,hp:5,wet:false,grounded:true,coins:41});
  expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
  expect(j.resumed.flags).toMatchObject({[letterKey]:1,'boss:nahang':1,'q_old_inlet_note':1});
  expect(j.resumed.flags[witness]).toBeFalsy();
  expect(await raw(page)).toMatchObject({room:yard,saveId:yard,coins:41,flags:{[letterKey]:1}});
  expect((await j.continueSlot()).room).toBe(yard);
});

for(const [note,flag] of [['найденное',letterKey],['уже доставленное','talk:q_let_bolo']] as const){
  test('Двор: '+note+' старое письмо не появляется снова',async({page})=>{
    const j=await courtJourney(page,kit,court,{...win,[flag]:1},['nahang']);
    expect(j.resumed).toMatchObject({room:court,saveRoom:court,hp:5,wet:false,grounded:true,coins:41});
    expect(j.resumed.flags[flag]).toBe(1);
    expect(await letters(page)).toEqual([]);
    await enterCourt(j);
    expect(await letters(page)).toEqual([]);
    expect((await j.read()).flags[flag]).toBe(1);
  });
}

async function courtYardUpper(j:Journey,top=true){
  await j.walk(74.8,.27);
  await feet(j,court,28);
  for(const f of (top?[26,23,20]:[26,23])){
    await j.keys([jump],32,16);
    await feet(j,court,f);
  }
}

test('Двор: поднятая створка не открывает двусторонний люк; реальное свидетельство открывает оба направления',async({page},info)=>{
  const j=await courtJourney(page,kit,'l_cave',{[lifted]:1},['nahang']);
  // Isolate the sealed underside from an otherwise unavailable old state; the
  // lower approach on the other side and the witnessed round trip are physical.
  await enterCourt(j);
  await courtYardUpper(j,false);
  const blocked=await j.through(up,yard,72,[jump]);
  expect(blocked,JSON.stringify(blocked)).toMatchObject({room:court,y:23,hp:5,wet:false,deaths:0});
  expect((await j.preview()).neighbor).toBeUndefined();

  // Resume the real old checkpoint before the keeper, then traverse the whole
  // descent to the proposed door instead of setting a player pose on the seam.
  await j.continueSlot();
  await j.place(yard,69.5,28);
  await lowerYardToCourt(j);
  const shut=await j.through(down,court,78,[jump]);
  expect(shut,JSON.stringify(shut)).toMatchObject({room:yard,y:48,hp:5,wet:false,deaths:0});
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(shut.visited).not.toContain(court);
  await j.picture(info,'court-yard-lifted-only-physical-shutter');
  await j.keys([jump],33,17);
  await feet(j,yard,45);
  await yardUpper(j);

  await witnessKeeper(j);
  expect((await raw(page)).flags[witness]).toBe(1);
  await lowerYardToCourt(j);
  await j.keys([down,jump],2,12);
  const first=await j.preview();
  expect(first.neighbor).toBe(court);
  expect(first.visited).not.toContain(court);
  expect(await j.through(down,court,85)).toMatchObject({room:court,hp:5,wet:false,deaths:0});
  await j.updates(21);
  await feet(j,court,20);
  await j.picture(info,'court-witnessed-upper-catch');
  await j.walk(74.9,.24);
  for(const f of [23,26,28]){
    await j.keys([down,jump],2,24);
    await feet(j,court,f);
  }
  await courtYardUpper(j);
  expect((await j.preview()).neighbor).toBe(yard);
  expect(await j.through(up,yard,70,[jump])).toMatchObject({room:yard,hp:5,wet:false,deaths:0,oxygen:600});
  await j.updates(34);
  await feet(j,yard,45);
  await j.picture(info,'court-yard-return-safe-boards');
  await yardUpper(j);
  expect((await j.read()).flags[letterKey]).toBeFalsy();
});

const lowerFloors=[31,34,37,40,43,46,49,52,55];
async function lowerCourt(j:Journey){
  await j.walk(46.04,.13);
  await feet(j,court,28);
  for(const f of lowerFloors){
    await j.keys([down,jump],2,26);
    await feet(j,court,f);
  }
  await j.walk(69.5,.31);
  await feet(j,court,59);
}
async function lowerCourtEscape(j:Journey, inspectFoundation=false){
  await j.walk(62.8,.19);
  await j.stepJump(left,9,23);
  await feet(j,court,58);
  if(inspectFoundation){
    await j.walk(31.55,.24);
    await j.keys([left],45,12);
    const edge=await feet(j,court,58);
    expect(edge.x).toBeCloseTo(31.31,1);
    expect(edge.hp).toBe(5);
  }
  await j.walk(46.04,.13);
  for(const f of [...lowerFloors].reverse().concat(28)){
    await j.keys([jump],33,17);
    await feet(j,court,f);
  }
}

async function crossSpitter(j:Journey,page:Page,info?:TestInfo){
  const enemy=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const e=p.ents.find(e=>e.enemy&&!e.dead&&'mobLook' in e&&e.mobLook==='spitter');
    return e ? {x:e.cx/16, t:'windup' in e?Number(e.windup):0} : null;
  });
  await page.keyboard.down(left);
  try{
    await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<165;i++){
        g.update();
        if((g.scene as Play).ents.some(e=>'mobLook' in e&&e.mobLook==='spitter'&&'windup' in e&&Number(e.windup)>0))break;
      }
    });
  }finally{await page.keyboard.up(left);}
  const cue=(await enemy())!;
  expect(cue.t).toBeGreaterThan(0);
  expect(await j.read()).toMatchObject({room:court,y:28,hp:5,deaths:0,wet:false});
  if(info)await j.picture(info,'court-live-spitter-tells-before-shot');
  // The projectile follows a visible horizontal line. Reflect it with the
  // same ordinary melee action available at this story checkpoint.
  for(let repeat=0;repeat<2;repeat++){
    const nearShot=await page.evaluate(()=>{
      const g=(window as unknown as W).__game;
      for(let i=0;i<270;i++){
        g.update();
        const p=g.scene as Play;
        const shot=p.ents.find(e=>!e.dead&&'friendly' in e&&!e.friendly
          && p.player.cx-e.cx>10 && p.player.cx-e.cx<=29 && Math.abs(p.player.cy-e.cy)<12);
        if(shot)return true;
      }
      return false;
    });
    expect(nearShot,JSON.stringify({enemy:await enemy(),player:await j.read()})).toBe(true);
    await j.keys(['KeyX'],4,8);
    expect(await page.evaluate(()=>{
      const p=(window as unknown as W).__game.scene as Play;
      return p.ents.some(e=>!e.dead&&'friendly' in e&&e.friendly);
    })).toBe(true);
    await j.updates(70);
    expect((await j.read()).hp).toBe(5);
  }
  expect(await enemy()).toBeNull();
  await j.walk(46.04,.13);
  expect(await feet(j,court,28)).toMatchObject({hp:5});
}

test('Двор: письмо Зухры берётся внизу и сохраняется после сухого возврата в зал',async({page},info)=>{
  const j=await courtJourney(page,kit,'l_cave',win,['nahang']);
  expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
  await enterCourt(j,info);
  expect(await letters(page)).toHaveLength(1);
  expect((await j.read()).flags[letterKey]).toBeFalsy();
  await crossSpitter(j,page,info);
  await lowerCourt(j);
  const safe=await j.read();
  expect(safe.flags[letterKey]).toBeFalsy();
  expect(await letters(page)).toHaveLength(1);
  // Mail bay is safe to stand in, rather than requiring interaction under a hit.
  await j.updates(115);
  expect(await j.read()).toMatchObject({room:court,y:59,hp:safe.hp,deaths:0,wet:false,grounded:true});
  await j.picture(info,'court-quiet-mail-bay-before-take');
  await j.walk(72.6,.29);
  expect(await letters(page)).toEqual([]);
  expect((await j.read()).flags[letterKey]).toBe(1);
  expect((await j.read()).toast).toContain('Зухр');
  expect((await raw(page)).flags[letterKey]).toBe(1);
  expect((await j.read()).collected).not.toContain('secret:r_court:6,13');
  await lowerCourtEscape(j);
  const home=await j.through(right,hall,345);
  expect(home,JSON.stringify(home)).toMatchObject({room:hall,y:11,wet:false,grounded:true,deaths:0,hp:5});
  await j.picture(info,'court-normal-dry-hall-return');
  const resumed=await j.continueSlot();
  expect(resumed).toMatchObject({room:'l_cave',saveRoom:'l_cave',flags:{[letterKey]:1,[witness]:1}});
  await enterCourt(j);
  expect(await letters(page)).toEqual([]);
});

test('Двор: верхняя галерея ведёт к Храму, нижний люк к Рынку открыт',async({page},info)=>{
  const j=await courtJourney(page,[...kit,'light'],'l_cave',win,['nahang']);
  await enterCourt(j);
  // This independent geometry test isolates the gallery shaft after the main
  // test already proved the live horizontal approach and enemy.
  await j.place(court,44.6,28);
  for(const f of [25,22,19,16,13,11]){
    await j.keys([jump],32,17);
    const now=await j.read();
    if(f===13 && now.y===11)break;
    await feet(j,court,f);
  }
  await feet(j,court,11);
  await j.walk(15.5,.34);
  await j.picture(info,'court-blue-domestic-gallery');
  const open=await j.through(left,'r_temple',120);
  expect(open).toMatchObject({room:'r_temple',y:11,hp:5,wet:false,deaths:0});
  const returned=await j.through(right,court,60);
  expect(returned).toMatchObject({room:court,y:11,hp:5,wet:false,deaths:0});
  const boundary=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [
      ...Array.from({length:5},(_,i)=>p.map.get(0,6+i)),
      ...Array.from({length:6},(_,i)=>p.map.get(42+i,p.map.h-1)),
    ];
  });
  expect(boundary).toEqual([...Array(5).fill(0),1,0,0,0,0,1]);
  expect((await j.read()).visited).toContain('r_temple');
  expect((await j.read()).visited).not.toContain('r_market');
});

test('Двор: старый глиняный тайник отдельно от письма, монеты однажды и сухой выход',async({page},info)=>{
  const j=await courtJourney(page,kit,'l_cave',{...win,[letterKey]:1},['nahang']);
  const cache='secret:r_court:6,13',purse='coins:r_court:behind-grain-seal';
  // Isolate the optional branch from combat and the already delivered letter.
  const near=async()=>{
    await j.place(court,72.2,59);
    await j.walk(77.8,.25);
    await feet(j,court,59);
  };
  await near();
  expect((await j.read()).collected).not.toContain(cache);
  expect((await j.read()).collected).not.toContain(purse);
  await j.picture(info,'court-hidden-clay-before-approach');
  await j.walk(84.4,.29);
  await feet(j,court,62);
  expect(await j.read()).toMatchObject({coins:67,collected:expect.arrayContaining([cache,purse]),hp:5});
  await j.picture(info,'court-hidden-clay-found');
  await j.walk(79.5,.2);
  await j.stepJump(left,11,22);
  await feet(j,court,59);
  await lowerCourtEscape(j,true);
  expect(await j.continueSlot()).toMatchObject({coins:67,collected:expect.arrayContaining([cache,purse])});
  await near();
  await j.walk(84.4,.29);
  expect((await j.read()).coins).toBe(67);
});

test('Двор: доверенный сенсорный спуск и обратный прыжок через дворовый люк',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_threshold_yard&ab=dash,pogo,swim&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='r_threshold_yard');
    // Desktop plays the full earned path; mobile isolates one-finger gestures.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags.r_threshold_lifted=1;
      p.save.flags.r_threshold_witnessed=1;
      p.save.flags['boss:nahang']=1;
      p.loadRoom('r_threshold_yard',{x:44.55*16-p.player.body.w/2,y:45*16-p.player.body.h});
    });
    const state=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {room:p.def.id,y:p.player.bottom/16,ground:p.player.onGround,hp:p.hp,d:p.save.deaths};
    });
    const touch=new FannTouch(page,await mobile.newCDPSession(page));
    await liveFrames(page,9);
    await touch.stick(0,29);
    await touch.mask(BIT.down);
    await expect.poll(state,{timeout:8500}).toMatchObject({room:court,y:20,ground:true,hp:5,d:0});
    await touch.release();
    await page.screenshot({path:info.outputPath('court-trusted-touch-arrival.png')});
    await touch.button('jump');
    await touch.mask(BIT.jump);
    await expect.poll(state,{timeout:8500}).toMatchObject({room:yard,hp:5,d:0});
    await touch.release();
    await expect.poll(state,{timeout:8500}).toMatchObject({room:yard,y:45,ground:true,hp:5,d:0});
    await page.screenshot({path:info.outputPath('court-trusted-touch-return.png')});
    const a=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(a).toMatchObject({keyboard:0,synthetic:0,maxActive:1});
    expect(a.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{
    await mobile.close();
  }
});
