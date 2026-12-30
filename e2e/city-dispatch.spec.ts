import { touchPoints } from './touch-points';
import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Title } from '../src/ui/title';

interface GameWindow { __dev: DevApi; __loop: Loop; __game: Game }

// Direct room links are deliberately disposable. The persistence regression
// must start by selecting a real archived slot, and reload those exact bytes.
async function seedArchive(page:Page,slot:Record<string,unknown>){
  await page.addInitScript((initial)=>{
    if(localStorage.getItem('archive169:pamir_shadow_slot_0')===null){
      localStorage.setItem('archive169:pamir_shadow_slot_0',JSON.stringify(initial));
      localStorage.setItem('archive169:pamir_shadow_last','0');
    }
  },slot);
}
async function continueArchive(page:Page){
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(()=>!!(window as unknown as GameWindow).__loop);
  const menu=await page.evaluate(()=>{
    const {__dev:d,__loop:loop,__game:g}=window as unknown as GameWindow;
    loop.stop();d.drive([['',70],['confirm',1],['',5]]);
    if((g.scene as Title).page==='news')d.drive([['back',1],['',5]]);
    const title=g.scene as Title;
    return {id:title.id,page:title.page,first:title.mainItems()[0]};
  });
  expect(menu).toEqual({id:'Title',page:'main',first:'Продолжить'});
  await page.evaluate(()=>{
    const {__dev:d}=window as unknown as GameWindow;
    d.drive([['confirm',1],['',80]]);
  });
  await page.waitForFunction(()=>{
    const {__dev:d,__game:g}=window as unknown as GameWindow;
    if(!d.play())g.update();
    return !!d.play();
  });
  const selected=await page.evaluate(()=>{
    const p=(window as unknown as GameWindow).__dev.play()!;
    return {slot:p.slot,preview:p.disposablePreview};
  });
  expect(selected).toEqual({slot:0,preview:false});
}

