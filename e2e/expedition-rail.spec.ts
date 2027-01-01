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
const down = 'ArrowDown', jump = 'Space', lightKey = 'KeyV';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function railJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = [], star = false) {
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

type Journey = Awaited<ReturnType<typeof railJourney>>;
async function feet(j: Journey, room: string, y: number) {
  const s = await j.read();
  expect(s, JSON.stringify(s)).toMatchObject({ room, y, grounded: true, wet: false, deaths: 0 });
  return s;
}

const lampFlag='lamp:r_temple:21,8';
const litFlag='temple:open';
const solvedFlag='r_sogd_rail';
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
async function lowerTemple(j:Journey,to=29){
  await j.walk(41.55,.25);
  await feet(j,temple,11);
  for(const f of [14,17,20,23,26,29]){
    await j.keys([down,jump],2,28);
    await feet(j,temple,f);
    if(f===to)break;
  }
}
async function templeWest(j:Journey){
  await lowerTemple(j);
  await j.walk(32.58,.26);
  await j.stepJump(left,8,18);
  await feet(j,temple,28);
  await j.walk(3.35,.24);
  await feet(j,temple,28);
}
const templeLit={temple:1,[litFlag]:1,[lampFlag]:1};
const bowlX=43.5, railFloor=45, shutters='r_sogd_shutters';
const idle={warm:0,live:false,reached:0};

const copper=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const e=p.ents.find(e=>'warm' in e && 'reached' in e && 'live' in e);
  if(!e || !('warm' in e) || !('reached' in e) || !('live' in e))return null;
  return {x:e.cx/16,warm:Number(e.warm),reached:Number(e.reached),live:e.live===true};
});
const localGrille=(page:Page)=>page.evaluate(()=>{
  const p=(window as unknown as W).__game.scene as Play;
  const e=p.ents.find(e=>'flag' in e && e.flag==='r_sogd_rail' && 'solid' in e);
  if(!e || !('solid' in e)||!('open' in e))return null;
  return {x:e.x/16,open:Number(e.open),solid:(e.solid as {active:boolean}).active};
});
async function enterRail(j:Journey,info?:TestInfo){
  await templeWest(j);
  const hasVisited=(await j.read()).visited.includes(rail);
  const view=await j.preview();
  expect(view.neighbor).toBe(rail);
  expect(view.visited.includes(rail)).toBe(hasVisited);
  if(info)await j.picture(info,'rail-preview-only-through-earned-temple-grille');
  const arrived=await j.through(left,rail,95);
  expect(arrived,JSON.stringify(arrived)).toMatchObject({room:rail,y:railFloor,grounded:true,wet:false,hp:5,oxygen:600,deaths:0});
  if(info)await j.picture(info,'rail-real-temple-arrival');
}
async function bowl(j:Journey){
  await j.walk(bowlX,.21);
  await feet(j,rail,railFloor);
}

test('Медная жилка: негорящая храмовая лампа физически закрывает обе стороны и превью',async({page},info)=>{
  const j=await railJourney(page,kit,'l_cave',win,['nahang']);
  await enterTemple(j);
  await templeWest(j);
  expect(await j.through(left,rail,100)).toMatchObject({room:temple,y:28,hp:5,wet:false,deaths:0});
  expect((await j.read()).x).toBeCloseTo(2.3125,1);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect((await j.read()).visited).not.toContain(rail);
  expect((await raw(page)).flags[litFlag]).toBeFalsy();
  await j.picture(info,'rail-unlit-temple-face-is-physically-shut');

  // Isolate the reverse face of an otherwise unreachable invalid state.
  await j.continueSlot();
  await j.place(rail,54.3,railFloor);
  const reverse=await j.through(right,temple,95);
  expect(reverse,JSON.stringify(reverse)).toMatchObject({room:rail,y:railFloor,hp:5,wet:false,deaths:0});
  expect(reverse.x).toBeCloseTo(57.6875,1);
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(reverse.visited).not.toContain(temple);
  expect(reverse.flags[litFlag]).toBeFalsy();
});

