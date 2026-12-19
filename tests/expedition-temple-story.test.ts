import { afterEach, expect, test, vi } from 'vitest';
import { T, Tilemap } from '../src/engine/tilemap';
import { Lamp } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { newSave, type SaveData } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { TEMPLE_OPEN, templeLampOpened } from '../src/story/expedition-temple';
import { setLang } from '../src/ui/i18n';

const mode = vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
  return { expedition: true, atlas: false };
});
vi.mock('../src/world/expedition-mode', () => ({
  get expedition() { return mode.expedition; },
  get atlas() { return mode.atlas; },
}));
afterEach(() => { setLang('ru'); mode.expedition = true; mode.atlas = false; });

const oldKey = 'lamp:r_temple:21,8';
const newKey = 'lamp:r_temple:8,10';

function fixture(save: SaveData, id = 'r_temple') {
  const map = new Tilemap(14, 14);
  let owned = false, held = false;
  const autosave = vi.fn(() => ({ ...save.flags }));
  const toastMsg = vi.fn();
  const p = {
    save, def: { id }, autosave, toastMsg, map,
    player: { cx: 88, cy: 168 }, input: { down: () => held }, has: () => owned,
    parts: { burst: vi.fn(), spawn: vi.fn() }, shake: vi.fn(),
  } as unknown as Play;
  return { p, map, autosave, toastMsg, hold: (a: boolean, b: boolean) => { owned = a; held = b; } };
}

test('the Expedition Temple restores an already solved relocated lamp from the historical state', () => {
  const save = newSave();
  save.flags = { [oldKey]: 1, temple: 1, [TEMPLE_OPEN]: 1 };
  const f = fixture(save);
  const lamp = new Lamp(f.p, 8, 10, 'temple', 1, [], true, true);
  expect(lamp.lit).toBe(true);
  f.hold(true, true);
  for (let i = 0; i < 90; i++) lamp.onLit(f.p);
  expect(save.flags).toEqual({ [oldKey]: 1, temple: 1, [TEMPLE_OPEN]: 1 });
  expect(save.abilities).toEqual([]);
  expect(f.autosave).not.toHaveBeenCalled();
  expect(f.toastMsg).not.toHaveBeenCalled();
});

test('inconsistent legacy counters do not open the grille or block solving it afresh', () => {
  const save = newSave();
  save.flags = { [oldKey]: 1, temple: 1 };
  const f = fixture(save);
  const lamp = new Lamp(f.p, 8, 10, 'temple', 1, [], true, true);
  lamp.t = 1;
  expect(lamp.lit).toBe(false);
  lamp.onLit(f.p); // no owned, held light
  f.hold(true, true);
  f.map.set(6, 10, T.SOLID);
  lamp.onLit(f.p); // wall breaks the beam
  expect(lamp.charge).toBe(0);
  f.map.set(6, 10, T.EMPTY);
  for (let i = 0; i < 90; i++) lamp.onLit(f.p);
  expect(lamp.lit).toBe(true);
  expect(f.autosave).toHaveBeenCalledTimes(1);
  expect(f.autosave.mock.results[0]?.value).toEqual({ [oldKey]: 1, [newKey]: 1, temple: 1, [TEMPLE_OPEN]: 1 });
  expect(f.toastMsg).toHaveBeenCalledTimes(1);
});

test('other lamps, multi-lamp circuits, Atlas and Classic keep their per-lamp state', () => {
  const save = newSave();
  save.flags = { [oldKey]: 1, temple: 1, [TEMPLE_OPEN]: 1 };
  const f = fixture(save);
  expect(new Lamp(f.p, 8, 10, 'temple', 2, [], true, true).lit).toBe(false);
  expect(new Lamp(fixture(save, 'r_shrine').p, 8, 10, 'temple', 1, [], true, true).lit).toBe(false);
  mode.atlas = true;
  expect(new Lamp(f.p, 8, 10, 'temple', 1, [], true, true).lit).toBe(false);
  mode.atlas = false;
  mode.expedition = false;
  expect(new Lamp(f.p, 21, 8, 'temple', 1).lit).toBe(true);
  expect(new Lamp(f.p, 8, 10, 'temple', 1).lit).toBe(false);
});

test.each(['ru', 'tg', 'en'] as const)('Temple’s genuine open and closed guidance fits in %s', lang => {
  setLang(lang);
  const s = newSave();
  const hint = (room: string, built = true) => expeditionThresholdGoal(s, room, true, true, true, true, built);
  expect(hint('r_temple', false)).toBeNull();
  const entry = hint('r_court')!;
  expect(entry.room).toBe('r_temple');
  const missing = hint('r_temple')!;
  expect(missing.room).toBe('r_shrine');
  s.abilities.push('light');
  const lamp = hint('r_temple')!;
  expect(lamp.room).toBe('r_temple');
  s.flags[TEMPLE_OPEN] = 1;
  const opened = hint('r_temple')!;
  expect(opened.room).toBe('r_court');
  for (const goal of [entry, missing, lamp, opened])
    expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
  expect(wrapText(templeLampOpened(), 260).length).toBeLessThanOrEqual(3);
});
