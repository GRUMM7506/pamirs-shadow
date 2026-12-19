import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop };
const tower = 'r_watch', yard = 'r_threshold_yard', hall = 'r_hall1', stair = 'r_stair';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
const down = 'ArrowDown', jump = 'Space';
const witness = 'r_threshold_witnessed', lifted = 'r_threshold_lifted';
const kit = ['dash', 'pogo', 'swim'];
type Direction = typeof left | typeof right | 'ArrowDown' | 'ArrowUp';

async function hallJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }, bosses: string[] = []) {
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

type Journey = Awaited<ReturnType<typeof hallJourney>>;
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


async function completeWitness(j: Journey) {
  await j.keys(['ArrowUp'],2,14);
  expect(await j.read()).toMatchObject({modal:true,modalLine:0});
  for(let i=0;i<12 && (await j.read()).modal;i++) {
    expect((await j.read()).flags[witness]).toBeFalsy();
    await j.keys(['Enter'],2,12);
  }
  expect(await j.read()).toMatchObject({modal:false,flags:{[witness]:1,[lifted]:1}});
}

const win = { [lifted]:1,[witness]:1 };
const withoutWitness = { [lifted]:1 };

test('Колонный зал: поднятая створка ещё не открывает нижний ход со двора', async ({page}) => {
  const j = await hallJourney(page, kit, 'l_cave', withoutWitness, ['nahang']);
  await j.place(yard,69.5,28);
  await yardLower(j);
  const sealed = await j.through(down,hall,100);
  expect(sealed,JSON.stringify(sealed)).toMatchObject({room:yard,grounded:true,hp:5});
  expect((await j.preview()).neighbor).toBeUndefined();
  expect(sealed.flags[witness]).toBeFalsy();
  expect(sealed.y).toBe(48);
  expect(sealed.visited).not.toContain(hall);
  await yardUpper(j);
});

test('Колонный зал: после разговора со старым слотом можно спуститься по настилам',async({page},info)=>{
  const j=await hallJourney(page,kit,'l_cave',withoutWitness,['nahang']);
  expect(j.resumed.flags).toMatchObject({'boss:nahang':1,[lifted]:1});
  expect(j.resumed.flags[witness]).toBeFalsy();
  expect(j.resumed.abilities.slice().sort()).toEqual([...kit].sort());
  await j.place(yard,69.5,28);
  await completeWitness(j);
  await yardLower(j);
  await j.keys([down,jump],2,11);
  expect(await j.read()).toMatchObject({room:yard,grounded:false});
  expect((await j.preview()).neighbor).toBe(hall);
  expect((await j.read()).visited).not.toContain(hall);
  const entered=await j.through(down,hall,100);
  expect(entered,JSON.stringify(entered)).toMatchObject({room:hall,hp:5,deaths:0,wet:false,oxygen:600});
  await j.updates(25);
  await j.picture(info,'hall-yards-actual-arrival');
  await j.keys([down,jump],2,19);
  await feet(j,hall,5);

  await j.walk(22.5,.4);
  await feet(j,hall,11);
  await j.walk(29.2,.23);
  await page.keyboard.down(jump);
  try{
    await j.updates(12);
    await j.keys([right,'KeyC','KeyX'],15);
  }finally{await page.keyboard.up(jump);}
  await j.updates(29);
  await feet(j,hall,9);
  await j.walk(74.9,.3);
  await feet(j,hall,11);
  await j.walk(76.2,.2);
  await j.stepJump(right,10,22);
  await feet(j,hall,9);
  await crossGuardian(j,page,info);
  await j.walk(121.9,.36);
  await feet(j,hall,12);
  await j.stepJump(right,10,22);
  await feet(j,hall,10);
  await j.walk(145.5,.35);
  await j.updates(15);
  expect(await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return p.ents.some(e=>'text' in e && typeof e.text==='string' && e.text.includes('вниз с досок, к чаше') && 'show' in e && Number(e.show)>.8);
  })).toBe(true);
  await j.picture(info,'hall-live-eastern-fire-shaft');
  expect((await j.read()).collected).not.toContain('secret:r_hall1:behind-pilaster');

  await j.walk(134.5,.35);
  await j.keys([jump],32,18);
  await feet(j,hall,8);
  await j.keys([jump],32,18);
  await feet(j,hall,5);
  await j.keys([jump],32,18);
  await feet(j,hall,2);
  expect((await j.preview()).neighbor).toBe(stair);
  const returned=await j.through('ArrowUp',stair,45,[jump]);
  expect(returned,JSON.stringify(returned)).toMatchObject({room:stair,deaths:0,wet:false,oxygen:600});
  await j.updates(33);
  expect((await j.read()).y).toBe(62);
  await j.picture(info,'hall-return-via-stair-shaft');
  const old=await j.continueSlot();
  expect(old).toMatchObject({room:'l_cave',saveRoom:'l_cave',flags:{[witness]:1,'boss:nahang':1,q_old_inlet_note:1}});
  expect(old.bosses).toContain('nahang');
});

