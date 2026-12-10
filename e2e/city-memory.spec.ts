import { expect, test } from '@playwright/test';

interface GameWindow {
  __dev: {
    tp(id: string, x: number, y: number): void;
    drive(steps: [string, number][]): unknown;
  };
  __loop: { stop(): void };
  __game: { scene: { toast: { text: string } | null; save: { bosses: string[] }; player: { body: { x: number } } } };
}

test('память вывески появляется на выходе после победы над Змеем', async ({ page }) => {
  await page.goto('/?room=c_boss&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __game: game, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    dev.tp('c_boss', 7, 14);
    dev.drive([['', 15]]);
    const before = game.scene.toast?.text ?? '';
    game.scene.save.bosses.push('serpent'); // повторный вход с сохранением после первой победы
    dev.tp('c_boss', 13, 14);
    dev.drive([['', 12]]);
    const outside = game.scene.toast?.text ?? '';
    dev.drive([['left', 32]]);
    return { before, outside, after: game.scene.toast?.text ?? '', x: game.scene.player.body.x };
  });
  expect(result.before).not.toContain('Манижа');
  expect(result.outside).not.toContain('Манижа');
  expect(result.x).toBeLessThan(11 * 16);
  expect(result.after).toContain('На стекле проступает имя: Манижа');
});
