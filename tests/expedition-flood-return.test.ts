import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input } from '../src/engine/input';
import { FloodRecord } from '../src/game/entities/flood-record';
import { Npc, pickTalk } from '../src/game/entities/npcs';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { questsForJournal, questState } from '../src/game/quests';
import { deserialize, newSave, serialize } from '../src/game/save';
import { drawStoryProp } from '../src/gfx/story-props';
import { DialogModal } from '../src/ui/dialog';
import { setLang } from '../src/ui/i18n';
import { diver } from '../src/world/expedition-diver';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode', () => ({ expedition: true, atlas: false }));
vi.mock('../src/ui/achievements', () => ({ unlockAchievement: vi.fn(), checkAchievements: vi.fn() }));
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
  (globalThis as { ImageData?: unknown }).ImageData ??= class {
    readonly data: Uint8ClampedArray;
    constructor(readonly width: number, readonly height: number) {
      this.data = new Uint8ClampedArray(width * height * 4);
    }
  };
});

const item = 'qi:flood_record', quest = 'q:flood_record', talked = 'talk:q_flood_return';
function atPier(save = newSave(), lang: 'ru' | 'tg' | 'en' = 'ru') {
  setLang(lang);
  const input = new Input();
  const game = { input, settings: { shake: false, vibrate: false, lang }, fadeTo: vi.fn(), setScene: vi.fn() } as unknown as Game;
  const p = new Play(game, save, -1);
  const recorded: string[] = [];
  Object.assign(p, { weather: () => {}, prepareSeamCamera: () => {}, autosave: () => recorded.push(serialize(save)), hintOnce: () => {} });
  vi.spyOn(p.heroView, 'update').mockImplementation(() => {});
  const at = (x: number) => {
    p.player.body.x = x * TILE - p.player.body.w / 2;
    p.player.body.y = 11 * TILE - p.player.body.h;
  };
  p.loadRoom('l_pier', { x: 90.5 * TILE - p.player.body.w / 2, y: 11 * TILE - p.player.body.h });
  for (let i = 0; i < 8; i++) { input.feed(0); p.update(); }
  const npc = p.ents.find(e => e instanceof Npc && e.id === 'sitora') as Npc;
  const board = p.ents.find(e => e instanceof FloodRecord && e.display) as FloodRecord;
  const open = async () => {
    expect(npc.near(p)).toBe(true);
    input.feed(0);
    p.update();
    input.feed(mask('up'));
    p.update();
    await vi.waitFor(() => expect(p.modal).toBeInstanceOf(DialogModal));
    return p.modal as DialogModal;
  };
  const advance = (m: DialogModal) => {
    m.shown = Infinity;
    input.feed(0);
    m.update(p);
    input.feed(mask('confirm'));
    m.update(p);
  };
  return { p, input, board, npc, at, recorded, open, advance };
}

test('the optional journal stays unknown until finding the book; the two Pier story stages still speak', () => {
  const j = atPier();
  const entry = questsForJournal().find(q => q.id === 'flood_record')!;
  const s = j.p.save;
  expect(pickTalk(j.p, 'sitora').key).toBe('talk:expedition:pier');
  s.flags[quest] = 1; // Old acceptance doesn't reveal the new book.
  expect(questState(s, entry)).toBe('unknown');
  s.flags.l_boat_log = 1;
  expect(pickTalk(j.p, 'sitora').key).toBe('talk:expedition:safePier');
  s.flags[item] = 1;
  expect(questState(s, entry)).toBe('active');
  for (const [lang, name] of [['ru', 'Девятая строка'], ['tg', 'Сатри нӯҳум'], ['en', 'The Ninth Line']] as const) {
    setLang(lang);
    expect(entry.name).toBe(name);
    expect(entry.hint(s)).toBeTruthy();
  }
});

