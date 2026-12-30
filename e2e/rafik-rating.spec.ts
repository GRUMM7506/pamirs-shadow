import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Пятый рейтинг: отчёт, ход без рывка, возврат на мост и одна награда в старом слоте', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('archive169:pamir_shadow_slot_0')) return;
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'c_night_yard', abilities: ['dash', 'pogo', 'wall', 'swim'], coins: 83,
      visited: ['c_night_yard', 'c_service_bridge'], flags: { 'q:yard_address': 2, 'talk:r5': 1, c_service_bridge_hatch: 1 },
    }));
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const fail = (msg: string) => { throw new Error(msg + ': ' + JSON.stringify(d.state())); };
    const go = (keys: string, done: () => boolean, name: string, n = 300) => {
      for (let i = 0; i < n && !done(); i++) step(keys);
      if (!done()) fail(name);
    };
    const at = (x: number) => {
      const left = p.player.cx > x;
      go(left ? 'left' : 'right', () => left ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
      step('', 8);
    };
    const flag = (key: string) => p.save.flags[key] ?? 0;
    const talk = () => {
      step('up');
      for (let i = 0; i < 40 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
      step('', 9);
      if (p.modal) fail('Не закончился разговор');
    };
    const climb = (x: number, limitY: number) => {
      step('', 6);
      for (let i = 0; i < 55; i++) {
        const aim = Math.abs(p.player.cx - x) > 6 ? (p.player.cx < x ? 'right' : 'left') : '';
        step(i < 24 ? (aim ? aim + '+jump' : 'jump') : aim);
        if (i > 13 && p.player.onGround && p.player.bottom <= limitY && Math.abs(p.player.cx - x) < 24) return;
      }
      fail('Уступ ' + x + ' / ' + limitY);
    };
    const roomAtLoad = p.def.id;
    const blocked = p.map.solidRect(22 * 16, 16 * 16, 8, 8);
    d.tp('c_night_yard', 11, 14);
    step('', 6);
    talk();
    const accepted = flag('q:rafik_rating');
    at(365);
    step('down+jump');
    go('', () => p.def.id === 'c_rating_scan', 'спуск под двором');
    step('', 31);
    for (let i = 0; i < 6 && p.player.y < 218; i++) {
      step('down+jump');
      step('', 25);
    }
    at(258);
    climb(258, 192);
    climb(137, 176);
    at(134);
    step('up');
    const report = p.toast?.text;
    at(215);
    go('right', () => p.def.id === 'c_rating_ramp', 'нижний пандус');
    const wheel = p.ents.find((e) => 'part' in e && e.part === 'wheel')!;
    if (!wheel) fail('Нет измерительного колеса');
    const startX = wheel.cx;
    at(53);
    step('right+dash');
    const startedDash = p.player.state === 'dash';
    go('right', () => p.player.state !== 'dash', 'завершить рывок');
    const dashOnly = startedDash && wheel.cx === startX && flag('c_rating_wheel') === 0;
    at(53);
    step('right', 130);
    const parked = wheel.cx;
    const beforeLever = [flag('c_rating_gate'), flag('c_rating_wheel')];
    const roofClosed = p.map.solidRect(23 * 16, 4, 8, 8);
    at(128);
    climb(128, 208);
    climb(173, 176);
    climb(208, 144);
    at(210);
    step('right');
    step('attack', 25);
    const lever = flag('c_rating_gate');
    go('down+jump', () => p.player.y > 132, 'сойти с верхней полки');
    for (let i = 0; i < 6 && p.player.y < 218; i++) {
      step('', 9);
      step('down+jump');
      step('', 18);
    }
    at(parked - 14);
    go('right', () => flag('c_rating_wheel') > 0, 'довести колесо до метки');
    const wheelEnd = wheel.cx;
    step('', 36);
    at(389);
    for (const floor of [192, 144, 96, 48, 16]) {
      if (p.def.id === 'c_service_bridge') break;
      step('jump', 28);
      step('', 15);
      if (p.def.id !== 'c_service_bridge' && (!p.player.onGround || p.player.bottom > floor)) fail('Обратная лестница ' + floor);
    }
    go('jump', () => p.def.id === 'c_service_bridge', 'верхний люк');
    go('left', () => p.def.id === 'c_night_yard', 'старый проход с моста');
    at(182);
    const coins = p.save.coins;
    talk();
    talk();
    return { roomAtLoad, blocked, accepted, report, dashOnly, startX, parked, beforeLever, roofClosed, lever, wheelEnd, coins: p.save.coins - coins, done: flag('q:rafik_rating'), address: flag('q:yard_address'), original: flag('talk:r5') };
  });
  expect(state).toMatchObject({ roomAtLoad: 'c_night_yard', blocked: true, accepted: 1, dashOnly: true, startX: 72, parked: 241, beforeLever: [0, 0], roofClosed: true, lever: 1, wheelEnd: 392, coins: 60, done: 2, address: 2, original: 1 });
  expect(state.report).toContain('через разрыв');

  await page.reload();
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  expect(await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('c_night_yard', 11, 14);
    d.drive([['', 8], ['up', 1]]);
    const line = (p.modal as { script?: { text: string }[] } | null)?.script?.[0]?.text;
    d.tp('c_rating_ramp', 4, 14);
    const wheel = p.ents.find((e) => 'part' in e && e.part === 'wheel')!;
    return { quest: p.save.flags['q:rafik_rating'], wheel: wheel.cx, line };
  })).toMatchObject({ quest: 2, wheel: 392, line: expect.stringContaining('Срок пересчитали') });
});

test('До замера люк не даёт пройти под Служебный мост с обратной стороны', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_service_bridge&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const first = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('c_service_bridge', 23, 14);
    d.drive([['', 9], ['down+jump', 1], ['', 42]]);
    const fromBridge = p.def.id;
    d.tp('c_rating_ramp', 24, 1);
    d.drive([['', 9], ['jump', 28], ['', 23]]);
    return { fromBridge, fromRamp: p.def.id, wheel: p.save.flags['c_rating_wheel'] ?? 0 };
  });
  expect(first).toEqual({ fromBridge: 'c_service_bridge', fromRamp: 'c_rating_ramp', wheel: 0 });
});
