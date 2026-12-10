import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { LakeEcho } from '../src/game/entities/lake-echo';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
}

test('память озера появляется на пути в руины после Наҳанга и не останавливает игрока', async ({ page }) => {
  await page.goto('/?room=l_tunnel&ab=swim&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const readEcho = () => {
      const play = dev.play()!;
      const echo = play.ents.find((entity): entity is LakeEcho => 'turned' in entity);
      if (!echo) throw new Error('Сцена у отражения отсутствует');
      return { visible: echo.visible(play), turned: echo.turned, toast: play.toast?.text ?? '' };
    };

    dev.tp('l_tunnel', 4, 3);
    dev.drive([['', 8]]);
    const before = readEcho();
    dev.flag('boss:nahang');
    dev.tp('l_tunnel', 22, 5);
    dev.drive([['', 8]]);
    const fromAfar = readEcho();
    dev.tp('l_tunnel', 4, 3);
    dev.drive([['', 8]]);
    const onRoute = readEcho();
    const passed = dev.drive([['left', 48]]).at(-1);
    return { before, fromAfar, onRoute, passed };
  });

  expect(result.before.visible).toBe(false);
  expect(result.before.turned).toBe(false);
  expect(result.before.toast).not.toContain('Наше окно');
  expect(result.fromAfar.visible).toBe(true);
  expect(result.fromAfar.turned).toBe(false);
  expect(result.onRoute.turned).toBe(true);
  expect(result.onRoute.toast).toContain('Я ведь сама просила его заколотить');
  expect(result.passed?.room).toBe('r_stair');
  expect(result.passed?.modal).toBe('');
});