test('an unaccepted real record is handed over only after the last line; interruption and import retry, then pay only once', async () => {
  const s = newSave();
  s.flags[item] = 1;
  s.coins = 12;
  const first = atPier(s);
  const m = await first.open();
  expect(m.script).toHaveLength(8);
  for (let i = 0; i < 7; i++) first.advance(m);
  expect(m.i).toBe(7);
  expect([s.flags[talked], s.flags[quest], s.flags.lake_names_restored, s.coins]).toEqual([1, undefined, undefined, 12]);
  first.p.modal = null;
  expect(pickTalk(first.p, 'sitora').key).toBe(talked);
  const reloaded = deserialize(serialize(s));
  const retry = atPier(reloaded, 'en');
  const resumed = await retry.open();
  expect(resumed.script[0]?.text).toContain('red thread');
  for (let i = 0; i < 8; i++) retry.advance(resumed);
  expect(resumed.done).toBe(true);
  expect([reloaded.flags[quest], reloaded.flags.lake_names_restored, reloaded.coins]).toEqual([2, 1, 72]);
  expect(retry.recorded.map(deserialize).filter(r => r.flags[quest] === 2).map(r => r.coins)).toEqual([72]);
  expect(pickTalk(retry.p, 'sitora').key).toBe('talk:expedition:pier');
  reloaded.flags['talk:expedition:pier'] = 1;
  expect(pickTalk(retry.p, 'sitora')).toMatchObject({ key: 'talk:q_flood_after', lines: expect.arrayContaining([['sitora', expect.stringContaining('Mehriniso')]]) });
  reloaded.flags['talk:q_flood_after'] = 1;
  expect(pickTalk(retry.p, 'sitora')).toMatchObject({ key: null });
  expect(pickTalk(retry.p, 'sitora').gift).toBeUndefined();
  expect(reloaded.coins).toBe(72);
});

test('no retry attaches to fake Pier, rush, other room or talk flag without the book', () => {
  const s = newSave();
  s.flags[talked] = 1;
  const j = atPier(s);
  expect(pickTalk(j.p, 'sitora').key).toBe('talk:expedition:pier');
  s.flags[item] = 1;
  j.p.def = { ...j.p.def, footprint: ['1111', '1111'] };
  expect(pickTalk(j.p, 'sitora').key).not.toBe(talked);
  j.p.def = diver[1]!;
  expect(pickTalk(j.p, 'sitora').key).not.toBe(talked);
  j.p.def = diver[0]!;
  Object.defineProperty(j.p, 'rush', { value: true });
  expect(pickTalk(j.p, 'sitora').key).not.toBe(talked);
});

test('the single memorial stands on a dry separated deck; update, visual state and light change only after restoration', () => {
  const j = atPier(newSave(), 'tg');
  const { p, board, npc, input } = j;
  expect(p.ents.filter(e => e instanceof FloodRecord && e.display)).toHaveLength(1);
  expect([board.x / TILE, board.y / TILE]).toEqual([99, 10]);
  expect(board.cx - npc.cx).toBeGreaterThan(28 + 26);
  expect(p.def.rows[10]?.[99]).toBe('.');
  expect(p.def.rows[11]?.[99]).not.toBe('.');
  const ctx = {} as CanvasRenderingContext2D;
  const add = vi.spyOn(p.lightLayer, 'add');
  j.at(99.5);
  expect(p.player.inWater).toBe(false);
  expect(npc.near(p)).toBe(false);
  board.render(ctx, p, 0, 0);
  board.lights(p);
  expect(drawStoryProp).toHaveBeenLastCalledWith(ctx, 'floodStand', 8, 16, 0);
  expect(add).not.toHaveBeenCalled();
  input.feed(mask('up'));
  board.update(p);
  expect(p.modal).toBeFalsy();
  p.save.flags.lake_names_restored = 1;
  j.at(90.5);
  board.update(p);
  expect(p.modal).toBeFalsy();
  j.at(99.5);
  board.update(p);
  expect((p.modal as DialogModal | undefined)?.script[0]?.text).toContain('Меҳринисо');
  j.at(94);
  board.render(ctx, p, 0, 0);
  board.lights(p);
  expect(drawStoryProp).toHaveBeenLastCalledWith(ctx, 'floodStand', 8, 16, 1);
  expect(add).toHaveBeenCalledWith(board.cx, board.y, 42, '#ffd49a', 0.5);
});
