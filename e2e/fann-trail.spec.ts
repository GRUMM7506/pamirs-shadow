import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Две насечки: настоящий круг из Мышиного зала через обвал и зеркало', async ({ page }) => {
  await beginArchiveSlot(page, '/?world=archive169&room=k_bats&tx=4&ty=14&ab=dash,pogo,wall,swim,light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(async () => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const flag = (key: string) => p.save.flags[key] ?? 0;
    const fail = (label: string): never => { throw new Error(label + ': ' + JSON.stringify({ ...d.state(), cx: p.player.cx, feet: p.player.bottom, toast: p.toast?.text })); };
    const until = (keys: string, done: () => boolean, label: string, n = 300) => {
      for (let i = 0; i < n && !done(); i++) step(keys);
      if (!done()) fail(label);
    };
    const enter = (keys: string, room: string) => until(keys, () => p.def.id === room, room);
    const at = (x: number) => {
      const right = p.player.cx < x;
      until(right ? 'right' : 'left', () => right ? p.player.cx >= x : p.player.cx <= x, 'x=' + x);
      step('', 7);
    };
    const jumpTo = (x: number, feet: number) => {
      step('', 5);
      for (let i = 0; i < 65; i++) {
        const aim = Math.abs(p.player.cx - x) > 5 ? (p.player.cx < x ? 'right' : 'left') : '';
        step(i < 25 ? (aim ? aim + '+jump' : 'jump') : aim);
        if (i > 13 && p.player.onGround && p.player.bottom <= feet && Math.abs(p.player.cx - x) < 24) return;
      }
      fail('Прыжок к ' + x + '/' + feet);
    };
    const talk = async () => {
      step('', 7);
      step('up');
      for (let i = 0; i < 10 && !p.modal; i++) await new Promise((resolve) => setTimeout(resolve, 15));
      if (!p.modal) fail('Вадим не заговорил');
      for (let i = 0; i < 36 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
      step('', 7);
      if (p.modal) fail('Диалог не закрыт');
    };
    const coins = p.save.coins;
    const closedStart = p.map.solidRect(4, 13 * 16, 8, 8);
    await talk();
    const accepted = flag('q:fann_trail');
    enter('left', 'k_trail_marks');
    at(311);
    const notMarkedInDark = !flag('k_trail_chalk');
    step('light', 10);
    step('', 4);
    step('light', 14);
    const interrupted = !flag('k_trail_chalk');
    step('', 5);
    step('light', 25);
    const chalk = flag('k_trail_chalk');
    const returnClosed = p.map.solidRect(23 * 16, 15 * 16, 8, 8);
    at(222);
    jumpTo(186, 208);
    enter('left', 'k_trail_fault');
    at(369);
    jumpTo(328, 208);
    at(199);
    step('light', 27);
    const surveyOnly = !flag('k_trail_rim');
    // Свет показывает оба края; только шаг на сухую опору освобождает люк.
    at(283);
    const rim = flag('k_trail_rim');
    const descend = () => {
      at(240);
      step('down+jump');
      enter('', 'k_trail_mirror');
      step('', 32);
      at(311);
      until('', () => p.player.onGround, 'к зеркалу');
    };
    descend();
    at(180);
    jumpTo(136, 208);
    jumpTo(112, 192);
    jumpTo(112, 144);
    jumpTo(152, 96);
    jumpTo(200, 48);
    at(241);
    enter('jump', 'k_trail_fault');
    const dryRetreat = p.hp === p.maxHearts && !flag('k_trail_aligned');
    step('', 12);
    descend();
    step('light+up');
    const wrongRoof = p.toast?.text;
    step('', 3);
    step('up');
    step('', 3);
    step('light+up');
    const wrongOne = p.toast?.text;
    const stillClosed = p.map.solidRect(29 * 16, 13 * 16, 8, 8);
    step('', 3);
    step('up');
    step('', 3);
    step('light+up');
    const aligned = flag('k_trail_aligned');
    if (!aligned) fail('Не отражается от двух насечек');

    enter('right', 'k_trail_rope');
    at(94);
    jumpTo(144, 192);
    jumpTo(208, 144);
    jumpTo(272, 96);
    jumpTo(336, 48);
    at(320);
    step('up');
    const rope = flag('k_trail_rope');
    at(380);
    enter('jump', 'k_trail_marks');
    step('', 25);
    const returnOpen = !p.map.solidRect(23 * 16, 15 * 16, 8, 8);
    enter('right', 'k_bats');
    at(72);
    await talk();
    const done = flag('q:fann_trail');
    const reward = p.save.coins - coins;
    await talk();
    const noRepeat = p.save.coins - coins === reward;
    const saved = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}').flags;
    return { closedStart, accepted, notMarkedInDark, interrupted, chalk, returnClosed, surveyOnly, rim, dryRetreat, wrongRoof, wrongOne,
      stillClosed, aligned, rope, returnOpen, done, reward, noRepeat, saved: [saved?.k_trail_aligned, saved?.k_trail_rope, saved?.['q:fann_trail']], room: p.def.id };
  });
  expect(result).toEqual({
    closedStart: true, accepted: 1, notMarkedInDark: true, interrupted: true, chalk: 1, returnClosed: true, surveyOnly: true, rim: 1, dryRetreat: true,
    wrongRoof: expect.stringContaining('мокрый свод'), wrongOne: expect.stringContaining('одинарной насечке'),
    stillClosed: true, aligned: 1, rope: 1, returnOpen: true, done: 2, reward: 65, noRepeat: true, saved: [1, 1, 2], room: 'k_bats',
  });
  await expectArchiveIsolation(page);
});

test('Две насечки: загруженный слот сдаёт поручение у самовара после Стража', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'c_teahouse', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double'],
      coins: 31, bosses: ['dark'], flags: { 'boss:dark': 1, 'q:fann_trail': 1, k_trail_chalk: 1, k_trail_rim: 1, k_trail_aligned: 1, k_trail_rope: 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(async () => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const loaded = p.def.id;
    d.tp('c_teahouse', 19, 14);
    d.drive([['', 20], ['up', 1]]);
    for (let i = 0; i < 10 && !p.modal; i++) await new Promise((resolve) => setTimeout(resolve, 15));
    for (let i = 0; i < 36 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
    return { loaded, room: p.def.id, coins: p.save.coins, finished: p.save.flags['q:fann_trail'] };
  });
  expect(result).toEqual({ loaded: 'c_teahouse', room: 'c_teahouse', coins: 96, finished: 2 });
});
