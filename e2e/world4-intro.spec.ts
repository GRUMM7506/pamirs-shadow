import { expect, test } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Title } from '../src/ui/title';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';

type Win = Window & { __game: Game; __loop: Loop };
test('Повтор из меню не записывает слот и не выдаёт умения', async ({ page }) => {
  await page.goto('/?hd=1');
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  const result = await page.evaluate(() => {
    const { __game: g, __loop: l } = window as unknown as Win;
    l.stop();
    const title = g.scene as Title;
    const before = JSON.stringify(localStorage);
    title.mainPick('Вступление');
    for (let i = 0; i < 45; i++) g.update();
    const intro = g.scene?.id;
    for (let i = 0; i < 4450 && g.scene !== title; i++) {
      g.update();
      if (i % 83 === 0) g.render(1);
    }
    return [intro, g.scene === title, JSON.stringify(localStorage) === before];
  });
  expect(result).toEqual(['Prologue', true, true]);
});
test('Новая игра, пропуск касанием и продолжение', async ({ page }) => {
  await page.goto('/?hd=1');
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  await page.evaluate(() => {
    const g = (window as unknown as Win).__game;
    const title = g.scene as Title;
    g.settings.keysAsked = true;
    title.slotSel = 0;
    title.slotPick('Новая игра');
  });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as unknown as Win).__game.scene?.id === 'Prologue');
  await page.waitForFunction(() => !(window as unknown as Win).__game.fading);
  const box = (await page.locator('#game').boundingBox())!;
  await page.touchscreen.tap(box.x + box.width * 0.89, box.y + box.height * 0.95);
  await page.waitForFunction(() => (window as unknown as Win).__game.scene?.id === 'Play');
  expect(
    await page.evaluate(() => {
      const p = (window as unknown as Win).__game.scene as Play;
      return [p.def.id, p.player.cx, p.player.bottom, p.has('light')];
    }),
  ).toEqual(['c_roof', 56, 208, false]);
  await page.reload();
  await page.waitForFunction(() => (window as unknown as Win).__game?.scene?.id === 'Title');
  await page.evaluate(() => ((window as unknown as Win).__game.scene as Title).mainPick('Продолжить'));
  await page.waitForFunction(() => (window as unknown as Win).__game.scene?.id !== 'Title');
  expect(await page.evaluate(() => (window as unknown as Win).__game.scene?.id)).toBe('Play');
});
test.use({ hasTouch: true });
