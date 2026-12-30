import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const temple='r_temple', rail='r_sogd_rail', day='r_sogd_daylight';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', up='ArrowUp', jump = 'Space', lightKey = 'KeyV';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function dayJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], star = false) {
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

type Journey = Awaited<ReturnType<typeof dayJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false, deaths: 0 });
  return s;
}

const lampFlag='lamp:r_temple:21,8';
const litFlag='temple:open';
const solvedFlag='r_sogd_rail';
const win={ [lifted]:1, [witness]:1 };
const raw=(page:Page)=>page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)!) as {
  flags:Record<string,number>; abilities:string[]; room:string; saveId:string; coins:number;
},slot);
const templeLit={temple:1,[litFlag]:1,[lampFlag]:1};
const shutters='r_sogd_shutters';
async function lightRail(j:Journey,page:Page){
  await j.walk(43.5,.23);
  await feet(j,rail,45);
  await page.keyboard.down(lightKey);
  try{
    await j.updates(24);
    expect((await j.read()).flags[solvedFlag]).toBeFalsy();
    await j.keys([left],101);
    expect((await j.read()).flags[solvedFlag]).toBe(1);
  }finally{ await page.keyboard.up(lightKey); }
  await j.updates(39);
}
async function lowerRail(j:Journey){
  await j.walk(22.35,.29);
  await feet(j,rail,45);
  await j.walk(14.5,.27);
  await feet(j,rail,48);
}
const solvedRail={[solvedFlag]:1};
const freeShutters={[shutters]:1};
const dayMouthX=14.5;
const controlX=51.5, controlFloor=45;
const returnGate=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const e=p.ents.find(e=>'flag' in e&&e.flag==='r_sogd_rail'&&'solid' in e);
  if(!e||!('solid' in e)||!('open' in e))return null;
  return {solid:(e.solid as {active:boolean}).active,open:Number(e.open)};
});
async function enterDay(j:Journey,info?:TestInfo){
  await j.walk(dayMouthX,.26);
  await feet(j,rail,48);
  const knew=(await j.read()).visited.includes(day);
  const before=await j.preview();
  expect(before.neighbor).toBe(day);
  expect(before.visited.includes(day)).toBe(knew);
  if(info)await j.picture(info,'daylight-first-preview-after-earned-rail');
  const arrived=await j.through(down,day,92,[jump]);
  expect(arrived,JSON.stringify(arrived)).toMatchObject({room:day,y:2,grounded:true,wet:false,oxygen:600,hp:5,deaths:0});
  if(info)await j.picture(info,'daylight-actual-rail-arrival');
}
async function dayUpperFloor(j:Journey){
  for(const f of [5,8,11]){
    await j.keys([down,jump],2,24);
    await feet(j,day,f);
  }
}
async function closeOnRail(j:Journey,info?:TestInfo){
  await j.walk(dayMouthX,.24);
  let now=await j.read();
  for(let i=0;i<6 && now.y>2;i++){
    const before=now;
    await j.keys([jump],33,18);
    now=await j.read();
    expect(now,JSON.stringify({before,now})).toMatchObject({room:day,hp:5,wet:false,grounded:true,deaths:0});
    expect(now.y).toBeLessThan(before.y);
  }
  await feet(j,day,2);
  expect((await j.preview()).neighbor).toBe(rail);
  const returnTo=await j.through(up,rail,70,[jump]);
  expect(returnTo).toMatchObject({room:rail,hp:5,deaths:0,wet:false,oxygen:600});
  await j.updates(34);
  await feet(j,rail,48);
  if(info)await j.picture(info,'daylight-real-upward-return-to-rail');
}

