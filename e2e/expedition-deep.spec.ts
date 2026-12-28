import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Boss } from '../src/game/entities/bosses';
import type { BossBot } from '../src/bot';
import { BIT } from '../src/engine/input';
import type { Title } from '../src/ui/title';

test.use({ serviceWorkers: 'block' });

type W = Window & { __game: Game; __loop: Loop; __BossBot: typeof BossBot };
const wreck = 'l_wreck', deep = 'l_deep';
const slot = 'expedition4:pamir_shadow_slot_0';
const left = 'ArrowLeft', right = 'ArrowRight';
type Direction = typeof left | typeof right;

async function deepJourney(page: Page, abilities: string[], spawn: string, flags: Record<string, number> = { l_guide_done: 1 }) {
  await page.addInitScript(({ abilities, slot, spawn, flags }) => {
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
      bosses: [],
    }));
  }, { abilities, slot, spawn, flags });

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
      oxygen: p.player.air, wet: p.player.inWater,
      flags: p.save.flags, coins: p.save.coins, locked: p.lockedDoors,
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
  const through = async (dir: Direction, target: string, limit = 140) => {
    await page.keyboard.down(dir);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; i < limit && (g.scene as Play).def.id !== target; i++) g.update();
      }, { target, limit });
    } finally { await page.keyboard.up(dir); }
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
  const resumed = await continueSlot();
  return { resumed, updates, keys, read, continueSlot, through, picture, walk };
}


function approach(j: Awaited<ReturnType<typeof deepJourney>>, info: TestInfo) {
  const swim = async (x: number, y: number) => {
    for(let n=0;n<180;n++) {
      const s = await j.read(), dx = x-s.x, dy = y-s.y;
      if (s.hp === 0) throw new Error('Unable to finish the dive: ' + JSON.stringify(s));
      const k = [];
      if(Math.abs(dx)>.30) k.push(dx<0?left:right);
      if(Math.abs(dy)>.26) k.push(dy<0?'ArrowUp':'ArrowDown');
      if (!k.length) return s;
      await j.keys(k,Math.abs(dx)+Math.abs(dy)>4 ? 12:Math.abs(dx)+Math.abs(dy)>1.35? 7: 3);
    }
    throw new Error('Goal '+x+'/'+y+': '+JSON.stringify(await j.read()));
  };
  const rise = async (x:number,y:number) => { await swim(x,y); await j.updates(230); const s=await j.read(); expect(s.oxygen).toBeGreaterThan(500); };
  const reachRope = async (pristine: boolean) => {
    // Start at the real skiff savepoint. Refill in both wreck chambers, then
    // take the western Deep bell before following the bubbles to the copper one.
    await j.walk(17.5,.65);
    for(const [x,y] of [[17.5,28.55],[41.5,28.55],[41.5,25.4]] as const) await swim(x,y);
    await rise(41.5,23.8);
    for(const [x,y] of [[41.5,28.55],[64,28.55],[77.5,26.55],[79.5,25.55]] as const) await swim(x,y);
    await rise(79.5,24.25);
    await swim(86.5,26.5);
    expect((await j.through(right,deep,90)).room).toBe(deep);

    if (pristine) await j.picture(info, 'deep-boat-landing');
    await swim(13.5,29.4);
    await swim(26.5,29.4);
    await rise(26.5,26.85);
    await swim(26.5,29.7);
    await swim(50.5,29.7);
    await swim(50.5,23.75);
    await j.keys(["Space"],5);
    await j.keys([left,"Space"],22,12);
    await j.walk(47.5,.55);
    await j.updates(40);
    expect(await j.read()).toMatchObject({ y: 23, wet: false, oxygen: 600, locked: false });
    if (pristine) await j.picture(info, 'copper-bell-and-rope');
  };
  return { swim, rise, reachRope };
}

function observeBoss(page: Page) {
  return () => page.evaluate(() => {
    const g=(window as unknown as W).__game;
    const p = g.scene as Play;
    const b = p.bossActive as Boss | null;
    return {active:!!b,intro:b?.introT, windup:b?.windup, state:b?.state, fightTick:b?.stateT, hp:b?.hp, mhp:b?.maxHp, water:p.player.inWater};
  });
}