test('Медная жилка: настоящая лампа, непрерывный луч, решётка, возврат и сохранение',async({page},info)=>{
  const j=await railJourney(page,[...kit,'light'],'l_cave',win,['nahang']);
  await enterTemple(j);
  await templeLampWalk(j);
  expect((await raw(page)).flags[litFlag]).toBeFalsy();
  await j.keys([lightKey],72,11);
  expect((await raw(page)).flags).toMatchObject(templeLit);
  await enterRail(j,info);
  expect(await copper(page)).toMatchObject({x:bowlX,...idle});
  expect(await localGrille(page)).toMatchObject({x:25,solid:true});
  await j.walk(bowlX-6,.26);
  await j.keys([lightKey],72,7);
  expect(await copper(page)).toMatchObject(idle);
  expect((await raw(page)).flags[solvedFlag]).toBeFalsy();

  await bowl(j);
  await page.keyboard.down(lightKey);
  try{
    await j.updates(23);
    expect(await copper(page)).toMatchObject({warm:23,live:false,reached:0});
    await j.updates(1);
    expect(await copper(page)).toMatchObject({warm:24,live:true,reached:0});
    expect((await raw(page)).flags[solvedFlag]).toBeFalsy();
    await j.keys([left],30);
    expect((await copper(page))!.reached).toBeGreaterThan(2);
    await j.picture(info,'rail-warm-and-progressing-but-unsaved');
  }finally{ await page.keyboard.up(lightKey); }
  await j.updates(2);
  expect(await copper(page)).toMatchObject(idle);
  expect((await raw(page)).flags[solvedFlag]).toBeFalsy();
  await j.picture(info,'rail-releasing-light-clears-transient-lane');

  // Leave the supported lane while Light is still genuinely held. It must
  // reset without latching, even though the ray remains visible in the air.
  await bowl(j);
  await page.keyboard.down(lightKey);
  try{
    await j.updates(24);
    expect(await copper(page)).toMatchObject({warm:24,live:true});
    await j.keys([jump],8);
    expect((await j.read()).lighting).toBe(true);
    expect((await j.read()).grounded).toBe(false);
    expect(await copper(page)).toMatchObject(idle);
    expect((await raw(page)).flags[solvedFlag]).toBeFalsy();
  }finally{ await page.keyboard.up(lightKey); }
  await j.updates(34);

  await bowl(j);
  await page.keyboard.down(lightKey);
  try{
    await j.updates(24);
    expect(await copper(page)).toMatchObject({warm:24,live:true});
    await j.keys([left],61);
    expect((await raw(page)).flags[solvedFlag]).toBeFalsy();
    expect((await copper(page))!.reached).toBeGreaterThanOrEqual(8);
    await j.keys([left],31);
    expect((await raw(page)).flags).toMatchObject({[litFlag]:1,[solvedFlag]:1});
  }finally{ await page.keyboard.up(lightKey); }
  await j.updates(40);
  expect(await localGrille(page)).toMatchObject({open:1,solid:false});
  await j.walk(22.35,.29);
  await feet(j,rail,railFloor);
  await j.picture(info,'rail-after-light-local-west-recess-accessible');
  expect((await j.read()).visited).not.toContain('r_sogd_daylight');
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  expect((await j.preview()).neighbor).toBeUndefined();
  const back=await j.through(right,temple,325);
  expect(back).toMatchObject({room:temple,y:28,hp:5,wet:false,deaths:0,oxygen:600,grounded:true});
  await j.picture(info,'rail-real-reciprocal-return-to-temple');
  const resumes=await j.continueSlot();
  expect(resumes).toMatchObject({room:'l_cave',flags:{[litFlag]:1,[solvedFlag]:1}});
  await enterTemple(j);
  await enterRail(j);
  expect(await localGrille(page)).toMatchObject({open:1,solid:false});
  await bowl(j);
  await j.keys([lightKey],85,17);
  expect((await raw(page)).flags[solvedFlag]).toBe(1);
  expect((await raw(page)).flags[shutters]).toBeFalsy();
});

