import { expect, type Page, type TestInfo } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Game } from '../src/game/game';
import type { DialogModal } from '../src/ui/dialog';
import type { Loop } from '../src/engine/loop';

interface Harness { __dev: DevApi; __loop: Loop; __game: Game }

export async function runCityName(page: Page, info: TestInfo): Promise<void> {
  const result = await page.evaluate(() => {
    const { __dev: d, __loop: loop, __game: game } = window as unknown as Harness;
    loop.stop();
    const p = d.play()!;
    const step = (k: string, n = 1) => d.drive([[k, n]]);
    const where = () => ({ room: p.def.id, x: p.player.cx, feet: p.player.bottom });
    const go = (k: string, done: () => boolean, label: string, n = 300) => {
      for (let i = 0; i < n && !done(); i++) step(k);
      if (!done()) throw Error(label + ': ' + JSON.stringify(where()));
    };
    const flag = () => !!p.save.flags.c_manizha_printed;
    p.save.flags['boss:serpent'] = 1;
    p.save.bosses.push('serpent');
    if (!p.save.abilities.includes('dash')) p.save.abilities.push('dash');
    d.tp('c_boss', 44, 14);
    step('', 20); // the achievement toast happens before reaching the sign
    go('right', () => p.player.cx >= 52 * 16, 'подойти к восточной вывеске');
    step('', 10);
    const east = p.toast?.text;
    go('right', () => p.def.id === 'c_underpass', 'выйти на восток');
    d.tp('c_antenna', 24, 5);
    step('', 10);
    const hp = p.hp;
    const launch = () => {
      go('left', () => p.player.cx <= 238, 'до края настила');
    };
    launch();
    step('left+jump', 40);
    if (p.player.bottom < 120) throw Error('после обычного прыжка: ' + JSON.stringify(where()));
    step('up', 10);
    const failed = { x: p.player.cx, feet: p.player.bottom, printed: flag(), hp: p.hp };
    // Safe walk back below the gap. Rejoin the launch from the actual stairs.
    go('right', () => p.player.cx >= 430, 'под ступени');
    step('', 10);
    const upTo = (x: number, feet: number) => {
      step('', 6);
      for (let i = 0; i < 60; i++) {
        const dir = p.player.cx > x + 4 ? 'left' : p.player.cx < x - 4 ? 'right' : '';
        step(i < 26 ? (dir ? dir + '+jump' : 'jump') : dir);
        if (i > 10 && p.player.onGround && p.player.bottom <= feet && Math.abs(p.player.cx - x) < 23) return;
      }
      throw Error('ступень ' + x + ' ' + feet + ': ' + JSON.stringify(where()));
    };
    upTo(426, 192);
    upTo(391, 144);
    upTo(407, 96);
    launch();
    step('left+jump', 5);
    step('left+dash', 11);
    go('left', () => p.player.cx <= 95, 'к станку');
    step('', 10);
    const atPress = where();
    step('up');
    step('', 60);
    game.render(1);
    return { east, failed, hp, atPress, printed: flag() };
  });
  expect(result.east).toContain('Манижа');
  expect(result.failed).toMatchObject({ feet: 240, hp: result.hp, printed: false });
  expect(result.atPress).toMatchObject({ room: 'c_antenna', feet: 96 });
  expect(result.printed).toBe(true);
  await page.screenshot({ path: info.outputPath('city-press.png') });

  const handoff = await page.evaluate(() => {
    const { __dev: d, __game: game } = window as unknown as Harness;
    const p = d.play()!;
    const step = (k: string, n = 1) => d.drive([[k, n]]);
    const at = (x: number, feet: number) => Math.abs(p.player.cx - x) < 14 && p.player.onGround && p.player.bottom <= feet;
    const upTo = (x: number, feet: number) => {
      step('', 6);
      for (let i = 0; i < 65; i++) {
        const dir = p.player.cx > x + 3 ? 'left' : p.player.cx < x - 3 ? 'right' : '';
        step(i < 27 ? (dir ? dir + '+jump' : 'jump') : dir);
        if (i > 9 && at(x, feet)) return;
      }
      throw Error('ступень ' + x + '/' + feet + ' ' + JSON.stringify(d.state()));
    };
    step('right', 154);
    upTo(430, 192);
    upTo(395, 144);
    upTo(410, 96);
    game.render(1);
    return { room: p.def.id, flag: p.save.flags.c_manizha_printed };
  });
  expect(handoff).toEqual({ room: 'c_antenna', flag: 1 });
  await page.screenshot({ path: info.outputPath('city-board.png') });

  const dialog = await page.evaluate(() => {
    const { __dev: d, __game: game } = window as unknown as Harness;
    const p = d.play()!;
    const step = (k: string, n = 1) => d.drive([[k, n]]);
    const go = (k: string, done: () => boolean, label: string, n = 200) => {
      for (let i = 0; i < n && !done(); i++) step(k);
      if (!done()) throw Error(label + ': ' + JSON.stringify({ ...d.state(), feet: p.player.bottom }));
    };
    go('left', () => p.player.cx < 381, 'к проёму справа от балки');
    step('', 8);
    go('jump', () => p.player.bottom < 45, 'подняться выше балки');
    go('left+jump', () => p.player.cx < 344, 'на балку');
    go('left', () => p.player.cx < 242, 'под верхний люк');
    step('', 8);
    step('right', 1);
    go('jump', () => p.def.id === 'v_foot', 'выйти на Подножие', 45);
    go('right', () => p.player.cx >= 321, 'до Насибы');
    step('', 6);
    step('up');
    const script = (p.modal as DialogModal | null)?.script;
    step('', 235);
    game.render(1);
    return { room: p.def.id, first: script?.[0]?.text, oldRoutePrompt: script?.at(-1)?.text };
  });
  expect(dialog).toMatchObject({
    room: 'v_foot', first: expect.stringContaining('Ты вернул ленту'),
    oldRoutePrompt: expect.stringContaining('старой путевой будке'),
  });
  await page.evaluate(() => (window as unknown as Harness).__game.render(1));
  await page.screenshot({ path: info.outputPath('nasiba.png') });
}
