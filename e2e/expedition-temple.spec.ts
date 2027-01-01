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
const court='r_court', temple='r_temple', rail='r_sogd_rail';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up = 'ArrowUp', jump = 'Space', lightKey = 'KeyV';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function templeJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], star = false) {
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
      frescoes:p.save.frescoes, heartShards:p.save.heartShards,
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

type Journey = Awaited<ReturnType<typeof templeJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false, deaths: 0 });
  return s;
}

const lampFlag='lamp:r_temple:21,8';
const litFlag='temple:open';
const cache='secret:r_temple:3,8';
const purse='coins:r_temple:4,9';
const heart='heart:r_temple:5,14';
const fresco='ruins_temple';
const win={ [lifted]:1, [witness]:1 };
async function courtUpper(j:Journey){
  // Previous authored residential approach well before the new western door.
  await j.place(court,44.6,28);
  for(const f of [25,22,19,16,13,11]){
    await j.keys([jump],32,17);
    if(f===13 && (await j.read()).y===11)break;
    await feet(j,court,f);
  }
  await feet(j,court,11);
  await j.walk(4.2,.29);
  await feet(j,court,11);
}
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number;
},slot);
const nativeLamp=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const e=p.ents.find(e=>'key' in e && e.key==='lamp:r_temple:21,8' && 'charge' in e);
  if(!e || !('lit' in e) || !('charge' in e) || !('persist' in e) || !('requiresLight' in e))return null;
  return {x:e.cx/16,y:e.cy/16,lit:e.lit===true,charge:Number(e.charge),persist:e.persist===true,requiresLight:e.requiresLight===true};
});
const gate=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const e=p.ents.find(e=>e.x===15*16 && 'flag' in e && e.flag==='temple:open'&&'solid' in e);
  if(!e || !('open' in e) || !('solid' in e))return null;
  return {x:e.x/16,open:Number(e.open),solid:(e.solid as {active:boolean}).active};
});
async function enterTemple(j:Journey,info?:TestInfo){
  await courtUpper(j);
  const before=(await j.read()).visited.includes(temple);
  const preview=await j.preview();
  expect(preview.neighbor).toBe(temple);
  expect(preview.visited.includes(temple)).toBe(before);
  if(info)await j.picture(info,'temple-open-court-side-preview');
  const arrived=await j.through(left,temple,90);
  expect(arrived,JSON.stringify(arrived)).toMatchObject({room:temple,y:11,grounded:true,wet:false,hp:5,deaths:0,oxygen:600});
  if(info)await j.picture(info,'temple-actual-court-ingress');
}
async function templeLampWalk(j:Journey){
  await j.walk(30.1,.23);
  await feet(j,temple,11);
  await j.stepJump(left,11,24);
  await feet(j,temple,9);
  await j.walk(22.25,.24);
  await feet(j,temple,9);
}
async function courtReturn(j:Journey,info?:TestInfo){
  const back=await j.through(right,court,350);
  expect(back,JSON.stringify(back)).toMatchObject({room:court,y:11,grounded:true,wet:false,hp:5,deaths:0,oxygen:600});
  if(info)await j.picture(info,'temple-actual-court-return');
  await j.walk(44.6,.32);
  await feet(j,court,11);
}

test('Храм огня: двусторонний сухой вход и возврат без чароға и наград',async({page},info)=>{
  const j=await templeJourney(page,kit,'l_cave',win,['nahang']);
  expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
  await enterTemple(j,info);
  await templeLampWalk(j);
  await j.keys([lightKey],70,7);
  expect(await nativeLamp(page)).toMatchObject({lit:false,charge:0,requiresLight:true,persist:true});
  expect((await raw(page)).flags[litFlag]).toBeFalsy();
  const collision=await gate(page);
  expect(collision).toMatchObject({x:15,solid:true});
  await j.walk(16.5,.24);
  await j.keys([left],36,7);
  expect(await j.read()).toMatchObject({room:temple,y:9,hp:5,deaths:0});
  expect((await j.read()).x).toBeCloseTo(16.3125,1);
  await courtReturn(j,info);
  expect(await j.read()).toMatchObject({coins:41,collected:[],heartShards:0,frescoes:[]});
  expect((await j.read()).abilities).not.toContain('light');
});

