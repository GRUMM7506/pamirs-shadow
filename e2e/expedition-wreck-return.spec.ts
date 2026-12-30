import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Title } from '../src/ui/title';
import type { Loop } from '../src/engine/loop';

type W = Window & { __game: Game; __loop: Loop };

test('Катер: старый самовар возвращает в Подводный ход через мокрый поворот', async ({ page }, info) => {
  await page.addInitScript(() => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true,
      get: () => loop,
      set(v: Loop) { loop = v; v.stop(); },
    });
    localStorage.setItem('expedition4:pamir_shadow_last', '0');
    localStorage.setItem('expedition4:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'l_wreck', saveId: 'l_wreck', abilities: ['dash', 'pogo', 'swim'],
      coins: 41, visited: ['l_cave', 'l_tunnel', 'l_wreck'],
      flags: { l_guide_done: 1, l_hold_drained: 1, l_boat_log: 1 }, bosses: ['nahang'],
    }));
  });
  await page.goto('/?world=expedition');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  const updates = async (n: number) => page.evaluate(n => {
    const g = (window as unknown as W).__game;
    for (let i = 0; i < n; i++) g.update();
  }, n);
  const tap = async (key: string) => {
    await page.keyboard.down(key);
    try { await updates(3); } finally { await page.keyboard.up(key); }
    await updates(4);
  };
  await updates(15);
  expect(await page.evaluate(() => ((window as unknown as W).__game.scene as Title).mainItems()[0])).toBe('Продолжить');
  await tap('Enter');
  if (await page.evaluate(() => ((window as unknown as W).__game.scene as Title).page === 'news')) await tap('Escape');
  await tap('Enter');
  await page.waitForFunction(() => {
    const g = (window as unknown as W).__game;
    g.update();
    return (g.scene as Play).def?.id === 'l_wreck';
  });
  const result = await page.evaluate(bit => {
    const g = (window as unknown as W).__game;
    const frame = (mask: number) => {
      g.input.playback = [mask];
      g.input.playIndex = 0;
      g.update();
    };
    const read = () => {
      const p = g.scene as Play;
      return { room: p.def.id, x: p.player.cx / 16, y: p.player.cy / 16,
        air: p.player.air, hp: p.hp, coins: p.save.coins, done: p.save.flags.l_boat_log,
        won: p.save.flags['boss:nahang'], deaths: p.save.deaths };
    };
    const approach = (tx: number, ty: number, limit = 120) => {
      for (let i = 0; i < limit; i++) {
        const s = read();
        const dx = (tx - s.x) * 16, dy = (ty - s.y) * 16;
        if (Math.abs(dx) < 3 && Math.abs(dy) < 4) return;
        frame((Math.abs(dx) >= 3 ? dx < 0 ? bit.left : bit.right : 0) |
          (Math.abs(dy) >= 4 ? dy < 0 ? bit.up : bit.down : 0));
      }
      throw Error('Wreck turning point ' + [tx, ty].join(',') + ': ' + JSON.stringify(read()));
    };
    const start = read();
    try {
      approach(17.5, 11.375);
      approach(17.5, 18.85);
      approach(8.5, 18.95);
      approach(6.48, 18.95);
      approach(6.48, 16.4);
      approach(5.2, 9.3);
      const before = read();
      for (let i = 0; i < 120 && read().room === 'l_wreck'; i++) frame(bit.left);
      const exit = read();
      if (exit.room !== 'l_tunnel') throw Error('Tunnel seam: ' + JSON.stringify(exit));
      approach(75.5, 9.35, 175);
      for (let i = 0; i < 100; i++) frame(bit.up);
      const refill = read();
      approach(75.5, 9.35, 145);
      for (let i = 0; i < 170 && read().room === 'l_tunnel'; i++) {
        const y = read().y;
        frame(bit.right | (y < 9.15 ? bit.down : y > 9.65 ? bit.up : 0));
      }
      const back = read();
      if (back.room !== 'l_wreck') throw Error('Wreck return seam: ' + JSON.stringify(back));
      approach(5.2, 9.35);
      approach(6.48, 16.4);
      approach(6.48, 18.95);
      approach(8.5, 18.95);
      approach(17.5, 18.85);
      approach(17.5, 13.5);
      for (let i = 0; i < 95; i++) frame(bit.up);
      g.render(1);
      return { start, before, exit, refill, finish: read() };
    } finally {
      g.input.playback = null;
      g.input.playIndex = 0;
    }
  }, BIT);
  expect(result.start).toMatchObject({ room: 'l_wreck', hp: 5, coins: 41, won: 1 });
  expect(result.exit).toMatchObject({ room: 'l_tunnel', hp: 5, coins: 41, done: 1, won: 1, deaths: 0 });
  expect(result.before.air).toBeGreaterThan(150);
  expect(result.refill.air).toBeGreaterThan(540);
  expect(result.finish).toMatchObject({ room: 'l_wreck', hp: 5, coins: 41, done: 1, won: 1, deaths: 0 });
  expect(result.finish.air).toBeGreaterThan(540);
  await page.screenshot({ path: info.outputPath('wreck-dry-cabin-after-return.png') });
});
