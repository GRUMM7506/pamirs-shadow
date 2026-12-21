import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input } from '../src/engine/input';
import { T, type TileType } from '../src/engine/tilemap';
import { FloodedHome } from '../src/game/entities/flooded-home';
import type { Play } from '../src/game/play';
import { questState, questsForJournal } from '../src/game/quests';
import { deserialize, newSave, serialize } from '../src/game/save';
import { expeditionConversation } from '../src/story/expedition-dialogue';
import { DialogModal } from '../src/ui/dialog';
import { setLang } from '../src/ui/i18n';
import { HOME } from '../src/world/flooded-home';
import { mask } from './helpers';

const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => mode);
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

function fixture(part: 'gulchehra' | 'kitchen', save = newSave()) {
  const input = new Input(), recorded: string[] = [];
  const prop = part === 'gulchehra' ? new FloodedHome(52, 10, part) : new FloodedHome(21, 27, part);
  const feet = prop.y + TILE;
  const player = { cx: prop.cx, cy: feet - 13, y: feet - 26, bottom: feet, state: 'normal', inWater: false, onGround: true };
  const at = vi.fn((): TileType => T.EMPTY);
  const toastMsg = vi.fn();
  const state = {
    player, map: { at }, def: part === 'gulchehra' ? bell : kitchen,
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
  return { state, save, player, at, toastMsg, recorded, update, advance };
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
  expect(entry.hint(s)).toContain('back to Gulchehra');
  s.flags[HOME.quest] = 2;
  expect(questState(s, entry)).toBe('done');
  const l = fixture('gulchehra', s);
  l.update(true);
  expect(l.state.modal?.script[0]?.text).toContain('Thank you');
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
