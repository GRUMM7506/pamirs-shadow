import { expect, test } from '@playwright/test';
import { BIT } from '../src/engine/input';
import type { Loop } from '../src/engine/loop';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';

type W = Window & { __game: Game; __loop: Loop };

test('Расщелина: верхний настил требует отскока и своевременного рывка', async ({ page }, info) => {
  await page.addInitScript(() => {
    let loop: Loop;
    Object.defineProperty(window, '__loop', {
      configurable: true, get: () => loop, set(v: Loop) { loop = v; v.stop(); },
    });
  });
  await page.goto('/?world=expedition&room=v_wall&ab=dash,pogo,wall&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__loop);
  const attempts = await page.evaluate(bits => {
    const g = (window as unknown as W).__game, p = g.scene as Play, v = p.player;
    p.save.flags['boss:dev'] = 1;
    const run = (mask: number, count = 1) => {
      for (let i = 0; i < count; i++) {
        g.input.playback = [mask];
        g.input.playIndex = 0;
        g.update();
      }
    };
    const read = () => ({ x: v.cx / 16, y: v.bottom / 16, wall: v.wallDir, kick: v.wallLock,
      ground: v.onGround, hp: p.hp, dash: v.state === 'dash', room: p.def.id });
    const trial = (dash: boolean) => {
      // This fixture isolates the upper challenge. Crossing the bridge and
      // obtaining the ability on the ordinary lower path is checked separately.
      p.loadRoom('v_wall', { x: 9.75 * 16 - v.body.w / 2, y: 39 * 16 - v.body.h });
      run(0, 14);
      run(bits.left | bits.jump, 21);
      run(bits.left);
      run(bits.left | bits.jump, 23);
      run(bits.left);
      const wall = read();
      run(bits.right | bits.jump);
      const kick = read();
      run(bits.right | bits.jump, 11);
      run(bits.right | bits.jump | (dash ? bits.dash : 0));
      const surge = read();
      run(bits.right | bits.jump, 12);
      run(bits.right, 30);
      run(0, 15);
      return { wall, kick, surge, landing: read() };
    };
    try {
      const missed = trial(false), passed = trial(true);
      p.banner = null;
      g.render(1);
      return { missed, passed };
    } finally {
      g.input.playback = null;
      g.input.playIndex = 0;
    }
  }, BIT);
  expect(attempts.passed.wall.wall).toBe(-1);
  expect(attempts.passed.kick.kick).toBeGreaterThan(0);
  expect(attempts.missed.landing).toMatchObject({ room: 'v_wall', y: 39, hp: 5, ground: true });
  expect(attempts.passed.surge.dash).toBe(true);
  expect(attempts.passed.landing).toMatchObject({ room: 'v_wall', y: 31, hp: 5, ground: true });
  await page.screenshot({ path: info.outputPath('upper-wall-dash-landing.png') });
});
