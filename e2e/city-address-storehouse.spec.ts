import { beginArchiveSlot, expectArchiveIsolation } from './fixtures/archive-slot';
import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';

interface GameWindow {
  __dev: DevApi;
  __loop: Loop;
  __game: { scene: Play };
}

test('Двор без номера: ошибки обратимы, табличку можно доставить только один раз', async ({ page }) => {
  await beginArchiveSlot(page, '/?world=archive169&room=c_lamplighters_yard&ab=dash&hd=1');
  await page.waitForFunction(() => !!(window as unknown as GameWindow).__dev);
  const result = await page.evaluate(() => {
    const { __dev: dev, __game: game, __loop: loop } = window as unknown as GameWindow;
    loop.stop();
    const step = (keys: string, frames: number) => dev.drive([[keys, frames]]).at(-1)!;
    const walkTo = (x: number) => {
      let frame = step('', 1);
      const right = x > frame.x;
      for (let n = 0; n < 215 && (right ? frame.x < x : frame.x > x); n++) {
        frame = step(right ? 'right' : 'left', 1);
      }
      return step('', 12);
    };
    const cross = (keys: string, to: string) => {
      let frame = step('', 1);
      for (let n = 0; n < 225 && frame.room !== to; n++) frame = step(keys, 1);
      return frame.room;
    };
    const interact = () => {
      step('', 5);
      step('up', 1);
      return game.scene.toast?.text ?? '';
    };
    const progress = () => game.scene.save.flags['q:yard_address'] ?? 0;
    const saved = () => JSON.parse(localStorage.getItem('archive169:pamir_shadow_slot_0') ?? '{}') as { flags?: Record<string, number>; coins?: number };

    dev.tp('c_lamplighters_yard', 4, 7);
    step('', 5);
    step('down+jump', 1);
    step('', 75);
    // The hand-authored Classic lane has an intentional catch plank at f13.
    const intermediate = { room: game.scene.def.id, feet: game.scene.player.bottom / 16, grounded: game.scene.player.onGround };
    step('down+jump', 1); // A fresh deliberate drop through the next plank.
    const arrival = step('', 75);
    walkTo(385);
    const nightBefore = cross('right', 'c_night_yard');
    walkTo(275);
    const empty = interact();
    const stageAtEmpty = progress();
    const storehouse = cross('left', 'c_address_storehouse');

    walkTo(259);
    const wrongColorMatch = interact();
    const firstWrongStage = progress();
    walkTo(339);
    const wrongStampMatch = interact();
    const secondWrongStage = progress();
    walkTo(419);
    const pickup = interact();
    const pickedUp = progress();
    const savedPickup = saved().flags?.['q:yard_address'];
    const coinsBefore = game.scene.save.coins;

    const nightWithPlate = cross('right', 'c_night_yard');
    walkTo(275);
    const delivery = interact();
    const delivered = progress();
    const payout = game.scene.save.coins - coinsBefore;
    cross('left', 'c_address_storehouse');
    cross('right', 'c_night_yard');
    walkTo(275);
    const revisit = interact();
    const coinsAfter = game.scene.save.coins;

    cross('left', 'c_address_storehouse');
    const climb = () => {
      step('jump', 44);
      return step('', 6);
    };
    walkTo(195);
    climb();
    climb();
    walkTo(147);
    climb();
    walkTo(83);
    climb();
    walkTo(51);
    const upstairs = climb();
    const climbToward = (target: number, floor: number) => {
      // Follow the alternating platforms from the hand-authored lane with
      // ordinary jumps; no teleport or extra ability.
      step('', 2);
      for (let tick = 0; tick < 90; tick++) {
        const hero = game.scene.player, dx = target * 16 - hero.cx;
        if (tick > 0 && hero.onGround && hero.bottom === floor * 16 && Math.abs(dx) < 4) {
          const frame = step('', 6);
          return { room: frame.room, feet: game.scene.player.bottom / 16, grounded: game.scene.player.onGround, hp: frame.hp, frame };
        }
        const keys = [tick < 24 ? 'jump' : '', Math.abs(dx) < 3 ? '' : dx > 0 ? 'right' : 'left'].filter(Boolean).join('+');
        step(keys, 1);
      }
      throw Error('Cannot climb the actual Classic plank: ' + JSON.stringify(dev.state()));
    };
    const returnPlanks = [climbToward(4.5,13), climbToward(2.5,11), climbToward(4.5,8)];
    const backOnWalkway = returnPlanks.at(-1)!.frame;
    return {
      intermediate, arrival, nightBefore, empty, stageAtEmpty, storehouse, wrongColorMatch, firstWrongStage,
      wrongStampMatch, secondWrongStage, pickup, pickedUp, savedPickup, nightWithPlate, delivery,
      delivered, payout, revisit, coinsBefore, coinsAfter, upstairs, returnPlanks, backOnWalkway, stored: saved(),
    };
  });

  expect(result.intermediate).toEqual({ room: 'c_lamplighters_yard', feet: 13, grounded: true });
  expect(result.arrival.room).toBe('c_address_storehouse');
  expect(result.nightBefore).toBe('c_night_yard');
  expect(result.empty).toContain('Табличку ищи на складе');
  expect(result.stageAtEmpty).toBe(0);
  expect(result.storehouse).toBe('c_address_storehouse');
  expect(result.wrongColorMatch).toContain('для другого двора');
  expect(result.firstWrongStage).toBe(0);
  expect(result.wrongStampMatch).toContain('для другого двора');
  expect(result.secondWrongStage).toBe(0);
  expect(result.pickup).toContain('Номер восстановлен');
  expect(result.pickedUp).toBe(1);
  expect(result.savedPickup).toBe(1);
  expect(result.nightWithPlate).toBe('c_night_yard');
  expect(result.delivery).toContain('Двор у тутовника');
  expect(result.delivered).toBe(2);
  expect(result.payout).toBe(20);
  expect(result.revisit).toContain('письма носят прямо к воротам');
  expect(result.coinsAfter).toBe(result.coinsBefore + result.payout);
  expect(result.stored.flags?.['q:yard_address']).toBe(2);
  expect(result.stored.coins).toBe(result.coinsAfter);
  expect(result.upstairs.room).toBe('c_lamplighters_yard');
  expect(result.returnPlanks.map(({room,feet,grounded,hp})=>({room,feet,grounded,hp}))).toEqual([13,11,8].map(feet=>({room:'c_lamplighters_yard',feet,grounded:true,hp:result.upstairs.hp})));
  expect(result.backOnWalkway.room).toBe('c_lamplighters_yard');
  expect(result.backOnWalkway.y).toBeLessThan(112);
  await expectArchiveIsolation(page);
});
