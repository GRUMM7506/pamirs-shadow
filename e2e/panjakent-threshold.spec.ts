import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Панджакент: педаль отпускается, защёлкивается и сохраняет проход', async ({ page }) => {
  await beginArchiveSlot(page, '/?world=archive169&room=r_stair&ab=dash,pogo,wall,swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    p.save.flags['boss:nahang'] = 1;
    d.tp('r_stair', 8, 14);
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const go = (keys: string, target: () => boolean, label: string) => {
      for (let i = 0; i < 350 && !target(); i++) step(keys);
      if (!target()) throw new Error(label + ': ' + JSON.stringify({ ...d.state(), toast: p.toast?.text, feet: p.player.bottom }));
    };
    const enter = (keys: string, room: string) => go(keys, () => p.def.id === room, room);
    const aim = (x: number) => {
      for (let i = 0; i < 145 && Math.abs(p.player.cx - x) > 7; i++) step(p.player.cx < x ? 'right' : 'left');
      step('', 10);
    };
    const closed = p.map.solidRect(14 * 16, 15 * 16, 8, 8);
    enter('left', 'r_watch');
    enter('left', 'r_threshold_yard');
    aim(104);
    step('up');
    const early = !!p.save.flags.r_threshold_witnessed;
    const jump = () => { step('jump', 34); step('', 5); };
    aim(239);
    jump();
    aim(244);
    jump();
    go('', () => p.player.onGround, 'Верхний настил');
    if (p.player.bottom !== 144) throw new Error('Не достигнута педаль: ' + JSON.stringify(d.state()));
    step('', 5);
    go('right', () => p.player.cx >= 268, 'Сойти с педали');
    step('', 1);
    const leftTooSoon = !p.save.flags.r_threshold_lifted && Math.abs(p.player.cx - 248) > 14;
    aim(247);
    step('', 50);
    const lifted = p.save.flags.r_threshold_lifted;
    aim(104);
    go('', () => p.player.bottom === 240, 'Дойти до смотрителя');
    step('up');
    if (!p.modal) throw new Error('Нет разговора у порога: ' + JSON.stringify(d.state()));
    const beforeEnd = !p.save.flags.r_threshold_witnessed;
    for (let i = 0; i < 24 && p.modal; i++) { step('', 14); step('confirm'); }
    enter('right', 'r_watch');
    enter('right', 'r_stair');
    aim(239);
    enter('', 'r_hall1');
    const s = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!);
    return { closed, early, leftTooSoon, lifted, beforeEnd, room: p.def.id, saved: s.flags.r_threshold_witnessed };
  });
  expect(result).toEqual({ closed: true, early: false, leftTooSoon: true, lifted: 1, beforeEnd: true, room: 'r_hall1', saved: 1 });
  await expectArchiveIsolation(page);
});

test('Панджакент: старое посещение Колонного зала сохраняет прежний спуск без чароға', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'r_stair', abilities: ['dash', 'pogo', 'wall', 'swim'], visited: ['r_stair', 'r_hall1'],
      flags: { 'boss:nahang': 1 }, bosses: ['nahang'], coins: 16,
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const old = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('r_stair', 14, 14);
    d.drive([['', 45]]);
    return [p.def.id, p.save.coins, !!p.save.flags.r_threshold_witnessed];
  });
  expect(old).toEqual(['r_hall1', 16, false]);
});