test('Дежурная: заслонка, безопасный тайм-аут, доставка голоса и проход на Площадь', async ({ page }) => {
  await seedArchive(page,{version:3,room:'c_teahouse',saveId:'c_teahouse',abilities:['dash']});
  await continueArchive(page);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const until = (keys: string, done: () => boolean, label: string) => {
      for (let n = 0; n < 550 && !done(); n++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const enter = (keys: string, room: string) => until(keys, () => p.def.id === room, room);
    const at = (x: number) => {
      const dir = p.player.x < x ? 'right' : 'left';
      until(dir, () => dir === 'right' ? p.player.x >= x : p.player.x <= x, 'x=' + x);
      step('', 10);
    };
    const aim = (x: number, tolerance=2) => {
      for(let i=0;i<140&&Math.abs(p.player.cx-x)>tolerance;i++)step(p.player.cx<x?'right':'left');
      step('',9);
    };
    const leap = (dir:string,t:number,n:number,wait:number) => {
      step(dir+'+jump',t);step(dir+'+jump+dash');step(dir+'+jump',n);step('',wait);
    };
    const cross = () => {
      step('right',8);leap('right',26,15,20);
      step('right+jump',14);step('jump',31);step('',18);
    };
    const flag = (name: string) => !!p.save.flags['c_dispatch_' + name];
    const talk = () => {
      step('up');
      const opened = !!p.modal;
      for (let i = 0; i < 25 && p.modal; i++) d.drive([['', 16], ['confirm', 1], ['', 13]]);
      if (p.modal) throw new Error('Реплики не закончились');
      return opened;
    };
    d.tp('c_teahouse', 27, 14);
    enter('right', 'c_dispatch_room');
    at(267);
    const started = flag('start_frame');
    const spoke = talk();
    enter('right', 'c_dispatch_practice');
    step('right',7); step('right+jump',38);step('right',28);step('',8);
    at(226);
    const walked = flag('dash');
    at(194);
    step('right+dash', 14);
    const ran = flag('dash');
    enter('right', 'c_dispatch_yard');
    aim(104);
    const hp = p.hp;
    step('up');
    step('', 194);
    const timeout = p.toast?.text;
    cross();
    step('up');
    const late = flag('signal');
    step('left+jump',14);step('jump',32);step('',12);
    leap('left',25,14,24);
    aim(104);
    step('up');
    cross();
    const ranPast = flag('signal');
    step('up');
    const signalled = flag('signal');
    const safe = p.hp === hp; if(!safe)throw Error('потеря здоровья в реле');
    step('',26);leap('right',16,22,18);
    enter('right', 'c_dispatch_shaft');step('',4);
    aim(198);step('jump',45);step('',9);
    leap('right',23,13,24);leap('left',25,14,24);leap('left',27,20,26);
    aim(48);leap('right',27,21,25);
    step('right',6);step('right+jump',11);step('jump',33);step('',10);step('jump',40);step('',20);
    const switchRoom = p.def.id;
    at(166);
    step('up');
    const called = flag('called');
    const beforeReply = flag('done');
    enter('left', 'c_dispatch_window');
    at(304);
    const reply = talk();
    const lap = p.save.flags.c_dispatch_lap_frames;
    enter('right', 'c_dispatch_switch');
    enter('right', 'c_last_call');
    aim(232);
    const blocked = p.map.solidRect(18 * 16, 13 * 16, 8, 8);
    step('jump',43);step('',14);aim(215,1);
    step('left',6);leap('left',27,19,19);
    aim(59,1);step('right',5);leap('right',27,19,19);
    aim(243,1);step('right+jump+dash');step('right+jump',28);step('',19);
    until('right',()=>p.player.cx>=452,'балка');
    until('right',()=>p.player.bottom>=122,'спуск');
    until('left',()=>p.player.cx<=409,'тяга');
    step('jump',43);step('',12);step('up');
    const shutter = p.save.flags.c_caller_shutter;
    if (!shutter) throw new Error('Тяга не поднята: ' + JSON.stringify({ ...d.state(), feet: p.player.bottom }));
    step('',30);step('left+jump',22);step('left+jump+dash');step('left+jump',27);step('',18);
    if(p.player.bottom<240){step('down+jump',6);step('',38)}
    at(112);
    aim(120);
    const met = talk();
    const caller = p.save.flags.c_caller_met;
    enter('left', 'c_dispatch_switch');
    enter('left', 'c_dispatch_window');
    at(232);
    step('down+jump');
    enter('', 'c_dispatch_yard');
    step('',46); // land below the upper seam before moving sideways
    step('left',52);step('',55);
    if(p.player.bottom<240){step('down+jump',6);step('',48)}
    enter('left', 'c_dispatch_practice');
    aim(165);step('left+jump',38);step('left',10);
    enter('left', 'c_dispatch_room');
    enter('left', 'c_teahouse');
    at(232);
    enter('', 'c_underpass');
    enter('left', 'c_boss');
    return { started, spoke, walked, ran, timeout, late, ranPast, signalled, safe, switchRoom, called, beforeReply, reply, blocked, shutter, met, caller, lap, room: p.def.id };
  });
  expect(result).toMatchObject({
    started: true, spoke: true, walked: false, ran: true, timeout: expect.stringContaining('Сигнал погас'),
    late: false, ranPast: false, signalled: true, safe: true, switchRoom: 'c_dispatch_switch', called: true, beforeReply: false,
    reply: true, blocked: true, shutter: 1, met: true, caller: 1, room: 'c_boss',
  });
  expect(result.lap).toBeGreaterThan(100);

  const durable=await page.evaluate(()=>({
    save:JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!),
    classic:localStorage.getItem('pamir_shadow_slot_0'),
    expedition:localStorage.getItem('expedition4:pamir_shadow_slot_0'),
  }));
  expect(durable.save.flags).toMatchObject({c_dispatch_done:1,c_caller_met:1,c_dispatch_lap_frames:result.lap});
  expect(durable.expedition).toBeNull();
  expect(durable.classic).toBeNull();
  await continueArchive(page);
  const loaded = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('c_underpass', 14, 14);
    return { open: !p.map.solidRect(3, 12 * 16, 8, 8), lap: p.save.flags.c_dispatch_lap_frames };
  });
  expect(loaded).toEqual({ open: true, lap: result.lap });
});

