import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Памир: подцепить страховку, вытянуть дозорного, прочесть записку, известить Хисор и открыть Пик', async ({ page }) => {
  await page.goto('/?world=archive169&room=p_shrine&ab=dash,pogo,wall,swim,light,double,hook&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const route = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const until = (keys: string, cond: () => boolean, label: string, limit = 280) => {
      for (let i = 0; i < limit && !cond(); i++) step(keys);
      if (!cond()) throw new Error(label + ': ' + JSON.stringify(d.state()));
    };
    const enter = (keys: string, room: string) => until(keys, () => p.def.id === room, room);
    const at = (x: number) => {
      const dir = p.player.x < x ? 'right' : 'left';
      until(dir, () => dir === 'right' ? p.player.x >= x : p.player.x <= x, 'x=' + x);
      step('', 9);
    };
    const jump = () => { step('jump', 43); step('', 6); };
    d.tp('p_shrine', 27, 14);
    enter('right', 'p_relief_ledge');
    at(188);
    jump();
    at(231);
    jump();
    const withoutHook = !!p.save.flags.pamir_rope_set;
    step('up+dash');
    step('', 28);
    const rope = p.save.flags.pamir_rope_set;
    for (let n = 0; n < 8 && p.def.id === 'p_relief_ledge'; n++) { at(250); jump(); }
    const station = p.def.id;
    at(146);
    step('up');
    step('', 25);
    const premature = !!p.save.flags.pamir_relief_done;
    step('', 76);
    const rescue = p.save.flags.pamir_relief_done;
    enter('right', 'p_return_vane');
    // From the first shelf, the red ring works only when approached by hook.
    at(138);
    jump();
    const beforeHook = !p.save.flags.p_return_vane_raised;
    step('up+right+dash');
    const aim = p.player.hookTarget?.x;
    step('', 22);
    const raised = p.save.flags.p_return_vane_raised;
    if (!raised) throw new Error('Не поднято полотно: ' + JSON.stringify({ ...d.state(), aim }));
    at(226);
    step('up+right+dash');
    step('', 16);
    until('right', () => p.player.cx >= 383, 'оконце');
    step('', 25);
    step('up');
    if (!p.modal) throw new Error('Нет ответа Хисора: ' + JSON.stringify(d.state()));
    const beforeReply = !p.save.flags.p_return_report_sent;
    for (let i = 0; i < 18 && p.modal; i++) { step('', 12); step('confirm'); }
    const sent = p.save.flags.p_return_report_sent;
    // The lower passage is an intentional safe route back from the window.
    enter('left', 'p_relief_winch');
    enter('left', 'p_relief_shelter');
    at(236);
    const reply = p.toast?.text;
    step('up');
    const note = !!p.modal;
    p.modal = null;
    enter('left', 'p_bridge');
    const open = !p.map.solidRect(14 * 16, 0, 8, 8);
    at(432);
    const ledgeHp = p.hp;
    step('up+left+dash');
    const eastRope = p.player.hookTarget?.x;
    step('', 16);
    const safe = p.hp === ledgeHp;
    localStorage.setItem('archive169:pamir_shadow_last', '0');
    return { withoutHook, rope, station, premature, rescue, reply, note, open, eastRope, safe, beforeHook, aim, raised, beforeReply, sent };
  });
  expect(route).toMatchObject({
    withoutHook: false, rope: 1, station: 'p_relief_winch', premature: false, rescue: 1,
    beforeHook: true, aim: 216, raised: 1, beforeReply: true, sent: 1,
    reply: expect.stringContaining('снимает рукавицы'), note: true, open: true, eastRope: 376, safe: true,
  });

  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const loaded = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    d.tp('p_bridge', 14, 3);
    d.drive([['', 20], ['jump', 55], ['', 20], ['jump', 55]]);
    return { rope: p.save.flags.pamir_rope_set, rescue: p.save.flags.pamir_relief_done, sent: p.save.flags.p_return_report_sent, room: p.def.id };
  });
  expect(loaded).toEqual({ rope: 1, rescue: 1, sent: 1, room: 'p_peak' });
});

test('Слот после победы над Барсом не требует повторной спасательной главы', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'p_camp', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
      coins: 73, flags: { 'boss:leopard': 1 }, bosses: ['leopard'],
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
    d.tp('p_bridge', 14, 3);
    const open = !p.map.solidRect(14 * 16, 0, 8, 8);
    return { open, anchors: p.anchors().length, coins: p.save.coins, rescue: !!p.save.flags.pamir_relief_done };
  });
  expect(state).toEqual({ open: true, anchors: 3, coins: 73, rescue: false });
});

test('Ненатянутый канат не поднимает салазки и не открывает выход', async ({ page }) => {
  await page.goto('/?world=archive169&room=p_relief_winch&ab=dash,hook&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('p_relief_winch', 9, 14);
    d.drive([['up', 1], ['', 95]]);
    return {
      rescue: !!p.save.flags.pamir_relief_done,
      closed: p.map.solidRect(2 * 16, 12 * 16, 8, 8),
      message: p.toast?.text,
    };
  });
  expect(state).toEqual({ rescue: false, closed: true, message: expect.stringContaining('Канат провис') });
});

test('Старый слот, уже побывавший на Пике, не обязан отправлять донесение', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'p_bridge', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
      coins: 19, flags: { pamir_relief_done: 1 }, visited: ['p_bridge', 'p_peak'],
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
    d.tp('p_bridge', 14, 3);
    d.drive([['', 20], ['jump', 55], ['', 20], ['jump', 55]]);
    return { room: p.def.id, coins: p.save.coins, sent: !!p.save.flags.p_return_report_sent };
  });
  expect(state).toEqual({ room: 'p_peak', coins: 19, sent: false });
});

test('Новый слот: восточный выход закрыт до спасения, Пик закрыт до донесения', async ({ page }) => {
  await page.goto('/?world=archive169&room=p_relief_winch&ab=dash,pogo,wall,swim,light,double,hook&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev?.play());
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    d.tp('p_relief_winch', 25, 14);
    d.drive([['right', 90]]);
    const station = p.def.id;
    p.save.flags.pamir_relief_done = 1;
    d.tp('p_bridge', 14, 3);
    d.drive([['', 20], ['jump', 55], ['', 20], ['jump', 55]]);
    return { station, beforeReply: p.def.id, sent: !!p.save.flags.p_return_report_sent };
  });
  expect(state).toEqual({ station: 'p_relief_winch', beforeReply: 'p_bridge', sent: false });
});
