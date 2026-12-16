/** Sweep the left bank wait before the two jumps in expedition.spec.ts.
 * Run against a preview build with node tools/world4/cradle.mjs http://localhost:4173 */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import process from 'node:process';
import console from 'node:console';
import assert from 'node:assert/strict';
/* global window */
const url = new URL(
  '/?world=expedition&room=c_dispatch_window&ab=dash&hd=2',
  process.argv[2] ?? 'http://localhost:4173',
);
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  await page.goto(url.href);
  await page.waitForFunction(() => !!window.__loop && !!window.__dev);
  const trials = await page.evaluate(() => {
    window.__loop.stop();
    const play = window.__game.scene,
      player = play.player;
    const room = 'c_dispatch_window';
    const motion = [
      ['right', 45],
      ['right+jump', 19],
      ['right+dash', 11],
      ['right', 21],
      ['', 12],
      ['right', 26],
      ['right+jump', 23],
      ['right+dash', 11],
      ['right', 19],
      ['', 12],
    ];
    const rows = [];
    for (let delay = 0; delay <= 156; delay++) {
      play.hp = play.maxHearts;
      play.hitstop = play.respawnT = 0;
      player.state = 'normal';
      player.dashCd = player.jumpBuf = player.dropT = 0;
      play.loadRoom(room, { x: 234 - player.body.w / 2, y: 192 - player.body.h });
      const platform = play.ents.find((e) => e.solid && e.w === 80);
      if (platform?.period !== 156) throw Error('Unexpected moving platform');
      window.__dev.drive([['', 10 + delay]]);
      if (player.cx !== 234 || player.bottom !== 192) throw Error('Invalid left bank start at ' + delay);
      const startX = platform.x;
      let damage = false,
        hitWall = false,
        firstLanding = null,
        tick = 0;
      route: for (const [buttons, n] of motion)
        for (let i = 0; i < n; i++) {
          window.__dev.drive([[buttons, 1]]);
          tick++;
          if (play.hp !== play.maxHearts || play.respawnT || play.def.id !== room) {
            damage = true;
            break route;
          }
          if (
            player.bottom === platform.y &&
            player.x + player.body.w > platform.x &&
            player.x < platform.x + platform.w &&
            player.body.vy >= 0
          )
            firstLanding ??= tick;
          if (
            buttons.includes('right') &&
            player.body.vx === 0 &&
            player.cx >= 43 * 16 &&
            player.bottom > 10 * 16
          )
            hitWall = true;
        }
      const landed = firstLanding !== null;
      const crossed =
        landed &&
        !damage &&
        !hitWall &&
        player.bottom === 160 &&
        player.x >= 44 * 16 &&
        player.x + player.body.w <= 48 * 16;
      rows.push({
        delay,
        startX,
        landed,
        firstLanding,
        crossed,
        damage,
        hitWall,
        endX: player.cx,
        endY: player.bottom,
      });
    }
    return rows;
  });
  const end = trials.pop();
  assert.deepEqual({ ...end, delay: 0 }, trials[0], 'period must repeat');
  const intervals = (key) => {
    const result = [];
    for (const { delay, [key]: ok } of trials)
      if (ok) {
        if (result.length && result.at(-1)[1] === delay - 1) result.at(-1)[1] = delay;
        else result.push([delay, delay]);
      }
    return result;
  };
  const metrics = {
    landed: intervals('landed'),
    crossed: intervals('crossed'),
    successes: trials.filter((t) => t.crossed).length,
  };
  await mkdir('.cache', { recursive: true });
  await writeFile('.cache/cradle-results.json', JSON.stringify({ metrics, trials }, null, 2));
  console.log(metrics);
  assert(metrics.successes >= 5 && metrics.successes <= 30);
  assert(trials[19].crossed);
} finally {
  await browser.close();
}
