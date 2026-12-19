import { beforeEach, expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T, Tilemap } from '../src/engine/tilemap';
import { drawText, hasGlyph } from '../src/gfx/font';
import { SogdEvacuation } from '../src/game/entities/sogd-evacuation';
import type { Play } from '../src/game/play';
import { SOGD_GATE_TOP, SOGD_PUBLIC } from '../src/world/sogd-evacuation';

const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => ({
  get expedition() { return mode.expedition; },
  get atlas() { return mode.atlas; },
}));
vi.mock('../src/ui/dialog', () => ({
  DialogModal: class { constructor(readonly script: unknown[]) {} },
}));
vi.mock('../src/gfx/font', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/gfx/font')>(),
  drawText: vi.fn(),
}));

type Lang = 'ru' | 'tg' | 'en';
function scene(oldFlags: Record<string, number> = {}, lang: Lang = 'ru') {
  const input = { up: false, pressed: (action: string) => action === 'up' && input.up, consume: vi.fn() };
  const player = { cx: 42.5 * TILE, cy: 28 * TILE - 12, bottom: 28 * TILE, onGround: true };
  const map = new Tilemap(90, 51);
  const def = { id: SOGD_GATE_TOP, w: 3, h: 3, footprint: ['110', '111', '100'] };
  const save = Object.freeze({
    flags: Object.freeze({ ...oldFlags }),
    bosses: Object.freeze(['nahang', 'bronze']),
    visited: Object.freeze(['k_entry', 'k_crystal', 'r_sogd_cloth']),
    coins: 63,
  });
  const p = { def, game: { settings: { lang }, input }, player, map, save, input, modal: null,
    autosave: vi.fn(), toastMsg: vi.fn(), label: vi.fn(),
  } as unknown as Play;
  return { p, def, player, map, input, save, board: new SogdEvacuation(42, 27, false) };
}

beforeEach(() => {
  mode.expedition = true;
  mode.atlas = false;
  vi.clearAllMocks();
});

test('the authored outside board waits for deliberate Up, then may be reread without writing', () => {
  const { p, input, board, save } = scene();
  board.update(p);
  expect(p.modal).toBeNull();
  expect(p.toastMsg).not.toHaveBeenCalled();
  input.up = true;
  board.update(p);
  const text = 'На доске: «Все вышли».\nЗасов снаружи. Створки сомкнуты.';
  expect(p.modal).toMatchObject({ script: [{ who: 'gateNotice', text, silent: true }] });
  p.modal = null;
  board.update(p);
  expect(p.modal).toMatchObject({ script: [{ text }] });
  expect(p.autosave).not.toHaveBeenCalled();
  expect(input.consume).toHaveBeenCalledTimes(2);
  expect(save.flags).toEqual({});
  expect(save.coins).toBe(63);
});

test('only actual persisted Public proof updates the observation, not older testimony or cave markers', () => {
  const unrelated = { 'sogd_edict:open': 1, 'sogd_cloth:open': 1, 'boss:bronze': 1, [SOGD_PUBLIC]: 0 };
  const waiting = scene(unrelated);
  waiting.input.up = true;
  waiting.board.update(waiting.p);
  expect(waiting.p.modal).toMatchObject({ script: [{ text: expect.stringMatching(/Засов снаружи/) }] });
  expect(waiting.save.flags).toEqual(unrelated);
  expect(waiting.p.autosave).not.toHaveBeenCalled();

  const known = scene({ [SOGD_PUBLIC]: 1 });
  known.input.up = true;
  known.board.update(known.p);
  const text = 'На доске: «Все вышли».\nЗасов отведён. Имена уже прозвучали, а надпись осталась прежней.';
  expect(known.p.modal).toMatchObject({ script: [{ text }] });
  expect(known.save.flags).toEqual({ [SOGD_PUBLIC]: 1 });
  expect(known.p.autosave).not.toHaveBeenCalled();
});

test('floor, distance, the local solid wall and a current modal stop remote reading', () => {
  const s = scene();
  s.input.up = true;
  s.player.bottom -= TILE;
  s.board.update(s.p);
  expect(s.p.modal).toBeNull();
  s.player.bottom += TILE;
  s.player.onGround = false;
  s.board.update(s.p);
  expect(s.p.modal).toBeNull();
  s.player.onGround = true;
  s.player.cx -= 100;
  s.board.update(s.p);
  expect(s.p.modal).toBeNull();
  s.player.cx = 40.5 * TILE;
  for (let y = 24; y < 28; y++) s.map.set(41, y, T.SOLID);
  s.board.update(s.p);
  expect(s.p.modal).toBeNull();
  for (let y = 24; y < 28; y++) s.map.set(41, y, T.EMPTY);
  const other = { quietHud: false };
  Object.assign(s.p, { modal: other });
  s.board.update(s.p);
  expect(s.p.modal).toBe(other);
  s.p.modal = null;
  s.board.update(s.p);
  expect(s.p.modal).not.toBeNull();
  expect(s.input.consume).toHaveBeenCalledTimes(1);
});

test.each([
  ['ru', 'Надпись над воротами', 'На доске: «Все вышли».', 'Засов отведён. Имена уже прозвучали, а надпись осталась прежней.', ['ВСЕ ВЫШЛИ']],
  ['tg', 'Лавҳаи дарвоза', 'Дар лавҳа: «Ҳама баромаданд».', 'Ғалақ ба канор кашида шудааст. Номҳоро хондаанд, аммо навишта ҳамон аст.', ['ҲАМА', 'БАРОМАДАНД']],
  ['en', 'The gate plaque', 'The board reads: "Everyone got out."', 'The bolt is drawn back. The names have been read, but the words on the board are unchanged.', ['ALL GOT OUT']],
] as const)('both [%s] render states keep identical letters and differ only in bolt/context', (lang, title, line, reopened, letters) => {
  const stages = [scene({}, lang), scene({ [SOGD_PUBLIC]: 1 }, lang)] as const;
  const records: string[][] = [];
  for (const s of stages) {
    const colors: string[] = [];
    const recorder = { fillStyle: '', fillRect() { colors.push(recorder.fillStyle); } };
    s.board.render(recorder as unknown as CanvasRenderingContext2D, s.p, 42 * TILE, 27 * TILE);
    records.push(colors);
    expect(vi.mocked(drawText).mock.calls.map(c => c[1])).toEqual(letters);
    vi.mocked(drawText).mockClear();
  }
  // Never show the original bright pathway stripe on the authored background.
  expect(records[1]).toContain('#443741');
  expect(records[1]).not.toContain('#f2c48d');
  expect(records[0]).not.toContain('#443741');
  const known = stages[1];
  known.input.up = true;
  known.board.update(known.p);
  expect(known.p.modal).toMatchObject({ script: [{ speakerName: title, text: line + '\n' + reopened }] });
  expect([...title + line + reopened + letters.join('')].filter(ch => !hasGlyph(ch))).toEqual([]);
});

test.each(['classic', 'atlas', 'archive', 'inside', 'rush'])('does not amend the earlier %s scene', which => {
  const s = scene();
  if (which === 'classic') mode.expedition = false;
  if (which === 'atlas') mode.atlas = true;
  if (which === 'archive') s.def.w = 1;
  if (which === 'rush') Object.assign(s.p, { rush: {} });
  s.input.up = true;
  const board = which === 'inside' ? new SogdEvacuation(42, 27, true) : s.board;
  board.update(s.p);
  expect(s.p.modal).toBeNull();
  expect(s.p.toastMsg).toHaveBeenCalledTimes(1);
  expect(s.p.autosave).not.toHaveBeenCalled();
});
