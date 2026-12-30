import { beforeEach, expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T, Tilemap } from '../src/engine/tilemap';
import { SogdMemory } from '../src/game/entities/sogd-memory';
import type { Play } from '../src/game/play';
import { SOGD_EDICT } from '../src/world/sogd-edict';

const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => ({
  get expedition() { return mode.expedition; },
  get atlas() { return mode.atlas; },
}));
vi.mock('../src/ui/dialog', () => ({
  registerSpeaker: vi.fn(),
  DialogModal: class {
    constructor(readonly script: unknown[]) {}
  },
}));

function scene(oldFlags: Record<string, number> = { 'boss:bronze': 1 }, oldBosses: string[] = []) {
  const input = { held: true, up: false, down: (key: string) => key === 'light' && input.held,
    pressed: (key: string) => key === 'up' && input.up, consume: vi.fn() };
  const player = { cx: 13.5 * TILE, cy: 20 * TILE - 12, bottom: 20 * TILE, onGround: true, facing: -1 };
  const map = new Tilemap(60, 34);
  const save = { coins: 71, flags: { ...oldFlags }, bosses: [...oldBosses] };
  const settings = { lang: 'ru' as 'ru' | 'en' | 'tg' };
  const def = { id: SOGD_EDICT.room, w: 2, h: 2, footprint: ['11', '10'] };
  let owns = true;
  const commits: typeof oldFlags[] = [];
  const p = {
    def, game: { settings }, player, map, time: 0, save, input, lighting: true, modal: null,
    has: (key: string) => key === 'light' && owns, toastMsg: vi.fn(),
    autosave: () => commits.push({ ...save.flags }), parts: { burst: vi.fn() },
  } as unknown as Play;
  const panel = new SogdMemory(p, 11, 19, 'edict');
  const shine = (frames: number, fromLightLayer = true, entity = panel) => {
    for (let i = 0; i < frames; i++) {
      p.time++;
      entity.update(p);
      if (fromLightLayer) entity.onLit(p);
    }
  };
  return { input, player, map, save, settings, def, p, panel, shine, commits, own: (v: boolean) => { owns = v; } };
}

beforeEach(() => { mode.expedition = true; mode.atlas = false; });

test('one contiguous held Light reveal saves before any optional reading; short flashes never add', () => {
  const { input, commits, panel, p, save, shine } = scene();
  const target = SOGD_EDICT.holdTicks;
  shine(target - 2);
  expect(save.flags[SOGD_EDICT.flag]).toBeUndefined();
  input.held = false;
  shine(1);
  input.held = true;
  shine(target - 1);
  expect(save.flags[SOGD_EDICT.flag]).toBeUndefined();
  expect(commits).toEqual([]);
  shine(1);
  expect(commits).toEqual([{ 'boss:bronze': 1, [SOGD_EDICT.flag]: 1 }]);
  expect(p.modal).toBeNull();
  shine(4 * target);
  expect(commits).toHaveLength(1);
  const reloaded = new SogdMemory(p, panel.x/TILE, panel.y/TILE, 'edict');
  shine(4 * target, true, reloaded);
  expect(commits).toHaveLength(1);
  expect(save.coins).toBe(71);
});

test('Bronze proof is required, and historic list-only wins do not synthesize another event', () => {
  const fake = scene({ 'boss:nahang': 1, 'boss:dev': 1, sogd_edict: 1 });
  fake.shine(SOGD_EDICT.holdTicks + 8);
  expect(fake.commits).toEqual([]);
  const legacy = scene({}, ['bronze']);
  legacy.shine(SOGD_EDICT.holdTicks);
  expect(legacy.commits).toEqual([{ [SOGD_EDICT.flag]: 1 }]);
  expect(legacy.save.bosses).toEqual(['bronze']);
});

test('passive Star-like illumination, unowned Light and exhausted Light cannot read stone', () => {
  const { input, own, p, commits, shine } = scene();
  input.held = false;
  shine(2 * SOGD_EDICT.holdTicks); // star sends an onLit callback even with no button
  input.held = true;
  own(false);
  shine(2 * SOGD_EDICT.holdTicks);
  own(true);
  p.lighting = false;
  shine(2 * SOGD_EDICT.holdTicks);
  expect(commits).toEqual([]);
});

test('a continuous wall upstairs and a real dynamic shutter interrupt exposure', () => {
  const { map, player, shine, commits } = scene();
  const n = SOGD_EDICT.holdTicks;
  player.cx = 11.5 * TILE;
  player.cy = 11 * TILE - 12;
  player.bottom = 11 * TILE;
  for (let x = 10; x <= 12; x++) map.set(x, 11, T.SOLID);
  shine(2 * n);
  expect(commits).toEqual([]);
  player.cx = 13.5 * TILE;
  player.cy = 20 * TILE - 12;
  player.bottom = 20 * TILE;
  const shutter = { x: 12 * TILE, y: 16 * TILE, w: TILE, h: 4 * TILE, active: true, oneWay: false, dx: 0, dy: 0 };
  map.solids.push(shutter);
  shine(2*n);
  expect(commits).toEqual([]);
  shutter.active = false;
  shine(n);
  expect(commits).toHaveLength(1);
});

test.each([
  ['ru', 'Официальный приказ', '«Западные ворота закрыть. Записать: все вышли».'],
  ['tg', 'Фармони расмӣ', '«Дарвозаи ғарбиро бандед. Сабт кунед: ҳама баромаданд».'],
  ['en', 'Official decree', '“Close the west gate. Record: everyone got out.”'],
] as const)('old revealed plaque remains repeatedly readable in %s without mutating old flags', (lang, title, line) => {
  const { input, p, settings, player, panel, own, commits } = scene({ [SOGD_EDICT.flag]: 1 });
  settings.lang = lang;
  own(false);
  input.held = false;
  input.up = true;
  player.cx += 160;
  panel.update(p);
  expect(p.modal).toBeNull();
  player.cx -= 160;
  panel.update(p);
  const script = [{ who: 'edict', speakerName: title, text: line, silent: true }];
  expect(p.modal).toMatchObject({ script });
  p.modal = null;
  panel.update(p);
  expect(p.modal).toMatchObject({ script });
  expect(input.consume).toHaveBeenCalledTimes(2);
  expect(commits).toEqual([]);
});

test.each(['classic', 'atlas', 'archived shape'])('does not replace existing Lamp behavior in %s', which => {
  if (which === 'classic') mode.expedition = false;
  if (which === 'atlas') mode.atlas = true;
  const { def, p, shine, commits } = scene();
  if (which === 'archived shape') def.w = 1;
  shine(2*SOGD_EDICT.holdTicks, true, new SogdMemory(p, 11, 19, 'edict'));
  expect(commits).toEqual([]);
});