async function noNeighbor(j: Journey, target: string) {
  expect((await j.preview()).neighbor).not.toBe(target);
}

test('Колонный зал: без свидетельства решётки башни и ступеней закрыты с обеих сторон',async({page})=>{
  const j=await hallJourney(page,kit,'l_cave',withoutWitness,['nahang']);
  // This negative test checks the actual barrier from each otherwise
  // unreachable side. The positive player route starts well before the mouth.
  for(const [room,x,floor] of [[tower,14.5,62],[stair,45.5,62]] as const) {
    await j.place(room,x,floor);
    expect(await j.through(down,hall,95)).toMatchObject({room,hp:5,deaths:0});
    await noNeighbor(j,hall);
    expect((await j.read()).visited).not.toContain(hall);
  }
  for(const [room,x] of [[yard,15.5],[tower,45.5],[stair,135.5]] as const) {
    await j.place(hall,x,5);
    expect(await j.through('ArrowUp',room,75,[jump])).toMatchObject({room:hall,hp:5,deaths:0});
    await noNeighbor(j,room);
  }
});

test('Колонный зал: Ход к чаше открыт, границы Двора и Фресок остаются камнем',async({page})=>{
  const j=await hallJourney(page,kit,'l_cave',win,['nahang']);
  await j.place(hall,2.6,11);
  const wall=await j.through(left,'r_court',80);
  expect(wall).toMatchObject({room:hall,hp:5,deaths:0});
  await noNeighbor(j,'r_court');
  const boundary=await page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    return [
      ...Array.from({length:5},(_,i)=>p.map.get(0,6+i)),
      ...Array.from({length:6},(_,i)=>p.map.get(12+i,p.map.h-1)),
      ...Array.from({length:6},(_,i)=>p.map.get(132+i,p.map.h-1)),
    ];
  });
  expect(boundary).toEqual([...Array(11).fill(1),1,0,0,0,0,1]);
  for(const id of ['r_shrine','r_court','r_frescoes']) expect((await j.read()).visited).not.toContain(id);
});

async function crossGuardian(j:Journey,page:Page,info:TestInfo){
  const guard=()=>page.evaluate(()=>{
    const p=(window as unknown as W).__game.scene as Play;
    const found=p.ents.find(e=>e.enemy&&!e.dead&&'mobLook' in e&&e.mobLook==='guardian') as (typeof p.ents[number]&{windup:number;state:number;facing:number})|undefined;
    return found ? {x:found.cx/16,tell:found.windup,state:found.state,facing:found.facing} : null;
  });
  // Stay on the west arrival ledge until the enemy turns and gives its tell.
  for(let i=0;i<140 && !((await guard())?.tell);i++) await j.updates(5);
  const cue=await guard();
  expect(cue,JSON.stringify({cue,player:await j.read()})).toMatchObject({state:1,tell:expect.any(Number)});
  expect(cue!.tell).toBeGreaterThan(0);
  await j.picture(info,'hall-guardian-live-tell');
  // Let the telegraph finish and watch the charge close in. Then jump
  // over the moving guardian, rather than absorbing the hit or mutating it.
  const player=await j.read();
  for(let step=0;step<165;step++){
    const e=await guard();
    if(e?.state===2 && e.x-player.x<4.8)break;
    await j.updates(1);
  }
  expect(await guard()).toMatchObject({state:2,facing:-1});
  await j.stepJump(right,7,30,20);
  await j.walk(108.5,.31);
  expect(await j.read()).toMatchObject({room:hall,deaths:0,hp:player.hp});
}

