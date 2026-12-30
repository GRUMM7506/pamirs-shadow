import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

test('Кессоны: вдохнуть в нише, забрать награду и вернуться по обратному течению', async ({ page }) => {
  await page.goto('/?world=archive169&room=l_wreck&ab=swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const play = dev.play()!;
    const hero = play.player;
    const until = (input: string | (() => string), done: () => boolean) => {
      for (let n = 0; n < 550 && !done(); n++) dev.drive([[typeof input === 'string' ? input : input(), 1]]);
      if (!done()) throw new Error(`Не удалось проплыть: ${JSON.stringify(dev.state())}`);
    };
    const along = (direction: 'left' | 'right', x: number, depth: number) =>
      until(
        () => direction + (hero.cy < depth - 2 ? '+down' : hero.cy > depth + 2 ? '+up' : ''),
        () => direction === 'right' ? hero.cx >= x : hero.cx <= x,
      );

    dev.tp('l_wreck', 7, 14);
    const hp = play.hp;
    const fullAir = hero.air;
    until('down', () => play.def.id === 'l_pier_caissons');
    until('down', () => hero.cy >= 162);
    along('right', 244, 162);
    const airBefore = hero.air;
    const outgoing = play.current(hero.cx, hero.cy);
    until('up', () => hero.air >= fullAir);
    const airAfter = hero.air;
    until('down', () => hero.cy >= 162);
    along('right', 599, 162);
    until('up', () => hero.air >= fullAir);
    until('down', () => hero.cy >= 162);
    along('right', 864, 162);
    until('down', () => play.save.collected.includes('coins:l_pier_caissons:54,12'));
    const reward = play.save.collected.includes('coins:l_pier_caissons:54,12');
    until('up', () => hero.cy <= 185);
    along('left', 790, 183);
    const returning = play.current(hero.cx, hero.cy);
    along('left', 605, 183);
    until('up', () => hero.air >= fullAir);
    until('down', () => hero.cy >= 183);
    along('left', 124, 183);
    until('up', () => play.def.id === 'l_wreck');
    return { hp, fullAir, airBefore, airAfter, outgoing, returning, reward, back: dev.state() };
  });

  expect(result.airBefore).toBeLessThan(result.fullAir);
  expect(result.airAfter).toBe(result.fullAir);
  expect(result.outgoing).toBeGreaterThan(0);
  expect(result.returning).toBeLessThan(0);
  expect(result.reward).toBe(true);
  expect(result.back.room).toBe('l_wreck');
  expect(result.back.hp).toBe(result.hp);
});