test('Глубина: из Катера в сухой колокол, добровольный вызов, предупреждение и новый заход после гибели', async ({ page }, info) => {
  test.setTimeout(110000);
  const j = await deepJourney(page, ['dash', 'pogo', 'swim'], wreck);
  expect(j.resumed).toMatchObject({ room: wreck, y: 12, hp: 5, wet: false, oxygen: 600 });
  const { swim, reachRope } = approach(j, info);
  const encounter = observeBoss(page);
  await reachRope(true);
  expect((await encounter()).active).toBe(false);
  await j.keys(['ArrowUp'],2,12);
  expect(await encounter()).toMatchObject({active:true});
  const resting = await j.read();
  expect(resting).toMatchObject({ hp: 5, oxygen: 600, locked: true });
  await j.updates(155);
  expect(await j.read()).toMatchObject({ hp: 5, oxygen: 600, wet: false, locked: true });
  await j.picture(info, 'arena-closed-fresh-lungs');
  await j.walk(50.5,.55);
  await swim(50.5,28.4);

  // The unchanged boss randomly selects a ram, bubbles or a whirl. The
  // longer prior route may consume different RNG ticks, so observe the real
  // next ram warning rather than assuming the opening attack is always a ram.
  // Only normal no-input simulation, with a strict bound and no deaths allowed.
  const wait = await page.evaluate(() => {
    const g = (window as unknown as W).__game;
    const p = g.scene as Play;
    const seen: number[] = [];
    for (let tick = 0; tick <= 560; tick++) {
      const b = p.bossActive as Boss | null;
      if (!b || p.save.deaths || p.hp <= 0) return { tick, seen, warning: false };
      if (!seen.includes(b.state)) seen.push(b.state);
      if (b.introT === 0 && b.state === 1 && b.windup > 0 && p.player.inWater)
        return { tick, seen, warning: true };
      g.update();
    }
    return { tick: 560, seen, warning: false };
  });
  expect(wait.warning, JSON.stringify(wait)).toBe(true);
  expect((await j.read()).deaths).toBe(0);
  // Stay put underwater long enough to lose the first attempt. Only normal game inputs.
  const tell = await encounter();
  expect(tell).toMatchObject({ active: true, intro: 0, state: 1 });
  expect(tell.windup).toBeGreaterThan(0);
  await j.picture(info, 'nahang-charge-tell');
  await j.keys(['ArrowDown'], 3250);
  const restart = await j.read();
  expect(restart).toMatchObject({ room: wreck, saveRoom: wreck, deaths: 1, hp: 5, locked: false, wet: false });
  expect(restart.flags['boss:nahang']).toBeFalsy();
  expect(restart.flags.l_hold_drained).toBeFalsy();
  expect(restart.heartShards).toBe(0);
  expect(restart.coins).toBeLessThan(41); // ordinary death, not the victory purse

  // Death does not retire the boss or leave the temporary bars active.
  await reachRope(false);
  expect(await encounter()).toMatchObject({ active: false });
  await j.keys(['ArrowUp'], 2, 12);
  const rematch = await encounter();
  expect(rematch.active).toBe(true);
  expect(rematch.hp).toBe(tell.hp);
  expect((await j.read()).flags['boss:nahang']).toBeFalsy();
});

