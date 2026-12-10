import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

test('Пристань: смена течений, вдох в воздушных карманах и возврат с аварийной полки', async ({ page }) => {
  await page.goto('/?room=l_pier_caissons&ab=swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const play = dev.play()!;
    const hero = play.player;
    const until = (input: string | (() => string), done: () => boolean, leg: string) => {
      for (let n = 0; n < 550 && !done(); n++) dev.drive([[typeof input === 'string' ? input : input(), 1]]);
      if (!done()) throw new Error(`Не удалось проплыть (${leg}): ${JSON.stringify(dev.state())}`);
    };
    const along = (direction: 'left' | 'right', x: number, depth: number, to?: string) =>
      until(
        () => direction + (hero.cy < depth - 2 ? '+down' : hero.cy > depth + 2 ? '+up' : ''),
        () => to ? play.def.id === to : (direction === 'right' ? hero.cx >= x : hero.cx <= x),
        to ?? `${direction} к ${x} на глубине ${depth}`,
      );

    dev.tp('l_pier_caissons', 5, 9);
    const hp = play.hp;
    const fullAir = hero.air;
    const breathe = (leg: string, x: number) => {
      const before = hero.air;
      until(
        () => 'up' + (hero.cx < x - 5 ? '+right' : hero.cx > x + 5 ? '+left' : ''),
        () => hero.air >= fullAir,
        leg,
      );
      return [before, hero.air];
    };
    along('left', 0, 163, 'l_pier_spillway');
    along('left', 424, 155);
    const eastAir = breathe('восточная ниша галереи', 425);
    until('down', () => hero.cy >= 155, 'выход из восточной ниши');
    along('left', 255, 155);
    const westCurrent = play.current(hero.cx, hero.cy);
    along('left', 74, 155);
    const westAir = breathe('ниша над шахтой', 74);
    until('down', () => play.def.id === 'l_pier_settling_basin', 'шахта отстойника');
    until('down', () => hero.cy >= 160, 'нижний ход отстойника');
    along('right', 164, 160);
    const basinAir = breathe('карман перед перегородкой', 164);
    until('down', () => hero.cy >= 160, 'вода под перегородкой');
    along('right', 370, 160);
    breathe('воздух у аварийной полки', 382);
    const beforeShelf = dev.state();
    const shelf = dev.drive([['jump+right', 37], ['', 12]]).at(-1);
    const reward = play.save.collected.includes('coins:l_pier_settling_basin:27,6');

    along('left', 376, 207);
    until('down', () => hero.cy >= 208, 'нижний поток отстойника');
    along('left', 168, 208);
    breathe('обратный вдох перед шахтой', 168);
    until('down', () => hero.cy >= 150, 'подход к обратной шахте');
    along('left', 74, 150);
    until('up', () => play.def.id === 'l_pier_spillway', 'возвращение в галерею');
    along('right', 240, 214);
    const eastCurrent = play.current(hero.cx, hero.cy);
    along('right', 0, 214, 'l_pier_caissons');
    return { hp, fullAir, eastAir, westAir, basinAir, westCurrent, eastCurrent, reward, beforeShelf, shelf, back: dev.state() };
  });

  for (const air of [result.eastAir, result.westAir, result.basinAir]) {
    expect(air[0]).toBeLessThan(result.fullAir);
    expect(air[1]).toBe(result.fullAir);
  }
  expect(result.westCurrent).toBeLessThan(0);
  expect(result.eastCurrent).toBeGreaterThan(0);
  expect(result.reward, JSON.stringify([result.beforeShelf, result.shelf])).toBe(true);
  expect(result.back.room).toBe('l_pier_caissons');
  expect(result.back.hp).toBe(result.hp);
});
