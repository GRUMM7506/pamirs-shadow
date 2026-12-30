import { expect, test } from '@playwright/test';

interface Frame {
  room: string;
  x: number;
  y: number;
  hp: number;
  state: string;
}
interface W {
  __dev: { tp(id: string, x: number, y: number): void; drive(steps: [string, number][]): Frame[] };
  __loop: { stop(): void };
  __game: { scene: { save: { coins: number } } };
}

test('лестница фонарщиков: настил держит, спуск и обратный прыжок работают без новых умений', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_underpass&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__dev);
  const events = await page.evaluate(() => {
    const w = window as unknown as W;
    w.__loop.stop();
    w.__dev.tp('c_underpass', 14, 14);
    const wait = w.__dev.drive([['', 8]]);
    const descent = w.__dev.drive([['down+jump', 1], ['', 42]]);
    const ascent = w.__dev.drive([['jump', 28], ['', 16]]);
    return { wait, descent, ascent };
  });
  expect(events.wait.every((f) => f.room === 'c_underpass')).toBe(true);
  expect(events.descent.at(-1)?.room).toBe('c_lantern_stair');
  expect(events.ascent.at(-1)?.room).toBe('c_underpass');
  expect(events.ascent.at(-1)?.hp).toBe(events.wait[0]?.hp);
});

test('верхние мостки: есть безопасная награда за прыжок с рывком', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_lantern_stair&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__dev);
  const result = await page.evaluate(() => {
    const w = window as unknown as W;
    w.__loop.stop();
    w.__dev.tp('c_lantern_stair', 16, 8);
    w.__dev.drive([['', 5]]);
    const before = w.__game.scene.save.coins;
    const frames = w.__dev.drive([['jump+right', 8], ['jump+right+dash', 1], ['jump+right', 26], ['', 28]]);
    return { frames, gained: w.__game.scene.save.coins - before };
  });
  expect(result.frames.some((f) => f.state === 'dash')).toBe(true);
  expect(result.gained).toBe(25);
});

test('промах без рывка не отнимает здоровье и не даёт награду', async ({ page }) => {
  await page.goto('/?world=archive169&room=c_lantern_stair&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__dev);
  const result = await page.evaluate(() => {
    const w = window as unknown as W;
    w.__loop.stop();
    w.__dev.tp('c_lantern_stair', 16, 8);
    w.__dev.drive([['', 5]]);
    const before = w.__game.scene.save.coins;
    const frames = w.__dev.drive([['jump+right', 24], ['', 60]]);
    return { first: frames[0]!, last: frames.at(-1)!, gained: w.__game.scene.save.coins - before };
  });
  expect(result.gained).toBe(0);
  expect(result.last.room).toBe('c_lantern_stair');
  expect(result.last.y).toBeGreaterThan(result.first.y);
  expect(result.last.hp).toBe(result.first.hp);
});
