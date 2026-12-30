import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, type FannWindow } from './fann-input';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Enemy } from '../src/game/entities/enemies';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Дозорное седло: донесение, две волны через верхнее кольцо, одноразовая награда и выход', async ({ page }, info) => {
  await beginArchiveSlot(page, '/?world=archive169&room=p_return_vane&tx=26&ty=14&ab=dash,pogo,wall,swim,light,double,hook&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const route = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const enemies = () => p.ents.filter((e): e is Enemy => e.enemy && !e.dead);
    const status = () => ({ ...d.state(), toast: p.toast?.text, enemies: enemies().map((e) => [e.mobLook, e.hp, e.cx, e.cy]) });
    const until = (keys: string, goal: () => boolean, n = 150) => {
      for (let i = 0; i < n && !goal(); i++) step(keys);
      if (!goal()) throw new Error(JSON.stringify(status()));
    };
    const at = (x: number) => {
      const dir = p.player.cx < x ? 'right' : 'left';
      until(dir, () => Math.abs(p.player.cx - x) < 4, 180);
      step('', 10);
    };
    const fight = (kind: string) => {
      for (let i = 0; i < 700 && enemies().length && !p.deathT; i++) {
        const pl = p.player;
        const target = [...enemies()].sort((a, b) =>
          Math.hypot(a.cx - pl.cx, a.cy - pl.cy) - Math.hypot(b.cx - pl.cx, b.cy - pl.cy))[0]!;
        if (target.mobLook !== kind) throw new Error(JSON.stringify(status()));
        const dx = target.cx - pl.cx;
        const dy = target.cy - pl.cy;
        const dir = Math.abs(dx) > 10 ? dx > 0 ? 'right' : 'left' : '';
        const attack = p.attackCd <= 1 && !p.attack && !p.input.down('attack');
        if (attack && Math.abs(dx) < 45 && dy < -13 && dy > -44) step([dir, 'up', 'attack'].filter(Boolean).join('+'));
        else if (attack && Math.abs(dx) < 48 && Math.abs(dy) <= 19) step([dir, 'attack'].filter(Boolean).join('+'));
        else if (attack && dy >= 19 && dy < 43 && Math.abs(dx) < 18 && !pl.onGround) step('down+attack');
        else if (dy <= -38 && Math.abs(dx) < 125 && pl.onGround && !p.input.down('jump')) step([dir, 'jump'].filter(Boolean).join('+'));
        else step(Math.abs(dx) > 30 ? dir : '');
      }
      step('', 10);
      if (p.deathT || enemies().length) throw new Error(JSON.stringify(status()));
    };
    step('right', 60);
    const gateClosed = p.def.id === 'p_return_vane' && p.map.solidRect(29 * 16, 13 * 16, 8, 8);
    // Fixture: the full dialogue setting this flag is exercised in pamir-relief.spec.ts.
    p.save.flags.p_return_report_sent = 1;
    until('right', () => p.def.id === 'p_watch_saddle');
    const snapshot = () => { p.game.render(1); return document.querySelector('canvas')!.toDataURL().split(',')[1]!; };
    const coins = p.save.coins;
    at(200);
    const quiet = enemies().length;
    step('up');
    const wolves = enemies().map((e) => e.mobLook);
    step('', 18);
    const lower = snapshot();
    fight('wolf');
    const waitForRing = enemies().length === 0 && !p.save.flags.p_watch_saddle_done && p.save.coins === coins;
    at(218);
    step('up+dash');
    step('', 20);
    const stayedGrounded = enemies().length === 0;
    at(211);
    step('jump', 25);
    step('', 18);
    if (p.player.bottom > 194) throw new Error('Не достиг нижнего настила: ' + JSON.stringify(status()));
    step('right+jump', 9);
    step('up+right+dash');
    const hook = p.player.hookTarget?.x;
    step('right', 26);
    const eagles = enemies().map((e) => e.mobLook);
    if (eagles.length !== 2) throw new Error('Кольцо не зажгло фонарь: ' + JSON.stringify(status()));
    const upper = snapshot();
    fight('eagle');
    const done = p.save.flags.p_watch_saddle_done;
    const reward = p.save.coins - coins;
    until('left', () => p.def.id === 'p_return_vane', 250);
    until('right', () => p.def.id === 'p_watch_saddle', 100);
    step('', 30);
    at(200);
    step('up');
    const completed = snapshot();
    const persisted = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}');
    return { gateClosed, quiet, wolves, waitForRing, stayedGrounded, hook, eagles, done, reward,
      noRepeat: !enemies().length && p.save.coins - coins === reward,
      persisted: persisted.flags?.p_watch_saddle_done === 1 && persisted.coins === p.save.coins,
      pictures: { lower, upper, completed } };
  });
  const { pictures, ...results } = route;
  for (const [name, png] of Object.entries(pictures)) {
    await writeFile(info.outputPath(name + '.png'), Buffer.from(png, 'base64'));
    await info.attach(name, { path: info.outputPath(name + '.png'), contentType: 'image/png' });
  }
  expect(results).toEqual({
    gateClosed: true, quiet: 0, wolves: ['wolf', 'wolf'], waitForRing: true, stayedGrounded: true,
    hook: 312, eagles: ['eagle', 'eagle'], done: 1, reward: 20, noRepeat: true, persisted: true,
  });
  await expectArchiveIsolation(page);
});

