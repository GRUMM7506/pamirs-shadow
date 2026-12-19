import { beforeEach, expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { T, Tilemap } from '../src/engine/tilemap';
import { drawText, hasGlyph } from '../src/gfx/font';
import { SogdEvacuation } from '../src/game/entities/sogd-evacuation';
import type { Play } from '../src/game/play';
import { SOGD_GATE_INSIDE, SOGD_PUBLIC } from '../src/world/sogd-evacuation';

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
function scene(flags: Record<string, number> = {}, lang: Lang = 'ru') {
  const input = { up: false, pressed: (action: string) => action === 'up' && input.up, consume: vi.fn() };
  const player = { cx: 42.5 * TILE, cy: 11 * TILE - 12, bottom: 11 * TILE, onGround: true };
  const map = new Tilemap(90, 34);
  const def = { id: SOGD_GATE_INSIDE, w: 3, h: 2, footprint: ['111', '001'] };
  const save = Object.freeze({
    flags: Object.freeze({ ...flags }),
    bosses: Object.freeze(['nahang', 'bronze']),
    visited: Object.freeze(['k_entry', 'k_crystal', 'r_sogd_gate_top']),
    coins: 63,
  });
  const p = { def, game: { settings: { lang }, input }, player, map, save, input, modal: null,
    autosave: vi.fn(), toastMsg: vi.fn(), label: vi.fn(),
  } as unknown as Play;
  return { p, def, player, map, input, save, gate: new SogdEvacuation(42, 10, true) };
}
beforeEach(() => {
  mode.expedition = true;
  mode.atlas = false;
  vi.clearAllMocks();
});
const closed = 'Здесь нет засова. У щели видны следы ладоней: один выше, другой ниже.';
const reopened = 'Створки разошлись. На дереве остались оба следа: один выше, другой ниже. Засов был снаружи.';

test('an inside observation is deliberately repeatable and does not touch the save', () => {
  const s = scene();
  s.gate.update(s.p);
  expect(s.p.modal).toBeNull();
  expect(s.p.toastMsg).not.toHaveBeenCalled();
  s.input.up = true;
  s.gate.update(s.p);
  const script = [{ who: 'gateInside', speakerName: 'Ворота изнутри', silent: true, text: closed }];
  expect(s.p.modal).toMatchObject({ script });
  s.p.modal = null;
  s.gate.update(s.p);
  expect(s.p.modal).toMatchObject({ script });
  expect(s.input.consume).toHaveBeenCalledTimes(2);
  expect(s.p.autosave).not.toHaveBeenCalled();
  expect(s.save.flags).toEqual({});
  expect(s.save.coins).toBe(63);
});

test('no other evidence or old visits substitute for persisted Public', () => {
  const earlier = { 'sogd_edict:open': 1, 'sogd_cloth:open': 1, 'boss:bronze': 1, [SOGD_PUBLIC]: 0 };
  const s = scene(earlier);
  s.input.up = true;
  s.gate.update(s.p);
  expect(s.p.modal).toMatchObject({ script: [{ text: closed }] });
  expect(s.save.flags).toEqual(earlier);
  expect(s.p.autosave).not.toHaveBeenCalled();

  const known = scene({ [SOGD_PUBLIC]: 1 });
  known.input.up = true;
  known.gate.update(known.p);
  expect(known.p.modal).toMatchObject({ script: [{ text: reopened }] });
  expect(known.save.flags).toEqual({ [SOGD_PUBLIC]: 1 });
  expect(known.p.autosave).not.toHaveBeenCalled();
});

test('cannot inspect through an intervening wall or from the wrong floor, air or active modal', () => {
  const s = scene();
  const e = s.gate;
  s.input.up = true;
  s.player.bottom -= TILE;
  e.update(s.p);
  expect(s.p.modal).toBeNull();
  s.player.bottom += TILE;
  s.player.onGround = false;
  e.update(s.p);
  expect(s.p.modal).toBeNull();
  s.player.onGround = true;
  s.player.cx = 38 * TILE;
  e.update(s.p);
  expect(s.p.modal).toBeNull();
  s.player.cx = 40.5 * TILE;
  for (let y = 8; y < 11; y++) s.map.set(41, y, T.SOLID);
  e.update(s.p);
  expect(s.p.modal).toBeNull();
  for (let y = 8; y < 11; y++) s.map.set(41, y, T.EMPTY);
  const other = { quietHud: false };
  Object.assign(s.p, { modal: other });
  e.update(s.p);
  expect(s.p.modal).toBe(other);
  s.p.modal = null;
  e.update(s.p);
  expect(s.p.modal).not.toBeNull();
  expect(s.input.consume).toHaveBeenCalledTimes(1);
});

test.each([
  ['ru', 'Ворота изнутри', closed, reopened],
  ['tg', 'Дарвоза аз дарун',
    'Дар ин тараф ғалақ нест. Назди шикоф ду изи каф мондааст: яке болотар, дигаре поёнтар.',
    'Табақаҳои дарвоза аз ҳам ҷудо шудаанд. Ҳар ду изи каф дар чӯб мондаанд: яке болотар, дигаре поёнтар.'],
  ['en', 'See inside',
    'There is no bolt on this side. Two handprints remain by the slit, one higher than the other.',
    'The leaves have drawn apart. Both handprints are still on the wood, at different heights. The bolt was on the other side.'],
] as const)('both %s texts have supported glyphs, no borrowed public inscription or route promise', (lang, title, old, known) => {
  for (const [flags, text] of [[{}, old], [{ [SOGD_PUBLIC]: 1 }, known]] as const) {
    const s = scene(flags, lang);
    s.input.up = true;
    s.gate.update(s.p);
    expect(s.p.modal).toMatchObject({ script: [{ text, speakerName: title }] });
    expect([...title + text].filter(ch => !hasGlyph(ch))).toEqual([]);
  }
});

test('both prints keep their original heights as they follow their leaves while the open recess is still blind masonry', () => {
  const frames: [string, number, number, number, number][][] = [];
  const states: Record<string, number>[] = [{}, { [SOGD_PUBLIC]: 1 }];
  for (const flags of states) {
    const s = scene(flags);
    const rects: [string, number, number, number, number][] = [];
    const ctx = {
      fillStyle: '',
      fillRect(x: number, y: number, w: number, h: number) { rects.push([this.fillStyle, x, y, w, h]); },
    };
    s.gate.render(ctx as unknown as CanvasRenderingContext2D, s.p, 42 * TILE, 10 * TILE);
    frames.push(rects);
  }
  expect(drawText).not.toHaveBeenCalled(); // the reverse has no public board
  const palms = (frame: typeof frames[number]) => frame.filter(r => r[0] === '#b18b79').map(r => r.slice(1, 3));
  const [a, b] = frames;
  expect(palms(a!)).toEqual([[672,135],[694,151]]);
  expect(palms(b!)).toEqual([[664,135],[702,151]]);
  expect(b!.some(r => r[0] === '#443741')).toBe(true);
  expect(b!.some(r => r[0] === '#f2c48d')).toBe(false); // no bright corridor through the open leaves
});

test.each(['classic', 'atlas', 'archive', 'outside', 'rush'])('leaves the legacy %s behavior alone', which => {
  const s = scene();
  if (which === 'classic') mode.expedition = false;
  if (which === 'atlas') mode.atlas = true;
  if (which === 'archive') s.def.w = 1;
  if (which === 'rush') Object.assign(s.p, { rush: {} });
  const e = which === 'outside' ? new SogdEvacuation(42, 10, false) : s.gate;
  s.input.up = true;
  e.update(s.p);
  expect(s.p.modal).toBeNull();
  expect(s.p.toastMsg).toHaveBeenCalledTimes(1);
  expect(s.p.autosave).not.toHaveBeenCalled();
});