for(const own of [false,true]){
  test('Медная жилка: пассивный Звёздный ореол не заряжает чашу ('+(own?'дар есть':'нет дара')+')',async({page})=>{
    const j=await railJourney(page,own?[...kit,'light']:kit,rail,{...win,...templeLit},['nahang'],true);
    expect(j.resumed).toMatchObject({room:rail,grounded:true,y:railFloor,hp:5,star:true,lighting:true});
    await bowl(j);
    await j.updates(86);
    expect(await copper(page)).toMatchObject(idle);
    if(!own){
      await j.keys([lightKey],84,9);
      expect((await j.read()).lighting).toBe(true);
      expect((await j.read()).abilities).not.toContain('light');
      expect(await copper(page)).toMatchObject(idle);
    }else{
      await page.keyboard.down(lightKey);
      try{
        await j.updates(24);
        expect(await copper(page)).toMatchObject({warm:24,live:true,reached:0});
        // Still holding the key, walk off the short eligible span to the right.
        await j.keys([right],33);
        expect((await j.read()).x).toBeGreaterThan(bowlX+2);
        expect((await j.read()).lighting).toBe(true);
        expect(await copper(page)).toMatchObject(idle);
      }finally{ await page.keyboard.up(lightKey); }
    }
    expect((await j.read()).flags[solvedFlag]).toBeFalsy();
    expect((await raw(page)).flags[solvedFlag]).toBeFalsy();
  });
}

test('Медная жилка: старый решённый слот сразу держит медь и решётку открытыми даже без дара',async({page},info)=>{
  const j=await railJourney(page,kit,rail,{...win,...templeLit,[solvedFlag]:1},['nahang']);
  expect(j.resumed).toMatchObject({room:rail,saveRoom:rail,y:railFloor,grounded:true,hp:5,wet:false,flags:{[litFlag]:1,[solvedFlag]:1}});
  expect(j.resumed.abilities).not.toContain('light');
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  expect(await localGrille(page)).toMatchObject({open:1,solid:false});
  await j.walk(22.35,.32);
  expect(await j.read()).toMatchObject({room:rail,y:railFloor,grounded:true,wet:false,hp:5,deaths:0});
  expect((await j.read()).abilities).not.toContain('light');
  await j.picture(info,'rail-old-solved-west-side-without-rearming');
  await bowl(j);
  await j.keys([lightKey],72,6);
  expect((await raw(page)).flags).toMatchObject({[litFlag]:1,[solvedFlag]:1});
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  expect((await j.continueSlot()).room).toBe(rail);
  expect(await localGrille(page)).toMatchObject({open:1,solid:false});
});

for(const [why,flags,bosses,target] of [
  ['без храмовой лампы',win,['nahang'],temple],
  ['без свидетельства',{...templeLit,[lifted]:1},['nahang'],'r_threshold_yard'],
  ['без Наҳанга',{...templeLit,...win},[],'l_cave'],
] as const){
  test('Медная жилка: неподходящий старый слот '+why+' возвращается в безопасную комнату',async({page})=>{
    const j=await railJourney(page,kit,rail,{...flags,[solvedFlag]:1},[...bosses]);
    expect(j.resumed).toMatchObject({room:target,saveRoom:target,grounded:true,hp:5,wet:false,coins:41});
    expect(j.resumed.flags).toMatchObject({[solvedFlag]:1,q_old_inlet_note:1});
    expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
    expect(await raw(page)).toMatchObject({room:target,saveId:target,coins:41,flags:{[solvedFlag]:1}});
    if(target===temple)expect((await raw(page)).flags[litFlag]).toBeFalsy();
    expect((await j.continueSlot()).room).toBe(target);
  });
}