test('Глубина: победа над Наҳангом с тремя дарами, обычный обратный путь и одна награда', async ({ page }, info) => {
  test.setTimeout(110000);
  const j = await deepJourney(page, ['dash', 'pogo', 'swim'], wreck);
  const { swim, rise, reachRope } = approach(j, info);
  const encounter = observeBoss(page);
  await reachRope(true);
  await j.keys(['ArrowUp'], 2, 12);
  await j.updates(155);
  await j.picture(info, 'arena-first-breath');
  await j.walk(50.5, .55);
  await swim(50.5, 28.4);

  // The existing replay entry point sends input bits only. Keep the swimmer in
  // the middle, respect the locked ram lane and return to the same breathing
  // bell; don't use the dev boss command, which installs a boosted fixture.
  const outcome = await page.evaluate((bit) => {
    const w=window as unknown as W, g=w.__game;
    const bot=new w.__BossBot();
    const p=g.scene as Play;
    const playback=g.input.playback, idx=g.input.playIndex;
    const flags:number[]=[];
    let minAir = p.player.air, ticks = 0;
    let breath=false, dive=false, backFrom=0, heal=false, dashAt=0;
    try {
      while(ticks<17000 && p.save.deaths===0 && !p.save.flags['boss:nahang']) {
        const b=p.bossActive as import('../src/game/entities/bosses').Boss|null;
        minAir=Math.min(minAir,p.player.air);
        if(b?.state && !flags.includes(b.state)) flags.push(b.state);
        const pl=p.player;
        const dx=(b?.cx??pl.cx)-pl.cx, dy=(b?.cy??pl.cy)-pl.cy;
        const x=pl.cx/16, y=pl.bottom/16;
        const { left: L, right: R, up: U, down: D, jump: J, attack: A, dash: C, heal: H } = bit;
        let mask=bot.step(p);
        breath=(breath&&pl.air<575)||pl.air<205;
        heal=(heal&&p.hp<5&&p.light>.15)||p.hp<=3&&p.light>=1;
        if(heal) {
          if(x<49.15&&!pl.inWater&&pl.onGround) mask=H;
          else if(y<22.85 && !pl.inWater) mask=L;
          else if(x<49.75) mask=R;
          else if(x>51.45) mask=L;
          else if(y>24.3) mask=U;
          else if(!pl.inWater) mask=L|U;
          else mask=J|L;
        } else if (breath) {
          mask=(x<49.5?R:x>51.6?L:0) | (x>49.5&&x<51.6?U:0) | (Math.abs(dx)<55&&ticks%8<4?A:0);
        } else if ((dive = (dive && y<27.3) || !pl.inWater || y<24.9)) {
          mask=D | (x<49.7?R:x>51.8?L:0);
        } else {
          if(x>55.7) backFrom=1;
          if(x<36) backFrom=-1;
          if(backFrom===1&&x<51.8||backFrom===-1&&x>39) backFrom=0;
          if(backFrom) mask=(mask&~(L|R))|(backFrom>0?L:R);
          if(b?.state===1&&b.stateT>12&&Math.abs(dy)<30) {
            mask &= ~(D|U);
            mask |= y>30.4?D:U;
          }
          if(b&&b.state===1&&b.stateT>34&&Math.abs(dx)<63&&Math.abs(dy)<27&&ticks>=dashAt) {
            mask=(dx>0?R:L)|C; dashAt=ticks+40;
          }
          if(b&&b.retortT>0&&b.reach(pl.cx,pl.cy)<60 && b.retortT<12&&ticks>=dashAt) {
            mask=(x>56?L:x<37?R:dx>0?L:R)|C; dashAt=ticks+40;
          }
          if(b&&b.state===4&&b.stateT>80&&b.reach(pl.cx,pl.cy)<62&&ticks>=dashAt) {
            mask=(x>56?L:x<37?R:dx>0?L:R)|C; dashAt=ticks+40;
          }
          if(b&&b.state===3&&Math.abs(dx)<52&&Math.abs(dy)<30&&!(mask&C)) {
            mask=(mask&~(L|R)) | (pl.facing===(dx<0?-1:1)?0:dx<0?L:R);
            if(ticks%9<4) mask |= A;
          }
        }

        g.input.playback=[mask]; g.input.playIndex=0;
        g.update(); ticks++;
      }
    } finally {
      g.input.playback = playback;
      g.input.playIndex = idx;
    }
    return { ticks, minAir, flags, boss: p.save.flags['boss:nahang'], hp: p.hp, deaths: p.save.deaths, coins: p.save.coins };
  }, BIT);

  expect(outcome, JSON.stringify(outcome)).toMatchObject({
    boss: 1, deaths: 0, coins: 81,
    flags: expect.arrayContaining([1, 2, 3, 4]),
  });
  expect(outcome.minAir).toBeGreaterThan(0);
  await j.updates(180);
  expect(await j.read()).toMatchObject({ locked: false, coins: 81, flags: { 'boss:nahang': 1 } });
  await j.picture(info, 'victory-opens-both-grilles');

  await j.walk(50.5, .55);
  for (const [x, y] of [[50.5, 29.8], [26.5, 29.8]] as const) await swim(x, y);
  await rise(26.5, 26.85);
  for (const [x, y] of [[26.5, 29.2], [7.5, 29.2], [2.5, 26.5]] as const) await swim(x, y);
  expect(await j.through(left, wreck, 90)).toMatchObject({ room: wreck, coins: 81, deaths: 0 });

  expect(await j.continueSlot()).toMatchObject({ room: wreck, coins: 81, flags: { 'boss:nahang': 1 } });
  await reachRope(false);
  await j.keys(['ArrowUp'], 2, 50);
  expect(await encounter()).toMatchObject({ active: false });
  expect(await j.read()).toMatchObject({ room: deep, locked: false, coins: 81, heartShards: 0 });
});
