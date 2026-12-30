import { expect, test } from '@playwright/test';
import type { DevApi } from '../src/dev';
import type { Loop } from '../src/engine/loop';
import type { Play } from '../src/game/play';

type W = Window & { __dev: DevApi; __loop: Loop; __game: { scene: { id: string; variant?: string | null; isTrue?: boolean; save?: { ending: string | null; flags: Record<string, number> } } } };
const slot = 'pamir_shadow_slot_0';

test('Классика • обычный финал после победы без Хранителя и выбора', async ({ page }) => {
  await page.goto('/?world=classic&room=h_throne&ab=dash,light,double,hook&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__dev?.play());
  const after = await page.evaluate(() => {
    const { __dev: d } = window as unknown as W;
    const p = d.play()!;
    p.save.flags.hisor_watch_kept = 1; // старый флаг не должен запереть классическую развязку
    const boss = p.ents.find((e) => 'bossId' in e && e.bossId === 'shadow') as unknown as { finish(p: Play): void };
    boss.finish(p);
    return { ending: p.save.ending, hasKeeper: p.room.ents.some((e) => e.type === 'finaleKeeper'), won: p.save.flags['boss:shadow'] };
  });
  expect(after).toEqual({ ending: 'plain', hasKeeper: false, won: 1 });
  await page.waitForFunction(() => (window as unknown as W).__game.scene.id === 'Ending');
  expect(await page.evaluate(() => {
    const scene = (window as unknown as W).__game.scene;
    return { variant: scene.variant, bright: scene.isTrue, ending: scene.save?.ending, cleared: scene.save?.flags.cleared };
  })).toEqual({ variant: null, bright: false, ending: 'plain', cleared: 1 });
});

test('Классика • продолжить смешанный слот из удалённой комнаты и повторно загрузить', async ({ page }) => {
  const initial = JSON.stringify({
    version: 3, room: 'c_dispatch_room', saveId: 'dispatch_samovar', abilities: ['dash', 'pogo'],
    bosses: ['serpent'], flags: { c_dispatch_done: 1 }, coins: 77,
    collected: ['secret:c_dispatch_room:2,4'], visited: ['c_roof', 'c_dispatch_room'],
  });
  await page.addInitScript(({ slot, initial }) => {
    if (!localStorage.getItem(slot)) localStorage.setItem(slot, initial);
    localStorage.setItem('pamir_shadow_last', '0');
  }, { slot, initial });
  const resume = async () => {
    await page.goto('/?world=classic&hd=1');
    await page.waitForFunction(() => !!(window as unknown as W).__dev);
    return page.evaluate(() => {
      const { __dev: d, __loop: loop } = window as unknown as W;
      loop.stop();
      d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
      const p = d.play()!;
      return {
        room: p.def.id, saveRoom: p.save.room, playerOnFloor: p.player.onGround,
        savedAt: p.save.archivedCheckpoint, abilities: p.save.abilities, coins: p.save.coins,
        collected: p.save.collected, called: p.save.flags.c_dispatch_done, won: p.save.flags['boss:serpent'],
      };
    });
  };
  const first = await resume();
  expect(first).toMatchObject({
    playerOnFloor: true, savedAt: { room: 'c_dispatch_room', saveId: 'dispatch_samovar' },
    abilities: ['dash', 'pogo'], coins: 77, collected: ['secret:c_dispatch_room:2,4'], called: 1, won: 1,
  });
  expect(first.room).toBe(first.saveRoom);
  expect(await page.evaluate((slot) => localStorage.getItem(slot), slot)).toBe(initial);
  await page.evaluate(() => (window as unknown as W).__dev.play()!.autosave());
  expect(await resume()).toEqual(first);
});


test('Классика • старый слот у трона завершает уже выигранный бой', async ({ page }) => {
  await page.addInitScript((slot) => {
    localStorage.setItem(slot, JSON.stringify({
      version: 3, room: 'h_throne', saveId: 'h_throne', abilities: ['dash', 'pogo', 'wall', 'swim', 'light', 'double', 'hook'],
      flags: { 'boss:shadow': 1, hisor_watch_kept: 1, hisor_finale_ready: 1, h_hatch: 1 }, bosses: ['shadow'], ending: null,
    }));
    localStorage.setItem('pamir_shadow_last', '0');
  }, slot);
  await page.goto('/?world=classic&hd=1');
  await page.waitForFunction(() => !!(window as unknown as W).__dev);
  const state = await page.evaluate(() => {
    const { __dev: d, __loop: loop } = window as unknown as W;
    loop.stop();
    d.drive([['', 70], ['confirm', 1], ['', 30], ['confirm', 1], ['', 60]]);
    const p = d.play()!;
    const result = { room: p.def.id, awaiting: p.modal, current: p.save.ending, won: p.save.flags['boss:shadow'] };
    loop.start();
    return result;
  });
  expect(state).toEqual({ room: 'h_throne', awaiting: null, current: 'plain', won: 1 });
  await page.waitForFunction(() => (window as unknown as W).__game.scene.id === 'Ending');
  expect(await page.evaluate((slot) => JSON.parse(localStorage.getItem(slot)!).flags.cleared, slot)).toBe(1);
});