test('Доступ к Змею закрыт с обеих сторон до вызова, но старому слоту его не запирают', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_underpass&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const doors = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const east = p.map.solidRect(3, 12 * 16, 8, 8);
    d.tp('c_depot', 24, 14);
    const west = p.map.solidRect(29 * 16 + 3, 12 * 16, 8, 8);
    d.flag('boss:serpent');
    d.tp('c_underpass', 14, 14);
    const oldEast = p.map.solidRect(3, 12 * 16, 8, 8);
    d.tp('c_depot', 24, 14);
    const oldWest = p.map.solidRect(29 * 16 + 3, 12 * 16, 8, 8);
    return { east, west, oldEast, oldWest, done: !!p.save.flags.c_dispatch_done };
  });
  expect(doors).toEqual({ east: true, west: true, oldEast: false, oldWest: false, done: false });
});

test('Старый слот после Змея загружается и сохраняет доступ к Площади', async ({ page }) => {
  await seedArchive(page,{
      version: 3, room: 'c_teahouse', abilities: ['dash'], coins: 73,
      flags: { 'boss:serpent': 1, c_depot_gate: 1 }, bosses: ['serpent'],
  });
  await continueArchive(page);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('c_underpass', 4, 14);
    d.drive([['left', 50]]);
    return { room: p.def.id, coins: p.save.coins, done: p.save.flags.c_dispatch_done ?? 0 };
  });
  expect(state).toEqual({ room: 'c_boss', coins: 73, done: 0 });
});

test('Принятый звонок не заменяет встречу; старый слот с посещённой ареной не блокируется', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_teahouse&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const check = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    p.save.flags.c_dispatch_done = 1;
    const routes = () => {
      d.tp('c_underpass', 7, 14);
      const east = p.map.solidRect(3, 12 * 16, 8, 8);
      d.tp('c_depot', 23, 14);
      const west = p.map.solidRect(29 * 16 + 3, 12 * 16, 8, 8);
      return [east, west];
    };
    const fresh = routes();
    p.save.visited.push('c_boss');
    return { fresh, previous: routes(), caller: !!p.save.flags.c_caller_met };
  });
  expect(check).toEqual({ fresh: [true, true], previous: [false, false], caller: false });
});


test('Промах над тягой не запирает курьера справа от закрытой заслонки', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_last_call&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const recovered = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    p.save.flags.c_dispatch_done = 1;
    d.tp('c_last_call', 25, 14);
    const hp = p.hp;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    for (let i = 0; i < 2; i++) { step('jump', 43); step('', 7); }
    step('up');
    return { raised: p.save.flags.c_caller_shutter, safe: hp === p.hp };
  });
  expect(recovered).toEqual({ raised: 1, safe: true });
});

