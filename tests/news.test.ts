/** «Что нового»: порядок версий, что показать после обновления, строки влезают в окно. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wrapText } from '../src/gfx/font';
import { cmpVersion, NEWS, newsSince } from '../src/ui/news';

describe('что нового', () => {
  it('версии сравниваются по числам, а не по буквам', () => {
    expect(cmpVersion('3.10.0', '3.9.9')).toBeGreaterThan(0);
    expect(cmpVersion('3.6.0', '3.6.0')).toBe(0);
    expect(cmpVersion('3.5.9', '3.6.0')).toBeLessThan(0);
  });
  it('свежее сверху, и нет новостей из будущего', () => {
    const version = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version;
    expect(cmpVersion(NEWS[0]!.v, version)).toBeLessThanOrEqual(0);
    for (let i = 1; i < NEWS.length; i++) expect(cmpVersion(NEWS[i - 1]!.v, NEWS[i]!.v)).toBeGreaterThan(0);
  });
  it('после обновления показываем только то, чего игрок не видел', () => {
    expect(newsSince(NEWS[0]!.v)).toEqual([]);
    expect(newsSince(NEWS[1]!.v).map((n) => n.v)).toEqual([NEWS[0]!.v]);
    expect(newsSince('0.0.0').length).toBe(NEWS.length);
  });
  it('строки короткие: не больше двух рядов в окне, заголовок — в один', () => {
    for (const n of NEWS) {
      expect(wrapText(`${n.v} — ${n.title}`, 336).length, n.title).toBe(1);
      expect(n.lines.length).toBeLessThanOrEqual(4);
      for (const l of n.lines) expect(wrapText(l, 324).length, l).toBeLessThanOrEqual(2);
    }
  });
});