test('Колонный зал: сухой возврат в нижние настилы Двора',async({page},info)=>{
  const j=await hallJourney(page,kit,'l_cave',win,['nahang']);
  await j.place(yard,69.5,28);
  await yardLower(j);
  expect(await j.through(down,hall,100)).toMatchObject({room:hall,hp:5,wet:false});
  await feet(j,hall,2);
  // Leave the catch and re-climb it, rather than immediately bouncing
  // through the transition with the previous room's velocity.
  await j.keys([down,jump],2,17);
  await feet(j,hall,5);
  await j.keys([jump],32,18);
  await feet(j,hall,2);
  expect((await j.preview()).neighbor).toBe(yard);
  expect(await j.through('ArrowUp',yard,50,[jump])).toMatchObject({room:yard,hp:5,wet:false});
  await j.updates(32);
  await j.picture(info,'hall-to-yard-dry-return');
  await yardUpper(j);
});

test('Колонный зал: сухая лоджия Башни проходима в обе стороны',async({page},info)=>{
  const j=await hallJourney(page,kit,'l_cave',win,['nahang']);
  await j.place(tower,7.5,45);
  await j.walk(14.5,.24);
  for(const f of [47,50,53,56,62]){
    await j.keys([down,jump],2,28);
    await feet(j,tower,f);
  }
  await j.keys([down,jump],2,11);
  expect((await j.preview()).neighbor).toBe(hall);
  expect((await j.read()).visited).not.toContain(hall);
  expect(await j.through(down,hall,70)).toMatchObject({room:hall,hp:5,wet:false,deaths:0});
  await feet(j,hall,2);
  await j.keys([down,jump],2,20);
  await feet(j,hall,5);
  await j.keys([jump],32,17);
  await feet(j,hall,2);
  expect((await j.preview()).neighbor).toBe(tower);
  expect(await j.through('ArrowUp',tower,50,[jump])).toMatchObject({room:tower,hp:5,wet:false,deaths:0});
  await j.updates(30);
  await feet(j,tower,62);
  await j.walk(16.42,.13);
  for(const f of [59,56]){
    await j.keys([jump],32,16);
    await feet(j,tower,f);
  }
  await j.walk(14.45,.24);
  for(const f of [53,50,47,45]){
    await j.keys([jump],32,16);
    await feet(j,tower,f);
  }
  await j.walk(6.2,.46);
  expect(await j.read()).toMatchObject({room:tower,y:45,hp:5,wet:false});
  await j.picture(info,'hall-watch-loggia-dry-return');
});