test('Шахта дневного окна: флаг ставней не заменяет пройденную жилку ни на одном лице',async({page},info)=>{
  const j=await dayJourney(page,kit,rail,{...win,...templeLit,...freeShutters},['nahang']);
  // The historic inconsistent save cannot pass the first interior bar.
  // Isolate both faces of the new seam to prove its own guard independently.
  await j.place(rail,14.5,48);
  expect(await j.through(down,day,90,[jump])).toMatchObject({room:rail,hp:5,deaths:0,wet:false,grounded:true});
  expect((await j.preview()).neighbor).toBeUndefined();
  expect((await j.read()).visited).not.toContain(day);
  expect((await j.read()).flags[solvedFlag]).toBeFalsy();
  await j.picture(info,'daylight-closed-rail-side-no-preview');
  const second=await j.continueSlot();
  expect(second).toMatchObject({room:rail,flags:{[shutters]:1}});
  await j.place(day,14.5,5);
  expect(await j.through(up,rail,85,[jump])).toMatchObject({room:day,hp:5,deaths:0,wet:false,grounded:true});
  expect(await returnGate(page)).toMatchObject({solid:true});
  expect((await j.preview()).neighbor).toBeUndefined();
  await j.picture(info,'daylight-closed-return-with-false-shutters-only');
});

test('Шахта дневного окна: реальный луч открывает сухой спуск и возврат ещё до ставней',async({page},info)=>{
  const j=await dayJourney(page,[...kit,'light'],rail,{...win,...templeLit},['nahang']);
  expect(j.resumed.flags[solvedFlag]).toBeFalsy();
  expect(j.resumed.flags[shutters]).toBeFalsy();
  await lightRail(j,page);
  expect((await raw(page)).flags).toMatchObject({[solvedFlag]:1,[litFlag]:1});
  await lowerRail(j);
  await enterDay(j,info);
  await dayUpperFloor(j);
  expect((await j.read()).flags[shutters]).toBeFalsy();
  await closeOnRail(j,info);
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  expect((await j.read()).abilities).not.toContain('wall');
  expect((await j.read()).abilities).not.toContain('double');
});

test('Шахта дневного окна: старый честный луч позволяет войти и вернуться в темноте без дара',async({page})=>{
  const j=await dayJourney(page,kit,rail,{...win,...templeLit,...solvedRail},['nahang']);
  expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
  await lowerRail(j);
  await enterDay(j);
  await dayUpperFloor(j);
  await closeOnRail(j);
  expect(await j.read()).toMatchObject({coins:41,collected:[],lighting:false,flags:{[solvedFlag]:1}});
  expect((await j.read()).flags[shutters]).toBeFalsy();
});

const shaftDown=[
  [14,44.5],[17,44.5],[20,43.14],[23,43.14],[26,43.14],[29,43.14],
  [32,44.47],[35,44.47],[38,44.47],[41,44.47],[44,44.47],
] as const;
async function lowerDay(j:Journey){
  for(const [f,x] of shaftDown){
    await j.walk(x,.21);
    await j.keys([down,jump],2,25);
    await feet(j,day,f);
  }
  // An ordinary deliberate drop from the last board used to skip the
  // landing as well. The solid ritual platform must catch it at f45.
  await j.keys([down,jump],2,25);
  await feet(j,day,45);
  await j.walk(controlX,.28);
  await feet(j,day,controlFloor);
}
async function upperDay(j:Journey){
  await j.walk(44.47,.23);
  await feet(j,day,45);
  await j.keys([jump],32,17);
  await feet(j,day,44);
  for(const f of [41,38,35,32,29,26,23,20,17,14,11]){
    if(f===20)await j.walk(43.14,.22);
    await j.keys([jump],32,18);
    await feet(j,day,f);
  }
}
const weight=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const e=p.ents.find(e=>'releaseFrames' in e);
  if(!e||!('releaseFrames' in e))return null;
  return {x:e.cx/16,y:e.cy/16,t:Number(e.releaseFrames),solved:!!p.save.flags.r_sogd_shutters};
});
async function sealedSide(j:Journey,room:string,dir:typeof left|typeof right,y:number,x:number){
  const s=await j.through(dir,room,130);
  expect(s,JSON.stringify(s)).toMatchObject({room:day,y,grounded:true,wet:false,hp:5,deaths:0});
  expect(s.x).toBeCloseTo(x,1);
  expect(s.visited).not.toContain(room);
  expect((await j.preview()).neighbor).toBeUndefined();
}

