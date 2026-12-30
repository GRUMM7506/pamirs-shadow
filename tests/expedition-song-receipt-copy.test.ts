import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyGift } from '../src/game/entities/npcs';
import { hisorThroneEpilogue } from '../src/game/hisor-throne-ending';
import { SONG } from '../src/game/lore';
import { Play } from '../src/game/play';
import { newSave, serialize, deserialize } from '../src/game/save';
import type { Lang } from '../src/game/settings';
import { drawText, getFont, hasGlyph, textWidth, wrapText } from '../src/gfx/font';
import { continuityLines } from '../src/story/expedition-conversation-memory';
import { fitBottomToast } from '../src/ui/toastfit';

const mode = vi.hoisted(() => ({ expedition: true, atlas: false }));
vi.mock('../src/world/expedition-mode', () => mode);
vi.mock('../src/audio/sound', () => ({ sound: { sfx: vi.fn() } }));
vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas ??= sink;
});
afterEach(() => { mode.expedition = true; mode.atlas = false; });

const copy = {
  ru: ['Строка песни: 1 из 7', 'Песня собрана! +1 сердце'],
  tg: ['Мисраи суруд: 1 аз 7', 'Суруд пурра шуд! +1 дил'],
  en: ['Song line: 1 of 7', 'Song complete! +1 heart'],
} as const;

// No fabricated HUD string: execute the real reward and Play.toastMsg.
function collect(lang: Lang, expected: Lang, rush = false) {
  const s = newSave(), baseHp = s.maxHp;
  const p = Object.assign(Object.create(Play.prototype), {
    game: { settings: { lang } }, save: s, rush: rush ? {} : null, def: undefined,
    heal: vi.fn(), ring: vi.fn(), autosave: vi.fn(), toast: null,
  }) as Play;
  const text = () => p.toast?.text;
  function assertNotice(value: string) {
    expect(text()).toBe(value);
    expect([...value].filter(c => !hasGlyph(c))).toEqual([]);
    // Same fitter as the high-scale phone HUD, preserving the exact whole text.
    const fit = fitBottomToast(value, 1.5, () => null);
    expect(fit?.lines.join(' ')).toBe(value);
  }
  applyGift(p, {song: SONG[0]!.id}, 0, 0);
  assertNotice(copy[expected][0]);
  expect(s.maxHp).toBe(baseHp);
  for (const row of SONG.slice(1)) applyGift(p, {song: row.id}, 0, 0);
  assertNotice(copy[expected][1]);
  expect(s.maxHp).toBe(baseHp + 1);
  expect(p.heal).toHaveBeenCalledTimes(1);
  // Reload then revisit the same singer; no duplicate reward or notice.
  p.save = deserialize(serialize(s)); p.toast = null;
  applyGift(p, {song: SONG.at(-1)!.id}, 0, 0);
  expect(text()).toBeUndefined();
  expect(p.save.flags['song:all']).toBe(1);
  expect(SONG.every(row => p.save.flags['song:' + row.id] === 1)).toBe(true);
  expect(p.save.maxHp).toBe(baseHp + 1);
}

describe('song notices in the running localization and the existing mode boundaries', () => {
  it.each(['ru','tg','en'] as const)('expedition: %s normal lines and completion', lang => collect(lang, lang));
  it.each(['classic','atlas','rush'] as const)('%s retains its original Russian notices and heart', profile => {
    mode.expedition = profile !== 'classic'; mode.atlas = profile === 'atlas';
    collect('en', 'ru', profile === 'rush');
  });
});

it('the same two people sing the last line and the same pier is repaired in all three epilogues', () => {
  const detail = {
    ru: ['к нему присоединился Сафар','чинили пирс'],
    tg: ['Сафар ба ӯ ҳамсадо шуд','бандарро таъмир'],
    en: ['Safar joined in','repaired the pier'],
  } as const;
  for (const lang of ['ru','tg','en'] as const) {
    const dawn = hisorThroneEpilogue('dawn', lang)[1]!;
    const duty = hisorThroneEpilogue('duty', lang)[3]!;
    expect(dawn).toContain(detail[lang][0]); expect(duty).toContain(detail[lang][1]);
    for (const text of [dawn, duty]) {
      expect([...text].filter(c => !hasGlyph(c))).toEqual([]);
      expect(wrapText(text, 360).length).toBeLessThanOrEqual(5);
    }
  }
});

it('the English last line is recognized in both song conversations and drawn without replacement glyphs', () => {
  const line = continuityLines('lastLine', 'en')[0]![1];
  const dawn = hisorThroneEpilogue('dawn', 'en')[1]!;
  expect(dawn).toContain(line);
  const glyphs = getFont().glyphs, unknown = glyphs.get('?')!.x;
  for (const text of [line, ...(['dawn','duty','defer'] as const).flatMap(ending => hisorThroneEpilogue(ending, 'en'))]) {
    expect([...text].filter(c => !hasGlyph(c))).toEqual([]);
    const emitted: number[] = [];
    const ctx = {drawImage: (_src: unknown, x: number) => emitted.push(x)} as unknown as CanvasRenderingContext2D;
    expect(drawText(ctx,text,0,0,{shadow:null})).toBe(textWidth(text));
    expect(emitted).toEqual([...text].filter(c => c !== ' ').map(c => glyphs.get(c)!.x));
    expect(emitted).not.toContain(unknown);
  }
});
