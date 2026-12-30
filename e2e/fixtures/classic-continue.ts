import {expect,type Page} from '@playwright/test';
import type { Game } from '../../src/game/game';
import type { Title } from '../../src/ui/title';
import type { DevApi } from '../../src/dev';
import type { Loop } from '../../src/engine/loop';
interface GameWindow { __dev: DevApi; __loop: Loop; __game: Game }
// A direct room query is a disposable preview and intentionally cannot persist.
// Resume the selected non-Expedition slot through the actual title and Continue.
export async function continueClassic(page: Page, world: 'classic' | 'archive169' = 'classic') {
  await page.goto(`/?world=${world}&hd=1`);
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__loop);
  const ready = await page.evaluate(() => {
    const { __dev: d, __loop: loop, __game: g } = window as unknown as GameWindow;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30]]);
    if ((g.scene as Title).page === 'news') d.drive([['back', 1], ['', 10]]);
    const item = (g.scene as Title).mainItems()[0];
    d.drive([['confirm', 1], ['', 90]]);
    return item;
  });
  expect(ready).toBe('Продолжить');
  // Loading room art may finish between ticks in the production bundle.
  await page.waitForFunction(() => {
    const { __dev: d, __game: game } = window as unknown as GameWindow;
    if (!d.play()) game.update();
    return !!d.play();
  });
  const selected = await page.evaluate(() => {
    const p = (window as unknown as GameWindow).__dev.play()!;
    return { slot: p.slot, disposable: p.disposablePreview };
  });
  expect(selected).toEqual({ slot: 0, disposable: false });
}

