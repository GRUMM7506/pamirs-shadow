import { afterEach, expect, test, vi } from 'vitest';
import { T, Tilemap } from '../src/engine/tilemap';
import { gateOpen, Lamp } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';
import { namesLines } from '../src/story/expedition-names';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { setLang } from '../src/ui/i18n';
import { names } from '../src/world/expedition-names';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { publicNames, SOGD_NAMES, SOGD_WITNESSES } from '../src/world/sogd-names';

const mode = vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas ??= sink;
  return { expedition: true, atlas: false };
});
vi.mock('../src/world/expedition-mode', () => ({
  get expedition() { return mode.expedition; },
  get atlas() { return mode.atlas; },
}));
afterEach(() => { mode.expedition = true; mode.atlas = false; setLang('ru'); });

const [edict, cloth] = SOGD_NAMES.needs;
const full = { [edict]: 1, [cloth]: 1 };
function fixture(flags: Record<string, number> = full) {
  const save = newSave();
  save.flags = { ...flags };
  const map = new Tilemap(90, 51);
  const player = { cx: 840, cy: 344, bottom: 352, onGround: true };
  const input = { owned: true, held: true };
  const autosave = vi.fn(() => ({ ...save.flags }));
  const p = {
    def: names, save, map, player, time: 0, lighting: true, modal: null,
    has: () => input.owned, input: { down: () => input.held }, autosave,
    game: { settings: { lang: 'ru' } }, toastMsg: vi.fn(),
    parts: { burst: vi.fn(), spawn: vi.fn() }, shake: vi.fn(),
  };
  const play = p as unknown as Play;
  const make = () => new Lamp(play, 53, 21, SOGD_NAMES.lamp, 1, SOGD_NAMES.needs, true, true, SOGD_NAMES.lampKey);
  const lamp = make();
  return { p, map, player, save, autosave, input, make, lamp,
    grille: () => gateOpen(play, SOGD_WITNESSES),
    ticks(n: number) {
      for (let i = 0; i < n; i++) {
        ++p.time;
        lamp.update(play);
        lamp.onLit(play);
        lamp.onLit(play); // duplicate light checks in the same tick cannot skip time
      }
    },
  };
}

test.each<Record<string, number>>([{}, { [edict]: 1 }, { [cloth]: 1 }])('pending single or missing proof cannot open or light (%j)', flags => {
  const f = fixture(flags);
  expect(f.grille()).toBe(false);
  f.ticks(100);
  expect(f.autosave).not.toHaveBeenCalled();
  expect(f.save.flags).toEqual(flags);
});

test('both proofs admit the gallery, but only one grounded held charge commits Public', () => {
  const f = fixture({ ...full, [SOGD_NAMES.lamp]: 4, [SOGD_NAMES.lampKey]: 1 });
  expect(f.grille()).toBe(true);
  expect(f.lamp.lit).toBe(false);
  f.player.cx = 811;
  f.map.set(52, 21, T.SOLID);
  f.ticks(90);
  f.map.set(52, 21, T.EMPTY);
  f.input.owned = false;
  f.ticks(90);
  f.input.owned = true;
  f.input.held = false;
  f.ticks(90);
  f.input.held = true;
  f.player.onGround = false;
  f.ticks(90);
  f.player.onGround = true;
  f.player.bottom += 16;
  f.ticks(90);
  f.player.bottom -= 16;
  expect(f.autosave).not.toHaveBeenCalled();
  f.ticks(SOGD_NAMES.holdTicks - 1);
  expect(publicNames(f.save.flags)).toBe(false);
  f.input.held = false;
  f.ticks(1);
  f.input.held = true;
  f.ticks(SOGD_NAMES.holdTicks - 1);
  expect(publicNames(f.save.flags)).toBe(false);
  f.ticks(1);
  expect(f.autosave).toHaveBeenCalledTimes(1);
  expect(f.autosave.mock.results[0]?.value).toEqual({ ...full, [SOGD_NAMES.lamp]: 4, [SOGD_NAMES.lampKey]: 1, [SOGD_PUBLIC]: 1 });
  expect(f.make().lit).toBe(true);
  f.ticks(100);
  expect(f.autosave).toHaveBeenCalledTimes(1);
});

test('a genuine archived Public flag restores the scene without creating evidence; not in Classic or Atlas', () => {
  const f = fixture({ [SOGD_PUBLIC]: 1 });
  expect(f.grille()).toBe(true);
  expect(f.lamp.lit).toBe(true);
  f.ticks(95);
  expect(f.autosave).not.toHaveBeenCalled();
  expect(f.save.flags).toEqual({ [SOGD_PUBLIC]: 1 });
  for (const isAtlas of [true, false]) {
    mode.atlas = isAtlas;
    mode.expedition = isAtlas;
    expect(f.grille()).toBe(false);
    expect(f.make().lit).toBe(false);
  }
});

test.each(['ru', 'tg', 'en'] as const)('the journal points to actual testimony and the open return in %s', lang => {
  setLang(lang);
  const s = newSave();
  const goal = (room: string) =>
    expeditionThresholdGoal(s, room, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true)!;
  expect(goal('r_sogd_cistern').room).toBe(SOGD_NAMES.room);
  expect(goal(SOGD_NAMES.room).room).toBe('r_sogd_edict');
  s.flags[edict] = 1;
  expect(goal(SOGD_NAMES.room).room).toBe('r_sogd_cloth');
  s.flags[cloth] = 1;
  expect(goal(SOGD_NAMES.room).room).toBe('r_shrine');
  s.abilities.push('light');
  expect(goal(SOGD_NAMES.room).room).toBe(SOGD_NAMES.room);
  s.flags[SOGD_PUBLIC] = 1;
  expect(goal(SOGD_NAMES.room).room).toBe('r_sogd_cistern');
  expect(goal('r_sogd_cistern').room).toBe('r_sogd_cloth');
  for (const l of namesLines(lang,'memory','behindDoor','herMother','again','shade','end','return')) {
    expect(l.text, l.text).not.toMatch(/[’]/u);
    expect(wrapText(l.text,180).length).toBeLessThanOrEqual(5);
  }
});
