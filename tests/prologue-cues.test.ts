import { describe, expect, it } from 'vitest';
import { hasGlyph, textWidth, wrapText } from '../src/gfx/font';
import { expeditionCueAt, expeditionCues, LINE_FOUR_CUT } from '../src/ui/prologue-cues';

describe('The Price of Light · opening', () => {
  it('gives the reply and the handoff time, with a silence before the traveller offers the lamp', () => {
    expect(expeditionCueAt(704)?.[2]).toBe('keeper');
    expect(expeditionCueAt(825)).toBeUndefined();
    expect(expeditionCueAt(880)?.slice(2)).toEqual([
      'traveller', expect.stringContaining('фонарь'), expect.stringContaining('Чароғро'),
      expect.stringContaining('lamp'),
    ]);
  });

  it('the caller states the problem, the courier promises, then only the unanswered address is lost', () => {
    expect(expeditionCueAt(2200)?.slice(2)).toEqual([
      'caller', expect.stringContaining('Не могу выйти'), expect.stringContaining('Баромада наметавонам'),
      expect.stringContaining("can't get out"),
    ]);
    expect(expeditionCueAt(2350)?.slice(2)).toEqual([
      'courier', expect.stringContaining('Я приду'), expect.stringContaining('Меоям.'), expect.stringContaining("I'll come"),
    ]);
    expect(expeditionCueAt(LINE_FOUR_CUT)?.[2]).toBe('terminal');
    expect(expeditionCueAt(2479)).toBeUndefined();
    expect(expeditionCueAt(2540)?.slice(2)).toEqual([
      'courier', expect.stringContaining('базаре'), expect.stringContaining('Бозор'), expect.stringContaining('bazaar'),
    ]);
    expect(expeditionCues.map(c => c.slice(3)).join(' ')).not.toMatch(/Safar|Сафар|Khurshed|Хуршед|Seda|Седа|мастер|устои|signmaker/i);
  });

  it('packs legible RU, TG and EN using real glyph widths; cue windows cannot swallow each other', () => {
    let last = -1;
    for (const [start, end, role, ...copy] of expeditionCues) {
      expect(start).toBeGreaterThan(last);
      expect(end).toBeLessThan(2590);
      expect(end).toBeGreaterThan(start + 48);
      last = end;
      for (const line of copy) {
        expect([...line].filter(ch => !hasGlyph(ch))).toEqual([]);
        const max = (345 - 18 - (role === 'caller' ? 30 : 0)) / 1.5;
        const wrapped = wrapText(line, max);
        expect(wrapped.length).toBeLessThanOrEqual(2);
        expect(wrapped.every(l => textWidth(l) <= max)).toBe(true);
        expect(line.length / ((end - start + 1) / 60)).toBeLessThan(24);
      }
    }
  });
});
