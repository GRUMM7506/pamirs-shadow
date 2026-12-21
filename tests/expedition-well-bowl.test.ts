import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input } from '../src/engine/input';
import { T, Tilemap } from '../src/engine/tilemap';
import { Lamp } from '../src/game/entities/mech';
import type { Play } from '../src/game/play';
import { deserialize, newSave, serialize } from '../src/game/save';
import { setLang } from '../src/ui/i18n';
import { WELL_BOWL as W } from '../src/world/well-bowl';
import { mask } from './helpers';

const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => mode);
vi.mock('../src/gfx/atlas', async importOriginal => ({
  ...await importOriginal<typeof import('../src/gfx/atlas')>(),
  drawSprite: vi.fn(),
}));
vi.mock('../src/ui/labels', async importOriginal => ({
  ...await importOriginal<typeof import('../src/ui/labels')>(),
  promptLabel: vi.fn(),
}));
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
  (globalThis as { document?: unknown }).document ??= sink;
});
import { promptLabel } from '../src/ui/labels';

const def = { id: 'r_well', x: -16, y: 5, w: 2, h: 3, footprint: ['11', '10', '11'] };
function fixture({ save = newSave(), room = def, legacyKey = W.key as string } = {}) {
  const input = new Input(), map = new Tilemap(60, 51), recorded: string[] = [];
  const tx = W.x, ty = W.y;
  const cx = tx * TILE + 8, cy = ty * TILE + 8;
  const player = { cx: cx - 22, cy, bottom: (ty + 1) * TILE, onGround: true, inWater: false, state: 'normal' };
  const state = {
    def: room, input, map, save, player, time: 0, modal: null,
    light: 3, lighting: true, has: (a: 'light') => save.abilities.includes(a),
    parts: { spawn: vi.fn(), burst: vi.fn() }, rng: { range: () => 0 },
    lightLayer: { add: vi.fn() }, shake: vi.fn(), toastMsg: vi.fn(),
    autosave: () => recorded.push(serialize(save)),
  };
  const p = state as unknown as Play;
  const lamp = new Lamp(p, tx, ty, 'well', 1, [], true, true, legacyKey);
  const ticks = (n: number, held = true, twice = false) => {
    for (let i = 0; i < n; i++) {
      state.time++;
      input.feed(held ? mask('light') : 0);
      lamp.update(p);
      lamp.onLit(p);
      if (twice) lamp.onLit(p);
    }
  };
  return { p, state, player, map, save, recorded, lamp, ticks, cx, cy, tx, ty };
}

test('only acquired, fueled, held Light near the same floor charges continuously, at most once per game tick', () => {
  setLang('en');
  const j = fixture();
  j.save.flags.well = 9;
  j.save.flags['boss:bronze'] = 1;
  j.ticks(60);
  expect(j.lamp.charge).toBe(0);
  expect(j.save.flags[W.open]).toBeUndefined();
  j.save.abilities.push('light');
  j.ticks(60, false); // lighting as from a passive skin/aura
  j.state.light = 0;
  j.ticks(60);
  j.state.light = 3;
  j.player.onGround = false;
  j.ticks(60);
  j.player.onGround = true;
  j.player.bottom -= TILE;
  j.ticks(60);
  j.player.bottom += TILE;
  j.player.cx = j.cx - TILE * 1.8;
  j.ticks(60);
  expect(j.lamp.charge).toBe(0);
  j.player.cx = j.cx - 22;
  j.ticks(29, true, true);
  expect(j.lamp.charge).toBe(29);
  expect(j.save.flags[W.open]).toBeUndefined();
  j.ticks(1, false);
  j.ticks(29);
  expect(j.save.flags[W.open]).toBeUndefined();
  j.ticks(1);
  expect(j.lamp.lit).toBe(true);
  expect(j.save.flags).toMatchObject({ well: 9, [W.open]: 1, [W.key]: 1 });
  expect(j.save.flags.r_sogd_shutters).toBeUndefined();
  expect(j.recorded.map(deserialize).map(s => s.flags[W.open])).toEqual([1]);
  expect(j.state.toastMsg).toHaveBeenLastCalledWith('The lower bowl is lit.', '#edb985');
  j.ticks(70);
  expect(j.recorded).toHaveLength(1);
});

