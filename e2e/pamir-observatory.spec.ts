import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Обсерватория: два крюка, затишье, сигнальный огонь и безопасный возврат', async ({ page }) => {
  await beginArchiveSlot(page, '/?world=archive169&room=p_star&tx=22&ty=8&ab=dash,pogo,wall,swim,light,double,hook&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(async () => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    const coins = p.save.coins;
    const flag = (key: string) => p.save.flags[key] ?? 0;
    const quest = 'q:observatory', shutter = 'p_observatory_shutter', beacon = 'p_observatory_beacon';
    const step = (keys: string, n = 1) => d.drive([[keys, n]]);
    const go = (keys: string, ok: () => boolean, label: string, n = 250) => {
      for (let i = 0; i < n && !ok(); i++) step(keys);
      if (!ok()) throw new Error(label + ': ' + JSON.stringify({ ...d.state(), cx: p.player.cx, feet: p.player.bottom }));
    };
    const at = (x: number) => {
      const right = p.player.cx < x;
      go(right ? 'right' : 'left', () => right ? p.player.cx >= x : p.player.cx <= x, 'x=' + x);
      step('', 7);
    };
    const jumpTo = (x: number, feet: number) => {
      step('', 6);
      for (let i = 0; i < 70; i++) {
        const aim = Math.abs(p.player.cx - x) > 6 ? (p.player.cx < x ? 'right' : 'left') : '';
        step(i < 28 ? (aim ? aim + '+jump' : 'jump') : aim);
        if (i > 13 && p.player.onGround && p.player.bottom <= feet && Math.abs(p.player.cx - x) < 26) return;
      }
      throw new Error('Полка: ' + JSON.stringify({ ...d.state(), cx: p.player.cx, feet: p.player.bottom }));
    };
    const talk = async () => {
      step('', 8);
      step('up');
      for (let i = 0; i < 12 && !p.modal; i++) await new Promise((resolve) => setTimeout(resolve, 20));
      if (!p.modal) throw new Error('Фарход не заговорил');
      for (let i = 0; i < 40 && p.modal; i++) d.drive([['', 12], ['confirm', 1]]);
      step('', 7);
      if (p.modal) throw new Error('Диалог не закрылся');
    };
    await talk();
    const accepted = flag(quest);
    const hp = p.hp;
    go('right', () => p.def.id === 'p_star_eaves', 'Выход на карниз');
    at(115);
    step('right+up+dash');
    const near = p.player.hookTarget?.x;
    step('right', 5);
    step('right+up+dash');
    go('right', () => p.player.hookTarget?.x === 296, 'Второе кольцо');
    const far = p.player.hookTarget?.x;
    go('right', () => p.player.cx > 420 && p.player.onGround, 'Дальняя полка');
    const high = p.player.bottom === 112;

    go('right', () => p.def.id === 'p_star_shutter', 'Вход в галерею');
    at(220);
    step('down+jump');
    step('', 14);
    at(280);
    const gust = () => 0.75 + 0.25 * Math.sin(p.time * 0.02);
    go('', () => gust() > 0.9, 'Подождать сильного ветра');
    step('up');
    const denied = !flag(shutter) && !!p.toast?.text.includes('Ветер держит');
    const closed = p.map.solidRect(28 * 16, 10 * 16, 6, 6);
    go('', () => gust() < 0.59, 'Подождать затишья');
    step('up');
    if (!flag(shutter)) throw new Error('Ставня не открылась: ' + p.toast?.text);
    go('right', () => p.def.id === 'p_star_beacon', 'Вход к фонарю');
    at(151);
    jumpTo(184, 176);
    jumpTo(247, 144);
    jumpTo(344, 112);
    at(410);
    step('light', 19);
    step('', 4);
    step('light', 19);
    const interrupted = !flag(beacon);
    step('light', 35);
    if (!flag(beacon)) throw new Error('Не зажёгся фонарь: ' + JSON.stringify(d.state()));
    go('left', () => p.def.id === 'p_star_shutter', 'Выход от фонаря');

    at(250);
    jumpTo(201, 160);
    jumpTo(136, 128);
    jumpTo(70, 112);
    go('left', () => p.def.id === 'p_star_eaves', 'Назад на карниз');
    go('left', () => p.player.cx < 235, 'Спуск на нижний настил');
    step('', 40);
    at(220);
    jumpTo(179, 192);
    at(139);
    jumpTo(97, 144);
    go('left', () => p.def.id === 'p_star', 'Обратный вход к Фарходу');
    at(360);
    await talk();
    const done = flag(quest);
    const reward = p.save.coins - coins;
    const saved = JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}').flags;
    return { accepted, near, far, high, denied, closed, interrupted, safe: p.hp === hp, done, reward,
      saved: [saved?.[quest], saved?.[shutter], saved?.[beacon]], room: p.def.id };
  });
  expect(result).toEqual({ accepted: 1, near: 200, far: 296, high: true, denied: true, closed: true, interrupted: true, safe: true, done: 2, reward: 60, saved: [2, 1, 1], room: 'p_star' });

  await page.evaluate(() => localStorage.setItem('archive169:pamir_shadow_last', '0'));
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const restored = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const f = p.save.flags;
    d.tp('p_star_shutter', 26, 11);
    d.drive([['', 25]]);
    return { room: p.def.id, coins: p.save.coins, quest: f['q:observatory'], lamp: f.p_observatory_beacon,
      open: !p.map.solidRect(28 * 16, 10 * 16, 6, 6) };
  });
  expect(restored).toEqual({ room: 'p_star_shutter', coins: 60, quest: 2, lamp: 1, open: true });
  await expectArchiveIsolation(page);
});


test('Старый слот открывает обсерваторию без сброса фресок и прогресса Памира', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('archive169:pamir_shadow_slot_0', JSON.stringify({
      version: 3, room: 'p_star', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
      coins: 31, bosses: ['leopard'], frescoes: ['pamir_star'], flags: { 'boss:leopard': 1, pamir_relief_done: 1 },
    }));
    localStorage.setItem('archive169:pamir_shadow_last', '0');
  });
  await page.goto('/?world=archive169&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    return { room: p.def.id, coins: p.save.coins, murals: p.save.frescoes, rescue: p.save.flags.pamir_relief_done,
      leopard: p.save.flags['boss:leopard'], quest: p.save.flags['q:observatory'] ?? 0 };
  });
  expect(result).toEqual({ room: 'p_star', coins: 31, murals: ['pamir_star'], rescue: 1, leopard: 1, quest: 0 });
});
