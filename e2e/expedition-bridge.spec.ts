import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { BIT } from '../src/engine/input';
import type { Loop } from '../src/engine/loop';
import type { BossBot } from '../src/bot';
import type { Boss } from '../src/game/entities/bosses';
import type { Coin } from '../src/game/entities/items';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';

type W = Window & { __game: Game; __loop: Loop };
const purse = 'coins:v_bridge:abutment';
const bridge = 'v_bridge', ledge = 'v_ledge', camp = 'v_camp';

async function route(page: Page, secured: boolean, backside = false) {
  // Freeze the RAF from the first frame so the same player inputs see the
  // same boss sequence; the simulation still advances through Game.update.
  await page.addInitScript(() => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
  });
  await page.goto('/?world=expedition&room=v_ledge&ab=dash,pogo&hd=2');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(({ secured, backside }) => {
    const w = window as unknown as W;
    w.__loop.stop();
    const p = w.__game.scene as Play;
    // A previous checkpoint at the Camp and the existing ledge approach are
    // the only injections. No room, health, flags, input masks or position
    // are written during the tested crossing, retreat, combat or death.
    p.save.room = p.save.saveId = 'v_camp';
    p.save.flags.v_river_sluice = p.save.flags.v_cliff_braced = 1;
    if (secured) p.save.flags.v_river_crossing = 1;
    const x = backside ? 145 : 4.5, y = backside ? 11 : 28;
    p.loadRoom(backside ? 'v_bridge' : 'v_ledge', {
      x: x * 16 - p.player.body.w / 2, y: y * 16 - p.player.body.h,
    });
  }, { secured, backside });
  const tick = (n = 0) => page.evaluate(n => {
    const game = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) game.update();
    const p = game.scene as Play;
    const dev = p.ents.find((e): e is Boss => !e.dead && 'bossId' in e && e.bossId === 'dev');
    if (n === -1) {
      p.banner = null;
      game.render(1);
    }
    return {
      room: p.def.id, x: p.player.cx / 16, y: p.player.bottom / 16, grounded: p.player.onGround,
      hp: p.hp, deaths: p.save.deaths, flags: p.save.flags, abilities: p.save.abilities,
      state: p.player.state, locked: p.lockedDoors, intro: p.bossIntro?.title,
      coins: p.save.coins, collected: p.save.collected, visited: p.save.visited, bosses: p.save.bosses, difficulty: p.save.difficulty,
      dev: dev ? { awake: dev.awake, hp: dev.hp, windup: dev.windup, x: dev.cx / 16, state: dev.state } : null,
      drops: p.ents.filter((e): e is Coin => !e.dead && 'value' in e && 'onTouch' in e).map(e => e.value),
    };
  }, n);
  const chord = async (keys: string[], n: number, settle = 0) => {
    for (const k of keys) await page.keyboard.down(k);
    try { await tick(n); } finally { for (const k of keys) await page.keyboard.up(k); }
    return tick(settle);
  };
  const through = async (key: 'ArrowLeft' | 'ArrowRight', target: string, limit = 350) => {
    await page.keyboard.down(key);
    try {
      await page.evaluate(({ target, limit }) => {
        const g = (window as unknown as W).__game;
        for (let i = 0; (g.scene as Play).def.id !== target && i < limit; i++) g.update();
      }, { target, limit });
    } finally {
      await page.keyboard.up(key);
    }
    return tick(8);
  };
  const walkTo = async (x: number) => {
    for (let i = 0; i < 55; i++) {
      const s = await tick();
      if (Math.abs(s.x - x) < 0.24) return s;
      await chord([s.x < x ? 'ArrowRight' : 'ArrowLeft'],
        Math.max(2, Math.min(85, Math.floor((Math.abs(s.x - x) - .21) * 6))), 5);
    }
    throw new Error('Unable to walk to x=' + x + ': ' + JSON.stringify(await tick()));
  };
  const photo = async (info: TestInfo, file: string) => {
    await tick(-1);
    await page.screenshot({ path: info.outputPath(file + '.png') });
  };
  await tick(12);
  return { tick, chord, through, walkTo, photo };
}