test('Дозорное седло: живой тач запускает и бросает волны, возврат безопасен', async ({ browser, baseURL }) => {
  test.setTimeout(35_000);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL('/?world=archive169&room=p_watch_saddle&tx=12&ty=14&ab=dash,pogo,wall,swim,light,double,hook&hd=1', baseURL).href);
    const state = () => page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return { room: p.def.id, foes: p.ents.filter((e) => e.enemy && !e.dead).length, coin: p.save.coins, done: !!p.save.flags.p_watch_saddle_done, text: p.toast?.text };
    });
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.player.onGround);
    const initial = await state();
    await page.evaluate(() => { (window as unknown as FannWindow).__dev.play()!.save.flags.p_return_report_sent = 1; });
    const touch = new FannTouch(page, await context.newCDPSession(page));
    await touch.stick(0, -25);
    await touch.mask(BIT.up);
    await expect.poll(async () => (await state()).foes).toBe(2);
    await touch.release();

    // Isolate the upper controls; the keyboard route proves all four enemies can be defeated normally.
    await page.evaluate(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      for (const e of p.ents.filter((e): e is Enemy => e.enemy && !e.dead)) e.onHit(p, 30, 1, 'melee');
      p.hitstop = 0;
      const b = p.player.body;
      b.x = 231; b.y = 172; b.vx = 0; b.vy = 0;
    });
    await expect.poll(async () => (await state()).text).toContain('верхнее кольцо');
    await page.evaluate(() => {
      const { __dev, __loop } = window as unknown as FannWindow & { __loop: Loop };
      __loop.stop();
      const pl = __dev.play()!.player;
      // Fix only the launch point; the runtime still reads real CDP touch input.
      pl.place(223, 135);
    });
    await touch.stick(26, -27);
    await touch.button('dash', 1);
    await touch.mask(BIT.up | BIT.dash);
    const aim = await page.evaluate(() => {
      const { __game, __dev, __loop } = window as unknown as FannWindow & { __loop: Loop };
      __game.update();
      const x = __dev.play()!.player.hookTarget?.x;
      __loop.start();
      return x;
    });
    expect(aim).toBe(312);
    await touch.release();
    await expect.poll(async () => (await state()).foes).toBe(2);

    await touch.stick(-27, 0);
    await touch.mask(BIT.left);
    await expect.poll(async () => (await state()).room).toBe('p_return_vane');
    await touch.release();
    expect(await state()).toMatchObject({ foes: 0, coin: initial.coin, done: false });
    await touch.stick(27, 0);
    await touch.mask(BIT.right);
    await expect.poll(async () => (await state()).room).toBe('p_watch_saddle');
    await touch.release();
    expect(await state()).toMatchObject({ foes: 0, coin: initial.coin, done: false });
    const events = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(events).toMatchObject({ synthetic: 0, keyboard: 0 });
    expect(events.trusted.pointerdown).toBeGreaterThanOrEqual(5);
  } finally {
    await context.close();
  }
});
