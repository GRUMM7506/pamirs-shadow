import { describe, expect, it } from 'vitest';
import { paintMarketFront } from '../src/gfx/night-market-fronts';
import { EXPEDITION } from '../src/world/expedition';
import type { RoomDef } from '../src/world/room';

const market = EXPEDITION.find((r) => r.id === 'c_market')!;
type Kind = Parameters<typeof paintMarketFront>[1];
type Rect = Parameters<Parameters<typeof paintMarketFront>[2]>;
function render(room: RoomDef, kind: Kind) {
  const paint: Rect[] = [];
  const matched = paintMarketFront(room, kind, (...r) => paint.push(r));
  return { paint, matched };
}
describe.each([
  { kind: 'fruit' as const, sign: 'neon', tx: 21, fy: 12 },
  { kind: 'bread' as const, sign: 'cloth', tx: 42, fy: 10 },
])('$kind market front', ({ kind, sign, tx, fy }) => {
  it('stands on its real pier, well clear of the lever, pit and traversable lip', () => {
    const copy = structuredClone(market);
    const { paint, matched } = render(market, kind);
    expect(matched).toBe(true);
    expect(paint.length).toBeGreaterThan(30);
    expect(paint.some(([, y, , h]) => y + h === fy * 16)).toBe(true);
    for (const [x, y, w, h, color] of paint) {
      expect([x, y, w, h].every(Number.isInteger)).toBe(true);
      expect(w > 0 && h > 0 && y >= 0 && y + h <= fy * 16).toBe(true);
      expect(x >= tx * 16 && x + w <= (tx + 7) * 16).toBe(true);
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(render(market, kind).paint).toEqual(paint);
    expect(market).toEqual(copy);
  });

  it('does not invent an outlet when an editor changes its sign, foundation or floor', () => {
    const wrongSign = {
      ...market,
      ents: market.ents!.map((e) => (e.type === sign ? { ...e, x: e.x + 1 } : e)),
    };
    const edited = (row: number, char: string) => ({
      ...market,
      rows: market.rows.map((s, y) => (y === row ? s.slice(0, tx + 2) + char + s.slice(tx + 3) : s)),
    });
    for (const r of [
      wrongSign,
      edited(fy, '.'),
      edited(fy - 1, '#'),
      { ...market, id: 'c_bazaar' },
      { ...market, w: 1 },
    ]) {
      expect(render(r, kind)).toEqual({ matched: false, paint: [] });
    }
  });
});