test('Храм огня: настоящее удержание разжигает лампу, меняет местную решётку и сохраняется',async({page},info)=>{
  const j=await templeJourney(page,[...kit,'light'],'l_cave',win,['nahang']);
  await enterTemple(j,info);
  await templeLampWalk(j);
  expect(await nativeLamp(page)).toMatchObject({x:21.5,lit:false,charge:0,persist:true});
  await j.picture(info,'temple-lamp-closed-same-camera');
  await j.keys([lightKey],15);
  expect(await nativeLamp(page)).toMatchObject({lit:false});
  expect((await nativeLamp(page))!.charge).toBeGreaterThan(14);
  expect((await nativeLamp(page))!.charge).toBeLessThan(60);
  expect((await raw(page)).flags[litFlag]).toBeFalsy();
  await j.updates(75);
  expect(await nativeLamp(page)).toMatchObject({lit:false,charge:0});
  await j.keys([lightKey],70,7);
  expect(await nativeLamp(page)).toMatchObject({lit:true});
  expect(await gate(page)).toMatchObject({solid:false,open:1});
  expect(await raw(page)).toMatchObject({room:'l_cave',saveId:'l_cave',flags:{temple:1,[lampFlag]:1,[litFlag]:1}});
  await j.picture(info,'temple-lamp-lit-same-camera');
  await j.walk(13.1,.25);
  await feet(j,temple,9);
  expect((await j.read()).frescoes).not.toContain(fresco);
  expect((await j.read()).collected).not.toContain(heart);
  await courtReturn(j);
  const resumed=await j.continueSlot();
  expect(resumed.flags).toMatchObject({temple:1,[lampFlag]:1,[litFlag]:1});
  await enterTemple(j);
  await templeLampWalk(j);
  expect(await nativeLamp(page)).toMatchObject({lit:true});
  expect(await gate(page)).toMatchObject({solid:false});
  await j.keys([lightKey],82,7);
  expect((await raw(page)).flags.temple).toBe(1);
  expect(Object.keys((await raw(page)).flags).filter(k=>k.startsWith('lamp:r_temple:'))).toEqual([lampFlag]);
});

async function lowerTemple(j:Journey,to=29){
  await j.walk(41.55,.25);
  await feet(j,temple,11);
  for(const f of [14,17,20,23,26,29]){
    await j.keys([down,jump],2,28);
    await feet(j,temple,f);
    if(f===to)break;
  }
}
async function lowerExit(j:Journey,f=29){
  await j.walk(41.55,.25);
  await feet(j,temple,f);
  for(const next of [26,23,20,17,14,11].filter(y=>y<f)){
    await j.keys([jump],34,17);
    await feet(j,temple,next);
  }
}

test('Храм огня: камень между чароғом и лампой блокирует луч даже в радиусе',async({page},info)=>{
  const j=await templeJourney(page,[...kit,'light'],'l_cave',win,['nahang']);
  await enterTemple(j);
  await lowerTemple(j,20);
  await j.walk(31.2,.23);
  await j.keys([jump],34,17);
  await feet(j,temple,17);
  await j.walk(25.45,.26);
  await j.keys([jump],34,17);
  await feet(j,temple,14);
  await j.walk(21.5,.25);
  const under=await feet(j,temple,14);
  const target=(await nativeLamp(page))!;
  expect(Math.hypot(target.x-under.x,target.y-(under.y-.625))*16).toBeLessThan(150);
  const occlusion=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [9,10,11].map(y=>p.map.get(21,y));
  });
  expect(occlusion).toEqual([1,1,1]);
  await j.keys([lightKey],85);
  expect(await nativeLamp(page)).toMatchObject({lit:false,charge:0});
  expect((await raw(page)).flags[litFlag]).toBeFalsy();
  await j.picture(info,'temple-light-stops-under-native-lamp');
});