test('Тач: стик и скольжение с прыжка на рывок через реле', async ({ browser,baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const url = new URL('/?world=archive169&room=c_dispatch_yard&tx=6&ty=14&ab=dash&hd=1', baseURL ?? `http://localhost:${process.env.E2E_PORT ?? 4173}`);
    await page.goto(url.href);
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
    await expect.poll(() => page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.player.bottom)).toBe(240);
    const cdp = await context.newCDPSession(page);
    const down = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 315, id: 1 }] });
    const move = (x: number, y: number) => cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] });
    const end = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await down();
    await move(90, 272);
    await expect.poll(() => page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.ents.some(
      (e) => 'remaining' in e && Number(e.remaining) > 0,
    )), { intervals: [25, 50, 80] }).toBe(true);
    const tick = (n:number) => page.evaluate((frames)=>{
      const w=window as unknown as GameWindow & {__game: {update():void}};w.__loop.stop();
      for(let i=0;i<frames;i++)w.__game.update();
      const p=w.__dev.play()!;return [p.player.cx,p.player.bottom,p.hp,p.save.flags.c_dispatch_signal];
    },n);
    const initial=await tick(0);
    const { jump, dash } = await touchPoints(page, ['jump', 'dash'] as const);
    const both=async(type:'touchStart'|'touchMove',x:number,y:number)=>{
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:140,y:315,id:1},{x,y,id:2}]});
      await page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    };
    const flush=()=>page.evaluate(()=>new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
    await move(140,315);await flush();await tick(2);
    await both('touchStart',...jump);await tick(28);
    await both('touchMove',...dash);await tick(15);
    await end();const perch=await tick(20);
    expect(perch[1]).toBe(208);
    await down();await move(140,315);await both('touchStart',...jump);await tick(14);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:90,y:315,id:1},{x:jump[0],y:jump[1],id:2}]});await flush();await tick(40);await end();const receiver=await tick(7);
    expect(receiver[0]).toBeGreaterThanOrEqual(278);
    expect(receiver[2]).toBe(initial[2]);
    await down();await move(90,272);await flush();expect((await tick(2))[3]).toBe(1);
    await end();
  } finally {
    await context.close();
  }
});

test('Старый слот с замкнутой линией не требует тянуть рычаг заново', async ({ page }) => {
  await seedArchive(page,{
      version: 3, room: 'c_dispatch_yard', x: 17 * 16, y: 14 * 16, abilities: ['dash'], coins: 41,
      flags: { c_dispatch_dash: 1, c_dispatch_signal: 1 },
  });
  await continueArchive(page);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const before = p.def.id;
    // The relay now has two spike pits after the receiver.
    for(let i=0;i<60&&p.player.cx<100;i++) d.drive([['right',1]]);
    d.drive([['',10],['right',8],['right+jump',26],['right+jump+dash',1],['right+jump',15],['',20],
      ['right+jump',14],['jump',31],['',18],['right+jump',16],['right+jump+dash',1],['right+jump',22],['right',55]]);
    return { before, after: p.def.id, coins: p.save.coins, signal: p.save.flags.c_dispatch_signal };
  });
  expect(state).toEqual({ before: 'c_dispatch_yard', after: 'c_dispatch_shaft', coins: 41, signal: 1 });
});

test('Авторский Последний звонок: тяга доступна с обычным рывком', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_last_call&tx=14&ty=14&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const route = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    // Сигнал уже доставлен. Дальше только обычные игровые команды.
    p.save.flags.c_dispatch_done = 1;
    const z = p.player;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const at = (x: number) => {
      for (let i = 0; i < 110 && Math.abs(z.cx - x) > 1; i++) step(z.cx < x ? 'right' : 'left');
      step('', 10);
    };
    const leap = (dir: string, approach: number, dashAt: number, duration: number) => {
      if (approach) step(dir, approach);
      for (let i = 0; i <= duration; i++) step(dir + '+jump' + (i === dashAt ? '+dash' : ''));
      step('', 19);
      return z.bottom;
    };
    const hp = p.hp;
    step('jump', 43); step('', 14); at(215);
    const lower = z.bottom;
    const left = leap('left', 6, 27, 46);
    at(59);
    const upper = leap('right', 5, 27, 46);
    at(243);
    const roof = leap('right', 0, 0, 28);
    for (let i = 0; i < 110 && z.cx < 452; i++) step('right');
    for (let i = 0; i < 15 && z.bottom < 122; i++) step('right');
    for (let i = 0; i < 80 && z.cx > 409; i++) step('left');
    step('jump', 43); step('', 12); step('up');
    return { lower, left, upper, roof, room: p.def.id, safe: p.hp === hp, open: p.save.flags.c_caller_shutter };
  });
  expect(route).toEqual({ lower: 192, left: 144, upper: 96, roof: 48, room: 'c_last_call', safe: true, open: 1 });
});