test('Медная жилка: доверенные два пальца ведут свет по дорожке без клавиатуры',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_sogd_rail&ab=dash,pogo,swim,light&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='r_sogd_rail');
    // Isolate the intended combined gesture from the full authored entrance,
    // which the independent keyboard test already walks and earns.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags.r_threshold_witnessed=1;
      p.save.flags['boss:nahang']=1;
      p.save.flags['temple:open']=1;
      p.loadRoom('r_sogd_rail',{x:43.5*16-p.player.body.w/2,y:45*16-p.player.body.h});
    });
    await liveFrames(page,11);
    const t=new FannTouch(page,await mobile.newCDPSession(page));
    const state=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {x:p.player.cx/16,y:p.player.bottom/16,hp:p.hp,learned:p.has('light'),lit:!!p.save.flags.r_sogd_rail};
    });
    await t.button('light',1);
    await t.mask(BIT.light);
    await expect.poll(()=>copper(page),{timeout:7500}).toMatchObject({warm:24,live:true});
    expect(await state()).toMatchObject({lit:false,learned:true});
    await t.stick(-31,0,2);
    await t.mask(BIT.light|BIT.left);
    await expect.poll(state,{timeout:7500}).toMatchObject({lit:true,hp:5,y:45});
    await expect.poll(()=>localGrille(page),{timeout:6500}).toMatchObject({solid:false});
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev.play()!.player.cx/16<23.7);
    await t.release();
    await page.screenshot({path:info.outputPath('rail-trusted-two-fingers-real-local-consequence.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({maxActive:2,keyboard:0,synthetic:0});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(2);
  }finally{
    await mobile.close();
  }
});

test('Медная жилка: до розжига нижний люк физически закрыт, а верх Прямой не разведан',async({page})=>{
  const j=await railJourney(page,[...kit,'light'],rail,{...win,...templeLit},['nahang']);
  expect(await localGrille(page)).toMatchObject({solid:true});
  // Compare the actual descent from the lower ledge independently of the
  // separate foreground grille that otherwise prevents earlier scouting.
  await j.place(rail,14.5,48);
  const shut=await j.through(down,'r_sogd_daylight',90,[jump]);
  expect(shut,JSON.stringify(shut)).toMatchObject({room:rail,y:50,grounded:true,hp:5,wet:false,deaths:0});
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(shut.visited).not.toContain('r_sogd_daylight');
  expect(shut.visited).not.toContain('r_line');
  expect((await raw(page)).flags[shutters]).toBeFalsy();
  const walls=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [
      p.map.get(12,0),p.map.get(17,0),
      ...Array.from({length:4},(_,i)=>p.map.solidRect((13+i)*16,50*16,16,16)),
    ];
  });
  expect(walls).toEqual([1,1,true,true,true,true]);
  await j.keys([jump],31,15);
  await feet(j,rail,48);
});

test('Медная жилка: после розжига нижний люк двусторонний, пока дневные ставни ещё закрыты',async({page},info)=>{
  const daylight='r_sogd_daylight';
  const j=await railJourney(page,[...kit,'light'],rail,{...win,...templeLit,[solvedFlag]:1},['nahang']);
  await j.walk(22.25,.26);
  await feet(j,rail,45);
  await j.walk(14.5,.3);
  await feet(j,rail,48);
  expect((await j.preview()).neighbor).toBe(daylight);
  await j.picture(info,'rail-lit-counterweight-recess-daylight-hatch-open');
  const open=await j.through(down,daylight,90,[jump]);
  expect(open,JSON.stringify(open)).toMatchObject({room:daylight,hp:5,wet:false,deaths:0});
  await j.updates(25);
  await feet(j,daylight,2);
  expect((await j.read()).flags[shutters]).toBeFalsy();
  const returned=await j.through('ArrowUp',rail,75,[jump]);
  expect(returned,JSON.stringify(returned)).toMatchObject({room:rail,hp:5,wet:false,deaths:0});
  expect((await j.read()).visited).not.toContain('r_line');
});
