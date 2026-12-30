import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import {continueClassic} from './fixtures/classic-continue';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Хисор: две книги, достижение верхней полки и возвращение в Тёмный зал', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('archive169:pamir_shadow_slot_0')) {
      localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
        version:3,room:'h_hall',saveId:'h_hall',abilities:['dash','pogo','wall','swim','light','double','hook'],visited:['h_hall'],
        flags:{p_return_report_sent:1,'hall:open':1},
      }));
      localStorage.setItem('archive169:pamir_shadow_last','0');
    }
  });
  await continueClassic(page, 'archive169');
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const f = p.save.flags;
    d.tp('h_hall', 24, 14);
    const step = (k: string, n = 1) => d.drive([[k, n]]);
    const go = (k: string, target: () => boolean, label: string, max = 275) => {
      for (let i = 0; i < max && !target(); i++) step(k);
      if (!target()) throw new Error(label + ': ' + JSON.stringify({ ...d.state(), toast: p.toast?.text }));
    };
    const at = (x: number) => {
      const left = p.player.cx > x;
      go(left ? 'left' : 'right', () => left ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
      step('', 6);
    };
    const enter = (k: string, id: string) => go(k, () => p.def.id === id, id);
    step('right', 90);
    const closed = p.def.id === 'h_hall';
    enter('left', 'h_open_ledger');
    at(104);
    step('up');
    const missingBoth = p.toast?.text;
    at(409);
    step('up');
    const pamir = p.toast?.text;
    at(306);
    step('jump', 14);
    step('', 2);
    step('jump', 24);
    step('', 9);
    const launch = d.state();
    step('up+left+dash');
    const first = p.player.hookTarget?.x;
    step('', 13);
    const mid = d.state();
    step('up+left+dash');
    step('', 43);
    const landing = d.state();
    if (p.player.cx > 160) go('left', () => p.player.cx <= 152, 'верхняя книга');
    step('', 15);
    step('up');
    const deed = f.h_ledger_order_read;
    if (!deed) throw new Error('Нет верхней книги: ' + JSON.stringify({ ...d.state(), launch, mid, landing, first }));
    at(104);
    step('down+jump');
    go('', () => p.player.bottom >= 239, 'спуск к столу');
    step('up');
    const withoutShift = !p.modal && p.toast?.text;
    f.hisor_watch_kept = 1;
    step('');
    step('up');
    if (!p.modal) throw new Error('Не началась сверка: ' + JSON.stringify(d.state()));
    const beforeEnd = !f.h_ledger_witnessed;
    for (let i = 0; i < 18 && p.modal; i++) { step('', 12); step('confirm'); }
    const done = f.h_ledger_witnessed;
    enter('right', 'h_hall');
    enter('right', 'h_dungeon');
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    return { closed, missingBoth, pamir, first, deed, withoutShift, beforeEnd, done, ending: p.save.ending };
  });
  expect(result).toEqual({
    closed: true, missingBoth: expect.stringContaining('обе книги'), pamir: expect.stringContaining('Мадины'),
    first: 248, deed: 1, withoutShift: expect.stringContaining('Сафар ещё не принял'), beforeEnd: true, done: 1, ending: null,
  });
  const raw = await page.evaluate(()=>JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!));
  expect(raw.flags).toMatchObject({h_ledger_witnessed:1,h_ledger_order_read:1,h_ledger_receipt_read:1});
  await continueClassic(page, 'archive169');
  const loaded = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    return [p.save.flags.h_ledger_witnessed, p.save.flags.h_ledger_order_read, p.save.flags.h_ledger_receipt_read];
  });
  expect(loaded).toEqual([1, 1, 1]);
});

for (const alreadyPassed of [false, true]) {
  test(alreadyPassed ? 'Хисор: прежний переход в подземелье не блокируется даже с донесением' : 'Хисор: старый слот без донесения не отправляется в архив', async ({ page }) => {
    await page.addInitScript((passed) => {
      localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
        version: 3, room: 'h_hall', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
        flags: { 'hall:open': 1, hisor_watch_kept: 1, ...(passed ? { p_return_report_sent: 1 } : {}) },
        visited: passed ? ['h_hall', 'h_dungeon'] : ['h_hall'], coins: 47,
      }));
      localStorage.setItem('archive169:pamir_shadow_last', '0');
    }, alreadyPassed);
    await page.goto('/?world=archive169&hd=1');
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
    const result = await page.evaluate(() => {
      const { __dev: d, __loop: loop } = window as unknown as GameWindow;
      loop.stop();
      d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
      d.tp('h_hall', 25, 14);
      d.drive([['right', 56]]);
      const p = d.play()!;
      return { room: p.def.id, done: !!p.save.flags.h_ledger_witnessed, coins: p.save.coins };
    });
    expect(result).toEqual({ room: 'h_dungeon', done: false, coins: 47 });
  });
}
