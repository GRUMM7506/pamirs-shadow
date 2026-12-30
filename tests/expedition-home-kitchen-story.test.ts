import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input } from '../src/engine/input';
import { T, type TileType } from '../src/engine/tilemap';
import { FloodedHome, HomeRaft } from '../src/game/entities/flooded-home';
import type { Play } from '../src/game/play';
import { questState, questsForJournal } from '../src/game/quests';
import { deserialize, newSave, serialize } from '../src/game/save';
import { drawStoryProp } from '../src/gfx/story-props';
import { expeditionConversation } from '../src/story/expedition-dialogue';
import { DialogModal } from '../src/ui/dialog';
import { setLang } from '../src/ui/i18n';
import { HOME } from '../src/world/flooded-home';
import { mask } from './helpers';

const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => mode);
vi.mock('../src/gfx/story-props', async importOriginal => ({
  ...await importOriginal<typeof import('../src/gfx/story-props')>(),
  drawStoryProp: vi.fn(),
}));
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
  (globalThis as { document?: unknown }).document ??= sink;
});

const bell = { id: 'l_guide_bell', x: -22, y: -8, w: 2, h: 5, footprint: ['11', '10', '10', '10', '10'] };
const kitchen = { id: 'l_home_kitchen', x: -25, y: -7, w: 3, h: 2, footprint: ['111', '101'] };
const stairs = { id: 'l_home_stairs', x: -27, y: -7, w: 2, h: 3, footprint: ['11', '01', '01'] };

function fixture(part: 'gulchehra' | 'kitchen' | 'pin' | 'rubbing', save = newSave()) {
  const input = new Input(), recorded: string[] = [];
  // Authored physical crossing/placement has separate route tests. Stairs props here
  // use arbitrary tile positions to isolate their input and persistence conditions.
  const prop = part === 'gulchehra' ? new FloodedHome(52, 10, part) :
    part === 'kitchen' ? new FloodedHome(21, 27, part) :
      part === 'pin' ? new FloodedHome(40, 42, part) : new FloodedHome(37, 26, part);
  const feet = prop.y + TILE;
  const player = { cx: prop.cx, cy: feet - 13, y: feet - 26, bottom: feet, state: 'normal', inWater: false, swimming: false, onGround: true };
  const at = vi.fn((): TileType => T.EMPTY);
  const toastMsg = vi.fn();
  const state = {
    player, map: { at, solids: [] }, def: part === 'gulchehra' ? bell : part === 'kitchen' ? kitchen : stairs,
    ents: [] as HomeRaft[],
    modal: null as DialogModal | null, input, save, rush: false,
    autosave: () => recorded.push(serialize(save)), toastMsg,
    has: (a: 'swim') => save.abilities.includes(a),
  };
  const p = state as unknown as Play;
  const update = (press = false) => { input.feed(0); input.feed(press ? mask('up') : 0); prop.update(p); };
  const advance = () => {
    const m = state.modal!;
    m.shown = Infinity;
    input.feed(0); m.update(p);
    input.feed(mask('confirm')); m.update(p);
    if (m.done) state.modal = null;
  };
  return { p, prop, state, save, player, at, toastMsg, recorded, update, advance };
}

test('Bell: a flag without Swimming cannot replace the ability; q commits only on the third line after retry', () => {
  setLang('en');
  const j = fixture('gulchehra');
  const save = j.save;
  // False victory/guide bits don't count as actual Swimming.
  save.flags['boss:nahang'] = 1;
  save.flags.l_guide_done = 1;
  j.update(true);
  expect(j.state.modal).toBeNull();
  expect(j.toastMsg).toHaveBeenLastCalledWith(expect.stringContaining('swimming'), expect.any(String));
  expect(save.flags[HOME.quest]).toBeUndefined();
  save.abilities.push('swim');
  delete save.flags.l_guide_done;
  const main = expeditionConversation(save, 'm_lake', 'en', 'l_wreck');
  j.update(true);
  expect(j.state.modal?.script).toHaveLength(3);
  expect(j.state.modal?.script[0]?.text).toContain('cups');
  j.advance(); j.advance();
  expect(save.flags[HOME.quest]).toBeUndefined();
  expect(j.recorded).toEqual([]);
  j.state.modal = null;
  j.update(true);
  expect(j.state.modal).toHaveProperty('i', 0);
  j.advance(); j.advance(); j.advance();
  expect(save.flags[HOME.quest]).toBe(1);
  expect(j.recorded.map(deserialize).map(s => s.flags[HOME.quest])).toEqual([1]);
  expect(save.flags.l_guide_done).toBeUndefined();
  expect(expeditionConversation(save, 'm_lake', 'en', 'l_wreck')).toEqual(main);
  j.update(true);
  expect(j.state.modal).toBeNull();
  expect(j.recorded).toHaveLength(1);
});

