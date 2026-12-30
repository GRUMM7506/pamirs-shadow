import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { TouchControls } from '../src/ui/touch';
import {continueClassic} from './fixtures/classic-continue';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Хисор: пробная щель, узкий луч, смена Сафара и дорога к финальной арене', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('archive169:pamir_shadow_slot_0')) {
      localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
        version:3,room:'h_gate',saveId:'h_gate',abilities:['dash','pogo','wall','swim','light','double','hook'],visited:['h_gate'],flags:{},
      }));
      localStorage.setItem('archive169:pamir_shadow_last','0');
    }
  });
  await continueClassic(page, 'archive169');
  const route = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const until = (keys: string, cond: () => boolean, label: string) => {
      for (let i = 0; i < 280 && !cond(); i++) step(keys);
      if (!cond()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const enter = (keys: string, room: string) => until(keys, () => p.def.id === room, room);
    const at = (x: number) => {
      const dir = p.player.x < x ? 'right' : 'left';
      until(dir, () => dir === 'right' ? p.player.x >= x : p.player.x <= x, 'x=' + x);
      step('', 8);
    };
    const seen = (name: string) => !!p.save.flags['hisor_' + name];
    d.tp('h_gate', 14, 14);
    for (let n = 0; n < 7 && p.def.id === 'h_gate'; n++) { step('jump', 43); step('', 6); }
    const upstairs = p.def.id;
    at(320);
    const hp = p.hp;
    step('light', 65);
    const beforeTrial = seen('trace_read');
    step('up');
    const trial = p.toast?.text;
    step('light', 85);
    const duringHeld = seen('trace_read');
    const pressure = seen('pressure_seen');
    step('', 4);
    step('light', 55);
    const controlled = seen('trace_read');
    const name = p.toast?.text;
    enter('left', 'h_watch_change');
    at(303);
    step('up');
    const decision = p.toast?.text;
    step('', 35);
    const early = seen('watch_kept');
    step('', 57);
    at(229);
    step('down+jump');
    enter('', 'h_wall');
    const open = seen('watch_kept');
    const safe = p.hp === hp;
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    return { upstairs, beforeTrial, trial, duringHeld, pressure, controlled, name, decision, early, open, safe, ending: p.save.ending };
  });
  expect(route).toMatchObject({
    upstairs: 'h_seal_test', beforeTrial: false, trial: expect.stringContaining('хлынули голоса'),
    duringHeld: false, pressure: true, controlled: true, name: expect.stringContaining('Хуршеда'),
    decision: expect.stringContaining('Теперь сам подержу'), early: false, open: true, safe: true, ending: null,
  });

  const raw = await page.evaluate(()=>JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!));
  expect(raw.flags).toMatchObject({hisor_pressure_seen:1,hisor_watch_kept:1});
  await continueClassic(page, 'archive169');
  const loaded = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('h_dungeon', 26, 14);
    d.drive([['right', 35]]);
    return { room: p.def.id, pressure: p.save.flags.hisor_pressure_seen, kept: p.save.flags.hisor_watch_kept, ending: p.save.ending };
  });
  expect(loaded).toEqual({ room: 'h_throne', pressure: 1, kept: 1, ending: null });
});

test('Без опыта с пробным затвором Сафар не оставляет пост открытым', async ({ page }) => {
  await page.goto('/?world=archive169&room=h_watch_change&ab=light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.tp('h_watch_change', 19, 14);
    d.drive([['up', 1], ['', 100]]);
    const p = d.play()!;
    return { closed: p.map.solidRect(14 * 16, 15 * 16, 8, 8), line: p.toast?.text, kept: !!p.save.flags.hisor_watch_kept };
  });
  expect(state).toEqual({ closed: true, line: expect.stringContaining('Сначала посмотри'), kept: false });
});

test('Старый пройденный слот сохраняет финал и доступ к Тронному залу', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'h_gate', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
      coins: 84, flags: { 'boss:shadow': 1, h_hatch: 1 }, bosses: ['shadow'], ending: 'true',
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('h_dungeon', 26, 14);
    d.drive([['right', 35]]);
    return { room: p.def.id, ending: p.save.ending, coins: p.save.coins, kept: !!p.save.flags.hisor_watch_kept };
  });
  expect(state).toEqual({ room: 'h_throne', ending: 'true', coins: 84, kept: false });
});

test('Тач: затвор не принимает прежнее удержание света после закрытия щели', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/?world=archive169&room=h_seal_test&tx=20&ty=14&ab=light&hd=1', `http://localhost:${process.env.E2E_PORT ?? 4173}`).href);
    await page.waitForFunction(() => (window as unknown as GameWindow).__dev?.play()?.player.onGround);
    const light = await page.evaluate(() => {
      const touch = (window as unknown as { __touch: TouchControls }).__touch;
      const canvas = document.querySelector('canvas')!, r = canvas.getBoundingClientRect();
      const b = touch.buttons().find((item) => item.id === 'light')!;
      return { x: r.left + b.x * r.width / canvas.width, y: r.top + b.y * r.height / canvas.height, id: 1 };
    });
    const state = () => page.evaluate(() => {
      const p = (window as unknown as GameWindow).__dev.play()!;
      return { pulseDone: !!p.save.flags.hisor_pressure_seen, read: !!p.save.flags.hisor_trace_read, hint: p.toast?.raw ?? p.toast?.text };
    });
    const cdp = await context.newCDPSession(page);
    const stick = { x: 130, y: 285, id: 2 }, up = { ...stick, y: 224 };
    const act = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: typeof light[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    await act('touchStart', [light, stick]);
    await act('touchMove', [light, up]);
    await expect.poll(async () => (await state()).pulseDone).toBe(true);
    const first = await state();
    expect(first.read).toBe(false);
    expect(first.hint).toContain('Отпусти свет');
    await act('touchEnd', []);
    // У экрана должен пройти отдельный кадр с отпущенными пальцами.
    await expect.poll(() => page.evaluate(() => !(window as unknown as GameWindow).__dev.play()!.lighting)).toBe(true);
    await act('touchStart', [light]);
    await expect.poll(async () => (await state()).read).toBe(true);
    await act('touchEnd', []);
  } finally {
    await context.close();
  }
});