test('Мост Дева: закреплённый настил открывает вход и оставляет тихую полку для возврата', async ({ page }, info) => {
  for (const reverse of [false, true]) {
    const closed = await route(page, false, reverse);
    const halted = await closed.chord([reverse ? 'ArrowRight' : 'ArrowLeft'], 80, 15);
    expect(halted.room).toBe(reverse ? bridge : ledge);
    expect(halted.hp).toBe(5);
    expect(halted.locked).toBe(false);
  }
  const j = await route(page, true);
  const arrived = await j.through('ArrowLeft', bridge);
  expect(arrived.room).toBe(bridge);
  expect(arrived.abilities).toEqual(['dash', 'pogo']);
  expect(arrived.hp).toBe(5);
  expect(arrived.dev?.awake).toBe(false);
  await j.photo(info, 'd090-entry');
  const safe = await j.walkTo(143);
  expect(safe.x * 16).toBeLessThan(150 * 16 - 56);
  expect(safe.grounded).toBe(true);
  const remained = await j.tick(45);
  expect(remained.dev?.awake).toBe(false);
  expect(remained.locked).toBe(false);
  expect(remained.collected.some(k => k.includes('v_bridge:'))).toBe(false);
  await j.photo(info, 'safe-retreat-shelf');
  await j.walkTo(117);
  expect((await j.tick(45)).dev?.awake).toBe(false);
  const backed = await j.through('ArrowRight', ledge);
  expect(backed.room).toBe(ledge);
  expect(backed.hp).toBe(5);
  await j.photo(info, 'd095-return');
});

test('Мост Дева: укромная ниша скрыта, доски дают безопасный выход наверх', async ({ page }, info) => {
  const j = await route(page, true);
  expect((await j.through('ArrowLeft', bridge)).room).toBe(bridge);
  await j.walkTo(131.5);
  expect((await j.tick(24)).collected).not.toContain(purse);
  for (const y of [14, 17, 20, 23, 26, 29]) {
    const down = await j.chord(['ArrowDown'], 16, 16);
    expect(down.y).toBe(y);
  }
  const down = await j.tick();
  expect(down.locked).toBe(false);
  const found = await j.chord(['ArrowRight'], 115, 15);
  expect(found.room).toBe(bridge);
  expect(found.coins).toBe(18);
  expect(found.collected.filter(k => k === purse)).toHaveLength(1);
  await j.photo(info, 'under-bridge-cache');
  await j.walkTo(131.5);
  const again = await j.chord(['ArrowRight'], 115, 15);
  expect(again.coins).toBe(found.coins);
  await j.walkTo(131.5);
  for (const y of [26, 23, 20, 17, 14, 11]) {
    const up = await j.chord(['Space'], 39, 10);
    expect(up.y).toBe(y);
    expect(up.grounded).toBe(true);
  }
  expect((await j.through('ArrowRight', ledge)).room).toBe(ledge);
});

test('Мост Дева: арена запирается после метки, гибель возвращает к самовару без победы', async ({ page }, info) => {
  const j = await route(page, true);
  expect((await j.through('ArrowLeft', bridge)).room).toBe(bridge);
  await j.walkTo(109.5);
  const wake = await j.tick();
  expect(wake.dev?.awake).toBe(true);
  expect(wake.locked).toBe(true);
  expect(wake.intro).toBe('Дев моста');
  await j.photo(info, 'dev-lock');
  const stopped = await j.chord(['ArrowRight'], 62, 10);
  expect(stopped.room).toBe(bridge);
  expect(stopped.x).toBeLessThan(114);
  expect(stopped.locked).toBe(true);
  const before = stopped.deaths;

  // Let the real boss defeat a player who runs in without attacking.
  await page.keyboard.down('ArrowLeft');
  try {
    await page.evaluate((before) => {
      const g = (window as unknown as W).__game;
      for (let i = 0; i < 4500 && (g.scene as Play).save.deaths === before; i++) g.update();
    }, before);
  } finally {
    await page.keyboard.up('ArrowLeft');
  }
  const revived = await j.tick(150);
  expect(revived.deaths).toBe(before + 1);
  expect(revived.room).toBe(camp);
  expect(revived.grounded).toBe(true);
  expect(revived.hp).toBe(5);
  expect(revived.flags['boss:dev']).toBeFalsy();
  expect(revived.locked).toBe(false);
  expect(revived.flags.v_river_crossing).toBe(1);
  await j.photo(info, 'camp-respawn');
});

