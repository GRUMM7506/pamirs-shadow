import { describe, expect, it } from 'vitest';
import { glyphDef, hasGlyph, textWidth, wrapText } from '../src/gfx/font';

describe('Bitmap-шрифт', () => {
  it('есть русский алфавит', () => {
    const ru = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя';
    for (const ch of ru) expect(hasGlyph(ch), ch).toBe(true);
  });
  it('есть таджикские буквы', () => {
    for (const ch of 'ҲӢӮҚҒҶҳӣӯқғҷ') expect(hasGlyph(ch), ch).toBe(true);
  });
  it('есть латиница, цифры и знаки', () => {
    for (const ch of 'ABCXYZabcxyz0123456789.,!?:;-()«»—%+') expect(hasGlyph(ch), ch).toBe(true);
  });
  it('глифы помещаются в ячейку 11 строк', () => {
    for (const ch of 'АЁЙҚӢӮфщдgjyр') {
      const g = glyphDef(ch)!;
      expect(g.top + g.rows.length, ch).toBeLessThanOrEqual(11);
    }
  });
  it('перенос текста по ширине', () => {
    const lines = wrapText('Свет чароға будит древние механизмы гор', 80);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(textWidth(l)).toBeLessThanOrEqual(80);
  });
});
