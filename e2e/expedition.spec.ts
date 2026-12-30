import { touchPoints } from './touch-points';
import { copyRoofCheckpoint } from '../src/game/expedition-copy';
import { test, expect } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';
import type { Title } from '../src/ui/title';
import { newSave } from '../src/game/save';

type W = Window & { __game: Game; __loop: Loop;
  __view(): {w:number;h:number;ox:number;oy:number;il:number;it:number;ir:number;ib:number;rot:boolean};
  __touch: {buttons():{id:string;x:number;y:number}[]};
};
const slot = 'pamir_shadow_slot_0',
  modern = 'expedition4:' + slot;
const bindings: Record<string, string> = {
  r: 'ArrowRight',
  l: 'ArrowLeft',
  u: 'ArrowUp',
  d: 'ArrowDown',
  j: 'KeyZ',
  a: 'KeyX',
  c: 'KeyC',
  e: 'Enter',
  b: 'Escape',
};
test.use({ viewport: { width: 960, height: 540 }, hasTouch: true });
for (const useTouch of [false, true])
test('Expedition • title to the sign maker and back' + (useTouch ? ' • touch controls' : ''), async ({ page }, info) => {
  // Replay the identical route with a virtual stick and simultaneous action touches.
  // Render two frames so pointer hit testing sees the current menu, even with the loop stopped.
  const menuPoint = (back: boolean) => page.evaluate((back) => {
    const w = window as unknown as W, g = w.__game;
    g.render(1);
    g.render(1);
    const v=w.__view(),box=document.querySelector('canvas#game')!.getBoundingClientRect();
    const css=(x:number,y:number):number[]=>{
      const u=x/v.w,a=y/v.h;
      return v.rot?[box.right-a*box.width,box.top+u*box.height]:[box.left+u*box.width,box.top+a*box.height];
    };
    if(back){
      const b=w.__touch.buttons().find(b=>b.id==='back'||b.id==='pause');
      if(!b)throw Error('No live Back/Pause touch control');
      return css(b.x+v.il,b.y+v.it);
    }
    let x=240,y=160;
    if(g.scene?.id==='Prologue'){x=422;y=250;}
    else if(g.scene?.id==='Title'){
      const scene=g.scene as Title;
      if(scene.page==='main')({x,y}=scene.mainPoint(0));
      else if(scene.page==='slots'){x=100;y=120;}
      else if(scene.page==='slot'){
        // Expedition touch uses responsive slot buttons, not the old desktop popup.
        // Observe the real New Game button center from the current render.
        const label=scene.slotItemLabel(scene.slotItems()[0]!);
        if(label!=='Новая игра')throw Error('Expected a fresh slot with New Game');
        type ButtonRender=(ctx:CanvasRenderingContext2D,text:string,y:number,h:number,selected:boolean,color:string)=>void;
        const live=scene as unknown as {renderSlotButton:ButtonRender};
        const native=live.renderSlotButton;
        let hit:number|undefined;
        live.renderSlotButton=function(...args){
          if(args[1]===label)hit=args[2]+args[3]/2;
          native.apply(this,args);
        };
        try{g.render(1);}finally{live.renderSlotButton=native;}
        if(hit===undefined)throw Error('New Game has no rendered mobile button');
        x=240;y=hit;
      }
      else if(scene.page==='diff'){x=150;y=97;}
    }
    return css(x+v.ox,y+v.oy);
  }, back);
  const client = useTouch ? await page.context().newCDPSession(page) : null;
  const directions: Record<string, number[]> = { r: [162,436], l: [42,436], u: [102,376], d: [102,496] };
  const actions = { j: 'jump', a: 'attack', c: 'dash' } as const;
  const contact = async (type: 'touchStart' | 'touchMove' | 'touchEnd', points: number[][]) => {
    await client!.send('Input.dispatchTouchEvent', {
      type, touchPoints: points.map(([x,y], i) => ({ id: i+1, x, y })),
    });
  };
  test.setTimeout(420_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (useTouch) await page.addInitScript(() => {
    window.addEventListener('keydown', (event) => {
      throw new Error('Unexpected keyboard input in touch route: ' + event.code);
    });
  });
  let old = JSON.stringify({ ...newSave(), saveId: 'c_roof', visited: ['c_roof'], coins: 73 });
  await page.addInitScript(
    ({ slot, old }) => {
      if (!localStorage.getItem(slot)) {
        localStorage.setItem(slot, old);
        localStorage.setItem('pamir_shadow_last', '0');
      }
    },
    { slot, old },
  );
  async function boot() {
    await page.goto(process.env.TEST_PAGES_ROOT ? '/' : '/?world=expedition&hd=2');
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
    await page.evaluate(() => (window as unknown as W).__loop.stop());
  }
  const tick = async (n: number, hpBefore?: number) =>
    page.evaluate(({ n, hpBefore }) => {
      const g = (window as unknown as W).__game;
      for (let i = 0; i < n; i++) {
        g.update();
        if (hpBefore !== undefined && (g.scene as Play).hp < hpBefore) break;
      }
      const z = g.scene as Play,
        pl = z.player;
      return {
        scene: z.id,
        menu: (z as unknown as { page?: string }).page,
        room: z.def?.id,
        x: pl?.cx / 16,
        y: pl?.bottom / 16,
        state: pl?.state,
        ground: pl?.onGround,
        hp: z.hp,
        modal: !!z.modal,
        coins: z.save?.coins,
        abilities: z.save?.abilities,
        flags: z.save?.flags,
        deaths: z.save?.deaths,
        items: z.save?.collected,
        save: z.save?.saveId,
        device: g.input.device,
      };
    }, { n, hpBefore });
  async function run(script: string, hpBefore?: number) {
    let s = await tick(0);
    for (const a of script.split(/ +/)) {
      if (a.startsWith('@')) {
        if (process.env.NO_SHOTS) continue;
        await page.evaluate(() => (window as unknown as W).__game.render(1));
        await page.screenshot({ path: info.outputPath(a.slice(1) + '.png') });
        continue;
      }
      if (a === 'modal') {
        await page.waitForFunction(() => !!((window as unknown as W).__game.scene as Play).modal, undefined, {
          timeout: 3000,
        });
        continue;
      }
      const [, buttons, n] = a.match(/^([a-z]*)([0-9]*)$/)!;
      const gesture = client && buttons;
      if (gesture) {
        const move = directions[buttons[0]];
        const point = await menuPoint(buttons === 'b');
        const actionIds = [...buttons].filter((k): k is keyof typeof actions => k in actions).map(k => actions[k]);
        const centers = actionIds.length ? await touchPoints(page, actionIds) : null;
        const fingers: number[][] = actionIds.map(id => centers![id]);
        if (buttons === 'e' || buttons === 'b') fingers.push(point);
        await contact('touchStart', move ? [[102,436], ...fingers] : fingers);
        if (move) await contact('touchMove', [move, ...fingers]);
      } else for (const k of buttons) await page.keyboard.down(bindings[k]);
      s = await tick(Number(n || 1), hpBefore);
      if (gesture) {
        await contact('touchEnd', []);
        expect(s.device).toBe('touch');
      } else for (const k of buttons) await page.keyboard.up(bindings[k]);
      if (process.env.TRACE) console.log(a, s.scene, s.menu, s.room, s.x, s.y, s.state, s.hp, s.coins, s.modal);
    }
    return s;
  }
  // Re-save on the original roof in this empty browser profile, then switch modes.
  await page.goto('/?world=classic&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  expect(await run('60 e 5 e 120')).toMatchObject({ room: 'c_roof', x: 8.5, y: 13, coins: 73 });
  await run('u modal 20');
  old = (await page.evaluate((k) => localStorage.getItem(k), slot))!;
  await boot();
  // Touch skips the keyboard-layout question.
  const first = await run('60 e 5 e 5 e 5 e 5 e ' + (useTouch ? '' : '5 e ') + '100 e 130 @01-roof');
  expect(first).toMatchObject({ room: 'c_roof', x: 35.5, y: 24, abilities: [], coins: 0 });
  // The west shoulder no longer hands out a secret immediately after spawn.
  const shoulder = await run('lj8 l32 8');
  expect(shoulder.items).not.toContain('secret:c_roof:moon');
  // Return to the low training step. Right alone always stops at x46.6875.
  const grate = await run('r140 rj1 r95 10');
  expect(grate).toMatchObject({room:'c_roof',y:25,hp:5});
  expect(grate.items).not.toContain('secret:c_roof:moon');
  const discovered=await run('dj1 40 l24 6');
  expect(discovered.items).not.toContain('secret:c_roof:moon');
  expect(discovered.items).not.toContain('coins:c_roof:moon');
  const moon = await run('a1 30 @33-moon');
  expect(moon).toMatchObject({ room: 'c_roof', hp: 5, abilities: [] });
  expect(moon.items).toContain('secret:c_roof:moon');
  expect(moon.items).toContain('coins:c_roof:moon');
  expect(moon.coins).toBe(discovered.coins+15);
  const rung=await run('r37 6 j42 10');
  expect(rung).toMatchObject({room:'c_roof',y:27});
  expect(await run('j42 10')).toMatchObject({room:'c_roof',y:25});
  // Stop moving on the actual room change, not 20–40 frames later on the
  // Market descent: the next unchanged assertion jumps BACK through its hatch.
  let arrival=await run('r82');
  for(let i=0;i<18&&arrival.room==='c_roof';i++)arrival=await run('r3');
  expect(arrival.room).toBe('c_market');
  const route=await run('48 @02-market');
  expect(route).toMatchObject({room:'c_market',y:3,hp:5});

  expect(await run('j38 18 @03-back')).toMatchObject({ room: 'c_roof', y: 29, hp: 5 });
  const spice = await run('l14 55 l21 30 l9 12 lj60 8 @34-spice');
  expect(spice.items).toContain('secret:c_market:spice');
  expect((await run('r52 rj42 r15 12 rj42 r28 30 @04-before a 44 @05-lift')).flags.market_awning).toBe(1);
  expect(await run('r12 rj45 r15 rj45 r25 rj47 r110 12 @06-bazaar')).toMatchObject({
    room: 'c_bazaar',
    hp: 5,
    abilities: [],
  });
  expect(await run('j42 10 rj17 35 rj20 35 j40 35 @07-shrine')).toMatchObject({
    room: 'c_shrine',
    abilities: [],
  });
  expect(await run('r51 modal 95 @08-ability e 20 j45 6 l19 lj23 lc11 l18 14 @09-practice')).toMatchObject({
    room: 'c_shrine',
    abilities: ['dash'],
    y: 10,
    hp: 5,
  });
  expect(await run('r23 55')).toMatchObject({ room: 'c_shrine', y: 13 });
  expect(await run('d40 30 d83 20 @10-return')).toMatchObject({ room: 'c_bazaar', y: 11 });
  expect(await run('r9 rj22 rc11 @11-dash r22 10 r160 20 @12-tea u modal 30')).toMatchObject({
    room: 'c_teahouse',
    save: 'c_teahouse',
    state: 'sit',
    hp: 5,
  });
  // Walk the whole call circuit before returning to the roofs. The pad must
  // resist walking, and letting the relay expire must leave it retryable.
  const line = '14 e 4 e ';
  expect(
    await run('b 20 r130 10 rj48 r32 rj47 r100 12 r48 14 @23-seda u modal ' + line.repeat(4) + '18 r39 10'),
  ).toMatchObject({ room: 'c_dispatch_room', hp: 5, modal: false });
  const practice = await run(
    'rj32 12 r5 rj20 rc11 r21 15 r20 rj23 rc11 r26 15 r26 rj40 r124 10 @24-frame r78 12',
  );
  expect(practice.room).toBe('c_dispatch_practice');
  expect(practice.flags.c_dispatch_dash).toBeFalsy();
  const splice = await run('l90 10 rj33 15 @31-splice');
  expect(splice.items).toContain('coins:c_dispatch_practice:splice');
  expect((await run('l34 10 d55 8 r100 12 l72 10 rc11 32 r50 rj42 r69 12')).flags.c_dispatch_dash).toBe(1);
  const late = await run('r4 rj22 rc11 r23 10 r14 rj36 8 l14 10 u 190');
  expect(late).toMatchObject({ room: 'c_dispatch_yard', hp: 5 });
  expect(late.flags.c_dispatch_signal).toBeFalsy();
  expect((await run('u r15 rj19 rc11 @25-relay r23 10 u 22')).flags.c_dispatch_signal).toBe(1);
  const night = await run('r21 rj40 r3 rj6 rc11 r35 12 dj1 r30 8 @35-night');
  expect(night.items).toContain('secret:c_dispatch_yard:night');
  expect(await run('l22 lj19 25 lj16 lc11 l63 10 l11 lj19 lc11 l24 10 j41 10 lj20 33 lj21 35 j40 30')).toMatchObject({
    room: 'c_dispatch_shaft',
    hp: 5,
  });
  expect(
    await run('r26 rj29 rc11 r20 12 @38-cable r9 rj21 rc11 r34 14 @26-shaft j42 8 rj22 31 lj16 32 j42 35'),
  ).toMatchObject({ room: 'c_dispatch_switch', hp: 5 });
  expect((await run('r55 12 @27-board u 12')).flags.c_dispatch_called).toBeFalsy();
  expect((await run('r18 10 u 12 @32-patch')).flags.c_dispatch_called).toBeFalsy();
  expect((await run('l18 10 u 22')).flags.c_dispatch_called).toBe(1);
  expect(await run('r122 44 r48 rj40 r161 88')).toMatchObject({ room: 'c_dispatch_window', hp: 5 });
  expect(
    (
      await run(
        'r45 rj19 rc11 r21 12 @28-cradle r26 rj23 rc11 r19 12 r57 12 u modal ' + line.repeat(3) + '18',
      )
    ).flags.c_dispatch_done,
  ).toBe(1);
  expect(
    await run('l30 lj32 14 l5 lj21 lc11 l23 12 l25 lj22 lc11 l23 14 lj20 32 j41 8 j42 24'),
  ).toMatchObject({ room: 'c_last_call', hp: 5 });
  const ledge = await run('r53 8 rj43 8 r19 rj28 rc11 r20 16 @37-ledge');
  expect(ledge).toMatchObject({ room: 'c_last_call', hp: 5, y: 25 });
  expect(ledge.x).toBeGreaterThanOrEqual(40 + 5 / 16);
  expect(ledge.x).toBeLessThanOrEqual(41 - 5 / 16);
  expect((await run('j42 10 r48 10 @29-pulley u modal ' + line.repeat(2) + '30')).flags.c_caller_shutter).toBe(1);
  const glass = await run('r29 10 rj57 12 @36-glass');
  expect(glass.items).toContain('secret:c_last_call:glass');
  expect(
    (await run('l68 12 l49 12 d60 8 r24 12 @30-maker u modal ' + line.repeat(4) + '15')).flags.c_caller_met,
  ).toBe(1);
  expect(await run('l24 lj29 lc11 l21 16 l108 8 lj45 l75 15')).toMatchObject({
    room: 'c_dispatch_switch',
    hp: 5,
    y: 11,
  });
  expect(await run('l47 lj21 lc11 l24 15 l39 lj20 lc11 l27 19 l69 14 d54 18')).toMatchObject({
    room: 'c_dispatch_shaft',
    hp: 5,
  });
  expect(await run('l20 55 l6 lj22 lc11 l24 15 @39-cable-return l9 lj21 lc11 l38 13 l10 12 d50 17')).toMatchObject({
    room: 'c_dispatch_yard',
    hp: 5,
  });
  expect(
    await run(
      'l22 lc11 l90 14 l121 lj40 l112 15 l25 lj19 lc11 l19 18 l14 lj22 lc11 l25 12 l153 12 lj40 l38 lj41 l20 lj43 l180 15 u modal 23',
    ),
  ).toMatchObject({ room: 'c_teahouse', hp: 5, state: 'sit' });
  await boot();
  expect(await run('60 e 5 e 120')).toMatchObject({
    room: 'c_teahouse',
    hp: 5,
    flags: {
      c_dispatch_dash: 1,
      c_dispatch_signal: 1,
      c_dispatch_called: 1,
      c_dispatch_done: 1,
      c_caller_met: 1,
    },
  });
  expect(await run('20 l60 10 lj44 l57 l34 lj22 lc11 l23 10 l146 8 @13-back')).toMatchObject({
    room: 'c_market',
    hp: 5,
  });
  expect(
    await run('l9 lj44 l26 lj44 l16 lj44 l28 10 @14-awning j42 8 lj17 35 lj22 35 j40 20 @15-return'),
  ).toMatchObject({ room: 'c_roof', y: 29, hp: 5 });
  const before = await run('lj17 35 l17 lj43 l18 lj43 l27 lj48 10 @16-roof l14 10 u modal 26 b 12');
  expect(before).toMatchObject({room:'c_roof',save:'c_roof',hp:5});
  // The rebuilt western shoulder has a real cantilever, not the former cash
  // ledge. Start the optional challenge at the saved samovar and land on each
  // support before the next jump/dash; over-running the central pillar is a miss.
  await boot();
  expect(await run('60 e 5 e 120')).toMatchObject({
    room:'c_roof',save:'c_roof',x:39.5,y:24,hp:5,coins:before.coins,
  });
  const pocket=async(shot:string)=>{
    const shoulder=await run('l36 lj8 l20 10');
    expect(shoulder).toMatchObject({room:'c_roof',y:23,hp:5,ground:true});
    expect(shoulder.x).toBeGreaterThan(30);
    expect(shoulder.x).toBeLessThan(33);
    const pillar=await run('lj18 lc11 l6 40');
    expect(pillar).toMatchObject({room:'c_roof',y:24,hp:5,ground:true});
    expect(pillar.x).toBeGreaterThan(22);
    expect(pillar.x).toBeLessThan(25);
    const ledge=await run('lj18 lc11 l24 40 l20 20 '+shot);
    expect(ledge).toMatchObject({room:'c_roof',y:22,hp:5,ground:true});
    expect(ledge.x).toBeGreaterThan(11);
    expect(ledge.x).toBeLessThan(13);
    return ledge;
  };
  const bonus = await pocket('@17-pocket');
  expect(bonus.coins).toBe(before.coins + 25);
  expect(bonus.items).toContain('secret:c_roof:letter');
  expect(new Set(bonus.items.filter(k => k.startsWith('secret:'))).size).toBe(6);
  const returnPillar=await run('r24 rj18 rc11 r13 40');
  expect(returnPillar).toMatchObject({room:'c_roof',y:24,hp:5,ground:true});
  expect(returnPillar.x).toBeGreaterThan(22);
  expect(returnPillar.x).toBeLessThan(25);
  const returnShoulder=await run('rj18 rc11 r22 40');
  expect(returnShoulder).toMatchObject({room:'c_roof',y:23,hp:5,ground:true});
  expect(returnShoulder.x).toBeGreaterThan(30);
  expect(returnShoulder.x).toBeLessThan(34);
  expect(await run('r36 10')).toMatchObject({ room: 'c_roof', y: 24, hp: 5,ground:true });
  await boot();
  expect(await run('60 e 5 e 120')).toMatchObject({
    room: 'c_roof',
    save: 'c_roof',
    x: 39.5,
    y: 24,
    coins: bonus.coins,
  });
  expect((await tick(0)).items.filter(k => k.startsWith('secret:')).sort()).toEqual([
    'secret:c_dispatch_practice:splice',
    'secret:c_dispatch_yard:night',
    'secret:c_last_call:glass',
    'secret:c_market:spice',
    'secret:c_roof:letter',
    'secret:c_roof:moon',
  ]);
  const again = await pocket('@18-empty');
  expect(again.x).toBeLessThan(13);
  expect(again.coins).toBe(bonus.coins);
  expect(again.items.filter((k) => k === 'coins:c_roof:letter')).toHaveLength(1);
  // Inject only a copied test slot. The old namespace remains untouched throughout.
  const copy = copyRoofCheckpoint(JSON.parse(old));
  await page.evaluate(({ modern, copy }) => localStorage.setItem(modern, JSON.stringify(copy)), {
    modern,
    copy,
  });
  await boot();
  expect(await run('60 e 5 e 120 @19-copy')).toMatchObject({
    room: 'c_roof',
    x: 39.5,
    y: 24,
    coins: 73,
    abilities: [],
  });
  // The old eastern drone and pits are gone. Walking into the low step and
  // tapping Jump from its foot is now safe on the copied legacy checkpoint.
  expect(await run('r110 60')).toMatchObject({ room: 'c_roof', x: 46.6875, y: 24, hp: 5, deaths: 0 });
  expect(await run('rj1 r24 20 @20-short-hop')).toMatchObject({ room: 'c_roof', y: 23, hp: 5, deaths: 0 });
  // The novice can deliberately go west and escape the intermediate column
  // by ordinary jumps; this is the same physical route for keys and touch.
  expect(await run('l180 10')).toMatchObject({ room: 'c_roof', x: 34.3125, y: 24, hp: 5 });
  expect(await run('lj8 l20 10')).toMatchObject({ room: 'c_roof', y: 23, hp: 5 });
  const noKitBefore=await tick(0);
  expect(await run('l12 40 @20-rescue-tread')).toMatchObject({room:'c_roof',y:25,hp:5,ground:true,abilities:[]});
  const noviceColumn=await run('lj30 45');
  expect(noviceColumn).toMatchObject({room:'c_roof',y:24,hp:5,ground:true,abilities:[]});
  expect(noviceColumn.x).toBeGreaterThan(22);expect(noviceColumn.x).toBeLessThan(25);
  expect(noviceColumn.items).not.toContain('coins:c_roof:letter');
  expect(await run('rj30 40')).toMatchObject({room:'c_roof',y:25,hp:5,ground:true,abilities:[]});
  expect(await run('rj33 50')).toMatchObject({room:'c_roof',y:23,hp:5,ground:true,abilities:[]});
  expect(await run('r40 10 @20-safe-return')).toMatchObject({room:'c_roof',y:24,hp:5,ground:true,coins:noKitBefore.coins,items:noKitBefore.items,abilities:[]});
  // A deliberate step off the other side of the column still hits the exposed pit.
  expect(await run('l180 10 lj8 l20 10 l12 40 lj30 45')).toMatchObject({room:'c_roof',y:24,hp:5,ground:true});
  const exposedFall=async(hp:number)=>{
    let brink=await tick(0);
    for(let i=0;i<40&&brink.x>21.8;i++)brink=await run('l1');
    expect(brink.x).toBeLessThanOrEqual(21.8);expect(brink.hp).toBe(hp);
    return run('45',hp);
  };
  const wound = await exposedFall(5);
  expect(wound).toMatchObject({ room: 'c_roof', hp: 4, deaths: 0, state: 'frozen' });
  expect(wound.x).toBeLessThan(22);
  expect(wound.y).toBeGreaterThan(27);
  expect(wound.items).not.toContain('coins:c_roof:letter');
  expect(await run('90 @20-retry')).toMatchObject({ room: 'c_roof', y: 24, hp: 4, state: 'normal' });
  for (let hp = 4; hp > 0; hp--) {
    expect(await exposedFall(hp)).toMatchObject({ room: 'c_roof', hp: hp - 1 });
    if (hp > 1) await run('90');
  }
  expect(await run('150 @21-respawn')).toMatchObject({ room: 'c_roof', x: 39.5, y: 24, deaths: 1, hp: 5 });
  expect(await page.evaluate((k) => localStorage.getItem(k), slot)).toBe(old);
  expect(await page.evaluate(() => localStorage.getItem('pamir_shadow_last'))).toBe('0');
  expect(await page.evaluate((k) => localStorage.getItem(k), modern)).toBeTruthy();
  expect(errors).toEqual([]);
});

// Separate benchmark. Fixed launch positions are used here only, never for the route.
test('Bazaar • keyboard and touch flight envelopes', async ({ page }, info) => {
  await page.goto('/?world=expedition&room=c_bazaar&tx=14&ty=10&ab=dash&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => {
    const w = window as unknown as W;
    w.__loop.stop();
    for (let i = 0; i < 60; i++) w.__game.update();
  });
  const client = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: number[][]) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], i) => ({ id: i + 1, x, y })),
    });
  const right = [162, 436];
  const { jump, dash } = await touchPoints(page, ['jump', 'dash'] as const);
  const results: number[][] = [];
  for (const mobile of [false, true]) {
    const windows: number[] = [];
    for (let delay = -1; delay <= 43; delay++) {
      await page.evaluate((flat) => {
        const g = (window as unknown as W).__game,
          p = g.scene as Play,
          z = p.player;
        p.hitstop = p.respawnT = 0;
        p.hp = p.maxHearts;
        z.state = 'normal';
        z.dashCd = z.jumpBuf = z.dropT = 0;
        z.body.vx = z.body.vy = 0;
        z.place((flat ? 8 : 14) * 16 + 3, 11 * 16 - z.body.h);
        for (let i = 0; i < 3; i++) g.update();
      }, delay < 0);
      if (mobile) {
        await touch('touchStart', [102, 436]);
        await touch('touchMove', right);
      } else await page.keyboard.down('ArrowRight');
      const lead = await page.evaluate(() => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < 15; i++) g.update();
        return (g.scene as Play).player.cx;
      });
      if (mobile) await touch('touchStart', right, jump);
      else await page.keyboard.down('KeyZ');
      const fly = (frames: number) =>
        page.evaluate((frames) => {
          const g = (window as unknown as W).__game,
            p = g.scene as Play,
            z = p.player;
          const path = [];
          for (let i = 0; i < frames; i++) {
            g.update();
            path.push([z.cx, z.bottom, p.hp]);
          }
          return { path, device: g.input.device };
        }, frames);
      const first = await fly(delay < 0 ? 49 : delay);
      expect(first.device).toBe(mobile ? 'touch' : 'kb');
      if (delay < 0) {
        const land = first.path.find(([, b]) => b === 176)!;
        const height = 176 - Math.min(...first.path.map((v) => v[1])),
          range = land[0] - lead;
        console.log({ mobile, height, range, flight: first.path.indexOf(land) + 1 });
        results.push([height, range]);
        expect(height).toBeGreaterThan(48);
        expect(range).toBeLessThan(128);
      } else {
        expect(lead).toBe(259);
        if (mobile) await touch('touchStart', right, jump, dash);
        else await page.keyboard.down('KeyC');
        const rest = await fly(54 - delay);
        if (mobile && delay === 22) {
          await page.evaluate(() => (window as unknown as W).__game.render(1));
          await page.screenshot({ path: info.outputPath('22-touch.png') });
        }
        if (rest.path.some(([x, b, h]) => x >= 400 && b === 176 && h === 5)) windows.push(delay);
      }
      if (mobile) await touch('touchEnd');
      else for (const key of ['ArrowRight', 'KeyZ', 'KeyC']) await page.keyboard.up(key);
    }
    console.log({ mobile, windows });
    expect(windows.at(-1)! - windows[0] + 1).toBe(windows.length);
    expect(windows.length).toBeGreaterThan(7);
    expect(windows).toContain(22);
    results.push(windows);
  }
  expect(results.slice(0, 2)).toEqual(results.slice(2));
});

