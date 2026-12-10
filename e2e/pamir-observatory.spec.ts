import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow { __dev: DevApi; __loop: Loop }

test('Карниз купола: два последовательных крюка и безопасная нижняя тропа к Фарходу', async ({ page }) => {
  await page.goto('/?room=p_star&tx=28&ty=8&ab=dash,pogo,wall,swim,light,double,hook&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const p = d.play()!;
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
    step('', 10);
    go('right', () => p.def.id === 'p_star_eaves', 'Выход на карниз');
    const hp = p.hp;
    at(115);
    step('right+up+dash');
    const near = p.player.hookTarget?.x;
    step('right', 5);
    step('right+up+dash');
    go('right', () => p.player.hookTarget?.x === 296, 'Второе кольцо');
    const far = p.player.hookTarget?.x;
    go('right', () => p.player.cx > 420 && p.player.onGround, 'Дальняя полка');
    const high = p.player.bottom === 112;

    go('left', () => p.player.cx < 235, 'Спуск на нижний настил');
    step('', 40);
    at(220);
    jumpTo(179, 192);
    at(139);
    jumpTo(97, 144);
    go('left', () => p.def.id === 'p_star', 'Обратный вход к Фарходу');
    return { near, far, high, safe: p.hp === hp, room: p.def.id };
  });
  expect(result).toEqual({ near: 200, far: 296, high: true, safe: true, room: 'p_star' });
});
