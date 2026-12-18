import { test, expect } from '@playwright/test';
import type { Game } from '../src/game/game';
import type { Play } from '../src/game/play';
import type { Loop } from '../src/engine/loop';

type W = Window & { __game: Game; __loop: Loop };
const pockets = [
  { room: 'l_aqueduct', name: 'silt', x: 39, floor: 65, key: 'ArrowLeft', frames: 100, jump: true, amount: 35 },
  { room: 'l_shore', name: 'watermark', x: 81, floor: 48, key: 'ArrowRight', frames: 45, jump: true, amount: 35 },
  { room: 'l_cliffs', name: 'survey', x: 13, floor: 12, key: 'ArrowLeft', frames: 48, jump: true, amount: 45 },
  { room: 'l_cliffs', name: 'lower', x: 81, floor: 63, key: 'ArrowRight', frames: 100, jump: true, amount: 30 },
  { room: 'l_village', name: 'cellar', x: 17, floor: 29, key: 'ArrowLeft', frames: 100, jump: true, amount: 40 },
  { room: 'v_foot', name: 'depot', x: 75, floor: 29, key: 'ArrowRight', frames: 57, jump: true, amount: 25 },
  { room: 'v_river', name: 'float', x: 79, floor: 48, key: 'ArrowRight', frames: 57, jump: true, amount: 30 },
  { room: 'v_road_canopies', name: 'awning', x: 49, floor: 23, key: 'ArrowLeft', frames: 57, jump: true, amount: 45 },
  { room: 'v_gorge', name: 'scree', x: 13.5, floor: 27, key: 'ArrowLeft', frames: 32, dash: true, amount: 30 },
  { room: 'c_tower', name: '18,13', x: 51, floor: 11, key: 'ArrowRight', frames: 52, jump: true, amount: 20 },
  { room: 'c_sewer', name: '1,13', x: 7.5, floor: 11, key: 'ArrowLeft', frames: 50, jump: true, amount: 15 },
  { room: 'c_laundry_walkways', name: '1,1', x: 8, floor: 31, key: 'ArrowRight', frames: 59, jump: true, amount: 15 },
  { room: 'c_night_yard', name: 'masonry', x: 22.5, floor: 11, key: 'ArrowRight', frames: 52, jump: true, amount: 15 },
  { room: 'c_address_storehouse', name: 'paint', x: 10, floor: 11, key: 'ArrowLeft', frames: 52, jump: true, amount: 25 },
  { room: 'c_rating_ramp', name: 'old_plate', x: 79, floor: 28, key: 'ArrowRight', frames: 72, jump: true, amount: 35 },
  { room: 'c_underpass', name: 'fare', x: 51, floor: 12, key: 'ArrowRight', frames: 55, jump: true, amount: 25 },
  { room: 'c_depot', name: 'service_locker', x: 10, floor: 11, key: 'ArrowLeft', frames: 55, jump: true, amount: 15 },
  { room: 'c_roof', name: 'letter', x: 17, floor: 22, key: 'ArrowLeft', frames: 32, amount: 25 },
  { room: 'c_dispatch_practice', name: 'splice', x: 9, floor: 12, key: 'ArrowRight', frames: 33, jump: true, amount: 12 },
  { room: 'c_market', name: 'spice', x: 10, floor: 12, key: 'ArrowLeft', frames: 60, jump: true, amount: 10 },
  { room: 'c_dispatch_yard', name: 'night', x: 52.5, floor: 10, key: 'ArrowRight', frames: 30, drop: true, amount: 30 },
  { room: 'c_last_call', name: 'glass', x: 52, floor: 22, key: 'ArrowRight', frames: 57, jump: true, amount: 15 },
  { room: 'c_roof', name: 'moon', x: 35.5, floor: 24, key: 'ArrowLeft', frames: 60, jump: true, amount: 15 },
];

for (const pocket of pockets) {
  test(`Expedition pocket • ${pocket.room}:${pocket.name} keyboard entry and one-time purse`, async ({
    page,
  }) => {
    await page.goto('/?world=expedition&ab=dash&hd=1&room=c_roof');
    await page.waitForFunction(() => !!(window as unknown as W).__loop);
    await page.evaluate(() => (window as unknown as W).__loop.stop());
    const tick = (n: number) =>
      page.evaluate((n) => {
        for (let i = 0; i < n; i++) (window as unknown as W).__game.update();
      }, n);
    const stand = () =>
      page.evaluate(({ room, x, floor }) => {
        const p = (window as unknown as W).__game.scene as Play;
        // Fixtures stop at a real nearby ledge. Movement into the pocket uses keyboard input only.
        p.loadRoom(room, { x: x * 16 - 5, y: floor * 16 - 20 });
        return {
          solid: p.map.solidRect(p.player.x, p.player.y, p.player.body.w, p.player.body.h),
          hp: p.hp,
          ground: p.player.body.onGround(p.map),
          coins: p.save.coins,
          collected: [...p.save.collected],
        };
      }, pocket);
    if ('jump' in pocket || 'drop' in pocket || 'dash' in pocket) {
      await stand();
      await tick(3);
      await page.keyboard.down(pocket.key);
      // Stop before the shaft drops the player onto spikes and triggers a respawn.
      await tick(pocket.room === 'v_road_canopies' ? 26 : pocket.frames);
      await page.keyboard.up(pocket.key);
      const walking = await page.evaluate(() => [...((window as unknown as W).__game.scene as Play).save.collected]);
      expect(walking).not.toContain(`secret:${pocket.room}:${pocket.name}`);
      expect(walking).not.toContain(`coins:${pocket.room}:${pocket.name}`);
    }
    const before = await stand();
    expect(before.solid).toBe(false);
    expect(before.ground).toBe(true);
    const secret = `secret:${pocket.room}:${pocket.name}`;
    const purse = `coins:${pocket.room}:${pocket.name}`;
    expect(before.collected).not.toContain(secret);
    expect(before.collected).not.toContain(purse);
    const approach = async () => {
      await tick(3);
      if ('drop' in pocket && pocket.drop) {
        await page.keyboard.down('ArrowDown');
        await page.keyboard.down('Space');
        await tick(1);
        await page.keyboard.up('Space');
        await page.keyboard.up('ArrowDown');
      }
      await page.keyboard.down(pocket.key);
      if ('dash' in pocket) {
        await tick(3);
        await page.keyboard.down('KeyC');
        await tick(2);
        await page.keyboard.up('KeyC');
      }
      if ('jump' in pocket && pocket.jump) await page.keyboard.down('Space');
      await tick(pocket.frames);
      if ('jump' in pocket && pocket.jump) await page.keyboard.up('Space');
      await page.keyboard.up(pocket.key);
      await tick(8);
      return page.evaluate(() => {
        const p = (window as unknown as W).__game.scene as Play;
        return {
          coins: p.save.coins,
          collected: [...p.save.collected],
          room: p.def.id,
          hp: p.hp,
          x: p.player.cx / 16,
          y: p.player.bottom / 16,
        };
      });
    };
    const found = await approach();
    expect(found, JSON.stringify(found)).toMatchObject({
      room: pocket.room,
      hp: before.hp,
      coins: before.coins + pocket.amount,
    });
    expect(found.collected).toContain(secret);
    expect(found.collected).toContain(purse);
    await stand();
    const repeated = await approach();
    expect(repeated.coins).toBe(found.coins);
    expect(repeated.collected.filter((k) => k === secret)).toHaveLength(1);
    expect(repeated.collected.filter((k) => k === purse)).toHaveLength(1);
  });
}
