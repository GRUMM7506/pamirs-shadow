import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import { BIT } from '../src/engine/input';
import { auditTouches, FannTouch, liveFrames, type FannWindow } from './fann-input';
import { FANN_DRAIN_LATCH } from '../src/world/fann-drain';

type W = { __dev: DevApi; __loop: Loop; __game: { render(alpha: number): void } };
const url = '/?world=archive169&room=k_fann_return&tx=7&ty=14&ab=dash,pogo,wall,swim,light,double&hd=1';

test('Отвод ручья: нырнуть под выступ, всплыть и открыть засов со стороны шахты', async ({ page }, info) => {
  await beginArchiveSlot(page, url);
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const path = await page.evaluate(({ latch, review }) => {
    const { __dev: d, __loop: loop, __game: game } = window as unknown as W;
    loop.stop();
    const p = d.play()!;
    p.save.flags.fann_echo_addressed = 1;
    const initialHp = p.hp;
    const step = (k: string, n = 1) => d.drive([[k, n]]);
    const room = () => p.def.id;
    const me = p.player;
    const fail = (s: string) => new Error(s + ': ' + JSON.stringify({ ...d.state(), cx: me.cx, feet: me.bottom, ground: me.onGround, gate: p.save.flags[latch] }));
    const go = (key: string, condition: () => boolean, s: string, max = 160) => {
      for (let i = 0; i < max && !condition(); i++) step(key);
      if (!condition()) throw fail(s);
    };
    const at = (x: number, stop = 5) => {
      const right = me.cx < x;
      go(right ? 'right' : 'left', () => right ? me.cx >= x : me.cx <= x, 'x=' + x);
      step('', stop);
    };
    const jump = (x: number, y: number, label: string) => {
      const trace: unknown[] = [];
      for (let i = 0; i < 75; i++) {
        const aim = Math.abs(me.cx - x) > 4 ? (me.cx < x ? 'right' : 'left') : '';
        const boost = i < 16 || (i >= 23 && i < 36);
        step([aim, boost ? 'jump' : ''].filter(Boolean).join('+'));
        if (i % 5 === 0) trace.push([i, Math.round(me.cx), Math.round(me.bottom), me.onGround, me.doubleAvail]);
        if (i > 8 && me.onGround && me.bottom <= y + 1 && Math.abs(me.cx - x) < 28) return;
      }
      throw fail(label + ' ' + JSON.stringify(trace));
    };
    const rise = (next: string, target: number, label: string) => {
      const trace: unknown[] = [];
      let retry = -1;
      for (let i = 0; i < 110 && room() !== next; i++) {
        const aim = Math.abs(me.cx - target) > 5 ? (me.cx < target ? 'right' : 'left') : '';
        if (i > 45 && retry < 0 && me.onGround) retry = i + 1;
        const boost = i < 18 || i >= 22 && i < 39 || retry >= 0 && i >= retry && i < retry + 16;
        step([aim, boost ? 'jump' : ''].filter(Boolean).join('+'));
        if (i % 5 === 0) trace.push([i, Math.round(me.cx), Math.round(me.bottom), me.onGround, me.body.vy, p.map.solidRect(232, 0, 4, 4)]);
      }
      if (room() !== next) throw fail(label + ' ' + JSON.stringify(trace));
    };
    const shots: Record<string, string> = {};
    const snap = (name: string) => {
      if (!review) return;
      game.render(1);
      shots[name] = (document.querySelector('#game') as HTMLCanvasElement).toDataURL().split(',')[1]!;
    };
    const visited: string[] = [];
    step('', review ? 170 : 8);
    step('down+jump');
    go('', () => room() === 'k_fann_drain', 'Нижний ход из Колодца ответа');
    visited.push(room());
    go('', () => me.swimming, 'Вход в воду');
    snap('inlet');
    go('right+down', () => room() === 'k_fann_air', 'Подводный проход вправо', 240);
    visited.push(room());
    at(141);
    go('up', () => me.y < 191, 'Всплытие под карманом');
    jump(232, 144, 'Первая сухая полка');
    snap('air');
    jump(143, 80, 'Второй уступ к лазу');
    jump(227, 48, 'Выступ под шахтой');
    rise('k_fann_bolt', 240, 'Лаз наверх');
    visited.push(room());
    go('', () => me.onGround, 'Настил в шахте');
    const closed = p.map.solidRect(14 * 16, 0, 4, 4);
    jump(174, 176, 'Нижний левый устой');
    jump(276, 112, 'Правый устой');
    step('', 8);
    jump(174, 64, 'Левый настил у засова');
    at(173, 5);
    step('right', 2);
    snap('closed');
    step('attack', 12);
    if (!p.save.flags[latch]) throw fail('Засов не поддался');
    at(173);
    rise('k_root', 240, 'Люк к Корням гор');
    step('', 30);
    const roots = room();
    snap('roots');
    at(247);
    step('down+jump');
    go('', () => room() === 'k_fann_bolt' && me.onGround, 'Возврат в шахту из Корней');
    at(246);
    step('down+jump');
    go('', () => me.bottom >= 238 && me.onGround, 'Спуск к сухой двери');
    go('left', () => room() === 'k_fann_return', 'Сухая дверь в Колодец');
    step('', 13);
    snap('shortcut');
    go('right', () => room() === 'k_fann_bolt', 'Сухая дверь обратно в шахту');
    const persisted = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}').flags?.[latch];
    return { initialHp, hp: p.hp, roots, room: room(), visited, closed, flag: p.save.flags[latch], persisted, shots };
  }, { latch: FANN_DRAIN_LATCH, review: !!process.env.FANN_DRAIN_REVIEW });
  const { shots, ...result } = path;
  expect(result).toEqual({ initialHp: path.initialHp, hp: path.initialHp, roots: 'k_root', room: 'k_fann_bolt',
    visited: ['k_fann_drain', 'k_fann_air', 'k_fann_bolt'], closed: true, flag: 1, persisted: 1 });
  for (const [name, png] of Object.entries(shots)) await writeFile(info.outputPath(name + '.png'), Buffer.from(png, 'base64'));
  await expectArchiveIsolation(page);
});