test('Мост Дева: бой обычными действиями, одна награда и открытый путь в Расщелину', async ({ page }, info) => {
  const j = await route(page, true);
  // Fixed two-tick pause on the approach keeps the real-input replay in phase.
  await j.tick(2);
  expect((await j.through('ArrowLeft', bridge)).room).toBe(bridge);
  await j.walkTo(109.5);
  const wake = await j.tick();
  expect(wake.dev?.awake).toBe(true);
  expect(wake.locked).toBe(true);
  const warning = await page.evaluate(() => {
    const game = (window as unknown as W).__game;
    for (let i = 0; i < 320; i++) {
      const boss = (game.scene as Play).bossActive as Boss | null;
      if (boss && boss.windup > 0) {
        game.render(1);
        return { windup: boss.windup, health: (game.scene as Play).hp };
      }
      game.update();
    }
    return null;
  });
  expect(warning?.windup).toBeGreaterThanOrEqual(25);
  expect(warning?.health).toBe(5);
  await page.screenshot({ path: info.outputPath('dev-attack-tell.png') });

  // Only input is injected; Dev, player's defenses and save remain the live
  // values. Do not use __dev.bot(), which starts an Easy/buffed test save.
  const bout = await page.evaluate((bits) => {
    const w = window as unknown as W & { __BossBot: typeof BossBot };
    const g = w.__game;
    const bot = new w.__BossBot();
    const input = g.input;
    let dashFrames = 0, pogoHits = 0, attacks = 0, i = 0;
    try {
      for (; i < 22000; i++) {
        const p = g.scene as Play;
        if (p.def.id !== 'v_bridge' || p.player.state === 'dead' || p.save.flags['boss:dev']) break;
        const boss = p.bossActive as Boss | null;
        const hp = boss?.hp ?? 0;
        const m = bot.step(p);
        input.playback = [m];
        input.playIndex = 0;
        g.update();
        if (p.player.state === 'dash') dashFrames++;
        if (m & bits.attack) attacks++;
        if (boss && boss.hp < hp && p.attack?.dir === 'down') pogoHits++;
      }
    } finally {
      input.playback = null;
      input.playIndex = 0;
    }
    const p = g.scene as Play;
    return { i, dashFrames, attacks, pogoHits, health: p.hp, bossHealth: (p.bossActive as Boss | null)?.hp, deaths: p.save.deaths };
  }, BIT);
  const won = await j.tick();
  expect(won.flags['boss:dev'], JSON.stringify(bout)).toBe(1);
  expect(bout.dashFrames).toBeGreaterThan(0);
  expect(bout.attacks).toBeGreaterThan(0);
  expect(won.bosses.filter(id => id === 'dev')).toHaveLength(1);
  expect(won.abilities).toEqual(['dash', 'pogo']);
  expect(won.difficulty).toBe('normal');
  expect(won.locked).toBe(false);
  expect(won.coins).toBe(40);
  expect(won.drops).toEqual([]);
  await j.photo(info, 'dev-victory');
  const coins = await j.tick(1320);
  expect(coins.coins).toBe(40);
  expect(coins.collected).not.toContain(purse);
  await j.walkTo(45.5);
  const underside = await j.chord(['ArrowDown'], 76, 9);
  expect(underside.room).toBe(bridge);
  expect(underside.y).toBe(11);
  expect(underside.visited).not.toContain('v_spray');
  const fissure = await j.through('ArrowLeft', 'v_wall', 1100);
  expect(fissure.room).toBe('v_wall');
  expect(fissure.visited).toContain('v_wall');
  expect(fissure.visited).not.toContain('v_spray');
  expect(fissure.abilities).toEqual(['dash', 'pogo']);
  await j.photo(info, 'western-grate-open');
  expect((await j.through('ArrowRight', bridge)).room).toBe(bridge);
  expect((await j.through('ArrowRight', ledge, 1400)).room).toBe(ledge);
  expect((await j.through('ArrowLeft', bridge)).room).toBe(bridge);
  await j.walkTo(108);
  const replay = await j.tick(180);
  expect(replay.dev).toBeNull();
  expect(replay.locked).toBe(false);
  expect(replay.coins).toBe(40);
  expect(replay.drops).toEqual([]);

  await page.evaluate(() => localStorage.setItem('expedition4:pamir_shadow_last', '0'));
  await page.goto('/?world=expedition');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainPick('Продолжить'));
  await page.waitForFunction(() => {
    const g = (window as unknown as W).__game;
    g.update();
    return (g.scene as Play).def?.id === 'v_camp';
  });
  await page.evaluate(() => (window as unknown as W).__loop.stop());
  const loaded = await j.tick(18);
  expect(loaded.flags['boss:dev']).toBe(1);
  expect(loaded.bosses.filter(id => id === 'dev')).toHaveLength(1);
  expect(loaded.coins).toBe(40);
});