// Pixel coordinates from the title-to-roofs run. Count only full-body landings.
const precisionJumps = [
  {
    name: 'Lake spillway', room: 'l_shallows', x: 1984, y: 176, lead: 6, takeoff: 1977,
    coast: 24, floor: 144, left: 1792, right: 1840, release: [18, 25], held: [17, 25],
  },
  {
    name: 'Waterfall crossing', room: 'v_falls', x: 616, y: 576, lead: 26, takeoff: 669,
    coast: 20, floor: 528, left: 800, right: 864, release: [22, 30], held: [20, 30],
  },
  {
    name: 'Tower return', room: 'c_tower', x: 552, y: 176, lead: 15, takeoff: 525,
    coast: 21, floor: 176, left: 320, right: 368, release: [23, 30], held: [21, 30],
  },
  {
    name: 'Sign maker', room: 'c_last_call', x: 463, y: 448, lead: 19, takeoff: 500,
    coast: 20, floor: 400, left: 640, right: 656, release: [27, 30], held: [24, 30],
  },
  {
    name: 'Shaft outbound', room: 'c_dispatch_shaft', x: 248, y: 208, lead: 26, takeoff: 301,
    coast: 20, floor: 160, left: 448, right: 496, release: [28, 32], held: [25, 32],
  },
  {
    name: 'Shaft return', room: 'c_dispatch_shaft', x: 640, y: 192, lead: 6, takeoff: 633,
    coast: 24, floor: 160, left: 448, right: 496, release: [20, 25], held: [18, 25],
  },
] as const;