test('Kitchen: it takes a real offered swim and grounded dry inspection, not auto-discovery or an air pocket', () => {
  setLang('tg');
  const j = fixture('kitchen');
  j.save.abilities.push('swim');
  j.update(true);
  expect(j.state.modal).toBeNull(); // not offered
  j.save.flags[HOME.quest] = 1;
  j.update();
  expect(j.state.modal).toBeNull(); // just arriving
  j.player.onGround = false;
  j.update(true);
  expect(j.state.modal).toBeNull(); // hovering near the shelf
  j.player.onGround = true;
  j.at.mockReturnValueOnce(T.WATER);
  j.update(true);
  expect(j.state.modal).toBeNull(); // head wet
  j.at.mockReturnValueOnce(T.EMPTY).mockReturnValueOnce(T.WATER);
  j.update(true);
  expect(j.state.modal).toBeNull(); // only head above water
  j.update(true);
  expect(j.state.modal?.script).toHaveLength(2);
  expect(j.state.modal?.script[0]?.text).toContain('пиёла');
  j.advance();
  expect(j.save.flags[HOME.kitchen]).toBeUndefined();
  const imported = fixture('kitchen', deserialize(serialize(j.save)));
  imported.update(true);
  imported.advance(); imported.advance();
  expect(imported.save.flags[HOME.kitchen]).toBe(1);
  expect(imported.recorded).toHaveLength(1);
  imported.update(true);
  expect(imported.state.modal).toBeNull();
  expect(imported.recorded).toHaveLength(1);
  expect(imported.save.flags[HOME.quest]).toBe(1);
});

test('Journal localizes from acceptance, keeps current return directions and accepts existing completed progress', () => {
  const s = newSave();
  const entry = questsForJournal().find(q => q.id === 'flooded_home')!;
  expect(questState(s, entry)).toBe('unknown');
  s.flags[HOME.quest] = 1;
  expect(questState(s, entry)).toBe('active');
  for (const [lang, name, landmark] of [['ru', 'Затопленный дом', 'звонк'], ['tg', 'Хонаи зери об', 'занг'], ['en', 'The Flooded House', 'bell']] as const) {
    setLang(lang);
    expect(entry.name).toBe(name);
    expect(entry.hint(s)).toContain(landmark);
  }
  s.flags[HOME.kitchen] = 1;
  expect(entry.hint(s)).toContain('dive to the catch');
  s.flags[HOME.raised] = 1;
  expect(entry.hint(s)).toContain('Stand on it below the marks');
  s.flags[HOME.rubbing] = 1;
  expect(entry.hint(s)).toContain('Bring the paper rubbing to Gulchehra at the bell');
  s.flags[HOME.quest] = 2;
  expect(questState(s, entry)).toBe('done');
  const l = fixture('gulchehra', s);
  l.update(true);
  expect(l.state.modal?.script[0]?.text).toContain('granddaughter');
  expect(l.recorded).toEqual([]);
  const k = fixture('kitchen', s);
  k.update(true);
  expect(k.recorded).toEqual([]);
});

test('The Expedition branch ignores fake rooms and rush, while Classic retains its original auto-inspection', () => {
  const j = fixture('kitchen');
  j.save.abilities.push('swim');
  j.save.flags[HOME.quest] = 1;
  j.state.def = { ...kitchen, footprint: ['111', '111'] };
  j.update(true);
  expect(j.state.modal).toBeNull();
  j.state.def = kitchen;
  j.state.rush = true;
  j.update(true);
  expect(j.state.modal).toBeNull();
  expect(j.recorded).toEqual([]);
  j.state.rush = false;
  mode.expedition = false;
  try {
    j.update();
    expect(j.save.flags[HOME.kitchen]).toBe(1);
    expect(j.state.modal).toBeNull();
    expect(j.toastMsg).toHaveBeenCalledWith(expect.stringContaining('проход к лестнице'), expect.any(String));
  } finally {
    mode.expedition = true;
  }
});

test('Stair catch: requires actual swimming at a submerged catch after Kitchen and survives repeat/load', () => {
  setLang('en');
  const j = fixture('pin');
  j.save.abilities.push('swim');
  j.player.swimming = true;
  j.player.inWater = true;
  j.player.onGround = false;
  j.at.mockReturnValue(T.WATER);
  j.update(true);
  expect(j.save.flags[HOME.raised]).toBeUndefined();
  j.save.flags[HOME.quest] = 1;
  j.update(true);
  expect(j.save.flags[HOME.raised]).toBeUndefined();
  j.save.flags[HOME.kitchen] = 1;
  j.player.swimming = false;
  j.update(true);
  expect(j.save.flags[HOME.raised]).toBeUndefined();
  j.player.swimming = true;
  j.at.mockReturnValueOnce(T.EMPTY);
  j.update(true);
  expect(j.save.flags[HOME.raised]).toBeUndefined();
  j.at.mockReturnValueOnce(T.WATER).mockReturnValueOnce(T.EMPTY);
  j.update(true);
  expect(j.save.flags[HOME.raised]).toBeUndefined();
  j.player.cx += 32;
  j.update(true);
  expect(j.save.flags[HOME.raised]).toBeUndefined();
  j.player.cx -= 32;
  j.update(true);
  expect(j.save.flags[HOME.raised]).toBe(1);
  expect(j.save.flags[HOME.rubbing]).toBeUndefined();
  expect(j.recorded).toHaveLength(1);
  j.update(true);
  expect(j.recorded).toHaveLength(1);
  const loaded = fixture('pin', deserialize(j.recorded[0]!));
  loaded.player.swimming = true;
  loaded.player.inWater = true;
  loaded.at.mockReturnValue(T.WATER);
  loaded.update(true);
  expect(loaded.recorded).toEqual([]);
  expect(loaded.save.flags['design:room']).toBeUndefined();
  expect(loaded.save.flags['design:west']).toBeUndefined();
});