for(const own of [false,true]){
  test('Храм огня: пассивный Звёздный ореол без действия не зажигает лампу ('+(own?'дар есть':'нет дара')+')',async({page})=>{
    const j=await templeJourney(page,own?[...kit,'light']:kit,temple,win,['nahang'],true);
    expect(j.resumed).toMatchObject({room:temple,star:true,lighting:true,grounded:true,hp:5});
    await templeLampWalk(j);
    await j.updates(110);
    expect((await j.read()).lighting).toBe(true);
    expect(await nativeLamp(page)).toMatchObject({lit:false,charge:0});
    if(!own){
      await j.keys([lightKey],85,10);
      expect(await nativeLamp(page)).toMatchObject({lit:false,charge:0});
      expect((await j.read()).abilities).not.toContain('light');
      expect((await raw(page)).flags[litFlag]).toBeFalsy();
    }else{
      await j.keys([lightKey],65,7);
      expect(await nativeLamp(page)).toMatchObject({lit:true});
      expect((await raw(page)).flags[litFlag]).toBe(1);
    }
  });
}

const solved={temple:1,[lampFlag]:1,[litFlag]:1};
const readFresco=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const modal=p.modal as { id?:string;fresh?:boolean }|null;
  return modal?.id ? {id:modal.id,fresh:modal.fresh} : null;
});
test('Храм огня: старый зажжённый слот открывается сухим; фреска и осколок сохраняются по старым ключам',async({page},info)=>{
  const j=await templeJourney(page,kit,temple,{...win,...solved},['nahang']);
  expect(j.resumed).toMatchObject({room:temple,saveRoom:temple,y:11,wet:false,grounded:true,hp:5});
  expect(j.resumed.abilities).not.toContain('light');
  expect(await nativeLamp(page)).toMatchObject({lit:true,charge:0});
  expect(await gate(page)).toMatchObject({open:1,solid:false});
  await templeLampWalk(j);
  await j.keys([lightKey],78,8);
  expect((await j.read()).flags).toMatchObject(solved);
  await j.walk(9.5,.23);
  expect((await j.read()).frescoes).toEqual([]);
  await j.keys([up],2,35);
  expect(await readFresco(page)).toEqual({id:fresco,fresh:true});
  await j.picture(info,'temple-native-fresco-first-read');
  await j.keys(['Enter'],3,5);
  expect(await readFresco(page)).toBeNull();
  await j.walk(5.5,.30);
  await j.updates(15);
  expect(await j.read()).toMatchObject({collected:expect.arrayContaining([heart]),heartShards:1,hp:5,deaths:0});
  const restarted=await j.continueSlot();
  expect(restarted).toMatchObject({room:temple,frescoes:[fresco],heartShards:1,collected:expect.arrayContaining([heart]),flags:solved});
  expect(restarted.abilities).not.toContain('light');
  expect(await nativeLamp(page)).toMatchObject({lit:true,charge:0});
  await templeLampWalk(j);
  await j.walk(5.5,.29);
  expect((await j.read()).heartShards).toBe(1);
  await j.walk(9.5,.25);
  await j.keys([up],2,34);
  expect(await readFresco(page)).toEqual({id:fresco,fresh:false});
  expect((await j.read()).frescoes).toEqual([fresco]);
  expect((await raw(page)).flags.temple).toBe(1);
});

for(const [name,flags,bosses,target] of [
  ['без свидетельства',{[lifted]:1},['nahang'],'r_threshold_yard'],
  ['без победы над Наҳангом',win,[],'l_cave'],
] as const){
  test('Храм огня: импортированный слот '+name+' выходит в безопасную комнату',async({page})=>{
    const j=await templeJourney(page,kit,temple,{...flags,...solved},[...bosses]);
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,hp:5,wet:false,grounded:true,coins:41});
    expect(j.resumed.flags).toMatchObject({...solved,q_old_inlet_note:1});
    expect(j.resumed.abilities).not.toContain('light');
    expect(await raw(page)).toMatchObject({room:target,saveId:target,flags:solved,coins:41});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Храм огня: тайник с прежним адресом даёт 30 монет один раз и не запирает нижний склад',async({page},info)=>{
  const j=await templeJourney(page,kit,'l_cave',win,['nahang']);
  await enterTemple(j);
  await lowerTemple(j);
  await j.walk(49.1,.30);
  await feet(j,temple,29);
  expect((await j.read()).collected).not.toContain(cache);
  expect((await j.read()).collected).not.toContain(purse);
  await j.picture(info,'temple-cache-clay-before-approach');
  await j.walk(53.55,.30);
  await feet(j,temple,29);
  expect(await j.read()).toMatchObject({coins:71,collected:expect.arrayContaining([cache,purse]),hp:5,deaths:0});
  await j.picture(info,'temple-cache-native-30-coins');
  await lowerExit(j);
  await courtReturn(j);
  expect(await j.continueSlot()).toMatchObject({coins:71,collected:expect.arrayContaining([cache,purse])});
  await enterTemple(j);
  await lowerTemple(j);
  await j.walk(53.55,.30);
  expect((await j.read()).coins).toBe(71);
});

