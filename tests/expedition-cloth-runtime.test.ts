import { beforeEach, expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T, Tilemap } from '../src/engine/tilemap';
import { hasGlyph } from '../src/gfx/font';
import { SogdMemory } from '../src/game/entities/sogd-memory';
import type { Play } from '../src/game/play';
import { SOGD_CLOTH as C } from '../src/world/sogd-cloth';
import { SOGD_EDICT } from '../src/world/sogd-edict';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => ({
  get expedition() { return mode.expedition; },
  get atlas() { return mode.atlas; },
}));
vi.mock('../src/ui/dialog', () => ({
  registerSpeaker: vi.fn(),
  DialogModal: class { constructor(readonly script: unknown[]) {} },
}));

function scene(flags: Record<string, number> = {}, bosses = ['bronze']) {
  const def = { id: C.room, w: 3, h: 2, footprint: ['111', '100'] };
  const player = { cx: 14.5 * TILE, cy: C.floor * TILE - 12,
    bottom: C.floor * TILE, onGround: true, facing: 1 };
  const map = new Tilemap(90, 34);
  const save = { flags: { ...flags }, bosses: [...bosses], coins: 61 };
  const settings = { lang: 'ru' as 'ru' | 'tg' | 'en' };
  const events = { held: true, up: false, owned: true };
  const input = { down: (a: string) => a === 'light' && events.held,
    pressed: (a: string) => a === 'up' && events.up, consume: vi.fn() };
  const commits: typeof flags[] = [];
  const p = { def, player, map, save, game: { settings }, input, time: 0, lighting: true, modal: null,
    has: (a: string) => a === 'light' && events.owned, toastMsg: vi.fn(),
    autosave: () => commits.push({ ...save.flags }), parts: { burst: vi.fn() },
  } as unknown as Play;
  const panel = new SogdMemory(p, 16, 24, 'cloth');
  const shine = (n: number, e = panel) => {
    for (let i = 0; i < n; i++) {
      p.time++;
      e.update(p);
      e.onLit(p);
    }
  };
  return { def, player, map, p, save, settings, events, input, commits, panel, shine };
}

beforeEach(() => { mode.expedition = true; mode.atlas = false; });

test('only continuous earned Light inside reveals Cloth; no Edict prerequisite or other side effect', () => {
  const s = scene();
  s.shine(C.holdTicks - 1);
  expect(s.commits).toEqual([]);
  s.events.held = false;
  s.shine(2);
  s.events.held = true;
  s.shine(C.holdTicks - 1);
  expect(s.commits).toEqual([]);
  s.shine(1);
  expect(s.commits).toEqual([{ [C.flag]: 1 }]);
  expect(s.p.modal).toBeNull();
  expect(s.save.flags[SOGD_EDICT.flag]).toBeUndefined();
  expect(s.save.flags[SOGD_PUBLIC]).toBeUndefined();
  expect(s.save.flags['boss:bronze']).toBeUndefined(); // old list proof was not re-awarded
  expect(s.save.coins).toBe(61);
  s.shine(C.holdTicks * 2, new SogdMemory(s.p, 16, 24, 'cloth'));
  expect(s.commits).toHaveLength(1);
});

test('wrong side, air and upper service floor cannot charge the textile even with a clear ray', () => {
  const s = scene({ 'boss:bronze': 1 }, []);
  s.player.cx = 18.5 * TILE;
  s.shine(C.holdTicks * 2);
  s.player.cx = 14.5 * TILE;
  s.player.onGround = false;
  s.shine(C.holdTicks * 2);
  s.player.onGround = true;
  s.player.bottom = 20 * TILE;
  s.shine(C.holdTicks * 2);
  expect(s.commits).toEqual([]);
  s.player.bottom = C.floor * TILE;
  s.shine(C.holdTicks);
  expect(s.commits).toEqual([{ 'boss:bronze': 1, [C.flag]: 1 }]);
});

test('inner stone, active shutters, passive light, unowned and exhausted Light do not reveal', () => {
  const s = scene();
  const n = C.holdTicks;
  s.events.held = false;
  s.shine(n * 2);
  s.events.held = true;
  s.events.owned = false;
  s.shine(n * 2);
  s.events.owned = true;
  s.p.lighting = false;
  s.shine(n * 2);
  s.p.lighting = true;
  for (let y = 20; y < C.floor; y++) s.map.set(15, y, T.SOLID);
  s.shine(n * 2);
  expect(s.commits).toEqual([]);
  for (let y = 20; y < C.floor; y++) s.map.set(15, y, T.EMPTY);
  const shutter = { x: 15 * TILE, y: 20 * TILE, w: TILE, h: 5 * TILE, active: true, oneWay: false, dx: 0, dy: 0 };
  s.map.solids.push(shutter);
  s.shine(n * 2);
  expect(s.commits).toEqual([]);
  shutter.active = false;
  s.shine(n);
  expect(s.commits).toHaveLength(1);
});

test('Edict, public and other bosses are not proof of a Bronze victory', () => {
  const s = scene({ [SOGD_EDICT.flag]: 1, [SOGD_PUBLIC]: 1 }, ['nahang']);
  s.shine(C.holdTicks * 2);
  expect(s.commits).toEqual([]);
  expect(s.save.flags).toEqual({ [SOGD_EDICT.flag]: 1, [SOGD_PUBLIC]: 1 });
});

test.each([
  ['ru', 'Изнанка полотна', '«Нас заперли с этой стороны». Под строкой — имена, вышитые разными руками.'],
  ['tg', 'Пушти матоъ', '«Моро дар ҳамин тараф маҳкам карданд». Зери сатр номҳо бо дасти чанд кас гулдӯзӣ шудаанд.'],
  ['en', 'Reverse of the cloth', '"They locked us in on this side." Below the words are names stitched by different hands.'],
] as const)('old Cloth is reread inside in %s without earning Light or writing the save', (lang, title, line) => {
  expect([...title + line].filter(ch => !hasGlyph(ch))).toEqual([]);
  const s = scene({ [C.flag]: 1 }, []);
  s.settings.lang = lang;
  s.events.held = false;
  s.events.owned = false;
  s.events.up = true;
  s.player.cx = 18.5 * TILE;
  s.panel.update(s.p);
  expect(s.p.modal).toBeNull();
  s.player.cx = 14.5 * TILE;
  s.panel.update(s.p);
  const script = [{ who: 'cloth', speakerName: title, text: line, silent: true }];
  expect(s.p.modal).toMatchObject({ script });
  s.p.modal = null;
  s.panel.update(s.p);
  expect(s.p.modal).toMatchObject({ script });
  expect(s.input.consume).toHaveBeenCalledTimes(2);
  expect(s.commits).toEqual([]);
});

test.each(['classic', 'atlas', 'archive', 'rush'])('keeps the passive archive behavior in %s', scope => {
  const s = scene();
  if (scope === 'classic') mode.expedition = false;
  if (scope === 'atlas') mode.atlas = true;
  if (scope === 'archive') s.def.w = 1;
  if (scope === 'rush') Object.assign(s.p, { rush: {} });
  s.shine(C.holdTicks * 2, new SogdMemory(s.p, 16, 24, 'cloth'));
  expect(s.commits).toEqual([]);
});