for (const jump of precisionJumps)
test(jump.name + ' • dash timing on both inputs', async ({ page }) => {
  // 176 native input trials with real browser round trips; retain every
  // frame and exact timing-window assertion on slower verification hosts.
  test.setTimeout(420_000);
  const direction = jump.takeoff > jump.x ? 'ArrowRight' : 'ArrowLeft';
  const stick = [direction === 'ArrowRight' ? 162 : 42, 436];
  await page.goto('/?world=expedition&room=' + jump.room + '&ab=dash&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  const client = await page.context().newCDPSession(page);
  const positions = await touchPoints(page, ['jump', 'dash'] as const);
  const advance = (ticks: number) => page.evaluate((ticks) => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < ticks; i++) g.update();
    const p = g.scene as Play;
    return {
      x: p.player.cx, y: p.player.bottom, hp: p.hp, input: g.input.device,
      ground: p.player.body.onGround(p.map), room: p.def.id,
    };
  }, ticks);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: number[][]) =>
    client.send('Input.dispatchTouchEvent', {
      type, touchPoints: points.map(([x,y], i) => ({ id: i + 1, x, y })),
    });
  for (const mobile of [false, true]) for (const holdJump of [false, true]) {
    const successes: number[] = [];
    for (let delay = 0; delay <= 43; delay++) {
      await page.evaluate(({ room, x, y }) => {
        const p = (window as unknown as W).__game.scene as Play;
        p.hp = p.maxHearts;
        p.hitstop = p.respawnT = 0;
        p.player.state = 'normal';
        p.player.dashCd = p.player.jumpBuf = p.player.dropT = 0;
        p.loadRoom(room, { x: x - p.player.body.w / 2, y: y - p.player.body.h });
      }, jump);
      await advance(10);
      if (mobile) {
        await touch('touchStart', [102,436]);
        await touch('touchMove', stick);
      } else await page.keyboard.down(direction);
      expect((await advance(jump.lead)).x).toBe(jump.takeoff);
      if (mobile) await touch('touchStart', stick, positions.jump);
      else await page.keyboard.down('KeyZ');
      // Zero is the no-dash control.
      await advance(delay || 44);
      if (delay) {
        if (mobile) await touch('touchStart', stick, positions.jump, positions.dash);
        else await page.keyboard.down('KeyC');
        await advance(11);
        if (!holdJump) {
          if (mobile) {
            await touch('touchEnd');
            await touch('touchStart', [102,436]);
            await touch('touchMove', stick);
          } else {
            await page.keyboard.up('KeyZ');
            await page.keyboard.up('KeyC');
          }
        }
        await advance(jump.coast);
      }
      if (mobile) await touch('touchEnd');
      else for (const k of [direction,'KeyZ','KeyC']) await page.keyboard.up(k);
      const end = await advance(16);
      expect(end.input).toBe(mobile ? 'touch' : 'kb');
      if (end.hp === 5 && end.ground && end.y === jump.floor && end.x >= jump.left + 5 && end.x <= jump.right - 5) successes.push(delay);
      if (jump.room === 'c_last_call' && (delay === (holdJump ? 23 : 26) || delay === 31)) {
        const retry = await advance(90);
        expect(retry).toMatchObject({ room: 'c_last_call', hp: 4, ground: true, y: 448 });
        expect(retry.x).toBeLessThan(496);
      }
    }
    console.log({ mobile, holdJump, successes });
    const [start, end] = holdJump ? jump.held : jump.release;
    expect(successes).toEqual(Array.from({ length: end - start + 1 }, (_, i) => start + i));
  }
});
