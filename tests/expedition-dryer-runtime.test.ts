import { expect, test, vi } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { DRYER_LOCK_FLAG, DryerBelt, DryerGear, DryerLadder } from '../src/game/entities/dryer-mechanism';
import { deserialize, newSave, serialize } from '../src/game/save';
import { DRYING_BRAKE_WORDS } from '../src/story/expedition-drying-brake';
import { BRAKE_LAYOUT, BRAKE_ROOM } from '../src/world/brake-route';
import { makeDryingBrake } from '../src/world/expedition-drying-brake';
import { putRoom } from '../src/world/world';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));
vi.mock('../src/ui/achievements', () => ({ unlockAchievement: vi.fn(), checkAchievements: vi.fn() }));
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
  (globalThis as { document?: unknown }).document ??= sink;
  (globalThis as { ImageData?: unknown }).ImageData ??= class {
    readonly data: Uint8ClampedArray;
    constructor(readonly width: number, readonly height: number) { this.data = new Uint8ClampedArray(width * height * 4); }
  };
});

function fixture(save = newSave(), x0 = 39.5) {
  // Only runtime tests use the sealed direct room fixture. Linked seam checks have their own route tests.
  putRoom(makeDryingBrake());
  const input = new Input();
  const game = {
    input, settings: { shake: false, vibrate: false, lang: 'en' }, fadeTo: vi.fn(), setScene: vi.fn(),
  } as unknown as Game;
  const p = new Play(game, save, -1);
  const autosave = vi.fn();
  Object.assign(p, { weather: () => {}, prepareSeamCamera: () => {}, autosave, hintOnce: () => {} });
  vi.spyOn(p.heroView, 'update').mockImplementation(() => {});
  const load = (x: number, y = BRAKE_LAYOUT.ladder.bottom) => p.loadRoom(BRAKE_ROOM, {
    x: x * TILE - MOVE.hitboxW / 2, y: y * TILE - MOVE.hitboxH,
  });
  const tick = (n: number, ...keys: Action[]) => {
    for (let i = 0; i < n; i++) { input.feed(mask(...keys)); p.update(); }
  };
  const belt = () => p.ents.find((e): e is DryerBelt => e instanceof DryerBelt)!;
  const ladder = () => p.ents.find((e): e is DryerLadder => e instanceof DryerLadder)!;
  const gear = () => p.ents.find((e): e is DryerGear => e instanceof DryerGear)!;
  load(x0);
  tick(8);
  const walk = (x: number) => {
    const goingRight = p.player.cx < x * TILE;
    for (let i = 0; i < 100 && (goingRight ? p.player.cx < x * TILE : p.player.cx > x * TILE); i++)
      tick(1, goingRight ? 'right' : 'left');
    tick(10);
  };
  return { p, save, tick, walk, load, belt, ladder, gear, autosave };
}

test('Dryer waits for real cloth alignment; grounded/side and wrong-direction swings never set a key', () => {
  const a = fixture();
  const { p, tick, save, belt, gear, ladder } = a;
  expect(gear()).toBeInstanceOf(DryerGear);
  expect(ladder().steps.map((s) => s.active)).toEqual([false, false, false, false, false]);
  expect(belt().direction).toBe(-1);
  tick(1, 'up', 'attack');
  tick(40);
  tick(1, 'jump');
  tick(6, 'attack');
  tick(44);
  expect(save.flags[DRYER_LOCK_FLAG]).toBeUndefined();
  expect(p.toast).toBeNull();
  tick(1, 'jump');
  tick(6, 'up', 'attack');
  expect(p.toast?.text).toBe(DRYING_BRAKE_WORDS.en.miss);
  expect(save.flags[DRYER_LOCK_FLAG]).toBeUndefined();
  expect(a.autosave).not.toHaveBeenCalled();
  tick(44);
  a.walk(41.25);
  expect(belt().reachable(p)).toBe(true);
  tick(1, 'up');
  expect([belt().direction, belt().synchronized, p.toast?.text]).toEqual([1, false, DRYING_BRAKE_WORDS.en.miss]);
  tick(17, 'up');
  expect([belt().direction, belt().synchronized, p.toast?.text]).toEqual([1, true, DRYING_BRAKE_WORDS.en.synced]);
  tick(1);
  tick(1, 'up');
  expect([belt().direction, belt().synchronized, save.flags[DRYER_LOCK_FLAG]]).toEqual([-1, false, undefined]);
});

test('Synchronized upward strike deploys one-way rungs, persists once, and preserves old mill state', () => {
  const s = newSave();
  s.flags.mill_clutch = 1;
  s.flags.mill_brake = 1;
  s.flags.mill_return = 1;
  s.flags['q:mill_flour'] = 2;
  const a = fixture(s, 41.5);
  const { p, tick, save, belt, ladder } = a;
  tick(18, 'up');
  expect(belt().synchronized).toBe(true);
  a.walk(39.75);
  expect(Math.abs(p.player.cx - a.gear().cx)).toBeLessThan(7);
  tick(1, 'jump');
  tick(6, 'up', 'attack');
  expect(p.toast?.text).toBe(DRYING_BRAKE_WORDS.en.settled);
  expect(save.flags[DRYER_LOCK_FLAG]).toBe(1);
  expect(ladder().steps.every((r) => r.active && r.oneWay)).toBe(true);
  expect(a.autosave).toHaveBeenCalledTimes(1);
  expect([save.flags.mill_clutch, save.flags.mill_brake, save.flags.mill_return, save.flags['q:mill_flour'],
    save.abilities, save.collected, save.coins, p.light]).toEqual([1, 1, 1, 2, [], [], 0, save.lightMax]);
  const reload = fixture(deserialize(serialize(save)), 36.5);
  expect(reload.ladder().steps.every((r) => r.active && r.oneWay)).toBe(true);
  for (const row of [...BRAKE_LAYOUT.ladder.treads].reverse()) {
    reload.tick(1);
    reload.tick(34, 'jump');
    reload.tick(20);
    expect(reload.p.player.bottom).toBe(row * TILE);
  }
  reload.tick(1);
  reload.tick(34, 'jump');
  reload.tick(20);
  expect(reload.p.player.bottom).toBe(BRAKE_LAYOUT.ladder.top * TILE);
  reload.load(39.5);
  reload.tick(8);
  reload.tick(1, 'jump');
  reload.tick(6, 'up', 'attack');
  expect(reload.autosave).not.toHaveBeenCalled();
});
