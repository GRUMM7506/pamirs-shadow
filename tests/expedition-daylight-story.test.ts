import { afterEach, expect, test, vi } from 'vitest';
import { T, Tilemap } from '../src/engine/tilemap';
import { SogdDaylight } from '../src/game/entities/sogd-shutters';
import type { Play } from '../src/game/play';
import { newSave, type SaveData } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { daylightWords } from '../src/story/expedition-daylight';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { SOGD_DAYLIGHT, SOGD_RAIL, SOGD_SHUTTERS } from '../src/world/sogd-shutters';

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

function fixture(save = newSave()) {
  const frame = new SogdDaylight(8, 8), map = new Tilemap(20, 16);
  const player = { cx: frame.cx - 26, cy: frame.cy, onGround: true };
  const autosave = vi.fn(() => ({ ...save.flags }));
  const toastMsg = vi.fn(), ring = vi.fn(), add = vi.fn();
  let press = false;
  const p = { def: { id: SOGD_DAYLIGHT }, player, map, autosave, toastMsg, save, ring,
    input: { pressed: () => press, consume: () => { press = false; } },
    lightLayer: { add },
  } as unknown as Play;
  return { p, save, frame, map, player, autosave, toastMsg, ring, add,
    action() { press = true; frame.update(p); press = false; },
    updates(n: number) { for (let i = 0; i < n; i++) frame.update(p); },
    radius() { add.mockClear(); frame.lights(p); return Number(add.mock.calls[0]?.[2]); },
  };
}

test('the lever needs the copper rail and actual grounded action on the same side of a wall', () => {
  const f = fixture();
  f.action();
  expect(f.autosave).not.toHaveBeenCalled();
  expect(f.save.flags[SOGD_SHUTTERS]).toBeUndefined();
  f.save.flags[SOGD_RAIL] = 1;
  f.updates(60); // merely standing nearby doesn't trigger.
  f.player.onGround = false;
  f.action();
  f.player.onGround = true;
  f.map.set(7, 8, T.SOLID);
  f.action();
  expect(f.autosave).not.toHaveBeenCalled();
  f.map.set(7, 8, T.EMPTY);
  f.action();
  expect(f.autosave.mock.results[0]?.value).toEqual({ [SOGD_RAIL]: 1, [SOGD_SHUTTERS]: 1 });
  expect(f.save.abilities).toEqual([]);
  expect(f.radius()).toBe(28);
  f.updates(18);
  expect(f.radius()).toBe(73);
  f.updates(18);
  expect(f.radius()).toBe(118);
  f.action();
  expect(f.autosave).toHaveBeenCalledTimes(1);
  expect(f.ring).toHaveBeenCalledTimes(1);
});

test('a solved import is already bright, while Classic and Atlas keep their old mechanics', () => {
  const saved: SaveData = newSave();
  saved.flags = { [SOGD_RAIL]: 1, [SOGD_SHUTTERS]: 1 };
  const loaded = fixture(saved);
  expect(loaded.radius()).toBe(118);
  loaded.action();
  expect(loaded.autosave).not.toHaveBeenCalled();
  for (const isAtlas of [false, true]) {
    mode.atlas = isAtlas;
    mode.expedition = isAtlas;
    const old = fixture();
    old.save.flags[SOGD_RAIL] = 1;
    old.player.onGround = false;
    old.action();
    expect(old.radius()).toBe(118);
    expect(old.autosave).toHaveBeenCalledTimes(1);
  }
});

test.each(['ru', 'tg', 'en'] as const)('Daylight actual route and localized action fit in %s', lang => {
  setLang(lang);
  const s = newSave();
  const hint = (room: string, built = true) => expeditionThresholdGoal(s, room, true, true, true, true, true, true, built);
  expect(hint(SOGD_DAYLIGHT, false)).toBeNull();
  expect(hint(SOGD_DAYLIGHT)?.room).toBe(SOGD_RAIL);
  s.flags[SOGD_RAIL] = 1;
  const entrance = hint(SOGD_RAIL)!;
  expect(entrance.room).toBe(SOGD_DAYLIGHT);
  const choice = hint(SOGD_DAYLIGHT)!;
  expect(choice.room).toBe(SOGD_DAYLIGHT);
  s.flags[SOGD_SHUTTERS] = 1;
  const done = hint(SOGD_DAYLIGHT)!;
  expect(done.room).toBe(SOGD_RAIL);
  for (const goal of [entrance, choice, done])
    expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
  for (const line of Object.values(daylightWords))
    expect(wrapText(line(), 260).length).toBeLessThanOrEqual(3);
});