test('Храм огня: темнота оставляет западную решётку закрытой и скрывает Галерею',async({page})=>{
  const j=await templeJourney(page,[...kit,'light'],'l_cave',win,['nahang']);
  await enterTemple(j);
  await lowerTemple(j);
  await j.walk(32.58,.26);
  await j.stepJump(left,8,18);
  await feet(j,temple,28);
  const wall=await j.through(left,rail,275,[lightKey]);
  expect(wall).toMatchObject({room:temple,y:28,hp:5,wet:false,deaths:0});
  expect(wall.x).toBeCloseTo(2.3125,1);
  expect(wall.visited).not.toContain(rail);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [23,24,25,26,27].map(y=>p.map.solidRect(16,y*16,16,16));
  })).toEqual(Array(5).fill(true));
});

test('Храм огня: после розжига западный проход в Галерею возвращается без решения жилки',async({page})=>{
  const j=await templeJourney(page,[...kit,'light'],'l_cave',{...win,...solved},['nahang']);
  await enterTemple(j);
  await lowerTemple(j);
  await j.walk(32.58,.26);
  await j.stepJump(left,8,18);
  await feet(j,temple,28);
  const arrived=await j.through(left,rail,275);
  expect(arrived).toMatchObject({room:rail,y:45,hp:5,wet:false,deaths:0});
  expect(arrived.flags.r_sogd_rail).toBeFalsy();
  const returned=await j.through(right,temple,95);
  expect(returned).toMatchObject({room:temple,y:28,hp:5,wet:false,deaths:0});
});

test('Храм огня: доверенное удержание сенсорной кнопки Свет меняет реальную решётку',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_temple&ab=dash,pogo,swim,light&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='r_temple');
    // The keyboard scenario proves actual access to this spot; isolate the
    // mobile gesture without adding a second fixture to the positive story path.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags.r_threshold_witnessed=1;
      p.loadRoom('r_temple',{x:22.25*16-p.player.body.w/2,y:9*16-p.player.body.h});
    });
    await liveFrames(page,10);
    expect(await nativeLamp(page)).toMatchObject({lit:false,charge:0});
    expect(await gate(page)).toMatchObject({solid:true});
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    await t.button('light');
    await t.mask(BIT.light);
    await expect.poll(()=>nativeLamp(page),{timeout:6500}).toMatchObject({lit:true});
    await t.release();
    await expect.poll(()=>gate(page)).toMatchObject({solid:false});
    await t.stick(-30,0);
    await t.mask(BIT.left);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev.play()!.player.cx/16<13.8);
    await t.release();
    await page.screenshot({path:info.outputPath('temple-trusted-touch-beyond-lit-gate.png')});
    const a=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(a).toMatchObject({keyboard:0,synthetic:0,maxActive:1});
    expect(a.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{
    await mobile.close();
  }
});

test('Храм огня: старый смысловой флаг восстанавливает лампу даже без координатной метки',async({page})=>{
  const j=await templeJourney(page,[...kit,'light'],temple,{...win,temple:1,[litFlag]:1},['nahang']);
  const before=await raw(page);
  expect(before.flags[lampFlag]).toBeUndefined();
  expect(j.resumed).toMatchObject({room:temple,saveRoom:temple,y:11,grounded:true,flags:{temple:1,[litFlag]:1}});
  expect(await nativeLamp(page)).toMatchObject({lit:true,charge:0});
  expect(await gate(page)).toMatchObject({open:1,solid:false});
  await templeLampWalk(j);
  await j.keys([lightKey],80,9);
  const after=await raw(page);
  expect(after.flags.temple).toBe(before.flags.temple);
  expect(after.flags[lampFlag]).toBeUndefined();
  expect(after.abilities).toEqual(before.abilities);
  expect((await j.continueSlot()).flags[litFlag]).toBe(1);
  expect(await nativeLamp(page)).toMatchObject({lit:true,charge:0});
});