test('До засова сухой обход нельзя открыть с Колодца ответа', async ({ page }) => {
  await page.goto(url.replace('tx=7', 'tx=24'));
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as W;
    loop.stop();
    const p = d.play()!;
    p.save.flags.fann_echo_addressed = 1;
    d.drive([['right', 85]]);
    return { room: p.def.id, closed: p.map.solidRect(29 * 16 + 2, 14 * 16, 6, 6) };
  });
  expect(result).toEqual({ room: 'k_fann_return', closed: true });
});

test('Тач: спуск в ручей и подводный ход одним пальцем', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true,
    hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    await auditTouches(page);
    await page.goto(new URL(url, baseURL).href);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev?.play()?.player.onGround);
    await liveFrames(page, 165);
    const touch = new FannTouch(page, await context.newCDPSession(page));
    await touch.stick(0, 24);
    await page.waitForFunction(() => {
      const p = (window as unknown as FannWindow).__dev.play()!;
      return p.def.id === 'k_fann_drain' && p.player.swimming;
    });
    await touch.release();
    await touch.stick(19, 19);
    await touch.mask(BIT.right | BIT.down);
    await page.waitForFunction(() => (window as unknown as FannWindow).__dev.play()?.def.id === 'k_fann_air');
    await touch.release();
    const audit = await page.evaluate(() => (window as unknown as FannWindow).__fannTouchAudit);
    expect(audit).toMatchObject({ keyboard: 0, synthetic: 0, maxActive: 1 });
  } finally {
    await context.close();
  }
});

test('с прежней точки у правого берега можно выплыть к воздушному карману', async ({ page }) => {
  await page.goto('/?world=archive169&room=k_fann_air&tx=26&ty=13&ab=swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const returned = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as W;
    loop.stop();
    const p = d.play()!;
    const { player: h, hp } = p;
    // Держимся ниже уступа, пока не окажемся под открытой левой стороной.
    for (let n = 0; n < 300 && h.cx > 140; n++) {
      d.drive([['left' + (h.cy < 214 ? '+down' : h.cy > 222 ? '+up' : ''), 1]]);
    }
    const reached = h.cx <= 140;
    const before = h.air;
    d.drive([['up', 54]]);
    return { reached, airRestored: h.air > before, intact: p.hp === hp, room: p.def.id };
  });
  expect(returned).toEqual({ reached: true, airRestored: true, intact: true, room: 'k_fann_air' });
});