test('Шахта дневного окна: действие у колеса открывает западные ворота Рынка, но не Мастерскую',async({page},info)=>{
  const j=await dayJourney(page,kit,rail,{...win,...templeLit,...solvedRail},['nahang']);
  await lowerRail(j);
  await enterDay(j,info);
  await dayUpperFloor(j);
  // The upper Workshop grille requires its own order, independent of the lower wheel.
  await j.walk(4.6,.31);
  expect(await j.through(left,'r_measure_workshop',130)).toMatchObject({room:day,y:11,hp:5,deaths:0,wet:false,grounded:true});
  expect((await j.preview()).neighbor).toBeUndefined();
  expect((await j.read()).visited).not.toContain('r_measure_workshop');
  await lowerDay(j);
  await sealedSide(j,'r_market',right,45,57.6875);
  await j.walk(controlX,.24);
  expect(await weight(page)).toMatchObject({x:controlX,t:0,solved:false});
  // Standing beside the mechanism does not operate it through ambient light.
  await j.updates(58);
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  // An Up input within reach while airborne must not release the wheel.
  await j.keys([jump],4);
  const airborne=await j.read();
  expect(airborne.grounded).toBe(false);
  expect(Math.hypot(airborne.x-controlX,(airborne.y-.625)-(controlFloor-.5))*16).toBeLessThan(29);
  await j.keys([up],1,39);
  await feet(j,day,45);
  expect(await weight(page)).toMatchObject({t:0,solved:false});
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  await j.picture(info,'daylight-counterweight-before-same-camera');
  await j.keys([up],1);
  const released=(await weight(page))!;
  expect(released.solved).toBe(true);
  expect(released.t).toBeGreaterThanOrEqual(34);
  expect((await raw(page)).flags).toMatchObject({[solvedFlag]:1,[shutters]:1});
  expect((await j.read()).abilities).not.toContain('light');
  await j.updates(48);
  expect(await weight(page)).toMatchObject({t:0,solved:true});
  await j.picture(info,'daylight-visible-morning-beam-same-camera');
  await j.keys([up],3,32);
  expect(await weight(page)).toMatchObject({t:0,solved:true});
  expect((await raw(page)).flags[shutters]).toBe(1);
  expect(await j.read()).toMatchObject({coins:41,collected:[],hp:5,deaths:0});
  const market=await j.through(right,'r_market',135);
  expect(market).toMatchObject({room:'r_market',y:28,hp:5,wet:false,deaths:0});
  const returned=await j.through(left,day,85);
  expect(returned).toMatchObject({room:day,y:45,hp:5,wet:false,deaths:0});
  await upperDay(j);
  await j.walk(4.6,.3);
  expect(await j.through(left,'r_measure_workshop',130)).toMatchObject({room:day,y:11,hp:5,deaths:0,wet:false,grounded:true});
  expect((await j.preview()).neighbor).toBeUndefined();
  expect((await j.read()).visited).not.toContain('r_measure_workshop');
  await closeOnRail(j,info);
  expect(await j.continueSlot()).toMatchObject({room:rail,saveRoom:rail,coins:41,flags:{[solvedFlag]:1,[shutters]:1}});
  await lowerRail(j);
  await enterDay(j);
  expect(await weight(page)).toMatchObject({t:0,solved:true});
});

test('Шахта дневного окна: изолированный механизм без луча не выдаёт ставни',async({page})=>{
  const j=await dayJourney(page,kit,rail,{...win,...templeLit},['nahang']);
  await j.place(day,controlX,controlFloor);
  expect(await weight(page)).toMatchObject({t:0,solved:false});
  await j.keys([up],3,5);
  expect(await weight(page)).toMatchObject({t:0,solved:false});
  expect((await j.read()).flags[solvedFlag]).toBeFalsy();
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  expect((await j.read()).toast).toMatch(/жилк|луч/);
});

