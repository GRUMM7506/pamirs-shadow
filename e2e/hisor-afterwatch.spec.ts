import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }
const endings = {
  duty: ['на смену', 'Один огонь'],
  defer: ['створка всё ещё закрыта', 'закрыл ставню'],
  dawn: ['Кто захочет услышать', 'два окна'],
} as const;

for (const ending of ['duty', 'defer', 'dawn'] as const) {
  test('Хисор: игровой эпилог сохраняет исход ' + ending, async ({ page }) => {
    await page.addInitScript((end) => {
      if (!localStorage.getItem('archive169:pamir_shadow_slot_0')) localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
        version: 3, room: 'h_throne', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
        flags: { 'boss:shadow': 1, h_hatch: 1, ['ending:' + end]: 1, cleared: 1 }, bosses: ['shadow'], ending: end, coins: 62,
      }));
      localStorage.setItem('archive169:pamir_shadow_last', '0');
    }, ending);
    await page.goto('/?world=archive169&hd=1');
    await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
    const story = await page.evaluate(() => {
      const { __dev: d, __loop: loop } = window as unknown as GameWindow;
      loop.stop();
      const step = (keys: string, n = 1) => d.drive([[keys, n]]);
      d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
      const p = d.play()!;
      const go = (keys: string, cond: () => boolean, label: string, limit = 230) => {
        for (let i = 0; i < limit && !cond(); i++) step(keys);
        if (!cond()) throw Error(label + ': ' + JSON.stringify({ ...d.state(), toast: p.toast?.text }));
      };
      const at = (x: number) => {
        const left = p.player.cx > x;
        go(left ? 'left' : 'right', () => left ? p.player.cx <= x : p.player.cx >= x, 'x=' + x);
        step('', 8);
      };
      const aim = (x: number) => {
        for (let i = 0; i < 60 && Math.abs(p.player.cx - x) > 6; i++) step(p.player.cx < x ? 'right' : 'left');
      };
      const jump = () => { step('jump', 14); step('', 2); step('jump', 24); step('', 10); };
      const initialRoom = p.def.id;
      d.tp('h_throne', 14, 14);
      for (let i = 0; i < 12 && p.def.id === 'h_throne'; i++) jump();
      if (p.def.id !== 'h_gate') throw Error('Не достигнут люк: ' + JSON.stringify(d.state()));
      // The bottom and top props are physically separated; the upper frame cannot complete first.
      const closeModal = () => {
        for (let i = 0; i < 16 && p.modal; i++) { step('', 12); step('confirm'); }
      };
      // Spawn from the bottom seam loses momentum; settle on the lower east bank of the hatch.
      const seam = d.state();
      at(313);
      step('', 30);
      aim(313);
      const table = d.state();
      step('up');
      const request = (p.modal as { script?: { text: string }[] } | null)?.script?.[0]?.text ?? '';
      if (!request) throw Error('Нет записки у стола: '+JSON.stringify({seam, table, ep: p.ents.filter(e => 'frame' in e).map(e=>[e.x,e.y]), toast:p.toast?.text}));
      const beforeConfirmation = !p.save.flags.h_afterwatch_cloth;
      closeModal();
      const cloth = p.save.flags.h_afterwatch_cloth;
      // Climb the real galleries. The same drop-through works if a double jump overshoots.
      for (let attempt = 0; attempt < 6 && !(p.player.onGround && p.player.bottom === 144); attempt++) {
        if (p.player.bottom < 144 && p.player.onGround) {
          step('down+jump');
          step('', 25);
        } else {
          step('', 3);
          for (let i = 0; i < 58; i++) {
            const axis = Math.abs(p.player.cx - 234) > 6 ? (p.player.cx < 234 ? 'right' : 'left') : '';
            const hold = i < 14 || (i >= 16 && i < 39);
            step([axis, hold ? 'jump' : ''].filter(Boolean).join('+'));
            if (i > 20 && p.player.onGround) break;
          }
        }
      }
      if (p.def.id !== 'h_gate' || p.player.bottom !== 144) throw Error('Не достигнута рама: ' + JSON.stringify(d.state()));
      aim(232);
      step('up');
      const view = (p.modal as { script?: { text: string }[] } | null)?.script?.[0]?.text ?? '';
      if (!view) throw Error('Нет ответа у рамы: '+JSON.stringify({state:d.state(),toast:p.toast?.text}));
      closeModal();
      return { initialRoom, request, beforeConfirmation, cloth, view, done: p.save.flags.h_afterwatch_posted, ending: p.save.ending, coins: p.save.coins };
    });
    expect(story).toEqual({
      initialRoom: 'h_throne', request: expect.stringContaining(endings[ending][0]), beforeConfirmation: true,
      cloth: 1, view: expect.stringContaining(endings[ending][1]), done: 1, ending, coins: 62,
    });
    const restored = await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0')!);
      return [s.ending, s.flags.h_afterwatch_cloth, s.flags.h_afterwatch_posted, s.flags['ending:' + s.ending]];
    });
    expect(restored).toEqual([ending, 1, 1, 1]);
  });
}

test('До выбора и после старого финала игровой эпилог не подменяет мир', async ({ page }) => {
  await page.goto('/?world=archive169&room=h_gate&ab=light&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const count = () => p.ents.filter((e) => 'frame' in e && (e.x === 304 || e.x === 224)).length;
    const before = count();
    p.save.flags['boss:shadow'] = 1;
    d.tp('h_gate', 19, 14);
    const noChoice = count();
    p.save.ending = 'true';
    d.tp('h_gate', 19, 14);
    return [before, noChoice, count(), p.save.ending];
  });
  expect(result).toEqual([0, 0, 0, 'true']);
});
