import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test, type Page } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

async function speakToSitora(page: Page): Promise<void> {
  await page.evaluate(() => {
    const { __dev: dev } = window as unknown as GameWindow;
    dev.tp('l_pier', 9, 10);
    dev.drive([['', 25], ['up', 1], ['', 2]]);
  });
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev.play()?.modal);
  for (let n = 0; n < 20; n++) {
    const open = await page.evaluate(() => {
      const dev = (window as unknown as GameWindow).__dev;
      dev.drive([['confirm', 1], ['', 12], ['confirm', 1], ['', 20]]);
      return !!dev.play()?.modal;
    });
    if (!open) return;
  }
  throw new Error('Разговор с Ситорой не завершился');
}

test('Пристань: смена течений, вдох в воздушных карманах и возврат с аварийной полки', async ({ page }) => {
  await beginArchiveSlot(page, '/?world=archive169&room=l_pier_caissons&ab=swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  await page.evaluate(() => {
    const w = window as unknown as GameWindow;
    w.__loop.stop();
  });
  await speakToSitora(page);
  expect(await page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.save.flags['q:flood_record'])).toBe(1);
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
    until('down', () => hero.cy >= 162, 'подход к первому затвору');
    along('right', 236, 162);
    breathe('ниша первого затвора', 236);
    dev.drive([['right+attack', 1], ['', 24]]);
    const firstLatch = play.save.flags.lake_caisson_latch;
    const stoppedCurrent = play.current(300, 155);
    along('left', 0, 163, 'l_pier_spillway');
    along('left', 424, 155);
    const eastAir = breathe('восточная ниша галереи', 425);
    until('down', () => hero.cy >= 155, 'выход из восточной ниши');
    along('left', 255, 155);
    const westCurrent = play.current(hero.cx, hero.cy);
    along('left', 74, 155);
    const westAir = breathe('ниша над шахтой', 74);
    dev.drive([['up+attack', 1], ['', 24]]);
    const secondLatch = play.save.flags.lake_spillway_latch;
    until('down', () => play.def.id === 'l_pier_settling_basin', 'шахта отстойника');
    until('down', () => hero.cy >= 160, 'нижний ход отстойника');
    along('right', 164, 160);
    const basinAir = breathe('карман перед перегородкой', 164);
    until('down', () => hero.cy >= 160, 'вода под перегородкой');
    along('right', 370, 160);
    breathe('воздух у аварийной полки', 382);
    const beforeShelf = dev.state();
    const shelf = dev.drive([['jump+right', 37], ['', 12]]).at(-1);
    const reward = !!play.save.flags['qi:flood_record'];

    along('left', 376, 207);
    until('down', () => hero.cy >= 208, 'нижний поток отстойника');
    along('left', 168, 208);
    breathe('обратный вдох перед шахтой', 168);
    until('down', () => hero.cy >= 150, 'подход к обратной шахте');
    along('left', 74, 150);
    until('up', () => play.def.id === 'l_pier_spillway', 'возвращение в галерею');
    until('down', () => hero.body.vy >= 0 && hero.cy >= 211, 'нижний ярус обратного потока');
    along('right', 240, 214);
    const eastCurrent = play.current(hero.cx, hero.cy);
    const returnPos = dev.state();
    along('right', 0, 214, 'l_pier_caissons');
    return { hp, fullAir, eastAir, westAir, basinAir, westCurrent, eastCurrent, returnPos, reward, firstLatch, secondLatch, stoppedCurrent, beforeShelf, shelf, back: dev.state() };
  });

  for (const air of [result.eastAir, result.westAir, result.basinAir]) {
    expect(air[0]).toBeLessThan(result.fullAir);
    expect(air[1]).toBe(result.fullAir);
  }
  expect(result.westCurrent).toBeLessThan(0);
  expect(result.eastCurrent, JSON.stringify(result)).toBeGreaterThan(0);
  expect(result.firstLatch).toBe(1);
  expect(result.secondLatch).toBe(1);
  expect(result.stoppedCurrent).toBe(0);
  expect(result.reward, JSON.stringify([result.beforeShelf, result.shelf])).toBe(true);
  expect(result.back.room).toBe('l_pier_caissons');
  expect(result.back.hp).toBe(result.hp);
  const before = await page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.save.coins);
  await speakToSitora(page);
  const completed = await page.evaluate(() => {
    const p = (window as unknown as GameWindow).__dev.play()!;
    return { flags: p.save.flags, coins: p.save.coins, stored: JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}') };
  });
  expect(completed.flags['q:flood_record']).toBe(2);
  expect(completed.flags.lake_names_restored).toBe(1);
  expect(completed.coins - before).toBe(60);
  expect(completed.stored.flags.lake_names_restored).toBe(1);
  await speakToSitora(page);
  expect(await page.evaluate(() => (window as unknown as GameWindow).__dev.play()!.save.coins)).toBe(completed.coins);
  const consequence = await page.evaluate(() => {
    const dev = (window as unknown as GameWindow).__dev;
    dev.flag('boss:nahang');
    dev.tp('l_tunnel', 4, 3);
    dev.drive([['', 8]]);
    return dev.play()!.toast?.text;
  });
  expect(consequence).toContain('Спасибо за журнал');
  await expectArchiveIsolation(page);
});


test('Решётка журнала требует оба засова, открытые затворы сохраняют остановленные потоки', async ({ page }) => {
  await page.goto('/?world=archive169&room=l_pier_settling_basin&ab=swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const closed = () => dev.play()!.map.solidRect(26 * 16, 4 * 16, 8, 8);
    const before = closed();
    dev.flag('lake_caisson_latch');
    dev.drive([['', 30]]);
    const one = closed();
    dev.flag('lake_spillway_latch');
    dev.drive([['', 30]]);
    const both = closed();
    dev.tp('l_pier_caissons', 14, 5);
    dev.drive([['', 8]]);
    const caissons = dev.play()!.current(300, 155);
    dev.tp('l_pier_spillway', 4, 5);
    dev.drive([['', 8]]);
    const spillway = dev.play()!.current(240, 155);
    return { before, one, both, caissons, spillway };
  });
  expect(result).toEqual({ before: true, one: true, both: false, caissons: 0, spillway: 0 });
});