test('Шахта дневного окна: старое открытое окно сразу восстановлено без нового дара или действия',async({page},info)=>{
  const j=await dayJourney(page,kit,day,{...win,...templeLit,...solvedRail,...freeShutters},['nahang']);
  expect(j.resumed).toMatchObject({room:day,saveRoom:day,grounded:true,wet:false,hp:5,coins:41,lighting:false,flags:{[shutters]:1}});
  expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
  expect(await weight(page)).toMatchObject({solved:true,t:0});
  await lowerDay(j);
  await j.picture(info,'daylight-old-saved-beam-without-new-light-gift');
  await j.keys([up],3,41);
  expect(await weight(page)).toMatchObject({solved:true,t:0});
  expect(await j.read()).toMatchObject({coins:41,collected:[],lighting:false,flags:{[shutters]:1}});
  await upperDay(j);
  await closeOnRail(j);
  expect((await j.continueSlot()).room).toBe(day);
  expect(await weight(page)).toMatchObject({solved:true,t:0});
});

for(const [name,flags,bosses,target] of [
  ['без пройденной жилки',{...win,...templeLit},['nahang'],rail],
  ['без храмовой лампы',win,['nahang'],temple],
  ['без свидетельства',{[lifted]:1,...templeLit},['nahang'],'r_threshold_yard'],
  ['без победы над Наҳангом',{...win,...templeLit},[],'l_cave'],
] as const){
  test('Шахта дневного окна: импорт '+name+' возвращает к последнему безопасному этапу',async({page})=>{
    const j=await dayJourney(page,kit,day,{...flags,...freeShutters},[...bosses]);
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,grounded:true,wet:false,hp:5,coins:41});
    expect(j.resumed.flags).toMatchObject({[shutters]:1,q_old_inlet_note:1});
    expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,flags:{[shutters]:1}});
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Шахта дневного окна: доверенные касания спускают, возвращают и запускают противовес',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_sogd_rail&ab=dash,pogo,swim&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='r_sogd_rail');
    // Desktop traverses the whole real approach and earns the Rail result.
    // This fixture isolates trusted mobile gestures on the actual handles.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags.r_threshold_witnessed=1;
      p.save.flags['boss:nahang']=1;
      p.save.flags['temple:open']=1;
      p.save.flags.r_sogd_rail=1;
      p.loadRoom('r_sogd_rail',{x:14.55*16-p.player.body.w/2,y:48*16-p.player.body.h});
    });
    const pose=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {room:p.def.id,y:p.player.bottom/16,feet:p.player.onGround,hp:p.hp,light:p.has('light'),done:!!p.save.flags.r_sogd_shutters};
    });
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    await liveFrames(page,10);
    await t.stick(0,30);
    await t.mask(BIT.down);
    await expect.poll(pose,{timeout:7800}).toMatchObject({room:day,y:2,feet:true,hp:5,light:false,done:false});
    await t.release();
    await page.screenshot({path:info.outputPath('daylight-trusted-drop-safe-landing.png')});
    await t.button('jump');
    await t.mask(BIT.jump);
    await expect.poll(pose,{timeout:7800}).toMatchObject({room:rail,hp:5,done:false});
    await t.release();
    await expect.poll(pose,{timeout:7800}).toMatchObject({room:rail,y:48,feet:true,hp:5,done:false});

    // Isolate the mechanism itself after the genuine touch seam round trip.
    // The normal keyboard journey proves every board between these positions.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.loadRoom('r_sogd_daylight',{x:51.5*16-p.player.body.w/2,y:45*16-p.player.body.h});
    });
    await liveFrames(page,10);
    await t.stick(0,-30);
    await t.mask(BIT.up);
    await expect.poll(pose,{timeout:7800}).toMatchObject({room:day,y:45,hp:5,light:false,done:true,feet:true});
    await t.release();
    await liveFrames(page,44);
    expect(await weight(page)).toMatchObject({solved:true,t:0});
    await page.screenshot({path:info.outputPath('daylight-trusted-up-actual-window-open.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:1,keyboard:0,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
  }finally{
    await mobile.close();
  }
});
