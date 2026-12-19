import { afterEach, expect, test, vi } from 'vitest';
import { newSave } from '../src/game/save';
import { Shrine } from '../src/game/entities/items';
import { Lamp } from '../src/game/entities/mech';
import { T, Tilemap } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import { wrapText } from '../src/gfx/font';
import { expeditionThresholdGoal } from '../src/story/expedition-threshold';
import { expeditionLightLesson } from '../src/story/expedition-shrine';
import { setLang } from '../src/ui/i18n';

// These entities import procedural sprites; their gameplay is under test, not the canvas.
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
});
afterEach(() => setLang('ru'));

test('the gated bowl stays silent and never grants Light before testimony', () => {
  const save = newSave();
  const autosave = vi.fn();
  const glint = vi.fn();
  const play = {
    save, has: () => false, autosave, lightLayer: { add: glint },
  } as unknown as Play;
  const shrine = new Shrine(6, 8, 'light', play, 'r_threshold_witnessed');
  shrine.onTouch(play);
  shrine.lights(play);
  expect(save.abilities).not.toContain('light');
  expect(autosave).not.toHaveBeenCalled();
  expect(glint).not.toHaveBeenCalled();
  save.flags.r_threshold_witnessed = 1;
  shrine.lights(play);
  expect(glint).toHaveBeenCalledTimes(1);
});

test('the optional shutter lamp needs an owned, actively held, unobstructed Light and saves once', () => {
  const save = newSave();
  let owned = false, held = false;
  const map = new Tilemap(14, 14);
  const autosave = vi.fn();
  const play = {
    save, def: { id: 'r_shrine' }, autosave,
    has: () => owned,
    player: { cx: 88, cy: 168 },
    input: { down: () => held },
    map,
    parts: { burst: vi.fn(), spawn: vi.fn() }, shake: vi.fn(),
  } as unknown as Play;
  const lamp = new Lamp(play, 8, 10, 'r_shrine_return', 1, [], true, true);
  lamp.t = 1;
  lamp.onLit(play); // a passive aura is not ownership
  owned = true;
  lamp.onLit(play); // even an owner must actually hold the control
  held = true;
  map.set(6, 10, T.SOLID);
  lamp.onLit(play); // a wall is not transparent to the puzzle
  expect(lamp.charge).toBe(0);
  map.set(6, 10, T.EMPTY);
  for (let i = 0; i < 32; i++) lamp.onLit(play);
  expect(save.flags).toMatchObject({
    'lamp:r_shrine:8,10': 1, r_shrine_return: 1, 'r_shrine_return:open': 1,
  });
  expect(autosave).toHaveBeenCalledTimes(1);
});

test.each(['ru', 'tg', 'en'] as const)('active Shrine hints and the new ability card fit in %s', lang => {
  setLang(lang);
  const save = newSave();
  save.bosses.push('nahang');
  save.flags.r_threshold_witnessed = 1;
  const next = (room: string) => expeditionThresholdGoal(save, room, true, true, true)!;
  expect(expeditionThresholdGoal(save, 'r_shrine', true, true, false)).toBeNull();
  const entrance = next('r_hall1');
  expect(entrance.room).toBe('r_shrine');
  const bowl = next('r_shrine');
  save.abilities.push('light');
  const lantern = next('r_shrine');
  expect(lantern.text).not.toBe(bowl.text);
  save.flags['r_shrine_return:open'] = 1;
  const exit = next('r_shrine');
  expect(exit.room).toBe('r_hall1');
  for (const hint of [entrance, bowl, lantern, exit])
    expect(wrapText(hint.text, 180).length, hint.text).toBeLessThanOrEqual(4);
  expect(wrapText(expeditionLightLesson[lang].hint, 260).length).toBeLessThanOrEqual(4);
});
