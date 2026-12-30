import { afterEach, expect, test, vi } from 'vitest';
import { T, Tilemap } from '../src/engine/tilemap';
import { Lamp } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { cryptLampToast } from '../src/story/expedition-crypt';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { CRYPT, cryptLampCount } from '../src/world/crypt-lamps';
import { SOGD_DAYLIGHT, SOGD_SHUTTERS } from '../src/world/sogd-shutters';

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
  const map = new Tilemap(32, 16), player = { cx: 72, cy: 104 };
  const inputs = { owned: true, held: true };
  const autosave = vi.fn(() => ({ ...save.flags }));
  const toastMsg = vi.fn();
  const play = { save, def: { id: CRYPT.room }, autosave, toastMsg, map, player,
    has: () => inputs.owned, input: { down: () => inputs.held },
    parts: { burst: vi.fn(), spawn: vi.fn() }, shake: vi.fn(),
  } as unknown as Play;
  const fixtures = () => CRYPT.keys.map((key, i) => {
    const lamp = new Lamp(play, i ? 12 : 4, 6, CRYPT.count, 2, [], true, true, key);
    lamp.t = 1;
    return lamp;
  });
  return { save, map, player, play, autosave, inputs, toastMsg, fixtures,
    charge(lamps: readonly Lamp[]) { for (let i = 0; i < 100; i++) for (const lamp of lamps) lamp.onLit(play); },
  };
}

test.each([0, 1] as const)('historic partial save for lamp %i only credits the other identity', first => {
  const f = fixture(), key = CRYPT.keys[first], other = CRYPT.keys[1 - first]!;
  f.save.flags = { [key]: 1, [CRYPT.count]: 1 };
  const lamps = f.fixtures();
  expect(lamps.map(l => l.lit)).toEqual(first ? [false, true] : [true, false]);
  f.charge([lamps[first]!]);
  expect(f.autosave).not.toHaveBeenCalled();
  f.charge([lamps[1 - first]!]);
  expect(f.autosave).toHaveBeenCalledTimes(1);
  expect(f.autosave.mock.results[0]?.value).toEqual({ [key]: 1, [other]: 1, [CRYPT.count]: 2, [CRYPT.open]: 1 });
});

test('counter-only old state does not credit the same lamp or silently grant completion', () => {
  const f = fixture();
  f.save.flags[CRYPT.count] = 1;
  const lamps = f.fixtures();
  f.charge([lamps[0]!]);
  expect(f.save.flags[CRYPT.open]).toBeUndefined();
  expect(f.save.flags[CRYPT.count]).toBe(1);
  expect(cryptLampCount(f.save.flags)).toBe(1);
  f.charge(f.fixtures().slice(0, 1));
  expect(f.autosave).toHaveBeenCalledTimes(1);
});

test('a wall blocks a second lamp even if within range; actual held Light and ownership are required', () => {
  const f = fixture(), lamps = f.fixtures();
  f.map.set(8, 6, T.SOLID);
  f.inputs.owned = false;
  f.charge(lamps);
  f.inputs.owned = true;
  f.inputs.held = false;
  f.charge(lamps);
  expect(f.autosave).not.toHaveBeenCalled();
  f.inputs.held = true;
  f.charge(lamps);
  expect(lamps.map(l => l.lit)).toEqual([true, false]);
  expect(f.save.flags[CRYPT.open]).toBeUndefined();
  expect(f.autosave).toHaveBeenCalledTimes(1);
});

test('the historically solved Crypt stays lit without coordinate markers, not so in Atlas or Classic', () => {
  const f = fixture();
  f.save.flags = { [CRYPT.count]: 2, [CRYPT.open]: 1 };
  const solved = f.fixtures();
  expect(solved.map(l => l.lit)).toEqual([true, true]);
  f.charge(solved);
  expect(f.autosave).not.toHaveBeenCalled();
  expect(f.save.flags).toEqual({ [CRYPT.count]: 2, [CRYPT.open]: 1 });
  for (const isAtlas of [true, false]) {
    mode.atlas = isAtlas;
    mode.expedition = isAtlas;
    expect(f.fixtures().map(l => l.lit)).toEqual([false, false]);
  }
});

test.each(['ru', 'tg', 'en'] as const)('Crypt hints acknowledge both prerequisites and fit in %s', lang => {
  setLang(lang);
  const s = newSave();
  const hint = (room: string, built = true) => expeditionThresholdGoal(s, room, true, true, true, true, true, true, true, true, built);
  expect(hint(CRYPT.room, false)).toBeNull();
  const entrance = hint('r_market')!;
  expect(entrance.room).toBe(CRYPT.room);
  const missing = hint(CRYPT.room)!;
  expect(missing.room).toBe('r_shrine');
  s.abilities.push('light');
  const active = hint(CRYPT.room)!;
  expect(active.room).toBe(CRYPT.room);
  s.flags[CRYPT.keys[0]] = 1;
  const half = hint(CRYPT.room)!;
  expect(half.text).not.toBe(active.text);
  s.flags[CRYPT.open] = 1;
  const shutters = hint(CRYPT.room)!;
  expect(shutters.room).toBe(SOGD_DAYLIGHT);
  s.flags[SOGD_SHUTTERS] = 1;
  const solved = hint(CRYPT.room)!;
  expect(solved.room).toBe('r_market');
  for (const goal of [entrance, missing, active, half, shutters, solved])
    expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
  for (const count of [1, 2]) expect(wrapText(cryptLampToast(count), 260).length).toBeLessThanOrEqual(3);
});
