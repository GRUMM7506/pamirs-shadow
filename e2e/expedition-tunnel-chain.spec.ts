import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';

type W = Window & { __game: Game; __loop: Loop };
test('Подводный ход: из Пещеры до Катера без потери сердца, с передышками', async ({ page }, info) => {
  await page.addInitScript(() => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true, get: () => loop, set(value: Loop) { loop = value; value.stop(); },
    });
  });
  await page.goto('/?world=expedition&room=l_cave&ab=dash,pogo,swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  const result = await page.evaluate(bits => {
    const w = window as unknown as W, g = w.__game, p = g.scene as Play;
    // Only the truthful earlier bell/shrine setup and the cave checkpoint.
    // From the first dive on, only directional inputs touch the live play.
    Object.assign(p.save.flags, { l_guide_done: 1, l_lantern_lit: 1, l_supply_live: 1, v_float_line: 1 });
    p.save.room = p.save.saveId = 'l_aqueduct';
    p.loadRoom('l_cave', { x: 15.5 * 16 - p.player.body.w / 2, y: 30.5 * 16 - p.player.body.h / 2 });
    const read = () => {
      const s = g.scene as Play, v = s.player;
      return { room: s.def.id, x: v.cx / 16, y: v.cy / 16, air: v.air, hp: s.hp };
    };
    const drive = (mask: number) => {
      g.input.playback = [mask];
      g.input.playIndex = 0;
      g.update();
    };
    const respond = (key: number, ticks: number) => { for (let i = 0; i < ticks; i++) drive(key); };
    const go = (tx: number, ty: number, limit: number) => {
      for (let i = 0; i < limit; i++) {
        const s = g.scene as Play;
        if (s.def.id !== 'l_tunnel') throw Error('Unexpected early exit: ' + JSON.stringify(read()));
        const dx = tx * 16 - s.player.cx, dy = ty * 16 - s.player.cy;
        if (Math.abs(dx) < 4 && Math.abs(dy) < 5) return;
        drive((Math.abs(dx) > 3 ? dx < 0 ? bits.left : bits.right : 0) |
          (Math.abs(dy) > 5 ? dy < 0 ? bits.up : bits.down : 0));
      }
      throw Error('Turning lane ' + [tx, ty].join(',') + ': ' + JSON.stringify(read()));
    };
    const checkpoints = [];
    try {
      for (let i = 0; i < 100 && read().room === 'l_cave'; i++) drive(bits.down);
      checkpoints.push(read());
      // First pocket is entered from under its stone lip, not through its back.
      for (const [x,y,n] of [[15.5,11.7,170],[25.8,13.1,145],[26.5,16.4,90],[26.5,25.35,150],[22,25.35,100]] as const) go(x,y,n);
      respond(bits.up,100);
      checkpoints.push(read());
      for (const [x,y,n] of [[22,26.1,100],[27,26.1,105],[27,24.4,60],[47.5,24.1,330],[53.7,24.1,110]] as const) go(x,y,n);
      respond(bits.up,95);
      checkpoints.push(read());
      // Split the opposed current with the high bell before the Wreck seam.
      for (const [x,y,n] of [[53.7,23.3,100],[60.7,22.9,130],[61.7,20.8,110],[70.5,20.7,160],[70.5,13.4,165],[73.8,9.4,170],[75.9,8.7,60]] as const) go(x,y,n);
      respond(bits.up,100);
      checkpoints.push(read());
      go(75.9,8.7,90);
      for(let i=0;i<165&&read().room==='l_tunnel';i++) drive(bits.right);
      checkpoints.push(read());
      g.render(1);
      return checkpoints;
    } finally {
      g.input.playback = null;
      g.input.playIndex = 0;
    }
  }, BIT);
  expect(result.map(s => s.room)).toEqual(['l_tunnel', 'l_tunnel', 'l_tunnel', 'l_tunnel', 'l_wreck']);
  expect(result.map(s => s.hp)).toEqual([5, 5, 5, 5, 5]);
  expect(result.slice(1, 4).every(s => s.air >= 570)).toBe(true);
  expect(result.at(-1)?.air).toBeGreaterThan(400);
  await page.screenshot({ path: info.outputPath('wreck-after-continuous-tunnel.png') });
});
