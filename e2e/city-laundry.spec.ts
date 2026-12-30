import { expect, test } from '@playwright/test';

interface Frame {
  room: string;
  x: number;
  y: number;
  hp: number;
  state: string;
}

interface GameWindow {
  __dev: { tp(id: string, x: number, y: number): void; drive(steps: [string, number][]): Frame[] };
  __loop: { stop(): void };
  __game: {
    scene: { save: { coins: number }; ents: { dead: boolean; value?: number }[] };
    input: { device: string };
  };
}

for (const device of ['keyboard', 'touch']) {
  test.describe(device, () => {
    if (device === 'touch') test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });

    test('Бельевые мостки: безопасный промах, повторная попытка и награда', async ({ page }) => {
      await page.goto('/?world=archive169&room=c_lantern_stair&ab=dash');
      await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);

      const result = await page.evaluate((inputDevice) => {
        const { __dev: dev, __game: game, __loop: loop } = window as unknown as GameWindow;
        loop.stop();
        if (inputDevice === 'touch') game.input.device = 'touch';
        const step = (keys: string, frames: number) => dev.drive([[keys, frames]]).at(-1)!;
        const moveTo = (x: number) => {
          let f = step('', 1);
          const goRight = x > f.x;
          for (let n = 0; n < 150 && (goRight ? f.x < x : f.x > x); n++) f = step(goRight ? 'right' : 'left', 1);
          return step('', 15);
        };
        const climb = () => {
          moveTo(388);
          for (let n = 0; n < 3; n++) {
            step('jump', 44);
            step('', 6);
          }
          return moveTo(278);
        };

        dev.tp('c_lantern_stair', 2, 14);
        const arrived = step('left', 26);
        const start = climb();
        const before = game.scene.save.coins;
        step('jump+left', 40);
        const missed = step('', 35);
        const afterMiss = game.scene.save.coins;
        const retry = climb();
        const crossing = dev.drive([['jump+left', 18], ['jump+left+dash', 1], ['jump+left', 33]]);
        const landed = step('', 60);
        const afterCrossing = game.scene.save.coins;
        // Монеты разлетаются и могут остаться на настилах или на нижнем полу.
        const droppedCoins = game.scene.ents.reduce((sum, entity) => sum + (entity.dead ? 0 : (entity.value ?? 0)), 0);

        step('down+jump', 1);
        step('', 40);
        const back = step('right', 175);
        return { arrived, start, missed, retry, crossing, landed, back, before, afterMiss, afterCrossing, droppedCoins };
      }, device);

      expect(result.arrived.room).toBe('c_laundry_walkways');
      expect(result.start.y).toBeLessThan(112);
      expect(result.missed.room).toBe('c_laundry_walkways');
      expect(result.missed.y).toBeGreaterThan(200);
      expect(result.missed.hp).toBe(result.start.hp);
      expect(result.afterMiss).toBe(result.before);
      expect(result.retry.y).toBe(result.start.y);
      expect(result.crossing.some((frame) => frame.state === 'dash')).toBe(true);
      expect(result.landed.x).toBeLessThan(160);
      expect(result.landed.y).toBe(result.start.y);
      const pickedUp = result.afterCrossing - result.before;
      expect(pickedUp).toBeGreaterThan(0);
      expect(pickedUp + result.droppedCoins).toBe(15);
      expect(result.back.room).toBe('c_lantern_stair');
      expect(result.back.hp).toBe(result.start.hp);
    });
  });
}
