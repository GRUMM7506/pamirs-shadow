import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Обвал: мокрый карман не засчитывает опору, из него можно выплыть и проверить сухой край', async ({ page }) => {
  await page.goto('/?world=archive169&room=k_trail_fault&tx=12&ty=14&ab=swim,light&hd=1');
  await page.waitForFunction(() => (window as unknown as GameWindow).__dev?.play());
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    // Только начальное поручение и предыдущая прочитанная метка. Дальше — физика и ввод.
    p.save.flags['q:fann_trail'] = 1;
    p.save.flags.k_trail_chalk = 1;
    const initialHp = p.hp;
    let stayedInRoom = true;
    let safe = true;
    const step = (keys: string, n = 1) => {
      for (const frame of d.drive([[keys, n]])) {
        stayedInRoom &&= frame.room === 'k_trail_fault';
        safe &&= frame.hp === initialHp && frame.state !== 'dead' && frame.state !== 'hurt';
      }
    };
    const status = () => ({
      rim: p.save.flags.k_trail_rim ?? 0,
      closed: p.map.solidRect(14 * 16, 15 * 16, 8, 8),
      water: p.player.inWater,
      feet: p.player.bottom,
    });
    const until = (keys: string, done: () => boolean, label: string, limit = 150) => {
      for (let n = 0; n < limit && !done(); n++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify({ ...d.state(), ...status() }));
    };

    step('', 10);
    step('light', 8);
    const surveyed = { ...status(), text: p.toast?.text };
    // Ошибочный выбор: перепрыгнуть мокрую стенку и опуститься на дно кармана.
    step('left+jump', 25);
    step('', 30);
    step('down', 15);
    const wet = { ...status(), text: p.toast?.text };
    step('up', 15);
    step('up+right+jump', 25);
    step('right', 25);
    step('', 10);
    const escaped = status();
    // После возврата не освещаем заново: разведка ещё действует в этой комнате.
    until('right', () => p.player.cx >= 285, 'сухая полка');
    step('', 8);
    const dry = {
      ...status(), grounded: p.player.onGround,
      bothFeet: p.player.x >= 17 * 16 && p.player.x + p.player.body.w <= 19 * 16,
    };
    until('', () => !p.map.solidRect(14 * 16, 15 * 16, 8, 8), 'люк после проверки');
    return { initialHp, surveyed, wet, escaped, dry, opened: !status().closed, stayedInRoom, safe, hp: p.hp };
  });
  expect(result.surveyed).toMatchObject({ rim: 0, closed: true, water: false, text: expect.stringContaining('мокрую трещину') });
  expect(result.wet).toEqual({ rim: 0, closed: true, water: true, feet: 256, text: expect.stringContaining('Мокрая грань уходит в воду') });
  expect(result.escaped).toEqual({ rim: 0, closed: true, water: false, feet: 240 });
  expect(result.dry).toMatchObject({ rim: 1, water: false, feet: 240, grounded: true, bothFeet: true });
  expect(result.opened).toBe(true);
  expect(result.stayedInRoom).toBe(true);
  expect(result.safe).toBe(true);
  expect(result.hp).toBe(result.initialHp);
});

test('Эхо: исчерпанный свет восстанавливается ударом кристалла, неверный ответ оставляет обратный путь', async ({ page }) => {
  await page.goto('/?world=archive169&room=k_fann_echo&tx=15&ty=14&ab=light,double&hd=1');
  await page.waitForFunction(() => (window as unknown as GameWindow).__dev?.play());
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
    // Начальный запас слишком мал для одного ответа. После этого свет нигде не подставляется.
    p.light = 0.08;
    const initialHp = p.hp;
    const dial = p.ents.find((e) => 'selected' in e && 'charge' in e) as unknown as { selected: number; charge: number; answered: boolean };
    let safe = true;
    const step = (keys: string, n = 1) => {
      for (const frame of d.drive([[keys, n]])) safe &&= frame.hp === initialHp && frame.state !== 'dead' && frame.state !== 'hurt';
    };
    const until = (keys: string, done: () => boolean, label: string, limit = 250) => {
      for (let n = 0; n < limit && !done(); n++) step(keys);
      if (!done()) throw new Error(label + ': ' + JSON.stringify({ ...d.state(), feet: p.player.bottom, light: p.light }));
    };
    const at = (x: number) => {
      const right = p.player.cx < x;
      until(right ? 'right' : 'left', () => right ? p.player.cx >= x : p.player.cx <= x, 'x=' + x);
      step('', 7);
    };
    const jumpTo = (x: number, feet: number) => {
      step('', 5);
      for (let n = 0; n < 65; n++) {
        const aim = Math.abs(p.player.cx - x) > 5 ? p.player.cx < x ? 'right' : 'left' : '';
        step(n < 25 ? aim ? aim + '+jump' : 'jump' : aim);
        if (n > 13 && p.player.onGround && p.player.bottom <= feet && Math.abs(p.player.cx - x) < 24) return;
      }
      throw new Error('Обратная полка: ' + JSON.stringify(d.state()));
    };
    const locked = () => p.map.solidRect(26 * 16, 12 * 16, 8, 8);
    const solved = () => !!p.save.flags.fann_echo_addressed;

    step('', 10);
    step('light', 20);
    const partial = dial.charge;
    step('light', 25);
    const depleted = { light: p.light, answered: dial.answered, solved: solved(), closed: locked() };
    at(126);
    const beforeHit = p.light;
    step('attack');
    step('', 20);
    const afterHit = p.light;
    at(245);
    step('light', 42);
    const retry = { charge: dial.charge, answered: dial.answered, selected: dial.selected, text: p.toast?.text, solved: solved(), closed: locked() };
    step('', 5);

    // Ответ остаётся неверным; возврат проверяется настоящими прыжками по настилам.
    at(88);
    jumpTo(88, 192);
    jumpTo(88, 144);
    jumpTo(128, 96);
    jumpTo(168, 48);
    at(240);
    until('jump', () => p.def.id === 'k_fann_gallery', 'возврат из нерешённого эха', 90);
    return { partial, depleted, beforeHit, afterHit, retry, room: p.def.id, solvedAfterReturn: solved(), hp: p.hp, initialHp, safe };
  });
  expect(result.partial).toBeGreaterThan(0);
  expect(result.partial).toBeLessThan(38);
  expect(result.depleted).toEqual({ light: 0, answered: false, solved: false, closed: true });
  expect(result.beforeHit).toBe(0);
  expect(result.afterHit).toBeGreaterThanOrEqual(1);
  expect(result.retry).toEqual({ charge: 38, answered: true, selected: 0, text: expect.stringContaining('На тропе по-прежнему темно'), solved: false, closed: true });
  expect(result.room).toBe('k_fann_gallery');
  expect(result.solvedAfterReturn).toBe(false);
  expect(result.safe).toBe(true);
  expect(result.hp).toBe(result.initialHp);
});