test('tile and thin active shutter deny direct ray; an unrelated open shutter cannot supply Light', () => {
  const j = fixture();
  j.save.abilities.push('light');
  j.save.flags.r_sogd_shutters = 1;
  j.map.set(j.tx - 1, j.ty, T.SOLID);
  j.ticks(40);
  expect(j.lamp.charge).toBe(0);
  j.map.set(j.tx - 1, j.ty, T.EMPTY);
  const shutter = {
    x: j.cx - 9.8, y: j.cy - 12, w: 0.4, h: 24,
    oneWay: false, active: true, dx: 0, dy: 0,
  };
  j.map.solids.push(shutter);
  j.ticks(40);
  expect(j.lamp.charge).toBe(0);
  expect(j.save.flags[W.open]).toBeUndefined();
  shutter.active = false;
  j.ticks(30);
  expect(j.save.flags[W.open]).toBe(1);
  expect(j.save.flags['boss:bronze']).toBeUndefined();
});

test('genuine legacy Lamp or well:open restores all aliases without replaying reward, unrelated flags do not', () => {
  for (const key of [W.key, W.open]) {
    const imported = newSave();
    imported.flags[key] = 1;
    const j = fixture({ save: deserialize(serialize(imported)) });
    expect(j.lamp.lit).toBe(true);
    expect(j.save.flags).toMatchObject({ well: 1, [W.open]: 1, [W.key]: 1 });
    j.ticks(60);
    expect(j.recorded).toEqual([]);
    expect(j.state.toastMsg).not.toHaveBeenCalled();
  }
  const other = newSave();
  other.flags = { well: 1, r_sogd_shutters: 1, 'boss:bronze': 1, ['lamp:r_well:' + W.x + ',' + W.y]: 1 };
  expect(fixture({ save: other }).lamp.lit).toBe(false);
  expect(other.flags[W.open]).toBeUndefined();
  const wrongKey = fixture({ legacyKey: 'wrong-bowl' });
  wrongKey.save.abilities.push('light');
  wrongKey.ticks(60);
  expect(wrongKey.save.flags[W.open]).toBeUndefined();
  expect(wrongKey.recorded).toEqual([]);
  const classic = newSave();
  classic.flags[W.key] = 1;
  mode.expedition = false;
  try {
    const c = fixture({ save: classic });
    expect(c.lamp.key).not.toBe(W.key);
    expect(c.lamp.lit).toBe(false);
    expect(classic.flags[W.open]).toBeUndefined();
  } finally { mode.expedition = true; }
});

test('the cue is local, localized and occlusion-aware; the cold bowl becomes a small shadow-casting amber source', () => {
  const j = fixture();
  const ctx = { fillRect: vi.fn(), fillStyle: '' } as unknown as CanvasRenderingContext2D;
  vi.mocked(promptLabel).mockClear();
  setLang('tg');
  j.lamp.render(ctx, j.p, 0, 0);
  expect(promptLabel).toHaveBeenLastCalledWith(j.p, 5, -30, 'Бахши Нур лозим аст', null);
  j.map.solids.push({ x: j.cx - 9, y: j.cy - 5, w: 1, h: 10, active: true, oneWay: false, dx: 0, dy: 0 });
  vi.mocked(promptLabel).mockClear();
  j.lamp.render(ctx, j.p, 0, 0);
  expect(promptLabel).not.toHaveBeenCalled();
  j.lamp.lights(j.p);
  expect(j.state.lightLayer.add).toHaveBeenLastCalledWith(j.cx, j.cy, 12, '#87614d', 0.12, 0, true);
  j.map.solids.length = 0;
  j.save.abilities.push('light');
  j.ticks(30);
  j.lamp.lights(j.p);
  expect(j.state.lightLayer.add).toHaveBeenLastCalledWith(j.cx, j.cy, 53, '#edb985', 0.46, 0.08, true);
});