test('Stair rubbing: the player must stand on the real settled raft, not near it', () => {
  const s = newSave();
  s.abilities.push('swim');
  s.flags = { [HOME.quest]: 1, [HOME.kitchen]: 1, [HOME.raised]: 1 };
  const j = fixture('rubbing', deserialize(serialize(s)));
  expect(j.save.flags[HOME.rubbing]).toBeUndefined();
  j.update(true);
  expect(j.recorded).toEqual([]);
  const raft = new HomeRaft(j.p, 35, 43);
  Object.defineProperty(raft, 'top', { value: 27 * TILE });
  raft.y = raft.top + TILE;
  j.state.ents.push(raft);
  j.update(true);
  expect(j.recorded).toEqual([]);
  raft.y = raft.top;
  j.player.onGround = false;
  j.update(true);
  expect(j.recorded).toEqual([]);
  j.player.onGround = true;
  j.player.bottom += 2;
  j.update(true);
  expect(j.recorded).toEqual([]);
  j.player.bottom -= 2;
  j.at.mockReturnValueOnce(T.EMPTY).mockReturnValueOnce(T.WATER);
  j.update(true);
  expect(j.recorded).toEqual([]);
  j.update(); // grounded arrival alone does not copy the marks
  expect(j.recorded).toEqual([]);
  j.update(true);
  expect(j.save.flags[HOME.rubbing]).toBe(1);
  expect(j.save.coins).toBe(0);
  expect(j.save.flags[HOME.quest]).toBe(1);
  expect(j.recorded.map(deserialize).map(r => r.flags[HOME.rubbing])).toEqual([1]);
  j.update(true);
  expect(j.recorded).toHaveLength(1);
});

test('Bell: an imported paper rubbing survives interrupted, immediate, and reloaded hand-in; payout and board appear only on final line', () => {
  setLang('tg');
  const save = newSave();
  save.coins = 31;
  // Old valid paper can be returned even with no earlier branch flags in this slot.
  save.flags[HOME.rubbing] = 1;
  const first = fixture('gulchehra', save);
  first.player.cx += 32;
  vi.mocked(drawStoryProp).mockClear();
  first.prop.render({ save() {}, translate() {}, drawImage() {}, restore() {} } as unknown as CanvasRenderingContext2D, first.p, 0, 0);
  expect(drawStoryProp).not.toHaveBeenCalled();
  first.player.cx -= 32;
  first.update(true);
  expect(first.state.modal?.script).toHaveLength(3);
  expect(first.state.modal?.script[0]?.text).toContain('коғаз');
  first.advance(); first.advance();
  expect([save.coins, save.flags[HOME.quest], first.recorded.length]).toEqual([31, undefined, 0]);
  first.state.modal = null;
  first.update(true);
  expect(first.state.modal).toHaveProperty('i', 0);
  const reloaded = fixture('gulchehra', deserialize(serialize(save)));
  reloaded.update(true);
  reloaded.advance(); reloaded.advance(); reloaded.advance();
  expect([reloaded.save.coins, reloaded.save.flags[HOME.quest], reloaded.save.flags[HOME.kitchen], reloaded.save.flags[HOME.raised]]).toEqual([96, 2, undefined, undefined]);
  expect(reloaded.recorded.map(deserialize).map(r => r.coins)).toEqual([96]);
  const ctx = { save() {}, translate() {}, drawImage() {}, restore() {} } as unknown as CanvasRenderingContext2D;
  reloaded.player.cx += 32;
  reloaded.prop.render(ctx, reloaded.p, 0, 0);
  expect(drawStoryProp).toHaveBeenLastCalledWith(ctx, 'markedJamb', -22, 16, 3);
  reloaded.player.cx -= 32;
  reloaded.update(true); reloaded.advance();
  expect(reloaded.recorded).toHaveLength(1);
  const complete = fixture('gulchehra', deserialize(reloaded.recorded[0]!));
  complete.update(true); complete.advance();
  expect(complete.save.coins).toBe(96);
  expect(complete.recorded).toEqual([]);
});