test('Колонный зал: тайник за пилястрой открывается намеренно, не на проходе, и не выдаётся повторно',async({page},info)=>{
  const j=await hallJourney(page,kit,'l_cave',win,['nahang']);
  const hide='secret:r_hall1:behind-pilaster';
  const purse='coins:r_hall1:behind-pilaster';
  const start=async()=>{
    // Separately isolate the optional route on the main floor; the other
    // specs reach that floor from actual Yard/Watch/Stair entry.
    await j.place(hall,21.5,11);
    const downTo=async(f:number)=>{
      await j.keys([down,jump],2,35);
      return feet(j,hall,f);
    };
    for(const f of [17,20,23,26]) await downTo(f);
    await j.walk(18.4,.22);
    await downTo(29);
    await j.walk(14.4,.22);
    await downTo(32);
    await j.walk(10.4,.22);
    await downTo(35);
    await j.walk(8.4,.22);
    await downTo(38);
    await j.walk(12.4,.22);
    await feet(j,hall,41);
    await j.walk(12.2,.22);
    await downTo(43);
  };
  await start();
  expect((await j.read()).collected).not.toContain(hide);
  expect((await j.read()).collected).not.toContain(purse);
  await j.picture(info,'hall-hidden-masonry-before-approach');
  await j.walk(8.5,.37);
  await feet(j,hall,45);
  expect(await j.read()).toMatchObject({coins:71,collected:expect.arrayContaining([hide,purse]),hp:5});
  await j.picture(info,'hall-optional-cache-opened-with-hero-inside');
  await j.stepJump(right,10,24);
  await feet(j,hall,43);
  await j.keys([jump],32,16);
  await feet(j,hall,41);
  for(const [x,f] of [[9.1,38],[8.7,35],[9.4,32],[13.6,29],[18.4,26],[18.4,23],[22,20],[22,17]] as const){
    await j.walk(x,.25);
    await j.keys([jump],32,16);
    await feet(j,hall,f);
  }
  await j.walk(23.32,.18);
  await j.stepJump(right,12,17);
  await feet(j,hall,14);
  await j.keys([jump],35,17);
  await feet(j,hall,11);
  expect(await j.continueSlot()).toMatchObject({coins:71,collected:expect.arrayContaining([hide,purse])});
  await start();
  await j.walk(8.5,.37);
  expect((await j.read()).coins).toBe(71);
});

test('Колонный зал: настоящий сенсорный спуск и обратный прыжок одним пальцем',async({browser,baseURL},info)=>{
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  try{
    const page=await mobile.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=expedition&room=r_threshold_yard&ab=dash,pogo,swim&hd=1',baseURL).href);
    await page.waitForFunction(()=>(window as unknown as FannWindow).__dev?.play()?.def.id==='r_threshold_yard');
    // Mobile isolates the important gestures, while the keyboard route earns
    // the witness and approaches these boards from the keeper.
    await page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      p.save.flags.r_threshold_lifted=1;
      p.save.flags.r_threshold_witnessed=1;
      p.save.flags['boss:nahang']=1;
      p.loadRoom('r_threshold_yard',{x:75.1*16-p.player.body.w/2,y:43*16-p.player.body.h});
    });
    const state=()=>page.evaluate(()=>{
      const p=(window as unknown as FannWindow).__dev.play()!;
      return {room:p.def.id,f:p.player.bottom/16,ground:p.player.onGround,hp:p.hp,d:p.save.deaths};
    });
    const touch=new FannTouch(page,await mobile.newCDPSession(page));
    await liveFrames(page,9);
    await touch.stick(0,30);
    await touch.mask(BIT.down);
    await expect.poll(state).toMatchObject({room:yard,f:45,ground:true,hp:5});
    await touch.release();
    await touch.stick(0,30);
    await touch.mask(BIT.down);
    await expect.poll(state).toMatchObject({room:hall,f:2,ground:true,hp:5});
    await touch.release();
    await page.screenshot({path:info.outputPath('hall-touch-yards-safe-catch.png')});
    await touch.button('jump');
    await touch.mask(BIT.jump);
    await expect.poll(state).toMatchObject({room:yard,hp:5,d:0});
    await touch.release();
    await expect.poll(state).toMatchObject({room:yard,f:45,ground:true,hp:5,d:0});
    await page.screenshot({path:info.outputPath('hall-touch-yards-safe-return.png')});
    const audit=await page.evaluate(()=>(window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({synthetic:0,keyboard:0,maxActive:1});
    expect(audit.trusted.pointerdown).toBeGreaterThanOrEqual(3);
  }finally{
    await mobile.close();
  }
});
