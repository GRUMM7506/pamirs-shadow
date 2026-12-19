import { afterEach, expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T, Tilemap } from '../src/engine/tilemap';
import { SogdRail } from '../src/game/entities/sogd-shutters';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { expeditionRailWords } from '../src/story/expedition-rail';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { RAIL_STEPS, SOGD_RAIL } from '../src/world/sogd-shutters';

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

function fixture() {
  const save = newSave(), rail = new SogdRail(24, 8), map = new Tilemap(32, 16);
  const input = { held: true, owned: true };
  const player = { cx: rail.cx, cy: rail.cy - 4, onGround: true, bottom: rail.y + TILE };
  const autosave = vi.fn(() => ({ ...save.flags }));
  const toastMsg = vi.fn();
  const p = { def: { id: SOGD_RAIL }, lighting: true, player, map, autosave, toastMsg, save,
    has: () => input.owned, input: { down: () => input.held },
  } as unknown as Play;
  return { input, save, map, rail, player, autosave, toastMsg,
    ticks(n: number) { for (let i = 0; i < n; i++) rail.update(p); },
    go(sections: number) {
      for (let i = 1; i <= sections * 4; i++) {
        player.cx = rail.cx - i * TILE / 4;
        rail.update(p);
      }
    },
  };
}

test('Temple permission, owned Light, continuous holding and the grounded start are all distinct', () => {
  const f = fixture();
  f.ticks(25);
  expect(f.toastMsg).not.toHaveBeenCalled();
  f.save.flags['temple:open'] = 1;
  f.input.owned = false;
  f.ticks(25); // Passive stars still make p.lighting true.
  f.input.owned = true;
  f.input.held = false;
  f.ticks(25);
  f.input.held = true;
  f.player.onGround = false;
  f.ticks(25);
  f.player.onGround = true;
  f.map.set(24, 8, T.SOLID);
  f.ticks(25); // A wall covers the radiating strip.
  expect(f.toastMsg).not.toHaveBeenCalled();
  f.map.set(24, 8, T.EMPTY);
  f.ticks(23);
  expect(f.toastMsg).not.toHaveBeenCalled();
  f.ticks(1);
  expect(f.toastMsg).toHaveBeenCalledTimes(1);
  expect(f.save.flags[SOGD_RAIL]).toBeUndefined();
});

test('starting in the middle, releasing, or jumping breaks the run; the first full run latches once', () => {
  const f = fixture();
  f.save.flags['temple:open'] = 1;
  f.player.cx -= 4 * TILE;
  f.ticks(80);
  f.go(RAIL_STEPS);
  expect(f.autosave).not.toHaveBeenCalled();
  f.player.cx = f.rail.cx;
  f.ticks(24);
  f.go(4);
  f.input.held = false;
  f.ticks(1);
  f.input.held = true;
  f.go(RAIL_STEPS);
  expect(f.autosave).not.toHaveBeenCalled();
  f.player.cx = f.rail.cx;
  f.ticks(24);
  f.player.onGround = false;
  f.ticks(1);
  f.player.onGround = true;
  f.go(RAIL_STEPS);
  expect(f.autosave).not.toHaveBeenCalled();
  f.player.cx = f.rail.cx;
  f.ticks(24);
  f.go(RAIL_STEPS);
  f.ticks(200);
  expect(f.autosave).toHaveBeenCalledTimes(1);
  expect(f.autosave.mock.results[0]?.value).toEqual({ 'temple:open': 1, [SOGD_RAIL]: 1 });
});

test('legacy Classic/Atlas mechanics and already-open Expedition flags keep their behavior', () => {
  const old = fixture();
  mode.atlas = true;
  old.input.owned = false;
  old.input.held = false;
  old.ticks(24);
  old.go(RAIL_STEPS);
  expect(old.autosave).toHaveBeenCalledTimes(1);
  mode.atlas = false;
  const authored = fixture();
  authored.save.flags[SOGD_RAIL] = 1;
  authored.ticks(24);
  authored.go(RAIL_STEPS);
  expect(authored.autosave).not.toHaveBeenCalled();
});

test.each(['ru', 'tg', 'en'] as const)('Rail clues fit the journal and do not promote a future room in %s', lang => {
  setLang(lang);
  const s = newSave();
  const hint = (room: string, built = true) => expeditionThresholdGoal(s, room, true, true, true, true, true, built);
  expect(hint(SOGD_RAIL, false)).toBeNull();
  s.flags['temple:open'] = 1;
  const enter = hint('r_temple')!;
  expect(enter.room).toBe(SOGD_RAIL);
  const missing = hint(SOGD_RAIL)!;
  expect(missing.room).toBe('r_shrine');
  s.abilities.push('light');
  const live = hint(SOGD_RAIL)!;
  expect(live.room).toBe(SOGD_RAIL);
  s.flags[SOGD_RAIL] = 1;
  const done = hint(SOGD_RAIL)!;
  expect(done.room).toBe('r_temple');
  for (const goal of [enter, missing, live, done])
    expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(4);
  for (const line of Object.values(expeditionRailWords))
    expect(wrapText(line(), 260).length).toBeLessThanOrEqual(3);
});
